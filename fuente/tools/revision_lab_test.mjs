// Revisión del profesor en laboratorios (src/lms/revision-lab.js): node --test revision_lab_test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { notaManual, compararNotas, textoComparacion, celdaNivel, intentosConCuenta, textoIntentos, fmtNota2 } from './src/lms/revision-lab.js';
import { EVALS_VIV, modeloExamen, corregirNivelViv } from './src/viv/evaluacion.js';
import { modeloSolucion, practica } from './src/viv/practicas.js';

test('nota manual con dos decimales; vacío = sin nota (no 0)', () => {
  assert.equal(notaManual(''), null); assert.equal(notaManual('  '), null); assert.equal(notaManual(null), null);
  assert.equal(notaManual('0'), 0); assert.equal(notaManual('7,25'), 7.25); assert.equal(notaManual('6.333'), 6.33); assert.equal(notaManual('9,999'), 10);
  assert.ok(Number.isNaN(notaManual('11'))); assert.ok(Number.isNaN(notaManual('-1'))); assert.ok(Number.isNaN(notaManual('abc')));
  assert.equal(fmtNota2(7.256), '7,26'); assert.equal(fmtNota2(null), '');
});
test('comparar nota recibida y recalculada', () => {
  assert.deepEqual(compararNotas(7, 7), { recibida: 7, recalculada: 7, coinciden: true, diferencia: 0 });
  const C = compararNotas(0, 6.5); assert.equal(C.coinciden, false); assert.equal(C.diferencia, 6.5);
  assert.match(textoComparacion(C), /No coinciden: recibida 0, recalculada 6,5 \(\+6,5\)/);
  assert.match(textoComparacion(compararNotas(null, 5)), /no traía nota/); assert.match(textoComparacion(compararNotas(5, null)), /no trae el montaje/);
});
test('sin nota frente a no presentado', () => {
  assert.equal(celdaNivel(null).k, 'np'); assert.equal(celdaNivel(undefined).t, 'NP');
  assert.equal(celdaNivel({ nota: 0 }).t, '0'); assert.equal(celdaNivel({ nota: 0 }).k, 'nota');
  assert.equal(celdaNivel({ nota: null, datos: { comprobacion: { nota: 4.5 } } }).k, 'auto');
  assert.equal(celdaNivel({ nota: null, datos: {} }).k, 'sin');
});
test('varios intentos: se marca el que cuenta (el mejor; si empatan, el primero)', () => {
  const e = { datos: { comprobacion: { nota: 8, intentos: [{ k: 1, n: 6 }, { k: 2, n: 8 }, { k: 3, n: 8 }, { k: 4, n: 3 }] } } };
  assert.deepEqual(intentosConCuenta(e).map((x) => x.cuenta), [false, true, false, false]);
  assert.equal(textoIntentos(e), '1.º 6 · 2.º 8 (cuenta) · 3.º 8 · 4.º 3');
  assert.equal(textoIntentos({ datos: { comprobacion: { nota: 5 } } }), ''); // un solo intento: no hace falta decir cuál cuenta
});
test('recalcular desde el montaje guardado de una evaluación de vivienda (no cambia la entrega)', () => {
  const ev = EVALS_VIV[0]; const modelos = ev.montajes.map((mt) => modeloSolucion(practica(mt.de)));
  const entrega = { datos: { montaje: JSON.stringify({ app: 'laboratorio-vivienda', version: 4, evaluacion: ev.id, practica: ev.entrega, modelos }), comprobacion: { nota: 0 } } };
  const copia = JSON.stringify(entrega);
  const m = JSON.parse(entrega.datos.montaje); const res = corregirNivelViv(ev, m.modelos, { realista: true });
  const C = compararNotas(entrega.datos.comprobacion.nota, res.nota); assert.equal(C.recalculada, 10); assert.equal(C.coinciden, false);
  assert.equal(JSON.stringify(entrega), copia);
  const vacio = corregirNivelViv(ev, ev.montajes.map((mt) => modeloExamen(mt))); assert.equal(vacio.nota, 0);
});
