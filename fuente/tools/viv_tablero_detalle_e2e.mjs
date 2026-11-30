// e2e (30/11/2026) · Instalación de vivienda: las piezas del tablero se ven ya con el modelo 3D detallado, sin pulsarlas
// (mecanismos terminados con marco y tecla, bombilla con casquillo E27 y ampolla), y se abren solos para cablear.
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=dir node viv_tablero_detalle_e2e.mjs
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

const cerrados = () => pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.userData?.partes?.marco && o.userData.partes.tecla?.children.length) n++; }); return n; });
const nBornesMec = (id) => pg.evaluate((id) => { const v = window.__viv; const c = v.pantallaParte(id); let n = 0; v.scene.traverse((o) => { if (o.isMesh && o.geometry === v.geoBorne()) { const p = o.getWorldPosition(new o.position.constructor()); const s = v.pantalla(p.x, p.y, p.z); if (Math.hypot(s.x - c.x, s.y - c.y) < 60) n++; } }); return n; }, id);
await pg.goto(base + '#inicio'); await wait(1200);
await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await wait(3500);
await pg.evaluate(() => window.__viv.cargarSolucion()); await wait(800);
ok(await pg.evaluate(() => !!document.querySelector('#vvGL canvas') && document.querySelector('#vvGL canvas').getBoundingClientRect().width > 300), 'el tablero 3D está en pantalla');
const mecs = await pg.evaluate(() => window.__viv.m.parts.filter((p) => ['interruptor', 'conmutador', 'cruzamiento', 'pulsador', 'enchufe', 'enchufe2', 'minutero'].includes(p.type)).map((p) => p.id));
ok((await cerrados()) === mecs.length, `sin pulsar nada, los ${mecs.length} mecanismos se ven terminados (marco y tecla): ${await cerrados()}`);
ok((await nBornesMec('I1')) === 0, 'interruptor cerrado: sin bornes dorados encima de la tecla');
ok(await pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.isMesh && o.geometry?.type === 'LatheGeometry' && o.name === 'bombilla') n++; }); return n; }) === 3, 'las 3 bombillas con ampolla A60 y casquillo E27 a la vista');
ok(await pg.evaluate(() => window.__viv.renderer.getPixelRatio() >= 1), 'nitidez del tablero (pixel ratio ≥ 1)');
const cam = await pg.evaluate(() => { const v = window.__viv; return v.controls.target.y - v.camera.position.y; });
ok(cam > 20, 'vista inicial algo inclinada para ver el relieve (' + Math.round(cam) + ')');
await pg.screenshot({ path: OUT + 'tablero_sin_pulsar.png' });
// al pasar el puntero por encima, el mecanismo se abre y se ven sus bornes
{ const s = await pg.evaluate(() => window.__viv.pantallaParte('I1', 0, 2.5)); await pg.mouse.move(s.x, s.y, { steps: 3 }); await wait(700); }
ok((await cerrados()) === mecs.length - 1 && (await nBornesMec('I1')) >= 2, 'al pasar por encima, el interruptor se abre y muestra sus bornes');
await pg.screenshot({ path: OUT + 'tablero_interruptor_hover.png' });
await pg.mouse.move(5, 5); await pg.evaluate(() => { const v = window.__viv; v._hovP = null; v.construir(); }); await wait(300);
ok((await cerrados()) === mecs.length, 'al salir, vuelve a verse terminado');
// tirar un cable entre dos bornes de piezas cerradas sigue funcionando (desde cero)
await pg.evaluate(() => { location.hash = '#eee/vivienda/libre'; }); await wait(3000);
const ids = await pg.evaluate(() => { const v = window.__viv; v.poner('interruptor', { x: 40, y: 40 }); const a = v.m.parts[v.m.parts.length - 1].id; v.poner('bombilla', { x: 70, y: 40 }); const c = v.m.parts[v.m.parts.length - 1].id; v.colocar = null; v.sel = null; v._hovP = null; v.construir(); return [a, c]; });
ok((await cerrados()) >= 1, 'un interruptor recién puesto se ve terminado');
const nCab = () => pg.evaluate(() => window.__viv.m.cables.length); const c0 = await nCab();
const borne = async (ref) => { const s = await pg.evaluate(([p, t]) => { const v = window.__viv; const P = v.posBorne ? null : null; void P; return v.pantallaBorne ? v.pantallaBorne(p, t) : null; }, ref); return s; };
let s1 = await borne([ids[0], 'L']);
if (!s1) s1 = await pg.evaluate((id) => { const v = window.__viv; for (const dx of [-3, -2, -1.5, -1, 1, 1.5, 2, 3]) for (const dy of [-2.5, -2, -1.5, 1.5, 2, 2.5]) { const s = v.pantallaParte(id, dx, dy); const b = v.borneEn({ x: 0, y: 0 }, { clientX: s.x, clientY: s.y }); if (b && b.p === id) return s; } return null; }, ids[0]);
const s2 = await pg.evaluate((id) => { const v = window.__viv; for (const dx of [-1.4, 1.4, -1, 1]) for (const dy of [-2.5, -2, -1.5, 0, 1.5, 2, 2.5]) { const s = v.pantallaParte(id, dx, dy); const b = v.borneEn({ x: 0, y: 0 }, { clientX: s.x, clientY: s.y }); if (b && b.p === id) return s; } return null; }, ids[1]);
ok(!!s1 && !!s2, 'se encuentran los bornes del interruptor y de la bombilla en pantalla');
if (s1 && s2) { for (const s of [s1, s2]) { await pg.mouse.move(s.x, s.y, { steps: 3 }); await wait(400); await pg.mouse.down(); await pg.mouse.up(); await wait(700); }
  ok((await nCab()) === c0 + 1, 'tirar un cable desde el interruptor (se abre solo) hasta la bombilla funciona'); }
// pulsar la pieza sigue abriendo su 3D detallado
await pg.mouse.move(5, 5); await wait(300);
{ const s = await pg.evaluate((id) => window.__viv.pantallaParte(id, 0, 0), ids[0]); await pg.mouse.move(s.x, s.y, { steps: 2 }); await pg.mouse.down(); await pg.mouse.up(); await wait(900); }
ok(await visorAbierto(), 'pulsar el interruptor abre su ventana 3D'); await cerrar();
// con «Poner tapas», todo cerrado aunque pase el puntero (como antes)
await pg.evaluate(() => { const v = window.__viv; v.tapas = true; v.sel = null; v._hovP = null; v.construir(); });
{ const s = await pg.evaluate((id) => window.__viv.pantallaParte(id, 0, 2), ids[0]); await pg.mouse.move(s.x, s.y, { steps: 3 }); await wait(500); }
ok(await pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.userData?.partes?.tecla?.children.length) n++; }); return n; }) >= 1, 'con tapas puestas sigue cerrado al pasar por encima');
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
