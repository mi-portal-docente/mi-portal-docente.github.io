// Candado del profesor en laboratorios, actividades 3D y proyectos de ESP32 (todas las asignaturas).
// Misma idea y mismo aspecto que los candados de Circuitos y Vivienda: tarjeta con candado, barra «Candados para el grupo»,
// y el alumno ve la tarjeta cerrada y no entra. Se guarda en «apartados» del grupo (token «cerradas:»): sin cambios en reglas.
import { ic } from './iconos.js';
import { labAbierto, alternarCerrada, claveLab, claveAct, claveProy } from '../circ/guiadas.js';
import { lsKey } from '../circ/almacen.js';
import { cuenta, listaConMarca } from '../lms/evaluable.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const portal = () => (typeof window !== 'undefined' ? window.PORTAL || null : null);
const amb = () => { try { return portal()?.ambito?.() || null; } catch (e) { return null; } };
const leer = (k) => { try { return JSON.parse(localStorage.getItem(lsKey(k, amb()))); } catch (e) { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(lsKey(k, amb()), JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };

export { claveLab, claveAct, claveProy };
export const esAlumno = () => portal()?.rol === 'alumno';
// ¿Puede entrar el alumno? (profesor, sin sesión o sin token: sí)
export const abiertoParaMi = (clave) => !esAlumno() || labAbierto(window.PORTAL_SESION?.apartados, clave);
export const AVISO_CERRADO = 'Esto todavía está cerrado: lo abrirá tu profesor.';

// Grupos del profesor que tienen esta asignatura, y el elegido (se recuerda entre laboratorios).
export function grupoCand(asig) {
  const P = portal(); if (P?.rol !== 'profesor' || !P.circ?.grupos) return null;
  const G = P.circ.grupos(asig) || []; if (!G.length) return null;
  const id = leer('pref:grupoCand'); return { G, g: G.find((x) => x.id === id) || G[0] };
}
export function barraGrupoHTML(asig, texto) {
  const C = grupoCand(asig); if (!C) return '';
  return `<div class="cx-gbar lc-bar">${ic('users')}<label>Candados para el grupo <select data-lcgrupo aria-label="Grupo al que afectan los candados">${C.G.map((g) => `<option value="${esc(g.id)}" ${g.id === C.g.id ? 'selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select></label>
    <span class="cx-small">${texto || 'Pulsa el candado de cada tarjeta para abrirla o cerrarla a'} <b>${esc(C.g.nombre)}</b>. Solo impide entrar: el avance, las entregas y las notas no se tocan.</span></div>`;
}
export function candadoHTML(asig, clave, nombre, conTexto = false) {
  const C = grupoCand(asig); if (!C) return '';
  const ab = labAbierto(C.g.apartados, clave);
  const t = `${nombre} · ${ab ? 'abierto' : 'cerrado'} para ${C.g.nombre}. Pulsa para ${ab ? 'cerrarlo' : 'abrirlo'}.`;
  return `<button type="button" class="cx-cand lc-cand ${ab ? 'ab' : 'ce'}${conTexto ? ' lc-txt' : ''}" data-lclock="${esc(clave)}" data-lcasig="${esc(asig)}" data-lcnombre="${esc(nombre)}" aria-pressed="${!ab}" aria-label="${esc(t)}" title="${esc(t)}">${ic(ab ? 'lock-open' : 'lock')}${conTexto ? `<span>${ab ? 'Abierto' : 'Cerrado'}</span>` : ''}</button>`;
}
// ---------------------------------------------------------------- «Se evalúa / No se evalúa» (junto al candado)
// Solo presentación y configuración: marca en config/secciones (noeval:<asig>) qué prácticas generan columna de nota en
// el cuaderno. Por defecto solo la práctica evaluable. No toca avances, entregas ni notas de nadie.
// «claves»: una o varias columnas del cuaderno (p. ej. 'lab:c13,lab:a13' = guiada y autónoma de la misma tarjeta).
const listaClaves = (claves) => String(claves || '').split(',').map((x) => x.trim()).filter(Boolean);
export const evaluaActivo = (asig, claves) => { const K = listaClaves(claves); const conf = portal()?.aula?.configSecciones?.() || null; return K.length > 0 && K.every((k) => cuenta(conf, asig, k)); };
export function evaluaHTML(asig, claves, nombre, extra = '') {
  const P = portal(); if (P?.rol !== 'profesor' || !P.aula?.guardarEvaluable) return '';
  const si = evaluaActivo(asig, claves);
  const t = `${nombre} · ${si ? 'se evalúa: genera columna de nota en el cuaderno' : 'no se evalúa: en el cuaderno solo cuenta en el % de prácticas realizadas'}.${extra ? ' ' + extra : ''} Pulsa para ${si ? 'no evaluarla' : 'evaluarla'}.`;
  return `<button type="button" class="cx-cand lc-eval ${si ? 'si' : 'no'}" data-lceval="${esc(claves)}" data-lcasig="${esc(asig)}" data-lcnombre="${esc(nombre)}" aria-pressed="${si}" aria-label="${esc(t)}" title="${esc(t)}">${ic('graduation-cap')}</button>`;
}
let ocupadoEv = false;
export async function alternarEvalua(asig, claves, nombre, btn) {
  const P = portal(); if (P?.rol !== 'profesor' || !P.aula?.guardarEvaluable || ocupadoEv) return;
  const K = listaClaves(claves); if (!K.length) return;
  const si = !evaluaActivo(asig, claves); ocupadoEv = true; if (btn) btn.disabled = true;
  try {
    let conf = P.aula?.configSecciones?.() || null, lista = null;
    for (const k of K) { lista = listaConMarca(conf, asig, k, si); conf = { ...(conf || {}), asig: { ...((conf || {}).asig || {}), ['noeval:' + asig]: lista } }; }
    await P.aula?.guardarEvaluable(asig, lista);
    aviso(`${nombre}: ${si ? 'se evalúa (tendrá columna de nota en el cuaderno)' : 'no se evalúa (solo cuenta en el % de prácticas realizadas)'}. No se ha cambiado ninguna entrega ni nota.`, 4500);
    return true;
  } catch (e) { aviso('No se ha podido guardar: ' + (e?.message || 'revisa la conexión.'), 5000); return false; }
  finally { ocupadoEv = false; }
}
// Etiqueta «Cerrado» para la tarjeta del profesor cuando está cerrada para el grupo elegido
export function cerradoParaGrupo(asig, clave) { const C = grupoCand(asig); return !!C && !labAbierto(C.g.apartados, clave); }

let ocupado = false;
export async function alternar(asig, clave, nombre, btn) {
  const C = grupoCand(asig); const P = portal(); if (!C || !P?.circ || ocupado) return;
  const abrir = !labAbierto(C.g.apartados, clave); const nuevos = alternarCerrada(C.g.apartados, clave, abrir);
  ocupado = true; if (btn) btn.disabled = true;
  try { await P.circ.guardarApartados(C.g.id, nuevos); aviso(`${nombre}: ${abrir ? 'abierto' : 'cerrado'} para ${C.g.nombre}.`); return true; }
  catch (e) { aviso('No se ha podido guardar: ' + (e?.message || 'revisa la conexión.'), 5000); return false; }
  finally { ocupado = false; }
}
export function aviso(texto, ms = 3500) {
  let t = document.getElementById('lcToast');
  if (!t) { t = document.createElement('div'); t.id = 'lcToast'; t.className = 'lc-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = texto; t.classList.add('on'); clearTimeout(aviso._t); aviso._t = setTimeout(() => t.classList.remove('on'), ms);
}
export const elegirGrupo = (id) => guardar('pref:grupoCand', id);

// Escucha única (delegada): candados, selector de grupo y tarjetas cerradas. «repintar» vuelve a pintar la vista actual.
let enlazado = false;
export function enlazar(repintar) {
  if (enlazado) return; enlazado = true;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-lclock]');
    if (b) { e.preventDefault(); e.stopPropagation(); const ok = await alternar(b.dataset.lcasig, b.dataset.lclock, b.dataset.lcnombre, b); if (ok !== undefined) repintar(); return; }
    const v = e.target.closest?.('[data-lceval]');
    if (v) { e.preventDefault(); e.stopPropagation(); const ok = await alternarEvalua(v.dataset.lcasig, v.dataset.lceval, v.dataset.lcnombre, v); repintar(); if (ok !== undefined) window.dispatchEvent(new Event('portal-evalua')); return; }
    const c = e.target.closest?.('[data-lccerrado]'); if (c) { e.preventDefault(); aviso(AVISO_CERRADO, 4000); }
  }, true);
  document.addEventListener('change', (e) => { const s = e.target.closest?.('[data-lcgrupo]'); if (s) { elegirGrupo(s.value); repintar(); } });
}
