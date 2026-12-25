// Oportunidades del examen de una actividad 3D (p. ej. «Cables»). Funciones puras (sin DOM ni Firebase):
//   · la tarea «actividad» del examen guarda los ajustes en  contenido.examenAct = { intentos: N, extra: { 'grupo_nº': total } }
//     (N por defecto 1; «extra» sube el total de UN alumno; nunca baja de N);
//   · el trabajo del alumno guarda en  datos.examen = { empezados: k, intentos: [{ k, f, a, t, n }] }
//     (empezados = intentos que ha abierto, aunque no los haya entregado; intentos = los entregados con su resultado);
//   · el texto del trabajo es el del MEJOR intento entregado (es el que lee el cuaderno para la nota sugerida).
//   · una entrega anterior sin «datos.examen» (la de antes de existir las oportunidades) cuenta como 1 intento.
import { leerResultado, nota10 } from './resultado.js';

export const MAX_OPORTUNIDADES = 10;
const entero = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : NaN; };
export const limitarN = (x, def = 1) => { const n = entero(x); return Number.isFinite(n) ? Math.min(MAX_OPORTUNIDADES, Math.max(1, n)) : def; };

// Oportunidades totales de un alumno (al = 'grupo_nº'): las del examen, o las suyas si el profesor se las subió.
export function intentosMax(contenido, al) {
  const c = contenido?.examenAct || {}; const base = limitarN(c.intentos, 1);
  const ex = al && c.extra && typeof c.extra === 'object' ? limitarN(c.extra[al], 0) : 0;
  return Math.max(base, ex);
}
// Hora a la que el profesor ha puesto que se cierre solo (contenido.examenAct.cierre, ms). Pasada, está cerrado aunque siga publicado.
export const cierreExamen = (contenido) => { const c = +contenido?.examenAct?.cierre; return Number.isFinite(c) && c > 0 ? c : null; };
export const examenVencido = (contenido, ahora = Date.now()) => { const c = cierreExamen(contenido); return !!c && ahora >= c; };
export function contenidoConCierre(contenido, ms) { const c = { ...(contenido || {}) }; const a = { ...(c.examenAct || {}) }; if (ms) a.cierre = Math.round(ms); else delete a.cierre; c.examenAct = a; return c; }
export const datosExamen = (tr) => { const d = tr?.datos?.examen; return d && typeof d === 'object' ? d : null; };
export const entregasExamen = (tr) => { const L = datosExamen(tr)?.intentos; return Array.isArray(L) ? L.filter((x) => x && typeof x === 'object') : []; };
// Intentos gastados: los abiertos (aunque no se entregaran), o 1 si ya había una entrega de las de antes.
export function intentosUsados(tr) {
  if (!tr) return 0; const d = datosExamen(tr);
  const legado = !d && (tr.estado || 'entregado') !== 'borrador' && String(tr.texto || '').trim() ? 1 : 0;
  return Math.max(legado, entero(d?.empezados) || 0, entregasExamen(tr).length);
}
// Intento entregado con mejor nota (si empatan, el primero).
export const mejorIntento = (L) => (L || []).reduce((m, x) => (!m || (+x.n || 0) > (+m.n || 0) ? x : m), null);
// Resumen para pantalla: { max, usados, quedan, entregados, sinEntregar }
export function resumenIntentos(contenido, al, tr) {
  const max = intentosMax(contenido, al); const usados = intentosUsados(tr); const ent = entregasExamen(tr).length || (usados && !datosExamen(tr) ? 1 : 0);
  return { max, usados, quedan: Math.max(0, max - usados), entregados: ent, sinEntregar: Math.max(0, usados - ent) };
}
// Datos del trabajo al EMPEZAR el intento k+1 (se guarda antes de empezar: recargar la página gasta el intento).
export function datosAlEmpezar(tr) {
  const d = datosExamen(tr); const L = entregasExamen(tr); const usados = intentosUsados(tr);
  // la entrega de antes (sin datos.examen) pasa a ser el intento 1 con su resultado
  const base = !d && usados === 1 && tr ? (() => { const r = leerResultado(tr.texto); return r ? [{ k: 1, f: tr.fecha?.toMillis?.() ?? (typeof tr.fecha === 'number' ? tr.fecha : 0), a: r.aciertos, t: r.total, n: r.nota }] : []; })() : L;
  return { examen: { empezados: usados + 1, intentos: base } };
}
// Datos y texto al ENTREGAR el intento k: lo añade (o lo sustituye si se reenvía) y el texto es el del mejor.
export function datosAlEntregar(tr, k, res, textoIntento) {
  const d = datosExamen(tr); const prev = entregasExamen(tr).filter((x) => x.k !== k);
  const nuevo = { k, f: res.f, a: res.aciertos, t: res.total, n: nota10(res.aciertos, res.total) };
  const L = [...prev, nuevo].sort((a, b) => a.k - b.k); const mejor = mejorIntento(L);
  const texto = mejor.k === k ? textoIntento : String(tr?.texto || textoIntento);
  return { datos: { examen: { empezados: Math.max(entero(d?.empezados) || 0, k, intentosUsados(tr)), intentos: L } }, texto };
}
// Contenido nuevo del examen con N oportunidades para todos (no toca los «extra» de cada alumno) o con `total` para un alumno.
export function contenidoConIntentos(contenido, { n, al, total } = {}) {
  const c = { ...(contenido || {}) }; const a = { ...(c.examenAct || {}) }; a.intentos = limitarN(a.intentos, 1);
  if (n != null) a.intentos = limitarN(n, a.intentos);
  if (al) { const extra = { ...(a.extra || {}) }; extra[al] = limitarN(total, intentosMax({ examenAct: a }, al)); a.extra = extra; }
  c.examenAct = a; return c;
}
