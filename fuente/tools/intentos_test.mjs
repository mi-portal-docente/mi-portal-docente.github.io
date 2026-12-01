// Pruebas unitarias de las oportunidades del examen de una actividad 3D (src/act/intentos.js). node intentos_test.mjs
import assert from 'node:assert/strict';
import { intentosMax, intentosUsados, resumenIntentos, datosAlEmpezar, datosAlEntregar, contenidoConIntentos, mejorIntento, limitarN } from './src/act/intentos.js';
let n = 0; const t = (nombre, f) => { f(); n++; console.log('OK  ' + nombre); };
const legado = { estado: 'entregado', texto: 'Examen (un intento, sin ayudas) · 🧩 Actividad «X» · Aciertos: 7/10 · Nota: 7', fecha: 1700000000000 };

t('por defecto 1 oportunidad y límites 1–10', () => {
  assert.equal(intentosMax(undefined, 'a_1'), 1); assert.equal(intentosMax({}, 'a_1'), 1);
  assert.equal(intentosMax({ examenAct: { intentos: 3 } }, 'a_1'), 3); assert.equal(limitarN(99), 10); assert.equal(limitarN(0), 1); assert.equal(limitarN('x'), 1);
});
t('«extra» sube el total de un alumno y nunca lo baja de N', () => {
  const c = { examenAct: { intentos: 2, extra: { a_1: 4, a_2: 1 } } };
  assert.equal(intentosMax(c, 'a_1'), 4); assert.equal(intentosMax(c, 'a_2'), 2); assert.equal(intentosMax(c, 'a_3'), 2);
});
t('la entrega de antes (sin datos.examen) cuenta como 1 intento', () => {
  assert.equal(intentosUsados(legado), 1); assert.equal(intentosUsados(null), 0);
  assert.deepEqual(resumenIntentos(undefined, 'a_1', legado), { max: 1, usados: 1, quedan: 0, entregados: 1, sinEntregar: 0 });
  assert.equal(resumenIntentos({ examenAct: { intentos: 2 } }, 'a_1', legado).quedan, 1);
});
t('un borrador vacío sin datos no gasta intento; abrir el intento sí (recargar a mitad lo gasta)', () => {
  assert.equal(intentosUsados({ estado: 'borrador', texto: '' }), 0);
  const d = datosAlEmpezar(null); assert.equal(d.examen.empezados, 1);
  const tr = { estado: 'borrador', texto: '', datos: d };
  assert.deepEqual(resumenIntentos(undefined, 'a_1', tr), { max: 1, usados: 1, quedan: 0, entregados: 0, sinEntregar: 1 });
});
t('al empezar el 2.º intento, el resultado de antes pasa a datos.examen.intentos (no se pierde)', () => {
  const d = datosAlEmpezar(legado); assert.equal(d.examen.empezados, 2); assert.equal(d.examen.intentos.length, 1);
  assert.deepEqual([d.examen.intentos[0].k, d.examen.intentos[0].a, d.examen.intentos[0].t, d.examen.intentos[0].n], [1, 7, 10, 7]);
});
t('entregar: añade el intento, el texto es el del mejor y reenviar no duplica', () => {
  const c = { examenAct: { intentos: 3 } };
  let tr = { estado: 'borrador', texto: '', datos: datosAlEmpezar(null) };
  let x = datosAlEntregar(tr, 1, { aciertos: 6, total: 10, f: 1 }, 'T1'); assert.equal(x.texto, 'T1');
  tr = { estado: 'entregado', texto: x.texto, datos: x.datos };
  assert.deepEqual(resumenIntentos(c, 'a_1', tr), { max: 3, usados: 1, quedan: 2, entregados: 1, sinEntregar: 0 });
  tr = { ...tr, datos: datosAlEmpezar(tr) }; assert.equal(tr.datos.examen.empezados, 2);
  x = datosAlEntregar(tr, 2, { aciertos: 4, total: 10, f: 2 }, 'T2'); assert.equal(x.texto, 'T1', 'un intento peor no sustituye al mejor');
  assert.equal(x.datos.examen.intentos.length, 2);
  tr = { ...tr, texto: x.texto, datos: x.datos }; tr = { ...tr, datos: datosAlEmpezar(tr) };
  x = datosAlEntregar(tr, 3, { aciertos: 9, total: 10, f: 3 }, 'T3'); assert.equal(x.texto, 'T3'); assert.equal(mejorIntento(x.datos.examen.intentos).k, 3);
  const y = datosAlEntregar({ ...tr, texto: x.texto, datos: x.datos }, 3, { aciertos: 9, total: 10, f: 4 }, 'T3b'); assert.equal(y.datos.examen.intentos.length, 3, 'reenviar el mismo intento no lo duplica');
  assert.equal(resumenIntentos(c, 'a_1', { ...tr, datos: x.datos }).quedan, 0);
});
t('ajustes del profesor: todos y un alumno, sin pisar lo demás', () => {
  let c = contenidoConIntentos({ otro: 1 }, { n: 2 }); assert.deepEqual(c, { otro: 1, examenAct: { intentos: 2 } });
  c = contenidoConIntentos(c, { al: 'a_5', total: 3 }); assert.equal(intentosMax(c, 'a_5'), 3); assert.equal(intentosMax(c, 'a_6'), 2);
  c = contenidoConIntentos(c, { n: 4 }); assert.equal(intentosMax(c, 'a_5'), 4); assert.equal(c.examenAct.extra.a_5, 3);
  assert.equal(c.otro, 1);
});
console.log(`\n${n}/${n} pruebas OK`);
