// «Exportar todo» (curso-datos.js · leerCurso) con las evidencias extra: entregas de laboratorio, escape, pruebas
// y despachos. Comprueba con las reglas reales que el profesor las lee, que entran en la copia y que NO entran en
// la lista de borrado de la limpieza. Ejecutar:  npm run test:reglas   (desde tools/firebase)
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, setDoc, Timestamp } from 'firebase/firestore';
import { build } from '../../node_modules/esbuild/lib/main.js';

// curso-datos.js se empaqueta aquí con «firebase/firestore» fuera del paquete, para que use la misma copia del SDK
// que el emulador (la de tools/firebase/node_modules). El archivo temporal se borra al terminar.
const TMP = new URL('./.tmp-curso-datos.mjs', import.meta.url);
let leerCurso;

const PROFE = 'profe@test.es';
let env;
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);

before(async () => {
  setLogLevel('silent');
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  await build({ entryPoints: [new URL('../../src/portal/curso-datos.js', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node',
    external: ['firebase/*'], outfile: TMP.pathname, logLevel: 'silent' });
  ({ leerCurso } = await import(TMP.href));
  env = await initializeTestEnvironment({ projectId: 'demo-portal', firestore: { rules: readFileSync(new URL('../firestore.rules.desplegar', import.meta.url), 'utf8'), host, port: +port } });
});
after(async () => { await env?.cleanup(); rmSync(TMP, { force: true }); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'cursos/c2627'), { nombre: '2026-27', activo: true });
    await setDoc(doc(db, 'grupos/g1'), { nombre: 'EEE', curso: 'c2627', asignaturas: ['eee'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1 });
    await setDoc(doc(db, 'grupos/gOtro'), { nombre: 'Otro curso', curso: 'c2526', asignaturas: ['eee'], apartados: [], codigo: 'LUNA-518', activo: false, horario: null, creado: 1 });
    await setDoc(doc(db, 'items/itemA01'), { curso: 'c2627', asig: 'eee', tipo: 'tarea', titulo: 'Tarea', visible: ['g1'] });
    await setDoc(doc(db, 'trabajos/itemA01_g1_7'), { item: 'itemA01', curso: 'c2627', asig: 'eee', al: 'g1_7', grupo: 'g1', numero: 7, tipo: 'tarea', texto: 'hola', estado: 'entregado' });
    await setDoc(doc(db, 'entregas/g1_7_n1'), { uid: 'a7', codigo: 'FARO-472', grupo: 'g1', numero: 7, practica: 'n1', tipo: 'circuitos', titulo: 'Nivel 1', fecha: ts(1), datos: { montaje: '{}' }, nota: null, comentario: '', al: 'g1_7' });
    await setDoc(doc(db, 'entregas/gOtro_2_n1'), { uid: 'z', codigo: 'LUNA-518', grupo: 'gOtro', numero: 2, practica: 'n1', tipo: 'circuitos', titulo: 'Nivel 1', fecha: ts(1), datos: {}, nota: null, comentario: '', al: 'gOtro_2' });
    await setDoc(doc(db, 'escape/g1_7'), { al: 'g1_7', grupo: 'g1', numero: 7, escena: 'E2', evid: { cv: 'texto' } });
    await setDoc(doc(db, 'escapeProf/g1_7'), { repetir: null, nota: 'bien', act: 1 });
    await setDoc(doc(db, 'escapeRubrica/g1_7'), { al: 'g1_7', grupo: 'g1', crit: {}, nota: 7 });
    await setDoc(doc(db, 'escapeVoto/g1_7__g1_9'), { a: 'g1_7', de: 'g1_9', grupo: 'g1', ods: 4, com: '', fecha: ts(1) });
    await setDoc(doc(db, 'pruebas/itemA01_g1_7'), { item: 'itemA01', al: 'g1_7', grupo: 'g1', numero: 7, bloqueado: false, nBloqueos: 1, fecha: ts(1) });
    await setDoc(doc(db, 'despachos/itemA01_g1'), { item: 'itemA01', grupo: 'g1', asign: {}, llamadas: [], fecha: ts(1) });
  });
});

test('Exportar todo: las evidencias extra entran en la copia (solo las del curso) y no en la lista de borrado', async () => {
  const { copia, refs } = await leerCurso(profe(), { id: 'c2627', nombre: '2026-27' });
  const ids = (col) => (copia.colecciones[col] || []).map((d) => d.id).sort();
  assert.deepEqual(ids('entregas'), ['g1_7_n1']);
  assert.deepEqual(ids('escape'), ['g1_7']);
  assert.deepEqual(ids('escapeProf'), ['g1_7']);
  assert.deepEqual(ids('escapeRubrica'), ['g1_7']);
  assert.deepEqual(ids('escapeVoto'), ['g1_7__g1_9']);
  assert.deepEqual(ids('pruebas'), ['itemA01_g1_7']);
  assert.deepEqual(ids('despachos'), ['itemA01_g1']);
  assert.equal(copia.colecciones.entregas[0].datos.montaje, '{}');
  // lo de siempre sigue igual
  assert.deepEqual(ids('trabajos'), ['itemA01_g1_7']);
  const borrables = new Set(refs.map((r) => r.col));
  for (const col of ['entregas', 'escape', 'escapeProf', 'escapeRubrica', 'escapeVoto', 'pruebas', 'despachos']) assert.ok(!borrables.has(col), `${col} no se borra`);
  assert.ok(borrables.has('trabajos'));
});
