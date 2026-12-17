#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ ! -e .env ]; then
    umask 077
    db=$(openssl rand -hex 32)
    root=$(openssl rand -hex 32)
    (set -C; printf 'DB_PASSWORD=%s\nPOSTGRES_PASSWORD=%s\n' "$db" "$root" > .env)
fi
exec docker compose up --build -d --wait
