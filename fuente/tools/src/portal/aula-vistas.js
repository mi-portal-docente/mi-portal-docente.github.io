// Página de cada elemento del aula (#trabajo/<id>): material, tarea con entrega, actividad de clase,
// examen con ventana y tiempo límite. (El «Trabajo de clase» y el tablón están en aula-clase.js.)
// Sirven al alumno (con su grupo + nº + PIN) y al profesor (vista previa).
import { carasHTML } from './caras-ui.js';
import { seccionesActivas } from '../lms/secciones.js';
import { doc, setDoc, updateDoc, getDoc, getDocFromServer, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { cierreExamen, examenVencido, resumenIntentos, datosAlEmpezar, datosAlEntregar, entregasExamen } from '../act/intentos.js';
import { esc } from './util.js';
import { ic } from './ico.js';
import { asignatura, TIPOS } from '../lms/biblioteca.js';
import { fmtNota, barajar, semilla, versionAlumno, leeEnlaces, urlSegura, idTrabajo, TIPOS_ENTREGA, corregirExamen, tipoAdjunto } from '../lms/modelo.js';
import { preguntaHTML, leerRespuesta, enlazarPreguntas, solucionTexto, nombreTipoPregunta, marcarCorreccion } from './examen-ui.js';
import { crearModoExamen } from './modo-examen.js';
import { montarPruebaProfe } from './prueba-profe.js';
import { crearReloj } from './reloj-examen.js';
import { crearControl, claveLocal, mezclarRespuestas, leerLocal, borrarLocal, textoEstado, conTiempo, cierrePorEntrega, TEXTO_ERROR, TEXTO_ENTREGA_KO } from './guardado-examen.js';
import { txtEl, imgEl } from '../lms/preguntas.js';
import { svgComponente } from './colores-ui.js';
import { montarExplicacion } from './explicacion-ui.js';
import { montarPiac } from './piac-ui.js';
import { montarInteractiva } from './interactiva-ui.js';
import { montarEntrega } from './entrega-ui.js';
import { crearEditorDoc } from './doc-editor.js';
import { crearEditorHoja } from './hoja-ui.js';
import { crearEditorDespacho } from './despacho-ui.js';
import { estadoTrabajo, ESTADOS_TRABAJO } from '../lms/entrega.js';
import { confirmar } from './dialogo.js';
import { rubricaAlumnoHTML, notaAlumnoHTML } from './rubrica-ui.js';
import { ES_ARCHIVO, ICONO_ARCHIVO, tipoDeArchivo, instalarVisor } from './archivos.js';

// Motores con vista propia en la página del elemento. Los laboratorios que viven en app.js se
// registran en window.PORTAL_MOTORES[tipo] = (nodo, item, opciones) => ({ actualizar }).
const MOTORES_UI = { explicacion: montarExplicacion, piac: montarPiac, interactiva: montarInteractiva };
const montadorDe = (tipo) => MOTORES_UI[tipo] || window.PORTAL_MOTORES?.[tipo] || null;

const fFecha = (t) => (t ? new Date(t).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const pad = (n) => String(n).padStart(2, '0');
export function textoHTML(t) {
  let h = esc(t || '');
  h = h.replace(/\*\*([^*\n]{1,200})\*\*/g, '<b>$1</b>');
  h = h.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  return h.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}
export const nombreUnidad = (asig, uid) => (uid === 'general' ? 'General' : asignatura(asig)?.unidades.find((u) => u.id === uid)?.titulo || uid);
const ordenUnidad = (asig, uid) => { const i = asignatura(asig)?.unidades.findIndex((u) => u.id === uid); return i == null || i < 0 ? 999 : i; };
export function ordenarItems(L) {
  return L.sort((a, b) => ordenUnidad(a.asig, a.unidad) - ordenUnidad(b.asig, b.unidad) || (a.orden || 0) - (b.orden || 0) || a.titulo.localeCompare(b.titulo, 'es', { numeric: true }));
}
const icono = (tipo) => TIPOS[tipo]?.icon || '📄';
const nombreTipo = (tipo) => TIPOS[tipo]?.nombre || tipo;
export function adjuntosHTML(L) {
  if (!L?.length) return '';
  return `<div class="cl-adjs">${L.map((e) => { const arch = ES_ARCHIVO.test(e.u); const t = arch ? (([ic_, tt]) => ({ ic: ic_, t: tt + (/\/descarga$/.test(e.u) ? ' · ver y descargar' : ' · solo ver') }))(ICONO_ARCHIVO[tipoDeArchivo(e.t)]) : tipoAdjunto(e.u); const interno = String(e.u).startsWith('#'); return `<a class="cl-adj-c" href="${esc(urlSegura(e.u))}" ${interno ? '' : 'target="_blank" rel="noopener noreferrer"'}${/\.(stl|glb|gltf)($|[?#])/i.test(e.u) ? ` data-v3d-url="${esc(urlSegura(e.u))}"` : ''}><span class="cl-adj-ic">${t.ic}</span><span><b>${esc(e.t || e.u)}</b><span class="au-small">${esc(t.t)}</span></span></a>`; }).join('')}</div>`;
}
const barraSup = (activa = 'asig') => `<header class="scr-top"><a href="#inicio" class="brand" title="Inicio"><span class="brand-n">SuperProfe<span class="brand-x"> Pablo</span></span></a><div class="scr-ttl">Aula virtual</div>${window.PORTAL?.navHTML ? window.PORTAL.navHTML(activa) : ''}<div class="au-chip">${window.PORTAL?.chipHTML ? window.PORTAL.chipHTML() : ''}</div></header>`;

export function crearVistas({ db, aula, rol, ses, uid }) {
  instalarVisor(db, rol === 'profesor');
  const st = aula.st;
  const al = ses ? `${ses.grupo}_${ses.numero}` : null;
  const ex = { id: null, examen: null, resp: {}, timer: null, reloj: null, guardado: 0, tGuardar: null, enviando: false, error: '' };
  let actual = null; // {el, tipo: 'lista'|'item', id}
  const prueba = { id: null, timer: null, reloj: null, P: [], K: {}, s: 0, fin: false };
  let motorM = null; // motor montado en la página del elemento
  let entM = null; // entrega (fase 9) montada en la página del elemento
  // Modo examen (pantalla completa + registro informativo de salidas). Solo alumno.
  const modo = rol === 'alumno' ? crearModoExamen({ db, ses, uid }) : null;

  // ---------------------------------------------------------------- estado de cada elemento (alumno)
  const sinExt = (it) => !!(it?.sinExternos || it?.examen?.sinExternos);
  // P4: la prueba sin elementos externos solo empieza a pantalla completa
  async function pantallaObligatoria(it, msgEl) {
    if (!sinExt(it)) { if (it?.examen?.pantallaCompleta) modo?.pedirPantalla(); return true; }
    // algunos navegadores dejan la petición sin responder: como mucho 2,5 s
    try { await Promise.race([modo.pedirPantalla(), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* abajo */ }
    if (document.fullscreenElement) return true;
    if (msgEl) { msgEl.textContent = 'Esta prueba solo se puede hacer a pantalla completa. Usa un ordenador y permite la pantalla completa.'; msgEl.className = 'au-msg ko'; }
    return false;
  }
  function ventana(it) { const e = it.examen || {}; return { desde: e.desde || 0, hasta: e.hasta || 0, limiteMin: e.limiteMin || null }; }
  function estado(it) {
    if (rol === 'profesor') return it.publicado ? ['pub', 'Publicado'] : ['borr', 'Borrador'];
    if (it.tipo === 'material') return ['mat', ''];
    const n = st.notas.get(it.id); const tr = st.trabajos.get(it.id); const now = Date.now();
    if (n && n.nota != null && !['borrador', 'devuelto'].includes(tr?.estado)) return ['nota', `Nota: ${fmtNota(n.nota)}`];
    if (it.tipo === 'examen') {
      if (tr?.estado === 'entregado') return ['ok', 'Entregado'];
      const v = ventana(it);
      if (tr?.estado === 'en_curso' && now <= v.hasta) return ['curso', 'En curso'];
      if (tr) return ['ok', 'Sin terminar'];
      if (now < v.desde) return ['prox', `Abre ${fFecha(v.desde)}`];
      if (now <= v.hasta) return ['abierto', 'Disponible ahora'];
      return ['cerr', 'Cerrado'];
    }
    const e = estadoTrabajo(tr, n);
    if (e === 'borrador') return ['curso', 'Borrador · sin entregar'];
    if (e === 'devuelto') return ['tarde', ESTADOS_TRABAJO.devuelto.t];
    if (tr) return ['ok', it.fechaEntrega && tr.fecha > it.fechaEntrega ? 'Entregado (con retraso)' : 'Entregado'];
    if (it.fechaEntrega && now > it.fechaEntrega) return ['tarde', 'Sin entregar · fuera de plazo'];
    return ['pend', it.fechaEntrega ? `Para el ${fFecha(it.fechaEntrega)}` : 'Pendiente'];
  }

  // ---------------------------------------------------------------- página de un elemento
  const rubricaHTML = (it, n) => rubricaAlumnoHTML(it, n);
  const notaHTML = (it) => notaAlumnoHTML(st.notas.get(it.id));
  function cabeceraItem(it) {
    const a = asignatura(it.asig);
    return `<div class="au-crumbs"><a href="#inicio">Inicio</a> › <a href="#asignaturas">Curso</a> › <a href="#asig/${esc(it.asig)}">${esc(a?.corto || it.asig)}</a> › <a href="#asig/${esc(it.asig)}/trabajo">Trabajo de clase</a> › <span aria-current="page">${esc(it.titulo)}</span></div>
      <div class="au-tipo">${icono(it.tipo)} ${esc(nombreTipo(it.tipo))} · ${esc(st.temas.get(it.tema)?.nombre || (it.unidad && !it.tema ? nombreUnidad(it.asig, it.unidad) : 'Sin tema'))}${it.puntos ? ` · ${esc(fmtNota(it.puntos))} puntos` : ''}</div><h2>${esc(it.titulo)}</h2>`;
  }
  function entregaHTML(it) {
    const tr = st.trabajos.get(it.id); const n = st.notas.get(it.id);
    const ta = (v) => esc(v || '');
    const act = it.tipo === 'actividad' && (it.enlaces || []).find((e) => (/^#asig\/[\w-]+\/actividades\/[\w-]+$/.test(e.u) || /^#[a-z0-9]{2,8}\/[a-z0-9-]{2,30}\/[\w-]{1,40}$/.test(e.u)));
    // Tareas, proyectos, prácticas… (fase 9): borrador, entregar, anular, devolver, imprimir y comentarios.
    if (it.tipo !== 'pregunta' && !act) return '<div id="auEntregaM" class="au-entrega"></div>';
    let h = '<h4>Tu entrega</h4>';
    if (tr) h += `<div class="au-ok">${ic('circle-check')} Entregado · ${esc(fFecha(tr.fecha))}${it.fechaEntrega && tr.fecha > it.fechaEntrega ? ' · <b>con retraso</b>' : ''}${tr.pendiente ? ' · enviando…' : ''}</div>`;
    if (n) return h + notaHTML(it) + (tr ? `<div class="au-mia">${textoHTML(tr.texto)}${(tr.enlaces || []).map((u) => `<div>${ic('link')} <a href="${esc(urlSegura(u))}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></div>`).join('')}</div>` : '');
    if (act) return h + `${tr ? `<div class="au-mia">${textoHTML(tr.texto)}</div>` : ''}<div class="au-acts"><a class="btn primary" href="${esc(act.u)}">${ic('play')} ${tr ? 'Repetir la actividad' : 'Hacer la actividad'}</a></div><p class="au-small">El resultado se entrega desde la propia actividad, al terminar. Puedes repetirla y volver a entregar hasta que el profesor la califique.</p>`;
    return h + `<form id="auEntrega" class="au-form" autocomplete="off">
      ${it.opciones?.length ? `<fieldset class="au-q"><legend>Elige una respuesta</legend>${it.opciones.map((o) => `<label class="au-op"><input type="radio" name="texto" value="${esc(o)}" ${tr?.texto === o ? 'checked' : ''} required> ${esc(o)}</label>`).join('')}</fieldset>`
        : `<label>Tu respuesta<textarea name="texto" maxlength="3000" rows="3" required placeholder="Escribe tu respuesta. No pongas tu nombre.">${ta(tr?.texto)}</textarea></label>`}
      <div class="au-acts"><button class="btn primary" type="submit">${tr ? ic('refresh-cw') + ' Cambiar la respuesta' : ic('send') + ' Responder'}</button><span class="au-msg" id="auMsg"></span></div></form>`;
  }
  function examenInfoHTML(it) {
    const v = ventana(it); const tr = st.trabajos.get(it.id); const now = Date.now();
    let h = `<div class="au-facts"><div><b>Abre</b>${esc(fFecha(v.desde))}</div><div><b>Cierra</b>${esc(fFecha(v.hasta))}</div><div><b>Tiempo</b>${v.limiteMin ? v.limiteMin + ' min' : 'sin límite'}</div><div><b>Preguntas</b>${esc(it.examen?.n ?? '—')}</div></div>`;
    if (rol === 'profesor') return h + `<div class="au-acts"><button class="btn" data-au="verPreguntas">👁 Ver preguntas y soluciones</button><button class="btn" data-au="probar">${ic('user-check')} Probar como alumno</button><button class="btn" data-au="editar">✏️ Editar</button></div><div id="auPrev"></div>`;
    if (st.notas.get(it.id)) return h + notaHTML(it);
    if (tr?.estado === 'entregado') return h + '<div class="au-ok">✅ Examen entregado. Verás la nota cuando el profesor la publique.</div>';
    if (tr?.estado === 'en_curso' && now <= Math.min(v.hasta, tr.inicio + (v.limiteMin ? v.limiteMin * 60e3 : Infinity)) + 60e3) return h + '<div class="au-acts"><button class="btn primary" data-au="seguir">▶ Continuar el examen</button></div>';
    if (tr) {
      const loc = rol === 'alumno' && al ? leerLocal(localStorage, claveLocal(it.id, al)) : null;
      if (loc?.pendiente && now <= limiteDe(it, tr) + 110e3) { // el servidor admite el guardado hasta 2 minutos después
        return h + `<div class="au-aviso ex-aviso-inline" role="status">${ic('cloud-off')} ${esc(TEXTO_ERROR)}</div>
          <div class="au-acts"><button class="btn primary" data-au="seguir">${ic('refresh-cw')} Seguir e intentar guardar</button></div>`;
      }
      return h + '<div class="au-ok">⏱ Se acabó el tiempo. Se han guardado las respuestas que diste.</div>';
    }
    if (now < v.desde) return h + `<p class="au-vacio">El examen se abrirá el ${esc(fFecha(v.desde))}.</p>`;
    if (now > v.hasta) return h + '<p class="au-vacio">El plazo del examen ha terminado.</p>';
    const me = it.examen?.sinExternos || it.sinExternos ? '<div class="au-aviso ex-modo-aviso pb-aviso">' + ic('shield-check') + ' <b>Prueba sin elementos externos</b>: esta prueba registra si sales de la pantalla y se bloquea. Se abre a pantalla completa; si sales de la pestaña, de la ventana o de la pantalla completa, solo podrás seguir con el código de tu profesor. No se puede pegar texto.</div>' : it.examen?.pantallaCompleta ? '<div class="au-aviso ex-modo-aviso">' + ic('shield-check') + ' <b>Modo examen</b>: se abrirá a pantalla completa. Si sales de la pestaña o de la pantalla completa, queda anotada la hora y cuánto tiempo (lo ve solo tu profesor). No anula el examen.</div>' : '';
    const dur = v.limiteMin ? `<div class="ex-portada-t">${ic('timer')}<div><b>Tienes ${v.limiteMin} minutos desde que pulses Empezar</b><span>El reloj se verá siempre arriba de la pantalla.</span></div></div>`
      : `<div class="ex-portada-t">${ic('timer')}<div><b>Sin límite de tiempo</b><span>Puedes hacerlo hasta que cierre: ${esc(fFecha(v.hasta))}.</span></div></div>`;
    return h + dur + me + `<div class="au-aviso">Solo tienes <b>un intento</b>. Las respuestas se guardan solas mientras contestas.</div>
      <div class="au-acts"><button class="btn primary" data-au="empezar">▶ Empezar el examen</button><span class="au-msg" id="auMsg"></span></div>`;
  }
  function itemHTML(it) {
    let h = cabeceraItem(it);
    if (rol === 'profesor') h += `<div class="au-prof">${!it.publicado ? '⚪ Borrador' : it.pub && it.pub > Date.now() ? '🕒 Programado para el ' + esc(fFecha(it.pub)) : '🟢 Publicado'} · ${esc((it.grupos || []).length)} grupo(s) <button class="btn small" data-au="editar">✏️ Editar</button></div>`;
    if (rol === 'profesor' && !(it.grupos || []).length && it.tipo !== 'recuperacion') h += `<div class="au-aviso au-sin-grupo">${ic('triangle-exclamation-point')} <b>Ningún grupo la ve.</b> Ninguna clase tiene la asignatura ${esc(asignatura(it.asig)?.corto || it.asig)}. Añádela a la clase en <a href="#panel/grupos">Gestión › Grupos y códigos</a> (mismo código para todas sus asignaturas) y vuelve a publicar.</div>`;
    if (rol === 'profesor' && (it.pendiente || it.nota)) h += `<div class="cl-nota-v ${it.pendiente ? 'pend' : ''}">🔒 <b>${it.pendiente ? 'Pendiente de completar' : 'Nota privada'}</b>${it.nota ? ' · ' + esc(it.nota) : ''} <span class="muted small">(solo la ves tú)</span></div>`;
    if (it.pdf || it.interactivo || seccionesActivas(st.secConf, it.asig)) { const c = carasHTML(it); if (c) h += `<div class="au-caras">${c}</div>`; }
    if (it.fechaEntrega && it.tipo !== 'examen') h += `<div class="au-fecha">📅 Fecha de entrega: <b>${esc(fFecha(it.fechaEntrega))}</b></div>`;
    if (it.tipo === 'recuperacion' && rol === 'profesor') h += `<div class="au-aviso">${ic('user-check')} Solo la ven los nº de lista <b>${esc((it.para || []).join(', ') || '—')}</b> de sus grupos.</div>`;
    if (it.texto || !(it.contenido && montadorDe(it.tipo))) h += `<div class="au-texto">${it.texto ? textoHTML(it.texto) : '<p class="au-small">Sin instrucciones.</p>'}</div>`;
    if (it.texto && voz()) h += `<div class="au-voz"><button class="btn small" data-au="leer" aria-pressed="false">${ic('volume-2')} Leer en voz alta</button></div>`;
    if (it.enlaces?.length) h += `<h4>Adjuntos</h4>${adjuntosHTML(it.enlaces)}`;
    h += `<div id="auRubrica">${rubricaHTML(it, st.notas.get(it.id))}</div>`;
    if (it.tipo === 'examen') h += examenInfoHTML(it);
    else if (it.contenido && montadorDe(it.tipo)) h += `${rol === 'alumno' && st.notas.get(it.id) ? notaHTML(it) : ''}<div id="auMotor" class="au-motor"></div>`;
    else if (TIPOS_ENTREGA.includes(it.tipo) && rol === 'alumno') h += entregaHTML(it);
    if (rol === 'profesor' && it.tipo === 'despacho') h += despachoProfeHTML(it);
    return h;
  }
  // «Despacho virtual» (profesor): el tablero tal y como lo ve el alumno, para probarlo sin guardar nada.
  const dvP = { id: null, ed: null };
  function despachoProfeHTML(it) {
    const E = it.contenido?.empresas || [];
    if (!E.length) return `<div class="au-aviso">${ic('triangle-exclamation-point')} Esta actividad no tiene empresas: vuelve a importar el JSON con «empresas».</div>`;
    return `<section class="dv-prof" id="dvProf"><h4>${ic('briefcase')} Tablero del alumno</h4>
      <p class="pn-small">Tus alumnos ven este tablero al abrir la tarea. Aquí puedes probarlo con cualquier empresa: <b>no se guarda nada</b>. Las empresas de cada alumno y las llamadas se manejan en la corrección de la tarea, en «Centralita y empresas».</p>
      <div class="au-acts"><button class="btn primary" data-au="dvProbar">${ic('user-check')} Probar como alumno</button><span class="pn-small">${E.length} empresa${E.length === 1 ? '' : 's'} · ${E.reduce((n, e) => n + e.trabajos.length, 0)} trabajos</span></div><div id="dvPrueba"></div></section>`;
  }
  function probarDespacho(it, emp) {
    const box = document.getElementById('dvPrueba'); if (!box) return;
    const E = it.contenido.empresas; dvP.id = it.id;
    dvP.ed = crearEditorDespacho(it, { empresa: emp || dvP.ed?.empresa?.() || E[0].id });
    const e0 = dvP.ed; const html = e0.html(null, false); const empId = e0.empresa(); const emp0 = E.find((e) => e.id === empId) || E[0];
    box.innerHTML = `<div class="dv-pbar" id="dvPruebaOn"><span class="dv-pchip">${ic('eye')} Vista de alumno · prueba sin guardar</span>
      <label>Empresa <select data-au-dv="emp">${E.map((e) => `<option value="${esc(e.id)}" ${e.id === empId ? 'selected' : ''}>${esc(e.nombre)}</option>`).join('')}</select></label>
      ${emp0.llamadas.map((l, k) => `<button type="button" class="btn small" data-au="dvLlamada" data-k="${k}" title="${esc(l.texto)}">${ic('radio')} Llamada ${k + 1}</button>`).join('')}
      <span class="pn-grow"></span><button type="button" class="btn small" data-au="dvFin">${ic('x')} Cerrar la prueba</button></div><div class="dv-pf">${html}</div>`;
    e0.enlazar(box.querySelector('.dv-pf'), () => { });
  }
  document.addEventListener('change', (e) => { const s = e.target.closest?.('[data-au-dv=emp]'); if (s && dvP.ed) { const it = st.items.get(dvP.id); if (it) probarDespacho(it, s.value); } });
  let pruebaM = null;
  function renderItem(el, id) {
    if (!el) return; actual = { el, tipo: 'item', id };
    if (ex.id === id && ex.examen && rol === 'alumno') return; // examen en marcha: no se repinta
    if (prueba.id === id && rol === 'profesor' && el.querySelector('#auProbar')) return; // «Probar como alumno» en marcha
    if (dvP.id === id && rol === 'profesor' && el.querySelector('#dvPruebaOn')) return; // prueba del despacho en marcha
    if (prueba.id && prueba.id !== id) { prueba.reloj?.quitar(); prueba.reloj = null; clearInterval(prueba.timer); prueba.id = null; }
    let it = st.items.get(id); if (it && rol === 'alumno' && it.pub && it.pub > Date.now()) it = null;
    if (!it) { el.innerHTML = barraSup() + `<div class="au-page">${st.listo.items ? '<p class="au-vacio">Este elemento no existe o no está publicado para tu grupo.</p><a class="btn" href="#asignaturas">← Asignaturas</a>' : '<p class="au-small">Cargando…</p>'}</div>`; return; }
    // motor ya montado (explicación, laboratorio…): no se repinta para no perder lo que está haciendo el alumno
    // la rúbrica (con el nivel de cada criterio) se actualiza aunque no se repinte la página
    const rubEl = el.querySelector('#auRubrica'); const rubAct = () => { if (rubEl) { const h = rubricaHTML(it, st.notas.get(id)); if (rubEl.innerHTML !== h) rubEl.innerHTML = h; } };
    if (motorM && motorM.id === id && motorM.nota === !!st.notas.get(id) && el.contains(motorM.nodo)) { rubAct(); motorM.api?.actualizar?.({ trabajo: st.trabajos.get(id), nota: st.notas.get(id) }); return; }
    if (entM && entM.id === id && el.contains(entM.nodo)) { rubAct(); entM.api.actualizar({ trabajo: st.trabajos.get(id), nota: st.notas.get(id) }); return; }
    motorM?.api?.destruir?.(); entM?.api?.destruir?.(); entM = null;
    el.innerHTML = barraSup() + `<div class="au-page">${itemHTML(it)}</div>`;
    const nodo = el.querySelector('#auMotor'); motorM = null;
    if (nodo) {
      const montar = montadorDe(it.tipo);
      const api = montar(nodo, it, { rol, db, ses, aula: st, trabajo: st.trabajos.get(id), nota: st.notas.get(id), entregar: rol === 'alumno' ? (texto, extra) => entregarActividad(it.id, texto, extra) : null });
      motorM = { id, nodo, api, nota: !!st.notas.get(id) };
    }
    // P4 · panel en directo del profesor (código y bloqueos)
    pruebaM?.destruir?.(); pruebaM = null;
    if (rol === 'profesor' && sinExt(it)) { const pn = document.createElement('div'); pn.id = 'auPruebaProfe'; el.querySelector('.au-page')?.appendChild(pn); pruebaM = montarPruebaProfe(pn, it, { db, nombreGrupo: (g) => aula.grupos?.get?.(g)?.nombre || st.grupos?.get?.(g)?.nombre || g }); }
    // P4 · actividad «sin elementos externos» (no examen): hasta que empieza a pantalla completa no se ve la entrega.
    if (rol === 'alumno' && it.sinExternos && it.tipo !== 'examen') {
      const e = estadoTrabajo(st.trabajos.get(id), st.notas.get(id));
      const zona = el.querySelector('#auEntregaM') || el.querySelector('#auMotor');
      if (e === 'entregado' || e === 'calificado') { if (modo?.activo) modo.parar(true); }
      else if (!modo?.activo && zona) {
        zona.insertAdjacentHTML('beforebegin', '<div class="au-aviso pb-aviso">' + ic('shield-check') + ' <b>Prueba sin elementos externos</b>: esta prueba registra si sales de la pantalla y se bloquea. Si sales de la pestaña, de la ventana o de la pantalla completa, solo podrás seguir con el código de tu profesor. No se puede pegar texto.<div class="au-acts"><button class="btn primary" data-au="empezarPrueba">' + ic('maximize') + ' Empezar a pantalla completa</button><span class="au-msg" id="pbMsg"></span></div></div>');
        zona.hidden = true; return;
      } else if (!modo.activo) { /* sin zona */ } else modo.empezar(it);
    }
    const nE = el.querySelector('#auEntregaM');
    if (nE && rol === 'alumno') entM = { id, nodo: nE, api: montarEntrega(nE, it, { db, ses, uid, al, trabajo: st.trabajos.get(id), nota: st.notas.get(id), textoHTML, ...(it.tipo === 'documento' ? { editor: crearEditorDoc(it, { db, ses }) } : it.tipo === 'hoja' ? { editor: crearEditorHoja(it) } : it.tipo === 'despacho' && it.contenido?.empresas ? { editor: crearEditorDespacho(it, { db, ses }) } : {}) }) };
  }
  function repintar() {
    if (!actual || !actual.el.isConnected) return;
    if (actual.tipo === 'cal') return renderCalendario(actual.el);
    if (actual.tipo === 'mis') return renderMisTrabajos(actual.el);
    if (!document.activeElement || !actual.el.contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') renderItem(actual.el, actual.id);
  }
  window.addEventListener('portal-aula', repintar);
  // el acceso se va a cerrar: se guarda ya lo escrito en el examen (sin entregarlo)
  window.addEventListener('portal-guardar', (e) => { if (ex.id && rol === 'alumno') { const f = document.getElementById('auExamen'); if (f && ex.examen) leerRespuestas(f); clearTimeout(ex.tGuardar); e.detail?.push?.(guardarExamen()); } });

  // ---------------------------------------------------------------- entregar tarea
  async function entregarTarea(f) {
    const it = st.items.get(actual?.id); if (!it) return;
    const msg = f.querySelector('#auMsg'); const btn = f.querySelector('button[type=submit]');
    const fd = new FormData(f); const texto = String(fd.get('texto') || '').slice(0, 10000);
    const enlaces = leeEnlaces(fd.get('enlaces'), 10).map((e) => e.u);
    if (!texto.trim() && !enlaces.length) { msg.textContent = 'Escribe una respuesta o añade un enlace.'; msg.className = 'au-msg ko'; return; }
    btn.disabled = true; msg.textContent = 'Enviando…'; msg.className = 'au-msg';
    try {
      await setDoc(doc(db, 'trabajos', idTrabajo(it.id, ses.grupo, ses.numero)), { item: it.id, curso: it.curso, asig: it.asig, al, grupo: ses.grupo, numero: ses.numero, uid: uid(), tipo: 'tarea', texto, enlaces, fecha: serverTimestamp(), estado: 'entregado' }, { merge: true });
      msg.textContent = '✔ Entregado'; msg.className = 'au-msg ok';
    } catch (e) {
      msg.textContent = e?.code === 'permission-denied' ? '❌ No se ha aceptado: puede que ya esté corregida o que tu sesión haya caducado.' : '❌ Revisa la conexión y vuelve a intentarlo.'; msg.className = 'au-msg ko';
    } finally { btn.disabled = false; }
  }

  // ---------------------------------------------------------------- aviso de guardado del examen
  let tAvisoOk = null;
  function quitarAvisoGuardado() {
    clearTimeout(tAvisoOk); tAvisoOk = null;
    document.getElementById('exAvisoGuardado')?.remove();
    document.body.classList.remove('con-aviso-guardado');
  }
  function pintarAvisoGuardado(st) {
    let el = document.getElementById('exAvisoGuardado');
    if (!el) {
      el = document.createElement('div'); el.id = 'exAvisoGuardado';
      el.setAttribute('aria-live', 'polite');
      el.addEventListener('click', (e) => { if (e.target.closest('[data-ex-reintentar]')) ex.ctrl?.reintentar(); });
      (document.getElementById('auReloj') || document.body).appendChild(el);
    } else {
      const host = document.getElementById('auReloj') || document.body;
      if (el.parentNode !== host) host.appendChild(el);
    }
    if (st.error) {
      clearTimeout(tAvisoOk); tAvisoOk = null;
      el.className = 'ex-aviso-guardado on'; el.setAttribute('role', 'status');
      el.innerHTML = `${ic('cloud-off')}<span>${TEXTO_ERROR}</span><button type="button" class="btn small" data-ex-reintentar>${ic('refresh-cw')} Reintentar</button>`;
      document.body.classList.add('con-aviso-guardado');
    } else if (st.okReciente) {
      el.className = 'ex-aviso-guardado on ok'; el.setAttribute('role', 'status');
      el.innerHTML = `${ic('circle-check')}<span>Guardado</span>`;
      document.body.classList.add('con-aviso-guardado');
      clearTimeout(tAvisoOk);
      tAvisoOk = setTimeout(() => { el.classList.remove('on'); document.body.classList.remove('con-aviso-guardado'); }, 2800);
    } else {
      el.classList.remove('on'); el.innerHTML = '';
      document.body.classList.remove('con-aviso-guardado');
    }
    ex.reloj?.setGuardado?.(st.estado || '');
  }
  function arrancarGuardado(it) {
    ex.ctrl?.parar();
    const clave = claveLocal(it.id, al);
    const ref = () => doc(db, 'trabajos', idTrabajo(it.id, ses.grupo, ses.numero));
    ex.ctrl = crearControl({
      store: localStorage, clave,
      escribir: (resp) => conTiempo(updateDoc(ref(), { respuestas: resp, fecha: serverTimestamp() })),
      onCambio: pintarAvisoGuardado,
    });
    const loc = ex.ctrl.hidratar();
    const fechaServ = st.trabajos.get(it.id)?.fecha;
    ex.resp = mezclarRespuestas(ex.resp, loc, fechaServ);
    if (loc?.pendiente) void ex.ctrl.guardar(ex.resp);
    else if (ex.reloj && loc && !loc.pendiente && loc.t) ex.reloj.setGuardado?.(textoEstado(loc.t));
  }
  function cerrarExamen({ guardar = false } = {}) {
    clearTimeout(ex.tGuardar);
    if (guardar) void guardarExamen();
    ex.ctrl?.parar(); ex.ctrl = null;
    quitarAvisoGuardado();
    modo?.parar(true);
    clearInterval(ex.timer); ex.reloj?.quitar(); ex.reloj = null; ex.id = null; ex.examen = null;
  }

  // ---------------------------------------------------------------- examen (alumno)
  function limiteDe(it, tr) { const v = ventana(it); return Math.min(v.hasta, v.limiteMin ? tr.inicio + v.limiteMin * 60e3 : Infinity); }
  async function empezar(btn) {
    const it = st.items.get(actual?.id); if (!it) return;
    const msg = document.getElementById('auMsg'); btn.disabled = true; if (msg) msg.textContent = 'Abriendo el examen…';
    try {
      if (sinExt(it)) await modo.asegurarPrueba(it); // P4: sin el estado de la prueba el servidor no deja empezar
      if (!st.trabajos.get(it.id)) await setDoc(doc(db, 'trabajos', idTrabajo(it.id, ses.grupo, ses.numero)), { item: it.id, curso: it.curso, asig: it.asig, al, grupo: ses.grupo, numero: ses.numero, uid: uid(), tipo: 'examen', respuestas: {}, inicio: serverTimestamp(), fecha: serverTimestamp(), estado: 'en_curso' });
      await abrirExamen(it);
    } catch (e) {
      btn.disabled = false; if (msg) { msg.textContent = e?.code === 'permission-denied' ? '❌ El examen no está abierto ahora mismo (o ya lo has hecho).' : '❌ Revisa la conexión y vuelve a intentarlo.'; msg.className = 'au-msg ko'; }
    }
  }
  async function abrirExamen(it) {
    const { examen } = await aula.examen(it.id);
    if (!examen) throw { code: 'permission-denied' };
    const tr = st.trabajos.get(it.id) || { inicio: Date.now(), respuestas: {} };
    Object.assign(ex, { id: it.id, examen, resp: { ...(tr.respuestas || {}) }, guardado: Date.now(), enviando: false, error: '' });
    const loc0 = rol === 'alumno' && al ? leerLocal(localStorage, claveLocal(it.id, al)) : null;
    ex.resp = mezclarRespuestas(ex.resp, loc0, tr.fecha);
    const V = versionAlumno(examen, it.id, al); const s = V.semilla; const qs = V.preguntas; // 6c: su versión (orden, opciones y datos)
    const r = (q) => ex.resp[q.id];
    actual.el.innerHTML = barraSup() + `<div class="au-page au-examen">${cabeceraItem(it)}
      ${examen.pantallaCompleta || sinExt(it) ? '<div class="ex-modo" id="exModo" role="status">' + ic('shield-check') + (sinExt(it) ? ' Prueba sin elementos externos · si sales de la pantalla se bloquea.' : ' Modo examen · las salidas de la pestaña o de la pantalla completa quedan anotadas (solo informativo).') + ' <button type="button" class="btn tiny" data-au="pantalla">' + ic('maximize') + ' Volver a pantalla completa</button></div>' : ''}
      <form id="auExamen" class="au-form" autocomplete="off">${qs.map((q, n) => preguntaHTML(q, r(q), { n: n + 1, barajarOps: examen.barajar, s })).join('')}
        <div class="au-acts"><button type="submit" class="btn primary">📤 Entregar el examen</button><span class="au-msg" id="auMsg"></span></div>
        <p class="au-small">Las respuestas se guardan solas. Si se corta la conexión, vuelve a entrar con tu código, tu número y tu PIN: podrás seguir mientras quede tiempo.</p></form></div>`;
    enlazarPreguntas(actual.el, () => { const f = document.getElementById('auExamen'); if (f && ex.examen) { leerRespuestas(f); programarGuardado(); } });
    if (examen.pantallaCompleta || sinExt(it)) modo?.empezar(it); else modo?.parar();
    if (sinExt(it)) await modo.asegurarPrueba(it).catch(() => { });
    const v = ventana(it); const fin = limiteDe(it, tr); ex.fin = fin;
    ex.reloj?.quitar(); ex.reloj = crearReloj({ fin, inicio: v.limiteMin ? Math.min(fin, tr.inicio || Date.now()) : Math.min(Date.now(), v.desde || Date.now()), sinLimite: !v.limiteMin || fin < (tr.inicio || 0) + v.limiteMin * 60e3 });
    if (rol === 'alumno') arrancarGuardado(it);
    clearInterval(ex.timer); ex.timer = setInterval(() => tic(it), 1000); tic(it);
  }
  function tic(it) {
    const tr = st.trabajos.get(it.id); const el = document.getElementById('auReloj');
    if (!el || ex.id !== it.id || !document.getElementById('auExamen')) { clearInterval(ex.timer); ex.reloj?.quitar(); ex.reloj = null; return; }
    if (cierrePorEntrega(tr)) { const id = it.id; if (al) borrarLocal(localStorage, claveLocal(id, al)); cerrarExamen(); renderItem(actual.el, id); return; }
    // El profesor puede cerrar el examen (o darle más tiempo) con el alumno dentro: el reloj se rehace con la hora nueva.
    const it2 = st.items.get(it.id) || it; const fin2 = tr && rol === 'alumno' ? limiteDe(it2, tr) : ex.fin;
    if (ex.fin && fin2 !== ex.fin) { const v2 = ventana(it2); ex.fin = fin2; ex.reloj?.quitar(); ex.reloj = crearReloj({ fin: fin2, inicio: tr.inicio || Date.now(), sinLimite: !v2.limiteMin || fin2 < (tr.inicio || 0) + v2.limiteMin * 60e3 }); }
    const s = ex.reloj ? ex.reloj.tic() : 0;
    if (s <= 0 && !ex.enviando) entregarExamen(true);
  }
  function leerRespuestas(f) {
    const q = ex.examen.preguntas || [];
    for (const p of q) {
      const fs = f.querySelector(`fieldset[data-q="${CSS.escape(p.id)}"]`); if (!fs) continue;
      const v = leerRespuesta(p, fs);
      if (v === null) continue; // test / V-F sin marcar: se deja lo que hubiera
      if (v === undefined) delete ex.resp[p.id]; else ex.resp[p.id] = v;
    }
  }
  function programarGuardado() {
    clearTimeout(ex.tGuardar);
    const espera = Math.max(3000, 10000 - (Date.now() - ex.guardado));
    ex.tGuardar = setTimeout(guardarExamen, espera);
  }
  async function guardarExamen() {
    if (!ex.id || ex.enviando) return;
    ex.guardado = Date.now();
    if (ex.ctrl) return ex.ctrl.guardar(ex.resp);
    try { await updateDoc(doc(db, 'trabajos', idTrabajo(ex.id, ses.grupo, ses.numero)), { respuestas: ex.resp, fecha: serverTimestamp() }); } catch (e) { /* se reintenta al entregar */ }
  }
  async function entregarExamen(auto) {
    if (!ex.id || ex.enviando) return;
    const f = document.getElementById('auExamen'); if (f) leerRespuestas(f);
    if (!auto && !await confirmar('¿Entregar el examen? Después ya no podrás cambiar las respuestas.')) return;
    ex.enviando = true; clearTimeout(ex.tGuardar);
    const msg = document.getElementById('auMsg'); if (msg) { msg.textContent = 'Entregando…'; msg.className = 'au-msg'; }
    const id = ex.id;
    const escribirEntrega = (resp) => conTiempo(updateDoc(doc(db, 'trabajos', idTrabajo(id, ses.grupo, ses.numero)), { respuestas: resp, estado: 'entregado', fecha: serverTimestamp() }));
    const r = ex.ctrl ? await ex.ctrl.entregar(ex.resp, escribirEntrega) : await escribirEntrega(ex.resp).then(() => ({ ok: true }), (e) => ({ ok: false, error: e }));
    if (!r.ok) {
      // La escritura puede haber llegado al servidor aunque el cliente haya perdido la respuesta (tiempo o red).
      const confirmado = await conTiempo(getDocFromServer(doc(db, 'trabajos', idTrabajo(id, ses.grupo, ses.numero))), 2500).then((s) => s.data()?.estado === 'entregado').catch(() => false);
      if (confirmado) {
        if (al) borrarLocal(localStorage, claveLocal(id, al));
        cerrarExamen();
        renderItem(actual.el, id);
        return;
      }
      ex.enviando = false;
      if (msg) { msg.textContent = TEXTO_ENTREGA_KO; msg.className = 'au-msg ko'; }
      return;
    }
    cerrarExamen();
    renderItem(actual.el, id);
  }

  // ---------------------------------------------------------------- vista previa del profesor
  // Bloque 2 · «Probar como alumno»: el examen tal y como lo ve un alumno (su versión barajada, reloj, imágenes)
  // y la corrección al final. Solo LEE el examen y las claves: no escribe nada en Firestore ni cuenta como entrega.
  async function probarComoAlumno() {
    const it = st.items.get(actual?.id); if (!it || rol !== 'profesor') return;
    const box = document.getElementById('auPrev'); if (box) box.innerHTML = '<p class="au-small">Abriendo la prueba…</p>';
    let examen, claves;
    try { ({ examen, claves } = await aula.examen(it.id, { claves: true })); } catch (e) { if (box) box.innerHTML = '<p class="au-vacio">No se ha podido abrir el examen.</p>'; return; }
    if (!examen?.preguntas?.length) { if (box) box.innerHTML = '<p class="au-vacio">Este examen todavía no tiene preguntas.</p>'; return; }
    const V = versionAlumno(examen, it.id, 'prueba_profesor');
    Object.assign(prueba, { id: it.id, P: V.preguntas, K: claves?.respuestas || {}, s: V.semilla, fin: false });
    const v = ventana(it); const ahora = Date.now();
    const fin = v.limiteMin ? ahora + v.limiteMin * 60e3 : (v.hasta > ahora ? v.hasta : ahora + 30 * 60e3);
    actual.el.innerHTML = barraSup() + `<div class="au-page au-examen au-probar">${cabeceraItem(it)}
      <div class="au-aviso ex-probar-aviso">${ic('user-check')} <b>Prueba del profesor</b>: así lo ve un alumno. No se guarda nada ni cuenta como entrega.${!v.limiteMin && !(v.hasta > ahora) ? ' (Sin límite y ya cerrado: el reloj simula 30 minutos.)' : ''} <button type="button" class="btn small" data-au="probarFin">${ic('x')} Salir de la prueba</button></div>
      <form id="auProbar" class="au-form" autocomplete="off">${V.preguntas.map((q, n) => preguntaHTML(q, undefined, { n: n + 1, barajarOps: examen.barajar, s: V.semilla })).join('')}
        <div class="au-acts"><button type="submit" class="btn primary">${ic('send')} Entregar y ver la corrección</button><span class="au-msg" id="auMsg"></span></div></form>
      <div id="auProbarRes"></div></div>`;
    enlazarPreguntas(actual.el, () => { });
    prueba.reloj?.quitar(); prueba.reloj = crearReloj({ fin, inicio: ahora, sinLimite: !v.limiteMin, extra: 'prueba' });
    clearInterval(prueba.timer); prueba.timer = setInterval(() => {
      if (!document.getElementById('auProbar') || prueba.id !== it.id) { clearInterval(prueba.timer); prueba.reloj?.quitar(); prueba.reloj = null; return; }
      if (!prueba.fin && prueba.reloj.tic() <= 0) corregirPrueba();
    }, 1000);
    window.scrollTo(0, 0);
  }
  function corregirPrueba() {
    const f = document.getElementById('auProbar'); if (!f || prueba.fin) return; prueba.fin = true;
    clearInterval(prueba.timer); prueba.reloj?.quitar(); prueba.reloj = null;
    const resp = {};
    for (const q of prueba.P) { const fs = f.querySelector(`fieldset[data-q="${CSS.escape(q.id)}"]`); if (!fs) continue; const x = leerRespuesta(q, fs); if (x != null) resp[q.id] = x; }
    const r = corregirExamen(prueba.P, prueba.K, resp, {}, { s: prueba.s });
    marcarCorreccion([...f.querySelectorAll('fieldset[data-q]')], prueba.P, prueba.K, r.detalle, true, resp);
    f.querySelector('.au-acts')?.remove();
    const res = document.getElementById('auProbarRes');
    if (res) res.innerHTML = `<div class="ia-res ${r.nota >= 5 ? 'ok' : 'ko'}" role="status"><b>${esc(fmtNota(r.puntos))} / ${esc(fmtNota(r.max))} puntos · Nota ${esc(fmtNota(r.nota))}</b><span>${r.revisar.length ? `${r.revisar.length} pregunta(s) las corregirías tú a mano.` : 'Corrección automática.'} No se ha guardado nada.</span></div>
      <div class="au-acts"><button type="button" class="btn primary" data-au="probar">${ic('rotate-ccw')} Probar otra vez</button><button type="button" class="btn" data-au="probarFin">${ic('arrow-left')} Volver al examen</button></div>`;
    document.querySelector('.au-probar .ia-res')?.scrollIntoView?.({ block: 'center' });
  }
  async function verPreguntas() {
    const it = st.items.get(actual?.id); const box = document.getElementById('auPrev'); if (!it || !box) return;
    box.innerHTML = '<p class="au-small">Cargando…</p>';
    try {
      const { examen, claves } = await aula.examen(it.id, { claves: true });
      const k = claves?.respuestas || {};
      const pq = examen?.preguntas || [];
      const prueba = corregirExamen(pq, k, k);
      box.innerHTML = pq.length ? `<ol class="au-prev">${pq.map((q) => `<li>${q.imagen && q.tipo !== 'zonas' ? `<img class="ex-prev-img" src="${esc(q.imagen)}" alt="${esc(q.alt || '')}" loading="lazy">` : ''}<div>${textoHTML(q.enunciado)} <span class="au-small">(${esc(fmtNota(q.puntos || 1))} pt)</span></div>
        ${q.criterio ? `<span class="au-crit">${esc(q.criterio)}</span>` : ''}${q.tipo === 'test' ? `<ul>${(q.opciones || []).map((o, i) => `<li class="${Number(k[q.id]) === i ? 'ok' : ''}">${Number(k[q.id]) === i ? '✔ ' : ''}${imgEl(o) ? `<img class="ex-prev-mini" src="${esc(imgEl(o))}" alt="" loading="lazy"> ` : ''}${esc(txtEl(o))}</li>`).join('')}</ul>`
        : q.tipo === 'vf' ? `<div class="ok">✔ ${k[q.id] ? 'Verdadero' : 'Falso'}</div>` : q.tipo === 'corta' ? `<div class="ok">✔ Se aceptan: ${esc((k[q.id] || []).join(' · ') || '— (corrección manual)')}</div>`
        : `${q.tipo === 'colores' && k[q.id]?.bandas ? `<div class="cc-prev">${svgComponente(q.clase, k[q.id].bandas)}</div>` : ''}${q.tipo === 'zonas' && q.imagen ? `<div class="ex-zonas ex-zonas-prof"><img src="${esc(q.imagen)}" alt="${esc(q.alt || '')}" loading="lazy">${(Array.isArray(k[q.id]) ? k[q.id] : []).map((z) => `<span class="ex-zona ${z.correcta === false ? '' : 'ok'}" style="left:${z.x}%;top:${z.y}%;width:${z.w}%;height:${z.h}%" title="${esc(z.nombre || '')}"></span>`).join('')}</div>` : ''}<div class="au-small">${esc(nombreTipoPregunta(q.tipo))}</div><div class="ok">${ic('check')} ${esc(solucionTexto(q, k[q.id]))}</div>`}</li>`).join('')}</ol>
        <p class="au-small">Total: ${esc(fmtNota(prueba.max))} puntos · ${examen.barajar ? 'preguntas y opciones barajadas para cada alumno' : 'sin barajar'}.</p>` : '<p class="au-vacio">Este examen todavía no tiene preguntas.</p>';
    } catch (e) { box.innerHTML = '<p class="au-vacio">No se han podido cargar las preguntas.</p>'; }
  }

  // ---------------------------------------------------------------- eventos
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-au]'); if (!b || !actual?.el.contains(b)) return;
    if (b.dataset.au === 'empezar') { const it = st.items.get(actual.id); pantallaObligatoria(it, document.getElementById('auMsg')).then((ok) => { if (ok) empezar(b); }); }
    if (b.dataset.au === 'empezarPrueba') { const it = st.items.get(actual.id); const m = document.getElementById('pbMsg'); b.disabled = true;
      pantallaObligatoria(it, m).then(async (ok) => { if (!ok) { b.disabled = false; return; } try { await modo.asegurarPrueba(it); modo.empezar(it); renderItem(actual.el, it.id); } catch (e) { b.disabled = false; if (m) m.textContent = 'Revisa la conexión y vuelve a intentarlo.'; } }); }
    if (b.dataset.au === 'pantalla') modo?.pedirPantalla();
    // Seguir: se intenta la pantalla completa; si el navegador no la concede, la prueba se abre BLOQUEADA (código del profesor).
    if (b.dataset.au === 'seguir') { const it = st.items.get(actual.id); b.disabled = true; pantallaObligatoria(it, null).then(() => abrirExamen(it)).catch(() => { b.disabled = false; alert('El examen ya no está abierto.'); }); }
    if (b.dataset.au === 'verPreguntas') verPreguntas();
    if (b.dataset.au === 'probar') probarComoAlumno();
    if (b.dataset.au === 'dvProbar') { const it = st.items.get(actual.id); if (it) probarDespacho(it); }
    if (b.dataset.au === 'dvLlamada') dvP.ed?.simularLlamada(+b.dataset.k);
    if (b.dataset.au === 'dvFin') { dvP.id = null; dvP.ed = null; document.documentElement.classList.remove('dv-full-on'); renderItem(actual.el, actual.id); }
    if (b.dataset.au === 'probarFin') { prueba.reloj?.quitar(); clearInterval(prueba.timer); prueba.id = null; renderItem(actual.el, actual.id); }
    if (b.dataset.au === 'editar') window.PORTAL?.aula?.editar?.(actual.id);
    if (b.dataset.au === 'leer') leerEnVoz(b);
    if (b.dataset.au === 'calMes') { cal.mes += +b.dataset.d; renderCalendario(actual.el); }
    if (b.dataset.au === 'calHoy') { cal.mes = 0; renderCalendario(actual.el); }
    if (b.dataset.au === 'mtF') { mt.f = b.dataset.f; renderMisTrabajos(actual.el); }
  });
  document.addEventListener('submit', (e) => {
    if (!actual?.el.contains(e.target)) return;
    if (e.target.id === 'auEntrega') { e.preventDefault(); entregarTarea(e.target); }
    if (e.target.id === 'auExamen') { e.preventDefault(); entregarExamen(false); }
    if (e.target.id === 'auProbar') { e.preventDefault(); corregirPrueba(); }
  });
  const alCambiar = (e) => { const f = e.target.closest?.('#auExamen'); if (f && ex.examen) { leerRespuestas(f); programarGuardado(); } };
  document.addEventListener('change', alCambiar); document.addEventListener('input', alCambiar);
  window.addEventListener('hashchange', () => { if (!ex.id && modo?.activo && actual?.tipo === 'item' && !location.hash.startsWith('#trabajo/' + actual.id)) modo.parar(true); });
  window.addEventListener('hashchange', () => { if (ex.id && !location.hash.startsWith('#trabajo/' + ex.id)) cerrarExamen({ guardar: true }); });

  // ---------------------------------------------------------------- actividades de clase (alumno)
  // Tarea de tipo «actividad» publicada para su grupo que enlaza a esta actividad (#asig/<a>/actividades/<id>).
  function asignacionActividad(url) {
    if (rol !== 'alumno') return null; const t = Date.now();
    const it = [...st.items.values()].filter((x) => x.tipo === 'actividad' && x.publicado && !(x.pub && x.pub > t) && !examenVencido(x.contenido, t - 30e3) && (x.enlaces || []).some((e) => e.u === url)).sort((a, b) => (b.pub || b.actualizado || 0) - (a.pub || a.actualizado || 0))[0];
    if (!it) return null; const tr = st.trabajos.get(it.id); const n = st.notas.get(it.id);
    // «entregado»: un borrador (p. ej. el intento de examen que se ha abierto pero no se ha terminado) no es una entrega.
    return { itemId: it.id, titulo: it.titulo, fechaEntrega: it.fechaEntrega || null, entregado: !!tr && tr.estado !== 'borrador', texto: tr?.texto || '', nota: n && n.nota != null ? fmtNota(n.nota) : null,
      cierre: cierreExamen(it.contenido), intentos: resumenIntentos(it.contenido, al, tr), resultados: entregasExamen(tr) };
  }
  // Lee su propio trabajo en el servidor. Las reglas no dejan al alumno leer un documento que todavía no existe (permission-denied): eso es «sin trabajo».
  async function leerTrabajo(ref) { try { const snap = await getDoc(ref); return snap.exists() ? snap.data() : null; } catch (e) { if (e?.code === 'permission-denied') return null; throw e; } }
  // Examen con oportunidades: ABRE el intento (se anota antes de empezar, con el servidor: recargar la página a mitad gasta el intento).
  // Falla con code «sin-intentos» si ya no quedan; con «permission-denied» si el profesor ya calificó y no le ha devuelto la entrega.
  async function iniciarIntentoActividad(itemId) {
    const it = st.items.get(itemId); if (!it || rol !== 'alumno') throw new Error('sin-tarea');
    const ref = doc(db, 'trabajos', idTrabajo(it.id, ses.grupo, ses.numero)); const tr = await leerTrabajo(ref);
    if (examenVencido(it.contenido)) { const e = new Error('cerrado'); e.code = 'cerrado'; throw e; }
    const r = resumenIntentos(it.contenido, al, tr); if (r.quedan < 1) { const e = new Error('sin-intentos'); e.code = 'sin-intentos'; throw e; }
    const d = datosAlEmpezar(tr); // «devuelto» → «borrador» (la regla de Firestore solo admite borrador o entregado; con devFecha puede volver a entregar aunque tenga nota)
    await setDoc(ref, { item: it.id, curso: it.curso, asig: it.asig, al, grupo: ses.grupo, numero: ses.numero, uid: uid(), tipo: 'tarea', texto: String(tr?.texto || ''), enlaces: [], fecha: serverTimestamp(), estado: tr?.estado === 'entregado' ? 'entregado' : 'borrador', datos: d }, { merge: true });
    return { k: d.examen.empezados, max: r.max };
  }
  // Entrega el resultado del intento k: lo añade a datos.examen.intentos (nunca borra los anteriores) y deja como texto el del mejor.
  async function entregarIntentoActividad(itemId, k, res, textoIntento) {
    const it = st.items.get(itemId); if (!it || rol !== 'alumno') throw new Error('sin-tarea');
    const ref = doc(db, 'trabajos', idTrabajo(it.id, ses.grupo, ses.numero)); const tr = await leerTrabajo(ref);
    const x = datosAlEntregar(tr, k, { ...res, f: Date.now() }, String(textoIntento).slice(0, 9000));
    await setDoc(ref, { item: it.id, curso: it.curso, asig: it.asig, al, grupo: ses.grupo, numero: ses.numero, uid: uid(), tipo: 'tarea', texto: x.texto, enlaces: [], fecha: serverTimestamp(), estado: 'entregado', datos: x.datos }, { merge: true });
  }
  async function entregarActividad(itemId, texto, extra) {
    const it = st.items.get(itemId); if (!it || rol !== 'alumno') throw new Error('sin-tarea');
    await setDoc(doc(db, 'trabajos', idTrabajo(it.id, ses.grupo, ses.numero)), { item: it.id, curso: it.curso, asig: it.asig, al, grupo: ses.grupo, numero: ses.numero, uid: uid(), tipo: 'tarea', texto: String(texto).slice(0, 10000), enlaces: [], fecha: serverTimestamp(), estado: 'entregado', ...(extra?.datos ? { datos: extra.datos } : {}) }, { merge: true });
  }

  // ---------------------------------------------------------------- lectura en voz alta (Web Speech, voz en castellano)
  function voz() { return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; }
  function leerEnVoz(b) {
    const S = window.speechSynthesis;
    if (S.speaking || b.getAttribute('aria-pressed') === 'true') { S.cancel(); b.setAttribute('aria-pressed', 'false'); b.innerHTML = `${ic('volume-2')} Leer en voz alta`; return; }
    const txt = actual.el.querySelector('.au-texto')?.innerText || ''; if (!txt.trim()) return;
    const u = new SpeechSynthesisUtterance(txt.slice(0, 20000)); u.lang = 'es-ES'; u.rate = 0.95;
    const v = S.getVoices().find((x) => /^es(-|_)ES/i.test(x.lang)) || S.getVoices().find((x) => /^es/i.test(x.lang)); if (v) u.voice = v;
    u.onend = u.onerror = () => { if (b.isConnected) { b.setAttribute('aria-pressed', 'false'); b.innerHTML = `${ic('volume-2')} Leer en voz alta`; } };
    S.cancel(); S.speak(u); b.setAttribute('aria-pressed', 'true'); b.innerHTML = `${ic('circle-stop')} Parar la lectura`;
  }
  window.addEventListener('hashchange', () => { if (voz()) window.speechSynthesis.cancel(); });

  // ---------------------------------------------------------------- «Mis trabajos» (#mis-trabajos, alumno)
  // Todos sus trabajos de todas las asignaturas: estado, fecha y nota publicada. También los del laboratorio.
  const mt = { f: 'todos' };
  function filasMisTrabajos() {
    const t = Date.now(); const L = [];
    for (const it of st.items.values()) {
      if (it.pub && it.pub > t) continue;
      if (it.tipo === 'material' || !(TIPOS_ENTREGA.includes(it.tipo) || it.tipo === 'examen' || montadorDe(it.tipo))) continue;
      const tr = st.trabajos.get(it.id); const n = st.notas.get(it.id);
      let e = it.tipo === 'examen' ? (n && n.nota != null ? 'calificado' : tr?.estado === 'entregado' ? 'entregado' : tr ? 'borrador' : 'sin') : estadoTrabajo(tr, n);
      L.push({ href: '#trabajo/' + it.id, titulo: it.titulo, asig: it.asig, tipo: it.tipo, e, fecha: tr?.fecha || null, limite: it.tipo === 'examen' ? it.examen?.hasta : it.fechaEntrega, nota: n && n.nota != null ? n.nota : null });
    }
    for (const x of window.PORTAL?.entregasLab?.() || []) L.push({ href: null, titulo: x.titulo || x.practica, asig: 'eee', tipo: 'lab', e: x.nota != null ? 'calificado' : 'entregado', fecha: x.fecha, limite: null, nota: x.nota });
    return L.sort((a, b) => (b.fecha || b.limite || 0) - (a.fecha || a.limite || 0));
  }
  function renderMisTrabajos(el) {
    if (!el) return; actual = { el, tipo: 'mis', id: null };
    const todos = filasMisTrabajos();
    const F = { todos: ['Todos', () => true], pend: ['Pendientes', (x) => x.e === 'sin' || x.e === 'borrador' || x.e === 'devuelto'], ent: ['Entregados', (x) => x.e === 'entregado'], cal: ['Calificados', (x) => x.e === 'calificado'] };
    const L = todos.filter(F[mt.f][1]);
    const fila = (x) => `<tr><td>${x.href ? `<a href="${esc(x.href)}">${esc(x.titulo)}</a>` : esc(x.titulo)}<div class="au-small">${esc(x.tipo === 'lab' ? 'Laboratorio' : nombreTipo(x.tipo))}</div></td><td>${esc(asignatura(x.asig)?.corto || x.asig)}</td><td>${estadoChipMini(x.e)}</td><td>${esc(x.fecha ? fFecha(x.fecha) : x.limite ? 'Para el ' + fFecha(x.limite) : '—')}</td><td class="c">${x.nota != null ? `<span class="mt-nota ${x.nota >= 5 ? 'ok' : 'ko'}">${esc(fmtNota(x.nota))}</span>` : '<span class="au-small">—</span>'}</td></tr>`;
    el.innerHTML = barraSup('mis') + `<div class="au-page mt-page"><h2>${ic('briefcase')} Mis trabajos</h2>
      <div class="mt-filtros" role="group" aria-label="Filtrar">${Object.entries(F).map(([k, [t, f]]) => `<button class="btn small ${mt.f === k ? 'primary' : ''}" data-au="mtF" data-f="${k}" aria-pressed="${mt.f === k}">${esc(t)} <span class="mt-n">${todos.filter(f).length}</span></button>`).join('')}</div>
      ${!st.listo.items ? '<p class="au-small">Cargando…</p>' : L.length ? `<div class="mt-wrap"><table class="au-t mt-t"><thead><tr><th>Trabajo</th><th>Asignatura</th><th>Estado</th><th>Fecha</th><th class="c">Nota</th></tr></thead><tbody>${L.map(fila).join('')}</tbody></table></div>` : '<p class="au-vacio">No hay trabajos en esta lista.</p>'}
      <p class="au-small">Solo ves las notas que tu profesor ha publicado.</p></div>`;
  }
  const estadoChipMini = (e) => { const x = ESTADOS_TRABAJO[e] || ESTADOS_TRABAJO.sin; return `<span class="en-chip en-${esc(e)}">${ic(x.ic)} ${esc(x.t)}</span>`; };

  // ---------------------------------------------------------------- calendario (#calendario)
  // Alumno: fechas de entrega y exámenes de todas sus asignaturas, con su estado. Profesor: los del curso.
  const cal = { mes: 0 };
  function eventosCal() {
    const t = Date.now(); const L = [];
    for (const it of st.items.values()) {
      if (rol === 'alumno' && it.pub && it.pub > t) continue;
      if (rol === 'profesor' && !it.publicado) continue;
      const f = it.tipo === 'examen' ? it.examen?.desde : it.fechaEntrega; if (!f) continue;
      const [k, txt] = estado(it);
      L.push({ t: f, it, k, txt, ex: it.tipo === 'examen' });
    }
    return L.sort((a, b) => a.t - b.t);
  }
  function renderCalendario(el) {
    if (!el) return; actual = { el, tipo: 'cal', id: null };
    const ev = eventosCal(); const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const base = new Date(hoy.getFullYear(), hoy.getMonth() + cal.mes, 1);
    const ini = new Date(base); ini.setDate(1 - ((base.getDay() + 6) % 7));
    const clave = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const porDia = new Map(); for (const e of ev) { const d = new Date(e.t); const k = clave(d); if (!porDia.has(k)) porDia.set(k, []); porDia.get(k).push(e); }
    const evHTML = (e) => `<a class="ca-ev ${e.ex ? 'ex' : ''} e-${esc(e.k)}" href="#trabajo/${esc(e.it.id)}" title="${esc(e.it.titulo)}">${ic(e.ex ? 'clipboard-check' : e.k === 'ok' || e.k === 'nota' ? 'circle-check' : 'file-text')}<span>${esc(e.it.titulo)}</span></a>`;
    let celdas = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(ini); d.setDate(ini.getDate() + i); if (i >= 35 && d.getMonth() !== base.getMonth()) break;
      const L = porDia.get(clave(d)) || [];
      celdas += `<div class="ca-dia ${d.getMonth() !== base.getMonth() ? 'fuera' : ''} ${+d === +hoy ? 'hoy' : ''}" role="gridcell" aria-label="${esc(d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}${L.length ? ', ' + L.length + ' entrega' + (L.length === 1 ? '' : 's') : ''}"><span class="ca-n">${d.getDate()}</span>${L.map(evHTML).join('')}</div>`;
    }
    const prox = ev.filter((e) => e.t >= +hoy && e.t < +hoy + 15 * 864e5);
    const asig = (e) => asignatura(e.it.asig)?.corto || e.it.asig;
    const mesTxt = base.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); const mesT = mesTxt.charAt(0).toUpperCase() + mesTxt.slice(1);
    // Móvil: en la cuadrícula no cabe el título, así que debajo va la lista del mes
    const delMes = ev.filter((e) => { const d = new Date(e.t); return d.getMonth() === base.getMonth() && d.getFullYear() === base.getFullYear(); });
    const mesHTML = delMes.length ? `<section class="ca-prox ca-mes" aria-label="Entregas de ${esc(mesT)}"><h3>${esc(mesT)}</h3><ul>${delMes.map((e) => `<li><a href="#trabajo/${esc(e.it.id)}"><span class="ca-f">${esc(new Date(e.t).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }))}</span><b>${esc(e.it.titulo)}</b><span class="au-small">${esc(asig(e))}${e.ex ? ' · examen' : ''}</span></a></li>`).join('')}</ul></section>` : '';
    el.innerHTML = barraSup('cal') + `<div class="au-page ca">
      <div class="au-crumbs"><a href="#inicio">Inicio</a> › <a href="#asignaturas">Curso</a> › <span aria-current="page">Calendario</span></div>
      <h2>${ic('calendar-days')} Calendario</h2>
      <p class="au-small">${rol === 'profesor' ? 'Fechas de entrega y exámenes publicados del curso.' : 'Tus fechas de entrega y exámenes de todas las asignaturas.'}</p>
      <section class="ca-prox" aria-label="Próximos 15 días"><h3>Próximos 15 días</h3>${prox.length ? `<ul>${prox.map((e) => `<li><a href="#trabajo/${esc(e.it.id)}"><span class="ca-f">${esc(new Date(e.t).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))}</span><b>${esc(e.it.titulo)}</b><span class="au-small">${esc(asig(e))}${e.ex ? ' · examen' : ''}</span>${e.txt ? `<span class="au-est e-${esc(e.k)}">${esc(/^Para el /.test(e.txt) ? 'Hasta las ' + new Date(e.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : e.txt)}</span>` : ''}</a></li>`).join('')}</ul>` : '<p class="au-vacio">Nada en los próximos 15 días.</p>'}</section>
      <div class="ca-cab"><button class="btn small" data-au="calMes" data-d="-1" aria-label="Mes anterior">${ic('chevron-left')}</button><h3 aria-live="polite">${esc(mesT)}</h3><button class="btn small" data-au="calMes" data-d="1" aria-label="Mes siguiente">${ic('chevron-right')}</button>${cal.mes ? `<button class="btn small" data-au="calHoy">Hoy</button>` : ''}</div>
      <div class="ca-grid" role="grid"><div class="ca-sem" role="row">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => `<span role="columnheader">${x}</span>`).join('')}</div><div class="ca-dias" role="row">${celdas}</div></div>${mesHTML}
    </div>`;
  }

  // Un elemento visible (para laboratorios que se abren fuera de la página del elemento: «Encuentra la avería»).
  function elemento(id) {
    const it = st.items.get(id); if (!it) return st.listo.items ? { noExiste: true } : null;
    if (rol === 'alumno' && (!it.publicado || (it.pub && it.pub > Date.now()))) return { noExiste: true };
    return { it, rol, trabajo: st.trabajos.get(id) || null, nota: st.notas.get(id) || null };
  }
  return { renderItem, estado, examenEnCurso: () => ex.id, asignacionActividad, entregarActividad, iniciarIntentoActividad, entregarIntentoActividad, elemento, renderCalendario, renderMisTrabajos };
}
