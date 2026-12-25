// Cierres por tiempo de pruebas y del acceso de la clase. node --test cierres_test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerFines, escribirFin, vencida, podarFines, leerCierre, conCierre, copiarFines, proximoFin, proximoCambio } from './src/lms/cierres.js';
import { evaluacionAbierta, vivEvAbierta, alternarBloqueo, alternarVivEv, sinTokens } from './src/circ/guiadas.js';
import { enHorario } from './src/portal/util.js';

const T = 1798200000000;
test('hora de cierre: se escribe, se lee y se quita sin tocar lo demás', () => {
  let a = ['circuitos', 'evaluacion:n1,n2', 'baja:eee:3'];
  a = escribirFin(a, 'n1', T); a = escribirFin(a, 've1', T + 5);
  assert.deepEqual(leerFines(a), { n1: T, ve1: T + 5 });
  assert.deepEqual(a.slice(0, 3), ['circuitos', 'evaluacion:n1,n2', 'baja:eee:3']);
  a = escribirFin(escribirFin(a, 'n1', null), 've1', null); assert.deepEqual(a, ['circuitos', 'evaluacion:n1,n2', 'baja:eee:3']);
  assert.deepEqual(leerFines(['evfin:x=1,n1=abc']), {});
});
test('una prueba con la hora pasada está cerrada, y al volver a abrirla no hereda la hora vieja', () => {
  const pas = Date.now() - 1000, fut = Date.now() + 60000;
  const a = ['evaluacion:n1,n2', 'vivev:ve1', `evfin:n1=${pas},n2=${fut},ve1=${pas}`];
  assert.equal(vencida(a, 'n1'), true); assert.equal(evaluacionAbierta(a, 'n1'), false); assert.equal(evaluacionAbierta(a, 'n2'), true); assert.equal(vivEvAbierta(a, 've1'), false);
  const b = alternarBloqueo(a, 'n1', true, [], ['n1', 'n2']); assert.equal(evaluacionAbierta(b, 'n1'), true); assert.equal(leerFines(b).n2, fut);
  const c = alternarVivEv(b, 've1', true, ['ve1']); assert.equal(vivEvAbierta(c, 've1'), true);
  const d = alternarBloqueo(c, 'n2', false, [], ['n1', 'n2']); assert.equal(leerFines(d).n2, undefined);
});
test('podar, próximo cierre y copia', () => {
  const a = [`evfin:n1=${T},n2=${T + 9},ve1=${T}`];
  assert.deepEqual(leerFines(podarFines(a, 'n', ['n2'], T - 1)), { n2: T + 9, ve1: T });
  assert.equal(proximoFin(a, T), T + 9); assert.equal(proximoFin([], T), null);
  assert.deepEqual(copiarFines(['circuitos'], a), ['circuitos', a[0]]);
});
test('los candados nuevos no son laboratorios', () => {
  assert.deepEqual(sinTokens(['circuitos', `evfin:n1=${T}`, `cierre:${T}`]), ['circuitos']);
  assert.equal(leerCierre(conCierre(['circuitos'], T)), T); assert.equal(leerCierre(conCierre(conCierre([], T), null)), null);
});
test('horario: próximo cambio coherente con enHorario', () => {
  const h = { dias: [1, 2, 3, 4, 5], desde: 480, hasta: 870, offset: 60 };
  for (let i = 0; i < 400; i++) {
    const t = T + i * 37 * 60000; const r = proximoCambio(h, t);
    assert.equal(r.abierto, enHorario(h, t)); assert.ok(r.cambio > t);
    assert.equal(enHorario(h, r.cambio), !r.abierto); assert.equal(enHorario(h, r.cambio - 1), r.abierto);
  }
  assert.deepEqual(proximoCambio(null, T), { abierto: true, cambio: null });
});
