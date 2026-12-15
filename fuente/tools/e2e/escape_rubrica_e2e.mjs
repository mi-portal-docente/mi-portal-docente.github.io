// E2E (emuladores Auth + Firestore, reglas reales) de la fase 3 de grok-mejoras-dic en el escape room:
// rúbrica con códigos corregidos (una antigua se convierte al leerla y la nota no cambia; 4.a «revisar»), niveles 0/2,5/5/7,5/10,
// criterios en blanco (media de los puntuados), avisos de texto con escena y campo, «todas las evidencias» con % hecho,
// cola del guardián explicada y «Probar» del profesor que no abre nada al alumnado. Mirar no escribe nada (instantánea).
//   bash e2e/run_escape_rubrica.sh      (ANTES=1: solo capturas con el sitio de main en SITE)
import { chromium } from 'playwright-core';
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
async function contexto(nombre, viewport = MOVIL ? { width: 390, height: 844 } : { width: 1280, height: 900 }) {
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
const MOVIL = !!process.env.MOVIL; // fase 6: 390 px y teclado
const lateral = async (pg, n) => { if (!MOVIL) return; const r = await pg.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(`móvil 390: «${n}» sin desplazamiento lateral`, r[0] <= r[1] + 1, r.join(' / ')); };
const sh = async (pg, n) => { await lateral(pg, n); if (!SHOTS) return; await tachar(pg); await pg.waitForTimeout(1200); await pg.screenshot({ path: `${SHOTS}/${n}.png` }); };
const V = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(V) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
const poner = async (ruta, obj) => { const r = await fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }); if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); };
const listar = async (col) => { const L = []; let tok = ''; do { const j = await (await fetch(`${REST}/${col}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); (j.documents || []).forEach((d) => L.push(d)); tok = j.nextPageToken || ''; } while (tok); return L; };
const COLS = ['escape', 'escapeAbre', 'escapeProf', 'escapeRubrica', 'escapeVoto', 'notas', 'items', 'grupos'];
const foto = async () => { const o = {}; for (const c of COLS) o[c] = Object.fromEntries((await listar(c)).map((d) => [d.name.split('/').pop(), d.updateTime])); return JSON.stringify(o); };
const leer = async (ruta) => { const r = await fetch(`${REST}/${ruta}`, owner); return r.ok ? r.json() : null; };
const num = (f) => f == null ? null : +(f.doubleValue ?? f.integerValue);
try {
  const P = await contexto('profesor');
  await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
  await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=proy2]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', 'Grupo de prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '8');
  for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'proy2') !== (await cb.isChecked())) await cb.click(); }
  await P.pg.click('#pnGrupoForm button[type=submit]'); await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find((x) => x.querySelector('h3').textContent === 'Grupo de prueba'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
  await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 30000 });
  await P.pg.fill('#escpP1', '482193'); await P.pg.fill('#escpP2', '482193'); await P.pg.locator('[data-p="fijarPin"]').click();
  await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });
  // ---- semilla: nº 3 llama al guardián desde E2 y tiene textos con aviso; su rúbrica se guardó con los códigos antiguos
  const g = G.id; const al = (k) => `${g}_${k}`; const T0 = Date.now() - 2 * 3600e3;
  const reg = (x) => ({ teclas: 5, pegar: 1, saltos: 1, rapido: 0, pestanas: 0, ms: 9000, ...x });
  await poner(`escape/${al(3)}`, { v: 1, al: al(3), grupo: g, numero: 3, escena: 'E2', pos: {}, inv: [], mini: {}, energia: 90, sencillo: false, llamada: { esc: 'E2', ms: Date.now() - 4 * 60000 },
    evid: { E1: { correo: { t: 'Texto pegado de otro sitio con mucho contenido para que salte el aviso aqui.', r: reg() } }, E5: { emp_nombre: { t: 'EcoPad', r: reg({ teclas: 6, pegar: 0, saltos: 0 }) }, prod_nombre: { t: 'EcoPad Air 14 con mucho texto pegado de golpe para el aviso del profesor', r: reg() } } },
    log: { tabs: 0, seg: 0, inicio: T0, llamN: { E1: 1, E2: 1 } } });
  await poner(`escapeAbre/${al(3)}_E1`, { al: al(3), esc: 'E1', por: 'profesor', fecha: new Date(T0 + 600000).toISOString() });
  await poner(`escape/${al(5)}`, { v: 1, al: al(5), grupo: g, numero: 5, escena: 'E1', pos: {}, inv: [], mini: {}, evid: {}, energia: 100, sencillo: false, llamada: null, log: { tabs: 0, seg: 0, inicio: T0 } });
  const vieja = { '1.d': 10, '1.g': 7.5, '3.a': 5, '3.b': 5, '3.c': 2.5, '3.d': 7.5, '3.e': 3, '4.a': 5, '4.b': 7.5, '4.c': 10, '4.d': 5, '5.c': 7.5 };
  const notaVieja = Math.round((Object.values(vieja).reduce((a, x) => a + x, 0) / 12) * 100) / 100;
  await poner(`escapeRubrica/${al(3)}`, { al: al(3), grupo: g, crit: vieja, autoria: 'ok', com: '', nota: notaVieja, hist: [{ ms: T0, nota: notaVieja, crit: vieja, autoria: 'ok' }] });
  const F0 = await foto();
  // ---- cola del guardián
  await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpTabla table', { timeout: 30000 }); await P.pg.waitForTimeout(800);
  ok('cola: explica qué es «Llama» y qué hacer', /esperando a que le abras la puerta/.test(await P.pg.locator('.escp-ayuda').innerText().catch(() => '')));
  await P.pg.click(`[data-p="ver:${al(3)}"]`); await P.pg.waitForSelector('#escpDet:not([hidden])');
  const det = await P.pg.locator('#escpDet').innerText();
  ok('detalle de quien llama: «Qué espera» y «Qué tienes que hacer»', /Qué espera:[\s\S]*escena E2[\s\S]*Qué tienes que hacer:/.test(det), det.slice(0, 120).replace(/\n/g, ' '));
  await sh(P.pg, 'cola_guardian');
  // ---- rúbrica antigua convertida al verla
  await P.pg.waitForSelector(`#escpFinal [data-f="rub:${al(3)}"]`, { timeout: 20000 }); await P.pg.click(`#escpFinal [data-f="rub:${al(3)}"]`); await P.pg.waitForSelector('#finDet:not([hidden]) .fin-rub');
  const rt = await P.pg.locator('#finDet').innerText();
  ok('rúbrica antigua: aviso de conversión y «Revisa el 4.a»', /códigos antiguos/.test(rt) && /Revisa el 4\.a/.test(rt));
  const fila = async (id) => P.pg.locator('#finDet .fin-rub tr', { has: P.pg.locator('td.crit', { hasText: id }) }).first().locator('input[data-crit]').inputValue();
  ok('1.d (ODS) muestra el valor del 5.c antiguo y 5.c el del 1.d antiguo', (await fila('1.d')) === '7.5' && (await fila('5.c')) === '10', `${await fila('1.d')} / ${await fila('5.c')}`);
  ok('3.a (spin-off) = 3.c antiguo; 3.e (producto) = 3.a antiguo', (await fila('3.a')) === '2.5' && (await fila('3.e')) === '5');
  ok('la nota no cambia', new RegExp(String(notaVieja).replace('.', ',')).test(await P.pg.locator('#finDet .fin-nota').innerText()), await P.pg.locator('#finDet .fin-nota').innerText());
  ok('niveles 0 · 2,5 · 5 · 7,5 · 10', (await P.pg.locator('#finDet .fin-rub tr').first().locator('.fin-niv button').allInnerTexts()).join('|') === '0|2,5|5|7,5|10');
  await P.pg.click('#finDet .fin-avisos summary').catch(() => {});
  const av = await P.pg.locator('#finDet .fin-avisos').innerText().catch(() => '');
  ok('avisos: escena y campo, y si puntúa', /E5 · F2 · Nombre de tu producto[\s\S]*puntúa \(3\.e\)/.test(av) && /E1 · Correo[\s\S]*no puntúa/.test(av) && /indicios/.test(av), av.slice(0, 160).replace(/\n/g, ' '));
  await P.pg.evaluate(() => document.querySelector('#finDet')?.scrollIntoView({ block: 'start' })); await sh(P.pg, 'rubrica_convertida');
  if (MOVIL) { await P.pg.focus(`#finDet [data-f="todas:${al(3)}"]`); await P.pg.keyboard.press('Enter'); ok('teclado: «Ver todas sus evidencias» con Intro', true); } else await P.pg.click(`#finDet [data-f="todas:${al(3)}"]`).catch(() => {}); await P.pg.waitForTimeout(500);
  const ev = await P.pg.locator('#finEv').innerText().catch(() => '');
  ok('todas las evidencias: % hecho y «Sin hacer»', /% hecho/.test(ev) && /Sin hacer/.test(ev) && /EcoPad Air 14/.test(ev), ev.slice(0, 90).replace(/\n/g, ' '));
  await P.pg.evaluate(() => document.querySelector('#finEv')?.scrollIntoView({ block: 'start' })); await sh(P.pg, 'evidencias');
  ok('mirar no escribe nada (instantánea igual)', (await foto()) === F0);
  // ---- guardar la convertida: códigos nuevos con marca y misma nota
  if (!ANTES) {
    await P.pg.click('#finDet [data-f="guardarR"]'); await P.pg.waitForFunction(() => /Guardada/.test(document.querySelector('#finRMsg')?.textContent || ''), null, { timeout: 15000 }); await P.pg.waitForTimeout(800);
    const d = (await leer(`escapeRubrica/${al(3)}`)).fields; const c = d.crit.mapValue.fields;
    ok('guardada con códigos nuevos y _v = 2, misma nota', num(c._v) === 2 && num(c['1.d']) === 7.5 && num(c['5.c']) === 10 && num(c['3.e']) === 5 && num(d.nota) === notaVieja, JSON.stringify(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, num(v)]))));
    ok('el historial conserva la versión antigua', (d.hist.arrayValue.values || []).length === 2 && num(d.hist.arrayValue.values[0].mapValue.fields.crit.mapValue.fields['1.d']) === 10);
    // nº 5: criterios en blanco
    await P.pg.click(`#escpFinal [data-f="rub:${al(5)}"]`); await P.pg.waitForSelector('#finDet:not([hidden]) .fin-rub');
    if (MOVIL) { for (const s of ['niv:3.a:2.5', 'niv:4.b:10']) { await P.pg.focus(`#finDet [data-f="${s}"]`); await P.pg.keyboard.press('Enter'); await P.pg.waitForTimeout(200); } ok('teclado: niveles con Intro', true); }
    else { await P.pg.click('#finDet [data-f="niv:3.a:2.5"]'); await P.pg.click('#finDet [data-f="niv:4.b:10"]'); } await P.pg.waitForTimeout(300);
    const nt = await P.pg.locator('#finDet .esc-acts').last().innerText();
    ok('en blanco: nota = media de los puntuados y dice cuáles faltan', /6,25/.test(await P.pg.locator('#finDet .fin-nota').innerText()) && /en blanco: 1\.d, 1\.g/.test(await P.pg.locator('#finDet').innerText()), nt.slice(0, 120).replace(/\n/g, ' '));
    await P.pg.click('#finDet [data-f="guardarR"]'); await P.pg.waitForFunction(() => /Guardada/.test(document.querySelector('#finRMsg')?.textContent || ''), null, { timeout: 15000 }); await P.pg.waitForTimeout(800);
    const d5 = (await leer(`escapeRubrica/${al(5)}`)).fields; ok('nº 5 guardada: nota 6,25 con 2 criterios, _v = 2', num(d5.nota) === 6.25 && num(d5.crit.mapValue.fields._v) === 2);
  }
  // ---- «Probar» del profesor: juega sin abrir nada a los alumnos
  const items0 = (await listar('items')).length; const grupo0 = JSON.stringify((await leer(`grupos/${g}`)).fields.apartados || null);
  await P.pg.click('[data-e="vista:juego"]').catch(() => {}); await P.pg.waitForTimeout(3000);
  await sh(P.pg, 'probar_profesor');
  ok('Probar: no crea tareas ni cambia los apartados del grupo', (await listar('items')).length === items0 && JSON.stringify((await leer(`grupos/${g}`)).fields.apartados || null) === grupo0);
  const A = await contexto('alumno7'); await A.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A.pg, G.codigo, 7, '135790'); await A.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
  await A.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A.pg.waitForTimeout(3000);
  const acc = await A.pg.locator('#escRoot [data-acceso]').first().getAttribute('data-acceso').catch(() => null);
  ok('tras «Probar», el alumno sigue sin poder empezar (no asignada)', acc === 'cerrado', String(acc));
  ok('el alumno no ha escrito progreso', !(await leer(`escape/${al(7)}`)));
} catch (e) { console.log('FAIL excepción: ' + (e?.stack || e)); fallos++; }
await b.close();
if (errores.length) { console.log('Errores de consola:\n' + errores.slice(0, 10).join('\n')); if (!ANTES) fallos += errores.length; }
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
