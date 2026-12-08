// Pruebas de «Cuenta para la evaluación» (solo configuración y presentación). node --test evaluable_test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claveEval, noCuentan, cuenta, listaConMarca, parcheEval, filtrarVista, gruposDe, categoriaColumna, apilarPorCategoria, MAX_NO_CUENTAN } from './src/lms/evaluable.js';
import { htmlTablaCalif, ordenarColumnasCalif } from './src/portal/cuaderno-tabla.js';
import { seccionesDe } from './src/lms/secciones.js';

const COLS = [
  { k: 'itT1', it: { id: 'itT1', tipo: 'cuestionario', seccion: 'test' }, titulo: 'Test tema 1' },
  { k: 'itEx', it: { id: 'itEx', tipo: 'examen', seccion: 'examenes' }, titulo: 'Examen tema 1' },
  { k: 'lab:c13', lab: 'c13', titulo: 'Práctica guiada 13' },
  { k: 'lab:a2', lab: 'a2', titulo: 'Práctica autónoma 2' },
  { k: 'lab:n1', lab: 'n1', titulo: 'Evaluación circuitos 3D · nivel 1' },
];

test('por defecto todo cuenta (sin configuración o con la de siempre)', () => {
  assert.equal(noCuentan(null, 'eee').size, 0);
  assert.equal(noCuentan({ activas: ['eee'], asig: { eee: [{ id: 'test' }] } }, 'eee').size, 0);
  for (const c of COLS) assert.equal(cuenta(undefined, 'eee', c.k), true);
  assert.deepEqual(filtrarVista(COLS, noCuentan(null, 'eee'), 'evaluable').map((c) => c.k), COLS.map((c) => c.k));
});

test('la clave no choca con las secciones de la asignatura y no las cambia', () => {
  assert.equal(claveEval('eee'), 'noeval:eee');
  const conf = { activas: ['eee'], asig: { eee: [{ id: 'test', nombre: 'Mis test' }], 'noeval:eee': ['lab:c13'] } };
  assert.deepEqual(seccionesDe(conf, 'eee'), seccionesDe({ activas: ['eee'], asig: { eee: [{ id: 'test', nombre: 'Mis test' }] } }, 'eee'));
});

test('marcar y desmarcar solo cambia la lista de la asignatura (sin duplicados, ordenada, sin mutar)', () => {
  const conf = { asig: { 'noeval:eee': ['lab:c13'], 'noeval:proy2': ['x'] } };
  const copia = JSON.stringify(conf);
  const L1 = listaConMarca(conf, 'eee', 'lab:a2', false);
  assert.deepEqual(L1, ['lab:a2', 'lab:c13']);
  assert.deepEqual(listaConMarca(conf, 'eee', 'lab:c13', false), ['lab:c13']);
  assert.deepEqual(listaConMarca(conf, 'eee', 'lab:c13', true), []);
  assert.deepEqual(listaConMarca(conf, 'eee', '', false), ['lab:c13']);
  assert.equal(JSON.stringify(conf), copia);
  assert.deepEqual(parcheEval('eee', L1), { asig: { 'noeval:eee': ['lab:a2', 'lab:c13'] } });
  assert.equal(parcheEval('eee', Array.from({ length: 999 }, (_, i) => 'k' + i)).asig['noeval:eee'].length, MAX_NO_CUENTAN);
});

test('vista «Trabajo de clase» = todo; «Evaluable» = solo lo que cuenta (sin mutar las columnas)', () => {
  const no = new Set(['lab:c13', 'lab:a2']);
  const antes = JSON.stringify(COLS);
  assert.equal(filtrarVista(COLS, no, 'todo').length, 5);
  assert.deepEqual(filtrarVista(COLS, no, 'evaluable').map((c) => c.k), ['itT1', 'itEx', 'lab:n1']);
  assert.equal(JSON.stringify(COLS), antes);
});

test('los grupos de cabecera se recalculan y suman las columnas filtradas', () => {
  const { cols } = ordenarColumnasCalif(COLS, new Map());
  const F = filtrarVista(cols, new Set(['lab:c13', 'lab:a2']), 'evaluable');
  const G = gruposDe(F);
  assert.equal(G.reduce((n, g) => n + g.span, 0), F.length);
});

test('categorías del listado apilado: test, exámenes (con la evaluación 3D) y laboratorio', () => {
  assert.equal(categoriaColumna(COLS[0]), 'test');
  assert.equal(categoriaColumna(COLS[1]), 'examenes');
  assert.equal(categoriaColumna(COLS[2]), 'laboratorio');
  assert.equal(categoriaColumna(COLS[4]), 'examenes');
  const A = apilarPorCategoria(COLS, (c) => ({ estado: c.k === 'itEx' ? 'nota' : 'nada', nota: 7 }));
  assert.deepEqual(A.map((x) => x.id), ['test', 'examenes', 'laboratorio']);
  assert.deepEqual(A.find((x) => x.id === 'examenes').filas.map((f) => f.c.k), ['itEx', 'lab:n1']);
  assert.equal(A.reduce((n, x) => n + x.filas.length, 0), COLS.length);
});

test('la tabla de siempre no cambia si no se pide «ver todo»; con él, el nº es un botón', () => {
  const base = { cols: [{ k: 'a', titulo: 'A' }], grupos: [{ id: 'g', titulo: 'G', span: 1 }], numeros: [1, 2], valor: () => ({ estado: 'nada' }) };
  const sin = htmlTablaCalif(base);
  assert.ok(!sin.includes('data-ap="verAlumno"'));
  assert.ok(sin.includes('<th class="ap-n" scope="row">01</th>'));
  const con = htmlTablaCalif({ ...base, verAlumno: true });
  assert.ok(con.includes('data-ap="verAlumno" data-n="2"'));
  assert.ok(htmlTablaCalif({ ...base, cols: [{ k: 'a', titulo: 'A', _noeval: true }] }).includes('ap-noeval'));
});
