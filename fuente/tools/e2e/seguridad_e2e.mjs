// E2E de seguridad (grok-mejoras-dic, fase 4) con emuladores y reglas reales:
//  · PIN: los nuevos (alumno y guardián) de 6 a 8 cifras; quien ya tenía uno de 4 sigue entrando.
//  · Inyección: textos con HTML/JS en nombre de grupo, entregas, informe, comentarios, evidencias y rúbrica del escape
//    se ven como texto en las pantallas del profesor y del alumno (no se ejecuta nada).
//   bash e2e/run_seguridad.sh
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
// Texto malicioso: si algún innerHTML lo pinta sin escapar, se crea un <img> y su onerror sube window.__xss.
const X = (q) => `${q} "><img src=x onerror="window.__xss=(window.__xss||0)+1"><script>window.__xss=99</script>`;
const limpio = async (pg, donde) => { const r = await pg.evaluate(() => ({ xss: window.__xss || 0, img: document.querySelectorAll('img[src="x"]').length })); ok(`inyección: ${donde} no ejecuta ni pinta HTML del texto`, r.xss === 0 && r.img === 0, JSON.stringify(r)); };
const hashPinAl = (grupo, numero, pin) => createHash('sha256').update(`portal-docente|${grupo}|${numero}|${pin}`).digest('hex');
try {
  const P = await contexto('profesor');
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  for (const a of ['proy2', 'eee']) await P.pg.check(`#apCursoForm [name=asig][value=${a}]`); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
  const NOMBRE = 'Grupo <img src=x onerror="window.__xss=1">';
  await P.pg.fill('#pnGrupoForm [name=nombre]', NOMBRE); await P.pg.fill('#pnGrupoForm [name=alumnos]', '8');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if (['proy2', 'eee'].includes(v) !== (await cb.isChecked())) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]'); await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  await P.pg.waitForTimeout(800);
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].pop(); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo, h3: g.querySelector('h3').textContent }; });
  ok('el nombre del grupo con HTML se ve como texto', G.h3.includes('<img'), G.h3);
  await limpio(P.pg, 'panel de grupos');
  // ---- PIN del guardián: uno nuevo de 4 cifras ya no vale; de 6, sí
  await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 30000 });
  await P.pg.fill('#escpP1', '4821'); await P.pg.fill('#escpP2', '4821'); await P.pg.locator('[data-p="fijarPin"]').click(); await P.pg.waitForTimeout(800);
  ok('guardián: un PIN nuevo de 4 cifras se rechaza', /6 a 8 cifras/.test(await P.pg.locator('#escpPinMsg').innerText()) && !(await leer('escapeConf/pin')));
  await P.pg.fill('#escpP1', '482193'); await P.pg.fill('#escpP2', '482193'); await P.pg.locator('[data-p="fijarPin"]').click();
  await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });
  ok('guardián: un PIN de 6 cifras se guarda (solo su huella)', !!(await leer('escapeConf/pin')));
  // ---- semilla con textos maliciosos (alumno y profesor)
  const g = G.id; const al = (k) => `${g}_${k}`; const T0 = Date.now() - 3600e3; const r = { teclas: 3, pegar: 1, saltos: 1, rapido: 0, pestanas: 0, ms: 5000 };
  await poner(`escape/${al(3)}`, { v: 1, al: al(3), grupo: g, numero: 3, escena: 'E2', pos: {}, inv: [{ k: 'cv', i: 'file-text', t: X('CV') }], mini: {}, energia: 90, sencillo: false, llamada: { esc: 'E2', ms: Date.now() - 60000 },
    evid: { E1: { correo: { t: X('correo'), r } }, E5: { emp_nombre: { t: X('emp'), r }, prod_nombre: { t: X('prod'), r } } }, log: { tabs: 0, seg: 0, inicio: T0 } });
  await poner(`escapeAbre/${al(3)}_E1`, { al: al(3), esc: 'E1', por: 'profesor', fecha: new Date(T0).toISOString() });
  await poner(`escapeRubrica/${al(3)}`, { al: al(3), grupo: g, crit: { '3.a': 5, _v: 2 }, autoria: 'ok', com: X('comentario rúbrica'), nota: 5 });
  await poner(`escapeProf/${al(3)}`, { repetir: { E1: { t: X('repetir'), ms: T0 } } });
  await poner(`entregas/${al(3)}_n1`, { uid: 'x', codigo: G.codigo, grupo: g, numero: 3, practica: 'n1', tipo: 'circuitos', titulo: X('título'), fecha: new Date(T0).toISOString(), al: al(3),
    datos: { montaje: '{}', respuestas: { q1: X('resp') }, comprobacion: { ok: false, nota: 4, items: [{ t: X('item'), ok: false }] }, informe: { mediciones: X('med'), problemas: X('prob'), conclusiones: X('conc') }, materiales: X('mat') }, nota: 5, comentario: X('comentario profe') });
  // ---- profesor: entregas, detalle, escape (cola, detalle, rúbrica, evidencias, avisos)
  await P.pg.goto(BASE + '#panel/entregas'); await P.pg.waitForSelector(`[data-ent="${al(3)}_n1"]`, { timeout: 30000 }); await limpio(P.pg, 'lista de entregas');
  await P.pg.click(`[data-ent="${al(3)}_n1"]`); await P.pg.waitForSelector('#pnDetalle h3'); await P.pg.waitForTimeout(800); await limpio(P.pg, 'detalle de la entrega (informe, respuestas, comprobación, comentario)');
  await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpTabla table', { timeout: 30000 }); await P.pg.waitForTimeout(800);
  await P.pg.click(`[data-p="ver:${al(3)}"]`); await P.pg.waitForSelector('#escpDet:not([hidden])'); await P.pg.waitForTimeout(500); await limpio(P.pg, 'escape: cola y detalle del alumno');
  await P.pg.waitForSelector(`#escpFinal [data-f="rub:${al(3)}"]`, { timeout: 20000 }); await P.pg.click(`#escpFinal [data-f="rub:${al(3)}"]`); await P.pg.waitForSelector('#finDet:not([hidden]) .fin-rub');
  await P.pg.click('#finDet .fin-avisos summary').catch(() => {}); await P.pg.click(`#finDet [data-f="todas:${al(3)}"]`).catch(() => {}); await P.pg.waitForTimeout(600);
  await limpio(P.pg, 'escape: rúbrica, avisos y todas las evidencias');
  // ---- PIN del alumno: quien YA tiene uno de 4 cifras entra; uno nuevo de 4 cifras no se acepta; de 6, sí
  await poner(`pines/${al(4)}`, { h: hashPinAl(g, 4, '2468'), creado: new Date(T0).toISOString() });
  const A4 = await contexto('alumno4'); await A4.pg.goto(BASE); await loginAlumno(A4.pg, G.codigo, 4, '2468');
  ok('alumno con PIN antiguo de 4 cifras sigue entrando', await A4.pg.waitForSelector('#cover .btn-enter, #subjects', { timeout: 30000 }).then(() => true, () => false));
  await limpio(A4.pg, 'portada del alumno (nombre del grupo)');
  const A5 = await contexto('alumno5'); await A5.pg.goto(BASE); await loginAlumno(A5.pg, G.codigo, 5, '1357');
  const err = await A5.pg.waitForFunction(() => { const e = document.querySelector('#gate-err-a'); return e && !e.hidden && e.textContent; }, null, { timeout: 30000 }).then((h) => h.jsonValue(), () => '');
  ok('nº nuevo con PIN de 4 cifras: pide uno de 6 a 8 y no lo registra', /6 a 8 cifras/.test(err) && !(await leer(`pines/${al(5)}`)), err);
  const ses5 = (await listar('sesiones')).filter((d) => d.fields?.numero?.integerValue === '5'); ok('y no deja sesión abierta', ses5.length === 0, String(ses5.length));
  await loginAlumno(A5.pg, G.codigo, 5, '135790'); ok('con 6 cifras entra y queda registrado', await A5.pg.waitForSelector('#cover .btn-enter, #subjects', { timeout: 30000 }).then(() => true, () => false) && !!(await leer(`pines/${al(5)}`)));
  // ---- alumno 3: ve su escape (solo lectura) con sus textos
  const A3 = await contexto('alumno3'); await A3.pg.goto(BASE + '#asig/proy2/actividades/escape'); await loginAlumno(A3.pg, G.codigo, 3, '333333');
  await A3.pg.waitForTimeout(6000); await limpio(A3.pg, 'escape del alumno (sus textos)');
  await A3.pg.goto(BASE + '#asig/eee/laboratorios/circuitos').catch(() => {}); await A3.pg.waitForTimeout(4000); await limpio(A3.pg, 'laboratorio del alumno (su entrega y comentario)');
} catch (e) { console.log('FAIL excepción: ' + (e?.stack || e)); fallos++; }
await b.close();
if (errores.length) { console.log('Errores de consola:\n' + errores.slice(0, 10).join('\n')); fallos += errores.length; }
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
