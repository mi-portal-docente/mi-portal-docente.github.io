// E2E de «Práctica de examen» de vivienda (emuladores Auth + Firestore): la pestaña, la práctica con ayuda y sin ayuda,
// y la PRUEBA de que no toca nada de la Evaluación real: ni un documento de Firestore (foto completa antes y después),
// ni una sola llamada a PORTAL.entregar, ni una clave local del examen (evres:, pr:ok:, pr:done:, pr:m:ve1-0…).
// Lanzar con e2e/run_practica.sh. Capturas opcionales en CAP_OUT (códigos de clase tachados).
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

  // --- alumno
  const A = await contexto('alumno', { width: 1440, height: 900 }); const pg = A.pg;
  await pg.goto(BASE); await loginAlumno(pg, G.codigo, 3, '432100'); await pg.waitForSelector('.pchip-who', { timeout: 30000 });
  // espía: ninguna llamada a PORTAL.entregar durante la práctica
  const espia = () => pg.evaluate(() => { if (window.__espia) return; window.__espia = true; const o = window.PORTAL.entregar; window.PORTAL.entregar = function () { sessionStorage.setItem('__entregas', String(+(sessionStorage.getItem('__entregas') || 0) + 1)); sessionStorage.setItem('__pila', (sessionStorage.getItem('__pila') || '') + JSON.stringify([arguments[0]?.practica, arguments[0]?.titulo]) + new Error().stack + ' || '); return o.apply(this, arguments); }; });
  await espia();
  const amb = await pg.evaluate(() => window.PORTAL.ambito());
  const K = (k) => `viv:v1:u:${amb}:${k}`;
  const ir = async (h, ms = 2500) => { await pg.evaluate((h) => { location.hash = h; }, h); await pg.waitForTimeout(ms); };
  // estado «de examen» ya existente en este navegador: se tiene que quedar EXACTAMENTE igual
  await pg.evaluate(([a, b, c, d]) => { localStorage.setItem(a, JSON.stringify({ nota: 7.5, ok: false, montajes: [] })); localStorage.setItem(b, JSON.stringify(true)); localStorage.setItem(c, JSON.stringify(true)); localStorage.setItem(d, JSON.stringify({ parts: [], cables: [{ id: 'borrador-examen' }] })); },
    [K('evres:ve1'), K('pr:done:vp2'), K('pr:ok:vp2'), K('pr:m:ve1-0')]);

  // 1 · la pestaña existe junto a las otras dos
  await ir('#eee/vivienda', 3000);
  const tabs = await pg.$$eval('.cx-htabs [role=tab]', (l) => l.map((x) => x.textContent.trim()));
  ok('Portada de vivienda: 3 pestañas (guiadas, práctica de examen, evaluación)', tabs.length === 3 && /Práctica de examen/.test(tabs[1]) && /Evaluación/.test(tabs[2]), tabs.join(' | '));
  await foto(pg, 'alumno_portada_d');
  const antes = await fotoLocal(pg); const dbAntes = await fotoDB();

  // 2 · la portada de la práctica
  await pg.click('.cx-htabs [href="#eee/vivienda/practica-examen"]'); await pg.waitForSelector('#vvPracticaExamen');
  ok('Portada de la práctica: 3 niveles y 6 montajes', await pg.locator('.vv-pec').count() === 3 && await pg.locator('.vv-pelist a').count() === 6);
  ok('Dice que no cuenta para la nota', /No cuenta para la nota/.test(await pg.textContent('#vvPracticaExamen')));
  await foto(pg, 'alumno_practica_portada_d');

  // 3 · CON ayuda (por defecto): pasos, «Hazlo por mí», sin autónoma ni registro
  await ir('#eee/vivienda/pe-ve1-0', 3500);
  ok('Con ayuda activado por defecto', await pg.getAttribute('[data-pr=peayuda]', 'aria-pressed') === 'true');
  const pasos = await pg.locator('.vv-pasos > li').count();
  ok('Con ayuda: hay pasos guiados', pasos > 0, 'pasos ' + pasos);
  ok('Con ayuda: se ve el enunciado del examen', /interruptor simple/.test(await pg.textContent('.vv-pe-enun')));
  ok('Con ayuda: NO hay parte autónoma, registro ni preguntas', await pg.locator('.cx-auto, [href$="-auto"], .cx-qs, [data-pr=entregar]').count() === 0);
  await foto(pg, 'alumno_practica_conayuda_d');
  for (let i = 0; i < pasos; i++) { const bt = pg.locator('.vv-pasos > li.cur [data-pr="hazlo"]'); if (!await bt.isVisible().catch(() => false)) break; await bt.click(); await pg.waitForTimeout(800); }
  ok('Con ayuda: todos los pasos en verde con «Hazlo por mí»', await pg.locator('.vv-pasos > li.ok').count() === pasos);
  await pg.click('[data-pr="comprobar"]'); await pg.waitForTimeout(1200);
  ok('Con ayuda: «Comprobar» da el montaje por bueno', await pg.locator('.vv-check.ok').count() === 1);
  ok('Con ayuda: se marca como bien SOLO en la clave de la práctica', await pg.evaluate((k) => JSON.parse(localStorage.getItem(k)), K('pe:ok:pe-ve1-0')) === true);

  // 4 · SIN ayuda: solo enunciado y plano; el montaje hecho se conserva
  await pg.click('[data-pr="pesin"]'); await pg.waitForTimeout(800);
  ok('Sin ayuda: sin pasos, sin «Hazlo por mí» y sin guía', await pg.locator('.vv-pasos, [data-pr=hazlo], .vv-gd-teo').count() === 0);
  ok('Sin ayuda: enunciado y plano a la vista', /interruptor simple/.test(await pg.textContent('.vv-pesin')) && await pg.locator('.vv-pesin .vv-plano svg').count() >= 1);
  ok('Sin ayuda: la preferencia se guarda con su clave', await pg.evaluate((k) => JSON.parse(localStorage.getItem(k)), K('pe:ayuda')) === false);
  await foto(pg, 'alumno_practica_sinayuda_d');
  await pg.click('[data-pr="comprobar"]'); await pg.waitForTimeout(1200);
  ok('Sin ayuda: «Comprobar» sobre el montaje de antes también sale bien', await pg.locator('.vv-check.ok').count() === 1);
  ok('Sin ayuda: nota orientativa visible', /Nota orientativa/.test(await pg.textContent('.vv-check')));
  await pg.click('[data-pr="reiniciar"]'); await pg.waitForTimeout(900);
  await pg.click('[data-pr="comprobar"]'); await pg.waitForTimeout(1200);
  ok('Sin ayuda: montaje vacío → «cosas por corregir», sin pistas', await pg.locator('.vv-check.ko').count() === 1 && await pg.locator('.vv-pistas').count() === 0);
  ok('Sin ayuda: lo que falla solo sale si lo pides', await pg.locator('.vv-pe-ver[open]').count() === 0 && await pg.locator('.vv-pe-ver').count() === 1);
  await foto(pg, 'alumno_practica_sinayuda_ko_d');

  // 5 · el resto de montajes se abren (incluida la avería) y la preferencia persiste al recargar
  for (const r of ['pe-ve1-1', 'pe-ve2-0', 'pe-ve2-1', 'pe-ve3-0', 'pe-ve3-1']) { await ir('#eee/vivienda/' + r, 2500); ok(`Se abre ${r}`, await pg.locator('.vv-pesin, .vv-pe-enun').count() >= 1 && !/^#eee\/vivienda\/(evaluacion|$)/.test(await hash(pg))); }
  await pg.reload(); await pg.waitForTimeout(3500); await espia(); await ir('#eee/vivienda/pe-ve3-1', 3000);
  ok('Tras recargar sigue «Sin ayuda»', await pg.getAttribute('[data-pr=pesin]', 'aria-pressed') === 'true');
  ok('Avería: el enunciado habla de los dos fallos', /dos fallos/.test(await pg.textContent('.vv-pesin')));
  await pg.click('[data-pr="peayuda"]'); await pg.waitForTimeout(800);
  ok('Avería con ayuda: hay pasos y se puede comprobar', await pg.locator('.vv-pasos > li').count() > 0);
  await foto(pg, 'alumno_practica_averia_d');
  for (let i = 0; i < 14; i++) { const bt = pg.locator('.vv-pasos > li.cur [data-pr="hazlo"]'); if (!await bt.isVisible().catch(() => false)) break; await bt.click(); await pg.waitForTimeout(800); }
  await pg.click('[data-pr="comprobar"]'); await pg.waitForTimeout(1500);
  ok('Avería con ayuda: siguiendo la guía y «Hazlo por mí» queda reparada y «Comprobar» sale bien', await pg.locator('.vv-check.ok').count() === 1, (await pg.textContent('.vv-check').catch(() => '')).slice(0, 300));

  // 6 · la práctica no ha tocado NADA del examen
  await ir('#eee/vivienda/practica-examen', 1500);
  const despues = await fotoLocal(pg); const dbDespues = await fotoDB();
  const cambiadas = Object.keys({ ...antes, ...despues }).filter((k) => !esPE(k) && antes[k] !== despues[k]);
  ok('Local: ninguna clave del examen o de las prácticas cambia (evres:, pr:ok:, pr:done:, pr:m:ve1-0…)', cambiadas.length === 0, cambiadas.join(', '));
  ok('Local: lo nuevo va solo con claves «pe:» o modo «pe-…»', Object.keys(despues).filter((k) => !(k in antes)).every(esPE), Object.keys(despues).filter((k) => !(k in antes) && !esPE(k)).join(', '));
  ok('Local: el borrador del examen sigue igual', despues[K('pr:m:ve1-0')] === antes[K('pr:m:ve1-0')] && despues[K('evres:ve1')] === antes[K('evres:ve1')]);
  const dif = difDB(dbAntes, dbDespues).filter((x) => !/^sesiones\//.test(x)); // «sesiones» es solo el latido de la conexión
  ok('Firestore: ningún documento creado, cambiado ni borrado (entregas, notas, progreso, trabajos)', dif.length === 0, dif.join(', '));
  ok('Ninguna llamada a PORTAL.entregar', +(await pg.evaluate(() => sessionStorage.getItem('__entregas') || 0)) === 0, (await pg.evaluate(() => sessionStorage.getItem('__pila') || '')).slice(0, 600));
  ok('La Evaluación real sigue cerrada para el alumno (la práctica no la abre)', await (async () => { await ir('#eee/vivienda/ve1', 2500); return /evaluacion/.test(await hash(pg)); })());

  // 7 · el profesor la ve y la abre
  await P.pg.goto(BASE + '#eee/vivienda/practica-examen'); await P.pg.waitForSelector('#vvPracticaExamen', { timeout: 20000 });
  ok('Profesor: ve la pestaña y puede abrir un montaje', await P.pg.locator('.vv-pelist a').count() === 6);
  await P.pg.goto(BASE + '#eee/vivienda/pe-ve2-0'); await P.pg.waitForTimeout(3500);
  ok('Profesor: abre el montaje de la práctica', await P.pg.locator('.vv-pebar').count() === 1);

  const mal = errores.filter((e) => !/Failed to load resource|net::ERR/.test(e)); ok('Sin errores de página', mal.length === 0, mal.slice(0, 3).join(' | '));
  await P.ctx.close(); await A.ctx.close();
} finally { await b.close(); }
const fallos = results.filter((r) => !r.ok).length; console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
