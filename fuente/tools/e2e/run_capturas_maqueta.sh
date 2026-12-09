#!/usr/bin/env bash
# Capturas antes/después de la maquetación. Uso: MODO=antes|despues SITE=/ruta/sitio CAP_OUT=/ruta/ E2E_HTTP_PORT=9072 bash e2e/run_capturas_maqueta.sh
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_FS_PORT=8431 E2E_AUTH_PORT=9431 E2E_HTTP_PORT=${E2E_HTTP_PORT:-8742}
export PORTAL_BASE="http://127.0.0.1:${E2E_HTTP_PORT}/index.html"
(cd "${SITE:-../..}" && exec python3 -m http.server "$E2E_HTTP_PORT" --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-cap-maqueta.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.maqueta.json --only auth,firestore --project demo-portal "node ../e2e/capturas_maqueta.mjs"
