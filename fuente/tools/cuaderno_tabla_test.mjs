import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { numeroTemaDe, grupoDeColumna, ordenarColumnasCalif, enriquecerCelda, notaDeEntrega, htmlTablaCalif, alineacionCalif, esPractica3D } from './src/portal/cuaderno-tabla.js';
import { textoResultado } from './src/act/resultado.js';

describe('cuaderno-tabla · solo presentación', () => {
  it('detecta el número de tema en títulos habituales', () => {
    assert.equal(numeroTemaDe('SA1 - Mi tablero. Ejercicio 1 - Tema 1.'), 1);
    assert.equal(numeroTemaDe('B2. Cuestionario. Tema 5.'), 5);
    assert.equal(numeroTemaDe('SA1-Test 1, tema 3'), 3);
    assert.equal(numeroTemaDe('Sin número aquí'), null);
  });

  it('agrupa prácticas 3D y laboratorios al final, y el resto por tema', () => {
    const temas = new Map([['tA', { id: 'tA', nombre: 'SA 1 (Tema 1,2,3,4)', orden: 2 }], ['tB', { id: 'tB', nombre: 'BLOQUE 2', orden: 3 }]]);
    const cols = [
      { k: 'x', titulo: 'Chuletario', it: { tipo: 'tarea', tema: 'tB', seccion: 'tareas' }, cat: 'tareas' },
      { k: 'lab:v', lab: 'viv-sa1', titulo: 'Tablero vivienda', cat: 'practicas' },
      { k: 'c3d', titulo: 'Circuitos 3D · evaluable', it: { tipo: 'actividad', seccion: 'laboratorio', enlaces: [{ u: '#asig/eee/actividades/circuitos' }] }, cat: 'practicas' },
      { k: 't1', titulo: 'Ejercicio Tema 1', it: { tipo: 'tarea', tema: 'tA', seccion: 'tareas' }, cat: 'tareas' },
      { k: 'ex1', titulo: 'Examen tema 1', it: { tipo: 'examen', tema: 'tA', seccion: 'examenes', sinExternos: true }, cat: 'examenes' },
      { k: 't3', titulo: 'Test tema 3', it: { tipo: 'cuestionario', tema: 'tA', seccion: 'test' }, cat: 'test' },
      { k: 'o', titulo: 'Recados', it: { tipo: 'tarea' }, cat: 'tareas' },
    ];
    const { cols: L, grupos } = ordenarColumnasCalif(cols, temas);
    assert.deepEqual(grupos.map((g) => g.titulo), ['Tema 1', 'Tema 3', 'BLOQUE 2', 'Otros', 'Prácticas 3D']);
    assert.equal(grupos.reduce((n, g) => n + g.span, 0), cols.length);
    // dentro de Tema 1: ejercicio (tarea) antes que examen
    const t1 = L.filter((c) => c.grupo.id === 'tema-1').map((c) => c.k);
    assert.deepEqual(t1, ['t1', 'ex1']);
    assert.ok(esPractica3D(cols[1]) && esPractica3D(cols[2]));
    // ids intactos y cada k aparece una vez
    assert.deepEqual([...L.map((c) => c.k)].sort(), cols.map((c) => c.k).sort());
  });

  it('tras reordenar, cada celda sigue alineada con el id de su actividad', () => {
    const cols0 = [
      { k: 'actB', titulo: 'Tema 2 · Tarea', it: { tipo: 'tarea', seccion: 'tareas' } },
      { k: 'actA', titulo: 'Tema 1 · Tarea', it: { tipo: 'tarea', seccion: 'tareas' } },
      { k: 'actC', titulo: 'Circuitos 3D', it: { tipo: 'actividad', enlaces: [{ u: '#asig/eee/actividades/circuitos' }] } },
    ];
    const valores = {
      1: { actA: 8, actB: 4, actC: 9.5 },
      2: { actA: 6, actB: 7, actC: 5 },
      3: { actA: 3, actB: 10, actC: 2 },
    };
    const { cols, grupos } = ordenarColumnasCalif(cols0, new Map());
    assert.deepEqual(cols.map((c) => c.k), ['actA', 'actB', 'actC']);
    const r = alineacionCalif(cols, grupos, valores);
    assert.equal(r.ok, true);
    // el valor de cada celda es el de SU actividad, no el de la posición antigua
    for (const n of [1, 2, 3]) {
      for (const c of cols) assert.equal(valores[n][c.k], { 1: { actA: 8, actB: 4, actC: 9.5 }, 2: { actA: 6, actB: 7, actC: 5 }, 3: { actA: 3, actB: 10, actC: 2 } }[n][c.k]);
    }
    const html = htmlTablaCalif({
      cols, grupos, numeros: [1, 2, 3],
      valor: (c, n) => ({ estado: 'nota', nota: valores[n][c.k], pub: true, _n: n }),
      esc: (x) => String(x), fmtNota: (n) => String(n).replace('.', ','), pad: (n) => String(n),
    });
    // cada td declara el id de su columna
    for (const n of [1, 2, 3]) for (const c of cols) {
      const re = new RegExp(`data-celda="${c.k}" data-n="${n}"[^>]*>${String(valores[n][c.k]).replace('.', ',')}`);
      assert.ok(re.test(html), `celda ${n}/${c.k}`);
    }
  });

  it('muestra la nota automática de la entrega y no pisa la que puso el profesor', () => {
    const texto = textoResultado({ titulo: 'Circuitos 3D' }, 16, 20);
    const auto = enriquecerCelda({ estado: 'entregado', tr: { texto } });
    assert.equal(auto.auto, true);
    assert.equal(auto.nota, 8);
    assert.equal(auto.estado, 'entregado'); // no se convierte en nota oficial
    const manual = enriquecerCelda({ estado: 'nota', nota: 6, pub: true, tr: { texto } });
    assert.equal(manual.nota, 6);
    assert.equal(manual.auto, undefined);
    const intentos = enriquecerCelda({ estado: 'entregado', tr: { texto: 'sin aciertos aquí', datos: { examen: { intentos: [{ k: 1, a: 9, t: 10, n: 9 }] } } } });
    assert.equal(intentos.nota, 9);
    assert.equal(notaDeEntrega({ texto: '' }), null);
  });

  it('en una entrega del laboratorio muestra la nota automática (el mejor intento) y no pisa la del profesor', () => {
    const entrega = { nota: null, datos: { aciertos: '1/3 circuitos', comprobacion: { ok: false, nota: 3.3, intentos: [
      { k: 1, a: 1, t: 3, n: 3.3, ok: false }, { k: 2, a: 2, t: 3, n: 6.7, ok: false },
    ] } } };
    const auto = enriquecerCelda({ estado: 'entregado', entrega });
    assert.equal(auto.auto, true);
    assert.equal(auto.nota, 6.7);
    assert.equal(auto.estado, 'entregado');
    const legado = enriquecerCelda({ estado: 'entregado', entrega: { nota: null, datos: { comprobacion: { ok: false, nota: 3.3, items: [{ ok: true }, { ok: false }, { ok: false }] } } } });
    assert.equal(legado.nota, 3.3);
    const manual = enriquecerCelda({ estado: 'nota', nota: 5, pub: true, entrega });
    assert.equal(manual.nota, 5);
    assert.equal(manual.auto, undefined);
  });
});

describe('cuaderno-tabla · marca «guiado» de la evaluación de circuitos', () => {
  const entrega = (g, nota = 6.67) => ({ datos: { comprobacion: { ok: false, nota, intentos: [{ k: 1, f: 1, a: 2, t: 3, n: nota, ok: false, ...(g ? { g: 1 } : {}) }], ...(g ? { guiado: true } : {}) } } });
  it('marca la celda guiada sin cambiar la nota; la no guiada queda como antes', () => {
    const a = enriquecerCelda({ estado: 'entregado', entrega: entrega(true) });
    const b = enriquecerCelda({ estado: 'entregado', entrega: entrega(false) });
    assert.equal(a.guiado, true); assert.equal(a.nota, 6.67); assert.equal(a.auto, true);
    assert.equal(b.guiado, undefined); assert.equal(b.nota, 6.67);
  });
  it('si el profesor ya puso nota, la nota no se toca pero la marca se conserva', () => {
    const v = enriquecerCelda({ estado: 'nota', nota: 8, pub: true, entrega: entrega(true) });
    assert.equal(v.nota, 8); assert.equal(v.guiado, true);
    assert.equal(enriquecerCelda({ estado: 'nota', nota: 8, pub: true }).guiado, undefined);
  });
  it('la tabla pinta «guiado» solo en las celdas marcadas', () => {
    const cols = [{ k: 'lab:n1', titulo: 'Evaluación N1', cat: 'lab' }];
    const html = htmlTablaCalif({ cols, grupos: [{ titulo: 'x', span: 1 }], numeros: [3, 4], valor: (c, n) => ({ estado: 'entregado', entrega: entrega(n === 3) }), fmtNota: (n) => String(n) });
    assert.equal((html.match(/class="ap-gd"/g) || []).length, 1);
  });
});
