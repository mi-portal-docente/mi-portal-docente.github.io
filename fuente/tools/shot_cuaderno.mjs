// Capturas del cuaderno de calificaciones (datos de demostración: solo nº de lista, sin nombres).
//   OUT=dir node shot_cuaderno.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { textoResultado } from './src/act/resultado.js';
import { ordenarColumnasCalif, htmlTablaCalif } from './src/portal/cuaderno-tabla.js';
import { fmtNota } from './src/lms/modelo.js';

const OUT = (process.env.OUT || '/tmp/cuaderno') + '/';
mkdirSync(OUT, { recursive: true });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ic = () => '';

const temas = new Map([
  ['t1', { id: 't1', nombre: 'SA 1 · B1 (Tema 1,2,3,4)', orden: 2 }],
  ['t2', { id: 't2', nombre: 'BLOQUE 2. Conmutación y componentes', orden: 3 }],
]);
const cols0 = [
  { k: 'evini', titulo: 'Evaluación inicial', it: { tipo: 'tarea', seccion: 'tareas' }, cat: 'tareas' },
  { k: 't1e', titulo: 'SA1 · Ejercicio 1 — Tema 1. Mi tablero eléctrico', it: { tipo: 'tarea', tema: 't1', seccion: 'tareas' }, cat: 'tareas' },
  { k: 't1x', titulo: 'Examen escrito del tema 1', it: { tipo: 'examen', tema: 't1', seccion: 'examenes', sinExternos: true }, cat: 'examenes' },
  { k: 't3t', titulo: 'SA1-Test 1, tema 3', it: { tipo: 'cuestionario', tema: 't1', seccion: 'test' }, cat: 'test' },
  { k: 't5c', titulo: 'B2. Cuestionario. Tema 5.', it: { tipo: 'cuestionario', tema: 't2', seccion: 'test' }, cat: 'test' },
  { k: 'b2t', titulo: 'B2. Tarea 0. Detectives eléctricos', it: { tipo: 'tarea', tema: 't2', seccion: 'tareas' }, cat: 'tareas' },
  { k: 'c3d', titulo: 'Circuitos 3D · práctica evaluable', it: { tipo: 'actividad', seccion: 'laboratorio', enlaces: [{ u: '#asig/eee/actividades/circuitos' }] }, cat: 'practicas' },
  { k: 'viv', titulo: 'Instalación de vivienda · SA1', it: { tipo: 'actividad', seccion: 'laboratorio', enlaces: [{ u: '#asig/eee/actividades/vivienda' }] }, cat: 'practicas' },
];
const { cols, grupos } = ordenarColumnasCalif(cols0, temas);
const autoTxt = textoResultado({ titulo: 'Circuitos 3D · práctica evaluable' }, 16, 20); // nota 8
const datos = {
  1: { evini: { estado: 'nota', nota: 7, pub: true }, t1e: { estado: 'nota', nota: 8.5, pub: true }, t1x: { estado: 'nota', nota: 4, pub: false }, t3t: { estado: 'nota', nota: 9, pub: true }, t5c: { estado: 'nada' }, b2t: { estado: 'entregado' }, c3d: { estado: 'entregado', tr: { texto: autoTxt } }, viv: { estado: 'nada' } },
  2: { evini: { estado: 'nota', nota: 6, pub: true }, t1e: { estado: 'nota', nota: 5, pub: true }, t1x: { estado: 'nota', nota: 6.5, pub: true }, t3t: { estado: 'entregado' }, t5c: { estado: 'nota', nota: 3, pub: true }, b2t: { estado: 'nota', nota: 7, pub: true }, c3d: { estado: 'nota', nota: 9, pub: true }, viv: { estado: 'curso' } },
  3: { evini: { estado: 'nada' }, t1e: { estado: 'nota', nota: 10, pub: true }, t1x: { estado: 'devuelto' }, t3t: { estado: 'nota', nota: 8, pub: false }, t5c: { estado: 'nota', nota: 8, pub: true }, b2t: { estado: 'borrador' }, c3d: { estado: 'entregado', tr: { texto: textoResultado({ titulo: 'C' }, 7, 20) } }, viv: { estado: 'entregado', tr: { texto: textoResultado({ titulo: 'V' }, 18, 20) } } },
  4: { evini: { estado: 'nota', nota: 4.5, pub: true }, t1e: { estado: 'entregado' }, t1x: { estado: 'nada' }, t3t: { estado: 'nada' }, t5c: { estado: 'nada' }, b2t: { estado: 'nada' }, c3d: { estado: 'entregado', tr: { texto: textoResultado({ titulo: 'C' }, 20, 20) } }, viv: { estado: 'nada' } },
};
const tabla = htmlTablaCalif({
  cols: cols.map((c) => ({ ...c, _acts: '<div class="ap-cacts"><button class="btn tiny" type="button">Corregir</button></div>' })),
  grupos, numeros: [1, 2, 3, 4],
  valor: (c, n) => datos[n][c.k],
  esc, ic, fmtNota, pad,
});
const aulaCss = readFileSync('../../css/aula.css', 'utf8');
const iosCss = readFileSync('../../css/ios.css', 'utf8');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cuaderno de calificaciones (demostración)</title>
<style>${iosCss}\n${aulaCss}
body { margin: 0; background: #e8eef3; font-family: system-ui, "Segoe UI", sans-serif; color: #24303a; }
.demo { padding: 20px 24px 28px; }
.demo h1 { font-size: 22px; margin: 0 0 6px; }
.demo .pn-small { color: #506C88; margin: 0 0 14px; font-size: 13.5px; }
</style></head><body>
<div class="demo">
  <h1>Cuaderno de calificaciones</h1>
  <p class="pn-small">Demostración · grupo 2.º CFGB A · EEE · solo nº de lista, sin nombres. Cifra en gris = nota automática de la actividad (la que vio el alumno).</p>
  <div class="ap-tabla-wrap" id="apTablaW">${tabla}</div>
</div></body></html>`;
writeFileSync(OUT + 'cuaderno_demo.html', html);

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const shot = async (name, viewport, scroll) => {
  const ctx = await b.newContext({ viewport });
  const pg = await ctx.newPage();
  await pg.goto('file://' + OUT + 'cuaderno_demo.html');
  await pg.waitForTimeout(400);
  if (scroll) await pg.evaluate(() => { const w = document.querySelector('#apTablaW'); w.scrollLeft = w.scrollWidth; });
  await pg.waitForTimeout(200);
  await pg.locator('#apTablaW').screenshot({ path: OUT + name });
  await ctx.close();
};
await shot('cuaderno_escritorio.png', { width: 1440, height: 900 });
await shot('cuaderno_tablet.png', { width: 1024, height: 820 });
await shot('cuaderno_tablet_scroll.png', { width: 1024, height: 820 }, true);
await b.close();
console.log('OK capturas en', OUT);
