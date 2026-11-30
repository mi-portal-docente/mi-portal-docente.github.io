// e2e (30/11/2026) · Instalación de vivienda: al pulsar cualquier pieza se abre directamente su vista 3D realista
// (no hay vista plana ni botón «Ver en 3D»), con un menú corto (Ver por detrás · Por dentro · Volver al tablero).
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=dir node viv_pieza3d_e2e.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const base = process.env.PORTAL_BASE || 'http://127.0.0.1:8777/index.html'; const OUT = (process.env.OUT || '/tmp') + '/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
const cfg = leerConfig(); const code = codigoClase();
await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('vvInit')) { Object.keys(localStorage).filter((x) => x.startsWith('viv:')).forEach((x) => localStorage.removeItem(x)); sessionStorage.setItem('vvInit', '1'); } localStorage.setItem(k, v); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('dialog', (d) => d.accept());
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };
const wait = (ms) => pg.waitForTimeout(ms);
const LP = async (f, a, ms = 6000) => { const t0 = Date.now(); let v; for (;;) { v = await pg.evaluate(f, a).catch(() => false); if (v || Date.now() - t0 > ms) return v; await wait(150); } };
const visorAbierto = () => pg.evaluate(() => !document.querySelector('.vv-visor').hidden);
const cerrar = async () => { if (await visorAbierto()) { await pg.click('[data-vis=cerrar]'); await wait(300); } };
const clicParte = async (id, dx = 0, dy = 0) => { const s = await pg.evaluate(([id, dx, dy]) => window.__viv.pantallaParte(id, dx, dy), [id, dx, dy]); await pg.mouse.move(s.x, s.y, { steps: 2 }); await pg.mouse.down(); await pg.mouse.up(); await wait(900); };
const EMOJI = /\p{Extended_Pictographic}/u;
await pg.goto(base + '#inicio'); await wait(1200);
await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await wait(3500);
await pg.evaluate(() => window.__viv.cargarSolucion()); await wait(600);
ok(await pg.locator('[data-v=ver3d]').count() === 0, 'no queda ningún botón «Ver en 3D»');
// cada pieza del tablero
const piezas = await pg.evaluate(() => window.__viv.m.parts.filter((p) => p.type !== 'manguera').map((p) => ({ id: p.id, type: p.type, nombre: p.nombre })));
for (const p of piezas) {
  await clicParte(p.id, p.type === 'cuadro' ? -14 : 0, p.type === 'cuadro' ? 8 : p.type === 'caja' ? 4.3 : 0); // la caja, por el borde (en el centro están las fichas)
  const r = await pg.evaluate(() => { const v = document.querySelector('.vv-visor'); const bt = [...v.querySelectorAll('.vv-vis-bt button')].filter((x) => !x.hidden); return { abierto: !v.hidden, t: document.querySelector('#vvVisT').textContent, bt: bt.map((x) => x.dataset.vis), txt: v.querySelector('.vv-vis-top').innerText, info: document.querySelector('#vvVisI').textContent.length, canvas: !!v.querySelector('canvas') }; });
  ok(r.abierto && r.t && r.canvas && r.info > 40 && r.bt.length <= 3 && r.bt.includes('cerrar') && !r.bt.includes('cables') && !EMOJI.test(r.txt), `${p.type} «${p.nombre}» → 3D directo («${r.t}»), menú: ${r.bt.join(' · ')}`);
  if (p.id === 'I1') { await pg.screenshot({ path: OUT + 'interruptor_al_pulsar.png' }); await pg.click('[data-vis=despiece]'); await wait(1500); await pg.screenshot({ path: OUT + 'interruptor_por_dentro.png' }); }
  if (p.id === 'C1') await pg.screenshot({ path: OUT + 'pia_al_pulsar.png' });
  await cerrar(); ok(!(await visorAbierto()), `«Volver al tablero» cierra el 3D (${p.id})`);
}
// el resto de mecanismos (conmutador, cruzamiento, pulsador, doble, minutero)
await pg.evaluate(() => { location.hash = '#eee/vivienda/libre'; }); await wait(3000);
const nuevos = await pg.evaluate(() => { const v = window.__viv; const L = []; let x = 15; for (const t of ['conmutador', 'cruzamiento', 'pulsador', 'enchufe2', 'minutero', 'bombilla', 'caja']) { v.poner(t, { x, y: 40 }); L.push(v.m.parts[v.m.parts.length - 1].id); x += 14; } v.colocar = null; v.sel = null; v.construir(); v.lado(); return L; });
for (const id of nuevos) { await clicParte(id, 0, /^CE|^caja/i.test(id) || id === nuevos[nuevos.length - 1] ? 4.3 : 0); const t = await pg.evaluate(() => !document.querySelector('.vv-visor').hidden && document.querySelector('#vvVisT').textContent); ok(!!t, `pieza nueva ${id} → 3D directo («${t}»)`); if (await visorAbierto()) await cerrar(); }
// arrastrar una pieza NO abre el 3D
{ const id = nuevos[0]; const s = await pg.evaluate((id) => window.__viv.pantallaParte(id), id); await pg.mouse.move(s.x, s.y); await pg.mouse.down(); await pg.mouse.move(s.x + 60, s.y + 30, { steps: 6 }); await pg.mouse.up(); await wait(600);
  ok(!(await visorAbierto()), 'arrastrar una pieza la mueve y no abre el 3D'); }
// panel de la derecha: sin «Ver en 3D», nombre y borrar plegados en «Más opciones»
await clicParte(nuevos[0]); await cerrar();
const panel = await pg.evaluate(() => { const s = document.querySelector('.vv-insp'); return { ver: !!s.querySelector('[data-v=ver3d]'), mas: !!s.querySelector('details.vv-mas [data-v=borrar]'), cerrado: !s.querySelector('details.vv-mas').open, hint: /se abre en 3D/.test(s.textContent) }; });
ok(!panel.ver && panel.mas && panel.cerrado && panel.hint, 'panel: sin «Ver en 3D», con la ayuda y «Más opciones» (nombre, borrar) plegado');
await pg.locator('#vvSide').screenshot({ path: OUT + 'panel_derecha.png' }).catch(() => {});
// sin WebGL: aviso y nada se rompe
await pg.evaluate(() => { const V = window.__viv.visor; V._init = V.init; V.r = null; V.init = () => false; });
await clicParte(nuevos[1]);
ok(!(await visorAbierto()) && await LP(() => /WebGL/.test(document.querySelector('#vvToast').textContent)), 'sin WebGL: aviso claro y el tablero sigue funcionando');
await pg.evaluate(() => { const V = window.__viv.visor; V.init = V._init; });
// con tensión, pulsar un interruptor lo acciona (no abre el 3D)
await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await wait(3000); await pg.evaluate(() => { window.__viv.cargarSolucion(); }); await wait(400);
await pg.click('#vvRed'); await wait(500); await clicParte('I1');
ok(!(await visorAbierto()) && await LP(() => window.__viv.res.bombillas.some((x) => x.encendida)), 'con tensión: pulsar el interruptor lo acciona, sin abrir el 3D');
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
