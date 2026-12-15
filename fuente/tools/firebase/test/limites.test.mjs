// grok-mejoras-dic · fase 4: límites de tamaño de los campos libres (escape: evid, mini, log; entregas: comprobacion y respuestas).
//  · lo que escriben hoy los juegos y laboratorios (y bastante más) sigue entrando;
//  · un documento inflado a propósito (miles de entradas) se rechaza;
//  · lo ya guardado no se toca: el profesor puede seguir calificando una entrega antigua aunque supere los límites.
import { test, before, after, beforeEach, describe } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, setDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const PROFE = 'profe@test.es'; const H7 = '7'.repeat(64);
let env;
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const profe = () => env.authenticatedContext('profe-uid', { email: PROFE, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const ts = (ms) => Timestamp.fromMillis(ms);
async function sembrar(fn) { await env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore())); }
const sesion = (grupo, codigo, numero) => ({ codigo, grupo, numero, pagina: 'x', desde: ts(Date.now() - 60000), latido: ts(Date.now() - 60000), revocada: false, pin: H7 });
const muchos = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['k' + i, f(i)]));
const estado = (extra = {}) => ({ al: 'gE_7', grupo: 'gE', numero: 7, escena: 'E2', pos: {}, inv: [], mini: {}, evid: {}, energia: 90, llamada: null, log: { tabs: 0 }, act: serverTimestamp(), v: 1, sencillo: false, ...extra });
const ent = (datos) => ({ uid: 'a7', codigo: 'FARO-472', grupo: 'gE', numero: 7, practica: 'c4', tipo: 'circuitos', titulo: 'Práctica 4', fecha: serverTimestamp(), datos, nota: null, comentario: '', al: 'gE_7' });

before(async () => {
  setLogLevel('silent');
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({ projectId: 'demo-portal', firestore: { rules: readFileSync(new URL('../firestore.rules.desplegar', import.meta.url), 'utf8'), host, port: +port } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await sembrar(async (db) => {
    await setDoc(doc(db, 'grupos/gE'), { nombre: 'Grupo de prueba', asignaturas: ['proy2', 'eee'], apartados: [], codigo: 'FARO-472', activo: true, horario: null, creado: 1, curso: 'c2627' });
    await setDoc(doc(db, 'codigos/FARO-472'), { grupo: 'gE', nombre: 'Grupo de prueba', asignaturas: ['proy2', 'eee'], apartados: [], activo: true, horario: null, curso: 'c2627' });
    await setDoc(doc(db, 'sesiones/a7'), sesion('gE', 'FARO-472', 7)); await setDoc(doc(db, 'pines/gE_7'), { h: H7, creado: 1 });
  });
});

describe('Límites de tamaño · escape', () => {
  test('un estado real (y con mucho margen) entra', async () => {
    const a = anon('a7');
    const real = estado({
      evid: { E1: { correo: { t: 'Hola', r: { teclas: 4 } } }, E5: muchos(60, (i) => ({ t: 'texto ' + i, r: { teclas: 5 } })) },
      mini: { E2: { cursoFallos: 2 }, cuadrante: muchos(150, () => 'x'), spin: { epi: [{ u: 1, p: 2 }] }, final: { voto: 3 } },
      log: { tabs: 1, seg: 2, inicio: 1, intro: 2, actMs: 3, puertas: { E1: 1, E2: 2, H: 3 }, llamN: { E1: 1 }, repN: { E2: 1 }, repVisto: { E2: 1 }, ultLlamada: { E2: 4 } },
    });
    await assertSucceeds(setDoc(doc(a, 'escape/gE_7'), real));
  });
  test('evid, mini o log inflados se rechazan', async () => {
    const a = anon('a7');
    await assertFails(setDoc(doc(a, 'escape/gE_7'), estado({ evid: { E5: muchos(101, () => ({ t: 'x' })) } })));
    await assertFails(setDoc(doc(a, 'escape/gE_7'), estado({ mini: { E3: muchos(301, () => 1) } })));
    await assertFails(setDoc(doc(a, 'escape/gE_7'), estado({ log: muchos(41, () => 1) })));
    await assertFails(setDoc(doc(a, 'escape/gE_7'), estado({ log: { tabs: 0, puertas: muchos(21, () => 1) } })));
    await assertSucceeds(setDoc(doc(a, 'escape/gE_7'), estado({ evid: { E5: muchos(100, () => ({ t: 'x' })) } })), 'justo en el límite');
  });
});

describe('Límites de tamaño · entregas', () => {
  test('una entrega real entra; respuestas o comprobaciones infladas no', async () => {
    const a = anon('a7');
    const comp = { ok: false, nota: 6.5, guiada: true, items: Array.from({ length: 60 }, (_, i) => ({ t: 'Comprobación ' + i, ok: i % 2 === 0 })) };
    await assertSucceeds(setDoc(doc(a, 'entregas/gE_7_c4'), ent({ montaje: '{}', respuestas: muchos(40, () => '12 V'), comprobacion: comp })));
    await assertFails(setDoc(doc(a, 'entregas/gE_7_c4'), ent({ respuestas: muchos(301, () => 'x') })));
    await assertFails(setDoc(doc(a, 'entregas/gE_7_c4'), ent({ comprobacion: { ...comp, items: Array.from({ length: 301 }, () => ({ t: 'x', ok: true })) } })));
    await assertFails(setDoc(doc(a, 'entregas/gE_7_c4'), ent({ comprobacion: muchos(21, () => 1) })));
    await assertFails(setDoc(doc(a, 'entregas/gE_7_c4'), ent({ respuestas: 'no es un mapa' })));
  });
  test('lo ya guardado no se toca: el profesor califica una entrega antigua que supera los límites', async () => {
    await sembrar(async (db) => { await setDoc(doc(db, 'entregas/gE_7_c4'), { ...ent({ respuestas: muchos(400, () => 'x') }), fecha: ts(1) }); });
    await assertSucceeds(updateDoc(doc(profe(), 'entregas/gE_7_c4'), { nota: 7.25, comentario: 'Bien', notaFecha: serverTimestamp() }));
  });
});
