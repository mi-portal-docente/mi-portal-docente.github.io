#!/usr/bin/env bash
# E2E de «Práctica de examen» de vivienda (emuladores Auth + Firestore propios: 8445/9445, web 8745).
# Uso: [SITE=/ruta/sitio] [CAP_OUT=/ruta/] [E2E_HTTP_PORT=8745] bash e2e/run_practica.sh
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_FS_PORT=8445 E2E_AUTH_PORT=9445 E2E_HTTP_PORT=${E2E_HTTP_PORT:-8745}
export PORTAL_BASE="http://127.0.0.1:${E2E_HTTP_PORT}/index.html"
(cd "${SITE:-../..}" && exec python3 -m http.server "$E2E_HTTP_PORT" --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-e2e-practica.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.practica.json --only auth,firestore --project demo-portal "node ../e2e/${E2E:-practica_examen_e2e.mjs}"
