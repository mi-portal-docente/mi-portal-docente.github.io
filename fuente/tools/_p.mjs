// e2e (01/12/2026) · Tablero detallado: conectar cables pinchando tornillo/borne → tornillo o agujero de ficha (no abre el detalle)
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=dir node viv_conectar_e2e.mjs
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
await pg.goto(base + '#inicio'); await wait(1200);
await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await wait(3500);
console.log(await pg.evaluate(() => { const v = window.__viv; v.cargarSolucion(); const a = v.pantallaParte('CE1', 0, 0), b = v.pantallaParte('CE1', 0, 1); const P = v.m.parts.find((x) => x.id === 'CE1'); const r = ['B1','B2','B4'].map((t) => { const q = v.pbV({ p: 'CE1', t }); return [t, +(q.x - P.x).toFixed(2), +(q.y - P.y).toFixed(2)]; }); return JSON.stringify({ pxu: Math.hypot(a.x - b.x, a.y - b.y), r }); }));
await b.close();
