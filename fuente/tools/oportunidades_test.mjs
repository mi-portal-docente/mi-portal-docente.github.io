// Pruebas de las oportunidades de la Evaluación de circuitos (src/circ/oportunidades.js).
import assert from 'node:assert/strict';
import {
  leerOportunidades, escribirOportunidades, copiarOportunidades, oportunidadesMax, limitarN,
  intentosDeEntrega, intentosUsadosLab, notaAutoLab, resumenEval, puedeReentregar,
  datosAlReentregar, mejorIntentoLab, esTokenEvOp, esEvalCircuitos, PREFIJO,
} from './src/circ/oportunidades.js';

let n = 0; const t = (nombre, f) => { f(); n++; console.log('OK  ' + nombre); };

t('por defecto 1 oportunidad y límites 1–10', () => {
  assert.equal(oportunidadesMax(undefined, 'n1', 'g_1'), 1);
  assert.equal(oportunidadesMax([], 'n1', 'g_1'), 1);
  assert.equal(oportunidadesMax(['circuitos'], 'n1'), 1);
  assert.equal(limitarN(99), 10); assert.equal(limitarN(0), 1); assert.equal(limitarN('x'), 1);
  assert.ok(esEvalCircuitos('n1') && esEvalCircuitos('n5') && !esEvalCircuitos('c1') && !esEvalCircuitos('a1'));
});

t('token evop: N por nivel; sin entrada = 1; convive con los demás tokens', () => {
  const a = escribirOportunidades(['circuitos', 'evaluacion:n1', 'guiadas:c1'], { id: 'n1', n: 2 });
  assert.ok(a.includes('circuitos') && a.includes('evaluacion:n1') && a.includes('guiadas:c1'));
  assert.equal(a.filter(esTokenEvOp).length, 1);
  assert.equal(a.find(esTokenEvOp), PREFIJO + 'n1=2');
  assert.equal(oportunidadesMax(a, 'n1', 'g_1'), 2);
  assert.equal(oportunidadesMax(a, 'n2', 'g_1'), 1);
  const b = escribirOportunidades(a, { id: 'n2', n: 3 });
  assert.equal(b.filter(esTokenEvOp).length, 1);
  assert.equal(oportunidadesMax(b, 'n2'), 3);
  const c = escribirOportunidades(b, { id: 'n1', n: 1 });
  assert.equal(oportunidadesMax(c, 'n1'), 1);
  assert.ok(c.find(esTokenEvOp).includes('n2=3') && !c.find(esTokenEvOp).includes('n1='));
  const d = escribirOportunidades(c, { id: 'n2', n: 1 });
  assert.equal(d.find(esTokenEvOp), undefined);
  assert.deepEqual(d.filter((x) => x === 'circuitos' || x.startsWith('evaluacion') || x.startsWith('guiadas')).length, 3);
});

t('extra de un alumno sube su total y nunca lo baja de N del nivel', () => {
  let a = escribirOportunidades(['circuitos'], { id: 'n1', n: 2 });
  a = escribirOportunidades(a, { id: 'n1', al: '2CFGBA_5', total: 4 });
  a = escribirOportunidades(a, { id: 'n1', al: '2CFGBA_7', total: 1 }); // no baja de 2
  assert.equal(oportunidadesMax(a, 'n1', '2CFGBA_5'), 4);
  assert.equal(oportunidadesMax(a, 'n1', '2CFGBA_7'), 2);
  assert.equal(oportunidadesMax(a, 'n1', '2CFGBA_1'), 2);
  assert.ok(a.find(esTokenEvOp).includes('n1:2CFGBA/5=4'));
  assert.ok(!a.find(esTokenEvOp).includes('/7='));
  const { extra } = leerOportunidades(a);
  assert.equal(extra['n1:2CFGBA_5'], 4);
});

t('copiarOportunidades conserva el token al guardar el formulario del grupo', () => {
  const origen = escribirOportunidades(['circuitos', 'evaluacion:n1', 'evop:n1=2'], { id: 'n1', al: 'g_3', total: 3 });
  const destino = ['esp32', 'circuitos'];
  const c = copiarOportunidades(destino, origen);
  assert.deepEqual(c.filter((x) => !esTokenEvOp(x)), destino);
  assert.equal(c.find(esTokenEvOp), origen.find(esTokenEvOp));
  assert.deepEqual(copiarOportunidades(['circuitos', 'evop:n1=9'], ['esp32']), ['circuitos']);
});

t('ignora identificadores raros y cabe en la lista corta (≤ 20)', () => {
  const r = leerOportunidades(['evop:n1=2,nX=3,<x>,n2=99,n3:xx,n1:g/1=8']);
  assert.equal(r.base.n1, 2);
  assert.equal(r.base.n2, undefined);
  assert.equal(r.extra['n1:g_1'], 8);
  const largo = escribirOportunidades(Array(19).fill('x'), { id: 'n1', n: 2 });
  assert.equal(largo.length, 20);
});

const legado = { fecha: 1700000000000, nota: null, datos: { aciertos: '1/3 circuitos', comprobacion: { ok: false, nota: 3.3, items: [{ t: 'c1', ok: true }, { t: 'c2', ok: false }, { t: 'c3', ok: false }] } } };

t('una entrega de antes (sin intentos) cuenta como el intento 1 y da la nota automática', () => {
  assert.equal(intentosUsadosLab(legado), 1);
  assert.equal(intentosUsadosLab(null), 0);
  assert.equal(notaAutoLab(legado).nota, 3.3);
  assert.equal(notaAutoLab(legado).aciertos, 1);
  assert.equal(notaAutoLab(legado).total, 3);
  const R = resumenEval([], 'n1', 'g_1', legado);
  assert.deepEqual({ max: R.max, usados: R.usados, quedan: R.quedan, entregados: R.entregados }, { max: 1, usados: 1, quedan: 0, entregados: 1 });
  assert.equal(puedeReentregar([], 'n1', 'g_1', legado), false);
  assert.equal(resumenEval(['evop:n1=2'], 'n1', 'g_1', legado).quedan, 1);
  assert.equal(puedeReentregar(['evop:n1=2'], 'n1', 'g_1', legado), true);
  assert.equal(puedeReentregar(['evop:n1=2'], 'n1', 'g_1', { ...legado, nota: 5 }), false);
});

const res = (correctos, total, nota) => ({
  ok: correctos === total, nota, correctos,
  circuitos: Array.from({ length: total }, (_, i) => ({ titulo: 'C' + (i + 1), ok: i < correctos, bien: i < correctos ? 2 : 0, n: 2 })),
});

t('al reentregar se añade el intento y cuenta la mejor nota (un peor no pisa el montaje ni la nota)', () => {
  const d1 = datosAlReentregar(null, res(1, 3, 3.3), 'MONTAJE-A', '1/3 circuitos');
  assert.equal(d1.comprobacion.intentos.length, 1);
  assert.equal(d1.comprobacion.nota, 3.3);
  assert.equal(d1.montaje, 'MONTAJE-A');
  const ent1 = { fecha: 1, nota: null, datos: d1 };
  const d2 = datosAlReentregar(ent1, res(2, 3, 6.7), 'MONTAJE-B', '2/3 circuitos');
  assert.equal(d2.comprobacion.intentos.length, 2);
  assert.equal(d2.comprobacion.nota, 6.7);
  assert.equal(d2.montaje, 'MONTAJE-B');
  assert.equal(d2.aciertos, '2/3 circuitos');
  const ent2 = { fecha: 2, nota: null, datos: d2 };
  const d3 = datosAlReentregar(ent2, res(0, 3, 0), 'MONTAJE-C', '0/3 circuitos');
  assert.equal(d3.comprobacion.intentos.length, 3);
  assert.equal(d3.comprobacion.nota, 6.7);
  assert.equal(d3.montaje, 'MONTAJE-B');
  assert.equal(d3.aciertos, '2/3 circuitos');
  assert.equal(d3.comprobacion.ok, false);
  assert.equal(mejorIntentoLab(d3.comprobacion.intentos).k, 2);
  assert.deepEqual(Object.keys(d3).sort(), ['aciertos', 'comprobacion', 'montaje']);
  // no se borran intentos anteriores
  assert.equal(d3.comprobacion.intentos[0].n, 3.3);
  assert.equal(notaAutoLab({ datos: d3 }).nota, 6.7);
});

t('sin entrega se puede enviar (queda 1 de 1); a mitad no se gasta el intento', () => {
  assert.equal(puedeReentregar([], 'n1', 'g_1', null), true);
  assert.equal(resumenEval([], 'n1', 'g_1', null).usados, 0);
  assert.equal(resumenEval([], 'n1', 'g_1', null).quedan, 1);
});

console.log(`\n${n}/${n} pruebas de oportunidades de evaluación de circuitos OK`);
