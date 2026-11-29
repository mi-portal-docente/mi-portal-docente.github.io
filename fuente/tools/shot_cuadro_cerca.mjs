// Capturas rápidas del cuadro de cerca y del taller:  PORTAL_BASE=… OUT=/workspace/capturas-cuadro node shot_cuadro_cerca.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const OUT = (process.env.OUT || '/tmp/').replace(/\/?$/, '/'); const base = process.env.PORTAL_BASE || 'http://localhost:8765/index.html';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('kit3d:calidad', 'alta'); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1200);
await pg.evaluate(() => { location.hash = '#eee/vivienda/vb4'; }); await pg.waitForTimeout(3500);
await pg.evaluate(() => window.__viv.solucionPr()); await pg.waitForTimeout(600);
await pg.evaluate(() => window.__viv.ver3D('Q')); await pg.waitForTimeout(2000);
const n = await pg.evaluate(() => { let k = 0; document.querySelector('.vv-visor') && window.__viv.visor.o.objeto.traverse((x) => { if (x.name === 'cablesCuadro') k = x.children.length; }); return k; });
console.log('cables de cerca', n); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_cuadro_cerca_cableado.png' });
await pg.click('[data-vis="cerrar"]');
for (const id of ['IGA', 'ID', 'C1']) { const okv = await pg.evaluate((id) => window.__viv.ver3D(id) !== false, id); if (!okv) continue; await pg.waitForTimeout(1500);
  await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_modulo_' + id + '_fuera.png' });
  if (await pg.locator('[data-vis="despiece"]:visible').count()) { await pg.click('[data-vis="despiece"]'); await pg.waitForTimeout(2200); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_modulo_' + id + '_dentro.png' }); }
  await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(400); }
if (process.env.TALLER) { await pg.evaluate(() => { location.hash = '#eee/vivienda/taller'; }); await pg.waitForTimeout(4500);
  await pg.evaluate(() => { const T = window.__viv.taller; T.camera.position.set(82, 122, 90); T.controls.target.set(75, 91, 52); T.controls.update(); }); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: OUT + 'cc_taller_brocas_puntas_3d.png' });
  await pg.evaluate(() => { const T = window.__viv.taller; T.camera.position.set(-70, 160, 45); T.controls.target.set(-70, 155, 0); T.controls.update(); }); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: OUT + 'cc_taller_destornilladores_alicates_3d.png' }); }
console.log(errs.length ? 'ERRORES ' + errs.join(' | ') : 'sin errores'); await b.close();
