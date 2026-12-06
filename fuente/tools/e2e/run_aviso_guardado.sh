#!/usr/bin/env bash
# E2E del aviso cuando falla el guardado del examen formal (emuladores propios).
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_FS_PORT=8395 E2E_AUTH_PORT=9405 E2E_HTTP_PORT=${E2E_HTTP_PORT:-8785}
export PORTAL_BASE="http://127.0.0.1:${E2E_HTTP_PORT}/index.html"
(cd "${SITE:-../..}" && python3 -m http.server "$E2E_HTTP_PORT" --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-e2e-aviso.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.aviso.json --only auth,firestore --project demo-portal "node ../e2e/aviso_guardado_e2e.mjs"
