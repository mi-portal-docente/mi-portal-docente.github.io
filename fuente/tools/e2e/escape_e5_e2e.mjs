// (cabecera copiada de escape_qa_e2e.mjs) QA del escape room como ALUMNO con los emuladores (Auth + Firestore, reglas reales):
// el profesor crea un grupo de Proyecto 2º CFGB y pone el PIN; el alumno entra con código + nº + PIN y juega
// E1→E5 (fallos y aciertos, pistas, pegar bloqueado, recargar a mitad, volver a escenas superadas, final);
// el profesor ve el progreso y los avisos y abre puertas. Móvil 390×844 táctil: dianas ≥44 px, sin solapes ni desbordes.
// Datos de prueba solamente (PIN 4821 de prueba). Lanzar con e2e/run_escape_qa.sh. Capturas en OUT (qa/).
import { chromium } from 'playwright-core';
import { asignarEscape } from './escape_tarea_semilla.mjs';
import { mkdirSync } from 'fs';
import * as TP from '../escape_textos_prueba.mjs';
import * as T5 from '../escape_e5_textos.mjs';
const OUT5 = (process.env.OUT5 || '/workspace/capturas-escape/e5/').replace(/\/?$/, '/'); mkdirSync(OUT5, { recursive: true });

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

// ============================================================ E5 «Mi propia empresa» (spin-off, bloque F) e I2 «Abrir escenario»
const TEC = Number(process.env.TECLEO || 8);
const esc5 = async (pg, id, t) => { const l = pg.locator('#escC_' + id); await l.scrollIntoViewIfNeeded(); await l.click(); await l.press('End'); await l.pressSequentially(t, { delay: TEC, timeout: 0 }); };
const presenta = async (pg) => { await pg.locator('#escModal [data-e="e5presentar"]').click(); await pg.waitForSelector('#escModal .e5-inv', { timeout: 8000 }); await pg.waitForTimeout(250); return { ok: (await pg.locator('#escModal .e5-inv.ok').count()) === 1, txt: await pg.locator('#escModal .e5-inv').innerText() }; };
// foto de la ventana entera (sin recortar el desplazamiento del modal)
const fotoLarga = async (pg, f) => {
  const vp = pg.viewportSize();
  const h = await pg.evaluate(() => { const c = document.querySelector('#escModal .esc-mcaja'); return c ? Math.ceil(c.scrollHeight / 0.9) + 90 : 0; });
  if (h > vp.height) { await pg.setViewportSize({ width: vp.width, height: Math.min(h, 6000) }); await pg.waitForTimeout(350); }
  await pg.screenshot({ path: OUT5 + f }); if (h > vp.height) { await pg.setViewportSize(vp); await pg.waitForTimeout(200); } };
const desborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
async function imagenPrueba(pg, w, h, texto) { // imagen grande inventada (degradados y ruido): se comprime en el navegador
  const b64 = await pg.evaluate(([w, h, texto]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#DE0714'); gr.addColorStop(1, '#506C88'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.3})`; g.fillRect(Math.random() * w, Math.random() * h, 6, 6); } g.fillStyle = '#fff'; g.font = `bold ${Math.round(h / 5)}px sans-serif`; g.fillText(texto, w * 0.1, h * 0.6); return c.toDataURL('image/png').split(',')[1]; }, [w, h, texto]);
  return { name: texto.toLowerCase() + '.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') };
}
async function arrastra(pg, sel, destX, destY) { const b = await pg.locator(sel).boundingBox(); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); await pg.mouse.move(b.x + b.width / 2 + 10, b.y + b.height / 2 + 4, { steps: 3 }); await pg.mouse.move(destX, destY, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(150); }
async function aOrg(pg, id, px, py) { const B = await pg.locator('#e5Org').boundingBox(); await arrastra(pg, `#e5Org [data-nodo="${id}"]`, B.x + (B.width * px) / 100, B.y + (B.height * py) / 100); }

// Juega el E5 entero (7 pasos). W = { pg, movil }, pre = prefijo de las capturas.
async function jugarE5(W, pre, AL) {
  const pg = W.pg; const ver = !W.movil; // en ordenador también se prueban los fallos
  await usar(W, 'inversor'); await pg.waitForSelector('#escModal .e5-plan', { timeout: 8000 });
  const hub = await mtxt(pg); ok(`${pre}: el inversor abre el plan de 7 pasos`, /El plan de tu empresa/.test(hub) && (await pg.locator('#escModal .e5-plan li').count()) === 7, hub.replace(/\s+/g, ' ').slice(0, 160));
  ok(`${pre}: F0 — sin forma jurídica, trámites, equilibrio, costes, inversión ni financiación`, !/jur[ií]dica|tr[aá]mites|equilibrio|costes fijos|inversi[oó]n inicial|financiaci/i.test(hub));
  await fotoLarga(pg, `${pre}_00_plan.png`);
  await pg.locator('#escModal [data-e="e5ir:ref"]').first().click(); await pg.waitForSelector('#escModal .e5[data-paso="ref"]');
  // ---- F1
  if (ver) {
    const r0 = await presenta(pg); ok(`${pre} F1: vacío → el inversor pone pegas concretas`, !r0.ok && /Empresa real de referencia/.test(r0.txt), r0.txt.replace(/\s+/g, ' ').slice(0, 160));
    await fotoLarga(pg, `${pre}_F1_pegas.png`);
    await pg.evaluate(() => { const t = document.querySelector('#escC_ref_hace'); t.focus(); const dt = new DataTransfer(); dt.setData('text/plain', 'Texto copiado de internet sobre la empresa. '.repeat(4)); t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
    await pg.waitForTimeout(200);
    ok(`${pre} F1 / K2: pegar en el E5 está bloqueado y avisa`, (await pg.inputValue('#escC_ref_hace')) === '' && /no se puede pegar/i.test(await pg.locator('[data-aviso="ref_hace"]').innerText()));
    await esc5(pg, 'ref_nombre', 'PC Estrecho'); const r1 = await presenta(pg); ok(`${pre} F1: una empresa inventada del juego no vale`, !r1.ok && /inventada/.test(r1.txt));
    await pg.locator('#escC_ref_nombre').fill('');
  }
  for (const id of ['ref_nombre', 'ref_hace', 'ref_producto', 'emp_nombre', 'emp_eslogan']) await esc5(pg, id, T5.E5[id]);
  await pg.locator('input[data-e5img="logo"]').setInputFiles(await imagenPrueba(pg, 1600, 1200, 'LOGO'));
  await pg.waitForSelector('#escModal .e5-prev img', { timeout: 10000 });
  const tam = await pg.evaluate(() => { const u = document.querySelector('#escModal .e5-prev img').src; return Math.floor((u.length - u.indexOf(',') - 1) * 3 / 4); });
  ok(`${pre} F1: el logo se sube y se reduce en el navegador (≤ 60 KB)`, tam > 0 && tam <= 60 * 1024, tam + ' bytes');
  await fotoLarga(pg, `${pre}_F1_marca.png`);
  let r = await presenta(pg); ok(`${pre} F1: completo → aprobado y mueble nuevo`, r.ok && /Cartel de la fachada/.test(await mtxt(pg)), r.txt.slice(0, 200));
  await pg.locator('#escModal [data-e="e5ir:producto"]').first().click(); await pg.waitForSelector('#escModal .e5[data-paso="producto"]');
  // ---- F2
  await esc5(pg, 'prod_base', T5.E5.prod_base);
  await pg.locator('#escModal [data-e="e5mej:consumo"]').click(); await pg.waitForSelector('#escC_mej_consumo');
  if (ver) { await esc5(pg, 'mej_consumo', T5.E5.mej_consumo); const r2 = await presenta(pg); ok(`${pre} F2: con 1 mejora no basta`, !r2.ok && /2 mejoras/.test(r2.txt)); }
  else await esc5(pg, 'mej_consumo', T5.E5.mej_consumo);
  await pg.locator('#escModal [data-e="e5mej:precio"]').click(); await pg.waitForSelector('#escC_mej_precio');
  await esc5(pg, 'mej_precio', T5.E5.mej_precio); await esc5(pg, 'prod_nombre', T5.E5.prod_nombre); await esc5(pg, 'prod_precio', T5.E5.prod_precio);
  await pg.locator('input[data-e5img="producto"]').setInputFiles(await imagenPrueba(pg, 900, 900, 'ECO')); await pg.waitForSelector('#escModal .e5-prev img', { timeout: 10000 });
  await fotoLarga(pg, `${pre}_F2_producto.png`);
  r = await presenta(pg); ok(`${pre} F2: producto con 2 mejoras, imagen y precio → aprobado`, r.ok, r.txt.slice(0, 200));
  await pg.locator('#escModal [data-e="e5ir:spinoff"]').first().click(); await pg.waitForSelector('#escModal .e5[data-paso="spinoff"]');
  // ---- F3
  if (ver) { await esc5(pg, 'spin_que', 'Spin-off: empresa nueva que nace de otra empresa (o de una universidad) para explotar una idea o producto nuevo.'); const r3 = await presenta(pg); ok(`${pre} F3: copiar la pista del socio se rechaza`, !r3.ok && /copiado/.test(r3.txt), r3.txt.slice(0, 200)); await pg.locator('#escC_spin_que').fill(''); }
  for (const id of ['spin_que', 'spin_dif', 'spin_v1', 'spin_v2', 'spin_i1', 'spin_i2']) await esc5(pg, id, T5.E5[id]);
  await fotoLarga(pg, `${pre}_F3_spinoff.png`);
  r = await presenta(pg); ok(`${pre} F3: spin-off explicada, 2 ventajas y 2 inconvenientes → aprobado`, r.ok, r.txt.slice(0, 200));
  if (ver) { // K2: guardado y recuperación a mitad del E5
    await pg.waitForTimeout(2600); await pg.reload(); await pg.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 30000 }); await pg.waitForTimeout(800);
    ok(`${pre} K2: al recargar sigue en el E5 con 3 de 7 aprobados`, /3\/7/.test(await objetivo(pg)) && /Mi propia empresa/.test(await pg.locator('.esc-mapa .act').innerText()), await objetivo(pg));
    const d = await estado(AL); ok(`${pre} K2: en Firestore están los pasos, los textos y las imágenes`, d.fields?.mini?.mapValue?.fields?.E5?.mapValue?.fields?.spin?.mapValue?.fields?.pasos?.mapValue?.fields?.spinoff != null && /VerdePad/.test(JSON.stringify(d.fields?.evid || {})) && /data:image\/(webp|jpeg)/.test(JSON.stringify(d.fields?.mini || {})));
    await usar(W, 'inversor'); await pg.waitForSelector('#escModal .e5-plan');
    ok(`${pre} K2: el plan muestra los 3 aprobados y sigue en el 4`, (await pg.locator('#escModal .e5-plan li.ok').count()) === 3 && (await pg.locator('#escModal .e5-plan li.on').innerText()).includes('organización'));
    await pg.locator('#escModal .e5-plan li.on [data-e="e5ir:organizacion"]').first().click();
  } else { await pg.locator('#escModal [data-e="e5ir:organizacion"]').first().click(); }
  await pg.waitForSelector('#escModal .e5[data-paso="organizacion"]');
  // ---- F4
  await pg.locator('#escModal [data-e="e5tipo:lineal"]').click(); await pg.waitForTimeout(150);
  await esc5(pg, 'org_porque', T5.E5.org_porque);
  for (const d of ['dir', 'd1', 'd2', 'd3', 'd4']) { await esc5(pg, `org_${d}_n`, T5.E5[`org_${d}_n`]); await esc5(pg, `org_${d}_h`, T5.E5[`org_${d}_h`]); }
  ok(`${pre} F4: la caja del organigrama toma el nombre escrito`, (await pg.locator('#e5Org [data-nodo="d1"]').innerText()).includes('Técnico'));
  if (ver) { const r4 = await presenta(pg); ok(`${pre} F4: con las cajas en la bandeja no vale`, !r4.ok && /bandeja/.test(r4.txt), r4.txt.slice(0, 200)); }
  await pg.locator('#e5Org').scrollIntoViewIfNeeded();
  await aOrg(pg, 'dir', 50, 14); for (const [d, x] of [['d1', 14], ['d2', 38], ['d3', 62], ['d4', 86]]) await aOrg(pg, d, x, 56);
  if (ver) { const r5 = await presenta(pg); ok(`${pre} F4: sin flechas no vale`, !r5.ok && /flecha|sueltos/.test(r5.txt), r5.txt.slice(0, 200)); await pg.locator('#e5Org').scrollIntoViewIfNeeded(); }
  await pg.locator('#escModal [data-e="e5unir"]').click(); await pg.waitForTimeout(200);
  for (const d of ['d1', 'd2', 'd3', 'd4']) { await pg.locator('#e5Org [data-nodo="dir"]').click(); await pg.locator(`#e5Org [data-nodo="${d}"]`).click(); await pg.waitForTimeout(80); }
  ok(`${pre} F4: 4 flechas dibujadas de la dirección a los departamentos`, (await pg.locator('#e5Fl line').count()) === 4);
  await fotoLarga(pg, `${pre}_F4_organigrama.png`);
  r = await presenta(pg); ok(`${pre} F4: organigrama lineal arrastrado y unido → aprobado`, r.ok, r.txt.slice(0, 200));
  await pg.locator('#escModal [data-e="e5ir:tecnologia"]').first().click(); await pg.waitForSelector('#escModal .e5[data-paso="tecnologia"]');
  // ---- F5
  await pg.locator('#escModal [data-e="e5tec:nube"]').click(); await pg.waitForSelector('#escC_tec_nube'); await pg.locator('#escModal [data-e="e5tec:ciber"]').click(); await pg.waitForSelector('#escC_tec_ciber');
  if (ver) { await pg.locator('#escModal [data-e="e5tec:ia"]').click(); ok(`${pre} F5: no deja elegir 3 tecnologías`, (await pg.locator('#escModal .e5-opt.on').count()) === 2); }
  await esc5(pg, 'tec_nube', T5.E5.tec_nube); await esc5(pg, 'tec_ciber', T5.E5.tec_ciber);
  await pg.locator('#e5Esq').scrollIntoViewIfNeeded();
  const hueco = async (k) => { const b = await pg.locator(`[data-e5hueco="${k}"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await arrastra(pg, '[data-e5pieza="cliente"]', ...(await hueco('s1')));
  ok(`${pre} F5: arrastrar una pieza al hueco la coloca`, /Ordenador del cliente/.test(await pg.locator('[data-e5hueco="s1"]').innerText()));
  if (ver) { await pg.locator('[data-e5pieza="impresora"]').click(); await pg.locator('[data-e5hueco="s2"]').click(); await pg.locator('[data-e5pieza="servidor"]').click(); await pg.locator('[data-e5hueco="s3"]').click();
    await esc5(pg, 'comp1_nombre', T5.E5.comp1_nombre); await esc5(pg, 'comp1_mejor', T5.E5.comp1_mejor);
    const r6 = await presenta(pg); ok(`${pre} F5: un señuelo en el camino se rechaza`, !r6.ok && /Impresora/.test(r6.txt), r6.txt.slice(0, 200)); await pg.locator('#e5Esq').scrollIntoViewIfNeeded(); }
  await pg.locator('[data-e5pieza="internet"]').click(); await pg.locator('[data-e5hueco="s2"]').click(); await pg.waitForTimeout(100);
  if (!ver) { await pg.locator('[data-e5pieza="servidor"]').click(); await pg.locator('[data-e5hueco="s3"]').click(); await esc5(pg, 'comp1_nombre', T5.E5.comp1_nombre); await esc5(pg, 'comp1_mejor', T5.E5.comp1_mejor); }
  ok(`${pre} F5: esquema cliente → Internet → servidor montado`, /Ordenador del cliente[\s\S]*Red \/ Internet[\s\S]*Nube \/ servidor/.test(await pg.locator('#e5Esq').innerText()));
  await fotoLarga(pg, `${pre}_F5_tecnologia.png`);
  r = await presenta(pg); ok(`${pre} F5: 2 tecnologías, esquema y competidor → aprobado`, r.ok, r.txt.slice(0, 200));
  await pg.locator('#escModal [data-e="e5ir:seguridad"]').first().click(); await pg.waitForSelector('#escModal .e5[data-paso="seguridad"]');
  // ---- F6
  await esc5(pg, 'seg_empresa', T5.E5.seg_empresa); await esc5(pg, 'seg_trabajador', T5.E5.seg_trabajador);
  for (const [k, d] of [[1, 'd1'], [2, 'd2'], [3, 'd3']]) { await pg.selectOption(`[data-e5dep="${k}"]`, d); for (const c of ['riesgo', 'colectiva', 'epi']) await esc5(pg, `seg_${k}_${c}`, T5.E5[`seg_${k}_${c}`]); }
  for (let i = 1; i <= 3; i++) { await esc5(pg, `epi_${i}_n`, T5.E5[`epi_${i}_n`]); await pg.locator(`[data-e5epi="${i}:u"]`).pressSequentially(T5.EPI[i - 1].u, { delay: 20 }); await pg.locator(`[data-e5epi="${i}:p"]`).pressSequentially(T5.EPI[i - 1].p, { delay: 20 }); }
  ok(`${pre} F6 / K2: la tabla de EPI suma sola (64,90 €)`, (await pg.locator('#e5Total').innerText()).trim() === '64,90 €', await pg.locator('#e5Total').innerText());
  await esc5(pg, 'seg_mejora', T5.E5.seg_mejora);
  if (ver) { await pg.locator('#escC_seg_2_epi').fill(''); await esc5(pg, 'seg_2_epi', 'Ventilación'); const r7 = await presenta(pg); ok(`${pre} F6: confundir EPI y protección colectiva se rechaza`, !r7.ok && /EPI lo lleva/.test(r7.txt), r7.txt.slice(0, 200)); await pg.locator('#escC_seg_2_epi').fill(''); await esc5(pg, 'seg_2_epi', T5.E5.seg_2_epi); }
  await fotoLarga(pg, `${pre}_F6_seguridad.png`);
  r = await presenta(pg); ok(`${pre} F6: empresa segura con 3 departamentos y tabla de EPI → aprobado`, r.ok, r.txt.slice(0, 200));
  await pg.locator('#escModal [data-e="e5ir:ods"]').first().click(); await pg.waitForSelector('#escModal .e5[data-paso="ods"]');
  // ---- F7
  ok(`${pre} F7: los 17 ODS con icono`, (await pg.locator('#escModal .e5-od').count()) === 17 && (await pg.locator('#escModal .e5-od svg').count()) === 17);
  await pg.locator('#escModal [data-e="e5ods:12"]').click(); await pg.waitForTimeout(150);
  ok(`${pre} F7: la frase dice «ODS n.º 12 porque…»`, /ODS n\.º 12 porque/.test(await pg.locator('#escModal .e5-pref').innerText()));
  await esc5(pg, 'ods_porque', T5.E5.ods_porque); await esc5(pg, 'correo_asunto', T5.E5.correo_asunto);
  if (ver) { await esc5(pg, 'correo_equipo', 'Hola equipo, bienvenidos. Un saludo.'); const r8 = await presenta(pg); ok(`${pre} F7: un correo flojo al equipo se rechaza`, !r8.ok && /Correo|correo/.test(r8.txt), r8.txt.slice(0, 200)); await pg.locator('#escC_correo_equipo').fill(''); }
  const L = T5.E5.correo_equipo.split('\n'); const ta = pg.locator('#escC_correo_equipo'); await ta.scrollIntoViewIfNeeded(); await ta.click();
  for (let i = 0; i < L.length; i++) { await ta.pressSequentially(L[i], { delay: TEC }); if (i < L.length - 1) await ta.press('Enter'); }
  await fotoLarga(pg, `${pre}_F7_ods_correo.png`);
  r = await presenta(pg); ok(`${pre} F7: ODS y correo al equipo → aprobado y plan completo`, r.ok && /Llamar al guardián/.test(await mtxt(pg)), r.txt.slice(0, 200));
  await pg.waitForTimeout(2600); { const d = await estado(AL); const sp = d.fields?.mini?.mapValue?.fields?.E5?.mapValue?.fields?.spin?.mapValue?.fields || {}; const fl = sp.org?.mapValue?.fields?.fl?.arrayValue?.values || [];
    ok(`${pre} K2: al final, en Firestore están los 7 pasos, las flechas del organigrama y la tabla de EPI`, sp.pasos?.mapValue?.fields?.ods?.mapValue?.fields?.ok?.booleanValue === true && fl.length >= 4 && (sp.epi?.arrayValue?.values || []).length >= 3, `flechas ${fl.length}`); }
  await cerrar(pg); await pg.waitForTimeout(500);
  ok(`${pre}: objetivo «Plan aprobado» y la puerta lista para el guardián`, /Plan aprobado|guardián/i.test(await objetivo(pg)), await objetivo(pg));
  await pg.screenshot({ path: OUT5 + `${pre}_local_amueblado.png` });
}

// ---------------- I2 en el panel: abrir E5 al nº 7 (sin haber superado nada)
await P.pg.locator('#escpSaltos').scrollIntoViewIfNeeded();
ok('I2: el panel tiene «Abrir escenario» para el grupo y para un alumno', (await P.pg.locator('#escpSaltos [data-p="saltoG:E5:poner"]').count()) === 1 && (await P.pg.locator('#escpSaltos [data-p="salto1"]').count()) === 1);
await P.pg.selectOption('#escpSaltoN', '7'); await P.pg.selectOption('#escpSaltoE', 'E5'); await P.pg.locator('[data-p="salto1"]').click();
await P.pg.waitForFunction(() => /Abierta E5 para el nº 07/.test(document.querySelector('#escpSaltoMsg')?.textContent || ''), null, { timeout: 15000 });
ok('I2: «Abrir escenario» E5 al nº 7 guardado', /Nº 07/.test(await P.pg.locator('#escpSaltos').innerText()));
await P.pg.locator('#escpSaltos').screenshot({ path: OUT5 + 'escritorio_I2_panel.png' });

// ---------------- A8: el nº 8 (sin salto) no puede entrar en E5 ni en E3 por URL
const A8 = await contexto('alumno8');
await A8.pg.goto(BASE + '#asig/proy2/actividades/escape/E5'); await loginAlumno(A8.pg, G.codigo, 8, '135700');
await A8.pg.waitForSelector('#escModal .esc-intro', { timeout: 30000 });
await A8.pg.evaluate(() => { location.hash = '#asig/proy2/actividades/escape/E5'; }); await A8.pg.waitForTimeout(1200);
await A8.pg.waitForSelector('.esc-mapa', { timeout: 20000 });
ok('A8 / K2: el nº 8 pide E5 por URL y se queda en E1', /\/escape\/E1$/.test(await A8.pg.evaluate(() => location.hash)) && /Mi habitación/.test(await A8.pg.locator('.esc-mapa .act').innerText()), await A8.pg.evaluate(() => location.hash));
await A8.pg.evaluate(() => { location.hash = '#asig/proy2/actividades/escape/E3'; }); await A8.pg.waitForTimeout(1500); await A8.pg.waitForSelector('.esc-mapa', { timeout: 20000 });
ok('A8 / K2: y tampoco entra en E3 por URL', /\/escape\/E1$/.test(await A8.pg.evaluate(() => location.hash)), await A8.pg.evaluate(() => location.hash));
const al8 = await A8.pg.evaluate(() => window.PORTAL.escape.yo());
await A8.ctx.close();

// ---------------- ALUMNO nº 7 (ordenador): entra directamente en E5
const A = await contexto('alumno7'); const pg = A.pg;
await pg.goto(BASE + '#asig/proy2/actividades/escape/E5'); await loginAlumno(pg, G.codigo, 7, '258000');
await pg.waitForSelector('#escModal .esc-intro', { timeout: 30000 });
await m(A, 'introsig'); await m(A, 'introsig'); await m(A, 'introfin'); await pg.waitForTimeout(300); if (await pg.locator('#escModal [data-e="tutofin"]').count()) await m(A, 'tutofin');
await pg.evaluate(() => { if (!/\/escape\/E5$/.test(location.hash)) location.hash = '#asig/proy2/actividades/escape/E5'; }); await pg.waitForTimeout(1200);
await pg.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 20000 });
const AL = await pg.evaluate(() => window.PORTAL.escape.yo());
const mapa7 = await pg.locator('.esc-mapa').innerText();
ok('I2: el nº 7 entra en E5 sin haber superado nada', /Mi propia empresa/.test(await pg.locator('.esc-mapa .act').innerText()) && /\/escape\/E5$/.test(await pg.evaluate(() => location.hash)), mapa7.replace(/\s+/g, ' '));
ok('I2: E1–E4 salen «No superada» (no se abre ninguna puerta)', (mapa7.match(/No superada/g) || []).length === 4, mapa7.replace(/\s+/g, ' '));
ok('E5: el objetivo es convencer al inversor (0/7)', /Convence al inversor \(0\/7\)/.test(await objetivo(pg)), await objetivo(pg));
await foto(pg, 'escritorio_E5_inicio.png'); await pg.screenshot({ path: OUT5 + 'escritorio_E5_local_vacio.png' });
await jugarE5(A, 'escritorio', AL);
// el profesor ve la ficha completa (con logo, organigrama, esquema y tabla) y el aviso de pegar
await P.pg.waitForSelector(`#escpTabla tr[data-p="ver:${AL}"]`, { timeout: 20000 });
await P.pg.locator(`#escpTabla tr[data-p="ver:${AL}"]`).click(); await P.pg.waitForTimeout(600);
await P.pg.waitForFunction(() => /64,90/.test(document.querySelector('#escpDet')?.innerText || ''), null, { timeout: 20000 }).catch(() => {});
const det = await P.pg.locator('#escpDet').innerText();
const nSvg = await P.pg.locator('#escpDet .e5-svg-org').count(), nImg = await P.pg.locator('#escpDet img').count();
console.log('DIAG ficha', /VerdePad/.test(det), /64,90 €/.test(det), /ODS 12/.test(det), nSvg, nImg, det.length);
ok('Profesor: ve la ficha del E5 (empresa, organigrama, EPI 64,90 €, ODS 12) y lo escrito', /VerdePad/.test(det) && /64,90 €/.test(det) && /ODS 12/.test(det) && nSvg === 1 && nImg >= 2, det.replace(/\s+/g, ' ').slice(0, 200));
ok('Profesor: el aviso de pegar del E5 aparece', /pegar/i.test(det));
ok('I2: la tabla marca E1–E4 como «no superada» para el nº 7', (await P.pg.locator(`#escpTabla tr[data-p="ver:${AL}"] .escp-pu span.nos`).count()) === 4);
ok('I2: en la ficha del alumno se ve el botón de E5 activo', (await P.pg.locator('#escpDet [data-p^="saltoA:7:E5"][aria-pressed="true"]').count()) === 1);
{ const vp = P.pg.viewportSize(); await P.pg.setViewportSize({ width: vp.width, height: 2600 }); await P.pg.waitForTimeout(300); await P.pg.locator('#escpDet').screenshot({ path: OUT5 + 'escritorio_I2_ficha_profesor.png' }); await P.pg.setViewportSize(vp); }
await A.ctx.close();

// ---------------- I2 para todo el grupo y ALUMNO nº 9 en el móvil (390×844)
await P.pg.locator('#escpSaltos [data-p="saltoG:E5:poner"]').click();
await P.pg.waitForFunction(() => /Abierta E5 para todo/.test(document.querySelector('#escpSaltoMsg')?.textContent || ''), null, { timeout: 15000 });
ok('I2: «Abrir a todo el grupo» E5', (await P.pg.locator('#escpSaltos [data-p="saltoG:E5:quitar"]').count()) === 1);
const B = await contexto('alumno9', { width: 390, height: 844 }); const pm = B.pg;
await pm.goto(BASE + '#asig/proy2/actividades/escape/E5'); await loginAlumno(pm, G.codigo, 9, '246800');
await pm.waitForSelector('#escModal .esc-intro', { timeout: 30000 });
await m(B, 'introsig'); await m(B, 'introsig'); await m(B, 'introfin'); await pm.waitForTimeout(300); if (await pm.locator('#escModal [data-e="tutofin"]').count()) await m(B, 'tutofin');
await pm.evaluate(() => { if (!/\/escape\/E5$/.test(location.hash)) location.hash = '#asig/proy2/actividades/escape/E5'; }); await pm.waitForTimeout(1200);
await pm.waitForSelector('#escObjetivo .esc-obj-banda', { timeout: 20000 });
ok('I2 móvil: el nº 9 entra en E5 por el salto del grupo', /\/escape\/E5$/.test(await pm.evaluate(() => location.hash)));
const AL9 = await pm.evaluate(() => window.PORTAL.escape.yo());
await jugarE5(B, 'movil', AL9);
ok('Móvil: sin desborde horizontal', (await desborde(pm)) <= 1, String(await desborde(pm)));
await B.ctx.close();
// panel del profesor en el móvil (I2)
const PM = await contexto('profesor', { width: 390, height: 844 }); await PM.pg.goto(BASE); await loginGoogle(PM.pg, 'profe@test.es');
await PM.pg.waitForTimeout(3000); await PM.pg.goto(BASE + '#asig/proy2/actividades/escape'); await PM.pg.waitForSelector('#escpSaltos .escp-ses', { timeout: 30000 });
await PM.pg.locator('#escpSaltos').scrollIntoViewIfNeeded(); await PM.pg.locator('#escpSaltos').screenshot({ path: OUT5 + 'movil_I2_panel.png' });
ok('I2 móvil: el panel cabe en 390 px', (await desborde(PM.pg)) <= 1, String(await desborde(PM.pg)));
// quitar el salto del grupo no borra nada del nº 9
await PM.pg.locator('#escpSaltos [data-p="saltoG:E5:quitar"]').click(); await PM.pg.waitForTimeout(1500);
const d9 = await estado(AL9); ok('I2: quitar el salto no borra el trabajo del alumno', /VerdePad/.test(JSON.stringify(d9.fields?.evid || {})));
await PM.ctx.close();
} catch (e) { ok('El recorrido termina sin excepciones', false, e.message.split('\n').slice(0, 3).join(' ')); await globalThis.__pg?.screenshot({ path: OUT5 + 'zz_error.png' }).catch(() => {}); console.log('HASH', await globalThis.__pg?.evaluate(() => location.hash).catch(() => '')); }
ok('Sin errores en la consola', errores.length === 0, errores.slice(0, 4).join(' | '));
await b.close();
console.log(`\n${n - fallos}/${n} correctas`); process.exit(fallos ? 1 : 0);
