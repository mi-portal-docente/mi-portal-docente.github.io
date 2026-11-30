// Capturas de cerca de cada mecanismo en el visor 3D (sin cables): por detrás, de tres cuartos y en despiece.
//   PORTAL_BASE=http://127.0.0.1:8781/index.html OUT=/workspace/capturas-cuadro PREFIX=b node shot_mec_cerca.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const OUT = (process.env.OUT || '/tmp/').replace(/\/?$/, '/'); const PRE = process.env.PREFIX || 'b';
const base = process.env.PORTAL_BASE || 'http://localhost:8765/index.html';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('kit3d:calidad', 'alta'); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); let errs = 0; pg.on('pageerror', e => { errs++; console.log('pageerror', e.message); }); pg.on('dialog', d => d.accept());
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1500);
const PIEZAS = (process.env.PIEZAS || 'vp7:cruzamiento,vp7:conmutador,vp2:interruptor,vp4:enchufe,p6-montar:pulsador').split(',').map((s) => s.split(':'));
// cámara: distancia d desde el centro, giro yaw (rad) y elevación pitch alrededor del objeto
const cam = (d, yaw, pitch) => pg.evaluate(([d, yaw, pitch]) => { const v = window.__viv.visor; const c = v.centro; v.cam.position.set(c.x + d * Math.sin(yaw) * Math.cos(pitch), c.y + d * Math.sin(pitch), c.z + d * Math.cos(yaw) * Math.cos(pitch)); v.ctl.target.copy(c); v.ctl.update(); }, [d, yaw, pitch]);
for (const [ruta, tipo] of PIEZAS) {
  await pg.evaluate((h) => { location.hash = '#eee/vivienda/' + h; }, ruta); await pg.waitForTimeout(3500);
  await pg.evaluate(() => { const V = window.__viv; if (V.kind === 'practica') V.solucionPr(); else V.solucionProy?.(); }); await pg.waitForTimeout(800);
  const ok = await pg.evaluate((t) => { const V = window.__viv; const p = V.m.parts.find((q) => q.type === t); return p ? V.ver3D(p.id) !== false : false; }, tipo);
  if (!ok) { console.log('sin pieza', tipo, 'en', ruta); continue; }
  await pg.waitForTimeout(1200); const vis = await pg.$('.vv-visor');
  await pg.evaluate(() => { const v = window.__viv.visor; v.verCables = !v.verCables; v.ponerCables(); }); await pg.waitForTimeout(300);
  await cam(13, 0.0, 0.0); await pg.waitForTimeout(900); await vis.screenshot({ path: `${OUT}${PRE}_${tipo}_detras_cerca.png` });
  await cam(13, 0.55, 0.35); await pg.waitForTimeout(900); await vis.screenshot({ path: `${OUT}${PRE}_${tipo}_detras_34.png` });
  // render al estilo de catálogo (como la foto de referencia): 3/4 trasero, fondo blanco y sin etiquetas
  await pg.evaluate(() => { const v = window.__viv.visor; v._bg = v.s.background.getHex(); v.s.background.set(0xffffff); document.querySelector('.vv-vis-lb').style.visibility = 'hidden'; });
  await cam(12.5, -0.42, 0.22); await pg.waitForTimeout(900); await vis.screenshot({ path: `${OUT}${PRE}_${tipo}_r34.png` });
  await pg.evaluate(() => { const v = window.__viv.visor; v.s.background.set(v._bg); document.querySelector('.vv-vis-lb').style.visibility = ''; });
  await pg.evaluate(() => { const v = window.__viv.visor; v.verCables = !v.verCables; v.ponerCables(); }); await cam(15, 0.35, 0.2); await pg.waitForTimeout(900); await vis.screenshot({ path: `${OUT}${PRE}_${tipo}_detras_cables.png` });
  await pg.click('[data-vis="despiece"]'); await pg.waitForTimeout(2200); await vis.screenshot({ path: `${OUT}${PRE}_${tipo}_despiece.png` });
  await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(400); console.log('ok', tipo);
}
console.log(errs ? 'errores ' + errs : 'sin errores');
await b.close();
