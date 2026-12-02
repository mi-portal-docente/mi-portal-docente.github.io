// E2E: oportunidades solo en la Evaluación de circuitos (tarjeta del profesor, límite del alumno, mejor nota).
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

await pg.goto(base + '#inicio'); await wait(1200);
await pg.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('circ:')).forEach(k => localStorage.removeItem(k)));
await go('#eee/circuitos', 1800);
await go('#eee/circuitos/c13', 2800);
await pg.waitForSelector('[data-act="solution"]', { timeout: 15000 });
await pg.click('[data-act="solution"]'); await wait(600);
const sol = await pg.evaluate(() => window.__circ ? JSON.stringify(window.__circ.model) : 'null');
ok('Hay solución de la práctica 13 para el circuito 1', sol !== 'null' && JSON.parse(sol).parts?.length > 0);

// ---- Profesor: control «Oportunidades» en las tarjetas de evaluación ----
await pg.evaluate(() => {
  const G = [{ id: 'gDemo', nombre: '2.º CFGB A', apartados: ['evaluacion:n1,n2,n3,n4,n5'] }];
  window.__apts = [];
  window.PORTAL.rol = 'profesor';
  window.PORTAL.circ = {
    grupos: () => G.map((g) => ({ id: g.id, nombre: g.nombre, apartados: g.apartados.slice() })),
    guardarApartados: async (id, ap) => { const g = G.find((x) => x.id === id); if (g) g.apartados = ap.slice(); window.__apts.push({ id, ap: ap.slice() }); },
  };
  window.dispatchEvent(new Event('portal-aula'));
});
await go('#eee/circuitos/evaluacion', 1500);

const profe = await pg.evaluate(() => {
  const sels = [...document.querySelectorAll('select[data-evop]')].map((s) => ({ id: s.dataset.evop, v: s.value }));
  const cards = document.querySelectorAll('.cx-evcard').length;
  const txt = document.body.innerText;
  return { sels, cards, hayAyuda: /oportunidades/i.test(txt) && /cuaderno/i.test(txt), n1: document.querySelector('select[data-evop="n1"]')?.value };
});
ok('Tarjetas de evaluación: selector Oportunidades (1–10) en cada nivel, por defecto 1',
  profe.cards >= 4 && profe.sels.length >= 4 && profe.sels.every((s) => s.v === '1') && profe.n1 === '1' && profe.hayAyuda,
  JSON.stringify({ cards: profe.cards, n: profe.sels.length, n1: profe.n1 }));

await pg.locator('select[data-evop="n1"]').selectOption('2'); await wait(400);
const guardado = await pg.evaluate(() => ({ apts: window.__apts, v: document.querySelector('select[data-evop="n1"]')?.value, meta: document.querySelector('.cx-evcard[href$="/n1"]')?.innerText || '' }));
ok('Al elegir 2 oportunidades en el nivel 1 se guarda el token evop y la tarjeta lo muestra',
  guardado.v === '2' && (guardado.apts[0]?.ap || []).some((x) => x === 'evop:n1=2' || String(x).includes('n1=2')) && /2 oportunidades/.test(guardado.meta),
  JSON.stringify(guardado));

await pg.locator('.cx-evcard[href$="/n1"]').screenshot({ path: OUT.replace(/\/?$/, '/') + 'evop_tarjeta_profe.png' });
await pg.screenshot({ path: OUT.replace(/\/?$/, '/') + 'evop_tarjetas_profe.png', fullPage: false });

// Las prácticas guiadas no tienen el control
await go('#eee/circuitos', 1200);
ok('Las prácticas guiadas no tienen selector de oportunidades',
  await pg.evaluate(() => !document.querySelector('select[data-evop]') && !document.querySelector('.cx-evop')));

// ---- Alumno: por defecto 1, tras enviar no puede repetir ----
await pg.evaluate(() => {
  window.__ents = {};
  window.PORTAL.rol = 'alumno';
  window.PORTAL.alId = () => 'gDemo_3';
  window.PORTAL.estadoEntrega = (id) => window.__ents[id] || null;
  window.PORTAL.entregar = async (o) => { window.__ents[o.practica] = { practica: o.practica, nota: null, fecha: Date.now(), datos: o.datos, al: 'gDemo_3', grupo: 'gDemo', numero: 3 }; };
  window.PORTAL_SESION = { apartados: ['evaluacion:n1,n2,n3,n4,n5'], numero: 3, grupo: 'Demo' };
  window.dispatchEvent(new Event('portal-apartados'));
});
await pg.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('circ:')).forEach(k => localStorage.removeItem(k)));
await go('#eee/circuitos/evaluacion', 1200);
ok('Alumno con 1 oportunidad: las tarjetas no muestran el selector del profesor',
  await pg.evaluate(() => !document.querySelector('select[data-evop]') && !document.querySelector('.cx-evop')));

await go('#eee/circuitos/n1', 2500);
await pg.evaluate((s) => { const L = window.__circ; L.model = L.sanitize(JSON.parse(s)); L.sync(); L.saveNow(); }, sol);
ok('Antes de enviar (1 oportunidad) no hay «Volver a intentarlo» y el aviso es el de siempre',
  await pg.evaluate(() => !document.querySelector('[data-act="solo-otra"]') && /ya no se puede cambiar/i.test(document.body.innerText)));

await pg.click('[data-act="solo-enviar"]'); await wait(400); await aceptar(); await wait(1500);
const env1 = await pg.evaluate(() => ({
  nota: document.querySelector('.cx-evnota b')?.textContent,
  otra: !!document.querySelector('[data-act="solo-otra"]'),
  intentos: window.__ents.n1?.datos?.comprobacion?.intentos?.length,
  n: window.__ents.n1?.datos?.comprobacion?.nota,
}));
ok('Al enviar con 1 oportunidad: hay nota, se guarda 1 intento y no aparece repetir',
  env1.nota && env1.intentos === 1 && !env1.otra, JSON.stringify(env1));

// ---- El profesor da 2 oportunidades: el alumno puede repetir y cuenta la mejor ----
await pg.evaluate(() => {
  window.PORTAL_SESION.apartados = ['evaluacion:n1,n2,n3,n4,n5', 'evop:n1=2'];
  window.dispatchEvent(new Event('portal-apartados'));
});
await wait(400);
ok('Con 2 oportunidades, tras el primer envío aparece «Volver a intentarlo»',
  await pg.evaluate(() => /Volver a intentarlo/.test(document.querySelector('[data-act="solo-otra"]')?.textContent || '') && /mejor nota/i.test(document.body.innerText)));

await pg.click('[data-act="solo-otra"]'); await wait(600);
await pg.evaluate(() => { const L = window.__circ; L.model = L.sanitize({ parts: [], wires: [] }); L.sync(); L.saveNow(); });
await pg.click('[data-act="solo-enviar"]'); await wait(400); await aceptar(); await wait(1500);
const env2 = await pg.evaluate(() => {
  const d = window.__ents.n1?.datos;
  const L = d?.comprobacion?.intentos || [];
  return { intentos: L.length, mejor: d?.comprobacion?.nota, ultimo: L[L.length - 1]?.n, montajeBest: /"parts":\s*\[\{/.test(d?.montaje || ''), notaPantalla: document.querySelector('.cx-evnota b')?.textContent };
});
ok('El segundo intento (peor) no pisa la mejor nota ni el montaje bueno; en pantalla se ve la que cuenta',
  env2.intentos === 2 && env2.mejor === env1.n && env2.ultimo === 0 && env2.montajeBest && env2.notaPantalla === '3,3', JSON.stringify(env2));

// Autónoma: sin límite nuevo (sigue pudiendo repetir). Se mira en modo de prueba (no alumno): las guiadas no exigen «hecha».
await pg.evaluate(() => { window.PORTAL.rol = 'profesor'; window.dispatchEvent(new Event('portal-aula')); });
await go('#eee/circuitos', 1200);
ok('La portada de prácticas no muestra el control de oportunidades',
  await pg.evaluate(() => !document.querySelector('select[data-evop]') && !document.querySelector('.cx-evop')));
await go('#eee/circuitos/a13', 2200);
await pg.click('[data-act="solo-enviar"]'); await wait(800);
ok('Autónoma vacía: se puede volver a intentarlo (sin límite de oportunidades)',
  await pg.evaluate(() => !!document.querySelector('[data-act="solo-otra"]') && !!document.querySelector('.cx-evres.ko') && !document.querySelector('select[data-evop]')));

ok('Sin errores de JavaScript', errs.filter((e) => !/firebase|Failed to load|net::/i.test(e)).length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(`\n${n - fallos}/${n} pruebas de oportunidades de evaluación (e2e) OK`);
if (fallos) process.exit(1);
