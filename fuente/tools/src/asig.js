// Página única de cada asignatura (#asig/<id>/<pestaña>), igual se llegue desde el «Curso» o desde
// la Biblioteca. Una sola barra de pestañas, como Classroom:
//   Organización (solo profesor) · Trabajo de clase · Tablón (del alumno) · Simuladores · Actividades de clase
// Sin Firebase (modo código de clase) no hay aula: Programa · Simuladores · Actividades de clase.
// (18/12/2026: la pestaña «Laboratorio» se llama «Simuladores»; su id sigue siendo «laboratorio».)
import { APARTADOS } from './subjects.js';
import { asignatura } from './lms/biblioteca.js';
import { programaHTML } from './lms/vistas-biblio.js';
import { actividadesDe, enlaceActividad, enlaceExamen } from './act/registro.js';
import { ic } from './ui/iconos.js';
import { repasoLibroHTML } from './act/repaso-libro.js';
import { sinTokens } from './circ/guiadas.js';
import { claveLab, claveAct, abiertoParaMi, barraGrupoHTML, candadoHTML, cerradoParaGrupo, esAlumno } from './ui/candados-labs.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const portal = () => window.PORTAL || null;
export const PROFESOR = 'Pablo';

// Laboratorios 3D de cada asignatura (registro: APARTADOS en subjects.js). Para añadir uno, se añade allí.
export const laboratoriosDe = (asig) => (APARTADOS[asig] || []).map((a) => ({ ...a, href: a.enlace || `#${asig}/${a.id}` }));

// v5 · Con las secciones activadas (EEE y Proyecto por defecto): Avisos · Teoría · Ejercicios y tareas ·
// Test · Exámenes · Simuladores (+ Gestión del profesor). Cada pestaña: [id, icono, nombre, contador].
export const conSecciones = (id) => !!(id && portal()?.aula?.activa?.() && portal()?.aula?.secciones?.(id));
export function pestañas(id) {
  const P = portal(); const aula = !!P?.aula?.activa?.(); const prof = !!P?.esProfesor;
  if (!aula) return [['programa', '🗂', 'Programa'], ['laboratorio', '🔬', 'Simuladores'], ['actividades', '🧩', 'Actividades de clase']];
  const S = id ? P.aula.secciones?.(id) : null;
  if (S) {
    const n = P.aula.contadores?.(id) || {};
    const T = S.filter((s) => s.visible).map((s) => [s.id, ic(s.icono), s.nombre, n[s.id] || 0]);
    if (prof) T.push(['gestion', ic('settings'), 'Gestión', 0]);
    return T;
  }
  return [['trabajo', '📚', 'Trabajo de clase'], ['tablon', '📣', prof ? 'Tablón del alumno' : 'Tablón'], ['laboratorio', '🔬', 'Simuladores'], ['actividades', '🧩', 'Actividades de clase']];
}
export const pestañaPorDefecto = (id) => {
  const P = portal(); if (!P?.aula?.activa?.()) return 'programa';
  if (conSecciones(id)) return P.esProfesor ? 'gestion' : (pestañas(id)[0]?.[0] || 'avisos');
  return P.esProfesor ? 'trabajo' : 'tablon';
};
// Pestaña pedida (puede ser una antigua: trabajo, tablon, actividades…) → la que toca ahora
export function pestañaValida(id, t) {
  const P = portal(); const T = pestañas(id).map((x) => x[0]);
  if (T.includes(t)) return t;
  if (conSecciones(id)) { const v = P.aula.vistaNueva?.(id, t); if (v && T.includes(v)) return v; }
  return null;
}
const badge = (n) => `<span class="as-n" ${n ? '' : 'hidden'} aria-label="${n} pendiente${n === 1 ? '' : 's'}">${n || ''}</span>`;
const TAB_CORTO = { 'Ejercicios en clase': 'Ejercicios', 'Ejercicios y tareas': 'Ejercicios', 'Trabajo de clase': 'Trabajo', 'Actividades de clase': 'Actividades', 'Tablón del alumno': 'Tablón', 'Laboratorio': 'Labs', 'Simuladores': 'Simuladores', 'Programa': 'Programa', 'Gestión': 'Gestión', 'Avisos': 'Avisos', 'Teoría': 'Teoría', 'Tareas': 'Tareas', 'Test': 'Test', 'Exámenes': 'Exámenes', 'Tablón': 'Tablón' };
const tabCorto = (t) => TAB_CORTO[t] || t;
export const tabHTML = (id, [k, icono, t, n], on, { barra = false } = {}) => barra
  ? `<a id="asb-${k}" href="#asig/${esc(id)}/${k}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}><span aria-hidden="true">${icono}</span> <span class="as-tt">${esc(t)}</span><span class="as-tc">${esc(tabCorto(t))}</span>${n != null ? badge(n) : ''}</a>`
  : `<a role="tab" id="tab-${k}" href="#asig/${esc(id)}/${k}" aria-selected="${on}" aria-controls="asPanel" tabindex="${on ? 0 : -1}" class="${on ? 'on' : ''}"><span class="as-ti" aria-hidden="true">${icono}</span> <span class="as-tt">${esc(t)}</span><span class="as-tc">${esc(tabCorto(t))}</span>${n != null ? badge(n) : ''}</a>`;

/** Deja la pestaña activa visible y esconde cualquier sílaba suelta en el borde. */
export function alinearPestanaActiva(root = document) {
  const mover = (nav) => {
    if (!nav) return;
    const on = nav.querySelector('a.on, a[aria-current="page"], a[aria-selected="true"]');
    if (on) {
      const max = Math.max(0, nav.scrollWidth - nav.clientWidth);
      // Coloca la pestaña activa al final visible, con un pequeño margen.
      const dest = on.offsetLeft + on.offsetWidth - nav.clientWidth + 12;
      nav.scrollLeft = Math.max(0, Math.min(max, dest));
    }
    // Si el primer ítem visible está a medias, avanza hasta ocultarlo del todo.
    for (let i = 0; i < 6; i++) {
      const links = [...nav.querySelectorAll('a')];
      const parcial = links.find((el) => {
        const left = el.offsetLeft - nav.scrollLeft;
        return left < -2 && left + el.offsetWidth > 8;
      });
      if (!parcial) break;
      nav.scrollLeft = parcial.offsetLeft + parcial.offsetWidth + 2;
    }
  };
  const go = () => {
    const r = root && root.querySelector ? root : document;
    mover(r.querySelector('.as-tabs.as-secs') || document.querySelector('.as-tabs.as-secs'));
    mover(r.querySelector('.asb-tabs') || document.querySelector('.asb-tabs'));
  };
  go();
  requestAnimationFrame(go);
}

export function refrescarContadores(id) {
  if (!conSecciones(id)) return;
  for (const [k, , , n] of pestañas(id)) for (const sel of ['#tab-' + k, '#asb-' + k]) { const b = document.querySelector(sel + ' .as-n'); if (b) { b.textContent = n || ''; b.hidden = !n; b.setAttribute('aria-label', `${n} pendiente${n === 1 ? '' : 's'}`); } }
}

export function asigHTML(id, tab, { cabecera, chip, enCurso = true }) {
  const a = asignatura(id); const P = portal(); const prof = !!P?.esProfesor; const ses = window.PORTAL_SESION;
  const T = pestañas(id); const nombreTab = T.find((t) => t[0] === tab)?.[2] || '';
  const origen = prof && !enCurso ? '<a href="#biblioteca">Biblioteca</a>' : '<a href="#asignaturas">Curso</a>';
  const crumbs = `<nav class="crumbs static" aria-label="Estás en"><div><a href="#inicio">Inicio</a> › ${origen} › <a href="#asig/${esc(id)}">${esc(a.corto)}</a> › <span aria-current="page">${esc(nombreTab)}</span></div><div class="prof">${chip}</div></nav>`;
  // Grupo (la clase, p. ej. 2º CFGB) ≠ Asignatura (EEE): la línea de abajo siempre dice «Grupo» y la de arriba «Asignatura»
  const gruposAs = prof && enCurso ? (P?.aula?.gruposConAsignatura?.(id) || []).map((g) => g.nombre).filter(Boolean) : [];
  const quien = prof ? `Profesor: <b>${PROFESOR}</b>${gruposAs.length ? ` · ${gruposAs.length === 1 ? 'Grupo' : 'Grupos'}: <b>${gruposAs.map(esc).join(', ')}</b>` : ''}${enCurso ? '' : ` · <span class="as-fuera">No está en el Curso de este año (vista de la Biblioteca)</span> <button type="button" class="btn small" data-cur="añadir" data-asig="${esc(id)}">➕ Añadir al curso</button><span class="cur-msg muted small" aria-live="polite"></span>`}` : ses?.grupo ? `Grupo: <b>${esc(ses.grupoNombre || ses.grupo)}</b> · nº ${String(ses.numero).padStart(2, '0')} · Profesor: <b>${PROFESOR}</b>` : `Profesor: <b>${PROFESOR}</b>`;
  return `${cabecera}${crumbs}
  <div class="as-hero" style="--c:${a.color}"><div class="as-hero-in">${a.foto ? `<img class="as-foto" src="${a.foto}" alt="" decoding="async">` : `<span class="as-ic" aria-hidden="true">${a.icon}</span>`}<div><div class="as-cod">Asignatura · ${esc(a.curso)}${a.codigo ? ' · Módulo ' + esc(a.codigo) : ''}</div><h1>${esc(a.nombre)}</h1><div class="as-quien">${quien}</div></div></div>
    <nav class="as-tabs${conSecciones(id) ? ' as-secs' : ''}" role="tablist" aria-label="Secciones de la asignatura">${T.map((x) => tabHTML(id, x, x[0] === tab)).join('')}</nav></div>
  <section id="asPanel" class="as-panel" role="tabpanel" aria-labelledby="tab-${esc(tab)}" tabindex="-1">${panelEstatico(id, tab)}</section>`;
}
function panelEstatico(id, tab) {
  const a = asignatura(id);
  if (conSecciones(id)) {
    // Secciones: el contenido lo pinta el aula (#asTrabajo). Laboratorio añade los laboratorios, las actividades 3D
    // (desde el 30/11/2026; antes iban en Ejercicios en clase) y el repaso del libro; Gestión, la programación.
    const rep = repasoLibroHTML(id);
    const extra = tab === 'clase' && actividadesDe(id).length ? `<p class="as-mov muted small">${ic('flask-conical')} Las actividades 3D (maletín, cables…) están ahora en <a href="#asig/${esc(id)}/laboratorio">Simuladores</a>.</p>`
      : tab === 'laboratorio' ? `${rep ? `<section class="as-sec" id="asRepaso"><h2 class="as-h2">${ic('book-open-check')} Repaso del libro · Temas 1 y 2</h2>${rep}</section>` : ''}`
      : tab === 'gestion' && portal()?.esProfesor ? `<section class="as-sec"><h2 class="as-h2">${ic('folder-open')} Programación de la asignatura</h2><p class="muted small">${esc(a.desc)} Estructura de la biblioteca${a.semilla?.cursoEscolar ? ' (' + esc(a.semilla.cursoEscolar) + ')' : ''}: sirve de plan del curso y se importa al aula.</p>${programaHTML(a, { completo: true, abierto: false })}</section>` : '';
    return `<div class="as-wrap"><div id="asTrabajo" class="cl"></div>${extra}</div>`;
  }
  if (tab === 'programa') return `<div class="as-wrap"><p class="muted">${esc(a.desc)}</p>${programaHTML(a, { completo: false, abierto: true })}</div>`;
  if (tab === 'trabajo' && portal()?.esProfesor && portal()?.aula?.activa?.()) return `<div class="as-wrap"><div id="asTrabajo" class="cl"></div><section class="as-sec"><h2 class="as-h2">🗂 Programación de la asignatura</h2><p class="muted small">${esc(a.desc)} Estructura de la biblioteca (tal y como estaba en Classroom${a.semilla?.cursoEscolar ? ', ' + esc(a.semilla.cursoEscolar) : ''}): sirve de plan del curso y se importa al Trabajo de clase.</p>${programaHTML(a, { completo: true, abierto: false })}</section></div>`;
  if (tab === 'trabajo' || tab === 'tablon') return `<div class="as-wrap"><div id="asTrabajo" class="cl"></div></div>`;
  if (tab === 'laboratorio') { const rep = repasoLibroHTML(id); return `<div class="as-wrap">${laboratorioHTML(id)}${rep ? `<section class="as-sec" id="asRepaso"><h2 class="as-h2">${ic('book-open-check')} Repaso del libro · Temas 1 y 2</h2>${rep}</section>` : ''}</div>`; }
  if (tab === 'actividades') return `<div class="as-wrap">${actividadesHTML(id)}</div>`;
  return '';
}
// Simuladores (con secciones): los laboratorios 3D y las actividades 3D van juntos en una sola categoría (18/12/2026; antes eran
// «Laboratorios 3D» y «Actividades 3D»). Los pinta el aula en la columna derecha de «Simuladores», junto a la etiqueta de los
// temas y encima de ellos (aula-clase.js, window.PORTAL_LAB3D). Solo cambia la presentación: tarjetas, candados y tareas, igual.
export function lab3dHTML(id) {
  const hayActs = actividadesDe(id).length > 0;
  return `<section class="as-sec" id="asLab3d"><h2 class="as-h2">${ic('flask-conical')} Simuladores</h2>${laboratorioHTML(id, { conActividades: hayActs })}${hayActs ? actividadesHTML(id, { sola: false }) : ''}</section>`;
}
if (typeof window !== 'undefined') window.PORTAL_LAB3D = lab3dHTML;
function laboratorioHTML(id, { conActividades = false } = {}) {
  const apartadoOk = (k) => { if (id !== 'eee') return true; /* la lista de apartados del grupo solo elige laboratorios de EEE */ const s = window.PORTAL_SESION; const L = sinTokens(s?.apartados); return !s || !Array.isArray(s.apartados) || !L.length || L.includes(k); };
  const L = laboratoriosDe(id).filter((x) => apartadoOk(x.parte || x.id));
  if (!L.length && conActividades) return portal()?.esProfesor ? barraGrupoHTML(id) : '';
  if (!L.length) return `<div class="as-vacio"><div class="as-vacio-ic" aria-hidden="true">🔬</div><h2>Próximamente</h2><p>Todavía no hay simuladores de ${esc(asignatura(id).corto)}. Irán apareciendo aquí: cada laboratorio nuevo se añade a la lista y sale solo en esta pestaña.</p></div>`;
  const prof = !!portal()?.esProfesor;
  const tarjeta = (x) => {
    if (!x.active) return `<div class="ap-card off"><div class="ap-ic" aria-hidden="true">${x.icon}</div><h3>${esc(x.nombre)}</h3><p>Próximamente</p></div>`;
    const ma = /\/actividades\/([\w-]+)$/.exec(x.enlace || ''); const k = ma ? claveAct(id, ma[1]) : claveLab(id, x.id); const cerr = !abiertoParaMi(k); // una tarjeta que enlaza a una actividad usa el candado de la actividad
    const img = x.foto ? `<div class="ap-foto"><img src="${x.foto}" alt="" loading="lazy" decoding="async"></div>` : `<div class="ap-ic" aria-hidden="true">${x.lucide ? ic(x.lucide) : x.icon}</div>`;
    const tags = `<div class="ap-tags">${(x.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>`;
    if (cerr) return `<div class="ap-card cerrada${x.foto ? ' con-foto' : ''}" style="--ap:${x.color}" role="button" tabindex="0" data-lccerrado aria-disabled="true" aria-label="${esc(x.nombre)}: cerrado, lo abrirá tu profesor">${img}<h3>${esc(x.nombre)}</h3><p>${esc(x.desc)}</p>${tags}<span class="ap-go lc-cerr">${ic('lock')} Cerrado: lo abrirá tu profesor</span></div>`;
    const cand = prof ? candadoHTML(id, k, x.nombre) : '';
    const marca = prof && cerradoParaGrupo(id, k) ? `<span class="ap-go lc-cerr">${ic('lock')} Cerrado para el grupo elegido</span>` : '<span class="ap-go">Entrar →</span>';
    return `<a class="ap-card${x.foto ? ' con-foto' : ''}${cand ? ' lc-con' : ''}" style="--ap:${x.color}" href="${x.href}">${cand}${img}<h3>${esc(x.nombre)}</h3><p>${esc(x.desc)}</p>${tags}${marca}</a>`;
  };
  return `<p class="muted as-intro">${conActividades ? 'Simuladores y actividades en 3D para montar, programar, simular y comprobar.' : 'Laboratorios para montar, programar, simular y comprobar.'} Las prácticas guiadas se entregan desde el propio laboratorio y la nota llega al cuaderno.</p>
  ${prof ? barraGrupoHTML(id) : ''}${esAlumno() && L.some((x) => x.active && !abiertoParaMi(claveLab(id, x.id))) ? `<p class="cx-bloq-aviso">${ic('lock')} Tu profesor abre los laboratorios cuando toca. Los que tienen candado todavía están cerrados.</p>` : ''}
  <div class="ap-grid">${L.map(tarjeta).join('')}</div>`;
}
// Examen de la actividad (además de la tarea): el profesor lo asigna (nace cerrado) y lo abre o cierra con el candado
function examenCardHTML(x, P, prof) {
  const url = enlaceExamen(x);
  if (prof) {
    const E = P?.aula?.examenActividad?.(url); const activa = P?.aula?.activa?.();
    const nI = E?.intentos || 1; const est = E ? (E.publicado ? `Examen abierto: los alumnos pueden hacerlo (${nI === 1 ? 'un intento' : nI + ' oportunidades'})${E.cierre ? `. Se cierra a las ${new Date(E.cierre).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : ''}.` : 'Examen cerrado: los alumnos no pueden entrar.') : 'Primero la tarea (práctica con ayudas); después, el examen: sin ayudas, un intento y con tiempo.';
    return `<div class="ac-ex"><div class="ac-ex-t">${ic('clipboard-check')} <b>Modo examen</b> <small>${esc(est)}</small></div><div class="ac-card-acts">
      <a class="btn" href="${url}">${ic('eye')} Probar el examen</a>
      ${activa && !E ? `<button class="btn" data-asignarex="${esc(x.id)}">${ic('clipboard-check')} Asignar como examen</button>` : ''}
      ${E ? `<button class="btn ac-cand ${E.publicado ? 'ab' : 'ce'}" data-exlock="${esc(E.id)}" aria-pressed="${!E.publicado}" title="${E.publicado ? 'Pulsa para cerrar el examen' : 'Pulsa para abrir el examen'}">${ic(E.publicado ? 'lock-open' : 'lock')} ${E.publicado ? 'Cerrar examen' : 'Abrir examen'}</button><label class="btn ac-tiempo">${ic('timer')} <select data-extiempo="${esc(E.id)}" aria-label="Tiempo del examen"><option value="">${E.publicado ? 'Cerrar solo en…' : 'Abrir con tiempo…'}</option>${[10, 15, 20, 30, 40, 50, 55, 60, 90, 120].map((m) => `<option value="${m}">${m} minutos</option>`).join('')}</select></label><a class="btn" href="#trabajo/${esc(E.id)}">${ic('clipboard-list')} Resultados</a><button class="btn" data-exintentos="${esc(E.id)}" title="Cuántas veces puede hacer el examen cada alumno">${ic('rotate-ccw')} Oportunidades: ${nI}</button>` : ''}</div></div>`;
  }
  const a = P?.aula?.asignacionActividad?.(url); const I = a?.intentos; const quedan = I ? I.quedan : a && !a.entregado ? 1 : 0;
  const nota = a?.nota != null ? ` · nota ${esc(String(a.nota).replace('.', ','))}` : '';
  const est = !a ? `${ic('lock')} Examen cerrado: tu profesor lo abrirá cuando toque.`
    : a.entregado && !quedan ? `${ic('circle-check')} Examen entregado${nota}.`
    : !a.entregado && I && I.usados > 0 && !quedan ? `${ic('triangle-exclamation-point')} Examen sin entregar (se cerró a mitad): pide otra oportunidad a tu profesor.`
    : a.entregado ? `${ic('circle-check')} Examen entregado${nota} · te ${quedan === 1 ? 'queda 1 oportunidad' : 'quedan ' + quedan + ' oportunidades'}.`
    : `${ic('lock-open')} Examen abierto: ${I && I.max > 1 ? I.max + ' oportunidades' : 'un solo intento'}, sin ayudas.`;
  return `<div class="ac-ex"><div class="ac-ex-t">${ic('clipboard-check')} <b>Examen</b> <small>${est}</small></div>${a && quedan > 0 ? `<div class="ac-card-acts"><a class="btn primary" href="${url}">${ic('play')} Hacer el examen</a></div>` : ''}</div>`;
}
function actividadesHTML(id, { sola = true } = {}) {
  const L = actividadesDe(id); const P = portal(); const prof = !!P?.esProfesor;
  if (!L.length) return `<div class="as-vacio"><div class="as-vacio-ic" aria-hidden="true">🧩</div><h2>Próximamente</h2><p>Todavía no hay actividades interactivas de ${esc(asignatura(id).corto)}. Cada actividad nueva aparecerá aquí y se podrá asignar como tarea.</p></div>`;
  // Dentro de «Simuladores» (sola = false) no repite la barra del grupo ni la introducción: van seguidas de los laboratorios
  return `${sola && prof ? barraGrupoHTML(id) : ''}${sola ? `<p class="muted as-intro">Actividades dinámicas en 3D a partir del contenido de clase. Se pueden practicar libremente; ${prof ? 'si las <b>asignas como tarea</b>, el resultado de cada alumno llega al cuaderno de calificaciones.' : 'si tu profesor la ha puesto como tarea, al terminar podrás entregar el resultado.'}</p>` : ''}
  <div class="ac-grid">${L.map((x) => { const est = P?.aula?.actividadEstado?.(enlaceActividad(x)) || (x.escape && !prof ? `${ic('lock')} Sin asignar: tu profesor la abrirá cuando toque. Tu avance, si lo tienes, está guardado.` : null); return `<article class="ac-card${x.foto ? ' con-foto' : ''}" style="--ap:${x.color}" data-act="${esc(x.id)}">${x.foto ? `<div class="ap-foto"><img src="${x.foto}" alt="" loading="lazy" decoding="async"></div>` : `<div class="ap-ic" aria-hidden="true">${x.icon}</div>`}<div class="ac-card-b"><h3>${esc(x.titulo)}</h3><p>${esc(x.desc)}</p>
    <div class="ap-tags"><span>${esc(x.tipo)}</span><span>${x.escape ? '5 escenas' : x.rondas.length + ' preguntas'}</span><span>${esc(x.tema)}</span></div>${est ? `<div class="ac-est">${est}</div>` : ''}
    <div class="ac-card-acts">${abiertoParaMi(claveAct(id, x.id)) ? `<a class="btn primary" href="${enlaceActividad(x)}">▶ ${prof ? 'Probar' : x.escape && !P?.aula?.asignacionActividad?.(enlaceActividad(x)) ? 'Ver mi avance' : 'Hacer la actividad'}</a>` : `<button type="button" class="btn lc-cerrado" data-lccerrado aria-disabled="true">${ic('lock')} Cerrada: la abrirá tu profesor</button>`}${prof ? candadoHTML(id, claveAct(id, x.id), x.titulo, true) : ''}${prof && P?.aula?.activa?.() ? `<button class="btn" data-asignar="${esc(x.id)}">📌 Asignar como tarea</button>` : ''}</div>${x.examen ? examenCardHTML(x, P, prof) : ''}</div></article>`; }).join('')}</div>`;
}
