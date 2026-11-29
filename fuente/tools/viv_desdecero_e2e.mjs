// e2e de las prácticas «desde cero» (vb1…vb4) y del visor de piezas:  PORTAL_BASE=… OUT=/workspace/capturas-cuadro node viv_desdecero_e2e.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const OUT = (process.env.OUT || '/tmp/').replace(/\/?$/, '/');
const base = process.env.PORTAL_BASE || 'http://localhost:8765/index.html';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };
const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('vvInit')) { Object.keys(localStorage).filter((x) => x.startsWith('viv:')).forEach((x) => localStorage.removeItem(x)); sessionStorage.setItem('vvInit', '1'); } localStorage.setItem(k, v); localStorage.setItem('kit3d:calidad', 'alta'); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); pg.on('dialog', d => d.accept()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
const go = async (h, ms = 3500) => { await pg.evaluate((h) => { location.hash = h; }, h); await pg.waitForTimeout(ms); };
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1500);
await go('#eee/vivienda');
const ids = await pg.$$eval('#vvPracticas a.cx-card', (as) => as.map((a) => a.getAttribute('href')));
ok(ids.slice(0, 4).join() === '#eee/vivienda/vb1,#eee/vivienda/vb2,#eee/vivienda/vb3,#eee/vivienda/vb4', 'las 4 prácticas desde cero salen las primeras ' + JSON.stringify(ids.slice(0, 5)));
ok(ids.includes('#eee/vivienda/vp1') && ids.includes('#eee/vivienda/vp7'), 'vp1…vp7 siguen en la portada');
ok(await pg.locator('text=Empieza aquí').count() >= 1, 'bloque «Empieza aquí»');
await pg.locator('#vvPracticas').screenshot({ path: OUT + 'cc_portada_desde_cero.png' });
// vb1: desmontar el interruptor en el visor cumple el primer paso
await go('#eee/vivienda/vb1');
ok(await pg.locator('.vv-pasos > li').count() === 4, 'vb1 tiene 4 pasos');
ok(await pg.locator('.vv-pasos > li.ok').count() === 0, 'vb1 empieza sin pasos en verde');
await pg.screenshot({ path: OUT + 'cc_vb1_tablero.png' });
ok(await pg.evaluate(() => window.__viv.ver3D('I1') !== false), 'el interruptor se abre en el visor');
await pg.waitForTimeout(1500); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb1_interruptor_detras.png' });
await pg.click('[data-vis="despiece"]'); await pg.waitForTimeout(2200); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb1_interruptor_despiece.png' });
await pg.click('[data-vis="girar"]'); await pg.waitForTimeout(2000); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb1_interruptor_despiece_frente.png' });
await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(600);
ok(await pg.evaluate(() => !!window.__viv.prAcc?.abrir_interruptor), 'el «Despiece» cuenta como «Desmonta el interruptor»');
ok(await pg.locator('.vv-pasos > li.ok').count() === 1, 'paso 1 en verde');
await pg.evaluate(() => window.__viv.solucionPr()); await pg.waitForTimeout(800);
ok(await pg.evaluate(() => window.__viv.ver3D('I1') !== false), 'interruptor cableado en el visor'); await pg.waitForTimeout(1500);
await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb1_interruptor_cableado.png' }); await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(400);
// vb2: fichas del empalme
await go('#eee/vivienda/vb2');
ok(await pg.evaluate(() => Object.keys(window.__viv.m.parts.find((p) => p.id === 'CE1').fichas || {}).length === 0), 'vb2: la caja empieza sin fichas');
await pg.evaluate(() => window.__viv.solucionPr()); await pg.waitForTimeout(800);
ok(await pg.locator('.vv-pasos > li.ok').count() >= 3, 'vb2: con la solución, fichas y cables en verde');
await pg.evaluate(() => window.__viv.ver3D('CE1')); await pg.waitForTimeout(1500); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb2_empalme.png' }); await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(400);
await pg.screenshot({ path: OUT + 'cc_vb2_tablero.png' });
// vb3: base schuko
await go('#eee/vivienda/vb3');
await pg.evaluate(() => window.__viv.ver3D('E1')); await pg.waitForTimeout(1500); await pg.click('[data-vis="despiece"]'); await pg.waitForTimeout(2200);
await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb3_schuko_despiece.png' }); await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(500);
ok(await pg.evaluate(() => !!window.__viv.prAcc?.abrir_enchufe), 'vb3: el despiece de la base cuenta');
await pg.evaluate(() => window.__viv.solucionPr()); await pg.waitForTimeout(800);
await pg.evaluate(() => window.__viv.ver3D('E1')); await pg.waitForTimeout(1500); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb3_schuko_LNT.png' }); await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(400);
// vb4: cuadro básico
await go('#eee/vivienda/vb4');
ok(await pg.evaluate(() => window.__viv.m.parts.filter((p) => p.cuadro === 'Q' && /^(iga|id|mt)/.test(p.type)).length === 4), 'vb4: cuadro básico con IGA, ID, C1 y C2 (sin PIAs de reserva)');
await pg.evaluate(() => window.__viv.solucionPr()); await pg.waitForTimeout(800);
await pg.evaluate(() => window.__viv.ver3D('Q')); await pg.waitForTimeout(1800); await pg.locator('.vv-visor').screenshot({ path: OUT + 'cc_vb4_cuadro_basico.png' }); await pg.click('[data-vis="cerrar"]'); await pg.waitForTimeout(400);
// las de siempre siguen igual
await go('#eee/vivienda/vp1');
ok(await pg.locator('.vv-pasos > li').count() === 8, 'vp1 sigue con sus 8 pasos');
// taller: brocas y preguntas nuevas
await go('#eee/vivienda/taller', 3500);
await pg.evaluate(() => { const b = document.querySelector('[data-herr="taladro"]'); b?.click(); }); await pg.waitForTimeout(1500);
ok(await pg.locator('.vv-brocas li').count() === 5, 'taller: la ficha del taladro enseña las 5 brocas');
await pg.screenshot({ path: OUT + 'cc_taller_brocas.png' });
ok(await pg.evaluate(() => !/[\u{1F300}-\u{1FAFF}]/u.test([...document.querySelectorAll('[data-herr]')].map((b) => b.innerText).join(''))), 'taller: lista de herramientas sin emoji');
ok(!errs.length, 'sin errores de página ' + errs.join(' | '));
console.log(fallos ? 'FALLOS ' + fallos : 'TODO OK'); await b.close(); process.exit(fallos ? 1 : 0);
