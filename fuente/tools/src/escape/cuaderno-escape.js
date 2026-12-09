// Escape room en el cuaderno / seguimiento del profesor (solo lectura): el avance guardado en `escape/{grupo_nº}` se ve
// como «entrega» en la columna de la tarea del escape room, con lo que escribió el alumno. No escribe nada en Firestore:
// ni trabajos, ni notas, ni el propio avance. Los textos salen de los datos que ya guarda el juego.
import CONTENIDO from './contenido.json' with { type: 'json' };
import * as M from './motor.js';

export const URL_ESCAPE = '#asig/proy2/actividades/escape';
let C = null; const contenido = () => (C = C || M.importarContenido(CONTENIDO));
export const esItemEscape = (it) => !!it && it.tipo === 'actividad' && (it.enlaces || []).some((e) => e && e.u === URL_ESCAPE);

// Estado para la celda del cuaderno: null si no hay avance; si no, { estado: 'entregado', escape: true, esc }.
export function celdaEscape(s, puertas) {
  if (!s || typeof s !== 'object') return null;
  const hay = Object.keys(s.evid || {}).length > 0 || Object.keys(s.mini || {}).length > 0 || (s.inv || []).length > 0 || !!s.log?.intro || !!s.log?.actMs || !!s.llamada || (s.escena && s.escena !== 'E1');
  if (!hay) return null;
  return { estado: 'entregado', escape: true, esc: s, puertas: puertas || new Set() };
}
// Textos que escribió el alumno, por escena (solo los que tienen contenido).
export function textosEscritos(s) {
  const L = []; if (!s) return L;
  for (const E of contenido().escenarios) {
    const ev = s.evid?.[E.id] || {};
    for (const x of M.listaTextos(contenido(), E.id, s)) { const v = ev[x.id]; if (v && String(v.t || '').trim()) L.push({ escena: E.id, etiqueta: x.etiqueta, t: String(v.t) }); }
  }
  return L;
}
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Bloque HTML para el detalle de la celda (solo lectura).
export function detalleEscapeHTML(s, puertas, ic = () => '') {
  if (!s) return '';
  const P = puertas instanceof Set ? puertas : new Set(puertas || []);
  const sup = ['E1', 'E2', 'E3', 'E4', 'E5'].filter((e) => P.has(e)).length;
  const T = textosEscritos(s);
  const ult = s.log?.actMs ? new Date(s.log.actMs).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;
  return `<div class="pn-inf ap-escape" data-escape-evid><b>${ic('door-open')} Escape room</b> · <b>${sup}/5</b> escenas superadas${ult ? ` · última vez ${esc(ult)}` : ''}. Lo que escribió y eligió el alumno se guarda en el propio escape room (no hay entrega aparte).
    ${T.length ? `<div class="esc-tabla-w"><table class="pn-t">${T.map((x) => `<tr><td class="pn-small"><b>${esc(x.escena)}</b> · ${esc(x.etiqueta)}</td><td>${esc(x.t)}</td></tr>`).join('')}</table></div>` : '<p class="pn-small">Todavía no ha escrito textos.</p>'}
    <p class="pn-small">Para calificarlo con la rúbrica: <a href="#asig/proy2/actividades/escape">escape room › Final › Rúbrica</a>.</p></div>`;
}
