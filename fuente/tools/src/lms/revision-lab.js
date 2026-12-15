// Revisión del profesor en los laboratorios (Circuitos y Vivienda). Funciones puras, sin DOM ni Firebase:
//   · notaManual: la nota que escribe el profesor, con dos decimales ('' = sin nota, nunca 0).
//   · compararNotas: nota recibida (la que trajo la entrega) frente a la recalculada desde el montaje guardado.
//   · celdaNivel: «sin nota» (entregado y sin calificar) frente a «no presentado» (sin entrega, cuenta como 0).
//   · intentosConCuenta: lista de intentos de una entrega con el que cuenta marcado.
// Nada de esto guarda: el profesor decide y pulsa Guardar.
import { intentosDeEntrega, mejorIntentoLab } from '../circ/oportunidades.js';

const num = (x) => (x == null || x === '' || !Number.isFinite(+x) ? null : +x);
export const redondea2 = (x) => Math.round(x * 100) / 100;
export const fmtNota2 = (x) => (num(x) == null ? '' : String(redondea2(+x)).replace('.', ','));
// '' → null (sin nota); '7,25' → 7.25; fuera de 0–10 o no numérico → NaN
export function notaManual(raw) {
  const s = String(raw ?? '').trim().replace(',', '.'); if (s === '') return null;
  const v = +s; if (!Number.isFinite(v) || v < 0 || v > 10) return NaN; return redondea2(v);
}
export function compararNotas(recibida, recalculada) {
  const r = num(recibida), c = num(recalculada);
  return { recibida: r == null ? null : redondea2(r), recalculada: c == null ? null : redondea2(c), coinciden: r != null && c != null && Math.abs(r - c) < 0.005,
    diferencia: r != null && c != null ? redondea2(c - r) : null };
}
export function textoComparacion(C) {
  if (C.recalculada == null) return 'No se ha podido recalcular: la entrega no trae el montaje.';
  if (C.recibida == null) return `La entrega no traía nota automática. Recalculada: ${fmtNota2(C.recalculada)}.`;
  return C.coinciden ? `Coinciden: ${fmtNota2(C.recibida)}.` : `No coinciden: recibida ${fmtNota2(C.recibida)}, recalculada ${fmtNota2(C.recalculada)} (${C.diferencia > 0 ? '+' : ''}${fmtNota2(C.diferencia)}).`;
}
// Celda de nota de un nivel de evaluación para el seguimiento del profesor
export function celdaNivel(e) {
  if (!e) return { k: 'np', t: 'NP', title: 'No presentado (cuenta como 0)' };
  if (num(e.nota) != null) return { k: 'nota', t: fmtNota2(e.nota), title: 'Nota del profesor' };
  const a = num(e.datos?.comprobacion?.nota);
  if (a != null) return { k: 'auto', t: fmtNota2(a), title: 'Nota automática al entregar (sin revisar)' };
  return { k: 'sin', t: 'sin nota', title: 'Entregado, sin nota' };
}
// Intentos guardados en la entrega (Evaluación de circuitos) con el que cuenta: el de mejor nota (el primero si empatan)
export function intentosConCuenta(e) {
  const L = intentosDeEntrega(e); if (L.length < 2) return L.map((x) => ({ ...x, cuenta: true }));
  const m = mejorIntentoLab(L); return L.map((x) => ({ ...x, cuenta: !!m && x.k === m.k }));
}
export function textoIntentos(e) {
  const L = intentosConCuenta(e); if (L.length < 2) return '';
  return L.map((x) => `${x.k}.º ${fmtNota2(x.n) || '—'}${x.cuenta ? ' (cuenta)' : ''}`).join(' · ');
}
