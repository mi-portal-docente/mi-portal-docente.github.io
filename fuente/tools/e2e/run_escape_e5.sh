#!/usr/bin/env bash
# E2E del E5 «Mi propia empresa» (spin-off) y de I2 «Abrir escenario» con los emuladores (Auth + Firestore, reglas reales).
# Puertos propios (firebase.e5.json: 8395/9405, web 8795) para poder correr a la vez que las demás pruebas. Capturas en OUT5.
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_HTTP_PORT=${E2E_HTTP_PORT:-8795} E2E_FS_PORT=8395 E2E_AUTH_PORT=9405
(cd "${SITE:-../..}" && exec python3 -m http.server $E2E_HTTP_PORT --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-e5.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.e5.json --only auth,firestore --project demo-portal "node ../e2e/escape_e5_e2e.mjs"
