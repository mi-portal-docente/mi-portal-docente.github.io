#!/usr/bin/env bash
# E2E de lo final del escape room (escaparate y votos, «Mi historia» e informe PDF, rúbrica y evidencias) con emuladores.
# Puertos propios (firebase.final.json: Firestore 8186, Auth 9196) para no chocar con otros emuladores. OUT = capturas.
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_HTTP_PORT=${E2E_HTTP_PORT:-8796} E2E_FS_PORT=8186 E2E_AUTH_PORT=9196
(cd "${SITE:-../..}" && python3 -m http.server $E2E_HTTP_PORT --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-final.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.final.json --only auth,firestore --project demo-portal "node ../e2e/escape_final_e2e.mjs"
