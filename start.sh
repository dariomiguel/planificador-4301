#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PORT="${1:-8000}"
echo "Planificador SIV disponible en: http://localhost:${PORT}"
python3 -m http.server "$PORT"
