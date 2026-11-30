// EEE · ejercicios de clase incluidos en el portal (30/11/2026): lo que crea la sesión del profesor al abrir el portal
// (lms/eee-integrados.js) cabe en las reglas ACTUALES (sin cambiarlas): el profesor crea el tema y los 11 elementos
// publicados, el alumno de EEE los ve y entrega su resultado (va al cuaderno), y los de otro grupo no los ven.
// Ejecutar:  npm run test:reglas   (desde tools/firebase)
import { test, before, after, beforeEach, describe } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, getDoc, setDoc, writeBatch, serverTimestamp, Timestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { planIntegrados } from '../../src/lms/eee-integrados.js';

const PROFE = 'profe@test.es'; const H7 = '7'.repeat(64);
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (grupo, codigo, numero) => ({ codigo, grupo, numero, pagina: 'x', desde: ts(Date.now() - 60000), latido: ts(Date.now() - 60000), revocada: false, pin: H7 });
const CURSO = { id: 'c2627', nombre: '26/27', activo: true, asignaturas: ['eee'] };
const GRUPOS = [{ id: 'gE', asignaturas: ['eee'], curso: 'c2627' }, { id: 'gT', asignaturas: ['tic1'], curso: 'c2627' }];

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
    await setDoc(doc(db, 'grupos/gT'), { nombre: '1º TIC', asignaturas: ['tic1'], apartados: [], codigo: 'LUNA-118', activo: true, horario: null, creado: 1, curso: 'c2627' });
    await setDoc(doc(db, 'codigos/LUNA-118'), { grupo: 'gT', nombre: '1º TIC', asignaturas: ['tic1'], apartados: [], activo: true, horario: null, curso: 'c2627' });
    await setDoc(doc(db, 'sesiones/a7'), sesion('gE', 'FARO-472', 7)); await setDoc(doc(db, 'pines/gE_7'), { h: H7, creado: 1 });
    await setDoc(doc(db, 'sesiones/t5'), sesion('gT', 'LUNA-118', 5)); await setDoc(doc(db, 'pines/gT_5'), { h: H7, creado: 1 });
  });
});

async function crearComoProfesor(v5) {
  const p = planIntegrados({ curso: CURSO, items: [], temas: [], grupos: GRUPOS, v5 });
  const db = profe(); const b = writeBatch(db);
  if (p.tema) b.set(doc(db, 'temas', p.tema.id), p.tema.datos);
  p.crear.forEach((c) => b.set(doc(db, 'items', c.id), c.datos));
  await assertSucceeds(b.commit());
  return p;
}

describe('EEE · ejercicios de clase incluidos (sin importar)', () => {
  test('el profesor crea el tema y los 11 elementos publicados con las reglas actuales (v5 y sin v5)', async () => {
    const p = await crearComoProfesor(true); assert(p.crear.length === 11 && p.tema);
    await env.clearFirestore(); await crearComoProfesor(false);
  });
  test('el alumno de EEE los ve publicados, con el tema, y entrega su resultado (cuaderno); el de otro grupo no los ve', async () => {
    const p = await crearComoProfesor(true);
    const a = anon('a7');
    const qs = await assertSucceeds(getDocs(query(collection(a, 'items'), where('visible', 'array-contains', 'gE'))));
    assert(qs.size === 11, 've los 11: ' + qs.size);
    await assertSucceeds(getDoc(doc(a, 'temas', p.tema.id)));
    for (const c of p.crear.slice(0, 3)) {
      await assertSucceeds(setDoc(doc(a, 'trabajos', `${c.id}_gE_7`), { item: c.id, curso: 'c2627', asig: 'eee', al: 'gE_7', grupo: 'gE', numero: 7, uid: 'a7', tipo: 'tarea',
        texto: `Actividad interactiva «${c.datos.titulo}» · 1 intento · Aciertos: 9/10 · Nota: 9`, enlaces: [], fecha: serverTimestamp(), estado: 'entregado', datos: { mejor: 9 } }));
    }
    await assertFails(getDoc(doc(anon('t5'), 'items', p.crear[0].id)));
    await assertFails(setDoc(doc(anon('t5'), 'trabajos', `${p.crear[0].id}_gT_5`), { item: p.crear[0].id, curso: 'c2627', asig: 'eee', al: 'gT_5', grupo: 'gT', numero: 5, uid: 't5', tipo: 'tarea', texto: 'x', enlaces: [], fecha: serverTimestamp(), estado: 'entregado' }));
  });
  test('un alumno no puede crear ni cambiar estos elementos', async () => {
    const p = await crearComoProfesor(true);
    await assertFails(setDoc(doc(anon('a7'), 'items', p.crear[0].id), { ...p.crear[0].datos, titulo: 'x' }));
  });
});
function assert(c, m) { if (!c) throw new Error(m || 'falla'); }
