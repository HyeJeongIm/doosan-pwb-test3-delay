#!/usr/bin/env sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PID_FILE="$ROOT/.pids"
[ -f "$PID_FILE" ] && "$ROOT/stop.sh" || true
PYTHON=""
for c in python3 python; do if "$c" -c 'import sys' >/dev/null 2>&1; then PYTHON=$c; break; fi; done
[ -n "$PYTHON" ] || { echo "Python 3.11+ required"; exit 1; }
command -v node >/dev/null; command -v npm >/dev/null
"$PYTHON" -c 'import sys; assert sys.version_info >= (3,11), "Python 3.11+ required"'
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<22||(a===22&&b<12))process.exit(1)'
BACKEND_PORT=${BACKEND_PORT:-9000}; FRONTEND_PORT=${FRONTEND_PORT:-5173}
[ -f "$ROOT/backend/.env" ] || cp "$ROOT/backend/dev.env" "$ROOT/backend/.env"
# Keep a single deterministic local CORS origin; do not append duplicates on repeated launches.
sed -i.bak '/^CORS_ORIGINS=/d' "$ROOT/backend/.env" && rm -f "$ROOT/backend/.env.bak"
printf 'CORS_ORIGINS=http://127.0.0.1:%s\n' "$FRONTEND_PORT" >> "$ROOT/backend/.env"
"$PYTHON" -m venv "$ROOT/.venv"
if [ -f "$ROOT/.venv/Scripts/activate" ]; then . "$ROOT/.venv/Scripts/activate"; else . "$ROOT/.venv/bin/activate"; fi
(cd "$ROOT/backend" && pip install . && alembic upgrade head && python -c 'from app.seed import seed; seed()' && uvicorn app.main:app --host 0.0.0.0 --port "$BACKEND_PORT") & BACK_PID=$!
(cd "$ROOT/frontend" && npm install && BACKEND_PORT="$BACKEND_PORT" npm run dev -- --port "$FRONTEND_PORT") & FRONT_PID=$!
printf '%s\n%s\n' "$BACK_PID" "$FRONT_PID" > "$PID_FILE"
echo "UI: http://127.0.0.1:$FRONTEND_PORT  API health: http://127.0.0.1:$BACKEND_PORT/health"
echo "담당자 planner/planner123! · 책임자 manager/manager123!"
wait
