// Capturas de demostración (solo nº de lista): cuaderno con nota automática de la evaluación de circuitos y el +1 oportunidad.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { ordenarColumnasCalif, htmlTablaCalif, enriquecerCelda } from './src/portal/cuaderno-tabla.js';
import { fmtNota } from './src/lms/modelo.js';

const OUT = (process.env.OUT || '/tmp/evop') + '/';
mkdirSync(OUT, { recursive: true });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ic = () => '';

const temas = new Map([['t1', { id: 't1', nombre: 'SA 1 · B1 (Tema 1,2,3,4)', orden: 2 }]]);
const cols0 = [
  { k: 't1e', titulo: 'SA1 · Ejercicio 1 — Tema 1', it: { tipo: 'tarea', tema: 't1', seccion: 'tareas' }, cat: 'tareas' },
  { k: 'lab:n1', lab: 'n1', titulo: 'Evaluación de circuitos · Nivel 1: LED, serie y paralelo', cat: 'practicas' },
  { k: 'lab:c1', lab: 'c1', titulo: 'Circuitos 1 · Resistencia de protección', cat: 'practicas' },
];
const { cols, grupos } = ordenarColumnasCalif(cols0, temas);
const entMejor = { nota: null, datos: { aciertos: '2/3 circuitos', comprobacion: { ok: false, nota: 6.7, intentos: [{ k: 1, a: 1, t: 3, n: 3.3, ok: false }, { k: 2, a: 2, t: 3, n: 6.7, ok: false }] } } };
const entLegado = { nota: null, datos: { aciertos: '1/3 circuitos', comprobacion: { ok: false, nota: 3.3, items: [{ ok: true }, { ok: false }, { ok: false }] } } };
const datos = {
  1: { t1e: { estado: 'nota', nota: 8, pub: true }, 'lab:n1': { estado: 'entregado', entrega: entMejor }, 'lab:c1': { estado: 'nada' } },
  2: { t1e: { estado: 'nota', nota: 6, pub: true }, 'lab:n1': { estado: 'nota', nota: 7, pub: true, entrega: entMejor }, 'lab:c1': { estado: 'entregado', entrega: { nota: 9, datos: { comprobacion: { nota: 9 } } } } },
  3: { t1e: { estado: 'nada' }, 'lab:n1': { estado: 'entregado', entrega: entLegado }, 'lab:c1': { estado: 'nada' } },
  4: { t1e: { estado: 'nota', nota: 5, pub: true }, 'lab:n1': { estado: 'nada' }, 'lab:c1': { estado: 'nada' } },
};
const tabla = htmlTablaCalif({
  cols: cols.map((c) => ({ ...c, _acts: '<div class="ap-cacts"><button class="btn tiny" type="button">Corregir</button></div>' })),
  grupos, numeros: [1, 2, 3, 4],
  valor: (c, n) => datos[n][c.k],
  esc, ic, fmtNota, pad,
  abierta: { k: 'lab:n1', n: 1 },
});
const detalle = `<aside class="pn-det" id="apDetalle">
  <h3>2.º CFGB A · nº 01</h3>
  <div class="pn-small">Evaluación de circuitos · Nivel 1: LED, serie y paralelo</div>
  <div class="pn-inf ap-ex"><b>Oportunidades:</b> ha usado 2 de 2
    <ul class="pn-small"><li>Intento 1: 1/3 · nota 3,3</li><li>Intento 2: 2/3 · nota 6,7 · <b>la mejor (la que cuenta)</b></li></ul>
    <div class="pn-acts"><button class="btn small" type="button">↺ +1 oportunidad para el nº 01</button></div>
  </div>
  <p>Las prácticas del laboratorio (ESP32 y Circuitos) se califican en la pestaña Entregas.</p>
</aside>`;

const aulaCss = readFileSync('../../css/aula.css', 'utf8');
const iosCss = readFileSync('../../css/ios.css', 'utf8');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cuaderno · oportunidades de evaluación (demostración)</title>
<style>${iosCss}\n${aulaCss}
body { margin: 0; background: #e8eef3; font-family: system-ui, "Segoe UI", sans-serif; color: #24303a; }
.demo { padding: 20px 24px 28px; }
.demo h1 { font-size: 22px; margin: 0 0 6px; }
.demo .pn-small { color: #506C88; margin: 0 0 14px; font-size: 13.5px; }
.demo-wrap { display: grid; grid-template-columns: 1fr 320px; gap: 16px; align-items: start; }
#apDetalle { background: #fff; border-radius: 16px; padding: 16px 18px; box-shadow: 0 1px 4px rgba(20,40,60,.08); }
#apDetalle h3 { margin: 0 0 4px; font-size: 18px; }
.pn-inf { margin: 12px 0; padding: 10px 12px; border-radius: 12px; background: #f3f6f9; }
.pn-acts { margin-top: 10px; }
.btn { font: inherit; font-weight: 650; padding: 6px 10px; border-radius: 10px; border: 1px solid #c9d4de; background: #fff; }
@media (max-width: 900px) { .demo-wrap { grid-template-columns: 1fr; } }
</style></head><body>
<div class="demo">
  <h1>Cuaderno de calificaciones</h1>
  <p class="pn-small">Demostración · grupo 2.º CFGB A · EEE · solo nº de lista. En «Evaluación de circuitos · Nivel 1», cifra en gris = nota automática del mejor intento (la del profesor, si la hay, manda: nº 02).</p>
  <div class="demo-wrap">
    <div class="ap-tabla-wrap" id="apTablaW">${tabla}</div>
    ${detalle}
  </div>
</div></body></html>`;
writeFileSync(OUT + 'evop_cuaderno_demo.html', html);

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage();
await pg.goto('file://' + OUT + 'evop_cuaderno_demo.html');
await pg.waitForTimeout(400);
await pg.locator('.demo-wrap').screenshot({ path: OUT + 'evop_cuaderno.png' });
await pg.locator('#apDetalle').screenshot({ path: OUT + 'evop_cuaderno_detalle.png' });
await ctx.close();
await b.close();
console.log('OK capturas en', OUT);
