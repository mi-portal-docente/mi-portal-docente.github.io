// E2E de lo final del escape room con emuladores y reglas reales (run_escape_final.sh):
//  H · «Mi historia»: no avanza sin escribir, pegar bloqueado, estrellas, conclusión, informe PDF y guardián (PIN malo / bueno)
//  G · Modo escaparate a pantalla completa, votación desde el móvil de un compañero (nunca a sí mismo) y votos en directo
//  I5 · rúbrica por criterios con su evidencia, guardado sin borrar y nota al cuaderno sin sobrescribir; I6 · PDF de evidencias
// Datos de prueba solamente. Capturas en OUT.
import { chromium } from 'playwright-core';
import { asignarEscape } from './escape_tarea_semilla.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
const FSP = process.env.E2E_FS_PORT || '8186', AUP = process.env.E2E_AUTH_PORT || '9196';
const BASE = `http://127.0.0.1:${process.env.E2E_HTTP_PORT || '8796'}/index.html`;
const OUT = (process.env.OUT || '/tmp/escape-final/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let n = 0, fallos = 0; const ok = (t, c, i = '') => { n++; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|net::ERR|permission/i.test(t);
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
const mtxt = async (pg) => ((await pg.locator('#escModal').isVisible()) ? pg.locator('#escModal').innerText() : '');
const md = (pg, d) => pg.locator(`#escModal [data-e="${d}"]`).first().click().then(() => pg.waitForTimeout(200));
const escribe = async (pg, sel, t) => { await pg.locator(sel).click(); await pg.locator(sel).press('End'); await pg.locator(sel).pressSequentially(t, { delay: Number(process.env.TECLEO || 95), timeout: 0 }); await pg.waitForTimeout(250); };
const foto = (pg, f, el) => (el ? pg.locator(el).screenshot({ path: OUT + f }) : pg.screenshot({ path: OUT + f }));
const leer = async (ruta) => (await fetch(`${REST}/${ruta}`, owner)).json();
const pdfAPng = (pdf, base, paginas = 3) => { try { execFileSync('pdftoppm', ['-png', '-r', '60', '-f', '1', '-l', String(paginas), OUT + pdf, OUT + base]); return true; } catch (e) { return false; } };
const pdfPaginas = (pdf) => { try { return +(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [OUT + pdf]).toString())?.[1] || 0); } catch (e) { return 0; } };

const FRASES = {
  E1: 'Tenia que hacer mi CV completo. Lo hice apartado por apartado y me costo el perfil.',
  E2: 'Tenia que conseguir una entrevista. Hice un curso de PRL y me costo la carta de presentacion.',
  E3: 'Tenia que encontrar seis peligros del taller. Los encontre con la lupa y me costo elegir la senal.',
  E4: 'Tenia que hacer el cuadrante y revisar la factura. Lo hice con calma y me costo el IVA.',
  E5: 'Tenia que crear mi empresa spin-off. La hice paso a paso y me costo mucho el organigrama.',
};
const CONCL = 'He aprendido que buscar trabajo exige un CV completo y una buena carta. Tambien he aprendido a trabajar seguro con EPI y proteccion colectiva. Crear una empresa es dificil pero se puede hacer paso a paso. Lo que mas me ha gustado es mi producto. Ahora se que puedo crear mi propio futuro.';
const ficha = (logo, img) => ({ F1: { empresaRef: 'Nvidia', refHace: 'Diseña chips gráficos e IA', refProducto: 'Jetson Nano', nombre: 'ChipVerde', eslogan: 'IA que gasta poco', logo },
  F2: { nombre: 'Verde Nano', precio: '89', imagen: img, mejoras: [{ tipo: 'consumo', texto: 'gasta la mitad de energía' }, { tipo: 'precio', texto: 'cuesta menos' }], texto: 'Mejora el Jetson Nano: consume menos y es más barato.' },
  F3: { que: 'Una empresa nueva que nace de otra más grande', diferencia: 'Somos pequeños y solo hacemos chips verdes', ventajas: ['Apoyo de la empresa madre', 'Clientes desde el principio'], inconvenientes: ['Poco dinero al empezar', 'Mucho riesgo'] },
  F4: { tipo: 'Lineal', porque: 'Hay una dirección que decide y cada departamento tiene su jefe.', deps: [{ id: 'd', nombre: 'Dirección', hace: 'Decide y organiza' }, { id: 't', nombre: 'Técnico', hace: 'Diseña los chips' }, { id: 'v', nombre: 'Ventas', hace: 'Vende a las tiendas' }, { id: 's', nombre: 'Soporte', hace: 'Ayuda a los clientes' }], flechas: [{ de: 'd', a: 't' }, { de: 'd', a: 'v' }, { de: 'd', a: 's' }] },
  F5: { elegidas: [{ id: 'nube', nombre: 'Servicios en la nube', para: 'guardar los diseños' }, { id: 'ciber', nombre: 'Ciberseguridad', para: 'proteger los datos' }], competidores: [{ nombre: 'Intel', mejor: 'gastamos menos energía' }] },
  F6: { empresa: 'Formar y dar los EPI', trabajador: 'Usar los EPI y avisar', deps: [{ dep: 'Técnico', riesgo: 'Eléctrico', colectiva: 'Diferencial', epi: 'Guantes aislantes' }, { dep: 'Almacén', riesgo: 'Cargas', colectiva: 'Carretilla', epi: 'Botas' }, { dep: 'Oficina', riesgo: 'Pantallas', colectiva: 'Buena luz', epi: 'Gafas de pantalla' }], epis: [{ nombre: 'Guantes aislantes', cant: 4, precio: 12.5 }, { nombre: 'Botas', cant: 2, precio: 30 }], mejora: 'Señalizar el cuadro eléctrico' },
  F7: { ods: 7, porque: 'Mi chip gasta menos energía y ayuda a una energía limpia.', correo: 'Hola equipo:\nSomos ChipVerde.\nAna, prepara el stand para el viernes.\nGracias.' } });
// Modelo definitivo del E5 (E5-MODEL.md): textos en evid.E5[campo].t y el resto en mini.E5.spin (v: 2).
const spinV2 = (logo, img) => ({ spin: { v: 2, pasos: Object.fromEntries(['ref', 'producto', 'spinoff', 'organizacion', 'tecnologia', 'seguridad', 'ods'].map((k) => [k, { ok: true, ms: Date.now(), intentos: 1 }])),
  img: { logo, producto: img }, mejoras: ['consumo', 'precio'], org: { tipo: 'lineal', n: 4, pos: { dir: [50, 8], d1: [15, 62], d2: [50, 62], d3: [85, 62] }, fl: [{ de: 'dir', a: 'd1' }, { de: 'dir', a: 'd2' }, { de: 'dir', a: 'd3' }] },
  tec: ['nube', 'ciber'], esquema: { s1: 'cliente', s2: 'internet', s3: 'servidor' }, segDep: ['d1', 'd2', 'd3'], epi: [{ u: 4, p: 12.5 }, { u: 2, p: 30 }], ods: 7 } });
const textosV2 = () => Object.fromEntries(Object.entries({ ref_nombre: 'Nvidia', ref_hace: 'Diseña chips gráficos e IA', ref_producto: 'Jetson Nano', emp_nombre: 'ChipVerde', emp_eslogan: 'IA que gasta poco',
  prod_base: 'Jetson Nano', mej_consumo: 'gasta la mitad de energía', mej_precio: 'cuesta menos', prod_nombre: 'Verde Nano', prod_precio: '89',
  spin_que: 'Una empresa nueva que nace de otra más grande', spin_dif: 'Somos pequeños y solo hacemos chips verdes', spin_v1: 'Apoyo de la empresa madre', spin_v2: 'Clientes desde el principio', spin_i1: 'Poco dinero al empezar', spin_i2: 'Mucho riesgo',
  org_porque: 'Hay una dirección que decide y cada departamento tiene su jefe.', org_dir_n: 'Dirección', org_dir_h: 'Decide y organiza', org_d1_n: 'Técnico', org_d1_h: 'Diseña los chips', org_d2_n: 'Ventas', org_d2_h: 'Vende a las tiendas', org_d3_n: 'Soporte', org_d3_h: 'Ayuda a los clientes',
  tec_nube: 'guardar los diseños', tec_ciber: 'proteger los datos', comp1_nombre: 'Intel', comp1_mejor: 'gastamos menos energía',
  seg_empresa: 'Formar y dar los EPI', seg_trabajador: 'Usar los EPI y avisar', seg_1_riesgo: 'Eléctrico', seg_1_colectiva: 'Diferencial', seg_1_epi: 'Guantes aislantes', seg_2_riesgo: 'Cargas', seg_2_colectiva: 'Carretilla', seg_2_epi: 'Botas', seg_3_riesgo: 'Pantallas', seg_3_colectiva: 'Buena luz', seg_3_epi: 'Gafas de pantalla', seg_mejora: 'Señalizar el cuadro eléctrico',
  epi_1_n: 'Guantes aislantes', epi_2_n: 'Botas', ods_porque: 'Mi chip gasta menos energía y ayuda a una energía limpia.', correo_asunto: 'Stand del viernes', correo_equipo: 'Hola equipo:\nSomos ChipVerde.\nAna, prepara el stand para el viernes.\nGracias.' }).map(([k, t]) => [k, { t }]));
const estado = (al, numero, f, extra = {}) => ({ v: 1, escena: 'E5', pos: {}, inv: [], energia: 90, llamada: null, sencillo: true,
  mini: { E3: { hallados: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 }, fallos: 2 }, E4: { cuadranteOk: true, facturaOk: true, facFallos: 1 }, E5: { ficha: f, pasos: Object.fromEntries(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'].map((k) => [k, { ok: true }])) } },
  evid: { E3: { mejora: { t: 'Pondria canaletas para los cables y una regleta nueva.' } }, E5: {} }, log: { intro: 1, inicio: Date.now() - 3 * 864e5, actMs: Date.now(), puertas: {}, repN: { E2: 1 } }, ...extra });

try {
// ============================================================ PROFESOR: grupo y PIN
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
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 20000 });
await P.pg.fill('#escpP1', '482100'); await P.pg.fill('#escpP2', '482100'); await P.pg.locator('[data-p="fijarPin"]').click();
await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });
// E5 abierta para la clase (sesión del viernes)
const e5 = P.pg.locator('[data-p="sesion:E5:abrir"]'); if (await e5.count()) await e5.click(); await P.pg.waitForTimeout(800);
ok('Profesor: grupo, PIN y E5 abierta para la clase', !!G.codigo && (await P.pg.locator('[data-p="sesion:E5:cerrar"]').count()) === 1);

// ============================================================ ALUMNOS: entran y se siembra su estado con el E5 hecho (escrito por ellos mismos, reglas reales)
const entra = async (num, pin, viewport) => { const W = await contexto('alumno' + num, viewport); await W.pg.goto(BASE + '#asig/proy2'); await loginAlumno(W.pg, G.codigo, num, pin); await W.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 }); W.al = await W.pg.evaluate(() => window.PORTAL.escape.yo()); return W; };
const A7 = await entra(7, '258000'); const A8 = await entra(8, '135700', { width: 390, height: 844 }); const A9 = await entra(9, '246800');
const imgs = await A7.pg.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#DE0714'; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 48, 26, 0, 7); x.fill(); const logo = c.toDataURL('image/png'); x.fillStyle = '#506C88'; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.fillRect(24, 24, 48, 48); return { logo, img: c.toDataURL('image/png') }; });
const F7 = ficha(imgs.logo, imgs.img); const F9 = { ...ficha(imgs.logo, imgs.img), F1: { ...F7.F1, nombre: 'ReciclaPC', empresaRef: 'HP' }, F7: { ...F7.F7, ods: 12 } };
// El nº 7 usa el modelo definitivo del E5 (spin v2); el nº 9, la ficha provisional: el adaptador lee los dos.
const est7 = estado(A7.al, 7, F7); est7.mini.E5 = spinV2(imgs.logo, imgs.img); est7.evid.E5 = textosV2();
await A7.pg.evaluate((s) => window.PORTAL.escape.guardar(s), est7);
const hist9 = {}; for (const [e, t] of Object.entries(FRASES)) hist9['fin_' + e] = { t }; hist9.fin_concl = { t: CONCL };
await A9.pg.evaluate((s) => window.PORTAL.escape.guardar(s), estado(A9.al, 9, F9, { llamada: { esc: 'H', ms: Date.now() }, evid: { E5: hist9 }, mini: { ...estado('', 9, F9).mini, final: { estrellas: { E1: 4, E2: 3, E3: 5, E4: 4, E5: 5 }, informe: { ms: Date.now(), n: 1 } } } }));
for (const al of [A7.al, A9.al]) for (const e of ['E1', 'E2', 'E3', 'E4', 'E5']) await P.pg.evaluate(([a, x]) => window.PORTAL.escape.abrirPuerta(a, x), [al, e]);
ok('Semilla: estados guardados por los alumnos y puertas E1–E5 abiertas por el profesor', !!(await leer(`escape/${A7.al}`)).fields?.mini && !!(await leer(`escapeAbre/${A9.al}_E5`)).fields);

// ============================================================ H · «Mi historia» (alumno 7, ordenador)
const pg = A7.pg;
await pg.goto(BASE + '#asig/proy2/actividades/escape/E5'); await pg.waitForSelector('#escRoot .esc-lado, #escRoot .esc-caja', { timeout: 30000 }); await pg.waitForTimeout(1200);
if (!(await pg.locator('#escModal').isHidden())) await pg.keyboard.press('Escape');
await pg.locator('[data-e="usar:puerta"]').first().click(); await pg.waitForSelector('#escModal .fin-h', { timeout: 10000 });
const h0 = await mtxt(pg); await foto(pg, 'final_H_1_camino.png', '#escModal .esc-mcaja');
ok('H1: línea del tiempo automática con fechas, escenas, E3/E4 y repeticiones', /Tu camino/.test(h0) && /6\/6 peligros/.test(h0) && /Cuadrante correcto/.test(h0) && /repetiste 1/.test(h0) && (await pg.locator('#escModal .fin-lt li.hecho').count()) >= 6, h0.replace(/\s+/g, ' ').slice(0, 300));
await md(pg, 'hsig'); ok('H2: primera escena pide la frase', /E1 · Mi habitación/.test(await mtxt(pg)));
await md(pg, 'hsig'); ok('A3/H2: no avanza sin escribir (dice qué falta)', /Termina tu frase/.test(await mtxt(pg)) && /E1 · Mi habitación/.test(await mtxt(pg)));
// pegar bloqueado
const pegado = await pg.evaluate(() => { const t = document.querySelector('#escC_fin_E1'); const dt = new DataTransfer(); dt.setData('text/plain', 'TEXTO PEGADO DE INTERNET'); const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); t.dispatchEvent(ev); return { bloqueado: ev.defaultPrevented, valor: t.value }; });
await pg.waitForTimeout(300);
ok('H2/A5: pegar texto está bloqueado y avisa', pegado.bloqueado && !pegado.valor && await pg.locator('#escModal [data-aviso="fin_E1"]').isVisible());
for (const [i, e] of ['E1', 'E2', 'E3', 'E4', 'E5'].entries()) {
  if (i) await md(pg, 'hsig');
  await escribe(pg, `#escC_fin_${e}`, FRASES[e]); await md(pg, `hestr:${e}:${5 - (i % 3)}`);
  if (i === 0) await foto(pg, 'final_H_2_frase.png', '#escModal .esc-mcaja');
}
await md(pg, 'hsig'); ok('H3: pantalla de conclusión', /Tu conclusión/.test(await mtxt(pg)));
await escribe(pg, '#escC_fin_concl', 'He aprendido mucho. ');
await md(pg, 'hsig'); ok('H3: conclusión corta rechazada (mín. 4 líneas)', /Termina tu conclusión/.test(await mtxt(pg)));
await pg.locator('#escC_fin_concl').fill(''); await escribe(pg, '#escC_fin_concl', CONCL);
await foto(pg, 'final_H_3_conclusion.png', '#escModal .esc-mcaja');
await md(pg, 'hsig'); const h7 = await mtxt(pg);
ok('H4/H5: con todo hecho, pantalla del informe (aún sin guardián)', /Tu informe/.test(h7) && /Genera tu informe/.test(h7) && !/Llamar al guardián/.test(h7), h7.replace(/\s+/g, ' ').slice(0, 200));
const [pop] = await Promise.all([A7.ctx.waitForEvent('page'), md(pg, 'hinforme')]);
await pop.waitForLoadState(); await pop.waitForTimeout(900);
await pop.pdf({ path: OUT + 'final_H_informe.pdf', format: 'A4', printBackground: true });
const pags = pdfPaginas('final_H_informe.pdf'); pdfAPng('final_H_informe.pdf', 'final_H_informe_pag', 4);
const ptxt = await pop.locator('body').innerText();
ok('H5: «Generar mi informe» → PDF con portada, línea del tiempo, resumen, ficha del E5 (7 pasos, organigrama y esquema) y conclusión', pags >= 4 && /ChipVerde/.test(ptxt) && /Línea del tiempo/.test(ptxt) && /Resumen por escenario/.test(ptxt) && (await pop.locator('[data-paso]').count()) === 7 && (await pop.locator('svg[aria-label^="Organigrama"]').count()) >= 1 && (await pop.locator('svg[aria-label="Esquema del cliente al servidor"]').count()) >= 1 && /Conclusión/.test(ptxt) && (await pop.locator('img.fin-logo').count()) >= 1, `${pags} páginas; impreso=${await pop.evaluate(() => window.__impreso || 0)}`);
await pop.close();
await pg.waitForTimeout(1800);
const s7 = await leer(`escape/${A7.al}`); const fin7 = s7.fields?.mini?.mapValue?.fields?.final?.mapValue?.fields;
ok('H5: el informe queda guardado como evidencia (datos + fecha en la nube)', !!fin7?.informe && !!s7.fields?.evid?.mapValue?.fields?.E5?.mapValue?.fields?.fin_concl);
// H6: guardián
await md(pg, 'hllamar'); ok('H6: llamar al guardián pide el PIN', (await pg.locator('#finPin').count()) === 1);
await pg.fill('#finPin', '111100'); await md(pg, 'hpin'); await pg.waitForTimeout(800);
ok('H6: PIN incorrecto no abre', /PIN incorrecto/.test(await mtxt(pg)) && !(await leer(`escapeAbre/${A7.al}_H`)).fields);
await pg.fill('#finPin', '482100'); await md(pg, 'hpin'); await pg.waitForSelector('#escModal .fin-fin', { timeout: 10000 });
await foto(pg, 'final_H_4_terminada.png', '#escModal .esc-mcaja');
ok('H6: con el PIN del profesor la actividad termina', /Actividad terminada/.test(await mtxt(pg)) && !!(await leer(`escapeAbre/${A7.al}_H`)).fields);
await pg.keyboard.press('Escape');

// ============================================================ H6 desde el panel (alumno 9 llama al guardián)
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpFinal table', { timeout: 20000 });
await P.pg.waitForSelector(`#escpTabla [data-p="abrir:${A9.al}:H"]`, { timeout: 15000 });
ok('Panel: la llamada de «Mi historia» sale en la cola (H)', /Llama \(H\)/.test(await P.pg.locator('#escpTabla').innerText()));
await P.pg.locator(`#escpTabla tr[data-p="ver:${A9.al}"] td`).first().click(); await P.pg.waitForSelector('#escpDet:not([hidden]) [data-p^="abrir:"]', { timeout: 8000 });
ok('Panel: el detalle muestra sus frases, estrellas y conclusión', /Mi historia/.test(await P.pg.locator('#escpDet').innerText()) && /aprendido/.test(await P.pg.locator('#escpDet').innerText()));
await P.pg.locator(`#escpDet [data-p="abrir:${A9.al}:H"]`).click(); await P.pg.waitForTimeout(1500);
ok('H6: el profesor valida desde el panel', !!(await leer(`escapeAbre/${A9.al}_H`)).fields && /Validada/.test(await P.pg.locator('#escpFinal').innerText()));

// ============================================================ G · Modo escaparate y votación
await A8.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A8.pg.waitForSelector('#escRoot .esc-caja, #escModal:not([hidden])', { timeout: 30000 }); await A8.pg.waitForTimeout(1500);
for (let i = 0; i < 4 && await A8.pg.locator('#escModal [data-e="introsig"]').count(); i++) await md(A8.pg, 'introsig');
if (await A8.pg.locator('#escModal [data-e="introfin"]').count()) await md(A8.pg, 'introfin');
ok('G3: sin escaparate activo no hay botón de votar', (await A8.pg.locator('#finVBtn').count()) === 0);
await pg.goto(BASE + '#asig/proy2/actividades/escape/E5'); await pg.waitForTimeout(1500);
await P.pg.setViewportSize({ width: 1920, height: 1080 });
await P.pg.locator('#escpFinal [data-f="escap"]').click(); await P.pg.waitForSelector('#finEscap .fin-local', { timeout: 8000 });
await P.pg.selectOption('#finEsel', A7.al); await P.pg.waitForTimeout(400);
const et = await P.pg.locator('#finEscap').innerText();
ok('G2: escaparate a pantalla completa con local, nombre, logo, producto, organigrama, tecnologías y ODS', /ChipVerde/.test(et) && /Verde Nano/.test(et) && /Servicios en la nube/.test(et) && /Energía limpia/.test(et) && (await P.pg.locator('#finEscap svg[aria-label^="Organigrama"]').count()) === 1 && (await P.pg.locator('#finEscap .fin-mueble.ok').count()) === 7 && (await P.pg.locator('#finEscap img.fin-logo').count()) >= 1);
await P.pg.locator('#finEscap [data-f="abrirV"]').click(); await P.pg.waitForSelector('#finEscap [data-f="cerrarV"]', { timeout: 8000 });
await A8.pg.waitForSelector('#finVBtn', { timeout: 10000 }); await pg.waitForTimeout(800);
ok('G3: al abrir la votación, el compañero ve «Votar» y el presentado no (no se vota a sí mismo)', /Votar a nº 07/.test(await A8.pg.locator('#finVBtn').innerText()) && (await pg.locator('#finVBtn').count()) === 0);
await A8.pg.locator('#finVBtn').tap(); await A8.pg.waitForSelector('#finVoto', { timeout: 8000 });
await A8.pg.locator('#escModal [data-e="venviar"]').tap(); await A8.pg.waitForTimeout(300);
ok('G3: sin elegir ODS no envía', /Elige un ODS/.test(await mtxt(A8.pg)));
await A8.pg.locator('#escModal [data-e="vods:7"]').tap(); await escribe(A8.pg, '#finCom', 'Me gusta que gaste poca energia');
await foto(A8.pg, 'final_G_voto_movil.png');
await A8.pg.locator('#escModal [data-e="venviar"]').tap(); await A8.pg.waitForTimeout(1500);
const v8 = await leer(`escapeVoto/${A7.al}__${A8.al}`);
ok('G3: el voto (ODS 7 + comentario) se guarda en la ficha del presentado', v8.fields?.ods?.integerValue === '7' && /energia/.test(v8.fields?.com?.stringValue || '') && v8.fields?.a?.stringValue === A7.al);
await P.pg.waitForFunction(() => /Me gusta que gaste/.test(document.querySelector('#finEvotos')?.innerText || ''), null, { timeout: 10000 }).catch(() => {});
await foto(P.pg, 'final_G_escaparate.png');
ok('G2/G3: el escaparate muestra los votos en directo', /Me gusta que gaste/.test(await P.pg.locator('#finEvotos').innerText()) && (await P.pg.locator('#finEvotos .fin-barra').count()) === 1);
await P.pg.locator('#finEscap [data-f="cerrarV"]').click(); await A8.pg.waitForTimeout(2000);
ok('G3: al cerrar la votación desaparece el botón', (await A8.pg.locator('#finVBtn').count()) === 0);
await P.pg.locator('#finEscap [data-f="salir"]').click(); await P.pg.waitForTimeout(400); await P.pg.setViewportSize({ width: 1440, height: 900 });
ok('G1: en el flujo final no se pide archivo ni enlace de Canva/Slides', !/Canva|Slides|Google Presentaciones/i.test(h0 + h7 + ptxt + et));

// ============================================================ I5 · rúbrica por criterios
await P.pg.locator(`#escpFinal [data-f="rub:${A7.al}"]`).click(); await P.pg.waitForSelector('#finDet:not([hidden]) .fin-rub', { timeout: 8000 });
const rt = await P.pg.locator('#finDet').innerText();
ok('I5: los 12 criterios + autoría, sin CV, carta, ofertas, factura ni cuadrante', ['1.d', '1.g', '3.a', '3.b', '3.c', '3.d', '3.e', '4.a', '4.b', '4.c', '4.d', '5.c'].every((c) => rt.includes(c)) && /Autoría/.test(rt) && !/Carta|Oferta|Factura|Cuadrante|\bCV\b/.test(rt.replace(/CV, carta, ofertas, factura y cuadrante no cuentan/, '')));
await P.pg.locator('#finDet [data-f="ev:3.d:0"]').click(); await P.pg.waitForTimeout(300);
ok('I5: cada criterio enlaza a su evidencia (3.d → organigrama del E5)', (await P.pg.locator('#finEv [data-paso="F4"] svg[aria-label^="Organigrama"]').count()) === 1);
await P.pg.locator('#finDet [data-f="ev:4.a:0"]').click(); await P.pg.waitForTimeout(300);
ok('I5: 4.a → E3 (peligros y parte)', /6 de 6 peligros|canaletas/.test(await P.pg.locator('#finEv').innerText()));
await P.pg.locator('#finDet [data-f="ev:5.c:1"]').click(); await P.pg.waitForTimeout(300);
ok('I5: 5.c → votación de la clase', /Me gusta que gaste/.test(await P.pg.locator('#finEv').innerText()));
for (const [i, c] of ['1.d', '1.g', '3.a', '3.b', '3.c', '3.d', '3.e', '4.a', '4.b', '4.c', '4.d', '5.c'].entries()) await P.pg.locator(`#finDet [data-f="niv:${c}:${i % 2 ? 7.5 : 10}"]`).click();
await P.pg.setViewportSize({ width: 1440, height: 1500 }); await P.pg.locator('#finDet').scrollIntoViewIfNeeded(); await P.pg.evaluate(() => window.scrollBy(0, -90)); await foto(P.pg, 'final_I5_rubrica.png'); await P.pg.setViewportSize({ width: 1440, height: 900 });
const notaTxt = await P.pg.locator('#finDet .fin-nota').innerText();
ok('I5: nota = media de los criterios (8,75)', notaTxt === '8,75', notaTxt);
await P.pg.locator('#finDet [data-f="guardarR"]').click(); await P.pg.waitForTimeout(1200);
await P.pg.locator('#finDet [data-f="niv:1.d:5"]').click(); await P.pg.locator('#finDet [data-f="guardarR"]').click(); await P.pg.waitForTimeout(1200);
const rb = await leer(`escapeRubrica/${A7.al}`);
ok('I5: se guarda por criterios y cada guardado se añade al historial (no borra)', rb.fields?.crit?.mapValue?.fields?.['3.d'] && (rb.fields?.hist?.arrayValue?.values || []).length === 2, JSON.stringify(rb.fields?.nota));
// la prueba necesita «sin tarea»: se quita la tarea de prueba (datos del emulador) y se vuelve a asignar justo después
await fetch(`${REST}/items/escapeTarea`, { method: 'DELETE', headers: owner.headers }); await P.pg.waitForTimeout(2500);
await P.pg.locator('#finDet [data-f="cuaderno"]').click(); await P.pg.waitForTimeout(800);
ok('I5: sin tarea asignada, «Pasar al cuaderno» explica qué hacer y no escribe nada', /asigna antes el escape room/.test(await P.pg.locator('#finRMsg').innerText()));
await asignarEscape({ REST, owner });
// nota al cuaderno: crea si no hay; si ya hay, no la toca
const r1 = await P.pg.evaluate((al) => window.PORTAL.escapeFinal.notaCuaderno('itemPrueba', al, 8.33, 'Rúbrica'), A7.al);
const r2 = await P.pg.evaluate((al) => window.PORTAL.escapeFinal.notaCuaderno('itemPrueba', al, 2, 'otra'), A7.al);
const nt = await leer(`notas/itemPrueba_${A7.al}`);
ok('I5: la nota pasa al cuaderno sin publicar y nunca sobrescribe una nota existente', r1.ok && r2.ya === 8.33 && nt.fields?.nota?.doubleValue === 8.33 && nt.fields?.publicada?.booleanValue === false);

// ============================================================ I6 · evidencias en PDF
const [pp] = await Promise.all([P.ctx.waitForEvent('page'), P.pg.locator(`#finDet [data-f="pdf:${A7.al}"]`).click()]);
await pp.waitForLoadState(); await pp.waitForTimeout(900); await pp.pdf({ path: OUT + 'final_I6_evidencias.pdf', format: 'A4', printBackground: true });
const pt = await pp.locator('body').innerText(); const pp6 = pdfPaginas('final_I6_evidencias.pdf'); pdfAPng('final_I6_evidencias.pdf', 'final_I6_evidencias_pag', 7);
ok('I6: PDF de evidencias del alumno (textos, ficha, votos y rúbrica)', pp6 >= 5 && /Todos sus textos/.test(pt) && /Rúbrica por criterios/.test(pt) && /Me gusta que gaste/.test(pt) && /ChipVerde/.test(pt), `${pp6} páginas`);
await pp.close();
const [pg2] = await Promise.all([P.ctx.waitForEvent('page'), P.pg.locator('#escpFinal [data-f="pdfTodos"]').click()]);
await pg2.waitForLoadState(); await pg2.waitForTimeout(600);
ok('I6: PDF de todo el grupo (un informe por alumno)', (await pg2.locator('.inf-portada').count()) >= 2); await pg2.close();
const s7b = await leer(`escape/${A7.al}`);
ok('Nada borrado: el estado del alumno conserva E3/E4/E5 y su historia', !!s7b.fields?.mini?.mapValue?.fields?.E5 && !!s7b.fields?.mini?.mapValue?.fields?.E3 && !!s7b.fields?.evid?.mapValue?.fields?.E5?.mapValue?.fields?.fin_E3);
} catch (e) { ok('Excepción', false, e.stack); }
ok('Sin errores de JavaScript', !errores.length, errores.slice(0, 6).join(' | '));
writeFileSync(OUT + 'resultado.txt', `${n - fallos}/${n}\n`);
console.log(`\n${n - fallos}/${n} OK`); await b.close(); process.exit(fallos ? 1 : 0);
