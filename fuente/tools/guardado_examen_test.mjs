// Pruebas del guardado del examen formal (copia local, reintentos, entrega fallida). node --test guardado_examen_test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ESPERAS_MS, siguienteEspera, claveLocal, fmtHora, textoEstado,
  guardarLocal, leerLocal, borrarLocal, mezclarRespuestas, crearControl,
  TEXTO_ERROR, TEXTO_OK, TEXTO_ENTREGA_KO, conTiempo, cierrePorEntrega,
} from './src/portal/guardado-examen.js';

test('clave local por examen y alumno (grupo_nº), sin nombres', () => {
  assert.equal(claveLocal('itemE01', 'gE_7'), 'examen:respuestas:itemE01:gE_7');
});

test('espera creciente: 2 s, 4 s, 8 s, 16 s y se queda en 30 s', () => {
  assert.deepEqual(ESPERAS_MS, [2000, 4000, 8000, 16000, 30000]);
  assert.equal(siguienteEspera(0), 2000);
  assert.equal(siguienteEspera(1), 4000);
  assert.equal(siguienteEspera(4), 30000);
  assert.equal(siguienteEspera(99), 30000);
  assert.equal(siguienteEspera(-1), 2000);
});

test('hora y «Guardado hh:mm»', () => {
  const t = new Date(2026, 11, 6, 20, 7).getTime();
  assert.equal(fmtHora(t, new Date(t)), '20:07');
  assert.equal(textoEstado(t), 'Guardado 20:07');
  assert.equal(textoEstado(null), '');
  assert.match(TEXTO_ERROR, /No se ha podido guardar/);
  assert.equal(TEXTO_OK, 'Guardado');
  assert.match(TEXTO_ENTREGA_KO, /No se ha podido entregar/);
});

function memoria() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    get raw() { return m; },
  };
}

test('copia local: guarda, lee y borra; un JSON roto no tumba nada', () => {
  const store = memoria(); const k = claveLocal('it', 'g_1');
  assert.equal(leerLocal(store, k), null);
  assert.equal(guardarLocal(store, k, { q1: 1 }, { pendiente: true, t: 100 }), true);
  assert.deepEqual(leerLocal(store, k), { respuestas: { q1: 1 }, pendiente: true, t: 100 });
  borrarLocal(store, k);
  assert.equal(leerLocal(store, k), null);
  store.setItem(k, '{no');
  assert.equal(leerLocal(store, k), null);
});

test('mezclar: la copia pendiente o más reciente manda; si no, manda el servidor', () => {
  const s = { q1: 'servidor', q2: 's2' };
  assert.deepEqual(mezclarRespuestas(s, null), s);
  assert.deepEqual(mezclarRespuestas(s, { respuestas: { q1: 'local' }, pendiente: true, t: 1 }), { q1: 'local', q2: 's2' });
  assert.deepEqual(mezclarRespuestas(s, { respuestas: { q1: 'vieja' }, pendiente: false, t: 5 }, 10), { q1: 'servidor', q2: 's2' });
  assert.deepEqual(mezclarRespuestas(s, { respuestas: { q1: 'nueva' }, pendiente: false, t: 20 }, 10), { q1: 'nueva', q2: 's2' });
});

function reloj() {
  let t = 1_000_000; const tareas = [];
  const programar = (fn, ms) => { const id = { t: t + ms, fn }; tareas.push(id); return id; };
  const cancelar = (id) => { const i = tareas.indexOf(id); if (i >= 0) tareas.splice(i, 1); };
  const avanzar = async (ms) => {
    t += ms;
    const due = tareas.filter((x) => x.t <= t).sort((a, b) => a.t - b.t);
    for (const x of due) { const i = tareas.indexOf(x); if (i >= 0) tareas.splice(i, 1); await x.fn(); }
  };
  return { ahora: () => t, programar, cancelar, avanzar, get pendientes() { return tareas.length; } };
}

test('fallo de guardado: avisa, deja copia pendiente y reintenta con espera creciente; al recuperar avisa «Guardado»', async () => {
  const store = memoria(); const r = reloj();
  const cambios = []; let n = 0;
  const escribir = async (resp) => { n += 1; if (n <= 2) throw new Error('offline'); assert.deepEqual(resp, { q1: 'Ohmio' }); };
  const c = crearControl({ escribir, store, clave: 'k', ahora: r.ahora, programar: r.programar, cancelar: r.cancelar, onCambio: (s) => cambios.push({ ...s }) });
  const a = await c.guardar({ q1: 'Ohmio' });
  assert.equal(a.ok, false);
  assert.equal(c.estado.error, true);
  assert.equal(leerLocal(store, 'k').pendiente, true);
  assert.equal(cambios.at(-1).textoError, TEXTO_ERROR);
  assert.equal(r.pendientes, 1);
  await r.avanzar(2000); // 2.º intento, sigue fallando
  assert.equal(n, 2);
  await r.avanzar(4000); // 3.º, recupera
  assert.equal(n, 3);
  assert.equal(c.estado.error, false);
  assert.equal(cambios.at(-1).okReciente, true);
  assert.equal(cambios.at(-1).textoOk, TEXTO_OK);
  assert.match(cambios.at(-1).estado, /^Guardado /);
  assert.equal(leerLocal(store, 'k').pendiente, false);
  c.parar();
});

test('Reintentar escribe enseguida, sin esperar el siguiente ciclo', async () => {
  const r = reloj(); let n = 0;
  const escribir = async () => { n += 1; if (n === 1) throw new Error('offline'); };
  const c = crearControl({ escribir, ahora: r.ahora, programar: r.programar, cancelar: r.cancelar });
  await c.guardar({ q: 1 });
  assert.equal(n, 1);
  const ok = await c.reintentar();
  assert.equal(ok.ok, true);
  assert.equal(n, 2);
  assert.equal(r.pendientes, 0);
  c.parar();
});

test('si la entrega falla no se da por entregada: devuelve error, conserva la copia y no borra lo local', async () => {
  const store = memoria(); const r = reloj();
  const escribir = async () => { throw new Error('offline'); };
  const c = crearControl({ escribir, store, clave: 'ent', ahora: r.ahora, programar: r.programar, cancelar: r.cancelar });
  const r1 = await c.entregar({ q1: 1 }, escribir);
  assert.equal(r1.ok, false);
  assert.ok(r1.error);
  assert.equal(c.estado.error, true);
  assert.deepEqual(leerLocal(store, 'ent').respuestas, { q1: 1 });
  assert.equal(leerLocal(store, 'ent').pendiente, true);
  c.parar();
});

test('entrega correcta borra la copia local y no deja el aviso de error', async () => {
  const store = memoria(); const r = reloj();
  const c = crearControl({ escribir: async () => {}, store, clave: 'ent', ahora: r.ahora, programar: r.programar, cancelar: r.cancelar });
  const r1 = await c.entregar({ q1: 2 }, async (resp) => { assert.deepEqual(resp, { q1: 2 }); });
  assert.equal(r1.ok, true);
  assert.equal(leerLocal(store, 'ent'), null);
  assert.equal(c.estado.error, false);
  c.parar();
});

test('conTiempo: si la escritura no responde, falla y no se queda colgado', async () => {
  const t0 = Date.now();
  await assert.rejects(() => conTiempo(new Promise(() => {}), 40), /tiempo/);
  assert.ok(Date.now() - t0 < 400);
  assert.equal(await conTiempo(Promise.resolve(7), 200), 7);
});

test('no se cierra el examen si la entrega solo está pendiente de acuse del servidor', () => {
  assert.equal(cierrePorEntrega({ estado: 'entregado' }), true);
  assert.equal(cierrePorEntrega({ estado: 'entregado', pendiente: true }), false);
  assert.equal(cierrePorEntrega({ estado: 'en_curso' }), false);
  assert.equal(cierrePorEntrega({ estado: 'entregado', pendiente: false }), true);
  assert.equal(cierrePorEntrega(null), false);
});
