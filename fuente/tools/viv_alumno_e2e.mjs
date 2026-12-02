// e2e (01/12/2026) · Pasada como alumno del SA1 en el tablero: tirar TODOS los cables pinchando bornes (con clic algo desviado),
// pelar y apretar cada extremo con las herramientas, en escritorio (ratón) y en tablet (táctil).
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=dir node viv_alumno_e2e.mjs
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
const base = process.env.PORTAL_BASE || 'http://127.0.0.1:8777/index.html'; const OUT = (process.env.OUT || '/tmp') + '/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };
for (const modo of (process.env.MODOS || 'escritorio,tablet').split(',')) {
  const tab = modo === 'tablet';
  const ctx = await b.newContext(tab ? { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: false } : { viewport: { width: 1440, height: 900 } });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
  await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('vvInit')) { Object.keys(localStorage).filter((x) => x.startsWith('viv:')).forEach((x) => localStorage.removeItem(x)); sessionStorage.setItem('vvInit', '1'); } localStorage.setItem(k, v); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('dialog', (d) => d.accept());
  const wait = (ms) => pg.waitForTimeout(ms);
  const visor = () => pg.evaluate(() => !document.querySelector('.vv-visor').hidden);
  const toque = async (s) => { if (tab) await pg.touchscreen.tap(s.x, s.y); else { await pg.mouse.move(s.x, s.y, { steps: 2 }); await pg.mouse.down(); await pg.mouse.up(); } await wait(350); };
  const scr = async (r, ex, ey) => { const q = await pg.evaluate(([p, t]) => window.__viv.pantallaBorne(p, t), [r.p, r.t]); return q && { x: q.x + ex, y: q.y + ey }; };
  await pg.goto(base + '#inicio'); await wait(1200);
  await pg.evaluate(() => { location.hash = '#eee/vivienda/tablero'; }); await wait(3500);
  const sol = await pg.evaluate(() => { const v = window.__viv; v.cargarSolucion(); const cs = v.m.cables.map((c) => ({ a: c.a, b: c.b, color: c.color, sec: c.sec })); v.m.cables = []; v.cableIni = null; v.construir(); return cs; });
  await wait(600);
  const off = async (r) => { const t = await pg.evaluate((p) => window.__viv.m.parts.find((x) => x.id === p)?.type, r.p); return !tab && ['interruptor', 'conmutador', 'bombilla'].includes(t) ? [7, 5] : [3, 2]; }; /* en tablet, con la vista general las bocas quedan a ~10 px: el dedo debe caer cerca (o acercar con dos dedos) */ /* en la vista general, las bocas de fichas y aparamenta están juntas: el resalte indica cuál */
  const malos = []; let acercados = 0;
  for (const c of sol) {
    await pg.evaluate(([col, sec]) => { const v = window.__viv; v.color = col; v.sec = sec; }, [c.color, c.sec]);
    const n0 = await pg.evaluate(() => window.__viv.m.cables.length);
    const [ax, ay] = await off(c.a), [bx, by] = await off(c.b);
    const cam0 = await pg.evaluate(() => { const v = window.__viv; return [v.camera.position.toArray(), v.controls.target.toArray()]; });
    await toque(await scr(c.a, ax, ay)); if (!(await pg.evaluate(() => window.__viv.cableIni))) { acercados++; await wait(400); if (acercados === 1) await pg.screenshot({ path: OUT + `alumno_${modo}_cuadro_acercado.png` }); await toque(await scr(c.a, ax, ay)); } /* bocas juntas: se acerca el cuadro y se toca otra vez */
    const ini = await pg.evaluate(() => window.__viv.cableIni);
    await toque(await scr(c.b, bx, by)); if (await pg.evaluate((n0) => !!window.__viv.cableIni && window.__viv.m.cables.length === n0, n0)) { acercados++; await wait(400); await toque(await scr(c.b, bx, by)); }
    await pg.evaluate(([p, q]) => { const v = window.__viv; v.camera.position.fromArray(p); v.controls.target.fromArray(q); v.controls.update(); }, cam0); await wait(300);
    const r = await pg.evaluate(([n0, a, bb]) => { const v = window.__viv; const w = v.m.cables[v.m.cables.length - 1]; const same = (x, y) => x.p === y.p && x.t === y.t; return { n: v.m.cables.length - n0, ok: !!w && ((same(w.a, a) && same(w.b, bb)) || (same(w.a, bb) && same(w.b, a))), w: w && [w.a, w.b] }; }, [n0, c.a, c.b]);
    const vis = await visor(); if (vis) { await pg.click('[data-vis=cerrar]'); await wait(300); }
    if (!(r.n === 1 && r.ok) || vis) { malos.push(`${c.a.p}:${c.a.t}→${c.b.p}:${c.b.t} ini=${JSON.stringify(ini)} got=${JSON.stringify(r.w)} n=${r.n} visor=${vis}`); if (r.n === 1 && !r.ok) await pg.evaluate(() => window.__viv.m.cables.pop()); await pg.evaluate(() => { const v = window.__viv; v.cableIni = null; v.construir(); }); }
  }
  if (tab) ok(acercados > 0, `[tablet] con las bocas del cuadro muy juntas se acerca el cuadro (sin abrir el detalle) y se toca la boca: ${acercados} veces`);
  ok(!malos.length, `[${modo}] ${sol.length - malos.length}/${sol.length} cables tirados pinchando sus bornes` + (malos.length ? ': ' + malos.slice(0, 8).join(' | ') : ''));
  await pg.screenshot({ path: OUT + `alumno_${modo}_cables.png` });
  const ends = await pg.evaluate(() => { const v = window.__viv; const s = new Map(); v.m.cables.forEach((c) => { s.set(c.a.p + ':' + c.a.t, c.a); s.set(c.b.p + ':' + c.b.t, c.b); }); return [...s.values()]; });
  const puntas = ['PZ1', 'PZ2', 'plano3', 'plano5', 'PH1', 'PH2'];
  const mp = [], ma = [];
  for (const tool of ['pelacables', 'destornillador']) {
    await pg.evaluate((t) => { const v = window.__viv; v.tool = t; v.pelar = 'auto'; v.paleta?.(); v.construir(); }, tool);
    for (const r of ends) { const [ex, ey] = await off(r);
      const hecho = () => pg.evaluate(([r, tool]) => { const v = window.__viv; const L = v.m.cables.filter((c) => (c.a.p === r.p && c.a.t === r.t) || (c.b.p === r.p && c.b.t === r.t)); return L.length > 0 && L.every((c) => { const e = c.a.p === r.p && c.a.t === r.t ? c.ea : c.eb; return tool === 'pelacables' ? !!e && e.pel != null : !!e && e.apr === true; }); }, [r, tool]);
      if (tool === 'pelacables') { await toque(await scr(r, ex, ey)); if (!(await hecho())) { await wait(300); await toque(await scr(r, ex, ey)); await wait(700); } if (!(await hecho())) mp.push(r.p + ':' + r.t); }
      else { let okA = false; for (const pu of puntas) { await pg.evaluate((pu) => { window.__viv.punta = pu; }, pu); await toque(await scr(r, ex, ey)); await wait(300); if (await hecho()) { okA = true; break; } } if (!okA) ma.push(r.p + ':' + r.t); }
      if (await visor()) { await pg.click('[data-vis=cerrar]'); await wait(300); (tool === 'pelacables' ? mp : ma).push(r.p + ':' + r.t + '(visor)'); }
    }
  }
  ok(!mp.length, `[${modo}] pelar con la herramienta en los ${ends.length} bornes` + (mp.length ? ': ' + mp.join(', ') : ''));
  ok(!ma.length, `[${modo}] apretar con el destornillador en los ${ends.length} bornes` + (ma.length ? ': ' + ma.join(', ') : ''));
  await pg.screenshot({ path: OUT + `alumno_${modo}_pelado_apretado.png` });
  ok(!errs.length, `[${modo}] sin errores de página ` + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
