// Escape room · lo final (G3, H6, I5): reglas de escapeVivo, escapeVoto, escapeRubrica y la puerta «H» de «Mi historia».
//  · el alumno solo vota mientras el compañero está en el escaparate, nunca a sí mismo, y solo su propio voto;
//  · no lee los votos de otros ni la rúbrica; el profesor lo lee todo;
//  · la puerta H se abre con el PIN o desde el panel, como las demás.
import { test, before, after, beforeEach, describe } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, serverTimestamp, Timestamp, collection, query, where, getDocs, arrayUnion } from 'firebase/firestore';

const PROFE = 'profe@test.es'; const H7 = '7'.repeat(64);
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (grupo, codigo, numero) => ({ codigo, grupo, numero, pagina: 'x', desde: ts(Date.now() - 60000), latido: ts(Date.now() - 60000), revocada: false, pin: H7 });
const SAL = 'salprueba1234'; const hashPin = (pin) => createHash('sha256').update(SAL + pin).digest('hex');
const voto = (a, de, extra = {}) => ({ a, de, grupo: 'gE', ods: 9, com: 'Muy buena idea', fecha: serverTimestamp(), ...extra });
const vivo = (al, abierta = true) => ({ al, n: al ? +al.split('_')[1] : null, nombre: 'ChipVerde', producto: 'Chip IA', abierta, ms: 1, act: serverTimestamp() });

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
    await setDoc(doc(db, 'grupos/gO'), { nombre: 'Otro', asignaturas: ['proy2'], apartados: [], codigo: 'MAR-111', activo: true, horario: null, creado: 1, curso: 'c2627' });
    await setDoc(doc(db, 'codigos/MAR-111'), { grupo: 'gO', nombre: 'Otro', asignaturas: ['proy2'], apartados: [], activo: true, horario: null, curso: 'c2627' });
    for (const n of [7, 8, 9]) { await setDoc(doc(db, `sesiones/a${n}`), sesion('gE', 'FARO-472', n)); await setDoc(doc(db, `pines/gE_${n}`), { h: H7, creado: 1 }); }
    await setDoc(doc(db, 'sesiones/o1'), sesion('gO', 'MAR-111', 1)); await setDoc(doc(db, 'pines/gO_1'), { h: H7, creado: 1 });
    await setDoc(doc(db, 'escapeConf/pin'), { sal: SAL, hash: hashPin('4821'), fecha: 1 });
  });
});

describe('Escape final · escaparate y votos (G3)', () => {
  test('solo el profesor activa el escaparate; lo leen los alumnos de ese grupo y no los de otro', async () => {
    await assertFails(setDoc(doc(anon('a7'), 'escapeVivo/gE'), vivo('gE_7')));
    await assertSucceeds(setDoc(doc(profe(), 'escapeVivo/gE'), vivo('gE_7')));
    await assertFails(setDoc(doc(profe(), 'escapeVivo/gE'), vivo('gO_1'))); // alumno de otro grupo
    await assertFails(setDoc(doc(profe(), 'escapeVivo/gE'), { ...vivo('gE_7'), extra: 1 }));
    await assertSucceeds(getDoc(doc(anon('a8'), 'escapeVivo/gE')));
    await assertFails(getDoc(doc(anon('o1'), 'escapeVivo/gE')));
  });
  test('sin escaparate abierto no se vota; con él, sí; nunca a sí mismo ni en nombre de otro', async () => {
    const a8 = anon('a8');
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8')));
    await sembrar((db) => setDoc(doc(db, 'escapeVivo/gE'), vivo('gE_7', false)));
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8')));
    await sembrar((db) => setDoc(doc(db, 'escapeVivo/gE'), vivo('gE_7', true)));
    await assertSucceeds(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8')));
    await assertSucceeds(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8', { ods: 12 }))); // cambia su voto
    await assertFails(setDoc(doc(anon('a7'), 'escapeVoto/gE_7__gE_7'), voto('gE_7', 'gE_7'))); // a sí mismo
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_9'), voto('gE_7', 'gE_9'))); // en nombre de otro
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_9__gE_8'), voto('gE_9', 'gE_8'))); // a quien no está en el escaparate
    await assertFails(setDoc(doc(anon('o1'), 'escapeVoto/gE_7__gO_1'), voto('gE_7', 'gO_1', { grupo: 'gO' }))); // otro grupo
  });
  test('ODS de 1 a 17 y comentario corto (máx. 140)', async () => {
    await sembrar((db) => setDoc(doc(db, 'escapeVivo/gE'), vivo('gE_7')));
    const a8 = anon('a8');
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8', { ods: 0 })));
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8', { ods: 18 })));
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8', { com: 'x'.repeat(141) })));
    await assertFails(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8', { nota: 10 })));
    await assertSucceeds(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8', { ods: 17, com: 'x'.repeat(140) })));
  });
  test('el alumno lee su voto y no los de otros; el profesor lee todos y no los borra en curso abierto', async () => {
    await sembrar(async (db) => { await setDoc(doc(db, 'escapeVivo/gE'), vivo('gE_7')); await setDoc(doc(db, 'escapeVoto/gE_7__gE_9'), { ...voto('gE_7', 'gE_9'), fecha: 1 }); });
    const a8 = anon('a8');
    await assertSucceeds(setDoc(doc(a8, 'escapeVoto/gE_7__gE_8'), voto('gE_7', 'gE_8')));
    await assertSucceeds(getDoc(doc(a8, 'escapeVoto/gE_7__gE_8')));
    await assertFails(getDoc(doc(a8, 'escapeVoto/gE_7__gE_9')));
    await assertFails(getDoc(doc(anon('a7'), 'escapeVoto/gE_7__gE_8'))); // el presentado tampoco lee los votos
    await assertFails(getDocs(query(collection(a8, 'escapeVoto'), where('grupo', '==', 'gE'))));
    const r = await assertSucceeds(getDocs(query(collection(profe(), 'escapeVoto'), where('grupo', '==', 'gE'))));
    if (r.size !== 2) throw new Error('el profesor debería ver 2 votos');
    await assertFails(deleteDoc(doc(profe(), 'escapeVoto/gE_7__gE_8')));
    await assertFails(deleteDoc(doc(a8, 'escapeVoto/gE_7__gE_8')));
  });
});

describe('Escape final · rúbrica (I5)', () => {
  test('solo el profesor escribe y lee la rúbrica; se añade al historial sin borrar', async () => {
    const r = { al: 'gE_7', grupo: 'gE', crit: { '1.d': 7, '3.a': 5 }, autoria: 'ok', com: '', nota: null, act: serverTimestamp(), hist: arrayUnion({ ms: 1, nota: null }) };
    await assertFails(setDoc(doc(anon('a7'), 'escapeRubrica/gE_7'), r));
    await assertSucceeds(setDoc(doc(profe(), 'escapeRubrica/gE_7'), r, { merge: true }));
    await assertSucceeds(setDoc(doc(profe(), 'escapeRubrica/gE_7'), { ...r, nota: 6.5, hist: arrayUnion({ ms: 2, nota: 6.5 }) }, { merge: true }));
    await assertFails(getDoc(doc(anon('a7'), 'escapeRubrica/gE_7')));
    await assertFails(setDoc(doc(profe(), 'escapeRubrica/gE_7'), { ...r, nota: 11, hist: [] }));
    await assertFails(setDoc(doc(profe(), 'escapeRubrica/gE_7'), { ...r, autoria: 'quizas', hist: [] }));
    await assertFails(setDoc(doc(profe(), 'escapeRubrica/gE_8'), { ...r, hist: [] })); // al no coincide
    await assertFails(deleteDoc(doc(profe(), 'escapeRubrica/gE_7')));
    const d = (await assertSucceeds(getDoc(doc(profe(), 'escapeRubrica/gE_7')))).data();
    if (d.hist.length !== 2 || d.nota !== 6.5) throw new Error('historial incompleto');
  });
});

describe('Escape final · puerta de «Mi historia» (H6)', () => {
  const abrirPin = (db, al, esc, pin) => setDoc(doc(db, 'escapeAbre', `${al}_${esc}`), { al, esc, por: 'pin', fecha: serverTimestamp(), pin });
  test('sin PIN no se abre; con PIN sí; el profesor la abre desde el panel; la llamada «H» se guarda', async () => {
    const a = anon('a7');
    await assertFails(setDoc(doc(a, 'escapeAbre/gE_7_H'), { al: 'gE_7', esc: 'H', por: 'pin', fecha: serverTimestamp() }));
    await assertFails(abrirPin(a, 'gE_7', 'H', '0000'));
    await assertFails(abrirPin(a, 'gE_7', 'X', '4821'));
    await assertSucceeds(abrirPin(a, 'gE_7', 'H', '4821'));
    await assertSucceeds(updateDoc(doc(a, 'escapeAbre/gE_7_H'), { pin: deleteField() }));
    await assertSucceeds(getDoc(doc(a, 'escapeAbre/gE_7_H')));
    await assertFails(getDoc(doc(a, 'escapeAbre/gE_8_H')));
    await assertSucceeds(setDoc(doc(profe(), 'escapeAbre/gE_8_H'), { al: 'gE_8', esc: 'H', por: 'profesor', fecha: serverTimestamp() }));
    const est = { al: 'gE_7', grupo: 'gE', numero: 7, escena: 'E5', pos: {}, inv: [], mini: { E5: {}, final: { estrellas: { E1: 4 } } }, evid: { E5: { fin_concl: { t: 'x' } } }, energia: 90, llamada: { esc: 'H', ms: 1 }, log: {}, act: serverTimestamp(), v: 1 };
    await assertSucceeds(setDoc(doc(a, 'escape/gE_7'), est));
    await assertFails(setDoc(doc(a, 'escape/gE_7'), { ...est, escena: 'H' })); // la escena sigue siendo E1..E5
  });
});
