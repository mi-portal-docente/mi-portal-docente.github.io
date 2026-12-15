// QA completo del escape room como ALUMNO con los emuladores (Auth + Firestore, reglas reales):
// el profesor crea un grupo de Proyecto 2º CFGB y pone el PIN; el alumno entra con código + nº + PIN y juega
// E1→E5 (fallos y aciertos, pistas, pegar bloqueado, recargar a mitad, volver a escenas superadas, final);
// el profesor ve el progreso y los avisos y abre puertas. Móvil 390×844 táctil: dianas ≥44 px, sin solapes ni desbordes.
// Datos de prueba solamente (PIN 4821 de prueba). Lanzar con e2e/run_escape_qa.sh. Capturas en OUT (qa/).
import { chromium } from 'playwright-core';
import { asignarEscape } from './escape_tarea_semilla.mjs';
import { mkdirSync } from 'fs';
import * as TP from '../escape_textos_prueba.mjs';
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
  const pg = await ctx.newPage(); if (nombre !== 'profesor') globalThis.__pg = pg; await pg.addInitScript(() => { window.__dialogosNativos = true; window.__ESC_HORA = Date.parse('2026-12-03T10:00:00+01:00'); });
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
const escribe = async (pg, sel, t) => { await pg.locator(sel).click(); await pg.locator(sel).press('End'); await pg.locator(sel).pressSequentially(t, { delay: Number(process.env.TECLEO || 95), timeout: 0 }); await pg.waitForTimeout(250); };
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
await asignarEscape({ REST, owner }); // el escape room solo se abre si el profesor lo ha asignado como tarea
ok('Profesor: grupo de prueba con Proyecto 2º CFGB', !!G.codigo);
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 20000 });
await P.pg.fill('#escpP1', '482100'); await P.pg.fill('#escpP2', '482100'); await P.pg.locator('[data-p="fijarPin"]').click();
await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });
ok('Profesor: PIN del guardián puesto', true);
const abrirProf = async (al, e) => {
  await P.pg.waitForSelector(`#escpTabla [data-p="abrir:${al}:${e}"]`, { timeout: 20000 });
  await P.pg.locator(`#escpTabla [data-p="abrir:${al}:${e}"]`).click(); };

if (!process.env.SOLO_MOVIL) {
// ============================================================ ALUMNO (ordenador 1280×800)
const A = await contexto('alumno7'); const pg = A.pg;
await pg.goto(BASE + '#asig/proy2'); await loginAlumno(pg, G.codigo, 7, '258000');
await pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
// como un alumno: pestaña Actividades → tarjeta del escape → «Hacer la actividad»
await pg.locator('#asig .as-tabs [role=tab]', { hasText: 'Laboratorio' }).click(); await pg.waitForTimeout(1200);
await foto(pg, 'escritorio_00_laboratorio.png');
const card = pg.locator('.ac-card, article', { hasText: 'Rumbo al empleo' }).first(); ok('Alumno: la tarjeta del escape está en Laboratorio', (await card.count()) === 1);
await card.locator('a').filter({ hasText: /Hacer|Jugar|Abrir|Entrar/ }).first().click();
await pg.waitForSelector('#escModal .esc-intro', { timeout: 20000 });
ok('Alumno: entra con código + nº + PIN y abre el escape desde Laboratorio', /\/escape/.test(await pg.evaluate(() => location.hash)));
const AL = await pg.evaluate(() => window.PORTAL.escape.yo());
// ---- introducción (3 pantallas) y tutorial
const i1 = await mtxt(pg); await foto(pg, 'v4_intro_1.png', '#escModal .esc-mcaja');
ok('Intro 1: de qué va, las escenas y las sesiones', /Rumbo al empleo/.test(i1) && /Tu CV/.test(i1) && /Tu empresa/.test(i1) && /jueves 3/i.test(i1) && /viernes 11/i.test(i1) && !/Canva/.test(i1), i1.replace(/\s+/g, ' ').slice(0, 160));
await m(A, 'introsig'); const i2 = await mtxt(pg); await foto(pg, 'v4_intro_2.png', '#escModal .esc-mcaja');
ok('Intro 2: lo que vas a crear (CV, carta, informe, plan de empresa, presentación)', /CV/.test(i2) && /carta/i.test(i2) && /informe de seguridad/i.test(i2) && /empresa/i.test(i2));
await m(A, 'introsig'); const i3 = await mtxt(pg); await foto(pg, 'v4_intro_3.png', '#escModal .esc-mcaja');
ok('Intro 3: escribir tú, no avanzar sin terminar, guardián y qué se evalúa', /pegar/i.test(i3) && /guardián/i.test(i3) && /Se evalúa/i.test(i3));
await m(A, 'introfin'); await pg.waitForSelector('#escModal .esc-tuto:not(.esc-intro)', { timeout: 5000 });
const t1 = await mtxt(pg); await m(A, 'tutosig'); const t2 = await mtxt(pg); await m(A, 'tutosig'); const t3 = await mtxt(pg);
ok('Tutorial: 3 pasos claros (moverse, tocar lo que brilla, guardián)', /Muévete/.test(t1) && /brilla/.test(t2) && /guardián/i.test(t3));
await m(A, 'tutofin'); await pg.waitForTimeout(600);
ok('Sin aviso de «reglas no desplegadas» ni «sin sesión»', !(await pg.locator('.esc-banda').count()), await pg.locator('.esc-banda').allInnerTexts().then((x) => x.join(' | ')));
ok('Título visible: Rumbo al empleo', /Rumbo al empleo/.test(await pg.locator('.esc-tit h1').innerText()) && !/Sobrevive/.test(await pg.locator('#escRoot').innerText()));
const mapa0 = await pg.locator('.esc-mapa').innerText();
ok('Sesiones: solo E5 sale «Próxima sesión» (E1–E4 abiertas hoy)', (mapa0.match(/Próxima sesión/g) || []).length === 1 && /Mi propia empresa\s*Próxima sesión/.test(mapa0), mapa0.replace(/\s+/g, ' '));
await foto(pg, 'escritorio_E1_inicio.png');
ok('E1: banda «Paso 1 de 3» y el ordenador brilla', /Paso\s*1\s*de\s*3/i.test(await objetivo(pg)) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:ordenador"]').count()) === 1);
await usar(A, 'puerta'); ok('E1: la puerta cerrada dice qué falta', /te falta/i.test(await mtxt(pg))); await cerrar(pg);
for (const id of ['corcho', 'movil']) { await usar(A, id); await cerrar(pg); }
// ---- E1: el CV escrito, apartado por apartado
await usar(A, 'ordenador'); ok('E1: el ordenador abre el CV (Datos, con barra de progreso)', /Datos/.test(await mtxt(pg)) && (await pg.locator('#escModal .esc-prog').count()) === 1);
await m(A, 'cvsig'); ok('E1: sin rellenar no deja seguir y dice qué falta', /Aún no puedes seguir/.test(await mtxt(pg)) && /Nombre/.test(await mtxt(pg)));
await escribe(pg, '#escC_cv_nombre', TP.CV.cv_nombre);
await escribe(pg, '#escC_cv_contacto', '600 111 222 · alex.ficticio@correo.es · Calle Real 5, Algeciras');
ok('E1: la lista en directo avisa de la dirección completa', /Sin dirección/.test(await pg.locator('[data-chk="cv_contacto"]').innerText()) && (await pg.locator('[data-chk="cv_contacto"] .esc-chk.no').count()) >= 1);
await pg.locator('#escC_cv_contacto').fill(''); await escribe(pg, '#escC_cv_contacto', TP.CV.cv_contacto);
await m(A, 'cvfoto:fiesta'); ok('E1: la foto de fiesta se rechaza al momento', /no es adecuada/.test(await mtxt(pg)));
await m(A, 'cvfoto:carnet'); await m(A, 'cvsig');
ok('E1: con Datos completos pasa a Perfil', /Perfil/.test(await pg.locator('#escModal h2').innerText()));
await escribe(pg, '#escC_cv_perfil', 'asdf asdf qwer asdf asdf asdf qwer asdf asdf asdf asdf asdf asdf qwer asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf');
await foto(pg, 'v4_E1_cv_medio.png', '#escModal .esc-mcaja');
await m(A, 'cvsig'); ok('E1: teclear al azar no vale (lo explica)', /azar/i.test(await mtxt(pg)), (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 200));
await pg.locator('#escC_cv_perfil').fill(''); await escribe(pg, '#escC_cv_perfil', TP.CV.cv_perfil); await m(A, 'cvsig');
await escribe(pg, '#escC_cv_formacion', TP.CV.cv_formacion); await m(A, 'cvsig');
await escribe(pg, '#escC_cv_experiencia', TP.CV.cv_experiencia); await m(A, 'cvsig');
await escribe(pg, '#escC_cv_tecnicas', TP.CV.cv_tecnicas); await escribe(pg, '#escC_cv_personales', TP.CV.cv_personales); await m(A, 'cvsig');
await escribe(pg, '#escC_cv_idiomas', TP.CV.cv_idiomas); await escribe(pg, '#escC_cv_informatica', TP.CV.cv_informatica); await m(A, 'cvsig');
ok('E1: CV completo (10 de 10)', /CV completo/.test(await mtxt(pg)) && /10 de 10/.test(await mtxt(pg)), (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 200));
await foto(pg, 'escritorio_E1_cv.png', '#escModal .esc-mcaja');
await m(A, 'cvfin'); await pg.waitForTimeout(400);
ok('E1: tras el CV, el objetivo pasa al buzón', /Paso\s*2/i.test(await objetivo(pg)) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:buzon"]').count()) === 1);
await pg.waitForTimeout(2500); await pg.reload(); await pg.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 30000 }); await pg.waitForTimeout(800);
ok('Recargar: sigue en el paso 2 (CV guardado), sin intro ni tutorial', /Paso\s*2/i.test(await objetivo(pg)) && !(await pg.locator('#escModal .esc-tuto').count()));
await usar(A, 'buzon');
await pg.evaluate(() => { const t = document.querySelector('#escC_correo'); t.focus(); const dt = new DataTransfer(); dt.setData('text/plain', 'Texto copiado de internet. '.repeat(8)); t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
await pg.waitForTimeout(200);
ok('E1: pegar está bloqueado y avisa', (await pg.inputValue('#escC_correo')) === '' && /no se puede pegar/i.test(await pg.locator('[data-aviso="correo"]').innerText()));
await escribe(pg, '#escC_correo', 'Hola, soy Alex y busco trabajo. Un saludo.'); await m(A, 'entregar');
ok('E1: un correo flojo no se envía y dice qué falta', /Aún falta/.test(await pg.locator('#escMsg').innerText()) && /mínimo/.test(await pg.locator('#escMsg').innerText()), await pg.locator('#escMsg').innerText());
await pg.locator('#escC_correo').fill(''); await escribe(pg, '#escC_correo', TP.CORREO);
await m(A, 'entregar'); await pg.waitForTimeout(400);
ok('E1: correo enviado', !(await M(pg).isVisible()) && /Paso\s*3/i.test(await objetivo(pg)));
await pg.evaluate(() => { window.__ESC_HORA = Date.parse('2026-12-03T20:00:00+01:00'); });
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300);
ok('A7: en casa (20:00) no se puede llamar al guardián ni poner PIN', /en casa no se abre ninguna puerta/i.test(await mtxt(pg)) && !(await pg.locator('#escModal [data-e="llamar"], #escPin').count()));
await foto(pg, 'v4_A7_en_casa.png', '#escModal .esc-mcaja'); await cerrar(pg);
await pg.evaluate(() => { window.__ESC_HORA = Date.parse('2026-12-03T10:00:00+01:00'); });
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(800);
await P.pg.waitForSelector(`#escpTabla [data-p="abrir:${AL}:E1"]`, { timeout: 20000 });
await P.pg.locator(`tr[data-p="ver:${AL}"]`).click(); await P.pg.waitForTimeout(400);
const det = await P.pg.locator('#escpDet').innerText();
ok('Profesor: ve el CV completo, cada apartado escrito y el aviso de pegar', /CV:\s*completo/.test(det) && det.includes(TP.CV.cv_perfil.slice(0, 40)) && /pegar/i.test(det), det.replace(/\s+/g, ' ').slice(0, 300));
await foto(P.pg, 'profesor_panel_E1.png');
await abrirProf(AL, 'E1');
await pg.waitForFunction(() => /Puerta abierta/i.test(document.querySelector('#escModal')?.innerText || ''), null, { timeout: 15000 }).catch(() => {});
await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
ok('E1 → E2', /La ciudad/.test(await pg.locator('.esc-mapa li.act').innerText()));
// ---- E2: ofertas, rechazo por formación, Centro de formación, carta y libreta
await foto(pg, 'escritorio_E2_inicio.png');
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(400);
const of = await mtxt(pg);
ok('E2: ofertas con sueldo, candidatos, contrato y requisitos', /Ofertas de empleo/.test(of) && /€/.test(of) && /candidatos/.test(of) && /Requisitos/.test(of) && /Se valora/.test(of), of.replace(/\s+/g, ' ').slice(0, 200));
await foto(pg, 'v4_E2_ofertas.png', '#escModal .esc-mcaja');
await m(A, 'verof:redsur'); await pg.waitForTimeout(200);
await foto(pg, 'v4_E2_oferta.png', '#escModal .esc-mcaja');
await m(A, 'enviar'); ok('E2: sin carta, la empresa dice que la carta no convence', /carta/i.test(await mtxt(pg)) && /No te cogen/.test(await mtxt(pg)));
await escribe(pg, '#escC_carta', TP.CARTA('RedSur Cableados', 'ayudante de instalador de redes')); await m(A, 'enviar'); await pg.waitForTimeout(300);
ok('E2: rechazo por formación (falta el curso de PRL) con botón al Centro de formación', /PRL/.test(await mtxt(pg)) && (await pg.locator('#escModal [data-e="centro"]').count()) >= 1, (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 220));
await foto(pg, 'v4_E2_rechazo_formacion.png', '#escModal .esc-mcaja');
await m(A, 'centro'); await pg.waitForTimeout(200);
ok('E2: Centro de formación con cursos (PRL, redes, inglés, manipulador, Grado Medio…)', /Centro de formación/.test(await mtxt(pg)) && /PRL/.test(await mtxt(pg)) && /Grado Medio/.test(await mtxt(pg)));
await foto(pg, 'v4_E2_centro.png', '#escModal .esc-mcaja');
const curso = async (id, resp, texto, malPrimero) => {
  await m(A, 'curso:' + id); await pg.waitForTimeout(200);
  for (let i = 0; i < 3; i++) await m(A, `cresp:${i}:${malPrimero && i === 0 ? 1 : resp[i]}`);
  await escribe(pg, '#escC_curso_' + id, texto); await m(A, 'cfin');
  if (malPrimero) { ok('Curso: una respuesta mal no aprueba y marca la pregunta', /Aún no apruebas/.test(await mtxt(pg)) && /pregunta 1/.test(await mtxt(pg))); await foto(pg, 'v4_E2_curso_fallo.png', '#escModal .esc-mcaja'); await m(A, `cresp:0:${resp[0]}`); await m(A, 'cfin'); }
  const okc = /Curso aprobado/.test(await mtxt(pg)); return okc;
};
let cOk = await curso('prl', [0, 0, 0], 'He aprendido que la empresa me tiene que dar los EPI gratis y que hay que desconectar los equipos antes de abrirlos.', true);
await m(A, 'volver'); await pg.waitForTimeout(200);
cOk = (await curso('redes', [0, 0, 0], 'Un switch conecta los ordenadores de la oficina entre ellos y el router los lleva a internet con la fibra.')) && cOk;
ok('E2: cursos de PRL y redes aprobados (se añaden al CV)', cOk);
await m(A, 'ofertas'); await m(A, 'verof:redsur'); await pg.waitForTimeout(200); await m(A, 'enviar'); await pg.waitForTimeout(300);
ok('E2: con los cursos, RedSur te llama', /Te llaman/.test(await mtxt(pg)), (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 200));
await m(A, 'volver'); await m(A, 'verof:bahia'); await escribe(pg, '#escC_carta', ' Bahía Atención Digital, atención al cliente.'); await m(A, 'enviar'); await pg.waitForTimeout(300);
ok('E2: Bahía rechaza por inglés B1 (formación)', /inglés B1/i.test(await mtxt(pg)));
await cerrar(pg);
ok('E2: paso 2, la libreta', /Paso\s*2/i.test(await objetivo(pg)));
await usar(A, 'mesa');
for (const [k, v] of Object.entries(TP.LIBRETA)) await escribe(pg, '#escC_' + k, v);
await foto(pg, 'v4_E2_libreta.png', '#escModal .esc-mcaja');
await m(A, 'entregar'); await pg.waitForTimeout(400); ok('E2: libreta entregada', !(await M(pg).isVisible()) && /Paso\s*3/i.test(await objetivo(pg)), await pg.locator('#escMsg').innerText().catch(() => ''));
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(500);
await pg.fill('#escPin', '111100'); await m(A, 'pin'); await pg.waitForTimeout(1200); ok('E2: PIN malo no abre', /incorrecto/i.test(await mtxt(pg)));
await pg.fill('#escPin', '482100'); await m(A, 'pin'); await pg.waitForTimeout(1500); ok('E2: el PIN del guardián abre la puerta', /Puerta abierta/i.test(await mtxt(pg)));
await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
// ---- E3: peligros con explicación escrita y parte de mejora
ok('E2 → E3', /Mi primer día/.test(await pg.locator('.esc-mapa li.act').innerText()));
const SOL = { p1: [0, 0, 0], p2: [1, 0, 1], p3: [2, 1, 2], p4: [1, 2, 3], p5: [3, 5, 4], p6: [4, 3, 5] };
const EXPL = { p1: 'Si alguien toca el cable roto se puede llevar una descarga eléctrica muy fuerte.', p2: 'La regleta se puede calentar mucho y provocar un incendio en el taller.', p3: 'Alguien puede tropezar con la caja, caerse al suelo y hacerse daño.', p4: 'Si hay fuego no se puede coger el extintor a tiempo y el incendio crece.', p5: 'Trabajar así muchas horas da dolor de espalda y de cuello por la mala postura.', p6: 'Una chispa puede saltar al ojo y hacerle una quemadura o una lesión en la vista.' };
const PROT = { p1: { colectiva: 0, epi: 0 }, p2: { colectiva: 0, epi: 3 }, p3: { colectiva: 2, epi: 2 }, p4: { colectiva: 1, epi: 3 }, p5: { colectiva: 3, epi: 3 }, p6: { colectiva: 4, epi: 1 } };
const peligro = async (pid, [r, s, md], mal) => {
  await usar(A, 'pel:' + pid);
  await m(A, `pel:riesgo:${mal ? (r + 1) % 6 : r}`); await m(A, `pel:senal:${s}`); await m(A, `pel:medida:${md}`);
  await m(A, `pel:colectiva:${PROT[pid].colectiva}`); await m(A, `pel:epi:${PROT[pid].epi}`);
  if (mal) { ok('E3: un fallo vuelve al paso mal con pista', /casi/i.test(await mtxt(pg))); await m(A, `pel:riesgo:${r}`); }
  if (mal) { await escribe(pg, '#escC_pel_' + pid, 'Es malo.'); await m(A, 'peltxt'); ok('E3: la explicación corta no vale', /Aún no/.test(await mtxt(pg))); await foto(pg, 'v4_E3_explica.png', '#escModal .esc-mcaja'); await pg.locator('#escC_pel_' + pid).fill(''); }
  await escribe(pg, '#escC_pel_' + pid, EXPL[pid]); await m(A, 'peltxt');
  const okp = /resuelto/i.test(await mtxt(pg)); await cerrar(pg); return okp;
};
let todos = await peligro('p1', SOL.p1, true);
for (const pid of ['p2', 'p3', 'p4', 'p5']) todos = (await peligro(pid, SOL[pid])) && todos;
// D2: en p6, un EPI equivocado se rechaza con pista sobre colectiva/EPI
await usar(A, 'pel:p6'); await m(A, 'pel:riesgo:4'); await m(A, 'pel:senal:3'); await m(A, 'pel:medida:5');
ok('D2: el peligro pide protección COLECTIVA y EPI (pasos 4 y 5)', /COLECTIVA/.test(await mtxt(pg)) && /Mampara/.test(await mtxt(pg)));
await foto(pg, 'v4_E3_colectiva.png', '#escModal .esc-mcaja');
await m(A, 'pel:colectiva:4'); await m(A, 'pel:epi:3');
ok('D2: un EPI equivocado se rechaza y explica qué es un EPI', /Casi/.test(await mtxt(pg)) && /EPI lo lleva puesto/.test(await mtxt(pg)), (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 200));
await m(A, 'pel:epi:1'); await escribe(pg, '#escC_pel_p6', EXPL.p6); await m(A, 'peltxt'); todos = /resuelto/i.test(await mtxt(pg)) && todos; await cerrar(pg);
ok('E3: los 6 peligros resueltos y explicados', todos && /Paso\s*2/i.test(await objetivo(pg)), await objetivo(pg));
await usar(A, 'mesa'); await escribe(pg, '#escC_mejora', 'Pondría canaletas para los cables.'); await m(A, 'entregar');
ok('E3: mejora sin coste ni motivo no se entrega', /Aún falta/.test(await pg.locator('#escMsg').innerText()) && /€/.test(await pg.locator('#escMsg').innerText()));
await foto(pg, 'v4_E3_mejora_rechazo.png', '#escModal .esc-mcaja');
await pg.locator('#escC_mejora').fill(''); await escribe(pg, '#escC_mejora', 'Pondría canaletas en el suelo para recoger los cables y cambiaría la regleta por una nueva con interruptor. Costaría unos 60 € y así nadie se tropieza ni se lleva una descarga.');
ok('D3: sin elegir quién es responsable no se entrega', true);
await m(A, 'entregar'); ok('D3: pide quién es responsable y por qué', /Responsable/.test(await pg.locator('#escMsg').innerText()), await pg.locator('#escMsg').innerText());
await m(A, 'quien:trabajador'); ok('D3: «solo el trabajador» se rechaza con explicación', /obligada por ley/.test(await mtxt(pg)));
await m(A, 'quien:ambos'); await escribe(pg, '#escC_responsable', 'La empresa tiene que dar los EPI gratis y formar, y el trabajador tiene que usarlos y cumplir las normas, porque si no hay accidentes.');
await foto(pg, 'v4_E3_responsable.png', '#escModal .esc-mcaja');
await m(A, 'entregar'); await pg.waitForTimeout(400); ok('E3: mejora entregada', !(await M(pg).isVisible()) && /Paso\s*3/i.test(await objetivo(pg)));
await pulsa(A, '#escObjetivo [data-e="objetivo"]'); await pg.waitForTimeout(300); await m(A, 'llamar'); await pg.waitForTimeout(500);
await pg.fill('#escPin', '482100'); await m(A, 'pin'); await pg.waitForTimeout(1500); await m(A, 'usar:puerta'); await pg.waitForTimeout(1200);
ok('E3 → E4 (abierta hoy por defecto)', /Jefe de turno/.test(await pg.locator('.esc-mapa li.act').innerText()), (await pg.locator('.esc-mapa').innerText()).replace(/\s+/g, ' '));
// profesor: cierra la sesión de E4 desde el panel → el alumno vuelve a E3 con aviso; la reabre → entra sin recargar
await P.pg.waitForSelector('#escpSes [data-p="sesion:E4:cerrar"]', { timeout: 15000 }); await foto(P.pg, 'v4_profesor_sesiones.png', '#escpSes');
await P.pg.locator('#escpSes [data-p="sesion:E4:cerrar"]').click(); await P.pg.waitForSelector('#escpSes [data-p="sesion:E4:abrir"]', { timeout: 15000 });
await pg.waitForFunction(() => /Mi primer día/.test(document.querySelector('.esc-mapa li.act')?.innerText || ''), null, { timeout: 20000 }).catch(() => {});
ok('Profesor cierra E4: el alumno vuelve a E3 y E4 sale «Próxima sesión»', /Mi primer día/.test(await pg.locator('.esc-mapa li.act').innerText()) && (await pg.locator('.esc-mapa [data-e="sesion:E4"]').count()) === 1);
await pulsa(A, '.esc-mapa [data-e="sesion:E4"]'); ok('Alumno: E4 cerrada dice «Se abre en la próxima sesión»', /Se abre en la próxima sesión/.test(await mtxt(pg))); await foto(pg, 'v4_sesion_cerrada.png'); await cerrar(pg);
await P.pg.locator('#escpSes [data-p="sesion:E4:abrir"]').click(); await P.pg.waitForSelector('#escpSes [data-p="sesion:E4:cerrar"]', { timeout: 15000 });
await pg.waitForFunction(() => document.querySelector('.esc-mapa [data-e="ir:E4"]'), null, { timeout: 20000 }).catch(() => {});
ok('Profesor reabre E4: el alumno la ve sin recargar', (await pg.locator('.esc-mapa [data-e="ir:E4"]').count()) === 1);
await pulsa(A, '.esc-mapa [data-e="ir:E4"]'); await pg.waitForTimeout(1000);
ok('E4: se puede jugar', /Jefe de turno/.test(await pg.locator('.esc-mapa li.act').innerText()));
await pg.locator('[data-e="evid"]').first().click(); await pg.waitForTimeout(300);
const mt = await mtxt(pg); ok('Mis textos: el CV, la carta, la libreta, los cursos y E3', /Perfil profesional/.test(mt) && /Carta de presentación/.test(mt) && /Curso/.test(mt) && /Peligro/.test(mt) && /mejora/i.test(mt));
await cerrar(pg);
const est = await estado(AL); const f = est.fields || {};
ok('Firestore: solo claves permitidas y la intro marcada', Object.keys(f).every((k) => ['al', 'grupo', 'numero', 'escena', 'pos', 'inv', 'mini', 'evid', 'energia', 'llamada', 'log', 'sencillo', 'act', 'v'].includes(k)) && !!f.log?.mapValue?.fields?.intro, Object.keys(f).join(','));
await A.ctx.close();

}
// ============================================================ ALUMNO (móvil 390×844, táctil)
const B = await contexto('alumno8', { width: 390, height: 844 }); const pm = B.pg;
await pm.goto(BASE + '#asig/proy2/actividades/escape'); await loginAlumno(pm, G.codigo, 8, '135700');
await pm.waitForSelector('#escModal .esc-intro', { timeout: 30000 }); await foto(pm, 'v4_movil_intro.png');
const di0 = await dianas(pm); ok('Móvil: botones de la intro ≥44 px', di0.length === 0, di0.join(', '));
await m(B, 'introsig'); await m(B, 'introsig'); await m(B, 'introfin'); await pm.waitForSelector('#escModal .esc-tap', { timeout: 5000 });
ok('Móvil: el tutorial enseña a tocar (no flechas)', (await pm.locator('#escModal .esc-tap').count()) === 1 && !(await pm.locator('#escModal kbd').count()));
await m(B, 'tutofin'); await pm.waitForTimeout(600);
const AL8 = await pm.evaluate(() => window.PORTAL.escape.yo());
const revisa = async (e) => { const d = await dianas(pm); const s = await solapes(pm); ok(`Móvil ${e}: dianas ≥44 px`, d.length === 0, d.slice(0, 8).join(', ')); ok(`Móvil ${e}: sin solapes ni desbordes`, s.length === 0, s.slice(0, 8).join(', ')); };
await foto(pm, 'movil_E1.png'); await revisa('E1');
await usar(B, 'ordenador'); ok('Móvil: el CV se abre con un toque', /Datos/.test(await mtxt(pm)));
await escribe(pm, '#escC_cv_nombre', 'Sam Prueba Movil');
const dm = await dianas(pm); ok('Móvil: botones del CV ≥44 px', dm.length === 0, dm.slice(0, 6).join(', ')); await foto(pm, 'v4_movil_cv.png');
ok('Móvil: el CV no desborda', (await pm.evaluate(() => document.documentElement.scrollWidth)) <= 391);
await cerrar(pm);
for (const e of ['E1', 'E2', 'E3']) await P.pg.evaluate(([al, e]) => window.PORTAL.escape.abrirPuerta(al, e), [AL8, e]);
await pm.reload(); await pm.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 30000 });
for (const e of ['E2', 'E3', 'E4']) { await pulsa(B, `.esc-mapa [data-e="ir:${e}"]`); await pm.waitForTimeout(1200); await foto(pm, `movil_${e}.png`); await revisa(e); }
ok('Móvil: E5 sale con candado de sesión', (await pm.locator('.esc-mapa [data-e="sesion:E5"]').count()) === 1);
await pulsa(B, '.esc-mapa [data-e="ir:E2"]'); await pm.waitForTimeout(1000);
await pulsa(B, '#escLado [data-e="ofertasL"]'); await pm.waitForTimeout(300); await foto(pm, 'v4_movil_ofertas.png');
ok('Móvil E2: las ofertas caben', (await pm.evaluate(() => document.documentElement.scrollWidth)) <= 391);
const dof = await dianas(pm); ok('Móvil E2: botones de ofertas ≥44 px', dof.length === 0, dof.slice(0, 6).join(', ')); await cerrar(pm);
await pulsa(B, '.esc-mapa [data-e="ir:E3"]'); await pm.waitForTimeout(1000);
await usar(B, 'pel:p1'); ok('Móvil E3: el peligro se abre con un toque', /riesgo/i.test(await mtxt(pm)));
const dp = await dianas(pm); ok('Móvil E3: opciones del peligro ≥44 px', dp.length === 0, dp.slice(0, 6).join(', ')); await cerrar(pm);
await B.ctx.close();
} catch (e) { ok('El recorrido termina sin excepciones', false, e.message.split('\n').slice(0, 3).join(' ')); await globalThis.__pg?.screenshot({ path: OUT + 'zz_error.png' }).catch(() => {}); console.log('HASH', await globalThis.__pg?.evaluate(() => location.hash).catch(() => '')); }
ok('Sin errores en la consola (alumno, móvil y profesor)', errores.length === 0, errores.slice(0, 4).join(' | '));
await b.close();
console.log(`\n${n - fallos}/${n} correctas`); process.exit(fallos ? 1 : 0);
