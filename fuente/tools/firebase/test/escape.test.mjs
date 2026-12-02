// Escape room (PIP-17): reglas de escape, escapeProf, escapeAbre y escapeConf.
//  · el alumno guarda su estado, pero no el de otro, ni lo lee;
//  · no puede abrir una puerta sin el PIN (ni escribiendo su estado ni con un PIN malo); con el PIN bueno sí;
//  · no lee el hash del PIN ni el PIN escrito en la puerta;
//  · el profesor abre puertas desde el panel, marca «Repetir» y cambia el PIN.
import { test, before, after, beforeEach, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, getDoc, setDoc, updateDoc, deleteField, serverTimestamp, Timestamp } from 'firebase/firestore';

const PROFE = 'profe@test.es'; const H7 = '7'.repeat(64);
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (grupo, codigo, numero) => ({ codigo, grupo, numero, pagina: 'x', desde: ts(Date.now() - 60000), latido: ts(Date.now() - 60000), revocada: false, pin: H7 });
const SAL = 'salprueba1234'; const hashPin = (pin) => createHash('sha256').update(SAL + pin).digest('hex');
const estado = (al, numero, extra = {}) => ({ al, grupo: 'gE', numero, escena: 'E1', pos: { x: 1, y: 2 }, inv: ['movil'], mini: {}, evid: { E1: { correo: { t: 'Hola' } } }, energia: 90, llamada: null, log: { tabs: 0 }, act: serverTimestamp(), v: 1, ...extra });

before(async () => {
  setLogLevel('silent');
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({ projectId: 'demo-portal', firestore: { rules: readFileSync(new URL('../firestore.rules.desplegar', import.meta.url), 'utf8'), host, port: +port } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await sembrar(async (db) => {
    await setDoc(doc(db, 'grupos/gE'), { nombre: '2º CFGB', asignaturas: ['proy2'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1, curso: 'c2627' });
    await setDoc(doc(db, 'codigos/FARO-472'), { grupo: 'gE', nombre: '2º CFGB', asignaturas: ['proy2'], apartados: [], activo: true, horario: null, curso: 'c2627' });
    await setDoc(doc(db, 'sesiones/a7'), sesion('gE', 'FARO-472', 7)); await setDoc(doc(db, 'pines/gE_7'), { h: H7, creado: 1 });
    await setDoc(doc(db, 'sesiones/a8'), sesion('gE', 'FARO-472', 8)); await setDoc(doc(db, 'pines/gE_8'), { h: H7, creado: 1 });
    await setDoc(doc(db, 'escapeConf/pin'), { sal: SAL, hash: hashPin('4821'), fecha: 1 });
  });
});
const abrirPin = (db, al, esc, pin) => setDoc(doc(db, 'escapeAbre', `${al}_${esc}`), { al, esc, por: 'pin', fecha: serverTimestamp(), pin });

describe('Escape room · reglas', () => {
  test('el alumno guarda y lee su estado; no el de otro', async () => {
    const a = anon('a7');
    await assertSucceeds(setDoc(doc(a, 'escape/gE_7'), estado('gE_7', 7)));
    await assertSucceeds(getDoc(doc(a, 'escape/gE_7')));
    await assertFails(setDoc(doc(a, 'escape/gE_8'), estado('gE_8', 8)));
    await assertSucceeds(setDoc(doc(anon('a8'), 'escape/gE_8'), estado('gE_8', 8)));
    await assertFails(getDoc(doc(a, 'escape/gE_8')));
    // campos raros (p. ej. «puertas») no se aceptan: las puertas no van en el estado
    await assertFails(setDoc(doc(a, 'escape/gE_7'), { ...estado('gE_7', 7), puertas: { E1: true } }));
  });
  test('sin PIN, con PIN malo o para otro alumno no se abre la puerta', async () => {
    const a = anon('a7');
    await assertFails(setDoc(doc(a, 'escapeAbre/gE_7_E1'), { al: 'gE_7', esc: 'E1', por: 'pin', fecha: serverTimestamp() }));
    await assertFails(abrirPin(a, 'gE_7', 'E1', '0000'));
    await assertFails(setDoc(doc(a, 'escapeAbre/gE_7_E1'), { al: 'gE_7', esc: 'E1', por: 'profesor', fecha: serverTimestamp() }));
    await assertFails(abrirPin(a, 'gE_8', 'E1', '4821'));
    await assertFails(abrirPin(a, 'gE_7', 'E9', '4821'));
  });
  test('con el PIN del profesor se abre; el alumno no lee el PIN escrito hasta que se quita', async () => {
    const a = anon('a7');
    await assertSucceeds(abrirPin(a, 'gE_7', 'E1', '4821'));
    await assertFails(getDoc(doc(a, 'escapeAbre/gE_7_E1')));
    await assertFails(updateDoc(doc(a, 'escapeAbre/gE_7_E1'), { esc: 'E2' }));
    await assertSucceeds(updateDoc(doc(a, 'escapeAbre/gE_7_E1'), { pin: deleteField() }));
    const d = (await assertSucceeds(getDoc(doc(a, 'escapeAbre/gE_7_E1')))).data();
    assert.equal(d.por, 'pin'); assert.equal(d.pin, undefined);
    // puerta que aún no existe: se puede consultar (cerrada); la de otro, no
    await assertSucceeds(getDoc(doc(a, 'escapeAbre/gE_7_E2')));
    await assertFails(getDoc(doc(a, 'escapeAbre/gE_8_E1')));
    await assertFails(updateDoc(doc(a, 'escapeAbre/gE_7_E1'), { por: 'profesor' }));
  });
  test('el alumno no lee ni cambia el PIN; el profesor sí', async () => {
    const a = anon('a7');
    await assertFails(getDoc(doc(a, 'escapeConf/pin')));
    await assertFails(setDoc(doc(a, 'escapeConf/pin'), { sal: SAL, hash: hashPin('1111'), fecha: 2 }));
    const p = profe();
    await assertSucceeds(getDoc(doc(p, 'escapeConf/pin')));
    await assertFails(setDoc(doc(p, 'escapeConf/pin'), { sal: SAL, hash: 'nohex', fecha: 2 }));
    await assertSucceeds(setDoc(doc(p, 'escapeConf/pin'), { sal: SAL, hash: hashPin('1111'), fecha: 2 }));
    await assertFails(abrirPin(a, 'gE_7', 'E1', '4821'));
    await assertSucceeds(abrirPin(a, 'gE_7', 'E1', '1111'));
  });
  test('el profesor abre puertas desde el panel, marca «Repetir» y lee todo; el alumno no escribe escapeProf', async () => {
    const p = profe(); const a = anon('a7');
    await assertSucceeds(setDoc(doc(a, 'escape/gE_7'), estado('gE_7', 7, { llamada: { esc: 'E1', f: 1 } })));
    await assertSucceeds(getDoc(doc(p, 'escape/gE_7')));
    await assertSucceeds(setDoc(doc(p, 'escapeAbre/gE_7_E2'), { al: 'gE_7', esc: 'E2', por: 'profesor', fecha: serverTimestamp() }));
    await assertSucceeds(getDoc(doc(a, 'escapeAbre/gE_7_E2')));
    await assertSucceeds(setDoc(doc(p, 'escapeProf/gE_7'), { repetir: { E1: { c: 'Falta el saludo', f: 1 } }, act: 1 }));
    await assertSucceeds(getDoc(doc(a, 'escapeProf/gE_7')));
    await assertFails(getDoc(doc(anon('a8'), 'escapeProf/gE_7')));
    await assertFails(setDoc(doc(a, 'escapeProf/gE_7'), { repetir: {} }));
  });
});
