#!/bin/sh
# TechSwap – backup de PostgreSQL (corre dentro del contenedor "backup").
#
#   /scripts/backup.sh          una pasada (backup manual):
#                               docker compose exec backup /scripts/backup.sh
#   /scripts/backup.sh --loop   servicio: una pasada al arrancar y luego cada
#                               BACKUP_INTERVAL_SECONDS (3600 = cada hora)
#
# Por cada base de BACKUP_DATABASES:
#   /backups/<base>/<base>_AAAAMMDD_HHMMSS.dump   (pg_dump -Fc: formato custom,
#                                                  comprimido, apto para pg_restore)
#   conserva solo los BACKUP_KEEP más recientes (7 por defecto).
# Escribe /metrics/backup.prom para node-exporter (textfile collector):
# Prometheus alerta si el último backup es demasiado antiguo o si falló.
#
# Copia externa (paso 5, opcional): si están definidas AZURE_BACKUP_CONTAINER_URL
# (https://<cuenta>.blob.core.windows.net/<contenedor>) y AZURE_BACKUP_SAS (token
# SAS del contenedor, sin "?", solo permisos de crear/escribir), cada backup se
# sube además a Azure Blob Storage como <prefijo>/<base>/<archivo>.dump.
# Si la subida falla, el backup local se conserva y se marca la métrica
# techswap_backup_offsite_last_run_success = 0 (alerta BackupExternoFallido).
# Requiere curl (imagen infra/backup/Dockerfile) y salida a internet.
set -u

DATABASES=${BACKUP_DATABASES:?Falta BACKUP_DATABASES}
KEEP=${BACKUP_KEEP:-7}
INTERVAL=${BACKUP_INTERVAL_SECONDS:-3600}
DEST=/backups
METRICS=/metrics/backup.prom
BLOB_URL=${AZURE_BACKUP_CONTAINER_URL:-}
BLOB_SAS=${AZURE_BACKUP_SAS:-}
BLOB_PREFIX=${BACKUP_BLOB_PREFIX:-techswap}

log() { echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"; }

# Valor anterior de una métrica (para conservar el último éxito si esta pasada falla).
offsite_enabled() { [ -n "$BLOB_URL" ] && [ -n "$BLOB_SAS" ]; }

# Sube un archivo a Blob Storage (Put Blob). El token SAS nunca se imprime.
upload_blob() { # upload_blob <archivo> <base>
  url="${BLOB_URL%/}/$BLOB_PREFIX/$2/$(basename "$1")"
  curl -fsS -o /dev/null --retry 3 --retry-delay 5 --connect-timeout 10 --max-time 600 \
    -X PUT -T "$1" \
    -H "x-ms-blob-type: BlockBlob" \
    -H "Content-Type: application/octet-stream" \
    "$url?$BLOB_SAS"
}

prev() { # prev <métrica> <base>
  [ -f "$METRICS" ] && grep "^$1{database=\"$2\"}" "$METRICS" | awk '{print $2}' | tail -1
}

run_once() {
  tmp="$METRICS.tmp"
  {
    echo "# HELP techswap_backup_last_success_timestamp_seconds Hora (unix) del último backup correcto."
    echo "# TYPE techswap_backup_last_success_timestamp_seconds gauge"
  } > "$tmp.ts"
  : > "$tmp.rest"
  : > "$tmp.off"
  status=0
  for db in $DATABASES; do
    mkdir -p "$DEST/$db"
    file="$DEST/$db/${db}_$(date -u +%Y%m%d_%H%M%S).dump"
    start=$(date +%s)
    if pg_dump -Fc -Z 6 -d "$db" -f "$file.part" && mv "$file.part" "$file"; then
      end=$(date +%s)
      size=$(stat -c %s "$file")
      log "OK  $db → $(basename "$file") ($size bytes, $((end - start)) s)"
      echo "techswap_backup_last_success_timestamp_seconds{database=\"$db\"} $end" >> "$tmp.ts"
      {
        echo "techswap_backup_last_run_success{database=\"$db\"} 1"
        echo "techswap_backup_last_size_bytes{database=\"$db\"} $size"
        echo "techswap_backup_last_duration_seconds{database=\"$db\"} $((end - start))"
      } >> "$tmp.rest"
      if offsite_enabled; then
        if upload_blob "$file" "$db"; then
          log "    copia externa OK → $BLOB_PREFIX/$db/$(basename "$file")"
          echo "techswap_backup_offsite_last_success_timestamp_seconds{database=\"$db\"} $(date +%s)" >> "$tmp.off"
          echo "techswap_backup_offsite_last_run_success{database=\"$db\"} 1" >> "$tmp.off"
        else
          status=1
          log "ERROR subiendo $db a Blob Storage (el backup local sí está)"
          last=$(prev techswap_backup_offsite_last_success_timestamp_seconds "$db")
          [ -n "$last" ] && echo "techswap_backup_offsite_last_success_timestamp_seconds{database=\"$db\"} $last" >> "$tmp.off"
          echo "techswap_backup_offsite_last_run_success{database=\"$db\"} 0" >> "$tmp.off"
        fi
      fi
      # Retención: borrar todo lo que exceda los KEEP más recientes.
      ls -1t "$DEST/$db"/*.dump 2>/dev/null | tail -n +$((KEEP + 1)) | while read -r old; do
        rm -f "$old" && log "    retención: borrado $(basename "$old")"
      done
    else
      status=1
      rm -f "$file.part"
      log "ERROR haciendo backup de $db"
      last=$(prev techswap_backup_last_success_timestamp_seconds "$db")
      [ -n "$last" ] && echo "techswap_backup_last_success_timestamp_seconds{database=\"$db\"} $last" >> "$tmp.ts"
      echo "techswap_backup_last_run_success{database=\"$db\"} 0" >> "$tmp.rest"
    fi
    echo "techswap_backup_files{database=\"$db\"} $(ls -1 "$DEST/$db"/*.dump 2>/dev/null | wc -l)" >> "$tmp.rest"
  done
  {
    cat "$tmp.ts"
    echo "# HELP techswap_backup_last_run_success 1 si el último intento de backup funcionó."
    echo "# TYPE techswap_backup_last_run_success gauge"
    grep '^techswap_backup_last_run_success' "$tmp.rest"
    echo "# HELP techswap_backup_last_size_bytes Tamaño del último backup correcto."
    echo "# TYPE techswap_backup_last_size_bytes gauge"
    grep '^techswap_backup_last_size_bytes' "$tmp.rest"
    echo "# HELP techswap_backup_last_duration_seconds Duración del último backup correcto."
    echo "# TYPE techswap_backup_last_duration_seconds gauge"
    grep '^techswap_backup_last_duration_seconds' "$tmp.rest"
    echo "# HELP techswap_backup_files Backups conservados por base."
    echo "# TYPE techswap_backup_files gauge"
    grep '^techswap_backup_files' "$tmp.rest"
    if [ -s "$tmp.off" ]; then
      echo "# HELP techswap_backup_offsite_last_success_timestamp_seconds Hora (unix) de la última copia correcta a Blob Storage."
      echo "# TYPE techswap_backup_offsite_last_success_timestamp_seconds gauge"
      grep '^techswap_backup_offsite_last_success' "$tmp.off"
      echo "# HELP techswap_backup_offsite_last_run_success 1 si la última copia a Blob Storage funcionó."
      echo "# TYPE techswap_backup_offsite_last_run_success gauge"
      grep '^techswap_backup_offsite_last_run_success' "$tmp.off"
    fi
  } > "$tmp"
  chmod 644 "$tmp"
  mv "$tmp" "$METRICS"   # escritura atómica: node-exporter nunca lee un archivo a medias
  rm -f "$tmp.ts" "$tmp.rest" "$tmp.off"
  return $status
}

if [ "${1:-}" = "--loop" ]; then
  log "Servicio de backup: bases [$DATABASES], cada ${INTERVAL}s, se conservan $KEEP por base"
  if offsite_enabled; then
    log "Copia externa activada: ${BLOB_URL%/}/$BLOB_PREFIX/ (token SAS oculto)"
  fi
  trap 'log "Deteniendo"; exit 0' TERM INT
  while true; do
    run_once
    sleep "$INTERVAL" &
    wait $!
  done
else
  run_once
fi
