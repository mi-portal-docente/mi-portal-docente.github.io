// e2e: la guiada va paso a paso y avisa si te saltas uno:  PORTAL_BASE=… OUT=dir node viv_orden_e2e.mjs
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
const verdes = () => pg.locator('.vv-pasos > li.ok').count();
// (a) vb2: con el paso 1 (fichas) sin hacer, se pone un cable del paso 2
await go('#eee/vivienda/vb2', 3500);
await pg.evaluate(() => { const V = window.__viv; const m0 = JSON.stringify(V.m); V.solucionPr(); const sol = JSON.parse(JSON.stringify(V.m.cables)); V.m = JSON.parse(m0); V._prOrden = null; V.cambio();
  const ids = V.pr.pasos[1].cables; const c = sol.find((x) => x.id === ids[0]); V.m.cables.push(c); V.cambio(); });
await pg.waitForTimeout(900);
const t1 = await pg.locator('.vv-pasos > li.saltado .vv-salto').textContent().catch(() => '');
ok(/saltado el paso 1/.test(t1) && /paso 2/.test(t1), 'cable del paso 2 con el paso 1 pendiente: aviso «Te has saltado el paso 1» en el paso resaltado · ' + t1.trim().slice(0, 90));
ok(/saltado el paso 1/.test(await pg.locator('#vvToast').textContent()), 'y un aviso flotante con el paso saltado');
ok(await verdes() === 0, 'el paso 2 no se pone en verde fuera de orden');
await pg.locator('.vv-pasos').screenshot({ path: OUT + '/orden_aviso_salto_vb2.png' }).catch(() => {}); await pg.screenshot({ path: OUT + '/orden_aviso_salto_vb2_pantalla.png' });
await pg.click('.vv-pasos > li.cur [data-pr="hazlo"]'); await pg.waitForTimeout(900);
ok(await verdes() === 1 && await pg.locator('.vv-salto').count() === 0, 'hecho el paso 1, desaparece el aviso y se sigue en orden');
for (let i = 0; i < 3; i++) { await pg.click('.vv-pasos > li.cur [data-pr="hazlo"]'); await pg.waitForTimeout(900); }
ok(await verdes() === 4, 'vb2 se termina en orden (4/4)');
// (b) vp1: en el paso 5 (dar tensión) se pulsa T, que es del paso 6
await go('#eee/vivienda/vp1', 3500);
for (let i = 0; i < 4; i++) { await pg.click('.vv-pasos > li.cur [data-pr="hazlo"]'); await pg.waitForTimeout(900); }
ok(await verdes() === 4, 'vp1: 4 pasos hechos con «Hazlo por mí»');
ok(await pg.evaluate(() => { const L = [...document.querySelectorAll('.vv-pasos > li')]; return L.slice(0, 4).every((l) => l.classList.contains('ok')) && L[4].classList.contains('cur') && L.slice(5).every((l) => l.classList.contains('pend')); }), 'lista: hechos en verde, el actual resaltado y los siguientes en gris');
await pg.locator('.vv-pasos').screenshot({ path: OUT + '/orden_lista_pasos_vp1.png' }).catch(() => {});
await pg.evaluate(() => { const V = window.__viv; V.red = true; V.test = true; V.cambio(); }); await pg.waitForTimeout(900);
const t2 = await pg.locator('.vv-pasos > li.saltado .vv-salto').textContent().catch(() => '');
ok(/saltado el paso 5/.test(t2) && /paso 6/.test(t2), 'pulsar T en el paso 5: aviso del paso 5 · ' + t2.trim().slice(0, 80));
ok(await pg.evaluate(() => !window.__viv.prAcc.test) && await verdes() === 4, 'la prueba T no cuenta todavía (el paso 6 no se marca)');
// (c) vp2 en montaje realista: cable puesto sin pelar y luego sin apretar
await go('#eee/vivienda/vp2', 3500);
await pg.evaluate(() => { const V = window.__viv; V.realista = true; const m0 = JSON.stringify(V.m); V.solucionPr(); window.__sol = JSON.parse(JSON.stringify(V.m.cables)); V.m = JSON.parse(m0); V._prOrden = null; V.cambio();
  const c = window.__sol.find((x) => x.id === V.pr.pasos[0].cables[0]); V.color = c.color; V.sec = c.sec; V.nuevoCable(c.a, c.b); V.cambio(); });
await pg.waitForTimeout(900);
const p1 = await pg.locator('.vv-pasos > li.cur .vv-punta').textContent().catch(() => '');
ok(/No has pelado el cable/.test(p1), 'cable sin pelar: aviso «No has pelado el cable» · ' + p1.trim().slice(0, 90));
ok(/No has pelado/.test(await pg.locator('#vvToast').textContent()), 'y aviso flotante de pelado');
await pg.locator('.vv-pasos').screenshot({ path: OUT + '/orden_aviso_sin_pelar_vp2.png' }).catch(() => {});
await pg.evaluate(() => { const V = window.__viv; const c = window.__sol.find((x) => x.id === V.pr.pasos[0].cables[0]); const w = V.m.cables[V.m.cables.length - 1]; w.ea = { pel: c.ea.pel, apr: false }; w.eb = { pel: c.eb.pel, apr: false }; V.cambio(); });
await pg.waitForTimeout(900);
const p2 = await pg.locator('.vv-pasos > li.cur .vv-punta').textContent().catch(() => '');
ok(/No has apretado el borne/.test(p2) && !/pelado/.test(p2), 'pelado pero sin apretar: aviso «No has apretado el borne» · ' + p2.trim().slice(0, 90));
await pg.locator('.vv-pasos').screenshot({ path: OUT + '/orden_aviso_sin_apretar_vp2.png' }).catch(() => {});
await pg.evaluate(() => { const V = window.__viv; V.m.cables.slice(0, -1); const w = V.m.cables[V.m.cables.length - 1]; w.ea.apr = true; w.eb.apr = true; V.cambio(); }); await pg.waitForTimeout(900);
ok(await pg.locator('.vv-punta').count() === 0 && await verdes() === 0, 'pelado y apretado: sin aviso; el paso sigue pendiente del otro cable');
await pg.click('.vv-pasos > li.cur [data-pr="hazlo"]'); await pg.waitForTimeout(900);
ok(await verdes() === 1, '«Hazlo por mí» completa el paso (pone el otro cable pelado y apretado)');
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
await b.close();
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
