// I2 · «Abrir escenario» en el panel del guardián: por alumno o para todo el grupo, aunque no haya superado las
// escenas anteriores. Se guarda en «apartados» del grupo (token «cerradas:», como las sesiones): sin reglas nuevas.
// Las escenas saltadas quedan «no superada»; no se abre ninguna puerta ni se borra nada del alumno.
import * as M from '../motor.js';
import { alternarCerrada } from '../../circ/guiadas.js';
import { ic5 as ic } from './iconos.js';
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ESC_SALTO = M.ESCENAS.slice(1);
export function htmlSaltosGrupo(C, g) {
  if (!g) return '';
  const { grupo, alumnos } = M.saltosGrupo(g.apartados); const tit = (e) => C.escenarios[M.ESCENAS.indexOf(e)].titulo;
  const N = Math.max(1, Math.min(60, +(g.alumnos?.length ?? g.alumnos) || 30));
  const lista = [...alumnos.entries()].sort((a, b) => a[0] - b[0]).flatMap(([n, S]) => [...S].map((e) => `<li><span>Nº ${String(n).padStart(2, '0')} → <b>${esc(e)}</b> ${esc(tit(e))}</span><button type="button" class="esc-b" data-p="saltoQ:${n}:${e}">${ic('x')} Quitar</button></li>`)).join('');
  return `<div class="escp-cab"><h3>${ic('door-open')} Abrir escenario · ${esc(g.nombre)}</h3><span class="esc-muted">Deja entrar en una escena aunque no haya superado las anteriores. Las saltadas quedan «no superada». No se abre ninguna puerta ni se borra nada.</span></div>
    <ul class="escp-ses">${ESC_SALTO.map((e) => { const on = grupo.has(e); return `<li class="${on ? 'ab' : ''}"><span>${ic(on ? 'lock-open' : 'lock')} <b>${e}</b> ${esc(tit(e))}</span><button type="button" class="esc-b ${on ? '' : 'pri'}" data-p="saltoG:${e}:${on ? 'quitar' : 'poner'}" aria-pressed="${on}">${on ? ic('x') + ' Quitar para el grupo' : ic('door-open') + ' Abrir a todo el grupo'}</button></li>`; }).join('')}</ul>
    <div class="escp-salto1"><b>A un alumno:</b> <label>Nº <select id="escpSaltoN">${Array.from({ length: N }, (_, i) => `<option value="${i + 1}">${String(i + 1).padStart(2, '0')}</option>`).join('')}</select></label>
      <label>Escena <select id="escpSaltoE">${ESC_SALTO.map((e) => `<option value="${e}">${e} · ${esc(tit(e))}</option>`).join('')}</select></label><button type="button" class="esc-b pri" data-p="salto1">${ic('door-open')} Abrir escenario</button></div>
    ${lista ? `<ul class="escp-ses">${lista}</ul>` : ''}<p class="esc-msg" id="escpSaltoMsg"></p>`;
}
export function htmlSaltosAlumno(C, g, f) {
  if (!g || !f) return ''; const S = M.saltosDe(g.apartados, f.n); const propio = M.saltosGrupo(g.apartados).alumnos.get(f.n) || new Set(); const nos = M.noSuperadas(f.abiertas, S);
  return `<div class="escp-saltos"><b>${ic('door-open')} Abrir escenario a este alumno:</b> ${ESC_SALTO.map((e) => { const on = propio.has(e); const grupo = S.has(e) && !on;
    return `<button type="button" class="esc-b ${on ? 'pri' : ''}" data-p="saltoA:${f.n}:${e}" aria-pressed="${on}" ${grupo || f.abiertas.has(M.ESCENAS[M.ESCENAS.indexOf(e) - 1]) ? 'disabled' : ''} title="${grupo ? 'Abierta para todo el grupo' : ''}">${ic(on || grupo ? 'lock-open' : 'lock')} ${e}</button>`; }).join(' ')}
    ${nos.length ? `<p class="esc-muted">No superadas: ${nos.map(esc).join(', ')}</p>` : ''}</div>`;
}
// Para la columna «Puertas» de la tabla: clase de cada escena (ok = superada, nos = no superada por salto, sal = con salto)
export function clasePuerta(g, f, e) { const S = M.saltosDe(g?.apartados, f.n); if (f.abiertas.has(e)) return 'ok'; if (M.noSuperadas(f.abiertas, S).includes(e)) return 'nos'; return S.has(e) ? 'sal' : ''; }
// Devuelve true si ha gestionado el clic.
export async function clicSaltos(panel, k, a, b) {
  if (!['saltoG', 'saltoA', 'saltoQ', 'salto1'].includes(k)) return false;
  const g = panel.G?.find((x) => x.id === panel.grupo); if (!g || !panel.P.circ?.guardarApartados) return true;
  let clave, poner;
  if (k === 'saltoG') { clave = M.claveSalto(a); poner = b === 'poner'; }
  else if (k === 'saltoQ') { clave = M.claveSalto(b, a); poner = false; }
  else if (k === 'saltoA') { clave = M.claveSalto(b, a); poner = !(M.saltosGrupo(g.apartados).alumnos.get(+a) || new Set()).has(b); }
  else { const n = panel.el.querySelector('#escpSaltoN')?.value; const e = panel.el.querySelector('#escpSaltoE')?.value; if (!n || !e) return true; clave = M.claveSalto(e, n); poner = true; a = n; b = e; }
  const nuevo = alternarCerrada(g.apartados, clave, !poner);
  await panel.P.circ.guardarApartados(g.id, nuevo); g.apartados = nuevo.slice();
  panel.pintarSaltos?.(); if (panel.sel) panel.detalle(panel.sel); panel.tabla?.();
  const m = panel.el.querySelector('#escpSaltoMsg'); const quien = k === 'saltoG' ? `todo ${esc(g.nombre)}` : `el nº ${String(a).padStart(2, '0')}`; const e = k === 'saltoG' ? a : b;
  if (m) m.innerHTML = `${ic('circle-check')} ${poner ? `Abierta ${esc(e)} para ${quien}` : `Quitado el acceso a ${esc(e)} para ${quien}`}. Lo ven al momento.`;
  return true;
}
export const CSS_SALTOS = `.escp-salto1{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.escp-salto1 select{font:inherit;min-height:44px;border-radius:10px;border:2px solid #cfd6df;padding:6px}
.escp-saltos{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0;padding:8px 10px;border-radius:12px;background:#f4f6f9}.escp-saltos p{flex-basis:100%;margin:2px 0 0}
.escp-pu span.nos{background:#fff4e5!important;color:#b25e00!important;border:1px dashed #b25e00}.escp-pu span.sal{outline:2px solid #506C88}
.esc-mapa .nosup{color:#b25e00}`;
