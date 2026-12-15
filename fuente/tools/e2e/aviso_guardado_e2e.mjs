// E2E: aviso de cristal cuando falla el autoguardado de un examen formal (sin conexión y al recuperar).
// Lanzar: bash e2e/run_aviso_guardado.sh
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const FSP = process.env.E2E_FS_PORT || '8395', AUP = process.env.E2E_AUTH_PORT || '9405';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8785/index.html';
const OUT = process.env.OUT || '/workspace/capturas-diseno';
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`;
const owner = { Authorization: 'Bearer owner' };
mkdirSync(OUT, { recursive: true });

const res = []; const ok = (n, c, i = '') => { res.push(!!c); console.log((c ? 'OK  ' : 'FAIL') + ' ' + n + (i ? ' · ' + i : '')); };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|permission|PERMISSION|400 \(\)|403|net::ERR_|Failed to load resource|Firestore/i.test(t);

const V = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(V) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
};
const D = (x) => { if (!x) return x; const [t, v] = Object.entries(x)[0]; if (t === 'mapValue') return Object.fromEntries(Object.entries(v.fields || {}).map(([k, y]) => [k, D(y)])); if (t === 'arrayValue') return (v.values || []).map(D); if (t === 'integerValue') return Number(v); if (t === 'nullValue') return null; return v; };
const poner = (ruta, obj) => fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }).then((r) => { if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); });
const leer = async (ruta) => { const r = await fetch(`${REST}/${ruta}`, { headers: owner }); if (!r.ok) return null; const j = await r.json(); return D({ mapValue: { fields: j.fields } }); };

await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
const ahora = Date.now();
await poner('cursos/c2627', { nombre: '2026/27', asignaturas: ['eee'], activo: true, pesos: {}, creado: 1 });
await poner('grupos/gE', { nombre: '2º CFGB', asignaturas: ['eee'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1, curso: 'c2627', alumnos: 12 });
await poner('codigos/FARO-472', { grupo: 'gE', nombre: '2º CFGB', asignaturas: ['eee'], apartados: [], activo: true, horario: null, curso: 'c2627' });
const BASEIT = { curso: 'c2627', asig: 'eee', tema: null, enlaces: [], grupos: ['gE'], visible: ['gE'], publicado: true, pub: null, orden: 1, actualizado: 1 };
const EXM = { desde: new Date(ahora - 3600e3), hasta: new Date(ahora + 7200e3) };
const preguntas = [{ id: 'q1', tipo: 'test', enunciado: '¿Unidad de la resistencia?', opciones: ['Voltio', 'Ohmio'], puntos: 1 }, { id: 'q2', tipo: 'vf', enunciado: 'El LED tiene polaridad.', puntos: 1 }];
await poner('items/itemAv01', { ...BASEIT, tipo: 'examen', titulo: 'Aviso de guardado', texto: '', categoria: 'examenes', examen: { desde: ahora - 3600e3, hasta: ahora + 7200e3, limiteMin: 30, n: 2, pantallaCompleta: false, sinExternos: false } });
await poner('examenes/itemAv01', { grupos: ['gE'], publicado: true, ...EXM, limiteMin: 30, barajar: false, pantallaCompleta: false, sinExternos: false, preguntas });
await poner('claves/itemAv01', { respuestas: { q1: 1, q2: true } });
const hastaCorto = ahora + 90e3;
await poner('items/itemAv02', { ...BASEIT, orden: 2, tipo: 'examen', titulo: 'Aviso al acabarse el tiempo', texto: '', categoria: 'examenes', examen: { desde: ahora - 3600e3, hasta: hastaCorto, limiteMin: null, n: 2, pantallaCompleta: false, sinExternos: false } });
await poner('examenes/itemAv02', { grupos: ['gE'], publicado: true, desde: new Date(ahora - 3600e3), hasta: new Date(hastaCorto), limiteMin: null, barajar: false, pantallaCompleta: false, sinExternos: false, preguntas });
await poner('claves/itemAv02', { respuestas: { q1: 1, q2: true } });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage(); await pg.addInitScript(() => { window.__dialogosNativos = true; });
  pg.on('console', (m) => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] ${m.text()}`); });
  pg.on('pageerror', (e) => errores.push(`[${nombre}] pageerror: ${e.message}`));
  pg.on('dialog', (d) => d.accept());
  return { ctx, pg };
}
async function entrar(pg, n, pin) {
  await pg.goto(BASE); await pg.waitForSelector('#gate-body:not([hidden])', { timeout: 20000 });
  await pg.fill('#gate-code', 'FARO-472'); await pg.selectOption('#gate-num', String(n)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go');
  await pg.waitForFunction(() => !!window.PORTAL?.aula, null, { timeout: 30000 });
  await pg.waitForTimeout(1200);
}
const aviso = (pg) => pg.locator('#exAvisoGuardado.on');
async function cortarRed(ctx) {
  await ctx.setOffline(true);
  await ctx.route(/google\.firestore\.v1\.Firestore\/(Write|Commit)/, (r) => r.abort());
}
async function volverRed(ctx) {
  await ctx.unroute(/google\.firestore\.v1\.Firestore\/(Write|Commit)/).catch(() => {});
  await ctx.setOffline(false);
}

try {
  const A = await contexto('alumno5');
  await entrar(A.pg, 5, '135700');
  await A.pg.goto(BASE + '#trabajo/itemAv01');
  await A.pg.waitForSelector('[data-au=empezar]', { timeout: 20000 });
  await A.pg.click('[data-au=empezar]');
  await A.pg.waitForSelector('#auExamen fieldset[data-q=q1]', { timeout: 20000 });
  await cortarRed(A.ctx);
  await A.pg.check('fieldset[data-q=q1] input[value="1"]');
  await aviso(A.pg).waitFor({ state: 'visible', timeout: 25000 });
  const tErr = (await aviso(A.pg).textContent() || '').replace(/\s+/g, ' ').trim();
  ok('al fallar el autoguardado aparece el aviso en español, sin emoji', /No se ha podido guardar/.test(tErr) && /Revisa la conexión/.test(tErr) && !/[⏱✅❌📤]/.test(tErr), tErr);
  ok('el aviso tiene el botón Reintentar', /Reintentar/.test(tErr) && !!(await A.pg.$('#exAvisoGuardado [data-ex-reintentar]')));
  const loc = await A.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('examen:respuestas:itemAv01:gE_5') || 'null'); } catch (e) { return null; } });
  ok('queda una copia local de las respuestas, marcada como pendiente', !!loc?.pendiente && String(loc.respuestas?.q1) === '1', JSON.stringify(loc));
  await A.pg.screenshot({ path: `${OUT}/despues_aviso_guardado.png` });
  await A.pg.click('#exAvisoGuardado [data-ex-reintentar]');
  await A.pg.waitForTimeout(600);
  ok('Reintentar sin conexión mantiene el aviso', /No se ha podido guardar/.test(await aviso(A.pg).textContent()));
  await volverRed(A.ctx);
  await A.pg.click('#exAvisoGuardado [data-ex-reintentar]');
  await A.pg.waitForFunction(() => {
    const a = document.getElementById('exAvisoGuardado');
    const g = document.querySelector('.ex-guardado');
    return (/Guardado/.test(a?.textContent || '') && a?.classList.contains('ok')) || (/Guardado \d{1,2}:\d{2}/.test(g?.textContent || '') && !g?.hidden);
  }, null, { timeout: 15000 });
  const tOk = await A.pg.evaluate(() => `${document.getElementById('exAvisoGuardado')?.textContent || ''} ${document.querySelector('.ex-guardado')?.textContent || ''}`);
  ok('al recuperar, el aviso pasa a «Guardado» y el reloj muestra la hora', /Guardado/.test(tOk) && /\d{1,2}:\d{2}/.test(tOk), tOk.replace(/\s+/g, ' '));
  await A.pg.waitForTimeout(400);
  await A.pg.screenshot({ path: `${OUT}/despues_aviso_guardado_ok.png` });
  let doc = null;
  for (let i = 0; i < 15; i++) { doc = await leer('trabajos/itemAv01_gE_5'); if (doc?.respuestas?.q1 === 1 || doc?.respuestas?.q1 === '1') break; await new Promise((r) => setTimeout(r, 400)); }
  ok('al recuperar se escriben en el servidor las respuestas de la copia local', String(doc?.respuestas?.q1) === '1' && doc?.estado === 'en_curso', JSON.stringify(doc?.respuestas) + ' ' + doc?.estado);

  await cortarRed(A.ctx);
  await A.pg.check('fieldset[data-q=q2] input[value="true"]');
  await A.pg.waitForTimeout(400);
  await A.pg.evaluate(() => { window.confirm = () => true; window.__dialogosNativos = true; });
  await A.pg.click('#auExamen button[type=submit]');
  await A.pg.waitForFunction(() => /No se ha podido entregar/.test(document.getElementById('auMsg')?.textContent || '') || /No se ha podido guardar/.test(document.getElementById('exAvisoGuardado')?.textContent || ''), null, { timeout: 20000 });
  const tEnt = await A.pg.evaluate(() => `${document.getElementById('auMsg')?.textContent || ''} ${document.getElementById('exAvisoGuardado')?.textContent || ''}`);
  ok('si falla la entrega no dice que se hayan guardado las respuestas', !/se han guardado/i.test(tEnt) && /No se ha podido (entregar|guardar)/.test(tEnt), tEnt.replace(/\s+/g, ' '));
  ok('el formulario del examen sigue visible para reintentar', !!(await A.pg.$('#auExamen')));
  const d2 = await leer('trabajos/itemAv01_gE_5');
  ok('el servidor no marca el examen como entregado si el envío falló', d2?.estado !== 'entregado', d2?.estado);
  await volverRed(A.ctx);
  const entregadoEnPantalla = () => A.pg.waitForFunction(() => /Examen entregado/.test(document.body.innerText || ''), null, { timeout: 20000 });
  try {
    await entregadoEnPantalla();
  } catch (e) {
    if (await A.pg.$('#auExamen button[type=submit]')) await A.pg.click('#auExamen button[type=submit]');
    await entregadoEnPantalla();
  }
  const d3 = await leer('trabajos/itemAv01_gE_5');
  ok('con conexión, la entrega sí queda como «entregado»', d3?.estado === 'entregado', d3?.estado);
  const locFin = await A.pg.evaluate(() => localStorage.getItem('examen:respuestas:itemAv01:gE_5'));
  ok('al entregar bien se borra la copia local', locFin == null, String(locFin));
  await A.ctx.close();

  const B = await contexto('alumno6');
  await entrar(B.pg, 6, '246800');
  await B.pg.goto(BASE + '#trabajo/itemAv02');
  await B.pg.waitForSelector('[data-au=empezar]', { timeout: 20000 });
  await B.pg.click('[data-au=empezar]');
  await B.pg.waitForSelector('#auExamen fieldset[data-q=q1]', { timeout: 20000 });
  await B.pg.check('fieldset[data-q=q1] input[value="0"]');
  await cortarRed(B.ctx);
  await B.pg.waitForFunction(() => /No se ha podido (guardar|entregar)/.test(document.getElementById('exAvisoGuardado')?.textContent || '') || /No se ha podido entregar/.test(document.getElementById('auMsg')?.textContent || ''), null, { timeout: 30000 });
  const tTiempo = await B.pg.evaluate(() => `${document.getElementById('exAvisoGuardado')?.textContent || ''} ${document.getElementById('auMsg')?.textContent || ''} ${(document.getElementById('aula')?.textContent || '').slice(0, 400)}`);
  ok('al acabarse el tiempo, si falla el envío no dice que se hayan guardado las respuestas', !/se han guardado las (últimas )?respuestas/i.test(tTiempo) && /No se ha podido (guardar|entregar)/.test(tTiempo), tTiempo.replace(/\s+/g, ' ').slice(0, 220));
  ok('sigue el aviso y el examen abierto para reintentar', !!(await B.pg.$('#auExamen')) && !!(await B.pg.$('#exAvisoGuardado.on, #auMsg.ko')));
  const dT = await leer('trabajos/itemAv02_gE_6');
  ok('el intento cortado por el tiempo no queda entregado si falló el envío', dT?.estado !== 'entregado', dT?.estado);
  await B.ctx.close();
} finally {
  await b.close();
}

const fallos = res.filter((x) => !x).length;
if (errores.length) console.log('avisos de consola:', errores.slice(0, 8).join('\n'));
console.log(fallos ? `FAIL ${fallos}/${res.length}` : `OK  ${res.length}/${res.length}`);
process.exit(fallos ? 1 : 0);
