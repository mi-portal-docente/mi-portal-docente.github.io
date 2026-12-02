// QA completo del escape room como ALUMNO con los emuladores (Auth + Firestore, reglas reales):
// el profesor crea un grupo de Proyecto 2º CFGB y pone el PIN; el alumno entra con código + nº + PIN y juega
// E1→E5 (fallos y aciertos, pistas, pegar bloqueado, recargar a mitad, volver a escenas superadas, final);
// el profesor ve el progreso y los avisos y abre puertas. Móvil 390×844 táctil: dianas ≥44 px, sin solapes ni desbordes.
// Datos de prueba solamente (PIN 4821 de prueba). Lanzar con e2e/run_escape_qa.sh. Capturas en OUT (qa/).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
const FSP = process.env.E2E_FS_PORT || '8080', AUP = process.env.E2E_AUTH_PORT || '9099';
const BASE = process.env.PORTAL_BASE || `http://127.0.0.1:${process.env.E2E_HTTP_PORT || '8779'}/index.html`;
const OUT = (process.env.OUT || '/tmp/escape-qa/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let n = 0, fallos = 0; const ok = (t, c, i = '') => { n++; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|net::ERR/i.test(t);
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre, viewport = { width: 1280, height: 800 }) {
  const movil = viewport.width < 600;
  const ctx = await b.newContext({ viewport, hasTouch: movil, isMobile: movil });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage(); if (nombre !== 'profesor') globalThis.__pg = pg; await pg.addInitScript(() => { window.__dialogosNativos = true; });
  pg.on('console', (m) => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', (e) => { errores.push(`[${nombre}] pageerror: ${e.message}`); console.log('STACK', (e.stack || '').split('\n').slice(0, 4).join(' / ')); });
  pg.on('dialog', (d) => d.accept());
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
const M = (pg) => pg.locator('#escModal');
const mtxt = async (pg) => (await M(pg).isVisible()) ? M(pg).innerText() : '';
const cerrar = async (pg) => { const c = pg.locator('#escModal .esc-mcaja button[data-e="cerrar"]'); if (await c.count()) await c.first().click(); else await pg.keyboard.press('Escape'); await pg.waitForTimeout(250); };
const pulsa = async (W, sel) => { const l = W.pg.locator(sel).first(); if (W.movil) await l.tap(); else await l.click(); };
const usar = async (W, id) => { await pulsa(W, `[data-e="ir:obj:${id}"],[data-e="usar:${id}"]`); await W.pg.waitForFunction(() => !document.querySelector('#escModal').hidden, null, { timeout: 8000 }).catch(() => {}); await W.pg.waitForTimeout(200); };
const m = (W, d) => pulsa(W, `#escModal [data-e="${d}"]`).then(() => W.pg.waitForTimeout(150));
const escribe = async (pg, sel, t) => { await pg.locator(sel).click(); await pg.locator(sel).pressSequentially(t, { delay: 115 }); await pg.waitForTimeout(300); };
const objetivo = (pg) => pg.locator('#escObjetivo').innerText();
const foto = (pg, f, el) => (el ? pg.locator(el).screenshot({ path: OUT + f }) : pg.screenshot({ path: OUT + f }));
const estado = async (al) => { const d = await (await fetch(`${REST}/escape/${al}`, owner)).json(); return d; };
// dianas táctiles: el centro ±22 px tiene que seguir siendo el mismo botón (área de toque de 44 px)
const dianas = (pg) => pg.evaluate(() => {
  const malos = []; const vis = (r) => r.width > 0 && r.height > 0;
  const modal = !document.querySelector('#escModal').hidden;
  for (const el of document.querySelectorAll(modal ? '#escModal button:not([disabled]), #escModal [role=button]' : '#escRoot button:not([disabled]), #escRoot [role=button]')) {
    const r = el.getBoundingClientRect(); if (!vis(r) || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') continue;
    const c = el.querySelector('.esc-hs-c'); const rr = c ? c.getBoundingClientRect() : r; const cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2;
    if (cy < 0 || cy > innerHeight) continue;
    const pts = r.width >= 44 && r.height >= 44 && !c ? [] : [[cx - 21, cy], [cx + 21, cy], [cx, cy - 21], [cx, cy + 21]];
    const fuera = pts.filter(([x, y]) => { const h = document.elementFromPoint(x, y); return !h || (h !== el && !el.contains(h)); });
    if (fuera.length) { const h = document.elementFromPoint(...fuera[0]); malos.push((el.dataset.e || el.textContent.trim().slice(0, 20)) + ` ${Math.round(r.width)}×${Math.round(r.height)} tapa:${h ? (h.closest('[data-e]')?.dataset.e || h.className || h.tagName) : 'fuera'}`); }
  }
  return malos;
});
const solapes = (pg) => pg.evaluate(() => {
  const L = [...document.querySelectorAll('#escSala .esc-obj')].map((el) => ({ id: el.dataset.e, r: (el.querySelector('.esc-hs-c') || el).getBoundingClientRect() }));
  const out = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].r, c = L[j].r; const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 2 && oy > 2) out.push(L[i].id + ' ↔ ' + L[j].id); }
  const S = document.querySelector('#escSala .esc-sala')?.getBoundingClientRect();
  if (S) for (const x of L) if (x.r.left < S.left - 1 || x.r.right > S.right + 1 || x.r.top < S.top - 1 || x.r.bottom > S.bottom + 1) out.push(x.id + ' sale de la sala');
  if (document.documentElement.scrollWidth > screen.width + 1) out.push('desborde horizontal ' + document.documentElement.scrollWidth + ' ' + [...document.querySelectorAll('body *')].filter((e) => { if (e.getBoundingClientRect().right <= screen.width + 1) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|hidden|scroll|clip/.test(getComputedStyle(p).overflowX)) return false; return true; }).slice(0, 3).map((e) => e.tagName + '.' + e.className).join(' '));
  return out;
});
const T = {
  correoCorto: 'Hola, soy Alex y busco trabajo. Un saludo.',
  correoResto: '\nHe terminado el Grado Basico de informatica.\nQuiero el puesto de ayudante de redes porque me gusta montar equipos.\nAdjunto mi CV. Gracias.',
  empresas: 'Uno: Redes del Sur, instala redes en Algeciras, web redesdelsur.es. Dos: Tecno Linea repara ordenadores en La Linea, web tecnolinea.es. Tres: Fibra Bahia vende fibra en Los Barrios, web fibrabahia.es.',
  eleccion: 'Elijo Redes del Sur, el departamento tecnico, porque me gusta mucho instalar redes.',
  mejora: 'Pondria canaletas para los cables y una regleta nueva. Costaria unos 60 euros en total.',
  producto: 'Reparamos moviles a domicilio. La empresa nace de PC Estrecho, donde yo trabajaba.',
  ventajas: 'Ventaja: ya tengo clientes. Ventaja: me ayudan. Inconveniente: poco dinero. Inconveniente: mucho riesgo.',
  organizacion: 'Departamentos: tecnico, ventas y administracion. Yo estoy arriba en la direccion.',
  tecno: 'Usamos una app para citas y piezas recicladas. Ayudamos con el ODS 12 consumo responsable.',
};
try {
// ============================================================ PROFESOR: curso, grupo de Proyecto 2º CFGB y PIN
const P = await contexto('profesor');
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
ok('Profesor: grupo de prueba con Proyecto 2º CFGB', !!G.codigo);
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 20000 });
await P.pg.fill('#escpP1', '4821'); await P.pg.fill('#escpP2', '4821'); await P.pg.locator('[data-p="fijarPin"]').click();
await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });
ok('Profesor: PIN del guardián puesto', true);
const abrirProf = async (al, e) => {
  await P.pg.waitForSelector(`#escpTabla [data-p="abrir:${al}:${e}"]`, { timeout: 20000 });
  await P.pg.locator(`#escpTabla [data-p="abrir:${al}:${e}"]`).click(); };

if (!process.env.SOLO_MOVIL) {
// ============================================================ ALUMNO (ordenador 1280×800)
const A = await contexto('alumno7'); const pg = A.pg;
await pg.goto(BASE + '#asig/proy2'); await loginAlumno(pg, G.codigo, 7, '2580');
await pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
// como un alumno: pestaña Actividades → tarjeta del escape → «Hacer la actividad»
await pg.locator('#asig .as-tabs [role=tab]', { hasText: 'Laboratorio' }).click(); await pg.waitForTimeout(1200);
await foto(pg, 'escritorio_00_laboratorio.png');
const card = pg.locator('.ac-card, article', { hasText: 'Sobrevive' }).first(); ok('Alumno: la tarjeta del escape está en Laboratorio', (await card.count()) === 1);
await card.locator('a').filter({ hasText: /Hacer|Jugar|Abrir|Entrar/ }).first().click();
await pg.waitForSelector('#escModal .esc-tuto', { timeout: 20000 });
ok('Alumno: entra con código + nº + PIN y abre el escape desde Laboratorio', /\/escape/.test(await pg.evaluate(() => location.hash)));
const AL = await pg.evaluate(() => window.PORTAL.escape.yo());
await foto(pg, 'escritorio_00_tutorial.png');
const t1 = await mtxt(pg); await m(A, 'tutosig'); const t2 = await mtxt(pg); await m(A, 'tutosig'); const t3 = await mtxt(pg);
ok('Tutorial: 3 pasos claros (moverse, tocar lo que brilla, guardián)', /Muévete/.test(t1) && /brilla/.test(t2) && /guardián/i.test(t3), [t1, t2, t3].map((x) => x.split('\n')[1]).join(' | '));
await m(A, 'tutofin'); await pg.waitForTimeout(600);
ok('No sale ningún aviso raro al empezar', !(await pg.locator('.esc-toast:visible').count()) || !/cerrada/i.test(await pg.locator('.esc-toast').innerText()));
ok('Sin aviso de «reglas no desplegadas» ni «sin sesión»', !(await pg.locator('.esc-banda').count()), await pg.locator('.esc-banda').allInnerTexts().then((x) => x.join(' | ')));
await foto(pg, 'escritorio_E1_inicio.png');
await foto(pg, 'escritorio_titulo.png');
ok('Título visible: Sobrevive al sistema', /Sobrevive al sistema/.test(await pg.locator('.esc-tit h1').innerText()) && !/vida real/.test(await pg.locator('#escRoot').innerText()));
ok('E1: banda «Paso 1 de 3» y el ordenador brilla', /Paso\s*1\s*de\s*3/i.test(await objetivo(pg)) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:ordenador"]').count()) === 1);
// puerta antes de tiempo
await usar(A, 'puerta'); ok('E1: la puerta cerrada dice qué falta', /te falta/i.test(await mtxt(pg))); await cerrar(pg);
// pistas
for (const id of ['corcho', 'movil']) { await usar(A, id); ok(`E1: pista «${id}» con el texto del JSON`, (await mtxt(pg)).includes('Pista ·')); await cerrar(pg); }
ok('E1: las pistas vistas van a «Pistas»', /2\/4/.test(await pg.locator('#escLado').innerText()), (await pg.locator('#escLado').innerText()).match(/Pistas\s*\S+/)?.[0]);
// CV con trampa (dirección completa)
await usar(A, 'ordenador'); ok('E1: el ordenador abre el CV paso a paso', /Datos de contacto/.test(await mtxt(pg)));
for (const op of ['datos:direccion', 'correo_dir:seria', 'foto:carnet', 'estudios:cfgb', 'habilidades:redes', 'habilidades:montaje']) await m(A, 'cvop:' + op);
await pg.locator('#escModal [data-e="cvir:5"]').last().click(); await pg.waitForTimeout(150); await m(A, 'cvop:experiencia:practicas');
ok('E1: resumen del CV', /CV listo/.test(await mtxt(pg))); await foto(pg, 'escritorio_E1_cv.png', '#escModal .esc-mcaja');
await m(A, 'cvfin'); await pg.waitForTimeout(400);
ok('E1: tras el CV, el objetivo pasa al buzón', /Paso\s*2/i.test(await objetivo(pg)) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:buzon"]').count()) === 1);
// recargar a mitad de escena
await pg.waitForTimeout(2500); await pg.reload(); await pg.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 30000 }); await pg.waitForTimeout(800);
ok('Recargar a mitad de E1: sigue en el paso 2 (CV guardado) y sin tutorial', /Paso\s*2/i.test(await objetivo(pg)) && !(await pg.locator('#escModal .esc-tuto').count()));
// buzón: pegar bloqueado, correo corto, correo bueno
await usar(A, 'buzon');
await pg.evaluate(() => { const t = document.querySelector('#escC_correo'); t.focus(); const dt = new DataTransfer(); dt.setData('text/plain', 'Texto copiado de internet. '.repeat(8)); t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
await pg.waitForTimeout(200);
ok('E1: pegar está bloqueado y avisa', (await pg.inputValue('#escC_correo')) === '' && /no se puede pegar/i.test(await pg.locator('[data-aviso="correo"]').innerText()));
await escribe(pg, '#escC_correo', T.correoCorto); await m(A, 'entregar');
ok('E1: un correo demasiado corto no se envía y dice cuánto falta', /150|faltan|corto|mínimo/i.test(await pg.locator('#escMsg').innerText()), await pg.locator('#escMsg').innerText());
await pg.locator('#escC_correo').press('End'); await pg.locator('#escC_correo').pressSequentially(T.correoResto, { delay: 115 });
await foto(pg, 'escritorio_E1_buzon.png', '#escModal .esc-mcaja');
await m(A, 'entregar'); await pg.waitForTimeout(400);
ok('E1: correo enviado (se cierra y avisa)', !(await M(pg).isVisible()) && /Enviado/.test(await pg.locator('body').innerText()));
ok('E1: paso 3, llamar al guardián', /Paso\s*3/i.test(await objetivo(pg)) && /guardián/i.test(await objetivo(pg)));
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(800);
ok('E1: llamar deja al alumno esperando con la casilla del PIN', (await pg.locator('#escPin').count()) === 1 && /Espera/i.test(await objetivo(pg)));
// profesor: ve la llamada, el aviso de pegar y abre la puerta
await P.pg.waitForSelector(`#escpTabla [data-p="abrir:${AL}:E1"]`, { timeout: 20000 });
const tab = await P.pg.locator('#escpTabla').innerText();
ok('Profesor: la cola muestra al nº 07 llamando en E1', /07/.test(tab) && /Llama \(E1\)/.test(tab), tab.replace(/\s+/g, ' ').slice(0, 160));
await P.pg.locator(`tr[data-p="ver:${AL}"]`).click(); await P.pg.waitForTimeout(400);
const det = await P.pg.locator('#escpDet').innerText();
ok('Profesor: el detalle muestra el correo, la pregunta del guardián y el aviso de pegar', det.includes('Hola, soy Alex') && /Pregunta del guardián/.test(det) && /pegar/i.test(det), det.replace(/\s+/g, ' ').slice(0, 300));
await foto(P.pg, 'profesor_panel_E1.png');
await abrirProf(AL, 'E1');
await pg.waitForFunction(() => /Puerta abierta/i.test(document.querySelector('#escModal')?.innerText || ''), null, { timeout: 15000 }).catch(() => {});
ok('E1: «Abrir puerta» del profesor llega al alumno solo (sin recargar)', /Puerta abierta/i.test(await mtxt(pg)));
await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
ok('E1 → E2', /\/E2$/.test(await pg.evaluate(() => location.hash)) && /La ciudad/.test(await pg.locator('.esc-mapa li.act').innerText()));
// ============================================================ E2
await foto(pg, 'escritorio_E2_inicio.png');
await usar(A, 'emp:tarifa'); await m(A, 'enviar'); await pg.waitForTimeout(300);
ok('E2: una empresa rechaza el CV con la dirección completa y explica por qué', /No te cogen/.test(await mtxt(pg)), (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 200));
await foto(pg, 'escritorio_E2_rechazo.png', '#escModal .esc-mcaja');
await m(A, 'cv'); await pg.locator('#escModal [data-e="cvir:0"]').first().click(); await m(A, 'cvop:datos:ciudad'); await m(A, 'cvfin'); await pg.waitForTimeout(300);
await m(A, 'enviar'); await pg.waitForTimeout(300);
const tar = await mtxt(pg); await cerrar(pg);
await usar(A, 'emp:redsur'); await m(A, 'enviar'); await pg.waitForTimeout(300);
ok('E2: con el CV arreglado, entrevista', /Te llaman/i.test(await mtxt(pg)), tar.replace(/\s+/g, ' ').slice(0, 120)); await cerrar(pg);
ok('E2: paso 2, la libreta brilla', /Paso\s*2/i.test(await objetivo(pg)) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:mesa"]').count()) === 1);
for (const id of ['oficina_empleo', 'tablon', 'kiosco', 'farola']) { await usar(A, id); await cerrar(pg); }
await usar(A, 'mesa'); await escribe(pg, '#escC_empresas', T.empresas); await escribe(pg, '#escC_eleccion', T.eleccion);
await m(A, 'entregar'); await pg.waitForTimeout(400); ok('E2: libreta entregada', !(await M(pg).isVisible()) && /Paso\s*3/i.test(await objetivo(pg)));
// guardián con el PIN (en el móvil/ordenador del alumno): uno malo y el bueno
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(500);
await pg.fill('#escPin', '1111'); await m(A, 'pin'); await pg.waitForTimeout(1200);
ok('E2: PIN malo no abre', /incorrecto/i.test(await mtxt(pg)));
await pg.fill('#escPin', '4821'); await m(A, 'pin'); await pg.waitForTimeout(1500);
ok('E2: el PIN del guardián abre la puerta', /Puerta abierta/i.test(await mtxt(pg)));
await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
// ============================================================ E3
ok('E2 → E3', /Mi primer día/.test(await pg.locator('.esc-mapa li.act').innerText()));
await foto(pg, 'escritorio_E3_inicio.png');
ok('Escritorio 1280×800: la sala entera cabe en pantalla', await pg.evaluate(() => document.querySelector('#escPlano').getBoundingClientRect().bottom <= innerHeight), String(await pg.evaluate(() => document.querySelector('#escPlano').getBoundingClientRect().bottom)));
const SOL = { p1: [0, 0, 0], p2: [1, 0, 1], p3: [2, 1, 2], p4: [1, 2, 3], p5: [3, 5, 4], p6: [4, 3, 5] };
const peligro = async (pid, [r, s, md], mal) => {
  await usar(A, 'pel:' + pid);
  await m(A, `pel:riesgo:${mal ? (r + 1) % 6 : r}`); await m(A, `pel:senal:${s}`); await m(A, `pel:medida:${md}`);
  if (mal) { ok('E3: un fallo vuelve al paso mal con pista', /casi/i.test(await mtxt(pg)) && (await pg.locator('#escModal [data-e^="pel:riesgo"]').count()) > 0); await foto(pg, 'escritorio_E3_fallo.png', '#escModal .esc-mcaja'); await m(A, `pel:riesgo:${r}`); }
  const okp = /resuelto/i.test(await mtxt(pg)); await cerrar(pg); return okp;
};
await usar(A, 'sen:s2'); ok('E3: un señuelo dice que está bien', /está bien/i.test(await mtxt(pg)), (await mtxt(pg)).slice(0, 80) + ' · ' + await pg.evaluate(() => document.activeElement?.outerHTML.slice(0, 80))); await cerrar(pg);
let todos = await peligro('p1', SOL.p1, true);
for (const pid of ['p2', 'p3']) todos = (await peligro(pid, SOL[pid])) && todos;
await pg.waitForTimeout(2500); await pg.reload(); await pg.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 30000 }); await pg.waitForTimeout(800);
ok('Recargar a mitad de E3: se mantienen los 3 peligros', /\(3\/6\)/.test(await objetivo(pg)), await objetivo(pg));
for (const pid of ['p4', 'p5', 'p6']) todos = (await peligro(pid, SOL[pid])) && todos;
ok('E3: los 6 peligros resueltos', todos && /Paso\s*2/i.test(await objetivo(pg)));
await foto(pg, 'escritorio_E3_hecho.png');
await usar(A, 'cartel'); await cerrar(pg); await usar(A, 'jefe'); await cerrar(pg);
await usar(A, 'mesa'); await escribe(pg, '#escC_mejora', T.mejora); await m(A, 'entregar'); await pg.waitForTimeout(400); ok('E3: mejora entregada', !(await M(pg).isVisible()) && /Paso\s*3/i.test(await objetivo(pg)));
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(500);
await pg.fill('#escPin', '4821'); await m(A, 'pin'); await pg.waitForTimeout(1500); await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
// ============================================================ E4
ok('E3 → E4', /Jefe de turno/.test(await pg.locator('.esc-mapa li.act').innerText()));
await foto(pg, 'escritorio_E4_inicio.png');
for (const id of ['pizarra', 'telefono', 'archivador']) { await usar(A, id); await cerrar(pg); }
await usar(A, 'cuadrante');
const poner = async (p, d, t) => { await m(A, `cpers:${p}`); await m(A, `ccel:${d}|${t}`); };
await poner('Ana', 'Miércoles', 'Mañana'); await m(A, 'ccomp');
ok('E4: cuadrante con errores → tarjeta roja y avisos', /Aún no/.test(await mtxt(pg)) && /no puede trabajar el miércoles/.test(await mtxt(pg)));
await m(A, 'cvaciar');
const PLAN = { Lunes: [['Ana'], ['Luis', 'Marta']], Martes: [['Youssef'], ['Ana', 'Luis']], 'Miércoles': [['Marta'], ['Luis', 'Youssef']], Jueves: [['Ana'], ['Marta', 'Youssef']], Viernes: [['Luis'], ['Ana', 'Marta']] };
for (const [d, [ma, ta]] of Object.entries(PLAN)) { for (const p of ma) await poner(p, d, 'Mañana'); for (const p of ta) await poner(p, d, 'Tarde'); }
const lt = await pg.evaluate(() => window.__act.s.mini.E4.asign['Lunes|Tarde']);
ok('E4: tocar una celda con un nombre añade a la 2ª persona (no quita la 1ª)', JSON.stringify(lt) === '["Luis","Marta"]', JSON.stringify(lt));
await m(A, 'ccomp'); ok('E4: cuadrante correcto', /Cuadrante correcto/.test(await mtxt(pg)));
await foto(pg, 'escritorio_E4_cuadrante.png', '#escModal .esc-mcaja'); await cerrar(pg);
await usar(A, 'factura'); await m(A, 'fl:l2'); ok('E4: línea buena → «Esa línea está bien»', /Esa línea está bien/.test(await mtxt(pg)));
await m(A, 'fl:iva'); await pg.fill('#escTot', '277,20'); await m(A, 'ftot'); ok('E4: total malo → pista del IVA', /21 %/.test(await mtxt(pg)));
await pg.fill('#escTot', '279,51'); await m(A, 'ftot'); ok('E4: factura revisada', /Factura revisada/.test(await mtxt(pg)));
await cerrar(pg); await usar(A, 'jefe_turno'); await cerrar(pg);
ok('E4: paso 3, llamar', /Paso\s*3/i.test(await objetivo(pg)));
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(800);
await abrirProf(AL, 'E4'); await pg.waitForFunction(() => /Puerta abierta/i.test(document.querySelector('#escModal')?.innerText || ''), null, { timeout: 15000 }).catch(() => {});
await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
// ============================================================ E5
ok('E4 → E5', /Mi propia empresa/.test(await pg.locator('.esc-mapa li.act').innerText()));
await foto(pg, 'escritorio_E5_inicio.png');
for (const id of ['socio', 'pizarra', 'planta']) { await usar(A, id); await cerrar(pg); }
await usar(A, 'inversor');
await escribe(pg, '#escC_inv_nombre_logo', 'Re'); await m(A, 'invok'); ok('E5: el inversor rechaza un nombre corto sin logo', /inversor dice/i.test(await mtxt(pg)));
await pg.locator('#escC_inv_nombre_logo').pressSequentially('paraTec', { delay: 115 }); await m(A, 'logo:wifi'); await m(A, 'invok'); await pg.waitForTimeout(300);
ok('E5: paso 1 aprobado y aparece el rótulo', /Aprobado/.test(await mtxt(pg)) && (await pg.locator('.esc-rotulo').count()) === 1);
const paso = async (id, t, elige) => { await m(A, 'invsig'); await pg.waitForTimeout(200); if (elige) await m(A, 'elige:' + elige); await escribe(pg, '#escC_inv_' + id, t); await m(A, 'invok'); await pg.waitForTimeout(300); return /Aprobado/.test(await mtxt(pg)); };
let e5 = await paso('producto', T.producto); e5 = (await paso('ventajas', T.ventajas)) && e5; e5 = (await paso('organizacion', T.organizacion, 'Lineal')) && e5;
await foto(pg, 'escritorio_E5_aprobado.png', '#escModal .esc-mcaja');
e5 = (await paso('tecnologia_ods', T.tecno)) && e5; ok('E5: los 5 pasos aprobados', e5, (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 200));
await cerrar(pg); await foto(pg, 'escritorio_E5_amueblado.png');
ok('E5: paso 2, llamar', /Paso\s*2/i.test(await objetivo(pg)));
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(500);
await pg.fill('#escPin', '4821'); await m(A, 'pin'); await pg.waitForTimeout(1500); await m(A, 'usar:puerta'); await pg.waitForTimeout(800);
ok('Final: «¡Has sobrevivido al sistema!» con la ficha de la empresa', /Has sobrevivido al sistema/.test(await mtxt(pg)) && /paraTec|Re/.test(await mtxt(pg)));
await foto(pg, 'escritorio_final.png');
await cerrar(pg);
// volver a escenas superadas
await pulsa(A, '.esc-mapa [data-e="ir:E1"]'); await pg.waitForTimeout(1000);
ok('Volver a E1 (superada): se ve con la puerta abierta y el CV hecho', /Mi habitación/.test(await pg.locator('.esc-mapa li.act').innerText()) && (await pg.locator('.esc-hs.puerta.abierta').count()) === 1);
await pulsa(A, '.esc-mapa [data-e="ir:E3"]'); await pg.waitForTimeout(1000);
ok('Volver a E3: los peligros siguen resueltos', (await pg.locator('.esc-hs.hecho').count()) >= 6);
const est = await estado(AL); const f = est.fields || {};
ok('Firestore: el estado guarda las 5 escenas y solo claves permitidas', !!f.mini && !!f.evid && Object.keys(f).every((k) => ['al', 'grupo', 'numero', 'escena', 'pos', 'inv', 'mini', 'evid', 'energia', 'llamada', 'log', 'sencillo', 'act', 'v'].includes(k)), Object.keys(f).join(','));
await P.pg.waitForTimeout(1500); await P.pg.locator('[data-p="ranking"]').click(); await P.pg.waitForTimeout(300);
ok('Profesor: la clasificación muestra al nº 07 con las 5 escenas', /Nº 07/.test(await P.pg.locator('#escpDet').innerText()));
await foto(P.pg, 'profesor_panel_final.png');
await A.ctx.close();

}
// ============================================================ ALUMNO (móvil 390×844, táctil)
const B = await contexto('alumno8', { width: 390, height: 844 }); const pm = B.pg;
await pm.goto(BASE + '#asig/proy2/actividades/escape'); await loginAlumno(pm, G.codigo, 8, '1357');
await pm.waitForSelector('#escModal .esc-tuto', { timeout: 30000 });
await foto(pm, 'movil_00_tutorial.png');
ok('Móvil: el tutorial enseña a tocar (no flechas)', (await pm.locator('#escModal .esc-tap').count()) === 1 && !(await pm.locator('#escModal kbd').count()));
await m(B, 'tutofin'); await pm.waitForTimeout(600);
const AL8 = await pm.evaluate(() => window.PORTAL.escape.yo());
const revisa = async (e) => {
  const d = await dianas(pm); const s = await solapes(pm);
  ok(`Móvil ${e}: todas las dianas táctiles ≥44 px`, d.length === 0, d.slice(0, 8).join(', '));
  ok(`Móvil ${e}: sin solapes ni desbordes`, s.length === 0, s.slice(0, 8).join(', '));
};
await foto(pm, 'movil_E1.png'); await revisa('E1');
if (process.env.DBG) console.log('DBG', await pm.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); if (r.right <= 391 || r.width >= 395 || r.width === 0) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|hidden|scroll|clip/.test(getComputedStyle(p).overflowX)) return false; return true; }).slice(0, 12).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' scr=' + (e.closest('.screen')?.id || '-') + ' vis=' + getComputedStyle(e).visibility + ' html=' + e.outerHTML.slice(0, 120).replace(/\s+/g, ' ') + ' L' + Math.round(e.getBoundingClientRect().left) + ' R' + Math.round(e.getBoundingClientRect().right) + ' pos=' + getComputedStyle(e).position).join('\n')));
await usar(B, 'ordenador'); ok('Móvil: el CV se abre con un toque', /Datos de contacto/.test(await mtxt(pm)));
const dm = await dianas(pm); ok('Móvil: botones del CV ≥44 px', dm.length === 0, dm.slice(0, 6).join(', ')); await foto(pm, 'movil_E1_cv.png'); await cerrar(pm);
const box = await pm.locator('#escPlano').boundingBox(); const a0 = await pm.evaluate(() => document.querySelector('#escAv').style.left);
await pm.touchscreen.tap(box.x + box.width * 0.3, box.y + box.height * 0.6); await pm.waitForTimeout(1000);
ok('Móvil: tocar el suelo mueve el avatar', a0 !== (await pm.evaluate(() => document.querySelector('#escAv').style.left)));
for (const e of ['E1', 'E2', 'E3', 'E4']) await P.pg.evaluate(([al, e]) => window.PORTAL.escape.abrirPuerta(al, e), [AL8, e]);
await pm.reload(); await pm.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 30000 });
for (const e of ['E2', 'E3', 'E4', 'E5']) {
  await pulsa(B, `.esc-mapa [data-e="ir:${e}"]`); await pm.waitForTimeout(1200);
  await foto(pm, `movil_${e}.png`); await revisa(e);
}
await pulsa(B, '.esc-mapa [data-e="ir:E3"]'); await pm.waitForTimeout(1000);
await usar(B, 'pel:p1'); ok('Móvil E3: el peligro se abre con un toque', /riesgo/i.test(await mtxt(pm)));
const dp = await dianas(pm); ok('Móvil E3: opciones del peligro ≥44 px', dp.length === 0, dp.slice(0, 6).join(', '));
await foto(pm, 'movil_E3_peligro.png'); await cerrar(pm);
await pulsa(B, '.esc-mapa [data-e="ir:E4"]'); await pm.waitForTimeout(1000); await usar(B, 'cuadrante');
ok('Móvil E4: el cuadrante cabe (sin desborde de página)', (await pm.evaluate(() => document.documentElement.scrollWidth)) <= 391, (await solapes(pm)).filter((x) => /desborde/.test(x)).join(' ') + ' sw=' + await pm.evaluate(() => document.documentElement.scrollWidth + '/' + innerWidth + ' ' + [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > 391).slice(0, 4).map((e) => e.tagName + '.' + String(e.className).slice(0, 30) + ':' + Math.round(e.getBoundingClientRect().right)).join(' ')));
const dc = await dianas(pm); ok('Móvil E4: botones del cuadrante ≥44 px', dc.length === 0, dc.slice(0, 6).join(', ')); await foto(pm, 'movil_E4_cuadrante.png'); await cerrar(pm);
await pulsa(B, '.esc-mapa [data-e="ir:E5"]'); await pm.waitForTimeout(1000); await usar(B, 'inversor'); await foto(pm, 'movil_E5_inversor.png');
const di = await dianas(pm); ok('Móvil E5: botones del inversor ≥44 px', di.length === 0, di.slice(0, 6).join(', ')); await cerrar(pm);
await B.ctx.close();
} catch (e) { ok('El recorrido termina sin excepciones', false, e.message.split('\n').slice(0, 3).join(' ')); await globalThis.__pg?.screenshot({ path: OUT + 'zz_error.png' }).catch(() => {}); console.log('HASH', await globalThis.__pg?.evaluate(() => location.hash).catch(() => '')); }
ok('Sin errores en la consola (alumno, móvil y profesor)', errores.length === 0, errores.slice(0, 4).join(' | '));
await b.close();
console.log(`\n${n - fallos}/${n} correctas`); process.exit(fallos ? 1 : 0);
