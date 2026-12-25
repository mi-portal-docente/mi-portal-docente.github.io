// Acceso de cada clase (Panel › Grupos y códigos): botón grande para abrir o cerrar y horario que la abre y la cierra solo.
// Al cerrar con gente dentro se da un margen de unos segundos («cierre:<ms>», lms/cierres.js) para que cada ordenador guarde lo
// que tenga a medias; después la clase queda cerrada en el servidor. Cerrar no borra nada.
import { doc, writeBatch } from 'firebase/firestore';
import { esc, hhmm, DIAS, offsetLocal } from './util.js';
import { ic } from './ico.js';
import { confirmar } from './dialogo.js';
import { leerCierre, conCierre, proximoCambio } from '../lms/cierres.js';

const MARGEN_MS = 12000;
const LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export function cuando(t, ahora = Date.now()) {
  const d = new Date(t), h = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); const dia0 = (x) => new Date(x).setHours(0, 0, 0, 0);
  const n = Math.round((dia0(t) - dia0(ahora)) / 864e5); return n === 0 ? `hoy a las ${h}` : n === 1 ? `mañana a las ${h}` : `el ${LARGOS[(d.getDay() || 7) - 1]} a las ${h}`;
}
export const textoHorario = (h) => (h ? `${h.dias.map((d) => DIAS[d - 1]).join(' ')} · de ${hhmm(h.desde)} a ${hhmm(h.hasta)}` : 'sin horario');

export function crearAcceso({ db, st, vivosDe }) {
  const CLAVE = (id) => 'pd.horario.' + id; // último horario de cada clase, por si se quita y se vuelve a poner
  const ultimo = (g) => { try { return JSON.parse(localStorage.getItem(CLAVE(g.id)) || 'null'); } catch (e) { return null; } };
  const escribir = (g, cambios) => { const b = writeBatch(db); b.update(doc(db, 'grupos', g.id), cambios); if (g.codigo) b.update(doc(db, 'codigos', g.codigo), cambios); return b.commit(); };
  const relojes = new Map();

  function estado(g) {
    const c = leerCierre(g.apartados); if (g.activo && c) return { k: 'cerrando', t: 'Cerrando el acceso…', d: 'Se está guardando el trabajo de quien está dentro.' };
    const h = proximoCambio(g.horario);
    if (!g.activo) return { k: 'no', t: 'Acceso cerrado', d: g.horario ? 'Cerrado por ti: el horario no lo abre hasta que pulses «Abrir acceso».' : 'Nadie puede entrar hasta que lo abras.' };
    if (!h.abierto) return { k: 'hor', t: 'Cerrado por horario', d: h.cambio ? `Se abre solo ${cuando(h.cambio)}.` : 'El horario no tiene ningún día marcado.' };
    return { k: 'si', t: 'Acceso abierto', d: h.cambio ? `Se cierra solo ${cuando(h.cambio)}.` : 'Sigue abierto hasta que lo cierres.' };
  }
  function html(g) {
    const e = estado(g); const abre = e.k === 'no' || e.k === 'hor'; const h = g.horario || ultimo(g); const dias = h ? h.dias : [1, 2, 3, 4, 5];
    return `<div class="pn-acceso ${e.k}"><div class="pn-acceso-t"><span class="pn-acceso-ic">${ic(abre ? 'lock' : 'lock-open')}</span><div><b>${e.t}</b><small>${esc(e.d)}</small></div></div>
      <button type="button" class="pn-acceso-b ${abre ? 'abrir' : 'cerrar'}" data-pn="activar" ${e.k === 'cerrando' ? 'disabled' : ''}>${ic(abre ? 'lock-open' : 'lock')} ${e.k === 'cerrando' ? 'Cerrando…' : abre ? 'Abrir acceso' : 'Cerrar acceso'}</button></div>
      <details class="pn-hora" data-mas="h-${esc(g.id)}"><summary>${ic('clock')} <b>Horario automático</b><span>${esc(g.horario ? textoHorario(g.horario) : 'desactivado')}</span></summary>
        <form class="pn-hora-f" data-hora-g="${esc(g.id)}"><p class="pn-small">Fuera de este horario se cierra solo y nadie puede entrar.</p>
        <div class="pn-hora-d" role="group" aria-label="Días">${DIAS.map((d, i) => `<label class="pn-dia"><input type="checkbox" name="dia" value="${i + 1}" ${dias.includes(i + 1) ? 'checked' : ''} aria-label="${LARGOS[i]}"><span>${d}</span></label>`).join('')}</div>
        <div class="pn-hora-h"><label>Abre <input type="time" name="desde" value="${h ? hhmm(h.desde) : '08:00'}" required></label><label>Cierra <input type="time" name="hasta" value="${h ? hhmm(h.hasta) : '14:30'}" required></label></div>
        <div class="pn-acts"><button type="submit" class="btn primary">${g.horario ? 'Guardar horario' : 'Activar horario'}</button>${g.horario ? '<button type="button" class="btn" data-pn="quitarHorario">Quitar horario</button>' : ''}<span class="pn-msg" role="status"></span></div></form></details>`;
  }

  async function cerrarDelTodo(g) { clearTimeout(relojes.get(g.id)); relojes.delete(g.id); await escribir(g, { activo: false, apartados: conCierre(g.apartados, null) }); }
  function programar(g) {
    const c = leerCierre(g.apartados); if (!c || !g.activo || relojes.has(g.id)) return;
    relojes.set(g.id, setTimeout(() => { relojes.delete(g.id); const x = st.grupos.get(g.id); if (x?.activo && leerCierre(x.apartados)) cerrarDelTodo(x).catch(() => { }); }, Math.max(0, c - Date.now()) + 300));
  }
  // Si el panel se cerró a mitad de un cierre, se termina al volver a abrirlo (los alumnos ya habían salido a su hora).
  const revisar = () => st.grupos.forEach(programar);

  async function alternar(g) {
    const e = estado(g);
    if (e.k === 'cerrando') return;
    if (e.k === 'no') { await escribir(g, { activo: true, apartados: conCierre(g.apartados, null) }); return; }
    if (e.k === 'hor') {
      if (!await confirmar(`Ahora ${g.nombre} está fuera de su horario (${textoHorario(g.horario)}).\n\nPara abrir hay que quitar el horario automático. Podrás volver a ponerlo con un clic.`, { aceptar: 'Quitar horario y abrir' })) return;
      return quitar(g);
    }
    if (vivosDe(g) > 0) { await escribir(g, { apartados: conCierre(g.apartados, Date.now() + MARGEN_MS) }); return; }
    await cerrarDelTodo(g);
  }
  function recordar(g) { try { if (g.horario) localStorage.setItem(CLAVE(g.id), JSON.stringify(g.horario)); } catch (e) { /* modo privado */ } }
  async function quitar(g) { recordar(g); await escribir(g, { horario: null }); }
  async function guardar(f) {
    const g = st.grupos.get(f.dataset.horaG); if (!g) return false; const m = f.querySelector('.pn-msg'); const fd = new FormData(f);
    const min = (v) => { const [h, x] = String(v || '').split(':').map(Number); return h * 60 + (x || 0); };
    const h = { dias: fd.getAll('dia').map(Number), desde: min(fd.get('desde')), hasta: min(fd.get('hasta')), offset: offsetLocal() };
    const mal = !h.dias.length ? 'Marca al menos un día.' : !(h.desde < h.hasta) ? 'La hora de abrir tiene que ser anterior a la de cerrar.' : '';
    if (mal) { m.textContent = mal; m.className = 'pn-msg ko'; return false; }
    try { await escribir(g, { horario: h }); return true; } catch (e) { m.textContent = 'No se ha podido guardar (' + (e?.code || 'error') + ').'; m.className = 'pn-msg ko'; return false; }
  }
  return { html, estado, alternar, quitar, guardar, revisar };
}
