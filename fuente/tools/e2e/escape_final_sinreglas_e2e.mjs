// E2E «sin las reglas nuevas» (run_escape_final_sinreglas.sh): el firestore.rules ANTERIOR (sin escapeVivo/Voto/Rubrica ni puerta H).
// Comprueba que nadie se rompe: el alumno guarda todo, el profesor ve un aviso y el escaparate sigue proyectando. Datos de prueba.
// (cabecera original:)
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

const dialogos = [];
try {
const P = await contexto('profesor', { width: 1440, height: 900 });
P.pg.on('dialog', (d) => { dialogos.push(d.message()); d.accept().catch(() => {}); });
await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
await P.pg.check('#apCursoForm [name=asig][value=proy2]'); await P.pg.click('#apCursoForm button[type=submit]');
await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
await P.pg.goto(BASE + '#panel/grupos');
await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB vieja'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12');
for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'proy2') !== (await cb.isChecked())) await cb.click(); }
await P.pg.click('#pnGrupoForm button[type=submit]');
await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find((x) => x.querySelector('h3').textContent === '2º CFGB vieja'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
await asignarEscape({ REST, owner }); // el escape room solo se abre si el profesor lo ha asignado como tarea
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 20000 });
await P.pg.fill('#escpP1', '482100'); await P.pg.fill('#escpP2', '482100'); await P.pg.locator('[data-p="fijarPin"]').click();
await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });
const e5 = P.pg.locator('[data-p="sesion:E5:abrir"]'); if (await e5.count()) await e5.click(); await P.pg.waitForTimeout(800);
ok('Con las reglas anteriores: el profesor crea grupo, pone el PIN y abre E5', !!G.codigo && (await P.pg.locator('[data-p="sesion:E5:cerrar"]').count()) === 1);

const A7 = await contexto('alumno7'); await A7.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A7.pg, G.codigo, 7, '258000'); await A7.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
A7.al = await A7.pg.evaluate(() => window.PORTAL.escape.yo());
const imgs = await A7.pg.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#DE0714'; x.fillRect(0, 0, 96, 96); return { logo: c.toDataURL('image/png'), img: c.toDataURL('image/png') }; });
const hist = {}; for (const [e, t] of Object.entries(FRASES)) hist['fin_' + e] = { t }; hist.fin_concl = { t: CONCL };
const est = estado(A7.al, 7, null); est.mini.E5 = spinV2(imgs.logo, imgs.img); est.evid.E5 = { ...textosV2(), ...hist }; est.mini.final = { estrellas: { E1: 4, E2: 3, E3: 5, E4: 4, E5: 5 }, informe: { ms: Date.now(), n: 1 } };
await A7.pg.evaluate((s) => window.PORTAL.escape.guardar(s), est);
for (const e of ['E1', 'E2', 'E3', 'E4', 'E5']) await P.pg.evaluate(([a, x]) => window.PORTAL.escape.abrirPuerta(a, x), [A7.al, e]);
ok('Alumno: guarda su estado completo (E5 spin v2, Mi historia) con las reglas anteriores', !!(await leer(`escape/${A7.al}`)).fields?.mini?.mapValue?.fields?.final);

// Mi historia: llamar al guardián sin reglas nuevas -> mensaje claro, sin llamada «H» en la nube, y lo demás se sigue guardando
const pg = A7.pg;
await pg.goto(BASE + '#asig/proy2/actividades/escape/E5'); await pg.waitForSelector('#escRoot .esc-lado, #escRoot .esc-caja', { timeout: 30000 }); await pg.waitForTimeout(1200);
if (!(await pg.locator('#escModal').isHidden())) await pg.keyboard.press('Escape');
await pg.locator('[data-e="usar:puerta"]').first().click(); await pg.waitForSelector('#escModal .fin-h', { timeout: 10000 });
await md(pg, 'hir:7'); await pg.waitForTimeout(300);
ok('Mi historia: con todo escrito sale el informe y el botón del guardián', /Llamar al guardián/.test(await mtxt(pg)), (await mtxt(pg)).replace(/\s+/g, ' ').slice(0, 160));
await md(pg, 'hllamar'); await pg.waitForTimeout(2500);
const tx = await mtxt(pg); await foto(pg, 'sinreglas_H_llamar.png', '#escModal .esc-mcaja');
ok('Sin reglas nuevas: «Llamar al guardián» no rompe y explica qué hacer', /todavía no puede validar desde la web/.test(tx) && !/viene\./.test(tx), tx.replace(/\s+/g, ' ').slice(0, 220));
const d1 = await leer(`escape/${A7.al}`);
ok('Sin reglas nuevas: la nube no guarda la llamada «H» pero conserva todo (E5, historia, estrellas)', !d1.fields?.llamada?.mapValue?.fields?.esc && !!d1.fields?.mini?.mapValue?.fields?.final && !!d1.fields?.evid?.mapValue?.fields?.E5?.mapValue?.fields?.fin_concl && !!d1.fields?.mini?.mapValue?.fields?.E5?.mapValue?.fields?.spin);
await md(pg, 'hatras'); await md(pg, 'hir:1'); await md(pg, 'hestr:E1:2'); await pg.waitForTimeout(3500);
const d2 = await leer(`escape/${A7.al}`);
ok('Sin reglas nuevas: un cambio posterior (estrellas) sigue guardándose en la nube', d2.fields?.mini?.mapValue?.fields?.final?.mapValue?.fields?.estrellas?.mapValue?.fields?.E1?.integerValue === '2', JSON.stringify(d2.fields?.mini?.mapValue?.fields?.final?.mapValue?.fields?.estrellas?.mapValue?.fields?.E1));
ok('Sin reglas nuevas: el alumno no ve botón de votar', (await pg.locator('#finVBtn').count()) === 0);

// Profesor: aviso y escaparate
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpFinal', { timeout: 20000 }); await P.pg.waitForTimeout(2500);
const ft = await P.pg.locator('#escpFinal').innerText(); await foto(P.pg, 'sinreglas_panel_aviso.png', '#escpFinal');
ok('Profesor: el panel final avisa de que faltan las reglas nuevas', /Faltan las reglas nuevas/.test(ft), ft.replace(/\s+/g, ' ').slice(0, 200));
ok('Profesor: el resto del panel (sesiones, PIN, tabla) sigue funcionando', (await P.pg.locator('#escpTabla').innerText()).length > 5 && (await P.pg.locator('[data-p="sesion:E5:cerrar"]').count()) === 1);
await P.pg.locator('#escpFinal [data-f="escap"]').click(); await P.pg.waitForSelector('#finEscap .fin-egrid', { timeout: 15000 }); await P.pg.waitForTimeout(800);
await foto(P.pg, 'sinreglas_escaparate.png');
const et = await P.pg.locator('#finEscap').innerText();
ok('Escaparate: sigue proyectando la ficha (nombre, ODS) y avisa en la zona de votos', /ChipVerde/.test(et) && /Faltan las reglas nuevas/.test(et), et.replace(/\s+/g, ' ').slice(0, 160));
await P.pg.locator('#finEscap [data-f="abrirV"]').click(); await P.pg.waitForTimeout(1500);
ok('Escaparate: «Abrir votación» sin reglas explica el motivo (sin romper)', dialogos.some((m) => /Faltan las reglas nuevas/.test(m)), dialogos.join(' | ').slice(0, 160));
await P.pg.locator('#finEscap [data-f="salir"]').click(); await P.pg.waitForTimeout(500);
ok('Escaparate: se puede salir', (await P.pg.locator('#finEscap').count()) === 0);
} catch (e) { ok('Excepción', false, e.stack); }
ok('Sin errores de JavaScript', !errores.length, errores.slice(0, 6).join(' | '));
writeFileSync(OUT + 'resultado.txt', `${n - fallos}/${n}\n`);
console.log(`\n${n - fallos}/${n} OK`); await b.close(); process.exit(fallos ? 1 : 0);
