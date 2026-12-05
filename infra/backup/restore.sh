#!/usr/bin/env bash
# TechSwap – restaurar una base de datos desde un backup (se ejecuta en el host).
#
#   infra/backup/restore.sh django            # último backup de Django
#   infra/backup/restore.sh rails latest      # último backup de Rails
#   infra/backup/restore.sh django <archivo>  # uno concreto (ver lista con: list)
#   infra/backup/restore.sh django list       # lista los backups disponibles
#   infra/backup/restore.sh django 'https://<cuenta>.blob.core.windows.net/<contenedor>/<ruta>.dump?<SAS-de-lectura>'
#                                             # descarga el backup desde Azure Blob
#                                             # Storage (copia externa) y lo restaura
#
# Pasos:
#   1. Detiene los servicios que escriben en esa base (para no restaurar con
#      escrituras en curso).
#   2. Cierra las conexiones que queden y ejecuta pg_restore --clean en UNA sola
#      transacción (si algo falla, la base queda como estaba).
#   3. Django: vacía la caché de Redis (si no, se servirían datos de antes).
#   4. Vuelve a encender los servicios y espera a que estén healthy.
# Al final imprime el tiempo total: es el RTO real de la restauración
# (incluida la descarga, si el backup viene de Blob Storage).
set -euo pipefail

cd "$(dirname "$0")/../.."
set -a; . ./.env; set +a

target=${1:-}
choice=${2:-latest}

case "$target" in
  django)
    DB=$DJANGO_DB_NAME; ROLE=$DJANGO_DB_USER
    SERVICES=(django-1 django-2 reputation-worker) ;;
  rails)
    DB=$RAILS_DB_NAME;  ROLE=$RAILS_DB_USER
    SERVICES=(rails-1 rails-2) ;;
  *)
    sed -n '2,20p' "$0"; exit 1 ;;
esac

log() { echo "[$(date +%H:%M:%S)] $*"; }
in_backup() { docker compose exec -T backup "$@"; }

if [ "$choice" = list ]; then
  in_backup sh -c "ls -lh /backups/$DB/ | tail -n +2"
  exit 0
fi

t0=$(date +%s)
if [ "$choice" = latest ]; then
  file=$(in_backup sh -c "ls -1t /backups/$DB/*.dump 2>/dev/null | head -1")
elif [[ "$choice" == https://* ]]; then
  # Copia externa: se descarga dentro del contenedor backup (tiene curl y salida
  # a internet en producción). El nombre se toma de la URL sin el token SAS.
  name=$(basename "${choice%%\?*}")
  file="/backups/$DB/$name"
  log "Descargando $name desde Blob Storage"
  in_backup sh -c 'mkdir -p "$(dirname "$2")" && curl -fsS --retry 3 --max-time 600 -o "$2.part" "$1" && mv "$2.part" "$2"' \
    _ "$choice" "$file" || { echo "No se pudo descargar el backup (¿SAS caducado o sin permiso de lectura?)" >&2; exit 1; }
  log "    descargado: $(in_backup sh -c "stat -c %s '$file'") bytes en $(( $(date +%s) - t0 )) s"
else
  file="/backups/$DB/$(basename "$choice")"
fi
[ -n "$file" ] && in_backup test -f "$file" || { echo "No existe el backup: ${file:-ninguno}" >&2; exit 1; }

log "Restaurando $DB desde $(basename "$file")"

log "1/4 Deteniendo ${SERVICES[*]}"
docker compose stop "${SERVICES[@]}" >/dev/null 2>&1

log "2/4 pg_restore (--clean, una sola transacción)"
in_backup psql -q -d postgres -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB' AND pid <> pg_backend_pid();" >/dev/null
in_backup pg_restore -d "$DB" --clean --if-exists --no-owner --role="$ROLE" \
  --single-transaction --exit-on-error "$file"

if [ "$target" = django ]; then
  log "3/4 Vaciando la caché del catálogo en Redis"
  docker compose exec -T redis sh -c \
    'redis-cli -a "$REDIS_PASSWORD" --no-auth-warning --scan --pattern "techswap:*" | xargs -r redis-cli -a "$REDIS_PASSWORD" --no-auth-warning DEL >/dev/null' \
    || log "    (Redis no disponible: la caché expira sola en ≤60 s)"
else
  log "3/4 (Rails no usa caché)"
fi

log "4/4 Encendiendo ${SERVICES[*]}"
docker compose start "${SERVICES[@]}" >/dev/null 2>&1
for svc in "${SERVICES[@]}"; do
  for _ in $(seq 1 60); do
    [ "$(docker compose ps "$svc" --format '{{.Health}}')" = healthy ] && break
    sleep 2
  done
  log "    $svc: $(docker compose ps "$svc" --format '{{.Health}}')"
done

t1=$(date +%s)
log "Restauración completa en $((t1 - t0)) s (RTO medido)"
