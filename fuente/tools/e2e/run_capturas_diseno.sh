#!/usr/bin/env bash
# Capturas de auditoría de diseño (emuladores, datos de prueba). Puertos propios.
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
export E2E_HTTP_PORT=${E2E_HTTP_PORT:-8960} E2E_FS_PORT=8260 E2E_AUTH_PORT=9360
if command -v ss >/dev/null && ss -ltn | grep -q ":$E2E_HTTP_PORT "; then echo "Puerto HTTP $E2E_HTTP_PORT ocupado. Usa E2E_HTTP_PORT libre." >&2; exit 1; fi
(cd "${SITE:-../..}" && exec python3 -m http.server $E2E_HTTP_PORT --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-diseno.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config firebase.diseno.json --only auth,firestore --project demo-portal "node ../e2e/capturas_diseno.mjs"
