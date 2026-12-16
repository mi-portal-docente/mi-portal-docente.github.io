// E2E fase 5 (grok-mejoras-dic): historial que solo crece (entregas con su intento y cambios de nota), emuladores y reglas reales.
//   bash e2e/run_historial.sh
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
const FSP = process.env.E2E_FS_PORT || '8641', AUP = process.env.E2E_AUTH_PORT || '9641';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8861/index.html'; const ANTES = !!process.env.ANTES; const SHOTS = process.env.SHOTS || '';
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let fallos = 0; const ok = (t, c, i = '') => { if (ANTES) return; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|net::ERR|Failed to load resource/i.test(t);
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre, viewport = { width: 1280, height: 900 }) {
  const ctx = await b.newContext({ viewport });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage();
  await pg.addInitScript(() => { window.__dialogosNativos = true; try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ } window.print = () => {}; });
  pg.on('console', (m) => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', (e) => { errores.push(`[${nombre}] pageerror: ${e.message}`); });
  pg.on('dialog', (d) => d.accept());
  return { ctx, pg };
}
const gate = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 30000 });
async function loginGoogle(pg, email) {
  await gate(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const ex = pop.locator(`text=${email}`); if (await ex.count()) await ex.first().click();
  else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) { await gate(pg); await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go'); }
const tachar = (pg) => pg.addStyleTag({ content: '.pn-code,.gate-code,[data-codigo]{background:#1d1d1f!important;color:transparent!important;border-radius:4px}' }).catch(() => { });
const sh = async (pg, n) => { if (!SHOTS) return; await tachar(pg); await pg.waitForTimeout(1200); await pg.screenshot({ path: `${SHOTS}/${n}.png` }); };
const V = (v) => v instanceof Date ? { timestampValue: v.toISOString() } : v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(V) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
const poner = async (ruta, obj) => { const r = await fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }); if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); };
const listar = async (col) => { const L = []; let tok = ''; do { const j = await (await fetch(`${REST}/${col}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); (j.documents || []).forEach((d) => L.push(d)); tok = j.nextPageToken || ''; } while (tok); return L; };
const leer = async (ruta) => { const r = await fetch(`${REST}/${ruta}`, owner); return r.ok ? r.json() : null; };
const num = (f) => f == null ? null : +(f.doubleValue ?? f.integerValue);
const campos = (f) => { const o = {}; for (const [k, v] of Object.entries(f || {})) o[k] = v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? (v.nullValue !== undefined ? null : v.mapValue ? campos(v.mapValue.fields) : v.booleanValue ?? v.timestampValue)); return o; };
const VIEJAS = !!process.env.REGLAS_VIEJAS; // reglas de main (sin historial): todo tiene que seguir funcionando igual
const hist = async () => (await listar('historial')).map((d) => campos(d.fields));
try {
  const P = await contexto('profesor');
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', 'Grupo de prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '8');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'eee') !== (await cb.isChecked())) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]'); await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  await P.pg.waitForTimeout(800);
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].pop(); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
  // ---- alumno: entrega y re-entrega (dos intentos con montajes distintos; la entrega conserva el mejor)
  const A = await contexto('alumno3'); await A.pg.goto(BASE); await loginAlumno(A.pg, G.codigo, 3, '333333'); await A.pg.waitForSelector('#cover .btn-enter, #subjects', { timeout: 30000 });
  const entrega = (datos, intento) => A.pg.evaluate(([d, i]) => window.PORTAL.entregar({ practica: 'n2', tipo: 'circuitos', titulo: 'Evaluación · Nivel 2', datos: d, intento: i }).then(() => 'ok', (e) => 'error: ' + (e?.mensaje || e)), [datos, intento]);
  const r1 = await entrega({ montaje: '{"intento":1}', aciertos: '3/4 circuitos', comprobacion: { ok: false, nota: 7.5 } }, { montaje: '{"intento":1}', aciertos: '3/4 circuitos', comprobacion: { ok: false, nota: 7.5 } });
  await A.pg.waitForTimeout(1500);
  const r2 = await entrega({ montaje: '{"intento":1}', aciertos: '3/4 circuitos', comprobacion: { ok: false, nota: 7.5 } }, { montaje: '{"intento":2}', aciertos: '1/4 circuitos', comprobacion: { ok: false, nota: 2.5 } });
  await A.pg.waitForTimeout(2500);
  let H = (await hist()).filter((h) => h.tipo === 'entrega');
  if (VIEJAS) { ok('reglas de main: las dos entregas entran igual y no hay historial', r1 === 'ok' && r2 === 'ok' && H.length === 0, `${r1} ${r2} ${H.length}`); }
  else ok('dos entregas → dos entradas en el historial', r1 === 'ok' && r2 === 'ok' && H.length === 2, `${r1} ${r2} ${H.length}`);
  if (!VIEJAS) ok('cada una con el montaje de SU intento (la 2.ª, aunque la entrega conserve el mejor)', H.some((h) => h.datos?.montaje === '{"intento":2}' && h.datos?.comprobacion?.nota === 2.5) && H.some((h) => h.datos?.montaje === '{"intento":1}'));
  // ---- profesor: pone nota y la cambia desde el panel
  const nota = async (v) => { await P.pg.goto(BASE + '#panel/entregas'); await P.pg.waitForSelector(`[data-ent="${G.id}_3_n2"]`, { timeout: 30000 }); await P.pg.click(`[data-ent="${G.id}_3_n2"]`); await P.pg.waitForSelector('#pnDetalle input[name=nota]');
    await P.pg.fill('#pnDetalle input[name=nota]', v); await P.pg.click('#pnNotaForm button[type=submit]'); await P.pg.waitForFunction(() => /Guardad/.test(document.querySelector('#pnNotaMsg')?.textContent || ''), null, { timeout: 15000 }); await P.pg.waitForTimeout(1500); };
  await nota('6.5'); await nota('8.25'); await nota('8.25');
  H = (await hist()).filter((h) => h.tipo === 'nota');
  if (!VIEJAS) ok('cambios de nota: anterior → nueva, uno por cambio (guardar igual no repite)', H.length === 2 && H.some((h) => h.antes === null && h.nota === 6.5) && H.some((h) => h.antes === 6.5 && h.nota === 8.25), JSON.stringify(H.map((h) => [h.antes, h.nota])));
  if (!VIEJAS) ok('con fecha del servidor y referencia a la entrega', H.every((h) => !!h.fecha && h.ref === `${G.id}_3_n2` && h.al === `${G.id}_3`));
  const e = campos((await leer(`entregas/${G.id}_3_n2`)).fields); ok('la entrega sigue igual que siempre (nota 8,25, mejor montaje)', e.nota === 8.25 && e.datos.montaje === '{"intento":1}');
  // ---- «Exportar todo»: el historial completo (más de una página de consulta, en orden) y nada de otros grupos
  if (!VIEJAS) {
    for (let i = 0; i < 45; i++) await poner(`historial/semilla${String(i).padStart(2, '0')}`, { tipo: 'nota', col: 'entregas', ref: `${G.id}_5_n1`, al: `${G.id}_5`, grupo: G.id, numero: 5, antes: i, nota: i + 1, fecha: new Date(Date.UTC(2026, 0, 1, 0, 44 - i)) });
    await poner('historial/otroGrupo', { tipo: 'nota', col: 'entregas', ref: 'zz_1_n1', al: 'zz_1', grupo: 'zz', numero: 1, antes: 1, nota: 2 });
    const total = (await hist()).filter((h) => h.grupo === G.id).length;
    await P.pg.goto(BASE + '#panel/ajustes'); await P.pg.waitForSelector('[data-ap=exportarCurso]', { timeout: 20000 });
    const [dl] = await Promise.all([P.pg.waitForEvent('download', { timeout: 60000 }), P.pg.click('[data-ap=exportarCurso]')]);
    const cp = JSON.parse((await import('node:fs')).readFileSync(await dl.path(), 'utf8')); const HX = cp.colecciones.historial || [];
    ok('«Exportar todo» lleva el historial completo del grupo (entregas, notas y 45 más)', HX.length === total && total === 4 + 45, `${HX.length}/${total}`);
    ok('sin entradas de otros grupos y sin avisos de lectura', !HX.some((h) => h.grupo === 'zz') && !cp.noLeidas, JSON.stringify(cp.noLeidas || ''));
    const sem = HX.filter((h) => /^semilla/.test(h.id)).map((h) => h.id); ok('en orden de fecha (del más antiguo al más reciente)', sem.join() === [...sem].sort().reverse().join(), sem.slice(0, 3).join());
  }
} catch (e) { console.log('FAIL excepción: ' + (e?.stack || e)); fallos++; }
await b.close();
if (errores.length) { console.log('Errores de consola:\n' + errores.slice(0, 10).join('\n')); fallos += errores.length; }
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
