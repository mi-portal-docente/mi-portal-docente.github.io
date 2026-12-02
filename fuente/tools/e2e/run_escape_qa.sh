#!/usr/bin/env bash
# QA del escape room como alumno con los emuladores (Auth + Firestore). OUT = carpeta de capturas.
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_HTTP_PORT=${E2E_HTTP_PORT:-8779}
(cd "${SITE:-../..}" && python3 -m http.server $E2E_HTTP_PORT --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-qa.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --only auth,firestore --project demo-portal "node ../e2e/escape_qa_e2e.mjs"
