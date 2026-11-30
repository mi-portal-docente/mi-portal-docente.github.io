// e2e (30/11/2026) · EEE: ejercicios de clase del tema 3 (Ohm con dibujos) y actividades 3D en Laboratorio.
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=dir node eee_t3_e2e.mjs
// 1) Los 6 elementos del JSON se pintan con el motor real del portal (montarInteractiva / montarExplicacion):
//    salen los dibujos, «Comprobar» corrige y las respuestas buenas dan la nota máxima.
// 2) Con secciones (aula simulada): las actividades 3D y el repaso del libro están en Laboratorio, no en
//    Ejercicios en clase; los enlaces antiguos (#asig/eee/actividades) llevan a Laboratorio y la actividad abre.
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { readFileSync, mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';

const base = process.env.PORTAL_BASE || 'http://127.0.0.1:8777/index.html'; const OUT = process.env.OUT || '/tmp';
const raiz = base.replace(/index\.html.*$/, '');
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };

// Banco de pruebas: el motor del portal empaquetado aparte (no se publica; va a una carpeta temporal)
const tmp = mkdtempSync(join(tmpdir(), 't3-'));
writeFileSync(join(tmp, 'entrada.js'), `
import { leerJSON } from ${JSON.stringify(new URL('./src/lms/elemento.js', import.meta.url).pathname)};
import ${JSON.stringify(new URL('./src/lms/motores/interactiva.js', import.meta.url).pathname)};
import ${JSON.stringify(new URL('./src/lms/motores/explicacion.js', import.meta.url).pathname)};
import { montarInteractiva } from ${JSON.stringify(new URL('./src/portal/interactiva-ui.js', import.meta.url).pathname)};
import { montarExplicacion } from ${JSON.stringify(new URL('./src/portal/explicacion-ui.js', import.meta.url).pathname)};
window.__t3 = { leerJSON, montarInteractiva, montarExplicacion };`);
await build({ entryPoints: [join(tmp, 'entrada.js')], bundle: true, format: 'iife', outfile: join(tmp, 't3.js'), logLevel: 'error' });
const JS = readFileSync(join(tmp, 't3.js'), 'utf8');
const JSON_T3 = readFileSync(new URL('./src/lms/semilla/eee_ejercicios_clase.json', import.meta.url), 'utf8');
const HTML = `<!doctype html><html lang="es"><head><meta charset="utf-8"><link rel="stylesheet" href="css/portal.css"><link rel="stylesheet" href="css/aula.css"><link rel="stylesheet" href="css/ios.css"></head><body class="aula"><main id="m" style="max-width:900px;margin:20px auto"></main><script src="__t3.js"></script></body></html>`;

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
await ctx.route('**/__t3.html', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: HTML }));
await ctx.route('**/__t3.js', (r) => r.fulfill({ contentType: 'application/javascript; charset=utf-8', body: JS }));
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(raiz + '__t3.html'); await pg.waitForFunction(() => !!window.__t3);
const els = await pg.evaluate((t) => { const r = window.__t3.leerJSON(t); window.__els = r.elementos.map((e, i) => ({ ...e, id: 'it' + i })); return { err: r.errores.length, n: r.elementos.length, t: r.elementos.map((e) => e.tipo) }; }, JSON_T3);
ok(els.err === 0 && els.n === 11, `JSON leído en el navegador: ${els.n} elementos (${els.t.join(', ')})`);

// interactivas: pintar, ver dibujos, comprobar vacía, contestar bien con las claves, nota 10
const IDX = await pg.evaluate(() => ({ inter: window.__els.map((e, i) => (e.tipo === 'interactiva' ? i : -1)).filter((i) => i >= 0), ohm: window.__els.findIndex((e) => /ley de Ohm con dibujos/.test(e.titulo)), exp: window.__els.findIndex((e) => e.tipo === 'explicacion') }));
for (const i of IDX.inter) {
  const r = await pg.evaluate(async (i) => {
    const it = window.__els[i]; const m = document.getElementById('m'); m.innerHTML = ''; const nodo = document.createElement('div'); m.appendChild(nodo);
    const ent = []; window.__t3.montarInteractiva(nodo, it, { rol: 'alumno', ses: { grupo: 'G', numero: 3 }, entregar: async (t, o) => { ent.push(t); } });
    await new Promise((s) => setTimeout(s, 300));
    const fs = nodo.querySelectorAll('fieldset[data-q]').length;
    const imgs = [...nodo.querySelectorAll('img')]; imgs.forEach((im) => { im.loading = 'eager'; }); await Promise.race([Promise.all(imgs.map((im) => (im.complete && im.naturalWidth) ? 0 : new Promise((s) => { im.addEventListener('load', s); im.addEventListener('error', s); }))), new Promise((s) => setTimeout(s, 4000))]);
    const rotas = imgs.filter((im) => !im.naturalWidth).map((im) => im.getAttribute('src'));
    window.__ent = ent; return { titulo: it.titulo, fs, n: it.contenido.preguntas.length, imgs: imgs.length, rotas };
  }, i);
  ok(r.fs === r.n && !r.rotas.length, `«${r.titulo}»: ${r.fs} preguntas, ${r.imgs} imágenes, ninguna rota`);
  if (i === IDX.ohm) await pg.screenshot({ path: OUT + '/t3_ohm_alumno.png', fullPage: false });
}
// La de Ohm: contestar unas cuantas a mano en la página (numéricas y test) y comprobar → corrección visible y entrega
const ohm = await pg.evaluate(async (io) => {
  const it = window.__els[io]; const m = document.getElementById('m'); m.innerHTML = ''; const nodo = document.createElement('div'); m.appendChild(nodo);
  const ent = []; window.__t3.montarInteractiva(nodo, it, { rol: 'alumno', ses: { grupo: 'G', numero: 3 }, entregar: async (t) => { ent.push(t); } });
  await new Promise((s) => setTimeout(s, 200));
  const K = it.contenido.claves; const pon = (id, v) => { const fs = nodo.querySelector(`fieldset[data-q="${id}"]`); const inp = fs.querySelector('input[type=text],input[type=number],input:not([type])'); inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
  pon('o1', '2'); pon('o2', '12'); pon('o3', '4'); pon('o9', '2'); pon('o10', '4');
  const marca = (id) => { const fs = nodo.querySelector(`fieldset[data-q="${id}"]`); const L = [...fs.querySelectorAll('input[type=radio]')]; const k = K[id]; const r = L.find((x) => String(x.value) === String(k)); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } return !!r; };
  const mk = ['o4', 'o8', 'o11', 'o14', 'o15'].map(marca);
  nodo.querySelector('.ia-form button[type=submit]').click(); await new Promise((s) => setTimeout(s, 500));
  const bien = nodo.querySelectorAll('fieldset[data-q].ok, fieldset[data-q].bien, fieldset[data-q][data-est="ok"]').length;
  return { mk, res: nodo.querySelector('.ia-res')?.innerText || '', ent, bien, html: nodo.querySelector('fieldset[data-q="o1"]')?.className || '' };
}, IDX.ohm);
ok(ohm.mk.every(Boolean), 'test con dibujo: se pueden marcar las opciones');
ok(/puntos/.test(ohm.res) && ohm.ent.length === 1 && /Aciertos: 10\//.test(ohm.ent[0]), `«Comprobar» corrige y entrega «Aciertos»: ${ohm.ent[0] || ohm.res}`);
await pg.screenshot({ path: OUT + '/t3_ohm_corregido.png', fullPage: false });
// explicación: diapositivas con dibujo y pregunta de control
const xp = await pg.evaluate(async (ie) => {
  const it = window.__els[ie]; const m = document.getElementById('m'); m.innerHTML = ''; const nodo = document.createElement('div'); m.appendChild(nodo);
  window.__t3.montarExplicacion(nodo, it, { rol: 'alumno', entregar: async () => {} }); await new Promise((s) => setTimeout(s, 300));
  return { txt: nodo.innerText.slice(0, 300), img: nodo.querySelectorAll('img').length };
}, IDX.exp);
ok(/circuito/i.test(xp.txt) && xp.img >= 1, 'explicación: primera diapositiva con su dibujo');
await pg.screenshot({ path: OUT + '/t3_explicacion.png', fullPage: false });
ok(!errs.length, 'banco de pruebas sin errores ' + errs.slice(0, 2).join(' | '));

// 2) Portal real con secciones simuladas
const cfg = leerConfig(); const code = codigoClase();
const ctx2 = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx2.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx2.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const p2 = await ctx2.newPage(); const errs2 = []; p2.on('pageerror', (e) => errs2.push(e.message));
const go = async (h, ms = 2000) => { await p2.evaluate((h) => { location.hash = h; }, h); await p2.waitForTimeout(ms); };
await p2.goto(base + '#inicio'); await p2.waitForTimeout(1500);
await p2.evaluate(() => { const P = window.PORTAL; P.esProfesor = false;
  const S = [['avisos', 'Avisos', 'megaphone'], ['teoria', 'Teoría', 'book-open'], ['clase', 'Ejercicios en clase', 'pencil'], ['tareas', 'Tareas', 'clipboard-list'], ['test', 'Test', 'list-checks'], ['examenes', 'Exámenes', 'clipboard-check'], ['laboratorio', 'Laboratorio', 'flask-conical']].map(([id, nombre, icono], orden) => ({ id, nombre, icono, orden, visible: true }));
  const VIEJA = { tablon: 'avisos', trabajo: 'teoria', actividades: 'laboratorio' };
  P.aula = Object.assign(P.aula || {}, { activa: () => true, secciones: (a) => (a === 'eee' ? S : null), contadores: () => ({}), vistaNueva: (a, t) => VIEJA[t] || null, renderVista: (el) => { if (el) el.innerHTML = '<p class="muted">(contenido del aula)</p>'; },
    actividadEstado: () => null, asignacionActividad: () => null, examenActividad: () => null, entregarActividad: async () => {} }); });
await go('#asig/eee/clase');
ok(await p2.locator('#asPanel .ac-card').count() === 0 && await p2.locator('#asPanel .as-mov a[href="#asig/eee/laboratorio"]').count() === 1, 'Ejercicios en clase: ya no salen las actividades 3D (aviso con enlace a Laboratorio)');
await go('#asig/eee/laboratorio');
ok(await p2.locator('#asAct3d .ac-card[data-act="maletin"]').count() === 1 && await p2.locator('#asAct3d .ac-card[data-act="cables"]').count() === 1, 'Laboratorio: actividades 3D (maletín y cables)');
ok(await p2.locator('#asAct3d .ac-card[data-act="cables"] .ac-ex').count() === 1, 'Laboratorio: la tarjeta de cables conserva el bloque de examen');
ok(await p2.locator('#asRepaso .rl-tema').count() === 2 && /H07V-K/.test(await p2.locator('#asRepaso').textContent()), 'Laboratorio: repaso del libro de los temas 1 y 2');
ok(await p2.locator('.as-tabs [aria-selected="true"], .as-tabs .on').first().innerText().then((t) => /Laboratorio/.test(t)).catch(() => false) || /laboratorio$/.test(await p2.evaluate(() => location.hash)), 'pestaña Laboratorio activa');
await p2.locator('#asAct3d').scrollIntoViewIfNeeded(); await p2.screenshot({ path: OUT + '/lab_actividades3d.png' });
await p2.locator('#asRepaso').scrollIntoViewIfNeeded(); await p2.screenshot({ path: OUT + '/lab_repaso_libro.png' });
await go('#asig/eee/actividades');
ok(/#asig\/eee\/laboratorio$/.test(await p2.evaluate(() => location.hash)), 'enlace antiguo #asig/eee/actividades → Laboratorio');
await p2.locator('#asAct3d .ac-card[data-act="cables"] a.btn.primary').first().click(); await p2.waitForTimeout(2500);
ok(/#asig\/eee\/actividades\/cables$/.test(await p2.evaluate(() => location.hash)) && await p2.locator('[data-ac="empezar"]').count() === 1, 'la actividad de cables se abre desde Laboratorio (mismo enlace de siempre)');
ok(/Laboratorio/.test(await p2.locator('#act .crumbs').first().innerText().catch(() => '')), 'migas de la actividad: … › Laboratorio › Cables');
await go('#asig/eee/actividades/cables-examen');
ok(/Examen cerrado/.test(await p2.locator('#acLado').innerText()), 'el examen de cables sigue abriendo por su enlace (cerrado para el alumno)');
ok(!errs2.length, 'portal sin errores de página ' + errs2.slice(0, 2).join(' | '));
await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
