// E2E (30/11/2026) · EEE: los ejercicios de clase de los temas 1, 2 y 3 salen al alumno SIN importar nada
// (emuladores Auth + Firestore, reglas del repositorio sin cambios). El profesor solo crea su curso y su grupo
// (o simplemente abre el portal): su sesión añade los 11 elementos publicados; el alumno los ve en
// «Ejercicios en clase», los hace y su resultado llega al cuaderno. Al recargar no se duplica nada y lo que
// el profesor cambie no se vuelve a pisar. Lanzar como aula_e2e (E2E_FS_PORT, E2E_AUTH_PORT, PORTAL_BASE).
// Capturas en CAPTURAS (si se define).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
import { SHOTS } from '../rutas.mjs';
const FSP = process.env.E2E_FS_PORT || '8080', AUP = process.env.E2E_AUTH_PORT || '9099';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8765/index.html';
const CAP = process.env.CAPTURAS ? process.env.CAPTURAS.replace(/\/?$/, '/') : SHOTS; mkdirSync(CAP, { recursive: true });
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`;
const owner = { headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' } };
const results = []; const errores = [];
const ok = (name, cond, info = '') => { results.push({ name, ok: !!cond }); console.log((cond ? 'OK  ' : 'FAIL') + ' ' + name + (info ? ' · ' + info : '')); };
const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet/i.test(t);
// Firestore REST: objeto JS ↔ campos
const val = (v) => v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'object' ? { mapValue: { fields: campos(v) } } : { stringValue: String(v) };
const campos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const poner = (ruta, o) => fetch(`${REST}/${ruta}`, { method: 'PATCH', ...owner, body: JSON.stringify({ fields: campos(o) }) });
const leer = async (ruta) => (await fetch(`${REST}/${ruta}`, owner)).json();

await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre, viewport = { width: 1440, height: 900 }) {
  const ctx = await b.newContext({ viewport, acceptDownloads: true, ...(viewport.width < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage(); await pg.addInitScript(() => { window.__dialogosNativos = true; });
  pg.on('console', m => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', e => errores.push(`[${nombre}] pageerror: ${e.message}`));
  pg.on('dialog', d => d.accept());
  return { ctx, pg };
}
const gateListo = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 20000 });
async function loginGoogle(pg, email) {
  await gateListo(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]);
  await pop.waitForLoadState();
  const existe = pop.locator(`text=${email}`);
  if (await existe.count()) await existe.first().click();
  else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) {
  await gateListo(pg);
  await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin);
  await pg.click('#gate-alumno .gate-go');
}
const pestañas = (pg) => pg.$$eval('#asig .as-tabs [role=tab] .as-tt', (l) => l.map((x) => x.textContent.trim()));
const hash = (pg) => pg.evaluate(() => location.hash);
// Gestión (estilo Ajustes): elige el apartado y espera a que se vea
const gs = async (pg, s) => { await pg.click('#asTrabajo [data-cl=gsNav][data-s=' + s + ']'); await pg.waitForSelector('#asTrabajo [data-gs-pane=' + s + ']:not([hidden])'); };


const listaItems = async () => { const r = await (await fetch(`${REST}/items?pageSize=300`, owner)).json(); return (r.documents || []).map((d) => ({ id: d.name.split('/').pop(), f: d.fields })); };
const integrados = async () => (await listaItems()).filter((x) => /^eee:integrado-/.test(x.f.origen?.stringValue || ''));
async function esperar(fn, ms = 25000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await new Promise((s) => setTimeout(s, 500)); } return null; }
try {
  // ---------------------------------------------------------------- profesor: solo crea su curso y su grupo (no importa nada)
  const P = await contexto('profesor');
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es');
  await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]');
  await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  const curso = await P.pg.getAttribute('.pn-grupo[data-curso]', 'data-curso');
  ok('antes de tener grupo de EEE no se crea nada', (await integrados()).length === 0);
  await P.pg.goto(BASE + '#panel/grupos');
  await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0]?.textContent.includes('2026/27'), null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'eee') !== await cb.isChecked()) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]');
  await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find(x => x.querySelector('h3').textContent === '2º CFGB'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
  const L = await esperar(async () => { const l = await integrados(); return l.length === 11 ? l : null; });
  ok('la sesión del profesor añade sola los 11 ejercicios de clase (sin importar)', !!L, String((await integrados()).length));
  const pub = (L || []).every((x) => x.f.publicado?.booleanValue === true && x.f.curso?.stringValue === curso && JSON.stringify(x.f.visible) === JSON.stringify(x.f.grupos) && (x.f.visible?.arrayValue?.values || []).some((v) => v.stringValue === G.id));
  ok('publicados para el grupo de EEE del curso activo', pub);
  const temaId = L?.[0]?.f.tema?.stringValue; const tema = temaId ? await leer('temas/' + temaId) : null;
  ok('en el tema de la SA1 (creado porque el curso no lo tenía)', /Construimos nuestro tablero/.test(tema?.fields?.nombre?.stringValue || ''));
  // recargar: no se duplica nada; y lo que cambie el profesor no se pisa
  const idCambiado = L.find((x) => x.f.origen.stringValue === 'eee:integrado-t1test').id;
  await poner(`items/${idCambiado}?updateMask.fieldPaths=titulo`, { titulo: 'Mi versión del test de herramientas' });
  await P.pg.reload(); await P.pg.waitForTimeout(6000);
  const L2 = await integrados();
  ok('al recargar no se duplica nada', L2.length === 11 && (await listaItems()).length === 11, String(L2.length));
  ok('lo que el profesor cambia no se vuelve a pisar', (await leer('items/' + idCambiado)).fields?.titulo?.stringValue === 'Mi versión del test de herramientas');
  await P.pg.goto(BASE + '#asig/eee/clase'); await P.pg.waitForTimeout(3500);
  await P.pg.screenshot({ path: CAP + 'profesor_ejercicios_clase.png', fullPage: false });

  // ---------------------------------------------------------------- alumno: los ve publicados por tema y los hace
  const A = await contexto('alumno3');
  await A.pg.goto(BASE + '#asig/eee/clase');
  await loginAlumno(A.pg, G.codigo, 3, '432100');
  await A.pg.waitForFunction(() => /Tema 3 · Preguntas imprescindibles/.test(document.querySelector('#asig')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
  const txt = await A.pg.evaluate(() => document.querySelector('#asig')?.textContent || '');
  const titulos = ['Mi versión del test de herramientas', 'Tema 1 · Identifica y relaciona', 'Tema 1 · Mido con el calibre', 'Tema 1 · Test de herramientas (prepara el maletín 3D)', 'Tema 2 · Evalúo mis conocimientos', 'Tema 2 · Organizo mis ideas', 'Tema 2 · Test de cables', 'Tema 3 · La ley de Ohm en dibujos', 'Tema 3 · Ejercicios de la ley de Ohm', 'Tema 3 · Serie y paralelo', 'Tema 3 · Preguntas imprescindibles'];
  const pos = titulos.map((t) => txt.indexOf(t));
  ok('el alumno ve los 11 en «Ejercicios en clase» sin que el profesor importe nada', pos.every((p) => p >= 0), titulos.filter((_, i) => pos[i] < 0).join(' | '));
  ok('ordenados por tema: 1, 2 y 3', pos.every((p, i) => i === 0 || p > pos[i - 1]));
  await A.pg.screenshot({ path: CAP + 'alumno_ejercicios_clase.png', fullPage: true });
  const idDe = (k) => L.find((x) => x.f.origen.stringValue === 'eee:integrado-' + k).id;
  // calibre y micrómetro: contestar con los valores de los dibujos y «Comprobar» → resultado en el cuaderno
  await A.pg.goto(BASE + '#trabajo/' + idDe('t1med')); await A.pg.waitForSelector('fieldset[data-q="m1"]', { timeout: 20000 });
  await A.pg.waitForTimeout(800);
  await A.pg.locator('fieldset[data-q="m1"]').scrollIntoViewIfNeeded(); await A.pg.screenshot({ path: CAP + 'alumno_t1_calibre.png' });
  const R = { m1: '12,4', m2: '23.7', m3: '8,2', m6: '5,78', m7: '7,15', m8: '3,92', m9: '4,86' };
  for (const [q, v] of Object.entries(R)) await A.pg.fill(`fieldset[data-q="${q}"] input`, v);
  await A.pg.click('.ia-form button[type=submit]'); await A.pg.waitForTimeout(2500);
  const trab = await esperar(async () => { const t = await leer(`trabajos/${idDe('t1med')}_${G.id}_3`); return t.fields ? t : null; }, 15000);
  ok('el alumno hace la actividad y su resultado llega al cuaderno (trabajo entregado con «Aciertos»)', /Aciertos: \d/.test(trab?.fields?.texto?.stringValue || ''), trab?.fields?.texto?.stringValue || 'sin entrega');
  ok('las lecturas del calibre y del micrómetro se corrigen bien', /Aciertos: 7\//.test(trab?.fields?.texto?.stringValue || ''));
  await A.pg.screenshot({ path: CAP + 'alumno_t1_calibre_corregido.png', fullPage: false });
  await A.pg.goto(BASE + '#trabajo/' + idDe('t1rel')); await A.pg.waitForSelector('fieldset[data-q="b1"]', { timeout: 20000 }); await A.pg.waitForTimeout(1200);
  await A.pg.screenshot({ path: CAP + 'alumno_t1_identifica.png', fullPage: false });
  await A.pg.goto(BASE + '#trabajo/' + idDe('t2ideas')); await A.pg.waitForSelector('fieldset[data-q="f1"]', { timeout: 20000 }); await A.pg.waitForTimeout(1200);
  await A.pg.screenshot({ path: CAP + 'alumno_t2_organizo.png', fullPage: false });
  await A.pg.locator('fieldset[data-q="f2"]').scrollIntoViewIfNeeded(); await A.pg.screenshot({ path: CAP + 'alumno_t2_terminales.png', fullPage: false });
  await A.pg.goto(BASE + '#trabajo/' + idDe('t2test')); await A.pg.waitForSelector('fieldset[data-q="e1"]', { timeout: 20000 }); await A.pg.waitForTimeout(800);
  await A.pg.screenshot({ path: CAP + 'alumno_t2_test.png', fullPage: false });
  // el profesor lo ve en su cuaderno (Seguimiento · trabajos de clase)
  await P.pg.goto(BASE + '#panel/trabajos'); await P.pg.waitForTimeout(4000);
  await P.pg.screenshot({ path: CAP + 'profesor_cuaderno_trabajos.png', fullPage: false });
} catch (e) { ok('sin excepciones', false, e.stack || String(e)); }
ok('sin errores de página', !errores.length, errores.slice(0, 3).join(' | '));
await b.close();
const f = results.filter((r) => !r.ok).length; console.log(f ? `${f} FALLOS` : 'TODO OK'); process.exit(f ? 1 : 0);
