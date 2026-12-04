#!/usr/bin/env bash
# TechSwap – pruebas de elasticidad y tolerancia a fallos (paso 3).
#
#   infra/loadtest/pruebas-elasticidad.sh a      # 1 réplica de cada backend
#   infra/loadtest/pruebas-elasticidad.sh b      # 2 réplicas de cada backend
#   infra/loadtest/pruebas-elasticidad.sh c      # 2 réplicas, se apaga django-1 a mitad
#   infra/loadtest/pruebas-elasticidad.sh todas  # a, b y c seguidas (~16 min)
#
# Solo necesita Docker: k6 corre en su imagen oficial y las métricas se leen con
# promtool dentro del contenedor de Prometheus.
# Resultados en docs/evidencias/:
#   prueba-<x>-k6.txt          salida completa de k6 (resumen legible)
#   prueba-<x>-k6.json         resumen de k6 en JSON (--summary-export)
#   prueba-<x>-prometheus.txt  métricas del servidor durante la ventana de la prueba
#   prueba-<x>-eventos.txt     horas de inicio/fin y de cada acción (para buscar en Grafana)
set -euo pipefail

cd "$(dirname "$0")/../.."
OUT=docs/evidencias
mkdir -p "$OUT"

# Momento en que se apaga django-1 en la prueba c (segundos desde el inicio) y
# cuánto tiempo queda apagado. El perfil de carga dura 4 min:
# a los 135 s está subiendo de la carga normal al pico.
STOP_AT=${STOP_AT:-135}
DOWN_FOR=${DOWN_FOR:-60}
COOLDOWN=${COOLDOWN:-60}

ts()  { date -u +%Y-%m-%dT%H:%M:%SZ; }
log() { echo "[$(date +%H:%M:%S)] $*"; }

esperar_healthy() {
  for svc in "$@"; do
    for _ in $(seq 1 60); do
      state=$(docker compose ps "$svc" --format '{{.Health}}' 2>/dev/null || true)
      [ "$state" = "healthy" ] && break
      sleep 2
    done
    log "$svc: ${state:-sin estado}"
  done
}

replicas() { # replicas 1|2
  if [ "$1" = 1 ]; then
    docker compose stop django-2 rails-2 >/dev/null
    log "Réplicas activas: django-1, rails-1 (django-2 y rails-2 apagadas)"
  else
    docker compose start django-1 django-2 rails-1 rails-2 >/dev/null
    esperar_healthy django-1 django-2 rails-1 rails-2
    log "Réplicas activas: django-1, django-2, rails-1, rails-2"
  fi
  log "Enfriando ${COOLDOWN}s para partir de un estado estable…"
  sleep "$COOLDOWN"
}

k6_run() { # k6_run <nombre>
  local name=$1
  set +e  # k6 devuelve código != 0 si falla un umbral; igual se guardan los resultados
  docker compose --profile loadtest run --rm -e TEST_NAME="$name" k6 run \
    --summary-export="/resultados/${name}-k6.json" /scripts/techswap.js \
    2>&1 | tee "$OUT/${name}-k6.txt"
  set -e
}

prom() { # prom <hora-fin> <expr>
  docker compose exec -T prometheus promtool query instant --time="$1" http://localhost:9090 "$2" 2>&1
}

capturar_prometheus() { # capturar_prometheus <nombre> <segundos-ventana>
  local name=$1 win=$2 end
  end=$(date -u +%s)
  local w="${win}s"
  local f="$OUT/${name}-prometheus.txt"
  {
    echo "# Métricas de Prometheus durante ${name} (ventana ${w} que termina en $(date -u -r "$end" +%H:%M:%SZ 2>/dev/null || date -u -d "@$end" +%H:%M:%SZ))"
    echo; echo "## Peticiones atendidas por réplica (total en la ventana)"
    prom "$end" "round(sum by (instance) (increase(django_http_requests_latency_seconds_by_view_method_count{view!~\"prometheus-django-metrics|techswap.urls.health\"}[$w])))"
    prom "$end" "round(sum by (instance) (increase(http_server_requests_total{path!~\"/health|/metrics\"}[$w])))"
    echo; echo "## p95 de latencia medido en el servidor, por backend (s)"
    prom "$end" "histogram_quantile(0.95, sum by (le) (increase(django_http_requests_latency_seconds_by_view_method_bucket{view!~\"prometheus-django-metrics|techswap.urls.health\"}[$w])))"
    prom "$end" "histogram_quantile(0.95, sum by (le) (increase(http_server_request_duration_seconds_bucket{path!~\"/health|/metrics\"}[$w])))"
    echo; echo "## CPU máxima por contenedor (% de su límite, muestras de 1 min)"
    prom "$end" "round(100 * max_over_time((sum by (service) (rate(container_cpu_usage_seconds_total{service=~\"django-.|rails-.|postgres|nginx\"}[1m])) / (max by (service) (container_spec_cpu_quota{service=~\"django-.|rails-.|postgres|nginx\"}) / max by (service) (container_spec_cpu_period{service=~\"django-.|rails-.|postgres|nginx\"})))[$w:10s]))"
    echo; echo "## Memoria máxima por contenedor (MiB)"
    prom "$end" "round(max_over_time(max by (service) (container_memory_working_set_bytes{service=~\"django-.|rails-.|postgres|nginx\"})[$w:10s]) / 1048576)"
    echo; echo "## Respuestas 5xx en la ventana"
    prom "$end" "sum(increase(django_http_responses_total_by_status_total{status=~\"5..\"}[$w])) or vector(0)"
    prom "$end" "sum(increase(http_server_requests_total{code=~\"5..\"}[$w])) or vector(0)"
    echo; echo "## Alertas que llegaron a firing en la ventana"
    prom "$end" "max_over_time(ALERTS{alertstate=\"firing\"}[$w])"
    echo; echo "## Disponibilidad de réplicas (fracción del tiempo con up=1)"
    prom "$end" "avg_over_time(up{job=~\"django|rails\"}[$w])"
  } > "$f"
  log "Métricas guardadas en $f"
}

prueba() { # prueba <a|b|c>
  local x=$1 name="prueba-$1" ev="$OUT/prueba-$1-eventos.txt" t0
  case $x in
    a) replicas 1 ;;
    b|c) replicas 2 ;;
    *) echo "Prueba desconocida: $x" >&2; exit 1 ;;
  esac
  t0=$(date -u +%s)
  echo "inicio $(ts)" > "$ev"
  if [ "$x" = c ]; then
    (
      sleep "$STOP_AT"
      docker compose stop django-1 >/dev/null 2>&1
      echo "django-1 apagado $(ts)" >> "$ev"; log ">>> django-1 APAGADO"
      sleep "$DOWN_FOR"
      docker compose start django-1 >/dev/null 2>&1
      echo "django-1 encendido $(ts)" >> "$ev"; log ">>> django-1 ENCENDIDO"
    ) &
  fi
  k6_run "$name"
  wait
  echo "fin $(ts)" >> "$ev"
  capturar_prometheus "$name" $(( $(date -u +%s) - t0 ))
}

case "${1:-}" in
  a|b|c) prueba "$1" ;;
  todas) prueba a; prueba b; prueba c ;;
  *) sed -n '2,8p' "$0"; exit 1 ;;
esac

# Deja el sistema con las 4 réplicas activas.
docker compose start django-1 django-2 rails-1 rails-2 >/dev/null
log "Listo. Resultados en $OUT/"
