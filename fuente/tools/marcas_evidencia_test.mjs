import test from 'node:test'; import assert from 'node:assert/strict';
import { firma, paso, parcheMarcas, marcaDe, vencidoSinEntregar, contar, idMarcas } from './src/lms/marcas-evidencia.js';
test('pasos: corregir → exportar → lista; si cambia la nota vuelve a pendiente', () => {
  const a = { fecha: 10, nota: 7, comentario: 'Bien' }; const h = firma(a);
  assert.equal(paso({ nota: null }), 'nota'); assert.equal(paso({ nota: 0, h }), 'exportar');
  const m = parcheMarcas([{ k: 'lab:n1', n: 3, h }], { ahora: 5 }).m; const marca = marcaDe(m, 'lab:n1', 3);
  assert.deepEqual(marca, { f: 5, h }); assert.equal(paso({ nota: 7, marca, h }), 'lista');
  for (const c of [{ nota: 8 }, { fecha: 11 }, { comentario: 'Mal' }, { detalle: { q1: 1 } }]) assert.equal(paso({ nota: 7, marca, h: firma({ ...a, ...c }) }), 'otra');
  assert.equal(marcaDe(parcheMarcas([{ k: 'x', n: 3 }], { quitar: true }).m, 'x', 3), null);
});
test('la firma no depende del orden del detalle', () => assert.equal(firma({ detalle: { a: 1, b: 2 } }), firma({ detalle: { b: 2, a: 1 } })));
test('examen sin entregar: cuenta como entregado cuando se acaba el tiempo', () => {
  const M = 60000; const tr = { estado: 'en_curso', inicio: 1 };
  assert.equal(vencidoSinEntregar(tr, { hasta: 100 * M, limiteMin: 50 }, 51 * M), false);
  assert.equal(vencidoSinEntregar(tr, { hasta: 100 * M, limiteMin: 50 }, 53 * M), true);
  assert.equal(vencidoSinEntregar(tr, { hasta: 20 * M, limiteMin: 50 }, 23 * M), true);
  assert.equal(vencidoSinEntregar({ estado: 'entregado' }, { hasta: 1 }, 99 * M), false); assert.equal(vencidoSinEntregar(tr, {}, 99 * M), false);
});
test('recuento e id', () => { assert.deepEqual(contar([{ p: 'nota' }, { p: 'otra' }, { p: 'exportar' }, { p: 'lista' }]), { total: 4, nota: 1, exportar: 2, lista: 1, pend: 3 }); assert.equal(idMarcas('g1'), 'evid_g1'); });
