// Códigos de desbloqueo de la prueba sin elementos externos: node --test codigo_prueba_test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { nuevoCodigoPrueba, codigoAntiguo, formatoCodigoAlumno, finExamen, caducado, MARGEN_CIERRE_MS } from './src/lms/codigo-prueba.js';
test('los nuevos tienen 6 cifras (con ceros delante si toca)', () => {
  for (let i = 0; i < 200; i++) assert.match(nuevoCodigoPrueba(), /^[0-9]{6}$/);
  assert.equal(nuevoCodigoPrueba(() => 7), '000007');
});
test('transición: el alumno puede escribir uno antiguo de 4 o uno de 6 a 8; nada más', () => {
  for (const c of ['4821', '482105', '12345678']) assert.ok(formatoCodigoAlumno(c), c);
  for (const c of ['', '123', '12345', '123456789', '12a456']) assert.ok(!formatoCodigoAlumno(c), c);
  assert.ok(codigoAntiguo('4821')); assert.ok(!codigoAntiguo('482105'));
});
test('caduca al cerrar el examen, con 2 minutos de margen; una tarea no caduca', () => {
  const hasta = 1_000_000; assert.equal(finExamen({ examen: { hasta } }), hasta); assert.equal(finExamen({ tipo: 'tarea' }), null);
  assert.ok(!caducado(hasta, hasta + MARGEN_CIERRE_MS)); assert.ok(caducado(hasta, hasta + MARGEN_CIERRE_MS + 1)); assert.ok(!caducado(null, 9e15));
});
