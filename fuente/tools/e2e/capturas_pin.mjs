// Capturas antes/después de los textos del PIN (fase 4). Sin pruebas: solo imágenes en SHOTS.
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
const V = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(V) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
const poner = async (ruta, obj) => { const r = await fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }); if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); };
const listar = async (col) => { const L = []; let tok = ''; do { const j = await (await fetch(`${REST}/${col}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); (j.documents || []).forEach((d) => L.push(d)); tok = j.nextPageToken || ''; } while (tok); return L; };
const leer = async (ruta) => { const r = await fetch(`${REST}/${ruta}`, owner); return r.ok ? r.json() : null; };
const num = (f) => f == null ? null : +(f.doubleValue ?? f.integerValue);
try {
  const P = await contexto('profesor', process.env.MOVIL ? { width: 390, height: 844 } : undefined);
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=proy2]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', 'Grupo de prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '8');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'proy2') !== (await cb.isChecked())) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]'); await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input', { timeout: 30000 });
  await P.pg.fill('#escpP1', '4821'); await P.pg.fill('#escpP2', '4821'); await P.pg.locator('[data-p="fijarPin"]').click(); await P.pg.waitForTimeout(1500);
  await P.pg.evaluate(() => document.querySelector('#escpPin')?.scrollIntoView({ block: 'center' })); await sh(P.pg, 'pin_guardian');
  const A = await contexto('alumno', { width: 390, height: 844 }); await A.pg.goto(BASE); await gate(A.pg); await A.pg.fill('#gate-code', 'FARO-472'); await A.pg.waitForTimeout(500); await sh(A.pg, 'gate_pin');
} catch (e) { console.log('FAIL ' + (e?.stack || e)); fallos++; }
await b.close(); process.exit(fallos ? 1 : 0);
