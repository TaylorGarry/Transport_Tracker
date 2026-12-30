#!/bin/bash
# Supervisor for the combined Valhalla + Node.js container.
# Runs as PID 1. Handles SIGTERM/SIGINT from Docker stop.
set -eu

VALHALLA_CONFIG="${VALHALLA_CONFIG:-/custom_files/valhalla.json}"
VALHALLA_THREADS="${VALHALLA_THREADS:-1}"
VALHALLA_BASE_URL="${VALHALLA_BASE_URL:-http://127.0.0.1:8002}"
export VALHALLA_BASE_URL

if [ ! -r "$VALHALLA_CONFIG" ]; then
  echo "[startup] Valhalla config is missing: $VALHALLA_CONFIG" >&2
  exit 1
fi

valhalla_service "$VALHALLA_CONFIG" "$VALHALLA_THREADS" &
valhalla_pid=$!
node_pid=""
stopping=0

# shutdown is called by the TERM/INT trap.
# It signals both children and then waits for them.
shutdown() {
  stopping=1
  echo "[supervisor] Shutting down." >&2
  kill -TERM "$valhalla_pid" 2>/dev/null || true
  if [ -n "$node_pid" ]; then
    kill -TERM "$node_pid" 2>/dev/null || true
  fi
  # Wait individually so bash does not block on a single wait call.
  wait "$valhalla_pid" 2>/dev/null || true
  if [ -n "$node_pid" ]; then
    wait "$node_pid" 2>/dev/null || true
  fi
  echo "[supervisor] Both processes stopped." >&2
}
trap shutdown TERM INT

# Wait for Valhalla to become ready before starting Node.
attempt=0
until node -e \
  'fetch(process.argv[1]+"/status",{signal:AbortSignal.timeout(1000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))' \
  "$VALHALLA_BASE_URL"; do
  if ! kill -0 "$valhalla_pid" 2>/dev/null; then
    wait "$valhalla_pid" || true
    echo "[startup] Valhalla exited before becoming ready." >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 150 ]; then
    echo "[startup] Valhalla did not become ready within 150 seconds." >&2
    exit 1
  fi
  sleep 1
done
echo "[startup] Valhalla is ready; starting backend."

node /app/dist/src/server.js &
node_pid=$!

# Monitor both children. We cannot use 'wait -n' reliably as PID 1 because
# bash defers trap execution until after 'wait -n' returns in non-interactive
# shells, which prevents SIGTERM from being handled promptly.
# Instead, poll both PIDs in a tight loop so the trap fires between iterations.
set +e
while true; do
  # Check Valhalla
  if ! kill -0 "$valhalla_pid" 2>/dev/null; then
    wait "$valhalla_pid"; valhalla_exit=$?
    if [ "$stopping" -eq 0 ]; then
      echo "[supervisor] Valhalla exited unexpectedly (status $valhalla_exit); stopping container." >&2
      kill -TERM "$node_pid" 2>/dev/null || true
      wait "$node_pid" 2>/dev/null || true
    fi
    exit "$valhalla_exit"
  fi
  # Check Node
  if ! kill -0 "$node_pid" 2>/dev/null; then
    wait "$node_pid"; node_exit=$?
    if [ "$stopping" -eq 0 ]; then
      echo "[supervisor] Node.js exited unexpectedly (status $node_exit); stopping container." >&2
      kill -TERM "$valhalla_pid" 2>/dev/null || true
      wait "$valhalla_pid" 2>/dev/null || true
    fi
    exit "$node_exit"
  fi
  sleep 1
done
