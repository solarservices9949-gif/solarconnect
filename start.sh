#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="/Users/harsha/.local/node/bin:$PATH"

echo "Starting SolarConnect Backend (port 5001) & Frontend (port 5173)..."
npm --prefix "$ROOT_DIR/backend" start &
BACK_PID=$!

npm --prefix "$ROOT_DIR/frontend" run dev &
FRONT_PID=$!

trap "kill $BACK_PID $FRONT_PID 2>/dev/null || true" EXIT INT TERM
wait
