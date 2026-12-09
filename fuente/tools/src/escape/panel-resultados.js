// Panel del profesor · «Tarea» y «Resultados» del escape room. Se engancha al PanelEscape con montarResultados(panel).
//  · Tarea: ¿está asignada como tarea (la puerta de los alumnos)? + interruptor para los alumnos que ya empezaron.
//  · Resultados «como un examen»: por alumno y escena, con ficha y hoja de grupo para «Guardar como PDF» y CSV.
// Todo es lectura de lo ya guardado: solo escribe el interruptor (token en «apartados» del grupo, como las sesiones).
import { ic } from '../ui/iconos.js';
import { alternarCerrada } from '../circ/guiadas.js';
import * as M from './motor.js';
import { URL_ESCAPE, CLAVE_SIN_TAREA, continuarSinTarea, tieneAvance } from './acceso.js';
import { resultadoAlumno, hojaGrupo, hojaAlumno, csvGrupo } from './resultados.js';
import { abrirInforme } from './final/informe.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ms = (f) => (f?.toMillis ? f.toMillis() : +f || null);
const TITULO = 'Escape room: Rumbo al empleo';

export function montarResultados(panel) {
  const raiz = panel.el?.querySelector('.escp'); if (!raiz) return;
  const asig = document.createElement('section'); asig.className = 'esc-caja'; asig.id = 'escpAsig'; raiz.insertBefore(asig, raiz.firstChild);
  const res = document.createElement('section'); res.className = 'esc-caja'; res.id = 'escpRes'; raiz.appendChild(res);
  const grupo = () => panel.G?.find((g) => g.id === panel.grupo) || null;
  const resultado = (f) => {
    const fechas = {}; for (const e of M.ESCENAS) { const d = panel.st?.abre?.get(`${f.al}_${e}`); if (d) fechas[e] = ms(d.fecha) || null; }
    return resultadoAlumno({ s: f.s, C: panel.C, n: f.n, abiertas: f.abiertas, fechas, rubrica: panel._fin?.rub?.get(f.al) || null });
  };
  const nota = (v) => (v == null ? '—' : String(Math.round(v * 100) / 100).replace('.', ','));
  function pintar() {
    if (!panel.el || !asig.isConnected) return;
    const F = panel.st ? panel.filas().sort((a, b) => a.n - b.n) : [];
    const A = panel.P?.aula; const it = A?.examenActividad?.(URL_ESCAPE); const g = grupo();
    const cont = continuarSinTarea(g?.apartados); const conAvance = F.filter((f) => tieneAvance(f.s, null)).length;
    const estado = !it ? `<span class="esc-est mal">${ic('lock')} Sin asignar: ningún alumno puede empezar</span>`
      : it.publicado ? `<span class="esc-est ok">${ic('circle-check')} Asignada y publicada</span>` : `<span class="esc-est esp">${ic('clock')} Asignada como borrador: publícala para que puedan entrar</span>`;
    asig.innerHTML = `<div class="escp-cab"><h3>${ic('clipboard-check')} Tarea</h3>${estado}${!it && A?.activa?.() ? `<button type="button" class="esc-b pri" data-r="asignar">${ic('pin')} Asignar como tarea</button>` : ''}${it ? `<a class="esc-b" href="#trabajo/${esc(it.id)}">${ic('clipboard-list')} Ver la tarea</a>` : ''}</div>
      ${!it || !it.publicado ? `<ol class="escp-pasos"><li>Pulsa <b>«Asignar como tarea»</b>${it ? ' (o abre la tarea y publícala)' : ''}.</li><li>En la ventana que se abre, marca el grupo en <b>«Para»</b> y deja <b>«Publicar ahora»</b>.</li><li>Pulsa <b>«Guardar»</b>. Desde ese momento los alumnos entran y los que ya empezaron siguen donde lo dejaron.</li></ol>` : ''}
      <p class="esc-muted">Los alumnos solo entran al escape room cuando está asignado como tarea y publicado. ${conAvance ? `<b>${conAvance}</b> ${conAvance === 1 ? 'alumno ya tiene' : 'alumnos ya tienen'} avance guardado: se conserva siempre y lo ves aquí.` : 'Nadie tiene avance guardado todavía.'}</p>
      ${g ? `<div class="escp-ses"><li style="list-style:none"><span>${ic(cont ? 'lock-open' : 'lock')} Los que ya empezaron <b>pueden continuar sin la tarea</b></span><button type="button" class="esc-b ${cont ? '' : 'pri'}" role="switch" aria-checked="${cont}" data-r="sintarea:${cont ? 'no' : 'si'}">${cont ? 'Congelar el avance' : 'Dejar continuar'}</button></li></div><p class="esc-muted" id="escpAsigMsg">${cont ? 'Ahora pueden seguir jugando aunque no esté asignada.' : 'Ahora ven su avance guardado pero no pueden seguir hasta que la asignes.'}</p>` : ''}`;
    res.innerHTML = `<div class="escp-cab"><h3>${ic('list-checks')} Resultados</h3><button type="button" class="esc-b" data-r="pdfGrupo" ${F.length ? '' : 'disabled'}>${ic('printer')} Resultados del grupo (PDF)</button><button type="button" class="esc-b" data-r="csv" ${F.length ? '' : 'disabled'}>${ic('download')} CSV</button></div>
      ${F.length ? `<div class="esc-tabla-w"><table class="escp-t"><thead><tr><th>Nº</th><th>Escenas</th><th>Fallos</th><th>Min.</th><th>Avisos</th><th>Nota</th><th></th></tr></thead><tbody>${F.map((f) => { const r = resultado(f); return `<tr><td><b>${String(f.n).padStart(2, '0')}</b></td><td>${r.superadas}/5</td><td>${r.fallos}</td><td>${r.minTotal ?? '—'}</td><td>${r.avisos || ''}</td><td><b>${nota(r.nota)}</b></td><td><button type="button" class="esc-b" data-r="ficha:${esc(f.al)}" aria-label="Ficha del nº ${f.n} en PDF">${ic('printer')} Ficha</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="esc-muted">Todavía no hay datos de este grupo.</p>'}
      <p class="esc-muted">Nada de esto cambia los datos de los alumnos. Para calificar: en <b>«Final»</b> pulsa <b>«Rúbrica»</b> del alumno, puntúa los criterios, <b>«Guardar rúbrica»</b> y <b>«Pasar al cuaderno»</b> (si ya hay nota en el cuaderno no la cambia). El avance de cada alumno también sale como entrega en el <a href="#panel/notas">cuaderno</a>, en la columna de esta tarea.</p>`;
  }
  async function clic(e) {
    const b = e.target.closest('[data-r]'); if (!b || !raiz.contains(b)) return; const [k, v] = b.dataset.r.split(':');
    const F = panel.filas().map((f) => ({ f, r: resultado(f) })); const nombre = grupo()?.nombre || '';
    try {
      if (k === 'asignar') { panel.P?.aula?.asignarActividad?.({ asig: 'proy2', titulo: TITULO, texto: 'Escape room individual en 5 escenas. Abre la actividad y avanza escena a escena; el guardián (tu profesor) abre cada puerta.', enlace: URL_ESCAPE, tituloEnlace: `${TITULO} (actividad 3D)` }); return; }
      if (k === 'pdfGrupo') return void abrirInforme(hojaGrupo(F.map((x) => x.r), { grupo: nombre }));
      if (k === 'ficha') { const x = F.find((y) => y.f.al === v); if (!x) return; const txt = M.resumenTexto(panel.C, x.f.s, x.f.abiertas, (q) => (M.sospecha(q.r, q.t).aviso ? ' [posible texto no escrito aquí]' : '')); return void abrirInforme(hojaAlumno(x.r, txt, { grupo: nombre })); }
      if (k === 'csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csvGrupo(F.map((x) => x.r))], { type: 'text/csv;charset=utf-8' })); a.download = 'escape-room-resultados.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return; }
      if (k === 'sintarea') {
        const g = grupo(); if (!g || !panel.P?.circ?.guardarApartados) return; b.disabled = true;
        const nuevo = alternarCerrada(g.apartados, CLAVE_SIN_TAREA, v !== 'si'); await panel.P.circ.guardarApartados(g.id, nuevo); g.apartados = nuevo.slice(); pintar();
      }
    } catch (er) { alert('No se ha podido hacer: ' + (er?.code || er?.message || er)); b.disabled = false; }
  }
  // la rúbrica llega después (la escucha el panel «Final»): cuando cambie, se repinta la columna de nota
  if (panel._fin) { let rub = panel._fin.rub; Object.defineProperty(panel._fin, 'rub', { configurable: true, get: () => rub, set: (v) => { rub = v; pintar(); } }); }
  asig.addEventListener('click', clic); res.addEventListener('click', clic);
  const tabla0 = panel.tabla.bind(panel); panel.tabla = () => { tabla0(); pintar(); };
  // la tarea puede asignarse, publicarse o cerrarse mientras el panel está abierto: se repinta cuando el aula avisa
  const alAula = () => pintar(); window.addEventListener('portal-aula', alAula);
  const destr0 = panel.destruir.bind(panel); panel.destruir = () => { window.removeEventListener('portal-aula', alAula); asig.remove(); res.remove(); destr0(); };
  pintar();
}
