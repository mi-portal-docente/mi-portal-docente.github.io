// EEE · 30/11/2026: ejercicios de clase de los temas 1, 2 y 3 (JSON para «Importar JSON»), dibujos del tema 3,
// actividades 3D en Laboratorio (solo al leer) y repaso del libro. node --test eee_t3_test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'fs';
import { leerJSON } from './src/lms/elemento.js';
import './src/lms/motores/interactiva.js';
import './src/lms/motores/explicacion.js';
import { validarPregunta, separarPregunta } from './src/lms/preguntas.js';
import { corregirExamen } from './src/lms/modelo.js';
import { valoresAlumno, evaluarFormula } from './src/lms/formula.js';
import { seccionDe, vistaNueva, seccionesDe, esActividad3D } from './src/lms/secciones.js';
import { REPASO_LIBRO, repasoLibroHTML } from './src/act/repaso-libro.js';

const RAIZ = new URL('../../', import.meta.url);
const txt = readFileSync(new URL('./src/lms/semilla/eee_ejercicios_clase.json', import.meta.url), 'utf8');
const J = JSON.parse(txt);
const semilla = JSON.parse(readFileSync(new URL('./src/lms/semilla/eee.json', import.meta.url), 'utf8'));

test('el JSON se importa sin errores: 11 elementos de «Ejercicios en clase» en el tema de la SA1 (temas 1, 2 y 3 en orden)', () => {
  const r = leerJSON(txt); assert.deepEqual(r.errores, []);
  assert.equal(r.elementos.length, 11);
  assert.deepEqual(J.elementos.map((e) => e.titulo.slice(0, 6)), ['Tema 1', 'Tema 1', 'Tema 1', 'Tema 1', 'Tema 2', 'Tema 2', 'Tema 2', 'Tema 3', 'Tema 3', 'Tema 3', 'Tema 3']);
  assert.equal(new Set(J.elementos.map((e) => e.clave)).size, 11);
  const temaSA1 = semilla.temas.find((t) => /^SA 1- B1/.test(t.nombre)).nombre;
  for (const e of J.elementos) { assert.equal(e.seccion, 'clase', e.titulo); assert.equal(e.tema, temaSA1, e.titulo); assert.equal(e.formato, 'superprofe/elemento@1'); }
  assert.deepEqual(J.elementos.map((e) => e.tipo), ['interactiva', 'interactiva', 'interactiva', 'interactiva', 'interactiva', 'interactiva', 'interactiva', 'explicacion', 'interactiva', 'interactiva', 'interactiva']);
  assert.ok(J.elementos.filter((e) => /^Tema 3/.test(e.titulo)).length >= 4);
  assert.ok(J.elementos.some((e) => /^Tema 1/.test(e.titulo)) && J.elementos.some((e) => /^Tema 2/.test(e.titulo)));
});
test('la copia para descargar (materiales/) es igual que la de las pruebas', () => {
  const M = JSON.parse(readFileSync(new URL('materiales/eee/sa1/EEE_ejercicios_clase_T1_T2_T3_importar.json', RAIZ), 'utf8'));
  assert.deepEqual(M.elementos, J.elementos.map(({ clave, ...e }) => e));
});
test('todas las imágenes existen en el portal y son dibujos propios (SVG)', () => {
  const imgs = new Set(); const mira = (o) => { if (Array.isArray(o)) o.forEach(mira); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'imagen' && typeof v === 'string') imgs.add(v); else mira(v); } };
  mira(J); assert.ok(imgs.size >= 20);
  for (const u of imgs) { assert.match(u, /^img\/eee\/t[123]\/t[123]_[\w]+\.svg$/); assert.ok(existsSync(new URL(u, RAIZ)), u); const s = readFileSync(new URL(u, RAIZ), 'utf8'); assert.match(s, /^<svg /); assert.match(s, /aria-label="/); }
});
test('el tema 3 es gráfico: casi todas las preguntas de Ohm llevan dibujo', () => {
  const ohm = J.elementos.find((e) => /ley de Ohm con dibujos/.test(e.titulo)).contenido.preguntas;
  assert.ok(ohm.filter((q) => q.imagen).length >= ohm.length - 3);
  const tipos = new Set(ohm.map((q) => q.tipo)); for (const t of ['numerica', 'variables', 'test', 'zonas', 'tabla', 'huecos']) assert.ok(tipos.has(t), t);
  const exp = J.elementos.find((e) => e.tipo === 'explicacion').contenido.diapositivas; assert.ok(exp.filter((d) => d.imagen).length >= 9); assert.ok(exp.some((d) => d.lab === '#eee/circuitos'));
});
// Respuesta correcta de cada tipo, a partir de la pregunta del profesor
function correcta(q, ctx) {
  switch (q.tipo) {
    case 'test': case 'vf': return q.correcta;
    case 'numerica': return String(q.valor);
    case 'variables': return String(evaluarFormula(q.formula, valoresAlumno(q.variables, ctx.s, q.id)));
    default: return undefined;
  }
}
test('autocorrección: la respuesta correcta da el punto en test, V/F, numéricas y datos por alumno', () => {
  let n = 0;
  for (const e of J.elementos.filter((x) => x.tipo === 'interactiva')) for (const [i, q0] of e.contenido.preguntas.entries()) {
    const q = validarPregunta(q0, i, (r, t) => { throw new Error(`${e.titulo} · ${q0.id}: ${t}`); });
    for (const s of [1, 77, 12345]) {
      const ctx = { s }; const r = correcta(q0, ctx); if (r === undefined) continue;
      const sp = separarPregunta(q); const c = corregirExamen([sp.publica], { [q.id]: sp.clave }, { [q.id]: r }, {}, ctx);
      assert.equal(c.puntos, c.max, `${q0.id} (${q0.tipo}) con ${r}`); n++;
      const mal = q0.tipo === 'test' ? (q0.correcta + 1) % q0.opciones.length : q0.tipo === 'vf' ? !q0.correcta : String(Number(r) * 3 + 7);
      const c2 = corregirExamen([sp.publica], { [q.id]: sp.clave }, { [q.id]: mal }, {}, ctx); assert.equal(c2.puntos, 0, `${q0.id} mal`);
    }
  }
  assert.ok(n >= 90, String(n));
});
test('cuentas de Ohm bien hechas (V = I × R) en las numéricas con dibujo', () => {
  const P = Object.fromEntries(J.elementos.flatMap((e) => e.contenido.preguntas || []).map((q) => [q.id, q]));
  assert.equal(P.o1.valor, 12 / 6); assert.equal(P.o2.valor, 0.5 * 24); assert.equal(P.o3.valor, 12 / 3);
  assert.equal(P.o10.valor, 8 / 2); assert.equal(P.s1.valor, 2 + 4); assert.equal(P.s2.valor, 12 / 6); assert.equal(P.s4.valor, 2 * 2);
  assert.equal(P.s6.valor, 12 / 6); assert.equal(P.s7.valor, 2 * (12 / 6)); assert.equal(P.s8.valor, 6 / 2); assert.equal(P.p11.valor, 230 * 0.5);
  // tabla: cada fila cumple V = I × R
  for (const f of P.o13.filas) { const [V, I, R] = f.map((c) => Number(String(c).replace(/\[\[|\]\]/g, ''))); assert.equal(V, I * R); }
  // zonas del selector: una sola correcta y dentro de la imagen
  for (const id of ['o16', 'o17']) { const Z = P[id].zonas; assert.equal(Z.filter((z) => z.correcta).length, 1); for (const z of Z) assert.ok(z.x + z.w <= 100 && z.y + z.h <= 100); }
  assert.match(P.o16.zonas.find((z) => z.correcta).nombre, /continua/); assert.match(P.o17.zonas.find((z) => z.correcta).nombre, /Resistencia/);
});
test('actividades 3D → Laboratorio al leer (tarea y examen); lo demás se queda donde estaba', () => {
  const tarea = { tipo: 'actividad', enlaces: [{ t: 'Cables', u: '#asig/eee/actividades/cables' }] };
  const examen = { tipo: 'actividad', enlaces: [{ t: 'Cables', u: '#asig/eee/actividades/cables-examen' }] };
  assert.equal(seccionDe(tarea), 'laboratorio'); assert.equal(seccionDe(examen), 'laboratorio'); assert.equal(esActividad3D(tarea), true);
  assert.equal(seccionDe({ ...tarea, seccion: 'clase' }), 'clase'); // si el profesor eligió sección, manda la suya
  assert.equal(seccionDe({ tipo: 'actividad', enlaces: [{ u: 'https://ejemplo.es' }] }), 'clase');
  assert.equal(seccionDe({ tipo: 'interactiva' }), 'clase'); assert.equal(seccionDe({ tipo: 'tarea', enlaces: [{ u: '#asig/eee/actividades/cables' }] }), 'tareas');
  const V = seccionesDe(null, 'eee'); assert.equal(vistaNueva('actividades', { visibles: V }), 'laboratorio');
  assert.equal(vistaNueva('actividades', { visibles: V.filter((s) => s.id !== 'laboratorio') }), 'avisos'); // Laboratorio oculto → la primera visible
});
test('repaso del libro (temas 1 y 2): fichas, enlaces a las actividades y sin emoji', () => {
  const T = REPASO_LIBRO.eee; assert.deepEqual(T.map((t) => t.tema), ['Tema 1', 'Tema 2']);
  const h = repasoLibroHTML('eee');
  assert.match(h, /href="#asig\/eee\/actividades\/maletin"/); assert.match(h, /href="#asig\/eee\/actividades\/cables"/);
  assert.match(h, /H07V-K/); assert.match(h, /amarillo-verde/); assert.match(h, /Pozidriv/); assert.match(h, /1000 V/);
  assert.equal(/\p{Extended_Pictographic}/u.test(h.replace(/<svg[\s\S]*?<\/svg>/g, '')), false);
  assert.equal(repasoLibroHTML('tic1'), '');
  assert.ok(T.every((t) => t.fichas.length >= 4));
});

// ---------------------------------------------------------------- temas 1 y 2 según el libro (dinámicas) y lecturas
test('temas 1 y 2: misma dinámica que el libro (test a–d, organizar ideas, identificar en dibujo, relacionar, V/F, ordenar, vocabulario)', () => {
  const E = Object.fromEntries(J.elementos.map((e) => [e.clave, e]));
  for (const k of ['t1test', 't2test']) { const P = E[k].contenido.preguntas; assert.ok(P.length >= 12, k); for (const q of P) { assert.equal(q.tipo, 'test', q.id); assert.equal(q.opciones.length, 4, q.id); } }
  assert.ok(E.t2test.contenido.preguntas.some((q) => /FALSA|NO es/.test(q.enunciado)), 'pregunta en negativo, como en el libro');
  // las respuestas buenas no están siempre en la misma letra
  for (const k of ['t1test', 't2test']) assert.ok(new Set(E[k].contenido.preguntas.map((q) => q.correcta)).size >= 3, k);
  const tipos = (k) => new Set(E[k].contenido.preguntas.map((q) => q.tipo));
  for (const t of ['zonas', 'emparejar', 'clasificar', 'ordenar', 'huecos', 'vf']) { assert.ok(tipos('t1rel').has(t), 't1rel ' + t); assert.ok(tipos('t2ideas').has(t), 't2ideas ' + t); }
  assert.ok(E.t1rel.contenido.preguntas.some((q) => /inglés/.test(q.enunciado)) && E.t2ideas.contenido.preguntas.some((q) => /inglés/.test(q.enunciado)), 'vocabulario en inglés');
  assert.ok([...tipos('t1med')].includes('numerica') && E.t1med.contenido.preguntas.filter((q) => q.imagen).length >= 6, 'lecturas con dibujo');
});
test('lecturas del calibre y del micrómetro: el valor sale del dibujo (nonio de 10 y tambor de 0,01 mm)', () => {
  const P = Object.fromEntries(J.elementos.flatMap((e) => e.contenido.preguntas || []).map((q) => [q.id, q]));
  const cal = { m1: 't1_calibre_a', m2: 't1_calibre_b', m3: 't1_calibre_c' }; const mic = { m6: 't1_micro_a', m7: 't1_micro_b', m8: 't1_micro_c' };
  for (const [id, f] of Object.entries(cal)) {
    const s = readFileSync(new URL(`img/eee/t1/${f}.svg`, RAIZ), 'utf8');
    // raya roja = 0 del nonio; regla: x = 40 + mm·13
    const x0 = Number(s.match(/<line x1="([\d.]+)"[^>]*stroke="#DE0714"/)[1]); const v = (x0 - 40) / 13;
    assert.ok(Math.abs(v - P[id].valor) < 1e-6, `${id}: dibujo ${v} ≠ ${P[id].valor}`);
    // coincidencia: la raya n del nonio cae justo sobre una raya de la regla
    const n = Math.round((v - Math.floor(v)) * 10); const xn = x0 + n * 0.9 * 13; assert.ok(Math.abs(((xn - 40) / 13) - Math.round((xn - 40) / 13)) < 1e-6);
  }
  for (const [id, f] of Object.entries(mic)) { const s = readFileSync(new URL(`img/eee/t1/${f}.svg`, RAIZ), 'utf8'); assert.equal((s.match(/stroke="#DE0714"/g) || []).length, 1, id + ': una sola línea de lectura'); }
  assert.equal(P.m6.valor, 5.5 + 0.28); assert.equal(P.m7.valor, 7 + 0.15); assert.equal(P.m8.valor, 3.5 + 0.42); assert.equal(P.m9.valor, 4.5 + 0.36);
  // zonas de los dibujos de cabezas y terminales: una sola correcta, dentro de la imagen y con el nombre que pide el enunciado
  for (const id of ['b1', 'b2', 'f2']) { const Z = P[id].zonas; assert.equal(Z.filter((z) => z.correcta).length, 1); for (const z of Z) assert.ok(z.x + z.w <= 100.01 && z.y + z.h <= 100.01); }
  assert.equal(P.b1.zonas.find((z) => z.correcta).nombre, 'Torx'); assert.equal(P.b2.zonas.find((z) => z.correcta).nombre, 'Pozidriv'); assert.equal(P.f2.zonas.find((z) => z.correcta).nombre, 'Ojal');
});

// ---------------------------------------------------------------- incluidos en el portal (sin importar)
import { planIntegrados, idIntegrado, elementosIntegrados, TEMA_SA1 } from './src/lms/eee-integrados.js';
const CURSO = { id: 'c2627', nombre: '26/27', activo: true, asignaturas: ['eee', 'proy2'] };
const GRUPOS = [{ id: 'gE', asignaturas: ['eee'], curso: 'c2627' }, { id: 'gP', asignaturas: ['proy2'], curso: 'c2627' }, { id: 'gViejo', asignaturas: ['eee'], curso: 'c2526' }];
const TEMAS = [{ id: 'tSA1', curso: 'c2627', asig: 'eee', nombre: TEMA_SA1, orden: 2000 }, { id: 'tOtro', curso: 'c2627', asig: 'eee', nombre: 'BLOQUE 2', orden: 3000 }];
test('integrados: sin importar nada se crean los 11, publicados para los grupos de EEE del curso, en el tema de la SA1 y en orden', () => {
  const p = planIntegrados({ curso: CURSO, items: [{ id: 'x1', curso: 'c2627', asig: 'eee', tema: 'tSA1', orden: 16000, titulo: 'Otra', publicado: true }], temas: TEMAS, grupos: GRUPOS, v5: true, ahora: 1 });
  assert.equal(p.tema, null); assert.equal(p.crear.length, 11);
  for (const c of p.crear) {
    const d = c.datos; assert.match(c.id, /^[A-Za-z0-9]{6,30}$/);
    assert.equal(d.publicado, true); assert.deepEqual(d.grupos, ['gE']); assert.deepEqual(d.visible, d.grupos); assert.equal(d.tema, 'tSA1'); assert.equal(d.seccion, 'clase');
    assert.equal(seccionDe(d), 'clase'); assert.equal(seccionDe({ ...d, seccion: undefined }), d.tipo === 'explicacion' ? 'teoria' : 'clase'); // sin reglas v5, la explicación iría a Teoría
    assert.ok(d.contenido && (d.contenido.preguntas?.length || d.contenido.diapositivas?.length)); assert.equal(d.puntos, 10); assert.equal(d.fechaEntrega, null);
    assert.match(d.origen, /^eee:integrado-/);
    const k = Object.keys(d); for (const x of k) assert.ok(['curso', 'asig', 'tema', 'tipo', 'titulo', 'texto', 'enlaces', 'fechaEntrega', 'puntos', 'rubrica', 'categoria', 'grupos', 'visible', 'publicado', 'pub', 'orden', 'origen', 'examen', 'opciones', 'pendiente', 'nota', 'actualizado', 'contenido', 'seccion'].includes(x), x);
  }
  assert.deepEqual(p.crear.map((c) => c.datos.orden), p.crear.map((_, i) => 17000 + i * 1000));
  assert.equal(planIntegrados({ curso: CURSO, items: [], temas: TEMAS, grupos: GRUPOS, v5: false }).crear[0].datos.seccion, undefined);
});
test('integrados: solo añade — lo que ya existe (aunque esté editado, despublicado o en la Papelera) no se vuelve a crear ni se toca', () => {
  const ids = elementosIntegrados().map(({ clave }) => idIntegrado('c2627', clave));
  assert.equal(new Set(ids).size, ids.length);
  const ya = ids.map((id, i) => ({ id, curso: 'c2627', asig: 'eee', titulo: 'editado ' + i, publicado: i % 2 === 0, papelera: i === 3 }));
  const p = planIntegrados({ curso: CURSO, items: ya, temas: TEMAS, grupos: GRUPOS });
  assert.equal(p.crear.length, 0); assert.equal(p.yaEstan, 11);
  // si el profesor ya importó uno a mano y está publicado, no se duplica; un borrador con el mismo título no cuenta
  const titulo = elementosIntegrados()[0].el.titulo;
  assert.equal(planIntegrados({ curso: CURSO, items: [{ id: 'a', curso: 'c2627', asig: 'eee', titulo, publicado: true }], temas: TEMAS, grupos: GRUPOS }).crear.length, 10);
  assert.equal(planIntegrados({ curso: CURSO, items: [{ id: 'a', curso: 'c2627', asig: 'eee', titulo, publicado: false }], temas: TEMAS, grupos: GRUPOS }).crear.length, 11);
  // ids distintos en cada curso (el curso que viene empieza de cero, sin pisar este)
  assert.notEqual(idIntegrado('c2627', 't1test'), idIntegrado('c2728', 't1test'));
});
test('integrados: sin grupos de EEE o sin EEE en el curso no se crea nada; sin tema de la SA1 se crea ese tema', () => {
  assert.equal(planIntegrados({ curso: CURSO, items: [], temas: TEMAS, grupos: GRUPOS.filter((g) => g.id !== 'gE') }).crear.length, 0);
  assert.equal(planIntegrados({ curso: { ...CURSO, asignaturas: ['proy2'] }, items: [], temas: TEMAS, grupos: GRUPOS }).crear.length, 0);
  const p = planIntegrados({ curso: CURSO, items: [], temas: [TEMAS[1]], grupos: GRUPOS });
  assert.ok(p.tema && /^[A-Za-z0-9_-]{4,40}$/.test(p.tema.id)); assert.equal(p.tema.datos.nombre, TEMA_SA1); assert.ok(p.crear.every((c) => c.datos.tema === p.tema.id));
  // el tema de la SA1 se reconoce aunque el profesor lo haya renombrado un poco
  const p2 = planIntegrados({ curso: CURSO, items: [], temas: [{ id: 'tX', curso: 'c2627', asig: 'eee', nombre: 'SA1 · Construimos nuestro tablero eléctrico', orden: 1 }], grupos: GRUPOS });
  assert.equal(p2.tema, null); assert.ok(p2.crear.every((c) => c.datos.tema === 'tX'));
});
