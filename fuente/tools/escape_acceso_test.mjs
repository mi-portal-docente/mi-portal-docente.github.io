// Pruebas puras del acceso por tarea y de los resultados del escape room (sin DOM ni Firebase).
import test from 'node:test';
import assert from 'node:assert/strict';
import { decidirAcceso, continuarSinTarea, tieneAvance, CLAVE_SIN_TAREA, resumenAvance } from './src/escape/acceso.js';
import { resultadoAlumno, hojaGrupo, hojaAlumno, csvGrupo, intentosEscena } from './src/escape/resultados.js';
import { alternarCerrada } from './src/circ/guiadas.js';
import * as M from './src/escape/motor.js';

const base = { rol: 'alumno', itemsListos: true, asignada: false, avance: false, continuar: false };
test('profesor y sin sesión no tienen puerta', () => {
  assert.equal(decidirAcceso({ ...base, rol: 'profesor' }), 'jugar');
  assert.equal(decidirAcceso({ ...base, rol: null }), 'jugar');
});
test('alumno: nunca se decide con las tareas sin cargar', () => {
  assert.equal(decidirAcceso({ ...base, itemsListos: false }), 'cargando');
  assert.equal(decidirAcceso({ ...base, itemsListos: false, avance: true, asignada: true }), 'cargando');
});
test('alumno con tarea asignada juega (tenga o no avance)', () => {
  assert.equal(decidirAcceso({ ...base, asignada: true }), 'jugar');
  assert.equal(decidirAcceso({ ...base, asignada: true, avance: true }), 'jugar');
});
test('sin tarea y sin avance: cerrado; con avance: congelado (o jugar si el profesor lo permite)', () => {
  assert.equal(decidirAcceso(base), 'cerrado');
  assert.equal(decidirAcceso({ ...base, avance: true }), 'congelado');
  assert.equal(decidirAcceso({ ...base, avance: true, continuar: true }), 'jugar');
  assert.equal(decidirAcceso({ ...base, continuar: true }), 'cerrado'); // el interruptor no abre a quien no había empezado
});
test('interruptor en «apartados»: por defecto congelado; el token cambia el defecto y no pisa otros', () => {
  assert.equal(continuarSinTarea([]), false); assert.equal(continuarSinTarea(undefined), false);
  const con = alternarCerrada(['guia:x', 'cerradas:proy2.escses-E3'], CLAVE_SIN_TAREA, false);
  assert.equal(continuarSinTarea(con), true);
  assert.ok(con.includes('guia:x') && con.some((t) => t.includes('proy2.escses-E3')), 'conserva lo que ya había');
  assert.equal(continuarSinTarea(alternarCerrada(con, CLAVE_SIN_TAREA, true)), false);
  assert.ok(!M.sesionesAbiertas(con).has('E3') && M.sesionesAbiertas(con).has('E2'), 'las sesiones siguen leyéndose igual (la clave E3 la cierra)');
});
test('tieneAvance: estado vacío no cuenta; cualquier cosa hecha, sí', () => {
  assert.equal(tieneAvance(null, null), false);
  assert.equal(tieneAvance(M.estadoInicial(), null), false);
  assert.equal(tieneAvance({ ...M.estadoInicial(), evid: { E1: { cv: { t: 'hola' } } } }, null), true);
  assert.equal(tieneAvance(null, { ...M.estadoInicial(), escena: 'E3' }), true);
  assert.equal(tieneAvance({ ...M.estadoInicial(), log: { intro: 1 } }, null), true);
  assert.equal(tieneAvance({ ...M.estadoInicial(), energia: 60 }, null), true);
});
test('resumenAvance cuenta escenas superadas', () => {
  assert.deepEqual(resumenAvance({ escena: 'E3', log: { actMs: 5 } }, new Set(['E1', 'E2'])), { superadas: 2, escena: 'E3', ult: 5 });
});

const estado = { ...M.estadoInicial(), numero: 7, escena: 'E4', energia: 80,
  mini: { E2: { cursoFallos: 2 }, E3: { fallos: 3 }, E4: { facFallos: 1 }, E5: { pasos: { F1: { ok: true, intentos: 2 }, F2: { intentos: 1 } } } },
  evid: { E1: { cv: { t: 'texto del cv', r: { ms: 120000, teclas: 11 } } }, E2: { carta: { t: 'otra', r: { pegar: 1, ms: 60000 } } } },
  log: { inicio: 1000, actMs: 1000 + 45 * 60000, repN: { E2: 1 }, llamN: { E1: 1, E2: 2 } } };
test('resultadoAlumno: escenas, fallos, tiempos, llamadas y nota', () => {
  const r = resultadoAlumno({ s: estado, n: 7, abiertas: ['E1', 'E2'], fechas: { E1: 5 }, rubrica: { nota: 6.5, autoria: 'ok' } });
  assert.equal(r.superadas, 2); assert.equal(r.fallos, 2 + 3 + 1 + 3); assert.equal(r.minTotal, 45); assert.equal(r.minEscribiendo, 3);
  assert.equal(r.llamadas, 3); assert.equal(r.repeticiones, 1); assert.equal(r.nota, 6.5); assert.equal(r.avisos, 1);
  assert.equal(r.escenas[0].fecha, 5); assert.equal(r.escenas[4].fallos, 3); assert.equal(intentosEscena(estado, 'E1'), 0);
});
test('resultadoAlumno tolera estados vacíos o viejos sin romper', () => {
  const r = resultadoAlumno({ s: { escena: 'E1' } }); assert.equal(r.superadas, 0); assert.equal(r.minTotal, null); assert.equal(r.nota, null);
  assert.doesNotThrow(() => resultadoAlumno({}));
});
test('hojas y CSV: contienen los datos y escapan HTML y comas', () => {
  const r = resultadoAlumno({ s: estado, n: 7, abiertas: ['E1'], rubrica: { nota: 9 } });
  const g = hojaGrupo([r, { ...r, n: 3 }], { grupo: '<b>Grupo</b>' });
  assert.ok(g.includes('&lt;b&gt;Grupo') && !g.includes('<b>Grupo</b>')); assert.ok(g.indexOf('>03<') < g.indexOf('>07<'), 'ordenado por nº');
  const a = hojaAlumno(r, 'Respuesta <script>x</script>');
  assert.ok(a.includes('&lt;script&gt;') && a.includes('9')); 
  const csv = csvGrupo([r]); assert.ok(csv.startsWith('\ufeffNº;')); assert.equal(csv.split('\r\n').length, 2); assert.ok(csv.split('\r\n')[1].startsWith('7;1;'));
});

import { esItemEscape, celdaEscape, textosEscritos, detalleEscapeHTML } from './src/escape/cuaderno-escape.js';
test('cuaderno: reconoce la tarea del escape room por su enlace', () => {
  assert.equal(esItemEscape({ tipo: 'actividad', enlaces: [{ u: '#asig/proy2/actividades/escape' }] }), true);
  assert.equal(esItemEscape({ tipo: 'actividad', enlaces: [{ u: '#asig/proy2/actividades/otra' }] }), false);
  assert.equal(esItemEscape({ tipo: 'tarea', enlaces: [{ u: '#asig/proy2/actividades/escape' }] }), false);
  assert.equal(esItemEscape(null), false);
});
test('cuaderno: celda de escape solo si hay avance; textos escritos y detalle', () => {
  assert.equal(celdaEscape(null), null);
  assert.equal(celdaEscape(M.estadoInicial()), null);
  const s = { ...M.estadoInicial(), evid: { E1: { correo: { t: 'Hola <b>x</b>' } } } };
  const c = celdaEscape(s, new Set(['E1'])); assert.equal(c.estado, 'entregado'); assert.equal(c.escape, true);
  const T = textosEscritos(s); assert.equal(T.length, 1); assert.equal(T[0].escena, 'E1');
  const h = detalleEscapeHTML(s, new Set(['E1', 'E2']));
  assert.ok(h.includes('2/5') && h.includes('Hola &lt;b&gt;x&lt;/b&gt;') && !h.includes('<b>x</b>'));
});
