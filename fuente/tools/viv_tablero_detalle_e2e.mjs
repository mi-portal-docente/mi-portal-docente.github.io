// e2e (01/12/2026) · Instalación de vivienda: las piezas del tablero usan el MISMO modelo realista de la ventana 3D, sin pulsarlas
// (mecanismos vistos por detrás con sus bornes y marcado; con tensión, terminados con marco y tecla).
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

const cerrados = () => pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.userData?.partes?.marco && o.userData.partes.marco.visible && o.userData.partes.tecla?.visible) n++; }); return n; });
const realistas = () => pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { const P = o.userData?.partes; if (P?.marco && P.mecanismo && !P.marco.visible && Math.abs(P.mecanismo.rotation.y - Math.PI) < 1e-6 && P.mecanismo.getObjectByName('esquema')) n++; }); return n; });
await pg.goto(base + '#inicio'); await wait(1200);
await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await wait(3500);
await pg.evaluate(() => window.__viv.cargarSolucion()); await wait(800);
ok(await pg.evaluate(() => !!document.querySelector('#vvGL canvas') && document.querySelector('#vvGL canvas').getBoundingClientRect().width > 300), 'el tablero 3D está en pantalla');
const mecs = await pg.evaluate(() => window.__viv.m.parts.filter((p) => ['interruptor', 'conmutador', 'cruzamiento', 'pulsador', 'enchufe', 'enchufe2', 'minutero'].includes(p.type)).map((p) => p.id));
ok((await realistas()) === mecs.length, `sin pulsar nada, los ${mecs.length} mecanismos se ven con el modelo realista de la ventana 3D (por detrás, con su marcado y bornes): ${await realistas()}`);
ok(await pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.name === 'rosca' && o.parent?.name === 'portalamparas') n++; }); return n; }) === 3, 'las 3 bombillas con el portalámparas realista (casquillo E27, bornes y rótulos)');
ok(await pg.evaluate(() => { const v = window.__viv; const a = v.pantallaBorne('I1', '1'), b = v.pantallaBorne('I1', '2'); return a && b && Math.hypot(a.x - b.x, a.y - b.y) > 5; }), 'los bornes del interruptor están donde los tornillos del modelo');
const cam = await pg.evaluate(() => { const v = window.__viv; return v.controls.target.y - v.camera.position.y; });
ok(cam > 20, 'vista inicial algo inclinada para ver el relieve (' + Math.round(cam) + ')');
await pg.screenshot({ path: OUT + 'tablero_sin_pulsar.png' });
// con tensión: terminados (marco y tecla / tapa Schuko) con el mismo modelo
await pg.click('#vvRed'); await wait(800);
ok((await cerrados()) === mecs.length, 'con tensión, los mecanismos se ven terminados (marco y tecla)');
await pg.screenshot({ path: OUT + 'tablero_con_tension.png' });
// tirar un cable entre dos bornes de piezas cerradas sigue funcionando (desde cero)
await pg.evaluate(() => { location.hash = '#eee/vivienda/libre'; }); await wait(3000);
const ids = await pg.evaluate(() => { const v = window.__viv; v.poner('interruptor', { x: 40, y: 40 }); const a = v.m.parts[v.m.parts.length - 1].id; v.poner('bombilla', { x: 70, y: 40 }); const c = v.m.parts[v.m.parts.length - 1].id; v.colocar = null; v.sel = null; v._hovP = null; v.construir(); return [a, c]; });
ok((await realistas()) >= 1, 'un interruptor recién puesto se ve con el modelo realista');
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
