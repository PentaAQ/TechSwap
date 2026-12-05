#!/usr/bin/env bash
# TechSwap – genera el .env de PRODUCCIÓN con secretos aleatorios NUEVOS.
# Se ejecuta en tu Mac. El archivo nunca va a git (.gitignore) y se copia a la VM
# por SSH con infra/deploy/deploy.sh.
#
#   infra/deploy/generar-env.sh <host-principal> [hosts-extra...] [--https] [--salida archivo] [--force]
#
#   <host-principal>  nombre con el que se abrirá la tienda, p. ej.
#                     techswap-demo.brazilsouth.cloudapp.azure.com (o la IP pública)
#   hosts-extra       otros nombres aceptados por Django, p. ej. la IP pública
#   --https           PUBLIC_ORIGIN con https:// (solo si se configura TLS)
#   --salida          archivo de salida (por defecto: .env.prod en la raíz del repo)
#   --force           sobrescribe un archivo existente (¡cambia TODOS los secretos!)
#
# Copia externa de backups (opcional): si al ejecutarlo existen las variables
# AZURE_BACKUP_CONTAINER_URL y AZURE_BACKUP_SAS en el entorno, se escriben en el
# archivo; si no, quedan vacías y se rellenan después (Fase B).
#
# No imprime ningún secreto. La contraseña de Grafana se consulta con:
#   grep GRAFANA_ADMIN_PASSWORD .env.prod
set -euo pipefail

cd "$(dirname "$0")/../.."

scheme=http
out=.env.prod
force=0
hosts=()
while [ $# -gt 0 ]; do
  case "$1" in
    --https)  scheme=https ;;
    --salida) out=$2; shift ;;
    --force)  force=1 ;;
    -h|--help) sed -n '2,21p' "$0"; exit 0 ;;
    -*) echo "Opción desconocida: $1" >&2; exit 1 ;;
    *)  hosts+=("$1") ;;
  esac
  shift
done

[ ${#hosts[@]} -ge 1 ] || { sed -n '2,21p' "$0"; exit 1; }
for h in "${hosts[@]}"; do
  [[ "$h" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "Host no válido: $h (solo nombre o IP, sin http:// ni puerto)" >&2; exit 1; }
done
if [ -e "$out" ] && [ $force -eq 0 ]; then
  echo "Ya existe $out. No lo sobrescribo para no perder sus secretos (usa --force si de verdad quieres regenerarlo)." >&2
  exit 1
fi
command -v openssl >/dev/null || { echo "Falta openssl" >&2; exit 1; }

hex() { openssl rand -hex "$1"; }                    # solo [0-9a-f]: seguro en URLs
pass() { openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | head -c "$1"; }

primary=${hosts[0]}
allowed=$(IFS=,; echo "${hosts[*]}")

umask 077
tmp=$(mktemp "${out}.XXXXXX")
trap 'rm -f "$tmp"' EXIT

cat > "$tmp" <<EOF
# TechSwap – .env de PRODUCCIÓN (VM de Azure). Generado el $(date -u +%Y-%m-%dT%H:%M:%SZ)
# por infra/deploy/generar-env.sh. NO subir a git. Se copia a la VM con deploy.sh.

# En la VM, cualquier "docker compose ..." usa también el override de producción.
COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml

# --- Acceso público ---------------------------------------------------------
HTTP_PORT=80
PUBLIC_ORIGIN=${scheme}://${primary}
DJANGO_ALLOWED_HOSTS=${allowed}
RAILS_ALLOW_ALL_HOSTS=true

# --- PostgreSQL ---------------------------------------------------------------
POSTGRES_PASSWORD=$(hex 32)
DJANGO_DB_NAME=techswap_products
DJANGO_DB_USER=techswap_django
DJANGO_DB_PASSWORD=$(hex 32)
RAILS_DB_NAME=techswap_community
RAILS_DB_USER=techswap_rails
RAILS_DB_PASSWORD=$(hex 32)

# --- Secretos de aplicación ---------------------------------------------------
DJANGO_SECRET_KEY=$(hex 50)
SECRET_KEY_BASE=$(hex 64)
JWT_SHARED_SECRET=$(hex 32)
INTERNAL_API_SECRET=$(hex 32)

# --- Redis --------------------------------------------------------------------
REDIS_PASSWORD=$(hex 32)

# --- Backups ------------------------------------------------------------------
BACKUP_INTERVAL_SECONDS=3600
BACKUP_KEEP=7
# Copia externa en Azure Blob Storage (otra región). SAS del contenedor con
# permisos solo de crear/escribir (sin leer, listar ni borrar). Entre comillas
# simples: el token lleva "&".
AZURE_BACKUP_CONTAINER_URL='${AZURE_BACKUP_CONTAINER_URL:-}'
AZURE_BACKUP_SAS='${AZURE_BACKUP_SAS:-}'
BACKUP_BLOB_PREFIX=techswap

# --- Monitoreo ----------------------------------------------------------------
GRAFANA_ADMIN_USER=admin
GRAFANA_ADMIN_PASSWORD=$(pass 24)
EOF

mv "$tmp" "$out"
trap - EXIT
chmod 600 "$out"

echo "Generado $out (permisos 600) con secretos nuevos."
echo "  PUBLIC_ORIGIN        = ${scheme}://${primary}"
echo "  DJANGO_ALLOWED_HOSTS = ${allowed}"
if [ -n "${AZURE_BACKUP_SAS:-}" ]; then
  echo "  Copia externa        = configurada"
else
  echo "  Copia externa        = PENDIENTE (AZURE_BACKUP_CONTAINER_URL / AZURE_BACKUP_SAS vacías)"
fi
echo "Contraseña de Grafana: grep GRAFANA_ADMIN_PASSWORD $out"
