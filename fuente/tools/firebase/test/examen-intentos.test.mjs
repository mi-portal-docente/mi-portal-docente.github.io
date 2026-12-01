// Examen de una actividad 3D con OPORTUNIDADES (act/intentos.js) con las reglas ACTUALES (no se han cambiado):
//  · el profesor guarda las oportunidades en items/{id}.contenido.examenAct (todos y por alumno);
//  · el alumno anota el intento al EMPEZAR (borrador), entrega y repite (datos.examen) sin tocar nada más;
//  · con nota puesta, solo puede repetir si el profesor le ha «devuelto» la entrega (la nota no se toca);
//  · el alumno NO puede cambiar las oportunidades (items) ni la nota.
// Ejecutar:  npm run test:reglas   (desde tools/firebase)
import { test, before, after, beforeEach, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, getDoc, setDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { contenidoConIntentos, datosAlEmpezar, datosAlEntregar, resumenIntentos } from '../../src/act/intentos.js';

const PROFE = 'profe@test.es'; const H7 = '7'.repeat(64); const IT = 'examcab01x'; const TID = `${IT}_gE_7`;
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (grupo, codigo, numero) => ({ codigo, grupo, numero, pagina: 'x', desde: ts(Date.now() - 60000), latido: ts(Date.now() - 60000), revocada: false, pin: H7 });
const ITEM = { curso: 'c2627', asig: 'eee', tipo: 'actividad', titulo: 'Examen: Cables', texto: '', enlaces: [{ t: 'Examen', u: '#asig/eee/actividades/cables-examen' }], grupos: ['gE'], visible: ['gE'], publicado: true };
const base = { item: IT, curso: 'c2627', asig: 'eee', al: 'gE_7', grupo: 'gE', numero: 7, uid: 'a7', tipo: 'tarea', enlaces: [] };

before(async () => {
  setLogLevel('silent');
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({ projectId: 'demo-portal', firestore: { rules: readFileSync(new URL('../firestore.rules.desplegar', import.meta.url), 'utf8'), host, port: +port } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await sembrar(async (db) => {
    await setDoc(doc(db, 'grupos/gE'), { nombre: '2º CFGB', asignaturas: ['eee'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1, curso: 'c2627' });
    await setDoc(doc(db, 'codigos/FARO-472'), { grupo: 'gE', nombre: '2º CFGB', asignaturas: ['eee'], apartados: [], activo: true, horario: null, curso: 'c2627' });
    await setDoc(doc(db, 'sesiones/a7'), sesion('gE', 'FARO-472', 7)); await setDoc(doc(db, 'pines/gE_7'), { h: H7, creado: 1 });
    await setDoc(doc(db, 'items', IT), ITEM);
  });
});
const empezar = (db, tr) => setDoc(doc(db, 'trabajos', TID), { ...base, texto: String(tr?.texto || ''), fecha: serverTimestamp(), estado: tr?.estado === 'entregado' ? 'entregado' : 'borrador', datos: datosAlEmpezar(tr) }, { merge: true });
const entregar = (db, tr, k, aciertos, txt) => { const x = datosAlEntregar(tr, k, { aciertos, total: 18, f: Date.now() }, txt); return setDoc(doc(db, 'trabajos', TID), { ...base, texto: x.texto, fecha: serverTimestamp(), estado: 'entregado', datos: x.datos }, { merge: true }); };
const leer = async () => (await getDoc(doc(anon('a7'), 'trabajos', TID))).data();

describe('Examen con oportunidades · reglas actuales', () => {
  test('el profesor guarda las oportunidades (todos y por alumno) y el alumno las lee pero no las cambia', async () => {
    const p = profe(); const c = contenidoConIntentos(contenidoConIntentos(null, { n: 2 }), { al: 'gE_7', total: 3 });
    await assertSucceeds(updateDoc(doc(p, 'items', IT), { contenido: c, actualizado: Date.now() }));
    const a = anon('a7'); const it = (await assertSucceeds(getDoc(doc(a, 'items', IT)))).data();
    assert.equal(resumenIntentos(it.contenido, 'gE_7', null).max, 3);
    await assertFails(updateDoc(doc(a, 'items', IT), { contenido: contenidoConIntentos(null, { n: 10 }) }));
  });
  test('abrir el intento (borrador) antes de empezar, entregar y volver a abrir el 2.º intento sin perder el resultado', async () => {
    const a = anon('a7');
    await assertSucceeds(empezar(a, null)); let tr = await leer(); assert.equal(tr.estado, 'borrador'); assert.equal(tr.datos.examen.empezados, 1);
    await assertSucceeds(entregar(a, tr, 1, 12, 'Aciertos: 12/18')); tr = await leer(); assert.equal(tr.estado, 'entregado'); assert.equal(tr.datos.examen.intentos.length, 1);
    await assertSucceeds(empezar(a, tr)); tr = await leer(); assert.equal(tr.datos.examen.empezados, 2); assert.equal(tr.datos.examen.intentos[0].a, 12); assert.match(tr.texto, /12\/18/);
    await assertSucceeds(entregar(a, tr, 2, 17, 'Aciertos: 17/18')); tr = await leer(); assert.equal(tr.datos.examen.intentos.length, 2); assert.match(tr.texto, /17\/18/);
  });
  test('la entrega de antes (sin datos.examen) pasa a ser el intento 1 al empezar el 2.º', async () => {
    await sembrar((db) => setDoc(doc(db, 'trabajos', TID), { ...base, texto: 'Examen · Aciertos: 9/18 · Nota: 5', fecha: ts(1700000000000), estado: 'entregado' }));
    const a = anon('a7'); let tr = await leer(); assert.equal(resumenIntentos(null, 'gE_7', tr).quedan, 0);
    await assertSucceeds(empezar(a, tr)); tr = await leer(); assert.equal(tr.datos.examen.intentos[0].a, 9); assert.equal(tr.datos.examen.empezados, 2); assert.match(tr.texto, /9\/18/);
  });
  test('con nota puesta no puede repetir hasta que el profesor le devuelve la entrega; la nota se conserva', async () => {
    const a = anon('a7');
    await assertSucceeds(empezar(a, null)); let tr = await leer(); await assertSucceeds(entregar(a, tr, 1, 12, 'Aciertos: 12/18')); tr = await leer();
    await sembrar((db) => setDoc(doc(db, 'notas', TID), { item: IT, curso: 'c2627', asig: 'eee', al: 'gE_7', grupo: 'gE', numero: 7, nota: 6.7, puntos: 12, max: 18, detalle: {}, comentario: '', publicada: false, fecha: 1 }));
    await assertFails(empezar(a, tr));
    await assertSucceeds(updateDoc(doc(profe(), 'trabajos', TID), { estado: 'devuelto', devFecha: Date.now() }));
    await assertSucceeds(empezar(a, { ...tr, estado: 'devuelto' })); tr = await leer(); assert.equal(tr.estado, 'borrador'); assert.equal(tr.datos.examen.empezados, 2);
    await assertSucceeds(entregar(a, tr, 2, 18, 'Aciertos: 18/18')); tr = await leer(); assert.equal(tr.estado, 'entregado'); assert.equal(tr.datos.examen.intentos.length, 2);
    const nt = (await getDoc(doc(profe(), 'notas', TID))).data(); assert.equal(nt.nota, 6.7, 'la nota del profesor no se ha tocado');
  });
  test('el alumno no puede escribir la nota ni entregar por otro nº', async () => {
    const a = anon('a7');
    await assertFails(setDoc(doc(a, 'notas', TID), { item: IT, curso: 'c2627', asig: 'eee', al: 'gE_7', grupo: 'gE', numero: 7, nota: 10, puntos: 18, max: 18, detalle: {}, comentario: '', publicada: true, fecha: 1 }));
    await assertFails(setDoc(doc(a, 'trabajos', `${IT}_gE_8`), { ...base, al: 'gE_8', numero: 8, texto: '', fecha: serverTimestamp(), estado: 'borrador', datos: { examen: { empezados: 1, intentos: [] } } }));
  });
});
