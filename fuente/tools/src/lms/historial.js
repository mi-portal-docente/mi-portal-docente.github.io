// grok-mejoras-dic · fase 5: historial que solo crece (colección historial/{auto}).
//  · tipo 'entrega': cada entrega y re-entrega de laboratorio (circuitos, vivienda, ESP32), con lo que se envió en ESE
//    intento (en la Evaluación de circuitos, el montaje de ese intento aunque la entrega conserve el mejor).
//  · tipo 'nota': cada cambio de nota (de una entrega de laboratorio o de una nota de trabajo/examen): nota anterior,
//    nota nueva y fecha (la del servidor).
// Las reglas no dejan cambiar ni borrar nada de esta colección. Funciones puras (sin Firestore) para poder probarlas.

const num = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : Math.round(+v * 100) / 100);

/** Entrada de historial para una entrega del alumno. `intento` (opcional) = lo enviado en este intento si difiere de `datos`. */
export function entradaEntrega({ grupo, numero, practica, tipo, titulo, datos, intento }) {
  const al = `${grupo}_${numero}`;
  const d = intento && typeof intento === 'object' ? intento : datos || {};
  const limpio = {};
  if (typeof d.montaje === 'string') limpio.montaje = d.montaje.slice(0, 200000);
  if (d.comprobacion && typeof d.comprobacion === 'object') limpio.comprobacion = d.comprobacion;
  if (d.respuestas && typeof d.respuestas === 'object') limpio.respuestas = d.respuestas;
  if (typeof d.aciertos === 'string') limpio.aciertos = d.aciertos.slice(0, 200);
  if (d.informe && typeof d.informe === 'object') limpio.informe = d.informe;
  if (typeof d.materiales === 'string') limpio.materiales = d.materiales.slice(0, 20000);
  return { tipo: 'entrega', col: 'entregas', ref: `${al}_${practica}`, al, grupo, numero, practica, lab: tipo, titulo: String(titulo || '').slice(0, 120), datos: limpio };
}

/**
 * Cambios de nota hechos DESDE ESTE ORDENADOR (escrituras pendientes) a partir de los cambios de un onSnapshot.
 * previo: Map id → nota anterior (lo que había antes de este snapshot). cambios: [{ type, id, data, pendiente }].
 * Devuelve las entradas de historial (sin fecha: la pone el servidor).
 */
export function cambiosDeNota(col, previo, cambios) {
  const out = [];
  for (const c of cambios || []) {
    if (!c.pendiente || c.type === 'removed') continue;
    const d = c.data || {}; const antes = previo.has(c.id) ? num(previo.get(c.id)) : null; const ahora = num(d.nota);
    if (!previo.has(c.id) && ahora == null) continue; // nota nueva en blanco: nada que contar
    if (previo.has(c.id) && antes === ahora) continue; // cambió otra cosa (comentario, publicada…)
    out.push({ tipo: 'nota', col, ref: c.id, al: d.al || `${d.grupo}_${d.numero}`, grupo: d.grupo, numero: d.numero, antes, nota: ahora, ...(d.practica ? { practica: d.practica } : {}), ...(d.item ? { item: d.item } : {}) });
  }
  return out;
}

/** Ordena el historial de un alumno o de una entrega (más antiguo primero). fecha: Timestamp, Date o ms. */
const ms = (f) => (f?.toMillis ? f.toMillis() : f instanceof Date ? f.getTime() : typeof f === 'number' ? f : f?.seconds ? f.seconds * 1000 : 0);
export const ordenarHistorial = (L) => [...(L || [])].sort((a, b) => ms(a.fecha) - ms(b.fecha));
/** Lo mismo con documentos de Firestore (d.data().fecha), para «Exportar todo». */
export const ordenarDocsHistorial = (L) => [...(L || [])].sort((a, b) => ms(a.data()?.fecha) - ms(b.data()?.fecha));

/** Texto corto de una entrada para el profesor: «Entrega 2 · 4/5 circuitos» o «Nota 5 → 7,25». */
const f2 = (n) => (n == null ? 'sin nota' : String(n).replace('.', ','));
export function textoEntrada(e, k) {
  if (e.tipo === 'nota') return `Nota ${f2(e.antes)} → ${f2(e.nota)}`;
  return `Entrega ${k ?? ''}${e.datos?.aciertos ? ' · ' + e.datos.aciertos : ''}${e.datos?.comprobacion?.nota != null ? ' · nota automática ' + f2(e.datos.comprobacion.nota) : ''}`.replace('Entrega  ·', 'Entrega ·');
}
