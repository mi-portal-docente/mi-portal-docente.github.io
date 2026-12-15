// grok-mejoras-dic · fase 5: escribe en historial/{auto} (solo crece). Nunca lanza error: si las reglas del historial
// aún no están desplegadas, la entrega o la nota se guardan igual que antes y solo se pierde la anotación.
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { cambiosDeNota, entradaEntrega } from '../lms/historial.js';

const anotar = (db, e) => addDoc(collection(db, 'historial'), { ...e, fecha: serverTimestamp() }).catch(() => { });

/** Alumno: tras entregar o re-entregar una práctica de laboratorio. */
export function anotarEntrega(db, o) { return anotar(db, entradaEntrega(o)); }

/**
 * Profesor: llamar en un onSnapshot ANTES de sustituir el mapa anterior. previo: Map id → doc (con .nota) o → datos.
 * Solo anota los cambios de nota hechos desde este ordenador (escrituras pendientes): cada cambio, una vez.
 */
export function anotarCambiosNota(db, col, previo, qs, { soloModificados = false } = {}) {
  try {
    const prev = new Map([...previo].map(([k, v]) => [k, v?.nota ?? null]));
    const cambios = qs.docChanges().filter((c) => !soloModificados || c.type === 'modified')
      .map((c) => ({ type: c.type, id: c.doc.id, data: c.doc.data(), pendiente: c.doc.metadata.hasPendingWrites }));
    for (const e of cambiosDeNota(col, prev, cambios)) anotar(db, { ...e, por: 'profesor' });
  } catch (e) { /* nunca rompe el panel */ }
}
