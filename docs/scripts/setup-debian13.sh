#!/usr/bin/env bash
# Debain 13 (Trixie) setup script for Node.js API + Angular SPA hosting with Nginx, PM2, MySQL, Redis, FTP (vsftpd), and Let's Encrypt.
# This script is idempotent where possible. Re-running should be safe.
# Usage (as root or with sudo):
#   DOMAIN=scenariste.tuxfarm.ovh EMAIL=admin@example.com \
#   FTP_USER=deployer FTP_PASSWORD='StrongPass123!' \
#   MYSQL_DB=appdb MYSQL_USER=appuser MYSQL_PASSWORD='StrongDBPass!' \
#   APP_ROOT=/var/www/scenariste \
#   ./setup-debian13.sh
#
# Notes:
# - Ensure your domain's DNS A record points to this server BEFORE requesting certificates.
# - API gateway should listen on 127.0.0.1:4000 for the /api proxy to work (as in this repo).
# - Angular build files should be uploaded to APP_ROOT (default /var/www/scenariste).
# - FTP uses vsftpd with passive ports 40000-40100.

set -euo pipefail

#-------------- Config from env with defaults --------------
DOMAIN="${DOMAIN:-scenariste.tuxfarm.ovh}"
EMAIL="${EMAIL:-}"
APP_ROOT="${APP_ROOT:-/var/www/scenariste}"
API_PROXY_TARGET="${API_PROXY_TARGET:-http://127.0.0.1:4000}" # API Gateway default
FTP_USER="${FTP_USER:-}"            # optional; if set, a local user is created
FTP_PASSWORD="${FTP_PASSWORD:-}"    # required if FTP_USER is set
PASV_MIN_PORT="${PASV_MIN_PORT:-40000}"
PASV_MAX_PORT="${PASV_MAX_PORT:-40100}"
PASV_ADDRESS="${PASV_ADDRESS:-}"

# Optional MySQL DB bootstrap
MYSQL_DB="${MYSQL_DB:-}"
MYSQL_USER="${MYSQL_USER:-}"
MYSQL_PASSWORD="${MYSQL_PASSWORD:-}"

#-------------- Preconditions --------------
if [[ "$(id -u)" -ne 0 ]]; then
  echo "[ERROR] This script must be run as root (use sudo)." >&2
  exit 1
fi

if ! grep -qi 'debian' /etc/os-release || ! grep -q 'VERSION_CODENAME=trixie' /etc/os-release; then
  echo "[WARN] This script is optimized for Debian 13 (trixie). Continuing anyway..."
fi

# Detect public IP for FTP passive mode address if not provided
if [[ -z "$PASV_ADDRESS" ]]; then
  PASV_ADDRESS=$(curl -fsS ifconfig.me || true)
fi

#-------------- System update --------------
echo "==> Updating system packages"
apt-get update -y
apt-get upgrade -y

#-------------- Base tools --------------
echo "==> Installing base packages"
apt-get install -y ca-certificates curl gnupg lsb-release git ufw software-properties-common

#-------------- Node.js LTS --------------
echo "==> Installing Node.js LTS"
curl -fsSL https://deb.nodesource.com/setup_lts.x | bash -
apt-get install -y nodejs build-essential
node -v || true
npm -v || true

#-------------- MySQL Server --------------
echo "==> Installing MySQL Server"
DEBIAN_FRONTEND=noninteractive apt-get install -y mysql-server
systemctl enable --now mysql

if [[ -n "$MYSQL_DB" && -n "$MYSQL_USER" && -n "$MYSQL_PASSWORD" ]]; then
  echo "==> Creating MySQL database and user"
  mysql -u root <<SQL
CREATE DATABASE IF NOT EXISTS \`$MYSQL_DB\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$MYSQL_USER'@'%' IDENTIFIED BY '$MYSQL_PASSWORD';
GRANT ALL PRIVILEGES ON \`$MYSQL_DB\`.* TO '$MYSQL_USER'@'%';
FLUSH PRIVILEGES;
SQL
fi

#-------------- Redis --------------
echo "==> Installing Redis"
apt-get install -y redis-server
systemctl enable --now redis-server

#-------------- PM2 --------------
echo "==> Installing PM2"
npm i -g pm2
pm2 update
pm2 startup systemd -u root --hp /root >/tmp/pm2-startup.txt || true

#-------------- Nginx --------------
echo "==> Installing Nginx"
apt-get install -y nginx
systemctl enable --now nginx

#-------------- UFW --------------
echo "==> Configuring UFW"
ufw --force enable || true
ufw allow OpenSSH || true
ufw allow 'Nginx Full' || true
# FTP ports
ufw allow 20/tcp || true
ufw allow 21/tcp || true
ufw allow ${PASV_MIN_PORT}:${PASV_MAX_PORT}/tcp || true

#-------------- vsftpd (FTP) --------------
echo "==> Installing and configuring vsftpd"
apt-get install -y vsftpd

# Backup original config once
if [[ ! -f /etc/vsftpd.conf.orig ]]; then
  cp /etc/vsftpd.conf /etc/vsftpd.conf.orig
fi

cat >/etc/vsftpd.conf <<VSFTPD
listen=NO
listen_ipv6=YES
anonymous_enable=NO
local_enable=YES
write_enable=YES
local_umask=022
dirmessage_enable=YES
use_localtime=YES
xferlog_enable=YES
connect_from_port_20=YES
chroot_local_user=YES
allow_writeable_chroot=YES
pam_service_name=vsftpd
rsa_cert_file=/etc/ssl/certs/ssl-cert-snakeoil.pem
rsa_private_key_file=/etc/ssl/private/ssl-cert-snakeoil.key
ssl_enable=NO
pasv_enable=Yes
pasv_min_port=${PASV_MIN_PORT}
pasv_max_port=${PASV_MAX_PORT}
# If server has public IP; set it here
pasv_address=${PASV_ADDRESS}
# Limits
max_clients=50
max_per_ip=5
VSFTPD

# Create APP_ROOT and FTP user if requested
echo "==> Creating web root at ${APP_ROOT}"
mkdir -p "$APP_ROOT"

if [[ -n "$FTP_USER" ]]; then
  if [[ -z "$FTP_PASSWORD" ]]; then
    echo "[ERROR] FTP_USER set but FTP_PASSWORD is empty." >&2
    exit 1
  fi
  # Create user if not exists, with home at APP_ROOT and no shell
  if ! id "$FTP_USER" >/dev/null 2>&1; then
    useradd -d "$APP_ROOT" -s /usr/sbin/nologin "$FTP_USER"
  fi
  echo "$FTP_USER:$FTP_PASSWORD" | chpasswd
  chown -R "$FTP_USER":"$FTP_USER" "$APP_ROOT"
else
  chown -R www-data:www-data "$APP_ROOT"
fi

systemctl restart vsftpd
systemctl enable vsftpd

#-------------- Nginx site for Angular + API proxy --------------
SITE_PATH="/etc/nginx/sites-available/${DOMAIN}.conf"
if [[ ! -f "$SITE_PATH" ]]; then
  echo "==> Writing Nginx site ${DOMAIN}"
  cat >"$SITE_PATH" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

    root ${APP_ROOT};
    index index.html;

    # Angular SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy to Node.js gateway
    location /api/ {
        proxy_pass ${API_PROXY_TARGET}/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINX
  ln -sf "$SITE_PATH" "/etc/nginx/sites-enabled/${DOMAIN}.conf"
fi

nginx -t
systemctl reload nginx

#-------------- Certbot (Let's Encrypt) --------------
echo "==> Installing Certbot (Let's Encrypt)"
apt-get install -y certbot python3-certbot-nginx

if [[ -n "$EMAIL" ]]; then
  echo "==> Requesting certificate for ${DOMAIN}"
  if certbot --nginx -n --agree-tos -m "$EMAIL" -d "$DOMAIN" --redirect; then
    echo "[OK] Certificate obtained and HTTPS enabled for ${DOMAIN}"
  else
    echo "[WARN] Certbot failed. Check DNS and Nginx reachability, then rerun: certbot --nginx -d ${DOMAIN} -m ${EMAIL} --agree-tos --redirect"
  fi
else
  echo "[INFO] EMAIL not provided; skipping automatic certificate request. You can run later: certbot --nginx -d ${DOMAIN} -m you@example.com --agree-tos --redirect"
fi

#-------------- Summary --------------
echo "\n===== Setup complete ====="
echo "Domain:           ${DOMAIN}"
echo "Web root:         ${APP_ROOT}"
echo "API proxy target: ${API_PROXY_TARGET}"
echo "Nginx site:       /etc/nginx/sites-available/${DOMAIN}.conf"
echo "FTP:              vsftpd enabled (ports 21, passive ${PASV_MIN_PORT}-${PASV_MAX_PORT})"
if [[ -n "$FTP_USER" ]]; then
  echo "FTP user:         ${FTP_USER} (home: ${APP_ROOT})"
fi
if [[ -n "$MYSQL_DB" ]]; then
  echo "MySQL:            DB ${MYSQL_DB}, user ${MYSQL_USER}"
fi

echo "\nNext steps:"
echo "- Deploy your API processes (gateway on 127.0.0.1:4000) with PM2 and set them to start on boot."
echo "- Upload your Angular dist/ files to ${APP_ROOT} (via FTP or scp)."
echo "- If you skipped certbot, issue HTTPS certificate with: certbot --nginx -d ${DOMAIN} -m <email> --agree-tos --redirect"