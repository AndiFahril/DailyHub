#!/bin/sh
set -eu
while true; do
  if sh /opt/ledger/backup.sh; then
    sleep 86400
  else
    echo "Pencadangan gagal, mencoba lagi dalam 15 menit." >&2
    sleep 900
  fi
done
