#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
if [ -f .env ]; then
  printf '%s\n' '.env already exists; no changes made.'
  exit 0
fi
umask 077
password=$(openssl rand -hex 24)
printf 'POSTGRES_DB=careeros\nPOSTGRES_USER=careeros\nPOSTGRES_PASSWORD=%s\n' "$password" > .env
printf '%s\n' 'Created local .env with a generated password.'
