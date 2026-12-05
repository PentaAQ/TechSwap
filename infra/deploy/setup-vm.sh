#!/usr/bin/env bash
# TechSwap – prepara una VM Ubuntu 24.04 LTS recién creada (se ejecuta UNA vez,
# como root). Desde tu Mac:
#
#   ssh -i ~/.ssh/techswap_azure azureuser@<IP> 'sudo bash -s' < infra/deploy/setup-vm.sh
#
# Hace (y se puede repetir sin romper nada):
#   1. Actualiza el sistema e instala git, curl, ufw y unattended-upgrades.
#   2. Instala Docker Engine y el plugin compose desde el repositorio oficial de
#      Docker, con rotación de logs (10 MB × 3 por contenedor) para no llenar el disco.
#   3. Crea el usuario "techswap" SIN sudo, dueño de la app (/home/techswap/TechSwap).
#      Está en el grupo docker para poder usar "docker compose".
#   4. Firewall ufw: deniega todo lo entrante salvo 22 (SSH), 80 (HTTP) y 443 (HTTPS).
#      El NSG de Azure es la primera barrera (22 solo desde tu IP); ufw es la segunda.
#   5. Actualizaciones automáticas de seguridad (unattended-upgrades), SIN reinicio
#      automático, para que la VM no se reinicie sola durante la demo.
#   6. Swap de 2 GB como colchón ante picos de memoria (la VM no trae swap).
set -euo pipefail

APP_USER=${APP_USER:-techswap}
SWAP_SIZE=${SWAP_SIZE:-2G}
export DEBIAN_FRONTEND=noninteractive

[ "$(id -u)" -eq 0 ] || { echo "Ejecuta como root: sudo bash -s < setup-vm.sh" >&2; exit 1; }
. /etc/os-release
[ "$ID" = ubuntu ] || { echo "Pensado para Ubuntu (encontrado: $ID)" >&2; exit 1; }

log() { echo; echo "==> $*"; }

log "1/6 Paquetes base"
apt-get update -q
apt-get -y -q upgrade
apt-get install -y -q ca-certificates curl git gnupg ufw unattended-upgrades jq

log "2/6 Docker Engine + compose (repositorio oficial de Docker)"
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -q
  apt-get install -y -q docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
mkdir -p /etc/docker
cat > /etc/docker/daemon.json <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
EOF
systemctl enable docker >/dev/null
systemctl restart docker
docker --version
docker compose version

log "3/6 Usuario sin privilegios: $APP_USER"
if ! id "$APP_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$APP_USER"
fi
usermod -aG docker "$APP_USER"
# Sin sudo: no está en el grupo sudo ni en sudoers.
deluser "$APP_USER" sudo >/dev/null 2>&1 || true
id "$APP_USER"

log "4/6 Firewall ufw (22, 80, 443)"
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp  comment 'SSH (el NSG lo limita a la IP del administrador)'
ufw allow 80/tcp  comment 'HTTP TechSwap'
ufw allow 443/tcp comment 'HTTPS TechSwap'
ufw --force enable
ufw status verbose

log "5/6 Actualizaciones automáticas de seguridad"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
cat > /etc/apt/apt.conf.d/52techswap-unattended <<'EOF'
// Solo el origen de seguridad (valor por defecto de Ubuntu) y sin reinicio automático.
Unattended-Upgrade::Automatic-Reboot "false";
EOF
systemctl enable --now unattended-upgrades >/dev/null
unattended-upgrade --dry-run >/dev/null 2>&1 && echo "unattended-upgrades: OK"

log "6/6 Swap de $SWAP_SIZE"
if ! swapon --show | grep -q /swapfile; then
  fallocate -l "$SWAP_SIZE" /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
sysctl -w vm.swappiness=10 >/dev/null
echo 'vm.swappiness=10' > /etc/sysctl.d/99-techswap.conf
free -h

echo
echo "VM lista. Siguiente paso, desde tu Mac: infra/deploy/deploy.sh <usuario>@<IP>"
