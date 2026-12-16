// «% de prácticas realizadas» de un alumno en cada laboratorio (guiadas + autónomas). Módulo puro: solo lee las
// entregas que ya existen (no escribe ni cambia nada). Mismo criterio que el progreso y el concurso:
//   Circuitos: una guiada cuenta si su entrega (cN) tiene la comprobación en verde o si hizo la autónoma (aN);
//              la autónoma cuenta aparte. Total = 2 × nº de prácticas.
//   Vivienda:  igual con el registro del alumno (entrega v6): guiada/autónoma de cada práctica. Total = 2 × nº.
//   ESP32:     un proyecto cuenta si el alumno lo entregó (pN). Total = nº de proyectos (no tienen autónoma).
import { PRACTICES } from '../circ/practices.js';
import { idAutonoma } from '../circ/evaluaciones.js';
import { VIV_TODAS, VIV_REGISTRO, progresoRegistro } from '../viv/indice.js';

export const LABS_PCT = [['circ', 'Circuitos'], ['viv', 'Vivienda'], ['esp', 'ESP32']];
const pct = (h, t) => (t > 0 ? Math.round((100 * h) / t) : 0);

/** entregas: las de UN alumno ({practica, datos}); nProyectos: nº de proyectos de ESP32 del catálogo. */
export function pctLabs(entregas, nProyectos = 0) {
  const ok = new Set(), hechas = new Set(); let reg = null;
  for (const e of entregas || []) {
    if (!e) continue; hechas.add(e.practica);
    if (e.datos?.comprobacion?.ok) ok.add(e.practica);
    if (e.practica === VIV_REGISTRO) reg = progresoRegistro(e);
  }
  let ch = 0; for (const p of PRACTICES) { const a = ok.has(idAutonoma(p.id)); if (a || ok.has(p.id)) ch++; if (a) ch++; }
  let vh = 0; for (const p of VIV_TODAS) { const m = reg?.[p.id]; const a = !!m?.autonoma; if (a || m?.guiada) vh++; if (a) vh++; }
  let eh = 0; for (let n = 1; n <= nProyectos; n++) if (hechas.has('p' + n)) eh++;
  const ct = PRACTICES.length * 2, vt = VIV_TODAS.length * 2;
  return {
    circ: { hechas: ch, total: ct, pct: pct(ch, ct) },
    viv: { hechas: vh, total: vt, pct: pct(vh, vt) },
    esp: { hechas: eh, total: nProyectos, pct: pct(eh, nProyectos) },
  };
}
