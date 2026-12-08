// «Cuenta para la evaluación» (piloto EEE y Proyecto). Solo configuración del profesor y presentación:
// la marca NO borra, recalcula ni sobrescribe notas, entregas, intentos ni evidencias; solo decide qué
// columnas salen en la vista «Evaluable» del cuaderno.
//
// Dónde se guarda: en config/secciones (documento que ya existe y que las reglas ya permiten al profesor),
// dentro del mapa «asig», con la clave «noeval:<asignatura>» → lista de columnas que NO cuentan
// (id del elemento del aula, o «lab:<práctica>» para las prácticas del laboratorio).
// Sin la clave (lo de siempre) TODO cuenta: nada cambia hasta que el profesor marque algo.
// No son datos personales: solo ids de actividades.
import { SECCIONES, seccionDe } from './secciones.js';

export const PREFIJO_EVAL = 'noeval:';
export const MAX_NO_CUENTAN = 400;
export const VISTAS_EVAL = ['todo', 'evaluable'];
export const claveEval = (asig) => PREFIJO_EVAL + String(asig || '');
const idValido = (k) => typeof k === 'string' && k.length > 0 && k.length <= 120;

/** Conjunto de columnas que NO cuentan en una asignatura (vacío por defecto). */
export function noCuentan(conf, asig) {
  const L = conf?.asig?.[claveEval(asig)];
  return new Set(Array.isArray(L) ? L.filter(idValido) : []);
}
/** ¿Cuenta esta columna? Por defecto, sí. */
export const cuenta = (conf, asig, k) => !noCuentan(conf, asig).has(k);

/** Nueva lista «no cuentan» tras marcar una columna (no muta nada). */
export function listaConMarca(conf, asig, k, cuentaVal) {
  const S = noCuentan(conf, asig);
  if (!idValido(k)) return [...S].sort();
  if (cuentaVal) S.delete(k); else S.add(k);
  return [...S].sort().slice(0, MAX_NO_CUENTAN);
}
/** Parche para setDoc(config/secciones, parche, { merge: true }): solo toca la clave de esta asignatura. */
export const parcheEval = (asig, lista) => ({ asig: { [claveEval(asig)]: Array.isArray(lista) ? lista.filter(idValido).slice(0, MAX_NO_CUENTAN) : [] } });

/** Columnas de la vista: «todo» = todas (como siempre); «evaluable» = solo las que cuentan. Copia, sin mutar. */
export function filtrarVista(cols, noSet, vista) {
  const L = Array.isArray(cols) ? cols.slice() : [];
  if (vista !== 'evaluable') return L;
  const S = noSet instanceof Set ? noSet : new Set();
  return L.filter((c) => !S.has(c.k));
}
/** Recalcula los grupos de cabecera (tema) tras filtrar columnas ya ordenadas. */
export function gruposDe(cols) {
  const G = [];
  for (const c of cols) {
    const g = c.grupo || { id: 'otros', titulo: 'Otros' };
    const last = G[G.length - 1];
    if (!last || last.id !== g.id) G.push({ id: g.id, titulo: g.titulo, span: 1, desde: G.reduce((n, x) => n + x.span, 0) });
    else last.span++;
  }
  return G;
}

// Categorías del listado apilado de un alumno (mismo orden que las secciones).
// Las prácticas del laboratorio van a «Laboratorio», salvo la evaluación de circuitos 3D (nN) que va a «Exámenes».
const NOMBRES = Object.fromEntries(SECCIONES.map((s) => [s.id, s.nombre]));
export function categoriaColumna(c) {
  if (c?.lab) return /^n\d+$/.test(c.lab) ? 'examenes' : 'laboratorio';
  const s = c?.it ? seccionDe(c.it) : 'tareas';
  return NOMBRES[s] && s !== 'avisos' ? s : 'tareas';
}
/** Agrupa las columnas de un alumno por categoría: [{ id, titulo, icono, filas: [{ c, v }] }], en orden de sección. */
export function apilarPorCategoria(cols, valor) {
  const por = new Map();
  for (const c of cols || []) {
    const id = categoriaColumna(c);
    if (!por.has(id)) por.set(id, []);
    por.get(id).push({ c, v: valor ? valor(c) : null });
  }
  return SECCIONES.filter((s) => por.has(s.id)).map((s) => ({ id: s.id, titulo: s.nombre, icono: s.icono, filas: por.get(s.id) }));
}
