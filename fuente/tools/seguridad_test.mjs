// grok-mejoras-dic · fase 4: PIN nuevos de 6 a 8 cifras sin dejar fuera los de 4 ya puestos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pinValido, pinNuevoValido, PIN_MIN_NUEVO } from './src/lms/modelo.js';
import * as M from './src/escape/motor.js';
test('PIN del alumno: para entrar valen 4–8 cifras; uno nuevo necesita 6–8', () => {
  assert.equal(PIN_MIN_NUEVO, 6);
  for (const p of ['2468', '24680', '246800', '24680013']) assert.equal(pinValido(p), true, p);
  for (const p of ['', '123', 'abcd', '123456789', '12 34']) assert.equal(pinValido(p), false, p);
  for (const p of ['2468', '24680']) assert.equal(pinNuevoValido(p), false, p);
  for (const p of ['246800', '24680013']) assert.equal(pinNuevoValido(p), true, p);
});
test('PIN del guardián: el ya puesto de 4 cifras sigue abriendo; uno nuevo necesita 6–8', () => {
  assert.equal(M.pinValido('4821'), true); assert.equal(M.pinNuevoValido('4821'), false); assert.equal(M.pinNuevoValido('482193'), true);
});
