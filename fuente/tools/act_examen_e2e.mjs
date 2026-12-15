// e2e: actividad «Cables» como tarea (igual que antes) y como examen (cerrado → abierto → sin ayudas → nota → entregado):
//   OUT=dir node act_examen_e2e.mjs   (levanta su propia web; PORTAL_BASE=… para usar otra)
import { chromium } from 'playwright-core';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { codigoClase } from './rutas.mjs';
import { webDePruebas } from './servidor_pruebas.mjs';
const WEB = await webDePruebas(); const base = WEB.base; const OUT = process.env.OUT || '/tmp';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cfg = leerConfig(); const code = codigoClase();
let fallos = 0; const ok = (c, t) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t); if (!c) fallos++; };
const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['portal.acceso', JSON.stringify({ version: cfg.version, hash: hashCodigo(code, cfg.salt) })]);
const pg = await ctx.newPage(); pg.on('dialog', d => d.accept()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
const go = async (h, ms = 3000) => { await pg.evaluate((h) => { location.hash = h; }, h); await pg.waitForTimeout(ms); };
const lado = () => pg.locator('#acLado').innerText();
await pg.goto(base + '#inicio'); await pg.waitForTimeout(1500);
// aula simulada (alumno): la tarea de examen existe solo cuando el profesor la abre
await pg.evaluate(() => { window.__exAbierto = false; window.__exEnt = []; window.__exHecho = null; const P = window.PORTAL; P.esProfesor = false;
  P.aula = Object.assign(P.aula || {}, { activa: () => false, actividadEstado: () => null,
    asignacionActividad: (url) => (/cables-examen$/.test(url) && window.__exAbierto ? { itemId: 'itEx', titulo: 'Examen: Cables', entregado: !!window.__exHecho, texto: window.__exHecho || '', nota: null } : null),
    entregarActividad: async (id, txt) => { window.__exEnt.push({ id, txt }); window.__exHecho = txt; },
    iniciarIntentoActividad: async () => ({ k: 1 }), /* desde v5-20261201h (oportunidades): el intento se anota al empezar */
    entregarIntentoActividad: async (id, k, res, txt) => { window.__exEnt.push({ id, txt }); window.__exHecho = txt; } }); });
// 1) la tarea sigue igual: con ayudas y corrección en cada reto
await go('#asig/eee/actividades/cables');
ok(!/Examen/.test(await lado()) && await pg.locator('[data-ac="empezar"]').count() === 1, 'tarea: la actividad de siempre (sin «Examen»)');
await pg.click('[data-ac="empezar"]'); await pg.waitForTimeout(800);
const responde = async () => { const R = await pg.evaluate(() => { const r = window.__act.ronda(); return r && { tipo: r.tipo, ok: r.ok, k: (r.correctas || [r.correcta])[0], ayuda: r.ayuda || '', exp: r.exp || '' }; }); if (!R) return null;
  if (R.tipo === 'objeto') await pg.click(`#acLado [data-ac="pieza"][data-id="${R.ok[0]}"]`);
  else if (R.tipo === 'colores') { for (const [bb, c] of [['L', 'marron'], ['N', 'azul'], ['PE', 'tierra']]) await pg.click(`#acLado [data-ac="col"][data-b="${bb}"][data-c="${c}"]`); await pg.click('#acLado [data-ac="comprobar"]'); }
  else await pg.click(`#acLado [data-ac="op"][data-k="${R.k}"]`);
  await pg.waitForTimeout(250); return R; };
await responde();
ok(await pg.locator('#acLado .ac-fb').count() === 1, 'tarea: tras contestar se ve si está bien y la explicación (ayuda)');
// 2) examen cerrado
await go('#asig/eee/actividades/cables-examen');
ok(/Examen cerrado/.test(await lado()) && await pg.locator('[data-ac="empezar"]').count() === 0, 'examen cerrado: el alumno no puede empezarlo');
await pg.screenshot({ path: OUT + '/examen_alumno_cerrado.png' });
// 3) el profesor lo abre → sin ayudas, un intento, nota y entrega
await pg.evaluate(() => { window.__exAbierto = true; }); await go('#asig/eee/actividades/cables'); await go('#asig/eee/actividades/cables-examen');
ok(/Un solo intento/.test(await lado()) && await pg.locator('[data-ac="empezar"]').count() === 1, 'examen abierto: reglas (sin ayudas, un intento, tiempo) y «Empezar el examen»');
await pg.click('[data-ac="empezar"]'); await pg.waitForTimeout(800);
let n = 0, sinAyuda = true, sinFb = true, sinSig = true;
for (let i = 0; i < 60; i++) {
  const fase = await pg.evaluate(() => window.__act.estado.fase); if (fase !== 'ronda') break;
  const R = await pg.evaluate(() => { const r = window.__act.ronda(); return { ayuda: r.ayuda || '' }; });
  const t = await lado(); if (R.ayuda && t.includes(R.ayuda)) sinAyuda = false;
  if (n === 2) await pg.screenshot({ path: OUT + '/examen_alumno_pregunta.png' });
  await responde(); n++;
  if (await pg.locator('#acLado .ac-fb').count()) sinFb = false; if (await pg.locator('#acLado [data-ac="sig"]').count()) sinSig = false;
}
ok(n >= 10, `examen: ${n} preguntas contestadas`);
ok(sinAyuda && sinFb && sinSig, 'examen: sin texto de ayuda, sin corrección ni explicación por pregunta (pasa sola a la siguiente)');
await pg.waitForTimeout(800);
const E = await pg.evaluate(() => window.__exEnt);
ok(E.length === 1 && E[0].id === 'itEx' && new RegExp(`Aciertos: ${n}/${n}`).test(E[0].txt) && /Nota: 10/.test(E[0].txt) && /^Examen/.test(E[0].txt), 'al terminar se entrega solo, una vez, con «Aciertos» y nota para el cuaderno');
ok(/Examen entregado/.test(await lado()) && await pg.locator('#acLado [data-ac="empezar"]').count() === 0, 'resultado con nota y sin «Repetir»');
await pg.screenshot({ path: OUT + '/examen_alumno_resultado.png' });
await go('#asig/eee/actividades'); await go('#asig/eee/actividades/cables-examen');
ok(/Ya has hecho este examen/.test(await lado()) && await pg.locator('[data-ac="empezar"]').count() === 0, 'un solo intento: al volver ya no se puede repetir');
// 4) tiempo agotado (prueba del profesor: no guarda)
await pg.evaluate(() => { window.PORTAL.esProfesor = true; window.__exEnt = []; }); await go('#asig/eee/actividades'); await go('#asig/eee/actividades/cables-examen');
ok(/Vista del profesor/.test(await lado()), 'profesor: puede probar el examen');
await pg.click('[data-ac="empezar"]'); await pg.waitForTimeout(600); await responde();
await pg.evaluate(() => { window.__act.estado.limite = 0.2; }); await pg.waitForTimeout(1500);
ok(await pg.evaluate(() => window.__act.estado.fase === 'fin' && window.__act.estado.porTiempo && window.__act.estado.detalle.some((d) => d.sin)), 'se acaba el tiempo: termina y las que faltan cuentan como sin contestar');
ok(await pg.evaluate(() => window.__exEnt.length === 0) && /no se guarda/.test(await lado()), 'la prueba del profesor no se entrega');
// 5) tarjeta del profesor: asignar como examen y candado
await pg.evaluate(() => { window.__lock = []; const A = window.PORTAL.aula; A.activa = () => true; A.examenActividad = () => null; A.alternarExamenActividad = async (id) => { window.__lock.push(id); }; A.asignarActividad = (o) => { window.__asig = o; }; });
await go('#asig/eee/actividades');
const card = pg.locator('.ac-card[data-act="cables"]');
ok(await card.locator('[data-asignarex="cables"]').count() === 1 && await pg.locator('.ac-card[data-act="maletin"] .ac-ex').count() === 0, 'profesor: «Asignar como examen» solo en la actividad de cables');
await card.locator('[data-asignarex="cables"]').click(); await pg.waitForTimeout(300);
ok(await pg.evaluate(() => window.__asig && window.__asig.estado === 'borrador' && /cables-examen$/.test(window.__asig.enlace) && window.__asig.categoria === 'examenes'), 'el examen se crea como tarea de actividad cerrada (borrador), con su enlace y en «Exámenes»');
await pg.evaluate(() => { window.PORTAL.aula.examenActividad = () => ({ id: 'itEx', publicado: false, n: 1 }); }); await go('#asig/eee', 1500); await go('#asig/eee/actividades');
ok(await card.locator('[data-exlock="itEx"]').count() === 1 && /Examen cerrado/.test(await card.innerText()), 'candado cerrado en la tarjeta (examen cerrado)');
await card.scrollIntoViewIfNeeded(); await card.screenshot({ path: OUT + '/examen_profesor_tarjeta.png' });
await card.locator('[data-exlock="itEx"]').click(); await pg.waitForTimeout(500);
ok(await pg.evaluate(() => window.__lock[0] === 'itEx'), 'pulsar el candado abre el examen (publica la tarea)');
ok(!errs.length, 'sin errores de página ' + errs.slice(0, 2).join(' | '));
await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
