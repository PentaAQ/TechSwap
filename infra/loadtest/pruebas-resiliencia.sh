#!/usr/bin/env bash
# TechSwap – pruebas de resiliencia del paso 4 (con evidencia en docs/evidencias/).
#
#   infra/loadtest/pruebas-resiliencia.sh cache         a) carga con caché vs. paso 3 (prueba B)
#   infra/loadtest/pruebas-resiliencia.sh redis         b) Redis cae durante la carga
#   infra/loadtest/pruebas-resiliencia.sh rails         c) rails-1 y rails-2 caen: breaker + outbox
#   infra/loadtest/pruebas-resiliencia.sh idempotencia  d) POST repetido con la misma Idempotency-Key
#   infra/loadtest/pruebas-resiliencia.sh backup        e) backup + desastre + restauración (RTO/RPO)
#   infra/loadtest/pruebas-resiliencia.sh todas
#
# Requisitos en el host: Docker, curl y jq (jq viene con macOS; en Linux: apt install jq).
set -euo pipefail

cd "$(dirname "$0")/../.."
OUT=docs/evidencias
mkdir -p "$OUT"
B=${BASE:-http://localhost}

ts()  { date -u +%Y-%m-%dT%H:%M:%SZ; }
log() { echo "[$(date +%H:%M:%S)] $*"; }
now() { date -u +%s; }

login() { # login <email> → token JWT
  curl -s -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"demo1234\"}" \
    "$B/api/v1/auth/login" | jq -r .token
}

prom() { # prom <expr> [hora-fin-unix]
  docker compose exec -T prometheus promtool query instant ${2:+--time="$2"} http://localhost:9090 "$1" 2>&1
}

prom_range() { # prom_range <inicio-iso> <fin-iso> <paso> <expr>
  docker compose exec -T prometheus promtool query range --start="$1" --end="$2" --step="$3" \
    http://localhost:9090 "$4" 2>&1
}

django_shell() { docker compose exec -T django-1 python manage.py shell -c "$1" 2>/dev/null | tail -n +1; }

esperar_healthy() {
  for svc in "$@"; do
    for _ in $(seq 1 90); do
      [ "$(docker compose ps "$svc" --format '{{.Health}}' 2>/dev/null)" = healthy ] && break
      sleep 2
    done
    log "  $svc: $(docker compose ps "$svc" --format '{{.Health}}')"
  done
}

k6_run() { # k6_run <nombre>
  set +e
  docker compose --profile loadtest run --rm -e TEST_NAME="$1" k6 run \
    --summary-export="/resultados/$1-k6.json" /scripts/techswap.js 2>&1 | tee "$OUT/$1-k6.txt"
  set -e
}

DJ_VIEW='view!~"prometheus-django-metrics|techswap.urls.health"'

# ---------------------------------------------------------------------------
# a) Caché: misma carga que la prueba B del paso 3 (2 réplicas), ahora con caché
# ---------------------------------------------------------------------------
prueba_cache() {
  local name=paso4-a-cache f="$OUT/paso4-a-cache-prometheus.txt"
  log "a) Caché: 4 réplicas arriba, Redis arriba, enfriando 60 s"
  docker compose start django-1 django-2 rails-1 rails-2 redis >/dev/null 2>&1
  esperar_healthy django-1 django-2 rails-1 rails-2 redis
  sleep 60
  local t0; t0=$(now); echo "inicio $(ts)" > "$OUT/$name-eventos.txt"
  k6_run "$name"
  local t1; t1=$(now); echo "fin $(ts)" >> "$OUT/$name-eventos.txt"
  local w=$((t1 - t0))
  # Ventana de la prueba B del paso 3 (sin caché), para comparar.
  local b_end; b_end=$(date -u -j -f %Y-%m-%dT%H:%M:%SZ "$(sed -n 's/^fin //p' "$OUT/prueba-b-eventos.txt")" +%s 2>/dev/null \
    || date -u -d "$(sed -n 's/^fin //p' "$OUT/prueba-b-eventos.txt")" +%s)
  local b_start; b_start=$(date -u -j -f %Y-%m-%dT%H:%M:%SZ "$(sed -n 's/^inicio //p' "$OUT/prueba-b-eventos.txt")" +%s 2>/dev/null \
    || date -u -d "$(sed -n 's/^inicio //p' "$OUT/prueba-b-eventos.txt")" +%s)
  local bw=$((b_end - b_start))
  {
    for pair in "CON caché (paso 4):$t1:$w" "SIN caché (paso 3, prueba B):$b_end:$bw"; do
      IFS=: read -r label end win <<<"$pair"
      echo "############ $label — ventana ${win}s"
      echo "## Consultas SQL de Django: transacciones/s en techswap_products (pg_stat_database)"
      prom "round(rate(pg_stat_database_xact_commit{datname=\"techswap_products\"}[${win}s]), 0.1)" "$end"
      echo "## Filas leídas/s en techswap_products (tup_fetched + tup_returned)"
      prom "round(rate(pg_stat_database_tup_fetched{datname=\"techswap_products\"}[${win}s]) + rate(pg_stat_database_tup_returned{datname=\"techswap_products\"}[${win}s]))" "$end"
      echo "## CPU de PostgreSQL: media y máxima (% de su límite de 1 CPU)"
      prom "round(100 * avg_over_time(sum(rate(container_cpu_usage_seconds_total{service=\"postgres\"}[1m]))[${win}s:10s]), 0.1)" "$end"
      prom "round(100 * max_over_time(sum(rate(container_cpu_usage_seconds_total{service=\"postgres\"}[1m]))[${win}s:10s]), 0.1)" "$end"
      echo "## CPU media de Django por réplica (% de 1 CPU)"
      prom "round(100 * avg_over_time(sum by (service) (rate(container_cpu_usage_seconds_total{service=~\"django-.\"}[1m]))[${win}s:10s]), 0.1)" "$end"
      echo "## p95 del catálogo medido en Django (s)"
      prom "histogram_quantile(0.95, sum by (le) (increase(django_http_requests_latency_seconds_by_view_method_bucket{view=~\"product-list|product-detail\"}[${win}s])))" "$end"
      echo "## Hit ratio de Redis en la ventana"
      prom "sum(increase(redis_keyspace_hits_total[${win}s])) / (sum(increase(redis_keyspace_hits_total[${win}s])) + sum(increase(redis_keyspace_misses_total[${win}s])))" "$end"
      echo "## Caché vista desde Django (hit/miss/error)"
      prom "round(sum by (result) (increase(techswap_product_cache_total[${win}s])))" "$end"
      echo
    done
  } > "$f"
  log "Guardado $f"
}

# ---------------------------------------------------------------------------
# b) Redis cae durante la carga
# ---------------------------------------------------------------------------
prueba_redis() {
  local name=paso4-b-redis ev="$OUT/paso4-b-redis-eventos.txt" f="$OUT/paso4-b-redis-prometheus.txt"
  log "b) Redis caído: enfriando 30 s"
  docker compose start redis >/dev/null 2>&1; esperar_healthy redis; sleep 30
  local t0; t0=$(now); echo "inicio $(ts)" > "$ev"
  (
    sleep 75;  docker compose stop redis >/dev/null 2>&1; echo "redis apagado $(ts) $(now)" >> "$ev"; log ">>> Redis APAGADO"
    sleep 90;  docker compose start redis >/dev/null 2>&1; echo "redis encendido $(ts) $(now)" >> "$ev"; log ">>> Redis ENCENDIDO"
  ) &
  k6_run "$name"
  wait
  local t1; t1=$(now); echo "fin $(ts)" >> "$ev"
  local off on; off=$(awk '/apagado/{print $4}' "$ev"); on=$(awk '/encendido/{print $4}' "$ev")
  {
    echo "# Prueba b) Redis caído $((on - off)) s durante la carga"
    echo "## Respuestas 5xx de Django en toda la prueba"
    prom "sum(increase(django_http_responses_total_by_status_total{status=~\"5..\"}[$((t1 - t0))s])) or vector(0)" "$t1"
    echo "## Caché vista desde Django durante la caída (error = se leyó de PostgreSQL)"
    prom "round(sum by (result) (increase(techswap_product_cache_total[$((on - off))s])))" "$on"
    echo "## p95 del catálogo en Django: antes de la caída / durante la caída (s)"
    prom "histogram_quantile(0.95, sum by (le) (increase(django_http_requests_latency_seconds_by_view_method_bucket{view=~\"product-list|product-detail\"}[60s])))" "$off"
    prom "histogram_quantile(0.95, sum by (le) (increase(django_http_requests_latency_seconds_by_view_method_bucket{view=~\"product-list|product-detail\"}[$((on - off))s])))" "$on"
    echo "## Transacciones/s en PostgreSQL (techswap_products): antes / durante la caída"
    prom "round(rate(pg_stat_database_xact_commit{datname=\"techswap_products\"}[60s]), 0.1)" "$off"
    prom "round(rate(pg_stat_database_xact_commit{datname=\"techswap_products\"}[$((on - off))s]), 0.1)" "$on"
    echo "## Alerta RedisCaido"
    prom "max_over_time(ALERTS{alertname=\"RedisCaido\",alertstate=\"firing\"}[$((t1 - t0))s])" "$t1"
  } > "$f"
  log "Guardado $f"
}

# ---------------------------------------------------------------------------
# c) Rails caído: catálogo sigue, breaker se abre/cierra, outbox se vacía solo
# ---------------------------------------------------------------------------
prueba_rails() {
  local f="$OUT/paso4-c-rails.txt" probe="$OUT/paso4-c-rails-sondeo.csv"
  local product=p-101 down_for=${DOWN_FOR:-100}
  log "c) Rails caído: preparando (token obtenido ANTES de apagar Rails)"
  docker compose start rails-1 rails-2 >/dev/null 2>&1; esperar_healthy rails-1 rails-2
  local token; token=$(login buyer@techswap.dev)
  local before_events; before_events=$(docker compose exec -T rails-1 bin/rails runner 'puts ReputationEvent.where("event_id LIKE ?", "review:%").count' 2>/dev/null)
  echo "tipo,hora,http,segundos" > "$probe"
  local start_iso; start_iso=$(ts)

  # Sondas: catálogo cada 0,5 s y una reseña cada 5 s (genera eventos hacia Rails).
  ( while [ ! -f /tmp/techswap-stop-probe ]; do
      curl -s -o /dev/null -w "catalogo,$(date +%H:%M:%S),%{http_code},%{time_total}\n" "$B/api/products/" >> "$probe"
      sleep 0.5; done ) &
  local p1=$!
  ( i=0; while [ ! -f /tmp/techswap-stop-probe ]; do i=$((i + 1))
      curl -s -o /dev/null -w "resena,$(date +%H:%M:%S),%{http_code},%{time_total}\n" \
        -H "Authorization: Bearer $token" -H 'Content-Type: application/json' \
        -d "{\"rating\":5,\"performanceScore\":5,\"accuracyScore\":5,\"comment\":\"[prueba-resiliencia] reseña $i\"}" \
        "$B/api/products/$product/reviews/" >> "$probe"
      sleep 5; done ) &
  local p2=$!
  rm -f /tmp/techswap-stop-probe

  sleep 20
  local off_iso; off_iso=$(ts)
  docker compose stop rails-1 rails-2 >/dev/null 2>&1; log ">>> rails-1 y rails-2 APAGADOS"
  sleep "$down_for"
  local on_iso; on_iso=$(ts)
  docker compose start rails-1 rails-2 >/dev/null 2>&1; log ">>> rails-1 y rails-2 ENCENDIDOS"
  esperar_healthy rails-1 rails-2
  log "Esperando a que el outbox se vacíe (worker cada 60 s)…"
  local drained=""
  for _ in $(seq 1 60); do
    pend=$(prom 'techswap_reputation_outbox_pending' | awk -F'=> ' '/pending/{print $2}' | awk '{print $1}')
    [ "${pend:-1}" = 0 ] && { drained=$(ts); break; }
    sleep 5
  done
  sleep 20   # que se vean unos segundos de estado normal en las métricas
  touch /tmp/techswap-stop-probe; wait $p1 $p2 2>/dev/null || true; rm -f /tmp/techswap-stop-probe
  local end_iso; end_iso=$(ts)
  local after_events; after_events=$(docker compose exec -T rails-1 bin/rails runner 'puts ReputationEvent.where("event_id LIKE ?", "review:%").count' 2>/dev/null)
  local posted; posted=$(grep -c '^resena,.*,201,' "$probe" || true)

  {
    echo "# Prueba c) Rails caído (rails-1 y rails-2) — UTC"
    echo "inicio $start_iso · apagado $off_iso · encendido $on_iso · outbox vacío ${drained:-NO} · fin $end_iso"
    echo
    echo "## Sondas (catálogo cada 0,5 s; reseña cada 5 s): respuestas por código"
    awk -F, 'NR>1 {c[$1" HTTP "$3]++} END {for (k in c) print "  " k ": " c[k]}' "$probe" | sort
    echo "## Latencia de las reseñas (s): máx. y media"
    awk -F, '$1=="resena" {s+=$4; n++; if ($4>m) m=$4} END {printf "  media %.3f · máx %.3f (n=%d)\n", s/n, m, n}' "$probe"
    echo
    echo "## Reseñas creadas (201): $posted · eventos review:* aplicados en Rails: $before_events → $after_events (+$((after_events - before_events)))"
    echo "   (igual número = ningún evento perdido ni duplicado)"
    echo
    echo "## Estado del circuit breaker (peor worker por réplica; 0 cerrado, 1 semiabierto, 2 abierto)"
    prom_range "$start_iso" "$end_iso" 10s 'max by (instance) (techswap_rails_circuit_state)'
    echo
    echo "## Eventos pendientes en el outbox"
    prom_range "$start_iso" "$end_iso" 10s 'techswap_reputation_outbox_pending'
    echo
    echo "## Llamadas a Rails por resultado durante la prueba"
    prom "round(sum by (result) (increase(techswap_rails_calls_total[$(( $(now) - $(date -u -j -f %Y-%m-%dT%H:%M:%SZ "$start_iso" +%s 2>/dev/null || date -u -d "$start_iso" +%s) ))s])))"
    echo "## Aperturas del breaker"
    prom "round(sum by (job, instance) (increase(techswap_rails_circuit_opens_total[10m])))"
    echo "## Alertas durante la prueba"
    prom "max_over_time(ALERTS{alertstate=\"firing\",alertname=~\"CircuitBreakerAbierto|ReplicaCaida\"}[10m])"
  } > "$f"
  log "Guardado $f"

  # Limpieza: quitar del catálogo las reseñas de prueba (la reputación ya aplicada se mantiene).
  django_shell "from products.models import Review; from core.cache import bump_products_version; n=Review.objects.filter(comment__startswith='[prueba-resiliencia]').delete()[0]; bump_products_version(); print('reseñas de prueba eliminadas:', n)"
}

# ---------------------------------------------------------------------------
# d) Idempotencia de POST /api/transactions/
# ---------------------------------------------------------------------------
prueba_idempotencia() {
  local f="$OUT/paso4-d-idempotencia.txt"
  local token; token=$(login buyer@techswap.dev)
  local pids; pids=$(curl -s "$B/api/products/" | jq -r '[.[] | select(.active and .stock > 0)] | .[0:2] | .[].id')
  local p1 p2; p1=$(echo "$pids" | sed -n 1p); p2=$(echo "$pids" | sed -n 2p)
  local k1 k2; k1=$(uuidgen); k2=$(uuidgen)
  post() { # post <producto> <clave> → "HTTP replay id"
    local h; h=$(mktemp)
    local body; body=$(curl -s -D "$h" -H "Authorization: Bearer $token" -H 'Content-Type: application/json' \
      -H "Idempotency-Key: $2" -d "{\"productId\":\"$1\"}" "$B/api/transactions/")
    echo "HTTP $(head -1 "$h" | awk '{print $2}') · Idempotent-Replayed: $(grep -i '^idempotent-replayed' "$h" | tr -d '\r' | awk '{print $2}' || true) · id: $(echo "$body" | jq -r '.id // .detail')"
    rm -f "$h"
  }
  {
    echo "# Prueba d) Idempotencia — $(ts)"
    echo "Producto $p1 antes: $(curl -s "$B/api/products/$p1/" | jq -c '{stock, active}')"
    echo
    echo "## 1. Mismo POST dos veces seguidas (clave $k1)"
    echo "  1.º → $(post "$p1" "$k1")"
    echo "  2.º → $(post "$p1" "$k1")"
    echo "  Transacciones con esa clave en la BD: $(django_shell "from transactions.models import Transaction as T; print(T.objects.filter(idempotency_key='$k1').count())")"
    echo "  Producto $p1 después: $(curl -s "$B/api/products/$p1/" | jq -c '{stock, active}')  (stock descontado UNA vez)"
    echo
    echo "## 2. Dos POST SIMULTÁNEOS con la misma clave (clave $k2, producto $p2)"
    post "$p2" "$k2" > /tmp/techswap-idem-a & post "$p2" "$k2" > /tmp/techswap-idem-b & wait
    echo "  A → $(cat /tmp/techswap-idem-a)"
    echo "  B → $(cat /tmp/techswap-idem-b)"
    rm -f /tmp/techswap-idem-a /tmp/techswap-idem-b
    echo "  Transacciones con esa clave en la BD: $(django_shell "from transactions.models import Transaction as T; print(T.objects.filter(idempotency_key='$k2').count())")"
    echo
    echo "## 3. La misma clave reutilizada para OTRO producto"
    echo "  → $(post "$p2" "$k1")  (esperado: 422)"
  } | tee "$f"
}

# ---------------------------------------------------------------------------
# e) Backup + desastre + restauración (RTO y RPO)
# ---------------------------------------------------------------------------
prueba_backup() {
  local f="$OUT/paso4-e-backup.txt" stamp; stamp=$(date +%s)
  local p_pre="p-drp-antes-$stamp" p_post="p-drp-despues-$stamp"
  crear() { # crear <id> <título>
    django_shell "
from datetime import date
from products.models import Product
from core.cache import bump_products_version
Product.objects.create(id='$1', title='$2', category='SSD', price=1, description='Dato de prueba DRP',
  thumbnail_url='https://example.com/x.png', condition='Good', seller_id='0', seller_username='drp', created_at=date.today())
bump_products_version(); print('creado $1')"
  }
  existe() { curl -s -o /dev/null -w '%{http_code}' "$B/api/products/$1/"; }
  {
    echo "# Prueba e) Backup y restauración de techswap_products (Django) — $(ts)"
    echo
    echo "## 1. Dato de prueba ANTES del backup"
    crear "$p_pre" "Producto de prueba DRP (antes del backup)"
    echo "  GET /api/products/$p_pre/ → $(existe "$p_pre")"
    echo
    echo "## 2. Backup manual"
    docker compose exec -T backup /scripts/backup.sh 2>&1 | sed 's/^/  /'
    echo
    echo "## 3. Dato creado DESPUÉS del backup (se perderá: ilustra el RPO)"
    crear "$p_post" "Producto de prueba DRP (después del backup)"
    echo
    echo "## 4. DESASTRE: se borran las tablas del catálogo"
    local t_disaster; t_disaster=$(now)
    docker compose exec -T postgres psql -U postgres -d "$(grep ^DJANGO_DB_NAME .env | cut -d= -f2)" \
      -c "DROP TABLE products_review, products_product CASCADE;" 2>&1 | sed 's/^/  /'
    echo "  GET /api/products/ → $(curl -s -o /dev/null -w '%{http_code}' "$B/api/products/") (también Redis: se vacía en la restauración)"
    echo
    echo "## 5. Restauración: infra/backup/restore.sh django latest"
    local t0; t0=$(now)
    infra/backup/restore.sh django latest 2>&1 | sed 's/^/  /'
    local t1; t1=$(now)
    echo
    echo "## 6. Verificación"
    echo "  GET /api/products/ → $(curl -s -o /dev/null -w '%{http_code}' "$B/api/products/") · productos: $(curl -s "$B/api/products/" | jq length)"
    echo "  $p_pre (antes del backup)   → $(existe "$p_pre")  (esperado 200: el dato VOLVIÓ)"
    echo "  $p_post (después del backup) → $(existe "$p_post")  (esperado 404: perdido, dentro del RPO)"
    echo
    echo "## Tiempos"
    echo "  Restauración (script, de detener servicios a healthy): $((t1 - t0)) s  ← RTO técnico medido"
    echo "  Desde el desastre hasta el servicio restaurado:       $((t1 - t_disaster)) s"
    echo "  RPO: backup cada 1 h → como máximo 1 h de datos perdidos (aquí, lo creado después del backup)."
  } | tee "$f"
  django_shell "from products.models import Product; from core.cache import bump_products_version; Product.objects.filter(id__startswith='p-drp-').delete(); bump_products_version(); print('limpieza OK')" >/dev/null
}

case "${1:-}" in
  cache) prueba_cache ;;
  redis) prueba_redis ;;
  rails) prueba_rails ;;
  idempotencia) prueba_idempotencia ;;
  backup) prueba_backup ;;
  todas) prueba_idempotencia; prueba_backup; prueba_cache; prueba_redis; prueba_rails ;;
  *) sed -n '2,11p' "$0"; exit 1 ;;
esac
docker compose start django-1 django-2 rails-1 rails-2 redis >/dev/null 2>&1
log "Listo. Evidencia en $OUT/"
