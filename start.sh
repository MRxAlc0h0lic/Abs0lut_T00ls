#!/bin/bash
# Abs0lut T00ls - start backend (port 3000) and frontend (port 5173) together
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "[abs0lut] Starting Abs0lut T00ls full stack..."

[ -f "$ROOT/server/.env" ] || cp "$ROOT/server/.env.example" "$ROOT/server/.env"
[ -d "$ROOT/server/node_modules" ] || (cd "$ROOT/server" && npm install)
[ -d "$ROOT/client/node_modules" ] || (cd "$ROOT/client" && npm install)

cleanup() {
    echo "[abs0lut] Stopping servers..."
    kill $(jobs -p) 2>/dev/null
    exit
}
trap cleanup SIGINT SIGTERM

(cd "$ROOT/server" && npm run dev) &
sleep 2
(cd "$ROOT/client" && npm run dev) &

echo "[abs0lut] Store:  http://localhost:5173"
echo "[abs0lut] API:    http://localhost:3000"
echo "[abs0lut] Admin:  admin / admin  (http://localhost:5173/login)"
wait
