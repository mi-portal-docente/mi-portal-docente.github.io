// (capturas) E2E de la v5 · secciones de la asignatura (emuladores Auth + Firestore). EEE con secciones:
// pestañas del profesor y del alumno, migración automática en lectura (no se reescribe ningún elemento),
// enlaces antiguos, configuración en «Gestión», contador de pendientes, filtro por tema y móvil.
// Lanzar como aula_e2e (E2E_FS_PORT, E2E_AUTH_PORT, PORTAL_BASE). Capturas en CAPTURAS_V5 (si se define).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
import { SHOTS } from '../rutas.mjs';
const FSP = process.env.E2E_FS_PORT || '8080', AUP = process.env.E2E_AUTH_PORT || '9099';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8765/index.html';
const CAP = process.env.CAPTURAS_V5 ? process.env.CAPTURAS_V5.replace(/\/?$/, '/') : SHOTS; mkdirSync(CAP, { recursive: true });
const PROJ = 'demo-portal';
const VIEJAS = !!process.env.REGLAS_VIEJAS; // prueba de degradación: reglas anteriores a la v5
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


const MODO = process.env.MODO || 'despues'; const OUT = (process.env.CAP_OUT || '/tmp/cap_maqueta/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const tachar = async (pg) => {
  await pg.addStyleTag({ content: '#portal-red,.portal-red{display:none!important}' }).catch(() => {});
  await pg.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x;
    while ((x = w.nextNode())) { x.nodeValue = x.nodeValue.replace(/[A-ZÁÉÍÓÚÑ]{3,12}-\d{2,4}/g, '····-···').replace(/profe@test\.es/g, 'cuenta@ejemplo.es'); }
    document.querySelectorAll('.pn-code, .as-cod, .gs-cod').forEach((e) => { e.textContent = '····-···'; });
    document.querySelectorAll('input').forEach((i) => { if (/[A-Z]{3,12}-\d{2,4}/.test(i.value)) i.value = '····-···'; });
  });
};
try {
  const P = await contexto('profesor', { width: 1440, height: 900 });
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es');
  await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]'); await P.pg.check('#apCursoForm [name=asig][value=tic1]');
  await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  const curso = await P.pg.getAttribute('.pn-grupo[data-curso]', 'data-curso');
  await P.pg.goto(BASE + '#panel/grupos');
  await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0]?.textContent.includes('2026/27'), null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'eee') !== await cb.isChecked()) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]');
  await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find(x => x.querySelector('h3').textContent === '2º CFGB'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
  const base = { curso, asig: 'eee', texto: '', enlaces: [], grupos: [G.id], visible: [G.id], publicado: true };
  await poner('temas/tmUno01', { curso, asig: 'eee', nombre: 'SA1 · Electricidad', orden: 1 });
  await poner('temas/tmDos02', { curso, asig: 'eee', nombre: 'SA2 · Componentes', orden: 2 });
  const ITEMS = {
    itMat001: { ...base, tipo: 'material', titulo: 'Apuntes de la ley de Ohm', tema: 'tmUno01', orden: 1 },
    itExp002: { ...base, tipo: 'explicacion', titulo: 'Explicación: la resistencia', tema: 'tmDos02', orden: 2 },
    itTar003: { ...base, tipo: 'tarea', titulo: 'Tarea: medir tensiones', tema: 'tmUno01', orden: 3, fechaEntrega: Date.now() + 5 * 864e5, puntos: 10 },
    itPre004: { ...base, tipo: 'pregunta', titulo: '¿Qué es un circuito?', tema: 'tmDos02', orden: 4, puntos: 10 },
    itAct005: { ...base, tipo: 'actividad', titulo: 'Actividad: código de colores', tema: 'tmDos02', orden: 5, puntos: 10 },
    itAct008: { ...base, tipo: 'actividad', titulo: 'Actividad: leer una factura', tema: 'tmUno01', orden: 8, puntos: 10 },
    itPra006: { ...base, tipo: 'practica', titulo: 'Práctica: el polímetro', tema: 'tmUno01', orden: 6, puntos: 10 },
    itRec007: { ...base, tipo: 'tarea', titulo: 'Tarea en borrador', tema: 'tmUno01', orden: 7, publicado: false, visible: [] },
  };
  for (const [id, it] of Object.entries(ITEMS)) await poner('items/' + id, it);
  await poner('anuncios/anUno001', { curso, asig: 'eee', texto: 'Mañana traed el polímetro.', grupos: [G.id], visible: [G.id], fecha: Date.now() });
  const toma = async (pg, nombre, hashx, sel, extra) => {
    try { await pg.goto(BASE + hashx); await pg.waitForSelector(sel, { timeout: 12000 }); await pg.waitForTimeout(500); if (extra) await extra(pg); await tachar(pg); const vp = pg.viewportSize();
      const alto = await pg.evaluate(() => { const r = [document.documentElement.scrollHeight, ...[...document.querySelectorAll('.screen, main, #app, body')].map((e) => e.scrollHeight)]; return Math.max(...r); });
      await pg.setViewportSize({ width: vp.width, height: Math.min(Math.max(alto + 20, vp.height), 5000) }); await pg.waitForTimeout(300);
      await pg.screenshot({ path: OUT + MODO + '_' + nombre + '.png', fullPage: true }); await pg.setViewportSize(vp); console.log('cap', nombre); }
    catch (e) { console.log('NO ', nombre, e.message.split('\n')[0]); }
  };
  const tabs = MODO === 'antes' ? [['ejercicios', 'clase'], ['tareas', 'tareas']] : [['ejerciciosytareas', 'clase']];
  for (const [w, h, suf] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    await P.pg.setViewportSize({ width: w, height: h });
    for (const [n, t] of tabs) await toma(P.pg, 'prof_' + n + '_' + suf, '#asig/eee/' + t, '#asTrabajo .cl-bar, #asTrabajo .cl-it');
    await toma(P.pg, 'prof_laboratorio_' + suf, '#asig/eee/laboratorio', '#asTrabajo', async (pg) => { console.log('radios', suf, JSON.stringify(await pg.evaluate(() => Object.fromEntries(['.lc-bar', '.ap-card', '.as-sec', '.cl-lado', '.as-hero-in'].map((q) => [q, (() => { const e = document.querySelector(q); return e ? getComputedStyle(e).borderRadius : null; })()]))))); });
    await toma(P.pg, 'prof_gestion_' + suf, '#asig/eee/gestion', '#asTrabajo .sg-caja');
    for (const s of ['grupo', 'calificaciones', 'asignaturas', 'exportar', 'ajustes']) await toma(P.pg, 'prof_gestion_' + s + '_' + suf, '#asig/eee/gestion', '#asTrabajo .sg-caja', async (pg) => { const b = await pg.$('#asTrabajo [data-cl=gsNav][data-s=' + s + ']'); if (b) { await b.click(); await pg.waitForTimeout(300); } });
  }
  // alumno
  const A = await contexto('alumno', { width: 1440, height: 900 });
  await A.pg.goto(BASE); await loginAlumno(A.pg, G.codigo, 3, '4321');
  await A.pg.waitForSelector('.pchip-who', { timeout: 30000 });
  for (const [w, h, suf] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    await A.pg.setViewportSize({ width: w, height: h });
    for (const [n, t] of tabs) await toma(A.pg, 'alu_' + n + '_' + suf, '#asig/eee/' + t, '#asTrabajo .cl-it');
    await toma(A.pg, 'alu_laboratorio_' + suf, '#asig/eee/laboratorio', '#asTrabajo');
    await toma(A.pg, 'alu_inicio_' + suf, '#asig/eee/avisos', '#asTrabajo');
  }
  await P.ctx.close(); await A.ctx.close();
} finally { await b.close(); }
