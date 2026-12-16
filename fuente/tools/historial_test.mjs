// grok-mejoras-dic · fase 5: historial que solo crece y todas las versiones de los trabajos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entradaEntrega, cambiosDeNota, ordenarHistorial, textoEntrada } from './src/lms/historial.js';
import { idVersion, idVersionTodas, ordenarVersiones } from './src/lms/entrega.js';
import { COLECCIONES_EXTRA } from './src/lms/copia.js';

test('entrega: guarda lo enviado en ESTE intento (aunque la entrega conserve el mejor)', () => {
  const datos = { montaje: '{"mejor":1}', comprobacion: { ok: true, nota: 9 }, aciertos: '4/4' };
  const e = entradaEntrega({ grupo: 'g1', numero: 7, practica: 'n2', tipo: 'circuitos', titulo: 'Evaluación', datos, intento: { montaje: '{"este":1}', aciertos: '2/4', comprobacion: { ok: false, nota: 5 } } });
  assert.equal(e.ref, 'g1_7_n2'); assert.equal(e.al, 'g1_7'); assert.equal(e.lab, 'circuitos'); assert.equal(e.tipo, 'entrega');
  assert.equal(e.datos.montaje, '{"este":1}'); assert.equal(e.datos.comprobacion.nota, 5); assert.equal(e.datos.aciertos, '2/4');
  const s = entradaEntrega({ grupo: 'g1', numero: 7, practica: 'v7', tipo: 'vivienda', titulo: 'x', datos: { ...datos, hecho: true, raro: 1 } });
  assert.deepEqual(Object.keys(s.datos).sort(), ['aciertos', 'comprobacion', 'montaje'], 'sin intento: lo entregado, solo campos conocidos');
});
test('cambios de nota: solo los hechos desde este ordenador, con nota anterior; cada cambio una vez', () => {
  const previo = new Map([['a', 5], ['b', null], ['c', 7]]);
  const cambios = [
    { type: 'modified', id: 'a', data: { nota: 7.354, al: 'g_1', grupo: 'g', numero: 1, practica: 'n1' }, pendiente: true },
    { type: 'modified', id: 'b', data: { nota: null, comentario: 'x' }, pendiente: true }, // solo cambió el comentario
    { type: 'modified', id: 'c', data: { nota: 9 }, pendiente: false }, // lo cambió otro ordenador o el servidor
    { type: 'added', id: 'd', data: { nota: 4, al: 'g_2', grupo: 'g', numero: 2, item: 'it1' }, pendiente: true }, // nota nueva
    { type: 'added', id: 'e', data: { nota: null }, pendiente: true },
    { type: 'modified', id: 'c', data: { nota: null, grupo: 'g', numero: 3 }, pendiente: true }, // quitar nota
  ];
  const L = cambiosDeNota('notas', previo, cambios);
  assert.deepEqual(L.map((x) => [x.ref, x.antes, x.nota]), [['a', 5, 7.35], ['d', null, 4], ['c', 7, null]]);
  assert.equal(L[0].practica, 'n1'); assert.equal(L[1].item, 'it1'); assert.equal(L[2].al, 'g_3');
});
test('orden y texto del historial', () => {
  const L = ordenarHistorial([{ fecha: 3000, tipo: 'nota', antes: 5, nota: 7.25 }, { fecha: new Date(1000), tipo: 'entrega', datos: { aciertos: '2/4' } }]);
  assert.equal(L[0].tipo, 'entrega'); assert.equal(textoEntrada(L[1]), 'Nota 5 → 7,25'); assert.match(textoEntrada(L[0], 1), /Entrega 1 · 2\/4/);
});
test('versiones: todas (no solo 5); para n < 5 el id es el mismo hueco de antes', () => {
  assert.equal(idVersionTodas('t', 3), idVersion('t', 3)); assert.equal(idVersionTodas('t', 7), 't_v7'); assert.equal(idVersion('t', 7), 't_v2');
  const V = ordenarVersiones(Array.from({ length: 9 }, (_, i) => ({ n: i + 1 })));
  assert.equal(V.length, 9); assert.deepEqual(V.map((v) => v.n).slice(0, 3), [9, 8, 7]);
});
test('«Exportar todo» incluye el historial', () => { assert.ok(COLECCIONES_EXTRA.some((c) => c.col === 'historial' && c.por === 'grupo')); });
import { ordenarDocsHistorial } from './src/lms/historial.js';
test('«Exportar todo»: el historial va del más antiguo al más reciente y no pierde ninguno', () => {
  const D = (id, s) => ({ id, data: () => ({ fecha: s == null ? null : { seconds: s } }) });
  const L = [D('c', 30), D('a', 10), D('x', null), D('b', 20)];
  const R = ordenarDocsHistorial(L); assert.deepEqual(R.map((d) => d.id), ['x', 'a', 'b', 'c']); assert.equal(L[0].id, 'c', 'no cambia la lista original');
});
