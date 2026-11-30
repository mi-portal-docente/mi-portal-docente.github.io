// EEE · 30/11/2026: ejercicios de clase de los temas 1, 2 y 3 (JSON para «Importar JSON»), dibujos del tema 3,
// actividades 3D en Laboratorio (solo al leer) y repaso del libro. node --test eee_t3_test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'fs';
import { leerJSON } from './src/lms/elemento.js';
import './src/lms/motores/interactiva.js';
import './src/lms/motores/explicacion.js';
import { validarPregunta, separarPregunta } from './src/lms/preguntas.js';
import { corregirExamen } from './src/lms/modelo.js';
import { valoresAlumno, evaluarFormula } from './src/lms/formula.js';
import { seccionDe, vistaNueva, seccionesDe, esActividad3D } from './src/lms/secciones.js';
import { REPASO_LIBRO, repasoLibroHTML } from './src/act/repaso-libro.js';

const RAIZ = new URL('../../', import.meta.url);
const txt = readFileSync(new URL('./src/lms/semilla/eee_t3_ejercicios_clase.json', import.meta.url), 'utf8');
const J = JSON.parse(txt);
const semilla = JSON.parse(readFileSync(new URL('./src/lms/semilla/eee.json', import.meta.url), 'utf8'));

test('el JSON se importa sin errores: 6 elementos de «Ejercicios en clase» en el tema de la SA1', () => {
  const r = leerJSON(txt); assert.deepEqual(r.errores, []);
  assert.equal(r.elementos.length, 6);
  const temaSA1 = semilla.temas.find((t) => /^SA 1- B1/.test(t.nombre)).nombre;
  for (const e of J.elementos) { assert.equal(e.seccion, 'clase', e.titulo); assert.equal(e.tema, temaSA1, e.titulo); assert.equal(e.formato, 'superprofe/elemento@1'); }
  assert.deepEqual(J.elementos.map((e) => e.tipo), ['explicacion', 'interactiva', 'interactiva', 'interactiva', 'interactiva', 'interactiva']);
  assert.ok(J.elementos.filter((e) => /^Tema 3/.test(e.titulo)).length >= 4);
  assert.ok(J.elementos.some((e) => /^Tema 1/.test(e.titulo)) && J.elementos.some((e) => /^Tema 2/.test(e.titulo)));
});
test('la copia para descargar (materiales/) es igual que la de las pruebas', () => {
  assert.equal(readFileSync(new URL('materiales/eee/sa1/EEE_ejercicios_clase_T1_T2_T3_importar.json', RAIZ), 'utf8'), txt);
});
test('todas las imágenes existen en el portal y son dibujos propios (SVG)', () => {
  const imgs = new Set(); const mira = (o) => { if (Array.isArray(o)) o.forEach(mira); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'imagen' && typeof v === 'string') imgs.add(v); else mira(v); } };
  mira(J); assert.ok(imgs.size >= 12);
  for (const u of imgs) { assert.match(u, /^img\/eee\/t3\/t3_[\w]+\.svg$/); assert.ok(existsSync(new URL(u, RAIZ)), u); const s = readFileSync(new URL(u, RAIZ), 'utf8'); assert.match(s, /^<svg /); assert.match(s, /aria-label="/); }
});
test('el tema 3 es gráfico: casi todas las preguntas de Ohm llevan dibujo', () => {
  const ohm = J.elementos.find((e) => /ley de Ohm con dibujos/.test(e.titulo)).contenido.preguntas;
  assert.ok(ohm.filter((q) => q.imagen).length >= ohm.length - 3);
  const tipos = new Set(ohm.map((q) => q.tipo)); for (const t of ['numerica', 'variables', 'test', 'zonas', 'tabla', 'huecos']) assert.ok(tipos.has(t), t);
  const exp = J.elementos[0].contenido.diapositivas; assert.ok(exp.filter((d) => d.imagen).length >= 9); assert.ok(exp.some((d) => d.lab === '#eee/circuitos'));
});
// Respuesta correcta de cada tipo, a partir de la pregunta del profesor
function correcta(q, ctx) {
  switch (q.tipo) {
    case 'test': case 'vf': return q.correcta;
    case 'numerica': return String(q.valor);
    case 'variables': return String(evaluarFormula(q.formula, valoresAlumno(q.variables, ctx.s, q.id)));
    default: return undefined;
  }
}
test('autocorrección: la respuesta correcta da el punto en test, V/F, numéricas y datos por alumno', () => {
  let n = 0;
  for (const e of J.elementos.filter((x) => x.tipo === 'interactiva')) for (const [i, q0] of e.contenido.preguntas.entries()) {
    const q = validarPregunta(q0, i, (r, t) => { throw new Error(`${e.titulo} · ${q0.id}: ${t}`); });
    for (const s of [1, 77, 12345]) {
      const ctx = { s }; const r = correcta(q0, ctx); if (r === undefined) continue;
      const sp = separarPregunta(q); const c = corregirExamen([sp.publica], { [q.id]: sp.clave }, { [q.id]: r }, {}, ctx);
      assert.equal(c.puntos, c.max, `${q0.id} (${q0.tipo}) con ${r}`); n++;
      const mal = q0.tipo === 'test' ? (q0.correcta + 1) % q0.opciones.length : q0.tipo === 'vf' ? !q0.correcta : String(Number(r) * 3 + 7);
      const c2 = corregirExamen([sp.publica], { [q.id]: sp.clave }, { [q.id]: mal }, {}, ctx); assert.equal(c2.puntos, 0, `${q0.id} mal`);
    }
  }
  assert.ok(n >= 90, String(n));
});
test('cuentas de Ohm bien hechas (V = I × R) en las numéricas con dibujo', () => {
  const P = Object.fromEntries(J.elementos.flatMap((e) => e.contenido.preguntas || []).map((q) => [q.id, q]));
  assert.equal(P.o1.valor, 12 / 6); assert.equal(P.o2.valor, 0.5 * 24); assert.equal(P.o3.valor, 12 / 3);
  assert.equal(P.o10.valor, 8 / 2); assert.equal(P.s1.valor, 2 + 4); assert.equal(P.s2.valor, 12 / 6); assert.equal(P.s4.valor, 2 * 2);
  assert.equal(P.s6.valor, 12 / 6); assert.equal(P.s7.valor, 2 * (12 / 6)); assert.equal(P.s8.valor, 6 / 2); assert.equal(P.p11.valor, 230 * 0.5);
  // tabla: cada fila cumple V = I × R
  for (const f of P.o13.filas) { const [V, I, R] = f.map((c) => Number(String(c).replace(/\[\[|\]\]/g, ''))); assert.equal(V, I * R); }
  // zonas del selector: una sola correcta y dentro de la imagen
  for (const id of ['o16', 'o17']) { const Z = P[id].zonas; assert.equal(Z.filter((z) => z.correcta).length, 1); for (const z of Z) assert.ok(z.x + z.w <= 100 && z.y + z.h <= 100); }
  assert.match(P.o16.zonas.find((z) => z.correcta).nombre, /continua/); assert.match(P.o17.zonas.find((z) => z.correcta).nombre, /Resistencia/);
});
test('actividades 3D → Laboratorio al leer (tarea y examen); lo demás se queda donde estaba', () => {
  const tarea = { tipo: 'actividad', enlaces: [{ t: 'Cables', u: '#asig/eee/actividades/cables' }] };
  const examen = { tipo: 'actividad', enlaces: [{ t: 'Cables', u: '#asig/eee/actividades/cables-examen' }] };
  assert.equal(seccionDe(tarea), 'laboratorio'); assert.equal(seccionDe(examen), 'laboratorio'); assert.equal(esActividad3D(tarea), true);
  assert.equal(seccionDe({ ...tarea, seccion: 'clase' }), 'clase'); // si el profesor eligió sección, manda la suya
  assert.equal(seccionDe({ tipo: 'actividad', enlaces: [{ u: 'https://ejemplo.es' }] }), 'clase');
  assert.equal(seccionDe({ tipo: 'interactiva' }), 'clase'); assert.equal(seccionDe({ tipo: 'tarea', enlaces: [{ u: '#asig/eee/actividades/cables' }] }), 'tareas');
  const V = seccionesDe(null, 'eee'); assert.equal(vistaNueva('actividades', { visibles: V }), 'laboratorio');
  assert.equal(vistaNueva('actividades', { visibles: V.filter((s) => s.id !== 'laboratorio') }), 'avisos'); // Laboratorio oculto → la primera visible
});
test('repaso del libro (temas 1 y 2): fichas, enlaces a las actividades y sin emoji', () => {
  const T = REPASO_LIBRO.eee; assert.deepEqual(T.map((t) => t.tema), ['Tema 1', 'Tema 2']);
  const h = repasoLibroHTML('eee');
  assert.match(h, /href="#asig\/eee\/actividades\/maletin"/); assert.match(h, /href="#asig\/eee\/actividades\/cables"/);
  assert.match(h, /H07V-K/); assert.match(h, /amarillo-verde/); assert.match(h, /Pozidriv/); assert.match(h, /1000 V/);
  assert.equal(/\p{Extended_Pictographic}/u.test(h.replace(/<svg[\s\S]*?<\/svg>/g, '')), false);
  assert.equal(repasoLibroHTML('tic1'), '');
  assert.ok(T.every((t) => t.fichas.length >= 4));
});
