// E2E: ejercicio guiado en la Evaluación de circuitos (interruptor del profesor, modo guiado del alumno, marca «guiado»).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { SHOTS, SITE_URL, codigoClase } from './rutas.mjs';

const base = process.env.PORTAL_BASE || SITE_URL + 'index.html';
const OUT = process.env.OUT || SHOTS;
mkdirSync(OUT, { recursive: true });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
{ const c = leerConfig(); await ctx.addInitScript(([k, v]) => localStorage.setItem(k, v), ['portal.acceso', JSON.stringify({ version: c.version, hash: hashCodigo(codigoClase(), c.salt) })]); }
const pg = await ctx.newPage(); const errs = []; let fallos = 0, n = 0;
pg.on('dialog', d => d.accept()); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const ok = (t, c, i = '') => { n++; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };
const wait = (ms) => pg.waitForTimeout(ms);
const go = async (h, ms = 1500) => { await pg.evaluate(h => { location.hash = h; }, h); await wait(ms); };
const aceptar = async () => { const d = pg.locator('dialog[open] button[value="si"]'); if (await d.count()) await d.click(); };


const D = OUT.replace(/\/?$/, '/');
await pg.goto(base + '#inicio'); await wait(1200);
await pg.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('circ:')).forEach(k => localStorage.removeItem(k)));
await go('#eee/circuitos', 1800);
await go('#eee/circuitos/c13', 2800);
await pg.waitForSelector('[data-act="solution"]', { timeout: 15000 });
await pg.click('[data-act="solution"]'); await wait(600);
const sol = await pg.evaluate(() => JSON.stringify(window.__circ.model));
ok('Hay solución de la práctica 13 (circuito 1 del nivel 1)', JSON.parse(sol).parts?.length > 0);

// ---- Profesor: interruptor «Ejercicio guiado» en cada tarjeta, por defecto desactivado ----
await pg.evaluate(() => {
  const G = [{ id: 'gDemo', nombre: '2.º CFGB A', apartados: ['evaluacion:n1,n2,n3,n4,n5'] }];
  window.__apts = []; window.__G = G;
  window.PORTAL.rol = 'profesor';
  window.PORTAL.circ = {
    grupos: () => G.map((g) => ({ id: g.id, nombre: g.nombre, apartados: g.apartados.slice() })),
    guardarApartados: async (id, ap) => { const g = G.find((x) => x.id === id); if (g) g.apartados = ap.slice(); window.__apts.push({ id, ap: ap.slice() }); },
  };
  window.dispatchEvent(new Event('portal-aula'));
});
await go('#eee/circuitos/evaluacion', 1500);
const p0 = await pg.evaluate(() => ({ bs: [...document.querySelectorAll('button[data-evguia]')].map((b) => ({ id: b.dataset.evguia, on: b.getAttribute('aria-checked'), t: b.innerText })), ops: document.querySelectorAll('select[data-evop]').length }));
ok('Cada tarjeta de evaluación tiene el interruptor «Ejercicio guiado», desactivado por defecto, junto a Oportunidades',
  p0.bs.length >= 4 && p0.bs.length === p0.ops && p0.bs.every((b) => b.on === 'false' && /Ejercicio guiado: desactivado/i.test(b.t)), JSON.stringify(p0.bs[0]));
await pg.locator('.cx-evcard[href$="/n1"]').screenshot({ path: D + 'guiado_tarjeta_profe_off.png' });
await pg.locator('button[data-evguia="n1"]').click(); await wait(500);
const p1 = await pg.evaluate(() => ({ ap: window.__G[0].apartados, on: document.querySelector('button[data-evguia="n1"]')?.getAttribute('aria-checked'), t: document.querySelector('button[data-evguia="n1"]')?.innerText, otros: document.querySelector('button[data-evguia="n2"]')?.getAttribute('aria-checked'), url: location.hash }));
ok('Al activarlo en el nivel 1 se guarda en apartados (token evop con g:n1), solo en ese nivel, y no se navega a la prueba',
  p1.ap.includes('evaluacion:n1,n2,n3,n4,n5') && p1.ap.some((x) => /^evop:.*g:n1/.test(x)) && p1.on === 'true' && /activado/.test(p1.t) && p1.otros === 'false' && /evaluacion$/.test(p1.url), JSON.stringify(p1));
await pg.locator('select[data-evop="n1"]').selectOption('2'); await wait(400);
ok('Cambiar las oportunidades después no apaga el ejercicio guiado',
  await pg.evaluate(() => /g:n1/.test(window.__G[0].apartados.find((x) => x.startsWith('evop:')) || '') && /n1=2/.test(window.__G[0].apartados.find((x) => x.startsWith('evop:')) || '')));
await pg.locator('.cx-evcard[href$="/n1"]').screenshot({ path: D + 'guiado_tarjeta_profe_on.png' });
await pg.screenshot({ path: D + 'guiado_tarjetas_profe.png' });
await pg.locator('button[data-evguia="n1"]').click(); await wait(400);
ok('Desactivarlo quita g:n1 y conserva las oportunidades',
  await pg.evaluate(() => { const t = window.__G[0].apartados.find((x) => x.startsWith('evop:')) || ''; return !/g:/.test(t) && /n1=2/.test(t); }));
await pg.locator('button[data-evguia="n1"]').click(); await wait(300); // lo dejo activado para el grupo de prueba
await go('#eee/circuitos', 1200);
ok('Las prácticas guiadas de siempre no tienen el interruptor', await pg.evaluate(() => !document.querySelector('[data-evguia]')));

// ---- Alumno: sin activar no ve nada ----
await pg.evaluate(() => {
  window.__ents = {};
  window.PORTAL.rol = 'alumno'; window.PORTAL.alId = () => 'gDemo_3';
  window.PORTAL.estadoEntrega = (id) => window.__ents[id] || null;
  window.PORTAL.entregar = async (o) => { window.__ents[o.practica] = { practica: o.practica, nota: null, fecha: Date.now(), datos: o.datos, al: 'gDemo_3', grupo: 'gDemo', numero: 3 }; };
  window.PORTAL_SESION = { apartados: ['evaluacion:n1,n2,n3,n4,n5'], numero: 3, grupo: 'Demo' };
  window.dispatchEvent(new Event('portal-apartados'));
});
await pg.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('circ:')).forEach(k => localStorage.removeItem(k)));
await go('#eee/circuitos/evaluacion', 1200);
ok('Alumno con el guiado desactivado: ni interruptor del profesor ni aviso en las tarjetas', await pg.evaluate(() => !document.querySelector('[data-evguia]') && !/Modo guiado/i.test(document.body.innerText)));
await go('#eee/circuitos/n1', 2500);
ok('Alumno con el guiado desactivado: la prueba es como siempre, sin opción «Modo guiado»', await pg.evaluate(() => !document.querySelector('.cx-guia, [data-act="solo-guia"]') && !!document.querySelector('[data-act="solo-enviar"]')));

// ---- El profesor lo activa: aparece en directo, sin recargar ----
await pg.evaluate(() => { window.PORTAL_SESION.apartados = ['evaluacion:n1,n2,n3,n4,n5', 'evop:g:n1,n1=2']; window.dispatchEvent(new Event('portal-apartados')); });
await wait(500);
const a1 = await pg.evaluate(() => ({ sw: document.querySelector('[data-act="solo-guia"]')?.getAttribute('aria-checked'), t: document.querySelector('.cx-guia')?.innerText || '', paso: !!document.querySelector('#cxCur') }));
ok('Al activarlo el profesor, el alumno ve «Modo guiado» (desactivado) sin haber recargado', a1.sw === 'false' && /Modo guiado/.test(a1.t) && !a1.paso, JSON.stringify(a1));
await pg.screenshot({ path: D + 'guiado_alumno_opcion.png' });

// ---- Alumno: activa el modo guiado ----
await pg.click('[data-act="solo-guia"]'); await wait(800);
const a2 = await pg.evaluate(() => ({ sw: document.querySelector('[data-act="solo-guia"]')?.getAttribute('aria-checked'), cur: document.querySelector('#cxCur')?.innerText || '', prog: document.querySelector('.cx-guia .cx-prog span')?.innerText || '', fantasma: window.__circ.ghostG.children.length, anillos: window.__circ.guideRings.count, etiquetas: window.__circ.labels.length, enviar: !!document.querySelector('[data-act="solo-enviar"]') }));
ok('Modo guiado activado: aparece el paso 1 con su instrucción, el progreso y la silueta con la etiqueta «Aquí…» en la mesa',
  a2.sw === 'true' && /^1/.test(a2.cur) && /portapilas/i.test(a2.cur) && /0 \/ \d+ pasos/.test(a2.prog) && a2.fantasma > 0 && a2.etiquetas > 0 && a2.enviar, JSON.stringify(a2));
await pg.screenshot({ path: D + 'guiado_alumno_paso1.png' });

// Paso a paso: se coloca la primera pieza como pide el paso (sin «Hazlo por mí») y avanza al paso 2
const total = await pg.evaluate(() => window.__circ.gd().pr.steps.length);
await pg.evaluate((s) => { const L = window.__circ; const m = JSON.parse(s); const b = m.parts.find((p) => p.type === 'aa2'); L.commit(() => { L.model = L.sanitize({ parts: [b], wires: [] }); }); }, sol);
await wait(700);
const a3 = await pg.evaluate(() => ({ cur: document.querySelector('#cxCur')?.innerText || '', prog: document.querySelector('.cx-guia .cx-prog span')?.innerText || '', idx: window.__circ.gd().g.idx }));
ok('Al colocar el portapilas el guiado avanza solo al paso siguiente (cable rojo)', a3.idx === 1 && /^2/.test(a3.cur) && /cable/i.test(a3.cur) && /1 \/ \d+ pasos/.test(a3.prog), JSON.stringify(a3));

// Error: un cable que el esquema no tiene
await pg.evaluate((s) => { const L = window.__circ; const m = JSON.parse(s); const b = m.parts.find((p) => p.type === 'aa2'); L.commit(() => { L.model = L.sanitize({ parts: [b], wires: [{ id: 'wx', a: 'h:a3', b: 'h:a28', color: 'verde', kind: 'rigid' }] }); }); }, sol);
await wait(700);
const e1 = await pg.evaluate(() => ({ err: document.querySelector('.cx-gerr')?.innerText || '', modelo: window.__circ.model.wires.length }));
ok('Un cable fuera del esquema da aviso inmediato («cable que el esquema no tiene») y no se borra nada', /cable que el esquema no tiene/i.test(e1.err) && e1.modelo === 1, JSON.stringify(e1));
await pg.screenshot({ path: D + 'guiado_alumno_aviso.png' });

// Se monta la solución y se completa el circuito 1 con la simulación en marcha
await pg.evaluate((s) => { const L = window.__circ; L.commit(() => { L.model = L.sanitize(JSON.parse(s)); }); L.toggleSim(true); }, sol);
await wait(2500);
const a4 = await pg.evaluate(() => ({ ok: document.querySelector('.cx-guia .cx-ok')?.innerText || '', prog: document.querySelector('.cx-guia .cx-prog span')?.innerText || '', err: !!document.querySelector('.cx-gerr') }));
ok('Con el circuito bien montado todos los pasos quedan hechos y desaparece el aviso', /Pasos de este circuito hechos/.test(a4.ok) && /(\d+) \/ \1 pasos/.test(a4.prog) && !a4.err, JSON.stringify(a4));
await pg.screenshot({ path: D + 'guiado_alumno_completo.png' });
await pg.evaluate(() => window.__circ.toggleSim(false));
await pg.evaluate(() => window.__circ.saveNow());

// ---- El profesor lo desactiva a mitad del intento: no se rompe nada, se apaga la guía ----
const antes = await pg.evaluate(() => window.__circ.model.parts.length + '/' + window.__circ.model.wires.length);
await pg.evaluate(() => { window.PORTAL_SESION.apartados = ['evaluacion:n1,n2,n3,n4,n5', 'evop:n1=2']; window.dispatchEvent(new Event('portal-apartados')); });
await wait(500);
const d1 = await pg.evaluate(() => ({ guia: !!document.querySelector('.cx-guia'), enviar: !!document.querySelector('[data-act="solo-enviar"]'), modelo: window.__circ.model.parts.length + '/' + window.__circ.model.wires.length, gh: window.__circ.ghostG.children.length }));
ok('Si el profesor lo desactiva a mitad del intento desaparece el modo guiado, el montaje sigue intacto y se puede enviar', !d1.guia && d1.enviar && d1.modelo === antes && d1.gh === 0, JSON.stringify(d1));

// ---- Enviar: el intento queda marcado como guiado, la nota es la de siempre ----
await pg.click('[data-act="solo-enviar"]'); await wait(400); await aceptar(); await wait(1500);
const env = await pg.evaluate(() => { const d = window.__ents.n1?.datos; return { claves: Object.keys(d || {}).sort().join(','), guiado: d?.comprobacion?.guiado, g: d?.comprobacion?.intentos?.[0]?.g, nota: d?.comprobacion?.nota, nPantalla: document.querySelector('.cx-evnota b')?.textContent, aviso: /modo guiado/i.test(document.querySelector('.cx-guiado-nota')?.innerText || '') }; });
ok('El envío marca el intento como guiado (comprobacion.guiado e intentos[0].g), sin claves nuevas en datos, y la nota no cambia',
  env.guiado === true && env.g === 1 && env.claves === 'aciertos,comprobacion,montaje' && env.nota === 3.3333333333333335 || (env.guiado === true && env.g === 1 && env.claves === 'aciertos,comprobacion,montaje' && env.nPantalla === '3,3' && env.aviso), JSON.stringify(env));
await pg.screenshot({ path: D + 'guiado_alumno_enviado.png' });

// ---- Segundo intento sin guiado: no hereda la marca (nota peor: sigue contando el primero, guiado) ----
await pg.click('[data-act="solo-otra"]'); await wait(600);
await pg.evaluate(() => { const L = window.__circ; L.model = L.sanitize({ parts: [], wires: [] }); L.sync(); L.saveNow(); });
await pg.click('[data-act="solo-enviar"]'); await wait(400); await aceptar(); await wait(1500);
const env2 = await pg.evaluate(() => { const c = window.__ents.n1?.datos?.comprobacion; return { guiado: c?.guiado, g: (c?.intentos || []).map((x) => x.g || 0).join(',') }; });
ok('El segundo intento (sin guiado, peor) no pisa la marca del que cuenta; cada intento guarda la suya', env2.guiado === true && env2.g === '1,0', JSON.stringify(env2));

// ---- Marca «guiado» en la tabla del cuaderno (funciones reales de la tabla + css/aula.css) ----
const html = await pg.evaluate(async () => {
  const T = await import('./fuente/tools/src/portal/cuaderno-tabla.js');
  const ent = (g) => ({ datos: { comprobacion: { ok: true, nota: 6.67, intentos: [{ k: 1, f: 1, a: 2, t: 3, n: 6.67, ok: false, ...(g ? { g: 1 } : {}) }], ...(g ? { guiado: true } : {}) } } });
  const cols = [{ k: 'lab:n1', titulo: 'Evaluación N1', cat: 'lab' }];
  const valor = (c, n) => ({ estado: 'entregado', entrega: ent(n === 3), pub: true });
  return T.htmlTablaCalif({ cols, grupos: [{ titulo: 'Circuitos', span: 1 }], numeros: [3, 4], valor, esc: (x) => String(x ?? ''), ic: () => '', fmtNota: (n) => String(n).replace('.', ','), pad: (n) => String(n).padStart(2, '0') });
});
const pg2 = await ctx.newPage();
await pg2.setContent(`<link rel="stylesheet" href="${new URL(base).origin}/css/aula.css"><div style="padding:20px;background:#f2f5f8;width:420px"><h3 style="font:600 16px system-ui;margin:0 0 10px">Cuaderno · Evaluación N1</h3>${html}</div>`);
await pg2.waitForTimeout(800);
const marcas = await pg2.evaluate(() => [...document.querySelectorAll('tbody tr')].map((tr) => ({ n: tr.querySelector('th')?.innerText.trim(), nota: tr.querySelector('td')?.innerText.replace(/\s+/g, ' ').trim() })));
ok('En el cuaderno, la nota del nº 03 (guiado) lleva la marca «guiado» y la del nº 04 no', /guiado/.test(marcas[0].nota) && !/guiado/.test(marcas[1].nota) && /6,67/.test(marcas[0].nota) && /6,67/.test(marcas[1].nota), JSON.stringify(marcas));
await pg2.locator('table').screenshot({ path: D + 'guiado_marca_cuaderno.png' });
await pg2.close();

ok('Sin errores de JavaScript', errs.filter((e) => !/firebase|Failed to load|net::/i.test(e)).length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(`\n${n - fallos}/${n} pruebas del ejercicio guiado de evaluación (e2e) OK`);
if (fallos) process.exit(1);
