// grok-mejoras-dic · fase 6: «npm test» = todas las pruebas unitarias (sin navegador ni emuladores).
//  · archivos *_test.mjs / *.test.mjs de esta carpeta que usan node:test → node --test
//  · *_test.mjs que son scripts de Node sin navegador → se ejecutan uno a uno (cuenta su código de salida)
// Las que abren Chrome (acceso, barra, circ, placa, viv…) y las de reglas (firebase/, npm run test:reglas) van aparte.
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = dirname(fileURLToPath(import.meta.url));
const L = readdirSync(DIR).filter((f) => /(_test|\.test)\.mjs$/.test(f)).sort();
const txt = (f) => readFileSync(`${DIR}/${f}`, 'utf8');
const conNodeTest = L.filter((f) => /from 'node:test'/.test(txt(f)));
const scripts = L.filter((f) => !conNodeTest.includes(f) && !/playwright/.test(txt(f)));
let mal = [];
const r = spawnSync(process.execPath, ['--test', ...conNodeTest], { cwd: DIR, stdio: 'inherit' });
if (r.status !== 0) mal.push('node --test');
for (const f of scripts) {
  const s = spawnSync(process.execPath, [f], { cwd: DIR, encoding: 'utf8' });
  const ok = s.status === 0; if (!ok) mal.push(f);
  console.log(`${ok ? '✔' : '✖'} ${f}${ok ? '' : '\n' + (s.stdout + s.stderr).split('\n').filter((l) => /FAIL|Error|✖/.test(l)).slice(0, 8).join('\n')}`);
}
console.log(`\n${conNodeTest.length} archivos con node:test + ${scripts.length} scripts de Node. ${mal.length ? 'FALLAN: ' + mal.join(', ') : 'TODO OK'}`);
process.exit(mal.length ? 1 : 0);
