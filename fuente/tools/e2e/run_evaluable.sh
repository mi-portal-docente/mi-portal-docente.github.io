#!/usr/bin/env bash
# E2E de «Cuenta para la evaluación» (fase 27) con emuladores propios (8397/9407, web 8737).
# EVAL_ANTES=1 solo hace las capturas con el portal de main (MAIN_BUNDLE y MAIN_AULA_CSS).
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_FS_PORT=8397 E2E_AUTH_PORT=9407 E2E_HTTP_PORT=${E2E_HTTP_PORT:-8737} FASES=${FASES:-27}
(cd "${SITE:-../..}" && exec python3 -m http.server "$E2E_HTTP_PORT" --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-e2e-evaluable.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.evaluable.json --only auth,firestore --project demo-portal "node ../e2e/plataforma_e2e.mjs"
