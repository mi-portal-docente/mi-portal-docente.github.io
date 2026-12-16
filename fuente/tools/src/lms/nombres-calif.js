// Nombres claros de las columnas del cuaderno (solo presentación, sin ids internos): tipo + nombre corto + tema o laboratorio.
// El nombre completo («Tema 1 · Test · Magnitudes») es el del tooltip, el de la exportación y el de la impresión.
import { EVALS } from '../circ/evaluaciones.js';
import { VIV_EV } from '../viv/indice.js';

export const FAMILIAS = { circ: { nombre: 'Circuitos', orden: 0 }, viv: { nombre: 'Vivienda', orden: 1 }, esp: { nombre: 'ESP32', orden: 2 } };
export const TIPO_SECCION = { teoria: 'Teoría', clase: 'Ejercicio', tareas: 'Tarea', test: 'Test', examenes: 'Examen', laboratorio: 'Laboratorio' };
// Orden dentro de un laboratorio: primero el resumen (%), luego lo que se evalúa, luego guiadas y autónomas.
export const ORD_LAB = { pct: 0, eval: 1, guiada: 2, autonoma: 3, otra: 4 };

export function familiaLab(p) {
  const s = String(p || '');
  if (/^[can]\d+$/.test(s)) return 'circ';
  if (/^v\d+$/.test(s)) return 'viv';
  if (/^p\d+$/.test(s)) return 'esp';
  return null;
}

/** {fam, tipo, corto, ord} de una práctica de laboratorio (id de la entrega). catalogo = { practicas, proyectos } del portal. */
export function metaLab(p, catalogo = {}) {
  const fam = familiaLab(p); const s = String(p || '');
  const ev = EVALS.find((x) => x.id === s); if (ev) return { fam, tipo: 'Evaluación', corto: `Nivel ${ev.nivel}: ${ev.title}`, ord: ORD_LAB.eval };
  const ve = VIV_EV.find((x) => x.entrega === s); if (ve) return { fam, tipo: 'Evaluación', corto: `Nivel ${ve.nivel}: ${ve.title}`, ord: ORD_LAB.eval };
  const pr = (n) => (catalogo.practicas || []).find((x) => x.id === 'c' + n);
  if (/^c\d+$/.test(s)) { const q = pr(s.slice(1)); return { fam, tipo: 'Práctica guiada', corto: q ? `Práctica ${q.n}: ${q.titulo}` : `Práctica ${s.slice(1)}`, ord: ORD_LAB.guiada }; }
  if (/^a\d+$/.test(s)) { const q = pr(s.slice(1)); return { fam, tipo: 'Práctica autónoma', corto: q ? `Práctica ${q.n}: ${q.titulo}` : `Práctica ${s.slice(1)}`, ord: ORD_LAB.autonoma }; }
  if (/^p\d+$/.test(s)) { const q = (catalogo.proyectos || []).find((x) => x.id === s); return { fam, tipo: 'Proyecto', corto: q ? `Proyecto ${q.n}: ${q.titulo}` : `Proyecto ${s.slice(1)}`, ord: ORD_LAB.guiada }; }
  const V = { v1: 'Tablero eléctrico de la SA1', v2: 'Modo libre del tablero', v4: 'Juego del tablero', v5: 'Proyectos del tablero', v6: 'Prácticas guiadas y autónomas del tablero (registro)' };
  if (V[s]) return { fam, tipo: 'Práctica', corto: V[s], ord: s === 'v6' ? ORD_LAB.guiada : ORD_LAB.otra };
  return { fam, tipo: 'Práctica de laboratorio', corto: 'Otra práctica', ord: ORD_LAB.otra };
}
export const metaPct = (fam) => ({ fam, tipo: '% realizado', corto: 'Prácticas guiadas y autónomas hechas (no es una nota)', ord: ORD_LAB.pct });

/** {tipo, corto} de una actividad del aula. «Test tema 1 · Magnitudes» en el tema 1 → tipo «Test», corto «Magnitudes». */
export function metaItem(it, seccion, temaN) {
  const tipo = TIPO_SECCION[seccion] || 'Actividad'; const t = String(it?.titulo || '').trim();
  let r = t.replace(/^(test|tarea|examen|ejercicios?|cuestionario|proyecto|actividad|prueba)s?\b\s*(de(l)?\s+)?/i, '');
  if (temaN != null) r = r.replace(new RegExp('^(?:del?\\s+)?tema\\s*' + temaN + '\\b\\s*', 'i'), '');
  r = r.replace(/^[\s:·\-–—.,]+/, '').trim();
  return { tipo, corto: r || t || tipo };
}

/** Nombre completo e inequívoco de una columna: «Tema 1 · Test · Magnitudes». */
export function nombreCompleto(c) {
  const g = c?.grupo?.titulo; const P = [g, c?.tipo, c?.corto].filter(Boolean);
  const s = P.length >= 2 ? P.join(' · ') : String(c?.titulo || '');
  return s || String(c?.k || '');
}
