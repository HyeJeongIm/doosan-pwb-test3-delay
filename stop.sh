#!/usr/bin/env sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd); FILE="$ROOT/.pids"
if [ -f "$FILE" ]; then while IFS= read -r pid; do kill "$pid" 2>/dev/null || true; done < "$FILE"; rm -f "$FILE"; fi
