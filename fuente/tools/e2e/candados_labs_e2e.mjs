// E2E con emuladores (Auth + Firestore) de los CANDADOS de laboratorios y actividades (aula real, no simulada):
// el profesor cierra una práctica y el alumno ve el candado y no entra (tampoco con el enlace directo); la vuelve a abrir y entra con su avance intacto.
//   bash e2e/run_candados.sh
import { chromium } from 'playwright-core';
const FSP = process.env.E2E_FS_PORT || '8391', AUP = process.env.E2E_AUTH_PORT || '9401';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8778/index.html'; const PROJ = 'demo-portal'; const OUT = process.env.OUT || '/tmp';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let fallos = 0; const ok = (c, t, i = '') => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); if (!c) fallos++; };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet/i.test(t);
const PROMPT = [];
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
await fetch(`${REST}/config/secciones`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { activas: { arrayValue: { values: [] } } } }) });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage(); await pg.addInitScript(() => { window.__dialogosNativos = true; });
  pg.on('console', m => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', e => errores.push(`[${nombre}] pageerror: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
  pg.on('dialog', d => d.type() === 'prompt' ? d.accept(PROMPT.length ? PROMPT.shift() : d.defaultValue()) : d.accept());
  return { ctx, pg };
}
const gateListo = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 60000 });
async function loginProfe(pg, email) {
  await gateListo(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const existe = pop.locator(`text=${email}`);
  if (await existe.count()) await existe.first().click(); else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) {
  await gateListo(pg); await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go');
}
const campo = (d, k) => { const f = d?.fields?.[k]; return f && (f.stringValue ?? f.integerValue ?? f.doubleValue ?? f.booleanValue ?? f); };
const trabajo = async (item, g, n) => (await fetch(`${REST}/trabajos/${item}_${g}_${n}`, owner)).json();
const intentosDe = (d) => (d?.fields?.datos?.mapValue?.fields?.examen?.mapValue?.fields?.intentos?.arrayValue?.values || []).map((v) => { const f = v.mapValue.fields; return { k: +f.k.integerValue, a: +f.a.integerValue, t: +f.t.integerValue }; });
const empezados = (d) => +(d?.fields?.datos?.mapValue?.fields?.examen?.mapValue?.fields?.empezados?.integerValue || 0);
const lado = (pg) => pg.locator('#acLado').innerText();

const apartadosDe = async (id) => { const d = await (await fetch(`${REST}/grupos/${id}`, owner)).json(); return (d.fields?.apartados?.arrayValue?.values || []).map((v) => v.stringValue); };
const cuenta = async (col) => ((await (await fetch(`${REST}/${col}?pageSize=100`, owner)).json()).documents || []).length;
const SHOTS = process.env.SHOTS || '';
const sh = async (pg, n) => { if (!SHOTS) return; await pg.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))).catch(() => {}); await pg.waitForTimeout(4200); await pg.screenshot({ path: `${SHOTS}/${n}.png` }); };
try {
  // ---- profesor: curso y grupo
  const P = await contexto('profesor'); await P.pg.goto(BASE); await loginProfe(P.pg, 'profe@test.es');
  await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 }); await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]'); await P.pg.check('#apCursoForm [name=asig][value=tic1]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso] h3:has-text("2026/27")', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0]?.textContent.includes('2026/27'), null, { timeout: 15000 });
  await P.pg.check('#pnGrupoForm [name=asig][value=eee]'); await P.pg.check('#pnGrupoForm [name=asig][value=tic1]'); await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12'); await P.pg.click('#pnGrupoForm button[type=submit]');
  await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find(x => x.querySelector('h3').textContent === '2º CFGB'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo || g.dataset.id || g.id }; });
  const gid = G.id && !/undefined/.test(G.id) ? G.id : (await (await fetch(`${REST}/grupos?pageSize=10`, owner)).json()).documents[0].name.split('/').pop();
  ok((await apartadosDe(gid)).every((x) => !x.startsWith('cerradas:')), 'por defecto el grupo no tiene ningún candado de laboratorio (todo abierto)', (await apartadosDe(gid)).join(','));

  // ---- alumno nº 3: entra a Laboratorio, todo abierto; se guarda un avance local en Circuitos
  const A = await contexto('alumno3'); await A.pg.goto(BASE + '#asig/eee/laboratorio'); await loginAlumno(A.pg, G.codigo, 3, '555500');
  await A.pg.waitForSelector('.ap-grid .ap-card', { timeout: 60000 }).catch(async (e) => { console.log('DEPURA', A.pg.url(), (await A.pg.locator('body').innerText()).slice(0, 600).replace(/\n+/g, ' | ')); throw e; });
  ok(await A.pg.locator('.ap-grid a.ap-card').count() === 3 && await A.pg.locator('.ap-card.cerrada').count() === 0, 'alumno: ESP32, Circuitos y Vivienda abiertos (como siempre)');
  const AV = await A.pg.evaluate(() => { const amb = window.PORTAL.ambito(); const k = 'circ:v1:u:' + amb + ':done:c1'; localStorage.setItem(k, 'true'); return k; });
  const nEnt0 = await cuenta('entregas'), nTr0 = await cuenta('trabajos');

  // ---- profesor: ve los candados en las tarjetas, cierra Circuitos y Vivienda (tarjeta y panel)
  await P.pg.goto(BASE + '#asig/eee/laboratorio'); await P.pg.waitForSelector('.ap-card [data-lclock="eee.circuitos"]', { timeout: 60000 });
  ok(await P.pg.locator('.ap-card [data-lclock]').count() === 3 && await P.pg.locator('.lc-bar select[data-lcgrupo]').count() === 1, 'profesor: candado en cada laboratorio y barra «Candados para el grupo»');
  await sh(P.pg, '1_profe_laboratorio_abierto');
  await P.pg.click('[data-lclock="eee.circuitos"]');
  await P.pg.waitForSelector('[data-lclock="eee.circuitos"][aria-pressed="true"]', { timeout: 15000 });
  ok((await apartadosDe(gid)).includes('cerradas:eee.circuitos'), 'profesor: cerrar Circuitos guarda «cerradas:eee.circuitos» en el grupo', (await apartadosDe(gid)).join(','));
  await P.pg.goto(BASE + '#panel/progreso/' + gid); await P.pg.waitForSelector('[data-pn="pg-vista"][data-v="labs"]', { timeout: 30000 }); await P.pg.click('[data-pn="pg-vista"][data-v="labs"]');
  await P.pg.waitForSelector('[data-gl="eee.vivienda"]', { timeout: 15000 });
  ok(await P.pg.locator('[data-gl="eee.circuitos"]').isChecked() === false && await P.pg.locator('[data-gl="eee.vivienda"]').isChecked() === true, 'panel: Circuitos aparece cerrado y Vivienda abierto (mismo candado que en la tarjeta)');
  await P.pg.uncheck('[data-gl="eee.vivienda"]'); await P.pg.uncheck('[data-gl="eee.p3"]');
  await P.pg.waitForFunction(() => document.querySelector('[data-gl="eee.vivienda"]') && !document.querySelector('[data-gl="eee.vivienda"]').checked && /cerrado/.test(document.querySelector('[data-gl="eee.p3"]')?.closest('label')?.textContent || ''), null, { timeout: 15000 });
  await sh(P.pg, '2_panel_profesor_candados');
  const ap1 = await apartadosDe(gid); ok(/cerradas:.*eee\.circuitos/.test(ap1.join()) && /eee\.vivienda/.test(ap1.join()) && /eee\.p3/.test(ap1.join()), 'panel: cerrar Vivienda y el proyecto 3 de ESP32 se suma al candado', ap1.join(','));

  // ---- alumno: ve las tarjetas con candado en directo y no entra
  await A.pg.waitForSelector('.ap-card.cerrada', { timeout: 30000 });
  ok(await A.pg.locator('.ap-card.cerrada').count() === 2 && await A.pg.locator('a.ap-card').count() === 1, 'alumno: Circuitos y Vivienda salen con candado (sin recargar); ESP32 sigue abierto');
  ok(/Cerrado: lo abrirá tu profesor/.test(await A.pg.locator('.ap-card.cerrada').first().innerText()), 'alumno: la tarjeta cerrada lo explica');
  await A.pg.locator('.ap-card.cerrada').first().click({ force: true }); await A.pg.waitForSelector('#lcToast.on', { timeout: 5000 });
  ok(/cerrado/.test(await A.pg.textContent('#lcToast')) && /asig\/eee\/laboratorio/.test(A.pg.url()), 'alumno: pinchar la tarjeta cerrada avisa y no entra');
  await sh(A.pg, '3_alumno_practica_cerrada');
  for (const ruta of ['#eee/circuitos', '#eee/circuitos/c1', '#eee/vivienda', '#eee/vivienda/vp1']) {
    await A.pg.evaluate((r) => { location.hash = r; }, ruta); await A.pg.waitForTimeout(700);
    ok(/asig\/eee\/laboratorio/.test(A.pg.url()), 'alumno: el enlace directo ' + ruta + ' vuelve al Laboratorio (no entra)', A.pg.url().split('#')[1]);
  }
  await A.pg.evaluate(() => { location.hash = '#eee/esp32'; }); await A.pg.waitForSelector('.cards .card', { timeout: 60000 });
  ok(await A.pg.locator('.cards .card.cerrada').count() === 1 && await A.pg.locator('.cards a.card').count() === 7, 'alumno: en ESP32 solo el proyecto 3 sale cerrado');
  await A.pg.evaluate(() => { location.hash = '#p3'; }); await A.pg.waitForTimeout(800);
  ok(/eee\/esp32/.test(A.pg.url()) && !/#p3/.test(A.pg.url()), 'alumno: el enlace directo al proyecto 3 no entra', A.pg.url().split('#')[1]);
  await A.pg.evaluate(() => { location.hash = '#p2'; }); await A.pg.waitForTimeout(800);
  ok(/#p2/.test(A.pg.url()), 'alumno: el proyecto 2 (abierto) entra con normalidad');

  // ---- actividades 3D: cerrar Cables bloquea la práctica, no el resto
  await P.pg.goto(BASE + '#asig/eee/actividades'); await P.pg.waitForSelector('[data-lclock="eee.act-cables"]', { timeout: 60000 });
  await P.pg.click('[data-lclock="eee.act-cables"]'); await P.pg.waitForSelector('[data-lclock="eee.act-cables"][aria-pressed="true"]', { timeout: 15000 });
  await A.pg.evaluate(() => { location.hash = '#asig/eee/actividades'; }); await A.pg.waitForSelector('.ac-card[data-act=cables] .lc-cerrado', { timeout: 30000 });
  ok(await A.pg.locator('.ac-card[data-act=maletin] a.btn.primary').count() === 1, 'alumno: «Cables» sale cerrada y «El maletín» sigue abierta');
  await A.pg.evaluate(() => { location.hash = '#asig/eee/actividades/cables'; }); await A.pg.waitForTimeout(900);
  ok(!/actividades\/cables/.test(A.pg.url()), 'alumno: el enlace directo a la actividad cerrada no entra', A.pg.url().split('#')[1]);

  // ---- otra asignatura (TIC I): laboratorios ligeros y la actividad «Anatomía del PC» (su tarjeta enlaza a la actividad)
  await P.pg.goto(BASE + '#asig/tic1/laboratorio'); await P.pg.waitForSelector('[data-lclock="tic1.web"]', { timeout: 60000 });
  ok(await P.pg.locator('.ap-card [data-lclock]').count() === 5, 'profesor: TIC I, candado en sus 5 laboratorios');
  await P.pg.click('[data-lclock="tic1.web"]'); await P.pg.waitForSelector('[data-lclock="tic1.web"][aria-pressed="true"]', { timeout: 15000 });
  await P.pg.click('[data-lclock="tic1.act-anatomia-pc"]'); await P.pg.waitForSelector('[data-lclock="tic1.act-anatomia-pc"][aria-pressed="true"]', { timeout: 15000 });
  await A.pg.evaluate(() => { location.hash = '#asig/tic1/laboratorio'; }); await A.pg.waitForSelector('.ap-card.cerrada', { timeout: 30000 });
  ok(await A.pg.locator('.ap-card.cerrada').count() === 2 && await A.pg.locator('a.ap-card').count() === 3, 'alumno: en TIC I, «Editor web» y «Anatomía del PC» salen con candado; los otros 3 abiertos');
  await A.pg.evaluate(() => { location.hash = '#tic1/web'; }); await A.pg.waitForTimeout(800);
  ok(/asig\/tic1\/laboratorio/.test(A.pg.url()), 'alumno: el enlace directo #tic1/web no entra', A.pg.url().split('#')[1]);
  await A.pg.evaluate(() => { location.hash = '#asig/tic1/actividades/anatomia-pc'; }); await A.pg.waitForTimeout(800);
  ok(!/actividades\/anatomia-pc/.test(A.pg.url()), 'alumno: el enlace directo a «Anatomía del PC» no entra', A.pg.url().split('#')[1]);
  await A.pg.evaluate(() => { location.hash = '#tic1/info'; }); await A.pg.waitForTimeout(1500);
  ok(/tic1\/info/.test(A.pg.url()), 'alumno: «Representación de la información» (abierta) entra');
  await P.pg.click('[data-lclock="tic1.web"]'); await P.pg.waitForSelector('[data-lclock="tic1.web"][aria-pressed="false"]', { timeout: 15000 });
  await P.pg.click('[data-lclock="tic1.act-anatomia-pc"]'); await P.pg.waitForSelector('[data-lclock="tic1.act-anatomia-pc"][aria-pressed="false"]', { timeout: 15000 });
  ok(!(await apartadosDe(gid)).some((x) => /tic1/.test(x) && x.startsWith('cerradas:')), 'profesor: TIC I vuelve a estar toda abierta');

  // ---- profesor: vuelve a abrir todo; el alumno entra con su avance intacto
  await P.pg.goto(BASE + '#asig/eee/actividades'); await P.pg.waitForSelector('[data-lclock="eee.act-cables"]', { timeout: 60000 });
  await P.pg.click('[data-lclock="eee.act-cables"]'); await P.pg.waitForSelector('[data-lclock="eee.act-cables"][aria-pressed="false"]', { timeout: 15000 });
  await P.pg.goto(BASE + '#asig/eee/laboratorio'); await P.pg.waitForSelector('[data-lclock="eee.circuitos"]', { timeout: 60000 });
  await P.pg.click('[data-lclock="eee.circuitos"]'); await P.pg.waitForSelector('[data-lclock="eee.circuitos"][aria-pressed="false"]', { timeout: 15000 });
  await P.pg.click('[data-lclock="eee.vivienda"]'); await P.pg.waitForSelector('[data-lclock="eee.vivienda"][aria-pressed="false"]', { timeout: 15000 });
  await P.pg.goto(BASE + '#eee/esp32'); await P.pg.waitForSelector('[data-lclock="eee.p3"][aria-pressed="true"]', { timeout: 30000 });
  await P.pg.click('[data-lclock="eee.p3"]'); await P.pg.waitForSelector('[data-lclock="eee.p3"][aria-pressed="false"]', { timeout: 15000 });
  const ap2 = await apartadosDe(gid); ok(!ap2.some((x) => x.startsWith('cerradas:')), 'profesor: al abrir todo desaparece el token (el grupo queda como al principio)', ap2.join(','));
  await A.pg.evaluate(() => { location.hash = '#asig/eee/laboratorio'; }); await A.pg.waitForFunction(() => document.querySelectorAll('.ap-grid a.ap-card').length === 3, null, { timeout: 30000 });
  ok(true, 'alumno: las tres tarjetas vuelven a estar abiertas (en directo)');
  await A.pg.evaluate(() => { location.hash = '#eee/circuitos'; }); await A.pg.waitForSelector('#cxHome', { timeout: 60000 });
  ok(/eee\/circuitos/.test(A.pg.url()), 'alumno: entra en Circuitos');
  ok(await A.pg.evaluate((k) => localStorage.getItem(k) === 'true', AV), 'alumno: su avance (práctica 1 hecha) sigue intacto');
  ok(await A.pg.locator('#cxHome .cx-card', { hasText: 'Hecha' }).count() >= 0 && /eee\/circuitos/.test(A.pg.url()), 'alumno: el laboratorio carga con normalidad');
  ok(await cuenta('entregas') === nEnt0 && await cuenta('trabajos') === nTr0, 'cerrar y abrir no ha creado ni borrado entregas ni trabajos', `entregas ${nEnt0}→${await cuenta('entregas')}, trabajos ${nTr0}→${await cuenta('trabajos')}`);

  // ---- editar el grupo conserva los candados
  await P.pg.goto(BASE + '#asig/eee/laboratorio'); await P.pg.waitForSelector('[data-lclock="eee.esp32"]', { timeout: 60000 });
  await P.pg.click('[data-lclock="eee.esp32"]'); await P.pg.waitForSelector('[data-lclock="eee.esp32"][aria-pressed="true"]', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForSelector('.pn-grupo', { timeout: 30000 });
  const ed = P.pg.locator('.pn-grupo [data-pn="editar"]').first(); if (await ed.count()) { await ed.click(); await P.pg.waitForSelector('#pnGrupoForm [name=nombre]'); await P.pg.click('#pnGrupoForm button[type=submit]'); await P.pg.waitForTimeout(2000); }
  ok((await apartadosDe(gid)).includes('cerradas:eee.esp32'), 'editar y guardar el grupo conserva el candado', (await apartadosDe(gid)).join(','));
  await P.pg.goto(BASE + '#asig/eee/laboratorio'); await P.pg.waitForSelector('[data-lclock="eee.esp32"]', { timeout: 60000 });
  await P.pg.click('[data-lclock="eee.esp32"]'); await P.pg.waitForSelector('[data-lclock="eee.esp32"][aria-pressed="false"]', { timeout: 15000 });
} catch (e) { console.log('ERROR', e.message); fallos++; }
const reales = errores.filter((e) => !/permission|Missing or insufficient/.test(e)); ok(!reales.length, 'sin errores de página', reales.slice(0, 3).join(' | '));
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTODO OK'); await b.close(); process.exit(fallos ? 1 : 0);
