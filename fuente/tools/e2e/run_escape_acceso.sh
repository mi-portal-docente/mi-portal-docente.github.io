#!/usr/bin/env bash
# E2E del acceso por tarea del escape room y de sus resultados, con emuladores propios (8421/9421, web 8741).
# ACCESO_ANTES=1: solo capturas con el portal de main (MAIN_APP y MAIN_PORTAL = bundles de main). OUT = carpeta de capturas.
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_FS_PORT=8421 E2E_AUTH_PORT=9421 E2E_HTTP_PORT=${E2E_HTTP_PORT:-8741}
(cd "${SITE:-../..}" && exec python3 -m http.server "$E2E_HTTP_PORT" --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-escape-acceso.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.acceso.json --only auth,firestore --project demo-portal "node ../e2e/escape_acceso_e2e.mjs"
