// e2e: dos bases schuko en cadena (L, N y tierra entran en la primera y salen por su 2.ª boca hacia la segunda),
// límite de bocas por borne y captura del visor con dos cables en el mismo borne.
//   PORTAL_BASE=http://127.0.0.1:8781/index.html OUT=/workspace/capturas-cuadro/v5-20261130d node viv_cadena_e2e.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const OUT = (process.env.OUT || '/tmp/').replace(/\/?$/, '/');
const base = process.env.PORTAL_BASE || 'http://localhost:8765/index.html';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('kit3d:calidad', 'alta'); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1500);
const cam = (d, yaw, pitch) => pg.evaluate(([d, yaw, pitch]) => { const v = window.__viv.visor; const c = v.centro; v.cam.position.set(c.x + d * Math.sin(yaw) * Math.cos(pitch), c.y + d * Math.sin(pitch), c.z + d * Math.cos(yaw) * Math.cos(pitch)); v.ctl.target.copy(c); v.ctl.update(); }, [d, yaw, pitch]);
async function cadena(ruta, tipo, pares, carga) {
  await pg.evaluate((h) => { location.hash = '#eee/vivienda/' + h; }, ruta); await pg.waitForTimeout(3500);
  await pg.evaluate(() => { const V = window.__viv; if (V.kind === 'practica') V.solucionPr(); else V.solucionProy?.(); }); await pg.waitForTimeout(800);
  return pg.evaluate(([tipo, pares, carga]) => {
    const V = window.__viv; V.realista = false; const m = V.m; const p1 = m.parts.find((q) => q.type === tipo);
    const p2 = JSON.parse(JSON.stringify(p1)); p2.id = p1.id + 'b'; p2.nombre = p1.nombre + ' (2.ª)'; p2.x = p1.x + 14; if (carga) p2.carga = carga; m.parts.push(p2);
    const n0 = m.cables.length; const cols = { L: 'marron', N: 'azul', PE: 'tierra', 1: 'marron', 2: 'negro', C: 'marron' };
    for (const t of pares) { V.color = cols[t] || 'marron'; V.sec = tipo.startsWith('enchufe') ? 2.5 : 1.5; V.nuevoCable({ p: p1.id, t }, { p: p2.id, t }); }
    const añadidos = m.cables.length - n0;
    const ocup = Object.fromEntries(pares.map((t) => [t, m.cables.filter((c) => (c.a.p === p1.id && c.a.t === t) || (c.b.p === p1.id && c.b.t === t)).length]));
    // un 3.er cable al mismo borne: no cabe (2 bocas)
    const n1 = m.cables.length; V.nuevoCable({ p: p1.id, t: pares[0] }, { p: p2.id, t: pares[pares.length - 1] }); const tercero = m.cables.length - n1;
    V.red = true; V.simular(); const r = V.res;
    return { id1: p1.id, id2: p2.id, añadidos, ocup, tercero, e2: r.enchufes.find((e) => e.id === p2.id) || null, e1: r.enchufes.find((e) => e.id === p1.id) || null, disparos: r.disparos.map((d) => d.t) };
  }, [tipo, pares, carga]);
}
// 1) dos bases schuko en cadena
const r = await cadena('vp4', 'enchufe', ['L', 'N', 'PE'], 'l60');
ok(r.añadidos === 3, 'salen 3 cables (L, N y tierra) de la 1.ª base hacia la 2.ª: ' + r.añadidos);
ok(['L', 'N', 'PE'].every((t) => r.ocup[t] === 2), 'cada borne de la 1.ª base tiene 2 cables (entrada y salida) ' + JSON.stringify(r.ocup));
ok(r.tercero === 0, 'un 3.er cable en el mismo borne no se deja meter (solo hay 2 bocas)');
ok(r.e2 && r.e2.v > 200, 'la 2.ª base tiene tensión por el puente: ' + Math.round(r.e2?.v || 0) + ' V');
ok(r.e1 && r.e1.v > 200, 'la 1.ª base sigue con tensión: ' + Math.round(r.e1?.v || 0) + ' V');
ok(r.e2 && r.e2.vCarcasa < 5, 'la tierra llega a la 2.ª base (carcasa a 0 V)');
// visor de la 1.ª base: los dos cables de cada borne en sus dos bocas
const vis = await pg.$('.vv-visor');
const v1 = await pg.evaluate((id) => { const V = window.__viv; V.ver3D(id); const v = V.visor; const B = v.o.objeto.userData.bornes; return { cables: v.o.cables.length, pos2: Object.values(B).every((b) => !!b.pos2) }; }, r.id1);
await pg.waitForTimeout(1500);
ok(v1.cables === 6 && v1.pos2, 'visor: 6 cables en la base y cada borne con su 2.ª boca ' + JSON.stringify(v1));
ok(await pg.evaluate(() => window.__viv.visor.cab.children.length) === 6, 'se dibujan 6 conductores');
await cam(14, 0.35, 0.25); await pg.waitForTimeout(900); await vis.screenshot({ path: OUT + 'v_schuko_cadena_detras.png' });
await pg.click('[data-vis="cerrar"]');
await pg.locator('.vv-view, #vvView').first().screenshot({ path: OUT + 'v_schuko_cadena_tablero.png' }).catch(() => {});
// 2) interruptor y conmutador con puente de fase al siguiente mecanismo
for (const [ruta, tipo, t] of [['vp2', 'interruptor', '1'], ['vp7', 'conmutador', 'C']]) {
  const q = await cadena(ruta, tipo, [t], null);
  ok(q.ocup[t] === 2, `${tipo}: el borne ${t} admite entrada y salida (2 cables)`);
  await pg.evaluate((id) => window.__viv.ver3D(id), q.id1); await pg.waitForTimeout(1500);
  await cam(14, 0.35, 0.25); await pg.waitForTimeout(900); await vis.screenshot({ path: OUT + `v_${tipo}_puente_detras.png` });
  await pg.click('[data-vis="cerrar"]');
}
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
console.log(fallos ? `${fallos} FALLOS` : 'TODO OK');
await b.close(); process.exit(fallos ? 1 : 0);
