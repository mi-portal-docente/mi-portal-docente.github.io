// e2e: cada práctica guiada (vb1…vb4, vp1…vp7) de principio a fin solo con «Hazlo por mí»:  PORTAL_BASE=… OUT=dir node viv_hazlo_e2e.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const base = process.env.PORTAL_BASE || 'http://localhost:8765/index.html';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };
const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('vvInit')) { Object.keys(localStorage).filter((x) => x.startsWith('viv:')).forEach((x) => localStorage.removeItem(x)); sessionStorage.setItem('vvInit', '1'); } localStorage.setItem(k, v); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); pg.on('dialog', d => d.accept()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
const go = async (h, ms = 2500) => { await pg.evaluate((h) => { location.hash = h; }, h); await pg.waitForTimeout(ms); };
const OUT = process.env.OUT || '/tmp';
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1500);
for (const id of ['vb1', 'vb2', 'vb3', 'vb4', 'vp1', 'vp2', 'vp3', 'vp4', 'vp5', 'vp6', 'vp7']) {
  await go('#eee/vivienda/' + id, 3500);
  const n = await pg.locator('.vv-pasos > li').count(); let bien = n > 0;
  for (let i = 0; i < n; i++) {
    const boton = pg.locator('.vv-pasos > li.cur [data-pr="hazlo"]');
    const vis = await boton.isVisible().catch(() => false);
    if (!vis) { ok(false, `${id} paso ${i + 1}: sin «Hazlo por mí»`); bien = false; break; }
    if (id === 'vb2' && i === 3) { await boton.scrollIntoViewIfNeeded(); await pg.screenshot({ path: OUT + '/vb2_paso4_hazlo.png' }); }
    await boton.click(); await pg.waitForTimeout(900);
    const verdes = await pg.locator('.vv-pasos > li.ok').count();
    if (verdes !== i + 1) { ok(false, `${id} paso ${i + 1}: tras «Hazlo por mí» hay ${verdes} pasos en verde`); bien = false; break; }
  }
  ok(bien && await pg.locator('.vv-cxguia .cx-ok').count() === 1, `${id}: ${n} pasos, todos con «Hazlo por mí» y completada`);
  if (bien) { await pg.waitForTimeout(1500); await pg.click('[data-pr="comprobar"]'); await pg.waitForTimeout(1500); ok(await pg.evaluate((id) => JSON.parse(localStorage.getItem('viv:v1:pr:done:' + id)), id) === true, `${id}: «Comprobar la práctica» en verde y guardada como hecha`); }
}
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
await b.close();
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
