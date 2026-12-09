#!/bin/sh
set -eu
cd /workspace
mkdir -p /workspace/.data/pglite /workspace/.data/files /workspace/.data/backups /workspace/.data/temporary
export PGLITE_DATA_DIR="${PGLITE_DATA_DIR:-/workspace/.data/pglite}"
export DATA_DIR="${DATA_DIR:-/workspace/.data}"
node scripts/preview.mjs stop || true
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  exit 0
fi
npm run dev >>/tmp/app-startup.log 2>&1 &

