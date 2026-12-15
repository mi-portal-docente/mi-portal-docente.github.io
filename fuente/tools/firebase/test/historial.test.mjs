// grok-mejoras-dic · fase 5: historial/{auto} solo crece y versiones/{trabajo_vN} guarda todas las versiones.
import { test, before, after, beforeEach, describe } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, getDoc, getDocs, collection, setDoc, addDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const PROFE = 'profe@test.es'; const H7 = '7'.repeat(64);
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (grupo, codigo, numero) => ({ codigo, grupo, numero, pagina: 'x', desde: ts(Date.now() - 60000), latido: ts(Date.now() - 60000), revocada: false, pin: H7 });
const ent = (n, o = {}) => ({ uid: 'a' + n, codigo: 'FARO-472', grupo: 'gE', numero: n, practica: 'n2', tipo: 'circuitos', titulo: 'Evaluación', fecha: ts(1), datos: { montaje: '{}' }, nota: null, comentario: '', al: 'gE_' + n, ...o });
const hEnt = (n, o = {}) => ({ tipo: 'entrega', col: 'entregas', ref: `gE_${n}_n2`, al: `gE_${n}`, grupo: 'gE', numero: n, practica: 'n2', lab: 'circuitos', titulo: 'Evaluación', datos: { montaje: '{"intento":2}', aciertos: '2/4', comprobacion: { ok: false, nota: 5 } }, fecha: serverTimestamp(), ...o });
const hNota = (o = {}) => ({ tipo: 'nota', col: 'entregas', ref: 'gE_7_n2', al: 'gE_7', grupo: 'gE', numero: 7, antes: null, nota: 7.35, practica: 'n2', por: 'profesor', fecha: serverTimestamp(), ...o });
const ver = (n, o = {}) => ({ trabajo: 'itemA1_gE_7', item: 'itemA1', curso: 'c2627', asig: 'eee', al: 'gE_7', grupo: 'gE', numero: 7, n, texto: 'v' + n, enlaces: [], fecha: serverTimestamp(), ...o });

before(async () => {
  setLogLevel('silent');
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({ projectId: 'demo-portal', firestore: { rules: readFileSync(new URL('../firestore.rules.desplegar', import.meta.url), 'utf8'), host, port: +port } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await sembrar(async (db) => {
    await setDoc(doc(db, 'grupos/gE'), { nombre: 'Grupo de prueba', asignaturas: ['eee'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1, curso: 'c2627' });
    await setDoc(doc(db, 'codigos/FARO-472'), { grupo: 'gE', nombre: 'Grupo de prueba', asignaturas: ['eee'], apartados: [], activo: true, horario: null, curso: 'c2627' });
    for (const n of [7, 8]) { await setDoc(doc(db, `sesiones/a${n}`), sesion('gE', 'FARO-472', n)); await setDoc(doc(db, `pines/gE_${n}`), { h: H7, creado: 1 }); }
    await setDoc(doc(db, 'entregas/gE_7_n2'), ent(7)); await setDoc(doc(db, 'entregas/gE_8_n2'), ent(8));
    await setDoc(doc(db, 'items/itemA1'), { curso: 'c2627', asig: 'eee', tema: 't1', tipo: 'tarea', titulo: 'Tarea', visible: ['gE'], publicado: true, orden: 1, creado: 1 });
  });
});

describe('historial · entradas del alumno', () => {
  test('anota su propia entrega (con lo de este intento); no la de otro ni una que no existe', async () => {
    const a = anon('a7');
    await assertSucceeds(addDoc(collection(a, 'historial'), hEnt(7)));
    await assertFails(addDoc(collection(a, 'historial'), hEnt(8)), 'de otro alumno');
    await assertFails(addDoc(collection(a, 'historial'), hEnt(7, { practica: 'n3', ref: 'gE_7_n3' })), 'entrega que no existe');
    await assertFails(addDoc(collection(a, 'historial'), hEnt(7, { fecha: ts(5) })), 'fecha inventada');
    await assertFails(addDoc(collection(a, 'historial'), hNota()), 'el alumno no anota notas');
    await assertFails(addDoc(collection(a, 'historial'), hEnt(7, { datos: { respuestas: Object.fromEntries(Array.from({ length: 301 }, (_, i) => ['q' + i, 'x'])) } })), 'tamaño');
  });
  test('nadie lo cambia ni lo borra; solo el profesor lo lee', async () => {
    const r = await addDoc(collection(anon('a7'), 'historial'), hEnt(7));
    await assertFails(updateDoc(doc(anon('a7'), 'historial', r.id), { titulo: 'otro' }));
    await assertFails(updateDoc(doc(profe(), 'historial', r.id), { titulo: 'otro' }));
    await assertFails(deleteDoc(doc(profe(), 'historial', r.id)));
    await assertFails(deleteDoc(doc(anon('a7'), 'historial', r.id)));
    await assertFails(getDoc(doc(anon('a7'), 'historial', r.id)));
    await assertSucceeds(getDoc(doc(profe(), 'historial', r.id)));
    await assertSucceeds(getDocs(collection(profe(), 'historial')));
  });
});

describe('historial · cambios de nota (profesor)', () => {
  test('anota nota anterior y nueva si la nueva es la que hay ahora; no inventa', async () => {
    const p = profe();
    await assertFails(addDoc(collection(p, 'historial'), hNota()), 'la entrega aún no tiene esa nota');
    await updateDoc(doc(p, 'entregas/gE_7_n2'), { nota: 7.35, comentario: '', notaFecha: serverTimestamp() });
    await assertSucceeds(addDoc(collection(p, 'historial'), hNota()));
    await updateDoc(doc(p, 'entregas/gE_7_n2'), { nota: null, comentario: '', notaFecha: serverTimestamp() });
    await assertSucceeds(addDoc(collection(p, 'historial'), hNota({ antes: 7.35, nota: null })), 'quitar la nota también se anota');
    await assertFails(addDoc(collection(p, 'historial'), hNota({ nota: 11 })));
    await assertFails(addDoc(collection(p, 'historial'), hNota({ col: 'sesiones' })));
  });
});

describe('versiones · todas', () => {
  test('la versión 7 va a su propio documento y no se puede pisar; el hueco antiguo sigue funcionando', async () => {
    const a = anon('a7');
    await assertSucceeds(setDoc(doc(a, 'versiones/itemA1_gE_7_v7'), ver(7)));
    await assertFails(setDoc(doc(a, 'versiones/itemA1_gE_7_v7'), ver(7, { texto: 'cambiado' })), 'no se reescribe');
    await assertFails(setDoc(doc(a, 'versiones/itemA1_gE_7_v6'), ver(7)), 'id y número tienen que cuadrar');
    await assertSucceeds(setDoc(doc(a, 'versiones/itemA1_gE_7_v3'), ver(8)), 'respaldo: hueco antiguo (8 módulo 5)');
    await assertFails(setDoc(doc(a, 'versiones/itemA1_gE_7_v3'), ver(3)), 'y en el hueco antiguo solo entra una más nueva');
  });
});
