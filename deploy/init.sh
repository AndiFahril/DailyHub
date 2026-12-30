#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
test ! -e .env || { echo 'deploy/.env sudah ada, tidak ditimpa.' >&2; exit 1; }
domain=${1:?Masukkan nama domain}
email=${2:?Masukkan alamat surel untuk sertifikat}
printf '%s\n' "$domain" | grep -Eq '^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$' || { echo 'Nama domain tidak valid.' >&2; exit 1; }
printf '%s\n' "$email" | grep -Eq '^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$' || { echo 'Alamat surel tidak valid.' >&2; exit 1; }
test "$(printf '%s' "$domain$email" | wc -l)" -eq 0
command -v openssl >/dev/null
secret=$(openssl rand -hex 32)
pass=$(openssl rand -hex 32)
set -C
cat >.env <<CONFIG
DOMAIN=$domain
ACME_EMAIL=$email
MODE=personal
BOOTSTRAP_CODE=$secret
INVITE_CODE=
POSTGRES_PASSWORD=$pass
LEDGER_DB=dailyhub
KEEP_DAYS=14
LOG_LEVEL=info
CONFIG
echo 'Konfigurasi tersimpan di deploy/.env. Baca BOOTSTRAP_CODE di terminal pribadi.'
