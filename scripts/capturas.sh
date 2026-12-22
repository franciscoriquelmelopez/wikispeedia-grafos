#!/usr/bin/env bash
# Capturas de las pantallas de la web (escritorio y móvil) con Firefox sin interfaz (para el README).
# Uso: scripts/capturas.sh  (necesita firefox y que web/datos exista: make web-datos)
set -euo pipefail
cd "$(dirname "$0")/.."
PUERTO=8799
python3 -m http.server "$PUERTO" --bind 127.0.0.1 --directory web >/dev/null 2>&1 &
SERVIDOR=$!
trap 'kill $SERVIDOR' EXIT
sleep 1
mkdir -p capturas
for p in inicio expres tranquila soloida pasajeros ministro cerrada plano carrera fin; do
  for tam in "1280,1500 escritorio" "390,1600 movil"; do
    set -- $tam
    PERFIL=$(mktemp -d)
    timeout 90 firefox --headless --no-remote --profile "$PERFIL" --window-size="$1" \
      --screenshot "$PWD/capturas/$p-$2.png" "http://127.0.0.1:$PUERTO/?captura&ejemplo#$p" >/dev/null 2>&1 || true
    rm -rf "$PERFIL"
    echo "  capturas/$p-$2.png"
  done
done
