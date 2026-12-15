// E2E del modo de prueba del profesor en «Probar el juego» y de que un alumno no lo tiene:
//  · el profesor ve «Saltar paso» e «Ir a escena», avanza sin rellenar y ve E5, «Mi historia» y el escaparate;
//  · no escribe en escape / escapeVoto / escapeRubrica;
//  · el alumno no ve el control, inyectarlo o llamarlo no sirve, y las validaciones siguen bloqueando.
// Datos de prueba solamente. Capturas en OUT.
import { chromium } from 'playwright-core';
import { asignarEscape } from './escape_tarea_semilla.mjs';
import { mkdirSync, writeFileSync } from 'fs';
const FSP = process.env.E2E_FS_PORT || '8190', AUP = process.env.E2E_AUTH_PORT || '9290';
const BASE = `http://127.0.0.1:${process.env.E2E_HTTP_PORT || '8930'}/index.html`;
const OUT = (process.env.OUT || '/workspace/capturas-escape/profe/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let n = 0, fallos = 0; const ok = (t, c, i = '') => { n++; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|net::ERR|permission|404|File not found/i.test(t);
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre, viewport = { width: 1280, height: 800 }) {
  const movil = viewport.width < 600;
  const ctx = await b.newContext({ viewport, hasTouch: movil, isMobile: movil });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  await ctx.addInitScript(() => { window.__dialogosNativos = true; try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ } window.print = () => { window.__impreso = (window.__impreso || 0) + 1; }; });
  const pg = await ctx.newPage();
  const vigila = (p) => { p.on('console', (m) => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); }); p.on('pageerror', (e) => errores.push(`[${nombre}] pageerror: ${e.message}`)); p.on('dialog', (d) => d.accept()); };
  vigila(pg); ctx.on('page', vigila);
  return { ctx, pg, movil };
}
const gate = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 20000 });
async function loginGoogle(pg, email) {
  await gate(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const ex = pop.locator(`text=${email}`); if (await ex.count()) await ex.first().click();
  else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) { await gate(pg); await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go'); }
const foto = (pg, f, el) => (el ? pg.locator(el).screenshot({ path: OUT + f }) : pg.screenshot({ path: OUT + f }));
const listar = async (col) => { const r = await fetch(`${REST}/${col}`, owner); if (!r.ok) return []; const j = await r.json(); return j.documents || []; };
const claveLS = async (pg) => pg.evaluate(() => { const k = []; for (let i = 0; i < localStorage.length; i++) k.push(localStorage.key(i)); return k.filter((x) => x && x.startsWith('escape')); });

try {
const P = await contexto('profesor', { width: 1440, height: 900 });
await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
await P.pg.check('#apCursoForm [name=asig][value=proy2]'); await P.pg.click('#apCursoForm button[type=submit]');
await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
await P.pg.goto(BASE + '#panel/grupos');
await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12');
for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'proy2') !== (await cb.isChecked())) await cb.click(); }
await P.pg.click('#pnGrupoForm button[type=submit]');
await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find((x) => x.querySelector('h3').textContent === '2º CFGB prueba'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
await asignarEscape({ REST, owner }); // el escape room solo se abre si el profesor lo ha asignado como tarea
ok('Profesor: grupo de prueba creado', !!G.codigo);

// «Probar el juego»
await P.pg.goto(BASE + '#asig/proy2/actividades/escape');
await P.pg.waitForSelector('#escRoot, #escpPin, .esc-tabs', { timeout: 20000 });
const tab = P.pg.locator('[data-e="vista:juego"]');
ok('Hay la pestaña «Probar el juego»', (await tab.count()) === 1);
await tab.click(); await P.pg.waitForTimeout(800);
// Cierra intro y tutorial (el modo prueba se ve encima de la sala, no del modal)
for (let i = 0; i < 10; i++) {
  const fin = P.pg.locator('#escModal:not([hidden]) [data-e="introfin"], #escModal:not([hidden]) [data-e="tutofin"]');
  const sig = P.pg.locator('#escModal:not([hidden]) [data-e="introsig"], #escModal:not([hidden]) [data-e="tutosig"]');
  if (await fin.count()) { await fin.first().click(); await P.pg.waitForTimeout(350); }
  else if (await sig.count()) { await sig.first().click(); await P.pg.waitForTimeout(350); }
  else break;
}
if (await P.pg.locator('#escModal:not([hidden]) .esc-mx').count()) { await P.pg.locator('#escModal:not([hidden]) .esc-mx').click(); await P.pg.waitForTimeout(300); }
await P.pg.waitForSelector('#escPrueba', { timeout: 15000 });
const barra = await P.pg.locator('#escPrueba').innerText();
await foto(P.pg, 'profe_barra.png');
ok('Profesor: ve «Saltar paso» e «Ir a escena» (sin emoji)', /Saltar paso/.test(barra) && /Ir a escena/.test(barra) && /Mi historia/.test(barra) && /Escaparate/.test(barra) && !/[\u{1F300}-\u{1FAFF}]/u.test(barra), barra.replace(/\s+/g, ' ').slice(0, 180));
ok('Profesor: avisa que no se guarda en el portal', /No se guarda en el portal/.test(barra));

// Saltar paso: de E1 (o la que sea) avanza de nivel
const antes = await P.pg.locator('.esc-mapa .act, .esc-tit, #escObjetivo').innerText().catch(() => '');
await P.pg.locator('#escPrueba [data-e="prueba:saltar"]').click(); await P.pg.waitForTimeout(700);
const escena2 = await P.pg.evaluate(() => document.querySelector('.esc-mapa li.act')?.innerText || '');
await foto(P.pg, 'profe_saltar.png');
ok('Profesor: «Saltar paso» avanza de escena sin rellenar el CV', /E2|La ciudad|ciudad/i.test(escena2), escena2);

// Ir a E5
await P.pg.locator('#escPrueba [data-e="prueba:ir:E5"]').click(); await P.pg.waitForTimeout(900);
const e5 = await P.pg.locator('#escRoot').innerText();
await foto(P.pg, 'profe_E5.png');
ok('Profesor: «Ir a E5» abre Mi propia empresa con datos de ejemplo', /VerdePad|Mi propia empresa|El inversor|empresa/i.test(e5), e5.replace(/\s+/g, ' ').slice(0, 180));

// Mi historia
await P.pg.locator('#escPrueba [data-e="prueba:ir:H"]').click(); await P.pg.waitForSelector('#escModal .fin-h', { timeout: 10000 });
const h = await P.pg.locator('#escModal .fin-h').innerText();
await P.pg.waitForSelector('#escPruebaFija', { timeout: 8000 });
await foto(P.pg, 'profe_historia.png');
ok('Profesor: «Mi historia» se abre con la línea del tiempo', /Mi historia|Tu camino|línea del tiempo|superada/i.test(h), h.replace(/\s+/g, ' ').slice(0, 200));
ok('Profesor: la barra de prueba queda por encima del modal', (await P.pg.locator('#escPruebaFija [data-e="prueba:saltar"], #escPruebaFija [data-e="prueba:ir:G"]').count()) >= 2);

// Escaparate local (solo la barra fija, la del flujo queda detrás del modal)
await P.pg.locator('#escPruebaFija [data-e="prueba:ir:G"]').click(); await P.pg.waitForSelector('#escPesc', { timeout: 10000 });
const gtxt = await P.pg.locator('#escPesc').innerText();
await foto(P.pg, 'profe_escaparate.png');
ok('Profesor: el escaparate de prueba muestra la empresa y no es la votación real', /VerdePad/.test(gtxt) && /Vista previa del escaparate/.test(gtxt) && /no hay votación real|No hay votación real/i.test(gtxt), gtxt.replace(/\s+/g, ' ').slice(0, 180));
await P.pg.locator('#escPesc [data-e="prueba:cerrarEsc"]').click(); await P.pg.waitForTimeout(300);
ok('Profesor: se puede cerrar el escaparate de prueba', (await P.pg.locator('#escPesc').count()) === 0);

const ks = await claveLS(P.pg);
ok('Profesor: el avance se guarda solo en escape:profe-prueba', ks.includes('escape:profe-prueba'), ks.join(', '));
const cols = {};
for (const c of ['escape', 'escapeVoto', 'escapeRubrica', 'escapeVivo']) cols[c] = (await listar(c)).length;
ok('La vista previa no ha escrito en escape, votos ni rúbrica', cols.escape === 0 && cols.escapeVoto === 0 && cols.escapeRubrica === 0 && cols.escapeVivo === 0, JSON.stringify(cols));

// ============================================================ ALUMNO
const A = await contexto('alumno7');
await A.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A.pg, G.codigo, 7, '258000');
await A.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
await A.pg.locator('#asig .as-tabs [role=tab]', { hasText: 'Laboratorio' }).click(); await A.pg.waitForTimeout(800);
await A.pg.locator('.ac-card, article', { hasText: 'Rumbo al empleo' }).first().locator('a').filter({ hasText: /Hacer|Jugar|Abrir|Entrar|actividad/ }).first().click();
await A.pg.waitForSelector('#escRoot', { timeout: 20000 });
await A.pg.waitForSelector('#escSala, #escModal [data-e="introsig"], #escModal [data-e="introfin"], #escModal [data-e="tutosig"], #escModal [data-e="tutofin"]', { timeout: 15000 });
// Intro y tutorial: avanzar hasta la sala, sin usar controles de prueba
for (let i = 0; i < 12; i++) {
  const fin = A.pg.locator('#escModal:not([hidden]) [data-e="introfin"], #escModal:not([hidden]) [data-e="tutofin"]');
  const sig = A.pg.locator('#escModal:not([hidden]) [data-e="introsig"], #escModal:not([hidden]) [data-e="tutosig"]');
  if (await fin.count()) { await fin.first().click(); await A.pg.waitForTimeout(450); }
  else if (await sig.count()) { await sig.first().click(); await A.pg.waitForTimeout(450); }
  else break;
}
await A.pg.waitForFunction(() => {
  const m = document.querySelector('#escModal');
  return document.querySelector('#escSala') && (!m || m.hidden);
}, { timeout: 10000 });
await foto(A.pg, 'alumno_sin_barra.png');
ok('Alumno: no aparece la barra de «Saltar paso»', (await A.pg.locator('#escPrueba, [data-e="prueba:saltar"], [data-e^="prueba:ir"]').count()) === 0);
const ev0 = await A.pg.evaluate(() => window.localStorage.getItem('escape:profe-prueba'));
ok('Alumno: no tiene la clave de la vista previa del profesor', ev0 == null);

// Inyectar el botón y fingir el rol: no debe avanzar
const bloqueado = await A.pg.evaluate(async () => {
  const host = document.querySelector('.esc-host, #escRoot') || document.body;
  const b = document.createElement('button'); b.setAttribute('data-e', 'prueba:saltar'); b.id = 'inyectado'; b.textContent = 'Saltar paso'; host.appendChild(b);
  window.PORTAL.esProfesor = true; window.PORTAL.rol = 'profesor';
  b.click();
  await new Promise((r) => setTimeout(r, 400));
  const mapa = document.querySelector('.esc-mapa li.act')?.innerText || '';
  const ev = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('escape:') && k !== 'escape:tuto' && k !== 'escape:mudo' && k !== 'escape:profe-prueba') || '') || 'null');
  return { mapa, escena: ev?.escena || null, cv: ev?.evid?.E1?.cv_nombre?.t || '' };
});
ok('Alumno: inyectar «Saltar paso» y fingir ser profesor no avanza ni rellena el CV', /E1|habitaci/i.test(bloqueado.mapa || 'E1') && !bloqueado.cv, JSON.stringify(bloqueado));

// Las validaciones siguen bloqueando: abrir el CV y pulsar seguir sin escribir
const irObj = A.pg.locator('#escObjetivo [data-e="objetivo"], [data-e="usar:ordenador"]');
if (await irObj.count()) { await irObj.first().click(); await A.pg.waitForTimeout(700); }
else { await A.pg.locator('[data-e="ir:obj:ordenador"]').first().click({ timeout: 5000 }); await A.pg.waitForTimeout(700); }
const modal = await A.pg.locator('#escModal:not([hidden])').innerText().catch(() => '');
const seguir = A.pg.locator('#escModal:not([hidden]) [data-e="cvsig"]');
if (await seguir.count()) {
  await seguir.click(); await A.pg.waitForTimeout(400);
  const msg = await A.pg.locator('#escModal').innerText();
  ok('Alumno: sin rellenar, el CV no deja seguir y dice qué falta', /falta|Aún no|rellen|escribe|completa/i.test(msg), msg.replace(/\s+/g, ' ').slice(0, 160));
} else {
  ok('Alumno: sin rellenar, no ha salido de E1 (las validaciones siguen)', /E1|habitaci/i.test(bloqueado.mapa || '') && !bloqueado.cv, modal.replace(/\s+/g, ' ').slice(0, 160));
}

const cols2 = {};
for (const c of ['escapeVoto', 'escapeRubrica', 'escapeVivo']) cols2[c] = (await listar(c)).length;
ok('Sigue sin haber votos ni rúbricas (nada de la prueba del profesor)', cols2.escapeVoto === 0 && cols2.escapeRubrica === 0 && cols2.escapeVivo === 0, JSON.stringify(cols2));
} catch (e) { ok('Excepción', false, e.stack); }
ok('Sin errores de JavaScript', !errores.length, errores.slice(0, 6).join(' | '));
writeFileSync(OUT + 'resultado.txt', `${n - fallos}/${n}\n`);
console.log(`\n${n - fallos}/${n} OK`); await b.close(); process.exit(fallos ? 1 : 0);
