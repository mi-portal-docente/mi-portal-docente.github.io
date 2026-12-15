// e2e (01/12/2026) · Tablero detallado: conectar cables pinchando tornillo/borne → tornillo o agujero de ficha (no abre el detalle)
//   OUT=dir node viv_conectar_e2e.mjs   (levanta su propia web; PORTAL_BASE=… para usar otra)
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
import { webDePruebas } from './servidor_pruebas.mjs';
const WEB = await webDePruebas(); const base = WEB.base; const OUT = (process.env.OUT || '/tmp') + '/';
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
const info = await pg.evaluate(() => { const v = window.__viv; v.cargarSolucion(); const T = (id) => v.m.parts.find((p) => p.id === id)?.type; const cs = v.m.cables.map((c) => ({ a: c.a, b: c.b, ta: T(c.a.p), tb: T(c.b.p) }));
  const ends = cs.flatMap((c) => [[c.a, c.ta], [c.b, c.tb]]); const de = (f) => ends.find(([r, t]) => f(t))?.[0];
  const r = { mod: de((t) => !['interruptor', 'conmutador', 'cruzamiento', 'pulsador', 'enchufe', 'enchufe2', 'minutero', 'caja', 'bombilla', 'cuadro', 'manguera'].includes(t)), int: de((t) => t === 'interruptor'), caja: de((t) => t === 'caja'), bom: de((t) => t === 'bombilla') };
  v.m.cables = []; v.cableIni = null; v.sel = null; v.construir(); return r; });
await wait(800);
console.log(JSON.stringify(info));
const nCab = () => pg.evaluate(() => window.__viv.m.cables.length);
/* como un alumno: el clic cae cerca del tornillo/agujero, no en su píxel exacto (antes, a más de 12 px se abría el detalle) */
const scr = async (r, ex = 13, ey = 9) => { const q = await pg.evaluate(([p, t]) => window.__viv.pantallaBorne(p, t), [r.p, r.t]); return q && { x: q.x + ex, y: q.y + ey }; };
const clic = async (s) => { await pg.mouse.move(s.x, s.y, { steps: 3 }); await wait(300); await pg.mouse.down(); await pg.mouse.up(); await wait(800); };
const vacio = async () => { await pg.mouse.move(5, 5); await wait(200); };
// 1) cuadro (PIA) → tornillo del interruptor
const cam0 = await pg.evaluate(() => { const v = window.__viv; return [v.camera.position.toArray(), v.controls.target.toArray()]; });
const volver = async () => { await pg.evaluate(([p, t]) => { const v = window.__viv; v.camera.position.fromArray(p); v.controls.target.fromArray(t); v.controls.update(); }, cam0); await wait(1200); };
await clic(await scr(info.mod, 3, 2));
if (!(await pg.evaluate(() => window.__viv.cableIni))) { await wait(400); await clic(await scr(info.mod, 3, 2)); } /* si las bocas del cuadro estaban juntas (tablet), el primer toque acerca y el segundo empieza el cable */
ok(await pg.evaluate(() => !!window.__viv.cableIni), 'pinchar el borne del magnetotérmico empieza un cable');
const nDest = await pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.name === 'aroDestino') n++; }); return n; });
ok(nDest > 5, 'con el cable en curso se resaltan los bornes/agujeros de destino (' + nDest + ')');
const zoom = async (id, z) => { await pg.evaluate(([id, z]) => { const v = window.__viv; const p = v.m.parts.find((x) => x.id === id); v.camera.position.set(p.x, p.y - z * 0.35, z); v.controls.target.set(p.x, p.y + 0.5, 2); v.controls.update(); }, [id, z]); await wait(1500); };
await zoom(info.int.p, 22);
{ const s = await scr(info.int); await pg.mouse.move(s.x, s.y, { steps: 3 }); await wait(500); await pg.screenshot({ path: OUT + 'borne_seleccionado_destinos.png' }); await pg.mouse.down(); await pg.mouse.up(); await wait(800); }
await volver();
ok((await nCab()) === 1, 'pinchar luego (cerca de) el tornillo del interruptor crea el cable');
ok(!(await visorAbierto()), 'no se abre el detalle del interruptor al conectar');
await cerrar();
// 2) interruptor → agujero de la ficha de la caja
await clic(await scr(info.int)); await clic(await scr(info.caja));
ok((await nCab()) === 2, 'borne del interruptor → (cerca del) agujero de la ficha de empalme crea el cable');
ok(!(await visorAbierto()), 'sin abrir el detalle'); await cerrar();
// 3) con cable en curso, pinchar el cuerpo de la bombilla conecta a su borne más cercano y no abre el detalle
await clic(await scr(info.caja, 6, 5));
{ const s = await pg.evaluate((id) => window.__viv.pantallaParte(id, 0, 0), info.bom.p); await clic(s); }
ok((await nCab()) === 3 && !(await visorAbierto()), 'con un cable en curso, pinchar la pieza conecta a su borne y nunca abre el detalle'); await cerrar();
await vacio(); await zoom(info.int.p, 22); await pg.screenshot({ path: OUT + 'cable_conectado.png' }); await zoom(info.caja.p, 16); await pg.screenshot({ path: OUT + 'cable_conectado_ficha.png' }); await volver();
// 3b) (v5-20261201f) empezar desde el INTERRUPTOR con clic desviado: destinos resaltados, botón «Cancelar», la boca de la ficha se resalta y el clic desviado mete el cable sin ampliar
{ const camA = await pg.evaluate(() => window.__viv.camera.position.toArray().join()); const n0 = await nCab();
  await clic(await scr({ p: info.int.p, t: '2' }, 16, 12));
  ok(await pg.evaluate(() => window.__viv.cableIni?.p) === info.int.p && !(await visorAbierto()), 'clic desviado junto al tornillo del interruptor: empieza el cable y no amplía');
  const nD = await pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.name === 'aroDestino') n++; }); return n; });
  ok(nD > 5, 'empezando en el interruptor también se resaltan los destinos (' + nD + ')');
  ok(await pg.isVisible('#vvCancel'), 'con un cable empezado se ve el botón «Cancelar cable (Esc)»');
  await zoom(info.caja.p, 16); const s = await scr({ p: info.caja.p, t: info.caja.t }, 10, 8); await pg.mouse.move(s.x, s.y, { steps: 3 }); await wait(600);
  const st = await pg.evaluate(() => document.querySelector('#vvStatus').textContent);
  ok(/boca resaltada/.test(st), 'la barra dice «pulsa la boca resaltada para meter el cable» (' + st.slice(0, 70) + ')');
  await pg.screenshot({ path: OUT + 'boca_resaltada.png' }); await pg.mouse.down(); await pg.mouse.up(); await wait(900);
  ok((await nCab()) === n0 + 1 && !(await visorAbierto()), 'el clic desviado mete el cable en la boca de la ficha sin ampliar ni abrir el detalle');
  ok(!(await pg.isVisible('#vvCancel')), 'al conectar desaparece el botón «Cancelar»');
  await vacio(); await wait(400); await pg.screenshot({ path: OUT + 'cable_en_boca.png' }); await volver();
  ok((await pg.evaluate(() => window.__viv.camera.position.toArray().join())) === camA, 'la vista no se ha ampliado sola'); }
// 3c) bornes del portalámparas visibles sobre el cuerpo, y el botón «Cancelar» (tablet, sin Esc)
ok((await pg.evaluate(() => { let n = 0; window.__viv.scene.traverse((o) => { if (o.name === 'bocaBombilla') n++; }); return n; })) >= 6, 'los bornes de los portalámparas se ven sobre el cuerpo');
await zoom(info.bom.p, 14); await clic(await scr(info.bom, 8, 6));
ok(await pg.evaluate(() => window.__viv.cableIni?.p) === info.bom.p, 'desde el borne del portalámparas también empieza el cable');
await pg.screenshot({ path: OUT + 'bombilla_bornes.png' });
await pg.click('#vvCancel'); await wait(400);
ok(await pg.evaluate(() => !window.__viv.cableIni) && !(await pg.isVisible('#vvCancel')), 'el botón «Cancelar cable» para la acción'); await volver();
// 4) Esc cancela; clic en vacío cancela
await clic(await scr(info.mod)); await pg.keyboard.press('Escape'); await wait(300);
ok(await pg.evaluate(() => !window.__viv.cableIni), 'Esc cancela el cable en curso');
// 5) sin cable en curso, pinchar el cuerpo abre el detalle
{ const s = await pg.evaluate((id) => window.__viv.pantallaParte(id, 0, 0), info.int.p); await clic(s); }
ok(await visorAbierto(), 'sin cable en curso, pinchar el cuerpo del interruptor abre su ventana 3D'); await cerrar();
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
