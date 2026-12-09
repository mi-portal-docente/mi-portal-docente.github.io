#!/usr/bin/env bash
# Capturas de la práctica de examen. Uso: MODO=antes|despues SITE=/ruta/sitio CAP_OUT=/ruta/ E2E_HTTP_PORT=8746 bash e2e/run_capturas_practica.sh
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_FS_PORT=8431 E2E_AUTH_PORT=9431 E2E_HTTP_PORT=${E2E_HTTP_PORT:-8746}
export PORTAL_BASE="http://127.0.0.1:${E2E_HTTP_PORT}/index.html"
(cd "${SITE:-../..}" && exec python3 -m http.server "$E2E_HTTP_PORT" --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-cap-practica.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.maqueta.json --only auth,firestore --project demo-portal "node ../e2e/capturas_practica.mjs"
