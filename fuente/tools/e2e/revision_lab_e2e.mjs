// E2E (emuladores Auth + Firestore) de la revisión del profesor en los laboratorios (grok-mejoras-dic, fase 2):
// «Recalcular desde el montaje» (recibida frente a recalculada, sin guardar nada), nota con dos decimales, «sin nota»
// frente a «NP» (no presentado) y el intento que cuenta. Las entregas se siembran por REST y se comprueba que no cambian.
//   bash e2e/run_revision_lab.sh        (ANTES=1 solo hace capturas, para comparar con main)
import { chromium } from 'playwright-core';
import { EVALS_VIV, modeloExamen } from '../src/viv/evaluacion.js';
import { modeloSolucion, practica } from '../src/viv/practicas.js';
const FSP = process.env.E2E_FS_PORT || '8641', AUP = process.env.E2E_AUTH_PORT || '9641';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8861/index.html'; const PROJ = 'demo-portal'; const ANTES = !!process.env.ANTES;
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let fallos = 0; const ok = (c, t, i = '') => { if (ANTES) return; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); if (!c) fallos++; };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|Failed to load resource/i.test(t);
const SHOTS = process.env.SHOTS || '';
const MOVIL = !!process.env.MOVIL; // fase 6: 390 px y teclado
const lateral = async (pg, n) => { if (!MOVIL) return; const r = await pg.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(r[0] <= r[1] + 1, `móvil 390: «${n}» sin desplazamiento lateral`, r.join(' / ')); };
const sh = async (pg, n) => { await lateral(pg, n); if (!SHOTS) return; await pg.waitForTimeout(1500); await pg.screenshot({ path: `${SHOTS}/${n}.png` }); };
const aCampo = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(aCampo) } } : v instanceof Date ? { timestampValue: v.toISOString() } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, aCampo(x)])) } };
const poner = (ruta, obj) => fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, aCampo(v)])) }) }).then((r) => r.json());
const leer = async (ruta) => (await fetch(`${REST}/${ruta}`, owner)).json();
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
await poner('config/secciones', { activas: [] });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre, w = MOVIL ? 390 : 1280, h = MOVIL ? 844 : 900) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage(); await pg.addInitScript(() => { window.__dialogosNativos = true; });
  pg.on('console', m => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', e => errores.push(`[${nombre}] pageerror: ${e.message}`));
  pg.on('dialog', d => d.accept());
  return { ctx, pg };
}
async function loginProfe(pg, email) {
  await pg.waitForSelector('#gate-body:not([hidden])', { timeout: 60000 }); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const existe = pop.locator(`text=${email}`);
  if (await existe.count()) await existe.first().click(); else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
try {
  const P = await contexto('profesor'); await P.pg.goto(BASE); await loginProfe(P.pg, 'profe@test.es');
  await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 }); await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso] h3', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
  await P.pg.check('#pnGrupoForm [name=asig][value=eee]'); await P.pg.fill('#pnGrupoForm [name=nombre]', 'Grupo de prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '6'); await P.pg.click('#pnGrupoForm button[type=submit]');
  await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const gid = (await leer('grupos?pageSize=10')).documents[0].name.split('/').pop();
  const ev = EVALS_VIV[0]; const m2 = modeloSolucion(practica(ev.montajes[1].de)); m2.cables = m2.cables.filter((c) => c.id !== 'r2'); // montaje 2 con un cable de menos: antes 0, ahora con nota parcial
  const modelos = [modeloSolucion(practica(ev.montajes[0].de)), m2]; void modeloExamen;
  const base = (n, practicaId, tipo, titulo, datos, extra = {}) => ({ uid: 'semilla' + n, codigo: 'X', grupo: gid, numero: n, practica: practicaId, tipo, titulo, fecha: new Date(Date.UTC(2026, 11, 10, 9, n)), datos, nota: null, comentario: '', al: `${gid}_${n}`, ...extra });
  // nº 3: Evaluación de vivienda N1 enviada con la corrección antigua (5 = 10 + 0: el montaje 2, con un cable de menos, sacaba 0) · nº 4: N1 entregada sin nota automática
  await poner(`entregas/${gid}_3_v7`, base(3, 'v7', 'vivienda', `Evaluación de vivienda · Nivel 1: ${ev.title}`, { montaje: JSON.stringify({ app: 'laboratorio-vivienda', version: 4, evaluacion: ev.id, practica: 'v7', modelos }), comprobacion: { ok: false, nota: 5, items: [{ t: 'Montaje 1: correcto', ok: true }, { t: 'Montaje 2: no correcto', ok: false }] }, aciertos: '1/2 montajes' }));
  await poner(`entregas/${gid}_4_v7`, base(4, 'v7', 'vivienda', `Evaluación de vivienda · Nivel 1: ${ev.title}`, { montaje: JSON.stringify({ app: 'laboratorio-vivienda', version: 4, evaluacion: ev.id, practica: 'v7', modelos: null }), comprobacion: { ok: false, items: [] }, aciertos: '0/2 montajes' }));
  // nº 5: Evaluación de circuitos N1 con tres intentos (cuenta el 2.º)
  await poner(`entregas/${gid}_5_n1`, base(5, 'n1', 'circuitos', 'Evaluación · Nivel 1: LED, serie y paralelo', { montaje: JSON.stringify({ app: 'laboratorio-circuitos', version: 2, evaluacion: 'n1', circuitos: [{}, {}, {}] }), comprobacion: { ok: false, nota: 6.67, items: [], intentos: [{ k: 1, f: 1, a: 1, t: 3, n: 3.33, ok: false }, { k: 2, f: 2, a: 2, t: 3, n: 6.67, ok: false }, { k: 3, f: 3, a: 1, t: 3, n: 3.33, ok: false }] }, aciertos: '2/3 circuitos' }));
  const antes = JSON.stringify([await leer(`entregas/${gid}_3_v7`), await leer(`entregas/${gid}_4_v7`), await leer(`entregas/${gid}_5_n1`)].map((d) => [d.fields, d.updateTime]));

  // ---- Entregas: detalle de la de vivienda del nº 3
  await P.pg.goto(BASE + '#panel/entregas'); await P.pg.waitForSelector(`[data-ent="${gid}_3_v7"]`, { timeout: 30000 });
  await P.pg.click(`[data-ent="${gid}_3_v7"]`); await P.pg.waitForSelector('#pnDetalle h3');
  ok(await P.pg.locator('#pnDetalle [data-pn="recalcular"]').count() === 1, 'panel: botón «Recalcular desde el montaje» en una evaluación');
  ok(await P.pg.locator('#pnDetalle input[name=nota]').getAttribute('step') === '0.01', 'panel: la nota admite dos decimales (step 0.01)');
  await sh(P.pg, 'panel_detalle_viv');
  // ---- Recalcular (vivienda): recibida 5, recalculada con la corrección nueva
  if (!ANTES && MOVIL) { await P.pg.focus('#pnDetalle [data-pn="recalcular"]'); await P.pg.keyboard.press('Enter'); ok(true, 'teclado: «Recalcular» con Intro'); } else if (!ANTES) await P.pg.click('#pnDetalle [data-pn="recalcular"]'); else await P.pg.click('#pnDetalle [data-pn="revisar"]');
  await P.pg.waitForFunction(() => location.hash.includes('vivienda/revision'), null, { timeout: 20000 });
  await P.pg.waitForSelector(ANTES ? '#vvNota' : '.vv-recalc', { timeout: 60000 });
  if (!ANTES) {
    const t = await P.pg.locator('.vv-recalc').innerText();
    ok(/Recibida 5/.test(t) && /Recalculada/.test(t) && /No coinciden/.test(t), 'vivienda: muestra recibida, recalculada y que no coinciden', t.replace(/\n/g, ' ').slice(0, 160));
    ok(await P.pg.locator('[data-v="revK"]').count() === 2, 'vivienda: pestañas para ver cada montaje de la prueba');
    ok(await P.pg.locator('#vvNota').getAttribute('step') === '0.01', 'vivienda: nota con dos decimales');
  }
  await sh(P.pg, 'viv_revision');
  if (!ANTES) { await P.pg.click('[data-v="revK"][data-k="1"]'); await P.pg.waitForSelector('[data-v="revK"][data-k="1"][aria-selected="true"]'); ok(true, 'vivienda: cambia al montaje 2'); }
  // ---- Circuitos: intentos y recalcular
  await P.pg.goto(BASE + '#panel/entregas'); await P.pg.waitForSelector(`[data-ent="${gid}_5_n1"]`, { timeout: 30000 }); await P.pg.click(`[data-ent="${gid}_5_n1"]`); await P.pg.waitForSelector('#pnDetalle h3');
  if (!ANTES) { const t = await P.pg.locator('#pnDetalle').innerText(); ok(/2\.º 6,67 \(cuenta\)/.test(t), 'panel: indica el intento que cuenta', (t.match(/Intentos:[^\n]*/) || [''])[0]); }
  await sh(P.pg, 'panel_detalle_circ');
  await P.pg.click('#pnDetalle [data-pn="revisar"]'); await P.pg.waitForFunction(() => window.__circ && window.__circ.view === 'revision', null, { timeout: 30000 });
  await P.pg.waitForSelector('#cxNota', { timeout: 30000 });
  if (!ANTES) {
    ok(await P.pg.locator('#cxNota').inputValue() === '6.67', 'circuitos: propuesta = nota recibida', await P.pg.locator('#cxNota').inputValue());
    if (MOVIL) { await P.pg.focus('[data-act="rev-recalc"]'); await P.pg.keyboard.press('Enter'); } else await P.pg.click('[data-act="rev-recalc"]'); await P.pg.waitForSelector('.cx-recalc');
    const t = await P.pg.locator('.cx-recalc').innerText(); ok(/Recibida 6,67/.test(t) && /Recalculada 0/.test(t) && /No coinciden/.test(t), 'circuitos: recibida frente a recalculada', t.replace(/\n/g, ' ').slice(0, 140));
    ok(/cuenta/.test(await P.pg.locator('.cx-evres').innerText()), 'circuitos: intentos con el que cuenta');
  }
  await sh(P.pg, 'circ_revision');
  // ---- Progreso de Vivienda: «sin nota» frente a «NP»
  await P.pg.goto(BASE + '#panel/progreso/' + gid); await P.pg.waitForSelector('[data-pn="pg-vista"][data-v="viv"]', { timeout: 30000 }); await P.pg.click('[data-pn="pg-vista"][data-v="viv"]');
  await P.pg.waitForSelector('.pn-progviv');
  if (!ANTES) {
    const celdas = await P.pg.evaluate(() => [...document.querySelectorAll('.pn-progviv tbody tr')].map((tr) => [tr.querySelector('th').textContent, tr.querySelector('td.pn-pg-n')?.textContent]));
    const de = (n) => celdas.find((c) => c[0] === String(n).padStart(2, '0'))?.[1];
    ok(de(3) === '5' && de(4) === 'sin nota' && de(1) === 'NP', 'progreso: nota automática, «sin nota» y «NP» distintos', JSON.stringify(celdas.slice(0, 5)));
  }
  await sh(P.pg, 'progreso_viv');
  // ---- Nada cambia en las entregas (no se guarda sin pulsar Guardar)
  const despues = JSON.stringify([await leer(`entregas/${gid}_3_v7`), await leer(`entregas/${gid}_4_v7`), await leer(`entregas/${gid}_5_n1`)].map((d) => [d.fields, d.updateTime]));
  ok(antes === despues, 'las entregas no cambian al revisar ni al recalcular (misma updateTime)');
  // ---- Guardar con dos decimales y dejar sin nota
  if (!ANTES) {
    await P.pg.goto(BASE + '#panel/entregas'); await P.pg.waitForSelector(`[data-ent="${gid}_5_n1"]`, { timeout: 30000 }); await P.pg.click(`[data-ent="${gid}_5_n1"]`); await P.pg.waitForSelector('#pnDetalle input[name=nota]');
    await P.pg.fill('#pnDetalle input[name=nota]', '7.35'); await P.pg.click('#pnNotaForm button[type=submit]'); await P.pg.waitForFunction(() => /Guardado/.test(document.querySelector('#pnNotaMsg')?.textContent || ''), null, { timeout: 15000 });
    const d = await leer(`entregas/${gid}_5_n1`); ok(+(d.fields.nota.doubleValue) === 7.35, 'guardar: nota con dos decimales (7,35)', JSON.stringify(d.fields.nota));
    await P.pg.fill('#pnDetalle input[name=nota]', ''); await P.pg.click('#pnNotaForm button[type=submit]'); await P.pg.waitForTimeout(1500);
    const d2 = await leer(`entregas/${gid}_5_n1`); ok('nullValue' in d2.fields.nota, 'guardar vacío = sin nota (null), no 0', JSON.stringify(d2.fields.nota));
    ok(JSON.stringify(d2.fields.datos) === JSON.stringify(d.fields.datos), 'calificar no toca los datos de la entrega');
  }
  await P.ctx.close();
} catch (e) { console.log('FAIL excepción: ' + (e?.stack || e)); fallos++; }
await b.close();
if (errores.length) { console.log('Errores de consola:\n' + errores.slice(0, 10).join('\n')); if (!ANTES) fallos += errores.length; }
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
