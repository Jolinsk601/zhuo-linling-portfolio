#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script as root." >&2
  exit 1
fi

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
site_dir="/var/www/zhuo-linling-portfolio"
nginx_config="/etc/nginx/conf.d/zhuo-linling-portfolio.conf"

command -v nginx >/dev/null 2>&1 || {
  echo "nginx is required but was not found." >&2
  exit 1
}

install -d -m 0755 "${site_dir}"
install -m 0644 "${repo_dir}/index.html" "${site_dir}/index.html"
rm -rf "${site_dir}/assets.new"
cp -a "${repo_dir}/assets" "${site_dir}/assets.new"
rm -rf "${site_dir}/assets"
mv "${site_dir}/assets.new" "${site_dir}/assets"
find "${site_dir}" -type d -exec chmod 0755 {} +
find "${site_dir}" -type f -exec chmod 0644 {} +

install -m 0644 "${repo_dir}/deploy/nginx.conf" "${nginx_config}"
nginx -t

if command -v systemctl >/dev/null 2>&1; then
  systemctl reload nginx
else
  nginx -s reload
fi

echo "Deployed to ${site_dir}."
