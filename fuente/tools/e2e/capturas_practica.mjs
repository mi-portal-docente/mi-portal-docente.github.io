// (capturas) «Práctica de examen» de vivienda: antes (main) y después (rama). MODO=antes|despues CAP_OUT=dir. Mismo arranque que practica_examen_e2e.
// Foto de la portada de vivienda y de la práctica con y sin ayuda, en escritorio y en 390 px; códigos de clase tachados.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
const FSP = process.env.E2E_FS_PORT || '8080', AUP = process.env.E2E_AUTH_PORT || '9099';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8765/index.html';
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


const OUT = process.env.CAP_OUT ? process.env.CAP_OUT.replace(/\/?$/, '/') : null; if (OUT) mkdirSync(OUT, { recursive: true });
const tachar = async (pg) => {
  await pg.addStyleTag({ content: '#portal-red,.portal-red{display:none!important}' }).catch(() => {});
  await pg.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x;
    while ((x = w.nextNode())) { x.nodeValue = x.nodeValue.replace(/[A-ZÁÉÍÓÚÑ]{3,12}-\d{2,4}/g, '····-···').replace(/profe@test\.es/g, 'cuenta@ejemplo.es'); }
    document.querySelectorAll('.pn-code, .gs-cod').forEach((e) => { e.textContent = '····-···'; });
  });
};
const foto = async (pg, nombre, sel) => {
  if (!OUT) return; await pg.waitForTimeout(600); await tachar(pg); await pg.screenshot({ path: OUT + nombre + '.png' }); console.log('cap', nombre);
};
// Foto completa de Firestore (todas las colecciones de primer nivel y sus documentos) para comparar antes y después
async function fotoDB() {
  const raiz = await (await fetch(`${REST}:listCollectionIds`, { method: 'POST', ...owner, body: '{}' })).json(); const out = {};
  for (const c of raiz.collectionIds || []) { let tok = ''; do { const r = await (await fetch(`${REST}/${c}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); for (const d of r.documents || []) out[c + '/' + d.name.split('/').pop()] = JSON.stringify(d.fields); tok = r.nextPageToken || ''; } while (tok); }
  return out;
}
const difDB = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); return [...k].filter((x) => a[x] !== b[x]); };
const fotoLocal = (pg) => pg.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('viv:v1:')).sort().map((k) => [k, localStorage.getItem(k)])));
const esPE = (k) => /:pe:|:pr:(m|acc):pe-/.test(k) || /^viv:v1:pe:/.test(k);

const MODO = process.env.MODO || 'despues';
try {
  // --- profesor: grupo con EEE
  const P = await contexto('profesor', { width: 1440, height: 900 });
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es');
  await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos');
  await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0]?.textContent.includes('2026/27'), null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', 'Grupo de prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'eee') !== await cb.isChecked()) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]');
  await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find(x => x.querySelector('h3').textContent === 'Grupo de prueba'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });

  const A = await contexto('alumno', { width: 1440, height: 900 }); const pg = A.pg;
  await pg.goto(BASE); await loginAlumno(pg, G.codigo, 3, '432100'); await pg.waitForSelector('.pchip-who', { timeout: 30000 });
  const ir = async (h, ms = 3500) => { await pg.evaluate((h) => { location.hash = h; }, h); await pg.waitForTimeout(ms); };
  const toma = async (nombre, completa) => { await pg.waitForTimeout(500); await tachar(pg); const vp = pg.viewportSize(); if (completa) { await pg.setViewportSize({ width: vp.width, height: typeof completa === 'number' ? completa : vp.width < 500 ? 2600 : 1500 }); await pg.waitForTimeout(500); } await pg.screenshot({ path: OUT + MODO + '_' + nombre + '.png' }); if (completa) await pg.setViewportSize(vp); console.log('cap', nombre); };
  for (const [w, h, suf] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    await pg.setViewportSize({ width: w, height: h });
    await ir('#eee/vivienda'); await toma('portada_' + suf, true);
    if (MODO === 'antes') continue;
    await ir('#eee/vivienda/practica-examen', 2500); await toma('practica_portada_' + suf, true);
    await ir('#eee/vivienda/pe-ve1-0'); if (await pg.getAttribute('[data-pr=pesin]', 'aria-pressed') === 'true') await pg.click('[data-pr=peayuda]');
    await pg.waitForTimeout(800); await toma('practica_conayuda_' + suf, w < 500 ? 1500 : false);
    await pg.click('[data-pr=pesin]'); await pg.waitForTimeout(800); await toma('practica_sinayuda_' + suf, w < 500 ? 1500 : false);
    await pg.click('[data-pr=peayuda]');
  }
  await P.ctx.close(); await A.ctx.close();
} finally { await b.close(); }
