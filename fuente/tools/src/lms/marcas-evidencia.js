// Marcas «evidencia exportada» (Panel › Evidencias). Lógica pura: sin red y sin pantalla.
// Se guardan en claves/evid_<grupo> (colección que solo lee y escribe el profesor): { m: { <columna>: { <nº>: { f, h } } } }.
//  · f = cuándo se marcó · h = firma de lo exportado (entrega + nota + comentario). Si después cambia algo, la firma deja de
//    coincidir y la prueba vuelve a salir como pendiente: lo guardado en Drive ya no sería lo último.
// No llevan nombres ni notas en claro que sirvan de algo fuera: solo grupo, nº de lista y actividad.
export const idMarcas = (grupo) => 'evid_' + String(grupo || '');
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
/** Firma de lo que se exporta de un alumno en una actividad. */
export const firma = ({ fecha, nota, comentario, detalle } = {}) => hash([Number(fecha) || 0, nota ?? '', String(comentario || '').trim(), detalle ? JSON.stringify(Object.entries(detalle).sort(([a], [b]) => (a < b ? -1 : 1))) : ''].join('|'));
export const marcaDe = (marcas, k, n) => { const x = marcas?.[k]?.[String(n)]; return x && typeof x.h === 'string' ? x : null; };
/** Paso en que está: 'nota' (falta corregir), 'exportar' (falta guardarla), 'otra' (cambió después de exportarla) o 'lista'. */
export function paso({ nota, marca, h }) {
  if (nota == null) return 'nota';
  if (!marca) return 'exportar';
  return marca.h === h ? 'lista' : 'otra';
}
export const pendiente = (p) => p !== 'lista';
/** Parche para setDoc(…, { merge: true }). quitar = deja la prueba otra vez como no exportada (la marca se vacía, no se borra nada más). */
export function parcheMarcas(L, { quitar = false, ahora = Date.now() } = {}) {
  const m = {}; for (const x of L) (m[x.k] ||= {})[String(x.n)] = quitar ? { f: ahora, h: null } : { f: ahora, h: x.h };
  return { m };
}
/** Examen empezado y no entregado cuyo tiempo ya ha pasado: lo guardado es la entrega definitiva. */
export function vencidoSinEntregar(tr, ex, ahora = Date.now(), margen = 120000) {
  if (tr?.estado !== 'en_curso') return false;
  const L = [Number(ex?.hasta) || 0, ex?.limiteMin && tr.inicio ? tr.inicio + ex.limiteMin * 60000 : 0].filter(Boolean);
  return L.length > 0 && ahora > Math.min(...L) + margen;
}
/** Recuento de una lista de fichas { p }. */
export function contar(L) { const c = { total: L.length, nota: 0, exportar: 0, lista: 0 }; for (const x of L) { if (x.p === 'nota') c.nota++; else if (x.p === 'lista') c.lista++; else c.exportar++; } c.pend = c.nota + c.exportar; return c; }
