#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script as root." >&2
  exit 1
fi

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
site_dir="/www/wwwroot/jolinai.com"

if [[ -d "/www/server/panel/vhost/nginx" ]]; then
  nginx_config="/www/server/panel/vhost/nginx/jolinai.com.conf"
else
  nginx_config="/etc/nginx/conf.d/jolinai.com.conf"
fi

if [[ -x "/www/server/nginx/sbin/nginx" ]]; then
  nginx_bin="/www/server/nginx/sbin/nginx"
elif command -v nginx >/dev/null 2>&1; then
  nginx_bin="$(command -v nginx)"
else
  echo "nginx is required but was not found." >&2
  exit 1
fi

if [[ ! -f "/etc/letsencrypt/live/jolinai.com/fullchain.pem" ]]; then
  echo "TLS certificate not found. Issue it before running this script; see README.md." >&2
  exit 1
fi

install -d -m 0755 "${site_dir}"
install -m 0644 "${repo_dir}/index.html" "${site_dir}/index.html"
install -m 0644 "${repo_dir}/content.js" "${site_dir}/content.js"
rm -rf "${site_dir}/assets.new"
cp -a "${repo_dir}/assets" "${site_dir}/assets.new"
rm -rf "${site_dir}/assets"
mv "${site_dir}/assets.new" "${site_dir}/assets"
find "${site_dir}" -type d -exec chmod 0755 {} +
find "${site_dir}" -type f -exec chmod 0644 {} +

install -m 0644 "${repo_dir}/deploy/nginx.conf" "${nginx_config}"
"${nginx_bin}" -t

if [[ -d "/www/server/panel/vhost/nginx" ]]; then
  "${nginx_bin}" -s reload
elif command -v systemctl >/dev/null 2>&1; then
  systemctl reload nginx
else
  "${nginx_bin}" -s reload
fi

echo "Deployed to ${site_dir}."
