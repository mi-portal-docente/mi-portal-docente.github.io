// «Cuenta para la evaluación» (piloto EEE y Proyecto). Solo configuración del profesor y presentación:
// la marca NO borra, recalcula ni sobrescribe notas, entregas, intentos ni evidencias; solo decide qué
// columnas salen en la vista «Evaluable» del cuaderno.
//
// Dónde se guarda: en config/secciones (documento que ya existe y que las reglas ya permiten al profesor),
// dentro del mapa «asig», con la clave «noeval:<asignatura>» → lista de columnas que NO cuentan
// (id del elemento del aula, o «lab:<práctica>» para las prácticas del laboratorio).
// Aula (tareas, test, exámenes…): sin marca, todo cuenta, menos (25/12/2026):
//  · la Teoría, que no se evalúa y no sale en el cuaderno (enCuaderno), y
//  · los Simuladores, donde solo cuentan las pruebas en modo examen (itemEvaluable). El profesor puede marcar otra
//    actividad como «Evaluable»: se guarda como «+<id del elemento>», igual que en los laboratorios.
// Laboratorios («lab:<práctica>»): por defecto SOLO cuenta la práctica evaluable (los niveles de la evaluación de
// circuitos 3D, nN, y de vivienda, v7–v9). Las guiadas y autónomas no llevan columna de nota: solo un «% de prácticas
// realizadas» por laboratorio. Para que una de ellas cuente, el profesor la marca «Se evalúa»: se guarda en la misma
// lista como «+lab:<práctica>» (así no hace falta ninguna clave nueva ni cambiar las reglas). Las marcas «No cuenta»
// que ya existían se respetan tal cual. Nada de esto borra, recalcula ni oculta datos en Firestore.
// No son datos personales: solo ids de actividades.
import { SECCIONES, seccionDe } from './secciones.js';
import { VIV_EV } from '../viv/indice.js';
import { esEvalCircuitos } from '../circ/oportunidades.js';

export const PREFIJO_EVAL = 'noeval:';
export const MAX_NO_CUENTAN = 400;
export const VISTAS_EVAL = ['todo', 'evaluable'];
export const claveEval = (asig) => PREFIJO_EVAL + String(asig || '');
const idValido = (k) => typeof k === 'string' && k.length > 0 && k.length <= 120;

export const MARCA_SI = '+';
const esLab = (k) => typeof k === 'string' && k.startsWith('lab:');
const listaCruda = (conf, asig) => { const L = conf?.asig?.[claveEval(asig)]; return Array.isArray(L) ? L.filter(idValido) : []; };

/** Prácticas de laboratorio evaluables por naturaleza: la evaluación de circuitos 3D (nN) y la de vivienda (v7–v9). */
export const esLabEvaluable = (practica) => esEvalCircuitos(practica) || VIV_EV.some((e) => e.entrega === practica);
/** ¿Cuenta por defecto (sin marca del profesor)? El aula, sí; en el laboratorio, solo la práctica evaluable. */
export const cuentaPorDefecto = (k, it) => (esLab(k) ? esLabEvaluable(k.slice(4)) : it ? itemEvaluable(it) : true);

// Enlace a una prueba evaluable de los simuladores: actividad en modo examen («…-examen»), evaluación o uno de sus niveles.
const RE_PRUEBA = /\/actividades\/[^/]+-examen$|\/(circuitos|vivienda)\/(evaluacion|n\d+|ve\d+)$/;
const ES_PRUEBA = new Set(['examen', 'cuestionario', 'recuperacion']);
/** ¿Sale en el cuaderno? La teoría no se califica (un test o un examen puesto en Teoría, sí). */
export const enCuaderno = (it) => it?.tipo !== 'material' && it?.tipo !== 'explicacion' && (seccionDe(it) !== 'teoria' || ES_PRUEBA.has(it?.tipo));
/** ¿Se evalúa por defecto? En Simuladores, solo las pruebas en modo examen; en el resto, todo menos la teoría. */
export function itemEvaluable(it) {
  if (!enCuaderno(it)) return false;
  if (seccionDe(it) !== 'laboratorio') return true;
  return ES_PRUEBA.has(it.tipo) || (it.enlaces || []).some((e) => RE_PRUEBA.test(String(e?.u || '')));
}

/** Columnas marcadas «No cuenta» a mano (vacío por defecto). */
export function noCuentan(conf, asig) { return new Set(listaCruda(conf, asig).filter((k) => !k.startsWith(MARCA_SI))); }
/** Columnas marcadas «Se evalúa» a mano (laboratorio y Simuladores). */
export function siCuentan(conf, asig) { return new Set(listaCruda(conf, asig).filter((k) => k.startsWith(MARCA_SI)).map((k) => k.slice(1))); }
/** ¿Cuenta esta columna? Marca «No cuenta» manda; luego «Se evalúa»; luego el valor por defecto. */
export function cuenta(conf, asig, k, it) {
  if (noCuentan(conf, asig).has(k)) return false;
  if (siCuentan(conf, asig).has(k)) return true;
  return cuentaPorDefecto(k, it);
}
/** Conjunto de columnas (de la lista dada) que NO cuentan, con las marcas y los valores por defecto. */
export function noCuentanEfectivo(conf, asig, cols) {
  const no = noCuentan(conf, asig), si = siCuentan(conf, asig); const S = new Set();
  for (const c of cols || []) { const k = c?.k; if (no.has(k) || (!si.has(k) && !cuentaPorDefecto(k, c?.it))) S.add(k); }
  return S;
}

/** Nueva lista tras marcar una columna (no muta nada). «No cuenta» = clave; «Se evalúa» solo hace falta si por defecto no cuenta. */
export function listaConMarca(conf, asig, k, cuentaVal, it) {
  const S = new Set(listaCruda(conf, asig));
  if (!idValido(k)) return [...S].sort();
  const habia = S.has(k); S.delete(k); S.delete(MARCA_SI + k);
  if (cuentaVal) { if (!cuentaPorDefecto(k, it)) S.add(MARCA_SI + k); } else if (cuentaPorDefecto(k, it) || habia) S.add(k);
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
  if (c?.pct) return 'laboratorio';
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
