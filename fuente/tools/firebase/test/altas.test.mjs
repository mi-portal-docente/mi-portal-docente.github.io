// grok-mejoras-dic · segunda vuelta: confirmación de altas nuevas (pines/{grupo_nº}.pendiente y config/altas.confirmar).
// Ejecutar:  npm run test:reglas   (desde tools/firebase)
import { test, before, after, beforeEach, describe } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const PROFE = 'profe@test.es';
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const H7 = '7'.repeat(64), H3 = '3'.repeat(64);
const viejo = () => Timestamp.fromMillis(Date.now() - 60000);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (numero, pin) => ({ codigo: 'FARO-472', grupo: 'g1', numero, pagina: 'Portada', desde: viejo(), latido: viejo(), revocada: false, pin });
const ITEM = { curso: 'c2627', asig: 'eee', tipo: 'tarea', titulo: 'Tarea', texto: '', enlaces: [], grupos: ['g1'], visible: ['g1'], publicado: true, orden: 1 };
const latido = (db, uid) => updateDoc(doc(db, 'sesiones/' + uid), { latido: serverTimestamp(), pagina: 'Curso' });
const confirmarSwitch = (on) => sembrar((db) => setDoc(doc(db, 'config/altas'), { confirmar: on }));

before(async () => {
  setLogLevel('silent');
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({ projectId: 'demo-portal', firestore: { rules: readFileSync(new URL('../firestore.rules.desplegar', import.meta.url), 'utf8'), host, port: +port } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await sembrar(async (db) => {
    await setDoc(doc(db, 'grupos/g1'), { nombre: '1ºA', asignaturas: ['eee'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1 });
    await setDoc(doc(db, 'codigos/FARO-472'), { grupo: 'g1', nombre: '1ºA', asignaturas: ['eee'], apartados: [], activo: true, horario: null });
    await setDoc(doc(db, 'sesiones/a7'), sesion(7, H7)); await setDoc(doc(db, 'pines/g1_7'), { h: H7, creado: 1 }); // ya dado de alta (sin el campo)
    await setDoc(doc(db, 'sesiones/a3'), sesion(3, H3)); // alta nueva: sesión creada, PIN aún sin registrar
    await setDoc(doc(db, 'items/itemT01'), ITEM);
  });
});

describe('sin el interruptor (como hasta ahora)', () => {
  test('el alta nueva entra como siempre ({h, creado}) y puede leer el aula', async () => {
    const a = anon('a3');
    await assertSucceeds(setDoc(doc(a, 'pines/g1_3'), { h: H3, creado: serverTimestamp() }));
    await assertSucceeds(getDoc(doc(a, 'items/itemT01')));
  });
  test('el alumno no puede marcarse a sí mismo como confirmado (pendiente: false)', async () => {
    await assertFails(setDoc(doc(anon('a3'), 'pines/g1_3'), { h: H3, creado: serverTimestamp(), pendiente: false }));
  });
});

describe('con config/altas.confirmar', () => {
  beforeEach(() => confirmarSwitch(true));
  test('el alta nueva tiene que entrar pendiente; sin el campo → denegado', async () => {
    const a = anon('a3');
    await assertFails(setDoc(doc(a, 'pines/g1_3'), { h: H3, creado: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(a, 'pines/g1_3'), { h: H3, creado: serverTimestamp(), pendiente: true }));
  });
  test('pendiente: no lee el aula ni manda latidos, pero sí ve su propio PIN (para saber que espera)', async () => {
    const a = anon('a3'); await assertSucceeds(setDoc(doc(a, 'pines/g1_3'), { h: H3, creado: serverTimestamp(), pendiente: true }));
    await assertFails(getDoc(doc(a, 'items/itemT01')));
    await assertFails(latido(a, 'a3'));
    const p = await assertSucceeds(getDoc(doc(a, 'pines/g1_3'))); if (p.data().pendiente !== true) throw new Error('debería verse pendiente');
  });
  test('el alumnado ya dado de alta sigue exactamente igual', async () => {
    const a = anon('a7');
    await assertSucceeds(getDoc(doc(a, 'items/itemT01'))); await assertSucceeds(latido(a, 'a7'));
  });
  test('el profesor confirma: pendiente false + confirmado (hora del servidor) y ya puede entrar', async () => {
    const a = anon('a3'); await assertSucceeds(setDoc(doc(a, 'pines/g1_3'), { h: H3, creado: serverTimestamp(), pendiente: true }));
    await assertFails(updateDoc(doc(a, 'pines/g1_3'), { pendiente: false, confirmado: serverTimestamp() }), 'el alumno no se confirma solo');
    await assertFails(updateDoc(doc(profe(), 'pines/g1_3'), { pendiente: false, confirmado: Timestamp.fromMillis(1) }), 'hora falsa');
    await assertFails(updateDoc(doc(profe(), 'pines/g1_3'), { pendiente: false, confirmado: serverTimestamp(), h: H7 }), 'no cambia el PIN');
    await assertSucceeds(updateDoc(doc(profe(), 'pines/g1_3'), { pendiente: false, confirmado: serverTimestamp() }));
    await assertSucceeds(getDoc(doc(a, 'items/itemT01')));
  });
  test('el profesor rechaza: borra el PIN (y el nº queda libre); nada que confirmar en uno que no está pendiente', async () => {
    const a = anon('a3'); await assertSucceeds(setDoc(doc(a, 'pines/g1_3'), { h: H3, creado: serverTimestamp(), pendiente: true }));
    await assertSucceeds(deleteDoc(doc(profe(), 'pines/g1_3')));
    await assertFails(getDoc(doc(a, 'items/itemT01')));
    await assertFails(updateDoc(doc(profe(), 'pines/g1_7'), { pendiente: false, confirmado: serverTimestamp() }));
  });
});

describe('config/altas', () => {
  test('solo el profesor lo lee y lo escribe, y solo con {confirmar: bool}', async () => {
    await assertSucceeds(setDoc(doc(profe(), 'config/altas'), { confirmar: true }));
    await assertSucceeds(getDoc(doc(profe(), 'config/altas')));
    await assertFails(setDoc(doc(profe(), 'config/altas'), { confirmar: 'sí' }));
    await assertFails(setDoc(doc(profe(), 'config/altas'), { confirmar: true, otro: 1 }));
    await assertFails(getDoc(doc(anon('a7'), 'config/altas')));
    await assertFails(setDoc(doc(anon('a7'), 'config/altas'), { confirmar: false }));
  });
});
