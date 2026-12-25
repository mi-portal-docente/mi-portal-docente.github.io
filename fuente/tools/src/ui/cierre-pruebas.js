// «Abierta hasta…»: el profesor abre una prueba (niveles de Circuitos nN y de Vivienda veN) hasta que él la cierre o durante unos
// minutos. La hora de cierre va en «apartados» del grupo (lms/cierres.js); al llegar, al alumno se le entrega lo que tenga y se cierra.
import { finDe, escribirFin } from '../lms/cierres.js';
import { evaluacionAbierta, vivEvAbierta, leerEvaluaciones, escribirEvaluaciones, leerVivEv, escribirVivEv } from '../circ/guiadas.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const MINUTOS = [10, 15, 20, 30, 40, 50, 55, 60, 90, 120];
export const horaDe = (ms) => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
export const esViv = (id) => /^ve\d+$/.test(id);
export const pruebaAbierta = (apartados, id) => (esViv(id) ? vivEvAbierta(apartados, id) : evaluacionAbierta(apartados, id));
// min = 0 → hasta que la cierre el profesor · min = null → cerrar ya
export function abrirPrueba(apartados, id, min, ahora = Date.now()) {
  const v = esViv(id); const s = v ? leerVivEv(apartados) : leerEvaluaciones(apartados); if (min == null) s.delete(id); else s.add(id);
  const A = v ? escribirVivEv(apartados, [...s].sort()) : escribirEvaluaciones(apartados, [...s].sort());
  return escribirFin(A, id, min ? ahora + min * 60000 : null);
}
export const textoPrueba = (apartados, id) => { if (!pruebaAbierta(apartados, id)) return 'Cerrada'; const f = finDe(apartados, id); return f ? `Abierta hasta las ${horaDe(f)}` : 'Abierta hasta que la cierres'; };
export function tiempoPruebaHTML(apartados, id, nombre, { clase = 'cx-evop', cerrar = false } = {}) {
  const ab = pruebaAbierta(apartados, id); const f = ab && finDe(apartados, id);
  const ops = [`<option value="" selected>${esc(ab ? (f ? `Hasta las ${horaDe(f)}` : 'Hasta que la cierre yo') : 'Cerrada')}</option>`];
  if (cerrar && ab) ops.push('<option value="cerrar">Cerrar ahora</option>');
  if (!ab || f) ops.push(`<option value="0">${ab ? 'Hasta que la cierre yo' : 'Abrir hasta que la cierre yo'}</option>`);
  for (const m of MINUTOS) ops.push(`<option value="${m}">${ab ? `Cerrar dentro de ${m} min` : `Abrir ${m} min`}</option>`);
  return `<label class="${clase} pr-tiempo">${ab ? 'Abierta' : 'Tiempo'} <select data-evfin="${esc(id)}" aria-label="${esc(nombre)}: hasta cuándo está abierta">${ops.join('')}</select></label>`;
}
