#!/usr/bin/env bash
# E2E de la protección de evidencias (P2-P4) y de los códigos de 6 cifras. Puertos propios: emuladores 8641/9641, web 8861.
# Variables: SITE (carpeta del sitio, por defecto la raíz del repo), FBCONF (config de emuladores), ANTES=1 (solo capturas), SHOTS (carpeta).
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
(cd firebase && node prepara-reglas.mjs profe@test.es)
PORT=${HTTP_PORT:-8861}
export E2E_FS_PORT=8641 E2E_AUTH_PORT=9641 PORTAL_BASE=http://127.0.0.1:$PORT/index.html
(cd "${SITE:-../..}" && exec python3 -m http.server $PORT --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-e2e-prot.log" 2>&1) & HTTP=$!
trap 'kill $HTTP 2>/dev/null || true' EXIT
cd firebase && npx firebase emulators:exec --config "${FBCONF:-firebase.validar.json}" --only auth,firestore --project demo-portal "node ../e2e/proteccion_e2e.mjs"
