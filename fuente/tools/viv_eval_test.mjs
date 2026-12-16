// Prueba de «Evaluación de vivienda» (src/viv/evaluacion.js): node viv_eval_test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { EVALS_VIV, modeloExamen, corregirMontaje, corregirNivelViv } from './src/viv/evaluacion.js';
import { modeloSolucion, practica } from './src/viv/practicas.js';
import { leerVivEv, escribirVivEv, vivEvAbierta, sinTokens } from './src/circ/guiadas.js';
test('tres niveles con entregas v7, v8 y v9', () => { assert.deepEqual(EVALS_VIV.map((e) => e.entrega), ['v7', 'v8', 'v9']); });
test('cada montaje de partida suspende y la solución saca un 10', () => {
  for (const ev of EVALS_VIV) {
    for (const mt of ev.montajes) assert.equal(corregirMontaje(mt, modeloExamen(mt)).ok, false, `${ev.id} ${mt.de} de partida`);
    const R = corregirNivelViv(ev, ev.montajes.map((mt) => modeloSolucion(practica(mt.de)))); assert.equal(R.ok, true, ev.id); assert.equal(R.nota, 10, ev.id);
    const V = corregirNivelViv(ev, ev.montajes.map((mt) => modeloExamen(mt))); assert.equal(V.nota, 0, ev.id + ': entregar sin hacer nada saca un 0');
  }
});
test('la avería del nivel 3 tiene el retorno azul y la base sin tierra', () => {
  const mt = EVALS_VIV[2].montajes[1]; const m = modeloExamen(mt);
  assert.equal(m.cables.find((c) => c.id === 'r2').color, 'azul'); assert.ok(!m.cables.some((c) => c.id === 'epe'));
  const R = corregirMontaje(mt, m); assert.ok(R.score < 1 && R.score >= 0);
});
test('candados de la evaluación: cerrados sin token, se abren uno a uno y no se ven como apartados', () => {
  assert.equal(vivEvAbierta([], 've1'), false);
  const a = escribirVivEv(['circuitos'], ['ve1']); assert.equal(vivEvAbierta(a, 've1'), true); assert.equal(vivEvAbierta(a, 've2'), false);
  assert.deepEqual([...leerVivEv(a)], ['ve1']); assert.deepEqual(sinTokens(a), ['circuitos']);
  assert.deepEqual(escribirVivEv(a, []), ['circuitos']);
});
import { VIV_PR, VIV_PB, VIV_TODAS, VIV_EV, progresoRegistro } from './src/viv/indice.js';
import { PRACTICAS as PRS } from './src/viv/practicas.js';
test('el índice ligero del panel coincide con las prácticas y los niveles', () => {
  assert.deepEqual(VIV_TODAS.map((p) => [p.id, p.n, p.title]), PRS.map((p) => [p.id, p.n, p.title]));
  assert.deepEqual(VIV_PR.map((p) => p.id), ['vp1', 'vp2', 'vp3', 'vp4', 'vp5', 'vp6', 'vp7']); assert.deepEqual(VIV_PB.map((p) => p.id), ['vb1', 'vb2', 'vb3', 'vb4']);
  assert.deepEqual(VIV_EV.map((e) => [e.id, e.entrega, e.nivel, e.title]), EVALS_VIV.map((e) => [e.id, e.entrega, e.nivel, e.title]));
  assert.deepEqual(progresoRegistro({ datos: { montaje: JSON.stringify({ practicas: { vp2: { guiada: true, autonoma: false } } }) } }), { vp2: { guiada: true, autonoma: false } });
  assert.deepEqual(progresoRegistro({ datos: { montaje: 'no-json' } }), {});
});
import { lsKeyViv, migrarViv } from './src/viv/almacen.js';
test('avance por usuario en el mismo navegador y migración sin perder nada', () => {
  const mapa = new Map(); const ls = { get length() { return mapa.size; }, key: (i) => [...mapa.keys()][i], getItem: (k) => (mapa.has(k) ? mapa.get(k) : null), setItem: (k, v) => mapa.set(k, String(v)), removeItem: (k) => mapa.delete(k) };
  assert.equal(lsKeyViv('pr:done:vp2', null), 'viv:v1:pr:done:vp2');
  assert.equal(lsKeyViv('pr:done:vp2', 'g1_07'), 'viv:v1:u:g1_07:pr:done:vp2');
  assert.equal(lsKeyViv('sa1', 'g1_07'), 'viv:v1:sa1', 'la SA1 y los proyectos no cambian de sitio');
  ls.setItem('viv:v1:pr:done:vp2', 'true'); ls.setItem('viv:v1:evres:ve1', '{"nota":10}'); ls.setItem('viv:v1:sa1', '{}');
  assert.equal(migrarViv('g1_07', ls), 2);
  assert.equal(ls.getItem('viv:v1:u:g1_07:pr:done:vp2'), 'true'); assert.equal(ls.getItem('viv:v1:u:g1_07:evres:ve1'), '{"nota":10}');
  assert.equal(ls.getItem('viv:v1:pr:done:vp2'), null); assert.equal(ls.getItem('viv:v1:sa1'), '{}');
  assert.equal(migrarViv('g1_08', ls), 0, 'el segundo usuario del navegador empieza de cero');
});

// ---- Nota del examen del tablero por partes (conexiones, posiciones, REBT) con lista fija de requisitos
import { notaMontaje, requisitosMontaje, PESOS_EXAMEN_TABLERO } from './src/viv/evaluacion.js';
const TODOS = EVALS_VIV.flatMap((ev) => ev.montajes);
const sinCable = (m, id) => { const x = structuredClone(m); x.cables = x.cables.filter((c) => c.id !== id); return x; };
const aCuerdas = (mt) => { const s = modeloSolucion(practica(mt.de)), i = modeloExamen(mt); return s.cables.filter((c) => !i.cables.some((w) => w.id === c.id)).map((c) => c.id); };
test('pesos en una constante que suma 1', () => { const t = Object.values(PESOS_EXAMEN_TABLERO).reduce((a, b) => a + b, 0); assert.ok(Math.abs(t - 1) < 1e-9); });
test('los 6 montajes: sin tocar = 0 y solución = 10', () => {
  assert.equal(TODOS.length, 6);
  for (const mt of TODOS) {
    assert.equal(corregirMontaje(mt, modeloExamen(mt)).score, 0, `${mt.de} sin tocar`);
    assert.equal(corregirMontaje(mt, modeloSolucion(practica(mt.de))).score, 1, `${mt.de} solución`);
  }
});
test('la lista de requisitos es fija (sale de la solución) y no depende de lo que monte el alumno', () => {
  for (const mt of TODOS) {
    const a = requisitosMontaje(mt); const b = requisitosMontaje(mt);
    assert.equal(a, b); assert.ok(a.conexiones.length > 0 && a.rebt.length > 0, mt.de);
    const n1 = notaMontaje(mt, modeloExamen(mt)).partes, n2 = notaMontaje(mt, modeloSolucion(practica(mt.de))).partes;
    for (const k of ['conexiones', 'posiciones', 'rebt']) assert.equal(n1[k].total, n2[k].total, `${mt.de} ${k}`);
  }
});
test('el montaje de partida no da puntos aunque ya cumpla muchas normas', () => {
  for (const mt of TODOS) { const p = notaMontaje(mt, modeloExamen(mt)).partes; assert.equal(p.rebt.gan, 0); assert.equal(p.conexiones.gan, 0); assert.ok(p.rebt.total > p.rebt.porHacer, mt.de); }
});
test('falta 1 cable: entre 6 y 9 (exactamente 7) en los 5 montajes de montar (cualquier cable)', () => {
  for (const mt of TODOS.filter((x) => !x.averia)) for (const id of aCuerdas(mt)) {
    const n = corregirMontaje(mt, sinCable(modeloSolucion(practica(mt.de)), id)).score * 10;
    assert.ok(n >= 6 && n <= 9, `${mt.de} sin ${id}: ${n.toFixed(2)}`);
  }
});
test('avería: reparar uno de los dos fallos da un 7; con un cable de menos en lo que ya estaba, entre 6 y 9 o menos', () => {
  const mt = TODOS.find((x) => x.averia); const s = modeloSolucion(practica(mt.de));
  const soloTierra = structuredClone(s); soloTierra.cables.find((c) => c.id === 'r2').color = 'azul';
  assert.equal(corregirMontaje(mt, soloTierra).score, 0.7);
  assert.equal(corregirMontaje(mt, sinCable(s, 'epe')).score, 0.7);
  const dos = sinCable(soloTierra, 'mPE'); assert.ok(corregirMontaje(mt, dos).score <= NOTA_EXAMEN_TABLERO.topeVariosFallos / 10);
});
// Decisión del profesor (16/12/2026): los 3 casos en los 6 montajes (18 casos). «Un fallo» = le falta un solo arreglo:
// en la avería, haber reparado uno de los dos fallos; en los de montar, la solución con un cable de menos o con un color mal.
import { NOTA_EXAMEN_TABLERO } from './src/viv/evaluacion.js';
const unFallo = (mt) => {
  const s = modeloSolucion(practica(mt.de));
  if (mt.averia) { const x = structuredClone(s); x.cables.find((c) => c.id === 'r2').color = 'azul'; return x; }
  return sinCable(s, aCuerdas(mt)[0]);
};
test('la nota está en una constante: 0, 7 (entre 6 y 9) y 10', () => {
  const N = NOTA_EXAMEN_TABLERO; assert.equal(N.completo, 10); assert.equal(N.unFallo, 7); assert.equal(N.nada, 0);
  assert.ok(N.unFallo >= N.minUnFallo && N.unFallo <= N.maxUnFallo && N.minUnFallo === 6 && N.maxUnFallo === 9);
  assert.ok(N.topeVariosFallos <= N.minUnFallo, 'con dos fallos o más, nunca más que con uno');
  assert.ok(Object.isFrozen(N));
});
for (const mt of EVALS_VIV.flatMap((ev) => ev.montajes)) {
  test(`${mt.de}: sin arreglar nada = 0`, () => assert.equal(corregirMontaje(mt, modeloExamen(mt)).score * 10, 0));
  test(`${mt.de}: un solo fallo = 7`, () => { const R = corregirMontaje(mt, unFallo(mt)); assert.equal(R.score * 10, 7); assert.equal(R.caso, 'unFallo'); });
  test(`${mt.de}: todo bien = 10`, () => { const R = corregirMontaje(mt, modeloSolucion(practica(mt.de))); assert.equal(R.score * 10, 10); assert.equal(R.caso, 'completo'); });
}
test('un solo fallo de cualquier tipo en los de montar = 7 (cualquier cable de menos, o un color cambiado)', () => {
  for (const mt of TODOS.filter((x) => !x.averia)) {
    const s = modeloSolucion(practica(mt.de));
    for (const id of aCuerdas(mt)) assert.equal(corregirMontaje(mt, sinCable(s, id)).score * 10, 7, `${mt.de} sin ${id}`);
    const x = structuredClone(s); const c = x.cables.find((w) => w.color === 'azul'); if (c) { c.color = 'marron'; const R = corregirMontaje(mt, x); if (!R.ok) assert.equal(R.score * 10, 7, `${mt.de} color`); }
  }
});
test('más fallos, nunca más nota (quitando cables uno a uno y cambiando colores)', () => {
  let semilla = 7; const azar = () => (semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (const mt of TODOS) for (let vuelta = 0; vuelta < 6; vuelta++) {
    let m = modeloSolucion(practica(mt.de)); let antes = corregirMontaje(mt, m).score;
    const ids = m.cables.map((c) => c.id).sort(() => azar() - 0.5);
    const corte = Math.floor(azar() * ids.length); // unos cables se quitan y otros (que se quedan) cambian de color: cada paso añade un fallo
    for (const [j, id] of ids.entries()) {
      if (j >= corte) { m = structuredClone(m); const c = m.cables.find((x) => x.id === id); c.color = c.color === 'azul' ? 'marron' : 'azul'; }
      else m = sinCable(m, id);
      const ahora = corregirMontaje(mt, m).score; assert.ok(ahora <= antes + 1e-9, `${mt.de}: ${antes} → ${ahora} al tocar ${id}`); antes = ahora;
    }
  }
});
