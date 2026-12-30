#!/bin/sh
set -eu
umask 077
: "${PGDATABASE:?PGDATABASE harus diisi}"
dir=${BACKUP_DIR:-/backups}
days=${KEEP_DAYS:-14}
case "$days" in ''|*[!0-9]*|0) echo "KEEP_DAYS harus bilangan bulat positif" >&2; exit 1;; esac
mkdir -p "$dir"
file="$dir/ledger-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
trap 'rm -f "$file.part"' EXIT
pg_dump -Fc --no-owner --no-acl --file="$file.part" "$PGDATABASE"
pg_restore --list "$file.part" >/dev/null
mv "$file.part" "$file"
touch "$dir/.last-ok"
find "$dir" -name 'ledger-*.dump' -type f -mtime "+$((days-1))" -delete
printf '%s\n' "$file"
