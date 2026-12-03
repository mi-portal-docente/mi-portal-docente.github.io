#!/usr/bin/env bash
# E2E «sin las reglas nuevas»: usa las reglas ANTERIORES (commit be08aee, sin escapeVivo/escapeVoto/escapeRubrica ni puerta H)
# para comprobar que, si aún no se han desplegado, nada se rompe. Puertos propios (8187/9197), web 8797. OUT = capturas.
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1)}; export PATH="$JAVA_HOME/bin:$PATH"
D=$(mktemp -d); trap 'rm -rf "$D"; kill $HTTP 2>/dev/null || true' EXIT
git show be08aee:fuente/tools/firebase/firestore.rules | sed "s/'PROFESOR_EMAIL'/'profe@test.es'/g" > "$D/firestore.rules.viejas"
sed -e "s#firestore.rules.desplegar#$D/firestore.rules.viejas#" -e 's/8186/8187/;s/9196/9197/;s/9186/9187/;s/4486/4487/;s/4586/4587/' firebase/firebase.final.json > "$D/firebase.json"
export E2E_HTTP_PORT=${E2E_HTTP_PORT:-8797} E2E_FS_PORT=8187 E2E_AUTH_PORT=9197
(cd "${SITE:-../..}" && python3 -m http.server $E2E_HTTP_PORT --bind 127.0.0.1 >"${TMPDIR:-/tmp}/http-sinreglas.log" 2>&1) & HTTP=$!
cd firebase && npx firebase emulators:exec --config "$D/firebase.json" --only auth,firestore --project demo-portal "node ../e2e/escape_final_sinreglas_e2e.mjs"
