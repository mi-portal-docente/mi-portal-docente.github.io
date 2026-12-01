// Capturas del tablero de la SA1 (vista general, cuadro de cerca y un mecanismo de cerca), sin abrir el visor.
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=dir node shot_tablero_detalle.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const base = process.env.PORTAL_BASE || 'http://127.0.0.1:8777/index.html'; const OUT = (process.env.OUT || '/tmp') + '/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
const cfg = leerConfig(); const code = codigoClase();
await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('vvInit')) { Object.keys(localStorage).filter((x) => x.startsWith('viv:')).forEach((x) => localStorage.removeItem(x)); sessionStorage.setItem('vvInit', '1'); } localStorage.setItem(k, v); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); pg.on('dialog', (d) => d.accept()); pg.on('pageerror', (e) => console.log('ERR', e.message)); pg.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1200);
await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await pg.waitForTimeout(3500);
await pg.evaluate(() => window.__viv.cargarSolucion()); await pg.waitForTimeout(1500);
await pg.screenshot({ path: OUT + 'tablero_general.png' });
const cerca = async (id, d, nombre) => { await pg.evaluate(([id, d]) => { const v = window.__viv; const p = v.m.parts.find((x) => x.id === id); const c = v.pantallaParte ? null : null; void c; const P = { x: p.x, y: p.y }; const q = v.m.parts.find((x) => x.id === id); const pos = (window.__vivPos || ((m, x) => x))(v.m, q); void pos; v.camera.position.set(P.x + d * 0.12, P.y - d * 0.32, d); v.controls.target.set(P.x, P.y, 0); v.controls.update(); }, [id, d]); await pg.waitForTimeout(1500); await pg.screenshot({ path: OUT + nombre, timeout: 120000 }); };
await cerca('Q', 70, 'tablero_cuadro_cerca.png');
await cerca('I1', 32, 'tablero_interruptor_cerca.png');
await pg.evaluate(() => { const v = window.__viv; v.tapas = true; v.construir(); }); await pg.waitForTimeout(800);
await cerca('I1', 32, 'tablero_interruptor_cerca_con_tecla.png');
await pg.evaluate(() => { const v = window.__viv; v.tapas = false; v.construir(); }); await pg.waitForTimeout(500);
for (const [id, d, n] of [['B1', 32, 'tablero_bombilla_cerca.png'], ['E1', 32, 'tablero_enchufe_cerca.png'], ['CE1', 36, 'tablero_caja_cerca.png']]) await cerca(id, d, n);
await pg.evaluate(() => { const v = window.__viv; const p = v.m.parts.find((x) => x.id === 'CE1'); v.camera.position.set(p.x + 1, p.y - 5, 15); v.controls.target.set(p.x, p.y + 1.2, 0.8); v.controls.update(); }); await pg.waitForTimeout(1500); await pg.screenshot({ path: OUT + 'tablero_ficha_cerca.png', timeout: 120000 });
await pg.evaluate(() => { const v = window.__viv; const p = v.m.parts.find((x) => x.id === 'I1'); v.camera.position.set(p.x + 0.5, p.y - 6, 16); v.controls.target.set(p.x, p.y + 0.5, 2.5); v.controls.update(); }); await pg.waitForTimeout(1500); await pg.screenshot({ path: OUT + 'tablero_interruptor_borne.png', timeout: 120000 });
const ids = await pg.evaluate(() => window.__viv.m.parts.map((p) => p.id + ':' + p.type).join(' ')); console.log(ids);
await b.close();
