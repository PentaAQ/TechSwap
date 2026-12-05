#!/usr/bin/env bash
# TechSwap – despliega (o actualiza) la app en la VM. Se ejecuta en tu Mac.
#
#   infra/deploy/deploy.sh <usuario-admin>@<IP-o-DNS> [--env .env.prod] [--key ~/.ssh/techswap_azure] [--branch main]
#
# Pasos:
#   1. Comprueba que el .env de producción existe y no tiene valores "change-me".
#   2. En la VM, como el usuario sin privilegios "techswap": clona el repo público
#      (o lo actualiza con git pull --ff-only) en la rama indicada (main).
#      La VM despliega lo que está en GitHub: haz push antes de desplegar.
#   3. Copia el .env por SSH (NUNCA por git) a /home/techswap/TechSwap/.env, con
#      permisos 600.
#   4. docker compose up -d --build (el .env define COMPOSE_FILE con el override
#      de producción) y espera a que todos los servicios estén healthy.
#
# Requisito previo (una sola vez): infra/deploy/setup-vm.sh en la VM.
set -euo pipefail

cd "$(dirname "$0")/../.."

target=""
env_file=.env.prod
key=${SSH_KEY:-$HOME/.ssh/techswap_azure}
branch=main
while [ $# -gt 0 ]; do
  case "$1" in
    --env)    env_file=$2; shift ;;
    --key)    key=$2; shift ;;
    --branch) branch=$2; shift ;;
    -h|--help) sed -n '2,16p' "$0"; exit 0 ;;
    -*) echo "Opción desconocida: $1" >&2; exit 1 ;;
    *)  target=$1 ;;
  esac
  shift
done
[ -n "$target" ] || { sed -n '2,16p' "$0"; exit 1; }

APP_USER=techswap
APP_DIR=/home/$APP_USER/TechSwap
# URL pública https del repo (sin credenciales): la VM no necesita acceso de escritura.
repo_url=${REPO_URL:-$(git remote get-url origin | sed -E 's#^git@github.com:#https://github.com/#')}

log() { echo "[$(date +%H:%M:%S)] $*"; }
SSH=(ssh -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)
[ -f "$key" ] && SSH+=(-i "$key")
remote() { "${SSH[@]}" "$target" "$@"; }

# 1. El .env de producción
[ -f "$env_file" ] || { echo "No existe $env_file. Genéralo con infra/deploy/generar-env.sh" >&2; exit 1; }
if grep -q 'change-me' "$env_file"; then
  echo "$env_file todavía tiene valores change-me" >&2; exit 1
fi
if [ "$(git rev-parse HEAD)" != "$(git rev-parse "origin/$branch" 2>/dev/null || true)" ]; then
  log "AVISO: tu HEAD local no coincide con origin/$branch. La VM desplegará lo que está en GitHub."
fi

# 2. Código
log "Actualizando el código en $target:$APP_DIR (rama $branch, $repo_url)"
remote "sudo -u $APP_USER -H bash -s -- '$repo_url' '$branch' '$APP_DIR'" <<'EOF'
set -euo pipefail
repo=$1; branch=$2; dir=$3
if [ -d "$dir/.git" ]; then
  git -C "$dir" fetch --quiet origin "$branch"
  git -C "$dir" checkout --quiet "$branch"
  git -C "$dir" pull --quiet --ff-only origin "$branch"
else
  git clone --quiet --branch "$branch" "$repo" "$dir"
fi
echo "    commit desplegado: $(git -C "$dir" log -1 --format='%h %s')"
EOF

# 3. Secretos: por SSH, con permisos 600, nunca por git
log "Copiando $env_file → $APP_DIR/.env (600)"
remote "sudo -u $APP_USER -H sh -c 'umask 077; cat > $APP_DIR/.env'" < "$env_file"

# 4. Construir y levantar
log "docker compose up -d --build (puede tardar varios minutos la primera vez)"
remote "sudo -u $APP_USER -H bash -s -- '$APP_DIR'" <<'EOF'
set -euo pipefail
cd "$1"
grep -q '^COMPOSE_FILE=.*docker-compose.prod.yml' .env || { echo "El .env no define COMPOSE_FILE con docker-compose.prod.yml" >&2; exit 1; }
docker compose up -d --build --remove-orphans

echo "    esperando a que todos los servicios estén healthy (máx. 10 min)…"
for _ in $(seq 1 120); do
  pending=$(docker compose ps --format '{{.Service}} {{.Health}}' | awk '$2 != "healthy" && $2 != ""' | wc -l)
  [ "$pending" -eq 0 ] && break
  sleep 5
done
docker compose ps --format 'table {{.Service}}\t{{.Status}}'
docker compose ps -a --format '{{.Service}} {{.Status}}' | grep -E 'migrate' || true
if [ "$pending" -ne 0 ]; then
  echo "ATENCIÓN: hay servicios que no llegaron a healthy" >&2
  exit 1
fi
EOF

log "Despliegue completo."
