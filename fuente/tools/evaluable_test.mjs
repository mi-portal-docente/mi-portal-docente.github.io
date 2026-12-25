// Pruebas de «Cuenta para la evaluación» (solo configuración y presentación). node --test evaluable_test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claveEval, noCuentan, siCuentan, noCuentanEfectivo, cuentaPorDefecto, esLabEvaluable, cuenta, listaConMarca, parcheEval, filtrarVista, gruposDe, categoriaColumna, apilarPorCategoria, MAX_NO_CUENTAN, enCuaderno, itemEvaluable } from './src/lms/evaluable.js';
import { htmlTablaCalif, ordenarColumnasCalif } from './src/portal/cuaderno-tabla.js';
import { seccionesDe } from './src/lms/secciones.js';

const COLS = [
  { k: 'itT1', it: { id: 'itT1', tipo: 'cuestionario', seccion: 'test' }, titulo: 'Test tema 1' },
  { k: 'itEx', it: { id: 'itEx', tipo: 'examen', seccion: 'examenes' }, titulo: 'Examen tema 1' },
  { k: 'lab:c13', lab: 'c13', titulo: 'Práctica guiada 13' },
  { k: 'lab:a2', lab: 'a2', titulo: 'Práctica autónoma 2' },
  { k: 'lab:n1', lab: 'n1', titulo: 'Evaluación circuitos 3D · nivel 1' },
];

test('por defecto el aula cuenta y, en el laboratorio, solo la práctica evaluable (nN y v7–v9)', () => {
  assert.equal(noCuentan(null, 'eee').size, 0);
  assert.equal(noCuentan({ activas: ['eee'], asig: { eee: [{ id: 'test' }] } }, 'eee').size, 0);
  assert.equal(cuenta(undefined, 'eee', 'itT1'), true);
  assert.equal(cuenta(undefined, 'eee', 'itEx'), true);
  for (const k of ['lab:n1', 'lab:n3', 'lab:v7', 'lab:v8', 'lab:v9']) assert.equal(cuenta(undefined, 'eee', k), true, k);
  for (const k of ['lab:c13', 'lab:a2', 'lab:v6', 'lab:v1', 'lab:p3']) assert.equal(cuenta(undefined, 'eee', k), false, k);
  assert.equal(esLabEvaluable('n2'), true); assert.equal(esLabEvaluable('c1'), false);
  assert.deepEqual([...noCuentanEfectivo(null, 'eee', COLS)].sort(), ['lab:a2', 'lab:c13']);
  assert.deepEqual(filtrarVista(COLS, noCuentanEfectivo(null, 'eee', COLS), 'evaluable').map((c) => c.k), ['itT1', 'itEx', 'lab:n1']);
});

test('«Se evalúa» (+lab:x) hace que cuente una práctica; las marcas «No cuenta» de antes se respetan', () => {
  const conf = { asig: { 'noeval:eee': ['+lab:c13', 'lab:n1', 'itEx', 'itT1x'] } };
  assert.equal(cuenta(conf, 'eee', 'lab:c13'), true);
  assert.equal(cuenta(conf, 'eee', 'lab:a2'), false);
  assert.equal(cuenta(conf, 'eee', 'lab:n1'), false, 'marca explícita «No cuenta» sobre la evaluación');
  assert.equal(cuenta(conf, 'eee', 'itEx'), false);
  assert.deepEqual([...siCuentan(conf, 'eee')], ['lab:c13']);
  assert.ok(!noCuentan(conf, 'eee').has('+lab:c13') && noCuentan(conf, 'eee').has('lab:n1'));
  assert.deepEqual([...noCuentanEfectivo(conf, 'eee', COLS)].sort(), ['itEx', 'lab:a2', 'lab:n1']);
  // un «No cuenta» antiguo sobre una guiada sigue contando como «No cuenta» (nunca pasa a contar solo)
  assert.equal(cuenta({ asig: { 'noeval:eee': ['lab:c13'] } }, 'eee', 'lab:c13'), false);
});

test('la clave no choca con las secciones de la asignatura y no las cambia', () => {
  assert.equal(claveEval('eee'), 'noeval:eee');
  const conf = { activas: ['eee'], asig: { eee: [{ id: 'test', nombre: 'Mis test' }], 'noeval:eee': ['lab:c13'] } };
  assert.deepEqual(seccionesDe(conf, 'eee'), seccionesDe({ activas: ['eee'], asig: { eee: [{ id: 'test', nombre: 'Mis test' }] } }, 'eee'));
});

test('marcar y desmarcar solo cambia la lista de la asignatura (sin duplicados, ordenada, sin mutar)', () => {
  const conf = { asig: { 'noeval:eee': ['lab:c13'], 'noeval:proy2': ['x'] } };
  const copia = JSON.stringify(conf);
  const L1 = listaConMarca(conf, 'eee', 'itT1', false);
  assert.deepEqual(L1, ['itT1', 'lab:c13']);
  assert.deepEqual(listaConMarca(conf, 'eee', 'lab:c13', false), ['lab:c13']);
  assert.deepEqual(listaConMarca(conf, 'eee', 'lab:c13', true), ['+lab:c13']);
  assert.deepEqual(listaConMarca({ asig: { 'noeval:eee': ['+lab:c13'] } }, 'eee', 'lab:c13', false), [], 'volver a «No se evalúa» = lo de por defecto');
  assert.deepEqual(listaConMarca({ asig: { 'noeval:eee': ['lab:c13'] } }, 'eee', 'lab:c13', false), ['lab:c13'], 'la marca explícita de antes se conserva');
  assert.deepEqual(listaConMarca({ asig: { 'noeval:eee': [] } }, 'eee', 'lab:n1', false), ['lab:n1']);
  assert.deepEqual(listaConMarca({ asig: { 'noeval:eee': ['lab:n1'] } }, 'eee', 'lab:n1', true), []);
  assert.deepEqual(listaConMarca({ asig: { 'noeval:eee': ['+lab:c13'] } }, 'eee', 'lab:c13', true), ['+lab:c13']);
  assert.deepEqual(listaConMarca({ asig: { 'noeval:eee': ['+lab:a2'] } }, 'eee', 'lab:a2', false), []);
  assert.deepEqual(listaConMarca(conf, 'eee', '', false), ['lab:c13']);
  assert.equal(JSON.stringify(conf), copia);
  assert.deepEqual(parcheEval('eee', L1), { asig: { 'noeval:eee': ['itT1', 'lab:c13'] } });
  assert.equal(parcheEval('eee', Array.from({ length: 999 }, (_, i) => 'k' + i)).asig['noeval:eee'].length, MAX_NO_CUENTAN);
});

test('vista «Todo el trabajo» = todo; «Evaluable» = solo lo que cuenta (sin mutar las columnas)', () => {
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

test('«% de prácticas realizadas»: guiadas + autónomas por laboratorio, sin escribir nada', async () => {
  const { pctLabs } = await import('./src/lms/pct-labs.js');
  const { PRACTICES } = await import('./src/circ/practices.js');
  const { VIV_TODAS } = await import('./src/viv/indice.js');
  const E = [
    { practica: 'c13', datos: { comprobacion: { ok: true } } },
    { practica: 'a2', datos: { comprobacion: { ok: true } } },
    { practica: 'n1', datos: { comprobacion: { ok: true } } },
    { practica: 'v6', datos: { montaje: JSON.stringify({ practicas: { vp1: { guiada: true, autonoma: true }, vp2: { guiada: true } } }) } },
    { practica: 'p1', datos: {} }, { practica: 'p3', datos: {} },
  ];
  const copia = JSON.stringify(E);
  const R = pctLabs(E, 8);
  assert.equal(JSON.stringify(E), copia);
  assert.deepEqual(R.circ, { hechas: 3, total: PRACTICES.length * 2, pct: Math.round(300 / (PRACTICES.length * 2)) });
  assert.deepEqual(R.viv, { hechas: 3, total: VIV_TODAS.length * 2, pct: Math.round(300 / (VIV_TODAS.length * 2)) });
  assert.deepEqual(R.esp, { hechas: 2, total: 8, pct: 25 });
  const V = pctLabs([], 0);
  assert.equal(V.circ.pct, 0); assert.equal(V.viv.pct, 0); assert.equal(V.esp.pct, 0); assert.equal(V.esp.total, 0);
  // la evaluación (nN, v7–v9) no cuenta en el %
  assert.equal(pctLabs([{ practica: 'n1', datos: { comprobacion: { ok: true } } }, { practica: 'v7', datos: {} }], 0).circ.hechas, 0);
});

test('nombres claros del cuaderno: tipo + nombre corto + tema o laboratorio, sin ids internos', async () => {
  const N = await import('./src/lms/nombres-calif.js');
  assert.deepEqual(N.metaItem({ titulo: 'Test tema 1 · Magnitudes' }, 'test', 1), { tipo: 'Test', corto: 'Magnitudes' });
  assert.deepEqual(N.metaItem({ titulo: 'Examen tema 1' }, 'examenes', 1), { tipo: 'Examen', corto: 'Examen tema 1' });
  assert.deepEqual(N.metaItem({ titulo: 'Tarea: Ley de Ohm' }, 'tareas', null), { tipo: 'Tarea', corto: 'Ley de Ohm' });
  assert.deepEqual(N.metaItem({ titulo: 'La resistencia' }, 'clase', 2), { tipo: 'Ejercicio', corto: 'La resistencia' });
  const cat = { practicas: [{ id: 'c13', n: 13, titulo: 'Divisor de tensión' }], proyectos: [{ id: 'p3', n: 3, titulo: 'Semáforo' }] };
  assert.equal(N.metaLab('c13', cat).tipo, 'Práctica guiada'); assert.equal(N.metaLab('c13', cat).corto, 'Práctica 13: Divisor de tensión');
  assert.equal(N.metaLab('a13', cat).tipo, 'Práctica autónoma');
  assert.equal(N.metaLab('n2', cat).tipo, 'Evaluación'); assert.match(N.metaLab('n2', cat).corto, /^Nivel 2: /);
  assert.equal(N.metaLab('v8', cat).fam, 'viv'); assert.match(N.metaLab('v8', cat).corto, /^Nivel 2: /);
  assert.equal(N.metaLab('p3', cat).corto, 'Proyecto 3: Semáforo');
  for (const id of ['v1', 'v2', 'v4', 'v5', 'v6']) assert.ok(!/^v\d$/.test(N.metaLab(id, cat).corto), id);
  assert.equal(N.nombreCompleto({ grupo: { titulo: 'Tema 1' }, tipo: 'Test', corto: 'Magnitudes' }), 'Tema 1 · Test · Magnitudes');
  assert.equal(N.nombreCompleto({ grupo: { titulo: 'Tema 1' }, tipo: 'Media', corto: '' }), 'Tema 1 · Media');
  assert.ok(N.ORD_LAB.pct < N.ORD_LAB.eval && N.ORD_LAB.eval < N.ORD_LAB.guiada);
});

test('la teoría no va al cuaderno y en Simuladores solo cuentan las pruebas en modo examen', () => {
  const it = (o) => ({ id: 'x', enlaces: [], ...o }); const act = (u) => it({ tipo: 'actividad', enlaces: [{ u }] });
  for (const o of [{ tipo: 'explicacion' }, { tipo: 'material' }, { tipo: 'explicacion', seccion: 'clase' }, { tipo: 'tarea', seccion: 'teoria' }]) assert.equal(enCuaderno(it(o)), false, JSON.stringify(o));
  assert.equal(enCuaderno(it({ tipo: 'examen', seccion: 'teoria' })), true);
  for (const o of [{ tipo: 'tarea' }, { tipo: 'examen' }, { tipo: 'cuestionario' }, { tipo: 'actividad' }, { tipo: 'proyecto' }]) assert.equal(itemEvaluable(it(o)), true, JSON.stringify(o));
  assert.equal(itemEvaluable(it({ tipo: 'practica' })), false);
  assert.equal(itemEvaluable(it({ tipo: 'tarea', seccion: 'laboratorio' })), false);
  assert.equal(itemEvaluable(act('#asig/eee/actividades/cables')), false);
  assert.equal(itemEvaluable(act('#asig/eee/actividades/cables-examen')), true);
  assert.equal(itemEvaluable(it({ tipo: 'examen', seccion: 'laboratorio' })), true);
  for (const u of ['#eee/circuitos/evaluacion', '#eee/circuitos/n2', '#eee/vivienda/ve1']) assert.equal(itemEvaluable(it({ tipo: 'practica', enlaces: [{ u }] })), true, u);
  assert.equal(itemEvaluable(it({ tipo: 'practica', enlaces: [{ u: '#eee/circuitos/c3' }] })), false);
});

test('una actividad de Simuladores se puede marcar «Evaluable» a mano y volver atrás', () => {
  const p = { id: 'itP', tipo: 'practica', enlaces: [] }; const cols = [{ k: 'itP', it: p }];
  assert.equal(noCuentanEfectivo(null, 'eee', cols).has('itP'), true);
  const L = listaConMarca(null, 'eee', 'itP', true, p); assert.deepEqual(L, ['+itP']);
  const conf = { asig: { 'noeval:eee': L } };
  assert.equal(noCuentanEfectivo(conf, 'eee', cols).size, 0); assert.equal(cuenta(conf, 'eee', 'itP', p), true);
  assert.deepEqual(listaConMarca(conf, 'eee', 'itP', false, p), []);
});
