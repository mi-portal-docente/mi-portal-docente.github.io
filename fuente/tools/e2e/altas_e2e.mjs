// E2E segunda vuelta (grok-mejoras-dic): confirmación de altas nuevas, emuladores y reglas reales.
//   bash e2e/run_altas.sh   (ANTES=1: solo capturas, para comparar con main)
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
const tachar = (pg) => pg.addStyleTag({ content: '.pn-code,.gate-code,#gate-code,[data-codigo]{background:#1d1d1f!important;color:transparent!important;border-radius:4px}' }).catch(() => { });
const sh = async (pg, n) => { if (!SHOTS) return; await tachar(pg); await pg.waitForTimeout(1200); await pg.screenshot({ path: `${SHOTS}/${n}.png` }); };
const V = (v) => v instanceof Date ? { timestampValue: v.toISOString() } : v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(V) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
const poner = async (ruta, obj) => { const r = await fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }); if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); };
const listar = async (col) => { const L = []; let tok = ''; do { const j = await (await fetch(`${REST}/${col}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); (j.documents || []).forEach((d) => L.push(d)); tok = j.nextPageToken || ''; } while (tok); return L; };
const leer = async (ruta) => { const r = await fetch(`${REST}/${ruta}`, owner); return r.ok ? r.json() : null; };
const num = (f) => f == null ? null : +(f.doubleValue ?? f.integerValue);
const campos = (f) => { const o = {}; for (const [k, v] of Object.entries(f || {})) o[k] = v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? (v.nullValue !== undefined ? null : v.mapValue ? campos(v.mapValue.fields) : v.booleanValue ?? v.timestampValue)); return o; };
const sh2 = async (pg, n) => { if (!SHOTS) return; await tachar(pg); await pg.waitForTimeout(900); await pg.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: false }); };
const visible = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.offsetParent !== null; }, sel);
const dentro = (pg, t = 30000) => pg.waitForSelector('#cover .btn-enter, #subjects', { timeout: t }).then(() => true, () => false);
const espera = (pg) => pg.waitForSelector('#gate-espera:not([hidden])', { timeout: 30000 }).then(() => true, () => false);
const pinDoc = async (id) => { const d = await leer(`pines/${id}`); return d ? campos(d.fields) : null; };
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
  const alumno = async (n, pin, vp) => { const A = await contexto('alumno' + n, vp); await A.pg.goto(BASE); await loginAlumno(A.pg, G.codigo, n, pin); return A; };
  // ---- ya dado de alta antes de activar nada: entra como siempre
  const A3 = await alumno(3, '333333'); ok('sin el interruptor, un alta nueva entra como siempre', await dentro(A3.pg)); await A3.ctx.close();
  // ---- capturas «antes» (main) o «después»: la puerta del alumno y la pestaña Usuarios del profesor
  await P.pg.goto(BASE + '#panel/usuarios'); await P.pg.waitForSelector('#pnUsu', { timeout: 20000 }); await P.pg.waitForTimeout(800);
  if (ANTES) {
    await sh2(P.pg, 'altas_panel');
    const A5 = await alumno(5, '555555'); await dentro(A5.pg); await A5.ctx.close();
    const M = await contexto('movil', { width: 390, height: 844 }); await M.pg.goto(BASE); await gate(M.pg); await sh2(M.pg, 'altas_puerta_movil');
    const PM = await contexto('profeMovil', { width: 390, height: 844 }); await PM.pg.goto(BASE); await loginGoogle(PM.pg, 'profe@test.es'); await PM.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
    await PM.pg.goto(BASE + '#panel/usuarios'); await PM.pg.waitForSelector('#pnUsu', { timeout: 20000 }); await PM.pg.waitForTimeout(800); await PM.pg.locator('#pnUsuRes').scrollIntoViewIfNeeded(); await sh2(PM.pg, 'altas_panel_movil');
  } else {
    ok('panel: interruptor «Confirmar las altas nuevas», apagado por defecto', await P.pg.isVisible('[data-pn-altas=confirmar]') && !(await P.pg.isChecked('[data-pn-altas=confirmar]')));
    await P.pg.check('[data-pn-altas=confirmar]'); await P.pg.waitForTimeout(1500);
    ok('al activarlo se guarda en config/altas', campos((await leer('config/altas'))?.fields).confirmar === true);
    const A3b = await alumno(3, '333333'); ok('ya dado de alta: con el interruptor activado entra exactamente igual', await dentro(A3b.pg)); await A3b.ctx.close();
    // alta nueva → espera; el profesor la ve y la confirma → entra sola
    const A5 = await alumno(5, '555555'); ok('alta nueva: espera en la puerta («Alta pendiente»)', await espera(A5.pg));
    const p5 = await pinDoc(`${G.id}_5`); ok('su PIN queda pendiente', p5?.pendiente === true, JSON.stringify(p5));
    await P.pg.waitForSelector(`[data-alta="${G.id}_5"]`, { timeout: 20000 }); await sh2(P.pg, 'altas_panel');
    ok('el panel la lista en «Altas nuevas» y lo cuenta en la pestaña', /1 alta/.test(await P.pg.textContent('[data-pn-tab=conectados]')));
    const M = await alumno(7, '777777', { width: 390, height: 844 }); await espera(M.pg); await sh2(M.pg, 'altas_puerta_movil');
    await M.pg.reload(); ok('si recarga la página mientras espera, sigue esperando', await espera(M.pg));
    const PM = await contexto('profeMovil', { width: 390, height: 844 }); await PM.pg.goto(BASE); await loginGoogle(PM.pg, 'profe@test.es'); await PM.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
    await PM.pg.goto(BASE + '#panel/usuarios'); await PM.pg.waitForSelector(`[data-alta="${G.id}_7"]`, { timeout: 20000 });
    const anchoOk = await PM.pg.evaluate(() => document.documentElement.scrollWidth <= 392); await PM.pg.locator('#pnAltas').scrollIntoViewIfNeeded(); await sh2(PM.pg, 'altas_panel_movil');
    ok('móvil 390 px: sin desbordamiento horizontal', anchoOk); await PM.ctx.close();
    await P.pg.click(`[data-alta="${G.id}_5"] [data-pn=altaOk]`);
    ok('confirmar → el alumno entra solo, sin volver a escribir nada', await dentro(A5.pg));
    const c5 = await pinDoc(`${G.id}_5`); ok('PIN confirmado: pendiente false y fecha de confirmación', c5?.pendiente === false && !!c5?.confirmado);
    // rechazar → aviso, PIN borrado y sesión cerrada
    const A6 = await alumno(6, '666666'); await espera(A6.pg); await P.pg.waitForSelector(`[data-alta="${G.id}_6"]`, { timeout: 20000 });
    await P.pg.click(`[data-alta="${G.id}_6"] [data-pn=altaNo]`);
    await A6.pg.waitForFunction(() => /no ha confirmado el alta/.test(document.querySelector('#gate-err-a')?.textContent || ''), null, { timeout: 20000 }).catch(() => { });
    ok('rechazar → el alumno ve el aviso y no entra', /no ha confirmado el alta/.test(await A6.pg.textContent('#gate-err-a')) && !(await visible(A6.pg, '#subjects')));
    ok('rechazar → se borra su PIN', (await pinDoc(`${G.id}_6`)) === null);
    // teclado: el botón Confirmar se alcanza y se pulsa con Enter
    await P.pg.focus(`[data-alta="${G.id}_7"] [data-pn=altaOk]`); await P.pg.keyboard.press('Enter');
    ok('teclado: Confirmar con Enter', await dentro(M.pg));
    ok('ya no quedan altas pendientes', (await P.pg.$$('[data-alta]')).length === 0);
  }
} catch (e) { console.log('FAIL excepción: ' + (e?.stack || e)); fallos++; }
await b.close();
if (errores.length) { console.log('Errores de consola:\n' + errores.slice(0, 10).join('\n')); fallos += errores.length; }
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
