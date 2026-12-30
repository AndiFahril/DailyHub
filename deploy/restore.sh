#!/bin/sh
set -eu
file=${1:?Tentukan berkas dump}
dest=${2:?Tentukan nama database baru}
case "$dest" in ''|*[!a-z0-9_]*|[0-9]*) echo "Nama database tujuan tidak valid." >&2; exit 1;; esac
test "${#dest}" -le 60
test "$dest" != "${PGDATABASE:?PGDATABASE harus diisi}"
pg_restore -l "$file" >/dev/null
createdb --maintenance-db=postgres "$dest"
pg_restore --single-transaction --exit-on-error --no-owner --no-acl -d "$dest" "$file"
psql -X -v ON_ERROR_STOP=1 -d "$dest" -c 'SELECT count(*) AS akun FROM "User"; SELECT count(*) AS entri FROM "Entry";'
