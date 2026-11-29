// Pruebas de las prácticas del tablero una a una (vivienda):  node --test viv_practicas_test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICAS, practica, modeloInicial, modeloSolucion, estadoPasos, comprobarPractica, CIRCUITOS_VIV, ACCIONES } from './src/viv/practicas.js';
import { leerViv, escribirViv, vivAbierta, alternarViv, sinTokens, leerGuiadas } from './src/circ/guiadas.js';

const todas = (Pr) => Object.fromEntries(Pr.pasos.filter((s) => s.accion).map((s) => [s.accion, true]));

test('las 4 prácticas «desde cero» (vb1…vb4) van antes y las 7 de siempre (vp1…vp7) no cambian de id', () => {
  assert.deepEqual(PRACTICAS.map((p) => p.id), ['vb1', 'vb2', 'vb3', 'vb4', 'vp1', 'vp2', 'vp3', 'vp4', 'vp5', 'vp6', 'vp7']);
  assert.deepEqual(PRACTICAS.filter((p) => p.id.startsWith('vp')).map((p) => p.n), [1, 2, 3, 4, 5, 6, 7]);
  for (const Pr of PRACTICAS) { assert.ok(Pr.pasos.length >= 3, Pr.id); assert.ok(Pr.title, Pr.id); for (const s of Pr.pasos) if (s.accion) assert.ok(ACCIONES[s.accion], s.accion); }
  assert.equal(practica('vp9'), null);
});

test('circuitos ITC-BT-25: PIA y sección de C1…C5', () => {
  const t = Object.fromEntries(CIRCUITOS_VIV.map((c) => [c.c, [c.pia, c.sec]]));
  assert.deepEqual(t, { C1: [10, 1.5], C2: [16, 2.5], C3: [25, 6], C4: [20, 4], C5: [16, 2.5] });
});

for (const Pr of PRACTICAS) {
  test(`${Pr.id}: el montaje de partida no aprueba y la solución sí`, () => {
    const m0 = modeloInicial(Pr);
    assert.equal(comprobarPractica(Pr, m0, { realista: false }).ok, false);
    assert.equal(estadoPasos(Pr, m0, {})[0].ok, false);
    const ms = modeloSolucion(Pr);
    const st = estadoPasos(Pr, ms, todas(Pr));
    assert.ok(st.every((s) => s.ok), st.filter((s) => !s.ok).map((s) => Pr.pasos[s.i].t).join(' | '));
    const r = comprobarPractica(Pr, ms, { realista: false });
    assert.equal(r.ok, true, (r.items || []).filter((i) => !i.ok).map((i) => i.t).join(' | '));
  });
}

test('los pasos van en orden: sin el primero, los siguientes no cuentan', () => {
  const Pr = practica('vp2'); const m = modeloSolucion(Pr); const id = Pr.pasos.find((s) => s.cables).cables[0];
  m.cables = m.cables.filter((c) => c.id !== id);
  const st = estadoPasos(Pr, m, todas(Pr));
  assert.equal(st[0].ok, false); assert.ok(st.slice(1).every((s) => !s.ok)); assert.ok(st[0].faltan.length >= 1);
});

test('candados de vivienda: sin token todo abierto; el token no toca guiadas ni apartados', () => {
  const ids = PRACTICAS.map((p) => p.id); const base = ['teoria', 'guiadas:c1,c2'];
  assert.equal(leerViv(base), null); assert.equal(vivAbierta(base, 'vp3'), true);
  const a = alternarViv(base, 'vp3', false, ids);
  assert.equal(vivAbierta(a, 'vp3'), false); assert.equal(vivAbierta(a, 'vp1'), true);
  assert.deepEqual([...leerGuiadas(a)], ['c1', 'c2']); assert.deepEqual(sinTokens(a), ['teoria']);
  const b = alternarViv(a, 'vp3', true, ids); assert.equal(vivAbierta(b, 'vp3'), true);
  assert.deepEqual(escribirViv(b, null), base);
});

import { planoSVG } from './src/viv/proyectos.js';
test('el plano dibuja un trazo por cada tubo', () => {
  for (const id of ['luz', 'conmutada', 'cuadro', 'luz-enchufe']) {
    const m = modeloSolucion(PRACTICAS.find((p) => p.proy === id)); assert.ok(m.tubos.length >= 1, id);
    const n = (planoSVG(m).match(/stroke="#9aa1a8"/g) || []).length; assert.equal(n, m.tubos.length, id);
  }
});

test('práctica 1: el cuadro lleva también los PIAs C3 25 A, C4 20 A y C5 16 A sin cablear', () => {
  const Pr = practica('vp1');
  for (const m of [modeloInicial(Pr), modeloSolucion(Pr)]) {
    const P = Object.fromEntries(m.parts.filter((p) => /^C[1-5]$/.test(p.id)).map((p) => [p.id, p.In]));
    assert.deepEqual(P, { C1: 10, C2: 16, C3: 25, C4: 20, C5: 16 });
    assert.equal(new Set(m.parts.filter((p) => p.cuadro && p.slot != null).map((p) => p.slot)).size, m.parts.filter((p) => p.cuadro && p.slot != null).length);
  }
  assert.equal(comprobarPractica(Pr, modeloSolucion(Pr), { realista: true }).ok, true);
});

test('progreso de siempre a salvo: un alumno con vp1…vp7 hechas sigue con ellas hechas tras añadir vb1…vb4', async () => {
  const { progresoRegistro, VIV_PR } = await import('./src/viv/indice.js');
  const { resumenAlumno } = await import('./src/lms/concurso.js');
  const antes = Object.fromEntries(['vp1', 'vp2', 'vp3', 'vp4', 'vp5', 'vp6', 'vp7'].map((id) => [id, { guiada: true, autonoma: true }]));
  const e = { practica: 'v6', datos: { montaje: JSON.stringify({ practicas: antes }) } };
  const reg = progresoRegistro(e);
  for (const id of Object.keys(antes)) { assert.ok(practica(id), id); assert.equal(reg[id].guiada, true); assert.equal(reg[id].autonoma, true); }
  assert.deepEqual(resumenAlumno([e]), { cg: 0, ca: 0, vg: 7, va: 7 }); assert.equal(VIV_PR.length, 7); // el concurso cuenta igual que antes
  // candados ya guardados: un grupo con «vivienda:vp1,vp2» sigue con vp1 y vp2 abiertas; al abrir vb1 no se pierde nada
  const ap = ['vivienda:vp1,vp2']; assert.equal(vivAbierta(ap, 'vp1'), true); assert.equal(vivAbierta(ap, 'vp3'), false);
  const ap2 = alternarViv(ap, 'vb1', true, PRACTICAS.map((p) => p.id)); assert.deepEqual([...leerViv(ap2)].sort(), ['vb1', 'vp1', 'vp2']);
  // sin token (lo normal) todo abierto, también las nuevas
  assert.equal(vivAbierta([], 'vb1'), true);
});

test('registro v6: se fusiona con lo del servidor, añade las vb y nunca borra vp ya registradas', async () => {
  const { registroPr } = await import('./src/viv/practilab.js');
  const servidor = { vp1: { guiada: true, autonoma: true, model: { m: 1 } }, vp3: { guiada: true, autonoma: false, model: { m: 3 } }, vp9: { guiada: true, autonoma: false } };
  const local = new Set(['vb1']);
  const r = registroPr(servidor, PRACTICAS.map((p) => p.id), { guiada: (id) => local.has(id), autonoma: () => false, model: (id) => (id === 'vb1' ? { m: 'b1' } : null) });
  assert.deepEqual(r.vp1, { guiada: true, autonoma: true, model: { m: 1 } }); // el montaje del servidor no se pierde aunque aquí no esté
  assert.deepEqual(r.vp3, { guiada: true, autonoma: false, model: { m: 3 } });
  assert.deepEqual(r.vb1, { guiada: true, autonoma: false, model: { m: 'b1' } });
  assert.ok(r.vp9, 'una clave desconocida del servidor se conserva');
  assert.equal(r.vp2, undefined);
  assert.deepEqual(registroPr(null, ['vp1'], { guiada: () => false, autonoma: () => false, model: () => null }), {});
});
