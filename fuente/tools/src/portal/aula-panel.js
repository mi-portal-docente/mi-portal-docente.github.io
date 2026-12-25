// Panel del profesor · aula virtual: cursos escolares, contenido (biblioteca → curso, editor de
// materiales, tareas, proyectos y exámenes) y calificaciones (cuaderno por grupo con categorías y pesos).
import { getDoc, collection, doc, getDocs, query, where, onSnapshot, writeBatch, setDoc, updateDoc, deleteDoc, Timestamp, orderBy, serverTimestamp, deleteField } from 'firebase/firestore';
import { anotarCambiosNota } from './historial-fb.js';
import { confirmar, avisar, pedirTexto } from './dialogo.js';
import { bajasEn } from '../lms/matricula.js';
import { enlacesVivosHTML, slotCopias, rellenarCopias } from './copias-ui.js';
import { elegirYAbrirVisor } from './evidencias.js';
import { crearEvidenciasPanel } from './evidencias-panel.js';
import { idMarcas } from '../lms/marcas-evidencia.js';
import { leerResultado } from '../act/resultado.js';
import { resumenIntentos, entregasExamen, mejorIntento, contenidoConIntentos } from '../act/intentos.js';
import { escribirOportunidades, entregaGuiada, resumenEval, intentosDeEntrega, mejorIntentoLab, esEvalCircuitos } from '../circ/oportunidades.js';
import { esc, nombreArchivo } from './util.js';
import { ic } from './ico.js';
import { BIBLIOTECA, asignatura, TIPOS, CATEGORIAS, ETAPAS } from '../lms/biblioteca.js';
import { semillaAlumno, versionAlumno, subniveles } from '../lms/modelo.js';
import { valoresAlumno, sustituir } from '../lms/formula.js';
import { corregirExamen, notaRubrica, categoriaDe, fmtNota, redondea, idItem, idTrabajo, leeEnlaces, enlacesTexto, leeRubrica, rubricaTexto, csv, urlSegura, TIPOS_ENTREGA } from '../lms/modelo.js';
import { ordenarItems, nombreUnidad, textoHTML } from './aula-vistas.js';
import { respuestaTexto, solucionTexto } from './examen-ui.js';
import { resumenSalidas } from './modo-examen.js';
import { notaPorCriterio, filasCriterios, tablaPorCriterio, analizarExamen, examenAlumnoCriterio, csvAlumnoCriterio } from '../lms/analitica.js';
import { motor } from '../lms/elemento.js';
import { esItemEscape, celdaEscape, detalleEscapeHTML } from '../escape/cuaderno-escape.js'; // el avance del escape room se ve en la columna de su tarea (solo lectura)
import { estadoTrabajo, cuentaComoEntrega, ordenarVersiones, ESTADOS_TRABAJO } from '../lms/entrega.js';
import { estadoChipHTML } from './entrega-ui.js';
import { crearCorreccion } from './correccion-ui.js';
import { abrirRevisionExamen } from './revision-examen.js';
import { barraAjusteHTML } from './ajuste-ui.js';
import { limpiarDoc } from '../lms/doc-html.js';
import { copiarContenido } from './aula-copia.js';
import { hojaLecturaHTML } from './hoja-ui.js';
import { despachoLecturaHTML } from './despacho-ui.js';
import { exportarCurso, limpiarCurso } from './curso-datos.js';
import { totalCopia } from '../lms/copia.js';
import { seccionDe } from '../lms/secciones.js';
import { ordenarColumnasCalif, enriquecerCelda, htmlTablaCalif, grupoDeColumna } from './cuaderno-tabla.js';
import { noCuentanEfectivo, enCuaderno, listaConMarca, parcheEval, filtrarVista, gruposDe as gruposCabecera, apilarPorCategoria } from '../lms/evaluable.js';
import { VIV_EV } from '../viv/indice.js';
import { pctLabs, LABS_PCT } from '../lms/pct-labs.js';
import { metaLab, metaPct, metaItem, nombreCompleto, familiaLab } from '../lms/nombres-calif.js';
import { numeroTemaDe } from './cuaderno-tabla.js';
import { calcularAjuste, ajusteDe, ajustesDe, soloAjustes, claveRespuesta } from '../lms/ajustes.js';

// Elementos que entregan «Aciertos: a/t» (actividades de clase y motores entregables: explicación, laboratorios…)
const conResultado = (t) => t === 'actividad' || !!motor(t)?.entregable;

const pad = (n) => String(n).padStart(2, '0');
const fFecha = (t) => (t ? new Date(t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const aLocal = (t) => { if (!t) return ''; const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const deLocal = (v) => (v ? new Date(v).getTime() : null);
// v5 · 6d: botones de subniveles de un apartado de la rúbrica de una abierta (0 incluido: nunca todo o nada)
const NIV4 = ['Sin hacer', 'Insuficiente', 'Suficiente', 'Bien', 'Excelente'];
function nivelesBotones(qid, i, rc) {
  const L = subniveles(rc.p, rc.paso); const cuatro = !(Number(rc.paso) > 0 && Number(rc.p) / Number(rc.paso) <= 12);
  return L.map((v, k) => `<button type="button" class="btn tiny" data-ap-qn="${esc(qid)}|${i}|${v}" title="${esc(cuatro ? (k && rc.niveles?.[k - 1] ? rc.niveles[k - 1] : NIV4[k]) + ' · ' + fmtNota(v) : fmtNota(v) + ' puntos')}">${cuatro ? k : esc(fmtNota(v))}</button>`).join('');
}

export function cursoSugerido(d = new Date()) { const y = d.getFullYear(); const a = d.getMonth() >= 6 ? y : y - 1; return `${a}/${String((a + 1) % 100).padStart(2, '0')}`; }
const idCurso = (nombre) => 'c' + String(nombre).replace(/[^0-9A-Za-z]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
async function enLotes(ops) { for (let i = 0; i < ops.length; i += 400) { const b = writeBatch(ops[i].db); ops.slice(i, i + 400).forEach((o) => o.fn(b)); await b.commit(); } }

// Nivel de evaluación de una entrega del laboratorio: Circuitos usa el mismo id (nN); Vivienda entrega v7–v9 los niveles ve1–ve3.
const baseEval = (prac) => (esEvalCircuitos(prac) ? prac : VIV_EV.find((e) => e.entrega === prac)?.id || '');

export function crearAulaPanel({ db, aula, ps, nombreGrupo, tituloPractica, guardarApartados }) {
  const A = { el: null, sub: null, cursoEdit: null, asig: null, edit: null, preguntas: [], gGrupo: '', gAsig: '', gUnsubs: [], trabajos: new Map(), notas: new Map(), evid: {}, listoG: false, abierta: null, cargaEx: new Map(), msg: '' };
  // «Todo el trabajo» (todo, como siempre) o «Evaluable» (solo lo que cuenta). Solo cambia lo que se ve.
  try { A.medias = localStorage.getItem('ap.medias') !== '0'; } catch (e) { A.medias = true; }
  try { A.vistaEval = localStorage.getItem('ap.vistaEval') === 'evaluable' ? 'evaluable' : 'todo'; } catch (e) { A.vistaEval = 'todo'; }
  A.verAl = null; A.evalMsg = ''; A.derCrit = false; try { A.derOpc = localStorage.getItem('ap.derOpc') === '1'; } catch (e) { A.derOpc = false; }
  const st = aula.st;
  const $ = (s) => A.el && A.el.querySelector(s);
  const cursos = () => [...st.cursos.values()].sort((a, b) => b.nombre.localeCompare(a.nombre));
  const curso = () => st.cursos.get(st.cursoSel) || null;
  const gruposDe = (cursoId, asig) => [...ps.grupos.values()].filter((g) => (!asig || (g.asignaturas || []).includes(asig)) && (g.curso ? g.curso === cursoId : true)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;

  // =============================================================== estructura
  function render(B, sub, extra) {
    A.key = '';
    A.el = B.closest('.pn') || B; A.sub = sub;
    if (!['notas', 'analitica', 'evidencias'].includes(sub)) pararGrupo(); if (!['notas', 'evidencias'].includes(sub)) A.desdeEvid = false;
    if (sub !== 'notas') A.corr = false;
    B.innerHTML = `<div id="apBody"></div>`;
    pintar();
  }
  function pintar(forzar = false) {
    const B = $('#apBody'); if (!B) return;
    if (!st.listo.cursos) { B.innerHTML = '<p class="pn-small">Cargando…</p>'; return; }
    if (A.sub === 'cursos') B.innerHTML = cursosHTML();
    if (A.sub === 'notas' && A.corr && corr.activa) {
      const g = grupoSel(); if (g) escucharGrupo(g);
      if (!A.listoG) { B.innerHTML = '<p class="pn-small">Cargando…</p>'; return; }
      corr.pintar(B, forzar); return;
    }
    if (A.sub === 'notas') {
      // Con datos nuevos solo se repinta la tabla: el detalle (lo que el profesor está calificando) no se toca.
      const g = grupoSel(); const key = g ? `${g.id}|${asigGrupo(g)}` : '';
      const W = $('#apTablaW');
      if (!forzar && W && A.key === key && A.listoG) { if (A.vistaNotas === 'criterio') { pintarCriterios(g); return; } W.innerHTML = tablaNotas(g, A.gAsig) || W.innerHTML; { const L = $('#apLabsNo'); if (L) L.innerHTML = ocultasHTML(g, A.gAsig, !!L.querySelector('details[open]')); } const D = $('#apDetalle'); if (D && !D.querySelector('form')) pintarDetalle(); return; }
      A.key = key; B.innerHTML = notasHTML(); if (A.vistaNotas === 'criterio') pintarCriterios(g); else pintarDetalle();
    }
    if (A.sub === 'evidencias') { const g = grupoSel(); if (g) { asigGrupo(g); escucharGrupo(g); } const f = document.activeElement; const foco = B.contains(f) && f.dataset?.ap ? `[data-ap="${f.dataset.ap}"]${f.dataset.col ? `[data-col="${CSS.escape(f.dataset.col)}"]` : ''}${f.dataset.n ? `[data-n="${f.dataset.n}"]` : ''}` : ''; B.innerHTML = evid.html(); const cl = B.querySelector('.ev-cl.on'); if (cl) { const w = cl.parentElement; w.scrollLeft = cl.offsetLeft - w.offsetLeft - 24; } if (foco) B.querySelector(foco)?.focus({ preventScroll: true }); }
    if (A.sub === 'analitica') { const f = document.activeElement; const id = f?.dataset?.apF; B.innerHTML = analiticaHTML(); if (id) $(`[data-ap-f="${id}"]`)?.focus(); }
  }
  window.addEventListener('portal-aula', () => { if (A.el?.isConnected && ['cursos', 'notas', 'analitica', 'evidencias'].includes(A.sub)) pintar(); });

  // =============================================================== CURSOS ESCOLARES
  function cursosHTML() {
    const c = A.cursoEdit ? st.cursos.get(A.cursoEdit) : null;
    const asigs = c ? c.asignaturas : [];
    const form = `<section class="pn-card"><h3>${c ? 'Editar curso escolar' : 'Nuevo curso escolar'}</h3>
      <p class="pn-small">Cada curso eliges qué asignaturas de la Biblioteca impartes (también puedes hacerlo con «Añadir al curso» en la Biblioteca y «Quitar del curso» en Curso). Los grupos, las tareas y los exámenes van dentro del curso escolar: el curso que viene no tendrás que duplicar nada, solo copiar.</p>
      <form id="apCursoForm" class="pn-form pn-gform" autocomplete="off">
        <label class="pn-f">Curso escolar<input name="nombre" maxlength="20" required placeholder="2026/27" value="${esc(c?.nombre || (st.cursos.size ? '' : cursoSugerido()))}" ${c ? 'readonly' : ''}></label>
        <div class="pn-gf-cols">${ETAPAS.map((e) => `<fieldset class="pn-f"><legend>${esc(e)}</legend>${BIBLIOTECA.filter((a) => a.etapa === e).map((a) => `<label class="pn-chk"><input type="checkbox" name="asig" value="${esc(a.id)}" ${asigs.includes(a.id) ? 'checked' : ''}> ${a.icon} ${esc(a.corto)} <span class="pn-small">${esc(a.nombre)}</span></label>`).join('')}</fieldset>`).join('')}</div>
        ${c ? '' : `<label class="pn-f">Copiar el contenido de otro curso (como borrador)<select name="copiar">${opt('', 'No copiar nada', '')}${cursos().map((x) => opt(x.id, x.nombre, '')).join('')}</select></label>`}
        <label class="pn-chk"><input type="checkbox" name="activo" ${!c || c.activo ? 'checked' : ''}> Es el curso activo (el que aparece en «Curso», el panel y la portada)</label>
        <div class="pn-acts"><button class="btn primary" type="submit">${c ? '💾 Guardar' : '➕ Crear curso escolar'}</button>${c ? '<button class="btn" type="button" data-ap="cursoCancelar">Cancelar</button>' : ''}<span class="pn-msg" id="apCursoMsg">${esc(A.msg)}</span></div>
      </form></section>`;
    const lista = cursos().map((x) => {
      const nG = [...ps.grupos.values()].filter((g) => g.curso === x.id).length;
      return `<article class="pn-grupo ${x.activo ? '' : 'off'}" data-curso="${esc(x.id)}"><div class="pn-gh"><h3>📅 ${esc(x.nombre)}</h3><span class="pn-est ${x.activo ? 'si' : 'no'}">${x.activo ? 'Curso activo' : x.cerrado ? `Cerrado el ${fFecha(x.cerrado.toMillis?.() ?? x.cerrado)}` : 'Archivado'}</span></div>
        <div class="ap-chips">${(x.asignaturas || []).map((id) => { const a = asignatura(id); return `<span class="ap-chip" style="--c:${a?.color || '#888'}">${a?.icon || ''} ${esc(a?.corto || id)}</span>`; }).join('') || '<span class="pn-small">Sin asignaturas</span>'}</div>
        <div class="pn-small">👥 ${nG} grupo${nG === 1 ? '' : 's'}${x.id === st.cursoSel ? ` · 📚 ${st.items.size} elemento${st.items.size === 1 ? '' : 's'}` : ''}</div>
        <div class="pn-acts">${x.activo ? '' : '<button class="btn" data-ap="cursoActivar">▶ Hacer activo</button>'}<button class="btn" data-ap="cursoEditar">✏️ Asignaturas</button><a class="btn" href="#asignaturas" data-ap="cursoVer">📅 Ver en Curso</a>${x.cerrado ? '' : '<button class="btn" data-ap="cursoCerrar" title="Fin de curso: las evidencias se conservan 6 meses desde el cierre">🔒 Cerrar curso</button>'}</div></article>`;
    }).join('');
    return form + `<div class="pn-grupos">${lista || '<p class="pn-vacio">Todavía no hay cursos escolares. Crea el primero arriba.</p>'}</div>`;
  }
  async function guardarCurso(f) {
    const fd = new FormData(f); const msg = $('#apCursoMsg');
    const nombre = String(fd.get('nombre') || '').trim(); const asignaturas = fd.getAll('asig').map(String); const activo = !!fd.get('activo');
    if (!/^\d{4}\/\d{2}$/.test(nombre)) { msg.textContent = 'Escribe el curso así: 2026/27'; msg.className = 'pn-msg ko'; return; }
    if (!asignaturas.length) { msg.textContent = 'Marca al menos una asignatura.'; msg.className = 'pn-msg ko'; return; }
    const id = A.cursoEdit || idCurso(nombre);
    if (!A.cursoEdit && st.cursos.has(id)) { msg.textContent = 'Ese curso escolar ya existe.'; msg.className = 'pn-msg ko'; return; }
    msg.textContent = 'Guardando…'; msg.className = 'pn-msg';
    try {
      const b = writeBatch(db); const prev = st.cursos.get(id);
      b.set(doc(db, 'cursos', id), { nombre, asignaturas, activo, pesos: prev?.pesos || {}, creado: prev?.creado || Date.now(), ...(prev?.cerrado && !activo ? { cerrado: prev.cerrado } : {}) });
      if (activo) for (const x of st.cursos.values()) if (x.id !== id && x.activo) b.update(doc(db, 'cursos', x.id), { activo: false });
      await b.commit();
      const copiar = fd.get('copiar'); let n = 0;
      if (copiar) n = await copiarCurso(copiar, id, asignaturas);
      A.cursoEdit = null; A.msg = `✔ Curso ${nombre} guardado${copiar ? ` · ${n} elementos copiados como borrador` : ''}.`;
      if (activo || !st.cursoSel) aula.elegirCurso(id);
      pintar();
    } catch (e) { msg.textContent = '❌ No se ha podido guardar (' + (e?.code || e?.message || 'error') + ').'; msg.className = 'pn-msg ko'; }
  }
  // Copia los elementos de un curso a otro (sin grupos y sin publicar), con sus exámenes y claves.
  // v5: la copia está en aula-copia.js (también la usa la Biblioteca); además copia el origen en Drive
  const copiarCurso = (origen, destino, asignaturas) => copiarContenido({ db, aula, origen, destino, asignaturas });
  async function accionCurso(acc, c) {
    try {
      if (acc === 'cursoEditar') { A.cursoEdit = c.id; A.msg = ''; pintar(); A.el.scrollIntoView?.({ block: 'start' }); return; }
      if (acc === 'cursoVer') { aula.elegirCurso(c.id); return; }
      if (acc === 'cursoActivar') {
        if (c.cerrado && !(await confirmar(`${c.nombre} está cerrado. ¿Volver a abrirlo y hacerlo activo?\n\nEl plazo de conservación de 6 meses empezará de nuevo cuando lo vuelvas a cerrar.`, { aceptar: 'Reabrir' }))) return;
        const b = writeBatch(db); for (const x of st.cursos.values()) b.update(doc(db, 'cursos', x.id), x.id === c.id ? { activo: true, cerrado: deleteField() } : { activo: false }); await b.commit(); aula.elegirCurso(c.id); return;
      }
      // P1: un curso no se borra; se CIERRA. Las evidencias se conservan como mínimo 6 meses desde el cierre
      // (Manual de evaluación del centro, §11.2) y solo entonces se puede hacer la «Limpieza».
      if (acc === 'cursoCerrar') {
        if (!(await confirmar(`¿Cerrar el curso escolar ${c.nombre}?\n\nDejará de ser el curso activo. Todas las entregas, notas y registros se conservan. La limpieza solo será posible pasados 6 meses desde hoy y después de exportar la copia.`, { aceptar: 'Cerrar curso' }))) return;
        await updateDoc(doc(db, 'cursos', c.id), { activo: false, cerrado: serverTimestamp() });
      }
    } catch (e) { alert('No se ha podido completar la acción (' + (e?.code || 'error') + ').'); }
  }

  // =============================================================== CONTENIDO
  function asigsCurso() { const c = curso(); return c ? c.asignaturas || [] : []; }
  function asigSel() { const L = asigsCurso(); if (!L.includes(A.asig)) A.asig = L[0] || null; return A.asig; }


  async function copiarDe(asig) {
    const otros = cursos().filter((c) => c.id !== st.cursoSel);
    if (!otros.length) { alert('No hay otro curso escolar del que copiar.'); return; }
    const nombre = await pedirTexto(`¿De qué curso copio el contenido de ${asignatura(asig)?.corto}? Escribe el curso (${otros.map((c) => c.nombre).join(', ')}).`, { valor: otros[0].nombre });
    const o = otros.find((c) => c.nombre === String(nombre || '').trim()); if (!o) return;
    const n = await copiarCurso(o.id, st.cursoSel, [asig]);
    alert(`✔ ${n} elementos copiados como borrador.`);
  }

  // Vista de corrección (fase 10)
  const corr = crearCorreccion({ db, st, A, grupoSel: () => grupoSel(), filas: (g, a) => filas(g, a), $, pintarTodo: (f) => pintar(f), textoHTML });

  // =============================================================== CALIFICACIONES
  function grupoSel() { const g = ps.grupos.get(A.gGrupo); if (g) return g; const L = [...ps.grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); A.gGrupo = L[0]?.id || ''; return L[0] || null; }
  function asigGrupo(g) { const L = (g?.asignaturas || []).filter((x) => asignatura(x)); if (!L.includes(A.gAsig)) A.gAsig = L[0] || ''; return A.gAsig; }
  function escucharGrupo(g) {
    // Fase 14: los trabajos (que pueden pesar mucho por el documento) solo de la asignatura elegida; las notas, del grupo.
    const asig = asigGrupo(g); const clave = g.id + '|' + asig;
    if (A.gEsc === clave) return; pararGrupo(); A.gEsc = clave; A.listoG = false;
    if (g.curso && g.curso !== st.cursoSel) aula.elegirCurso(g.curso);
    let n = 0; const listo = () => { if (++n >= 2) A.listoG = true; pintar(); };
    let una = [false, false];
    A.gUnsubs.push(onSnapshot(asig ? query(collection(db, 'trabajos'), where('grupo', '==', g.id), where('asig', '==', asig)) : query(collection(db, 'trabajos'), where('grupo', '==', g.id)), (qs) => { A.trabajos = new Map(); qs.forEach((d) => { const x = d.data({ serverTimestamps: 'estimate' }); A.trabajos.set(d.id, { id: d.id, ...x, fecha: x.fecha?.toMillis?.() ?? (+x.fecha || null), inicio: x.inicio?.toMillis?.() ?? (+x.inicio || null) }); }); if (!una[0]) { una[0] = true; listo(); } else pintar(); }, () => { }));
    A.gUnsubs.push(onSnapshot(query(collection(db, 'notas'), where('grupo', '==', g.id)), (qs) => { if (una[1] && A.notas) anotarCambiosNota(db, 'notas', A.notas, qs); A.notas = new Map(); qs.forEach((d) => A.notas.set(d.id, { id: d.id, ...d.data() })); if (!una[1]) { una[1] = true; listo(); } else pintar(); }, () => { }));
    A.evid = {}; A.gUnsubs.push(onSnapshot(doc(db, 'claves', idMarcas(g.id)), (d) => { A.evid = (d.exists() && d.data().m) || {}; pintar(); }, () => { }));
    // Escape room (solo lectura): avance guardado de cada alumno y puertas abiertas, para verlo como entrega en la columna de su tarea.
    A.escape = new Map(); A.escapePuertas = new Map();
    A.gUnsubs.push(onSnapshot(query(collection(db, 'escape'), where('grupo', '==', g.id)), (qs) => { A.escape = new Map(qs.docs.map((d) => [d.id, d.data()])); pintar(); }, () => { A.escape = new Map(); }));
    A.gUnsubs.push(onSnapshot(collection(db, 'escapeAbre'), (qs) => { A.escapePuertas = new Map(); for (const d of qs.docs) { const x = d.data(); const al = String(x.al || ''); if (!al.startsWith(g.id + '_')) continue; const k = al; const S = A.escapePuertas.get(k) || new Set(); S.add(x.esc); A.escapePuertas.set(k, S); } pintar(); }, () => { A.escapePuertas = new Map(); }));
  }
  function pararGrupo() { A.gUnsubs.forEach((f) => { try { f(); } catch (e) { } }); A.gUnsubs = []; A.gEsc = null; }
  const FAM_NOMBRE = { circ: 'Circuitos', viv: 'Vivienda', esp: 'ESP32' };
  function columnas(g, asig) {
    const cols = ordenarItems([...st.items.values()].filter((it) => it.asig === asig && enCuaderno(it) && (it.grupos || []).includes(g.id)))
      .map((it) => ({ k: it.id, it, cat: it.categoria || categoriaDe(it.tipo), titulo: it.titulo, ...metaItem(it, seccionDe(it), numeroTemaDe(it.titulo)) }));
    if (asig === 'eee') {
      const labs = [...new Set(ps.entregas.filter((e) => e.grupo === g.id).map((e) => e.practica))].sort();
      labs.forEach((p) => { const m = metaLab(p, window.PORTAL_CATALOGO || {}); cols.push({ k: 'lab:' + p, lab: p, cat: 'practicas', titulo: tituloPractica(p), ...m }); });
      // «% de prácticas realizadas» (guiadas + autónomas) de cada laboratorio donde el grupo ya ha entregado algo
      const FAM = { circ: /^[can]\d+$/, viv: /^v\d+$/, esp: /^p\d+$/ };
      for (const [id, nombre] of LABS_PCT) if (labs.some((p) => FAM[id].test(p))) cols.push({ k: 'pct:' + id, pct: id, cat: 'practicas', titulo: nombre + ' · % de prácticas realizadas', ...metaPct(id), nota: 'Cuántas prácticas guiadas y autónomas ha hecho cada alumno sobre el total del laboratorio. No es una nota.' });
    }
    return cols;
  }
  const nProyectos = () => (window.PORTAL_CATALOGO?.proyectos || []).length;
  function celda(g, c, n) {
    if (c.media) { const N = c.fuentes.map((f) => enriquecerCelda({ ...celda(g, f, n), _n: n })).filter((v) => v.nota != null && (v.estado === 'nota' || v.auto)).map((v) => Number(v.nota)); return N.length ? { estado: 'media', nota: redondea(N.reduce((a, b) => a + b, 0) / N.length, 2), n: N.length } : { estado: 'media', n: 0 }; }
    if (c.pct) { const r = pctLabs(ps.entregas.filter((x) => x.grupo === g.id && x.numero === n), nProyectos())[c.pct]; return { estado: 'pct', pct: r.pct, hechas: r.hechas, total: r.total }; }
    if (c.lab) { const e = ps.entregas.filter((x) => x.grupo === g.id && x.numero === n && x.practica === c.lab).sort((a, b) => b.fecha - a.fecha)[0]; if (!e) return { estado: 'nada' }; return e.nota != null ? { nota: e.nota, pub: true, estado: 'nota', entrega: e } : { estado: 'entregado', entrega: e, pub: true }; }
    const id = idTrabajo(c.k, g.id, n); const nt = A.notas.get(id); const tr = A.trabajos.get(id);
    if (esItemEscape(c.it) && !tr) { const al = `${g.id}_${n}`; const ce = celdaEscape(A.escape?.get(al), A.escapePuertas?.get(al)); if (ce) return nt && nt.nota != null ? { ...ce, nota: nt.nota, pub: nt.publicada, estado: 'nota' } : ce; }
    if (tr?.estado === 'devuelto') return { estado: 'devuelto', tr, nota: nt?.nota };
    if (nt && nt.nota != null && tr?.estado !== 'borrador') return { nota: nt.nota, pub: nt.publicada, estado: 'nota', tr };
    if (tr?.estado === 'borrador') return { estado: 'borrador', tr };
    if (tr) return { estado: tr.estado === 'en_curso' ? 'curso' : 'entregado', tr, tarde: c.it?.fechaEntrega && tr.fecha > c.it.fechaEntrega };
    return { estado: 'nada' };
  }
  // Nº de lista de la clase. Los de baja en esta asignatura no salen, salvo los que ya tienen trabajo o nota en ella (se conservan, marcados).
  function filas(g, asig = asigGrupo(g)) {
    const max = Math.max(g.alumnos || 25, ...[...A.trabajos.values(), ...A.notas.values()].map((x) => x.numero || 0));
    const baja = bajasEn(g.apartados, asig); const conDatos = new Set(); if (baja.size) for (const x of [...A.trabajos.values(), ...A.notas.values()]) if (x.asig === asig && x.numero) conDatos.add(x.numero);
    return Array.from({ length: Math.min(40, max) }, (_, i) => i + 1).filter((n) => !baja.has(n) || conDatos.has(n));
  }
  // v5: el cuaderno ya no calcula medias ponderadas (los pesos antiguos de cursos/{id}.pesos se conservan, sin usarse).
  function notasHTML() {
    const g = grupoSel();
    if (!g) return '<p class="pn-vacio">Todavía no hay grupos.</p>';
    const asig = asigGrupo(g); escucharGrupo(g);
    const bar = `<div class="pn-bar"><label>Grupo <select data-ap-f="gGrupo">${[...ps.grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((x) => opt(x.id, x.nombre + (st.cursos.get(x.curso || '') ? ' · ' + st.cursos.get(x.curso).nombre : ''), g.id)).join('')}</select></label>
      <label>Asignatura <select data-ap-f="gAsig">${(g.asignaturas || []).filter((x) => asignatura(x)).map((x) => opt(x, asignatura(x).corto, asig)).join('')}</select></label>
      <span class="ap-vista ap-top-dup" role="tablist" aria-label="Vista del cuaderno"><button type="button" role="tab" class="ap-vista-b ${A.vistaNotas === 'criterio' ? '' : 'on'}" aria-selected="${A.vistaNotas !== 'criterio'}" data-ap="vistaNotas" data-v="actividad">${ic('table')} Por actividad</button><button type="button" role="tab" class="ap-vista-b ${A.vistaNotas === 'criterio' ? 'on' : ''}" aria-selected="${A.vistaNotas === 'criterio'}" data-ap="vistaNotas" data-v="criterio">${ic('list-checks')} Por criterio</button></span>
      <span class="ap-vista ap-veval ap-top-dup" role="tablist" aria-label="Qué notas ver"><button type="button" role="tab" class="ap-vista-b ${A.vistaEval === 'evaluable' ? '' : 'on'}" aria-selected="${A.vistaEval !== 'evaluable'}" data-ap="vistaEval" data-v="todo" title="Todo lo que han hecho y sus notas">${ic('layers')} Todo el trabajo</button><button type="button" role="tab" class="ap-vista-b ${A.vistaEval === 'evaluable' ? 'on' : ''}" aria-selected="${A.vistaEval === 'evaluable'}" data-ap="vistaEval" data-v="evaluable" title="Solo lo marcado como «Cuenta» para la evaluación">${ic('graduation-cap')} Evaluable</button></span>
      <span class="pn-grow"></span>${menusHTML(null, ' ap-top-dup')}</div>`;
    if (!A.listoG || !st.listo.items) return bar + '<p class="pn-small">Cargando…</p>';
    if (A.vistaNotas === 'criterio') return bar + `<p class="pn-small">Una fila por nº de lista y una columna por criterio: en cada casilla, las notas de las actividades de ese criterio (sin medias ni porcentajes; la calificación final la calcula QE). Las preguntas de los exámenes cuentan en su criterio.</p><div class="ap-tabla-wrap" id="apCritW"><p class="pn-small">Cargando…</p></div>`;
    const nNo = noCuentanEfectivo(st.secConf, asig, columnas(g, asig).filter((c) => !c.pct)).size;
    const infoEval = A.vistaEval === 'evaluable'
      ? `<p class="ap-eval-info">${ic('graduation-cap')} <span><b>Evaluable</b>: solo lo que cuenta para la evaluación${nNo ? ` (${nNo} ${nNo === 1 ? 'actividad oculta' : 'actividades ocultas'})` : ''}. Ocultar no borra ni cambia ninguna nota ni entrega.</span></p>`
      : (A.evalMsg ? `<p class="ap-eval-info">${esc(A.evalMsg)}</p>` : '');
    const t = tablaNotas(g, asig);
    if (!t) return bar + infoEval + `<p class="pn-vacio">Todavía no hay tareas, proyectos ni exámenes de ${esc(asignatura(asig)?.corto || asig)} asignados a ${esc(g.nombre)}.</p>`;
    const ocu = ocultasHTML(g, asig);
    return bar + infoEval + `<p class="pn-small ap-ayuda-tabla">Clic en una casilla para ver la entrega y calificar. Clic en el nº de lista para ver todo lo del alumno. Columnas agrupadas por tema (y al final las prácticas 3D). <b>Negrita</b> = nota publicada · <i>cursiva</i> = sin publicar · cifra en gris = nota automática de la actividad (la que vio el alumno; «Poner notas» la deja oficial, sin publicar). Aquí solo se ve la nota de cada actividad: la calificación por criterios se calcula en SuperProfe y en QE.</p>
      <div class="ap-libro"><div class="ap-tabla-wrap" id="apTablaW">${t}</div><aside id="apDetalle" class="pn-det"></aside></div><div id="apLabsNo">${ocu}</div>`;
  }
  // Columnas del cuaderno. Las prácticas de laboratorio que NO se evalúan (por defecto, todas salvo la evaluación) no son
  // columnas de nota: se devuelven aparte en «ocultas» (siguen en Firestore, en «Entregas» y en «Exportar todo»; se
  // vuelven a ver con «Se evalúa»). En su lugar va una columna «% de prácticas realizadas» por laboratorio.
  function colsCalif(g, asig) {
    const raw = columnas(g, asig).map((c) => (c.it?.unidad ? { ...c, it: { ...c.it, unidadNombre: nombreUnidad(c.it.asig, c.it.unidad) } } : c));
    const no = noCuentanEfectivo(st.secConf, asig, raw);
    const ocultas = raw.filter((c) => c.lab && no.has(c.k)).map((c) => ({ ...c, _noeval: true }));
    const o = ordenarColumnasCalif(raw.filter((c) => !(c.lab && no.has(c.k))), st.temas || new Map());
    const cols = filtrarVista(o.cols, no, A.vistaEval).map((c) => (no.has(c.k) ? { ...c, _noeval: true } : c));
    // Media por grupo (informativa, solo si el grupo tiene 2 o más columnas con nota que cuentan)
    let conMedias = cols;
    if (A.medias) {
      conMedias = []; const por = new Map(); for (const c of cols) { const id = c.grupo?.id; if (!por.has(id)) por.set(id, []); por.get(id).push(c); }
      for (const [id, L] of por) {
        conMedias.push(...L);
        const F = L.filter((c) => !c._noeval && !c.pct && !c.media); if (F.length < 2) continue;
        const gt = L[0].grupo?.titulo || '';
        conMedias.push({ k: 'med:' + id, media: id, fuentes: F, cat: 'media', grupo: L[0].grupo, tipo: 'Media', corto: '', titulo: 'Media', nota: `Media de las notas que cuentan en «${gt}» (${F.length} columnas). Solo informativa: no se guarda; la nota final la calcula QE.` });
      }
    }
    return { cols: conMedias, ocultas, grupos: gruposCabecera(conMedias) };
  }
  // Lista plegable bajo la tabla: prácticas de laboratorio sin nota, con «Se evalúa» para que vuelvan a ser columna.
  function ocultasHTML(g, asig, abierto = false) {
    const { ocultas } = colsCalif(g, asig); if (!ocultas.length) return '';
    return `<details class="ap-labs-no"${abierto ? ' open' : ''}><summary>${ic('flask-conical')} <span>Prácticas de laboratorio sin nota (${ocultas.length})</span></summary>
      <p class="pn-small">Por defecto, en los laboratorios solo se califica la práctica evaluable; de las demás se ve el «% de prácticas realizadas». Aquí están las que no se evalúan: sus entregas siguen guardadas (pestaña «Entregas» y «Exportar todo»). Pulsa «Se evalúa» para que vuelvan a tener columna de nota.</p>
      <ul class="ap-labs-no-l">${ocultas.map((c) => `<li data-col="${esc(c.k)}"><span>${esc(c.titulo || c.k)}</span><button type="button" class="ap-eval no" data-ap="evalToggle" aria-pressed="false" title="No se evalúa. Pulsa para que se evalúe (vuelve a ser una columna de nota; no se cambia ninguna entrega).">${ic('graduation-cap')} Se evalúa</button></li>`).join('')}</ul></details>`;
  }
  // Interruptor «Cuenta / No cuenta» de cada columna (configuración del profesor; no toca notas ni entregas).
  function evalBoton(c) {
    const si = !c._noeval;
    return `<button type="button" class="ap-eval ${si ? 'si' : 'no'}" data-ap="evalToggle" aria-pressed="${si}" title="${si ? 'Cuenta para la evaluación. Pulsa para que no cuente (solo se oculta en «Evaluable»; no se borra nada).' : 'No cuenta para la evaluación (se sigue viendo en «Todo el trabajo»). Pulsa para que cuente.'}">${ic(si ? 'circle-check' : 'circle-dashed')}<span>${si ? 'Cuenta' : 'No cuenta'}</span></button>`;
  }
  function actsColumna(c) {
    if (c.pct || c.media) return '';
    if (c.lab) return `<div class="pn-small">laboratorio</div>${evalBoton(c)}`;
    const sinPub = [...A.notas.values()].filter((n) => n.item === c.k && !n.publicada && n.nota != null).length;
    return `<div class="ap-cacts">${c.it.tipo === 'examen' ? `<button class="btn tiny" data-ap="autocorregir" title="Corregir automáticamente las entregas sin nota">${ic('zap')} Corregir</button>` : `<button class="btn tiny" data-ap="corregir" title="Vista de corrección: un alumno cada vez, con la rúbrica por niveles">${ic('clipboard-check')} Corregir</button>${conResultado(c.it.tipo) ? `<button class="btn tiny" data-ap="notasActividad" title="Poner como nota oficial (sin publicar) el resultado de la actividad a las entregas que aún no tienen nota del profesor">${ic('zap')} Poner notas</button>` : ''}`}${sinPub ? `<button class="btn tiny" data-ap="publicarNotas" title="Publicar las notas a los alumnos">${ic('megaphone')} Publicar ${sinPub}</button>` : ''}${evalBoton(c)}</div>`;
  }
  function tablaNotas(g, asig) {
    const { cols, grupos } = colsCalif(g, asig);
    if (!cols.length) return '';
    return htmlTablaCalif({
      cols: cols.map((c) => ({ ...c, _acts: actsColumna(c) })),
      grupos,
      numeros: filas(g),
      valor: (c, n) => celda(g, c, n),
      esc, ic, fmtNota, pad,
      abierta: A.abierta,
      esBaja: (n) => bajasEn(g.apartados, asig).has(n),
      verAlumno: true,
    });
  }
  const esExamenActividad = (it) => it.tipo === 'actividad' && (it.enlaces || []).some((e) => /\/actividades\/[^/]+-examen$/.test(e.u || ''));
  async function cargarExamenProfe(id) {
    if (A.cargaEx.has(id)) return A.cargaEx.get(id);
    const r = await aula.examen(id, { claves: true }); A.cargaEx.set(id, r); return r;
  }
  // «Ver todo» de un alumno: listado apilado y plegable por categoría (en vez de la tabla ancha). Solo lectura de notas;
  // las acciones de cada actividad son las mismas de la cabecera de la tabla central (misma configuración, nada se borra).
  // Panel derecho (16/12): lleva las opciones de la tabla central: elegir nº de lista, Todo el trabajo / Evaluable,
  // Por actividad / Por criterio, Medias, CSV / Copiar / Imprimir, acciones por actividad y la lista de laboratorios sin nota.
  const NOMBRE_GRUPO = (c) => c.grupo?.titulo || grupoDeColumna(c, st.temas || new Map()).titulo;
  function evalBotonDer(c) {
    const si = !c._noeval; const lab = !!c.lab;
    const txt = si ? 'Evaluable' : 'No evaluable';
    return `<button type="button" class="ap-eval ap-al-ev ${si ? 'si' : 'no'}" data-ap="evalToggle" data-col="${esc(c.k)}" aria-pressed="${si}" title="${esc(nombreCompleto(c))} · ${si ? (lab ? 'Se evalúa' : 'Cuenta para la evaluación') + '. Pulsa para que no cuente (no se borra nada).' : (lab ? 'No se evalúa' : 'No cuenta para la evaluación') + '. Pulsa para que cuente.'}">${ic(si ? 'circle-check' : 'circle-dashed')}<span class="ap-al-ev-t">${txt}</span></button>`;
  }
  function actsDer(c) {
    if (c.pct || c.media) return '';
    const dc = ` data-col="${esc(c.k)}"`;
    let h = '';
    if (!c.lab && c.it) {
      if (c.it.tipo === 'examen') h += `<button type="button" class="btn tiny" data-ap="autocorregir"${dc} title="Corregir automáticamente las entregas sin nota de esta actividad">${ic('zap')}<span class="ap-al-bt">Corregir</span></button>`;
      else {
        h += `<button type="button" class="btn tiny" data-ap="corregir"${dc} title="Vista de corrección: un alumno cada vez, con la rúbrica por niveles">${ic('clipboard-check')}<span class="ap-al-bt">Corregir</span></button>`;
        if (conResultado(c.it.tipo)) h += `<button type="button" class="btn tiny" data-ap="notasActividad"${dc} title="Poner como nota oficial (sin publicar) el resultado de la actividad a las entregas que aún no tienen nota del profesor">${ic('zap')}<span class="ap-al-bt">Poner notas</span></button>`;
      }
      const sinPub = [...A.notas.values()].filter((n) => n.item === c.k && !n.publicada && n.nota != null).length;
      if (sinPub) h += `<button type="button" class="btn tiny" data-ap="publicarNotas"${dc} title="Publicar las notas de esta actividad a los alumnos">${ic('megaphone')}<span class="ap-al-bt">Publicar ${sinPub}</span></button>`;
    }
    return `<div class="ap-al-acts">${h}${evalBotonDer(c)}</div>`;
  }
  // Menús «Exportar» y «Opciones»: los mismos en el panel del alumno y, en pantallas pequeñas, en la barra de arriba.
  function menusHTML(n, extra = '') {
    const op = (acc, icono, t, d, on) => `<button type="button" class="ap-mn-b${on ? ' on' : ''}" data-ap="${acc}"${on == null ? '' : ` aria-pressed="${on}"`}>${ic(on ? 'circle-check' : icono)}<span><b>${t}</b><small>${d}</small></span></button>`;
    return `<div class="ap-der-acc${extra}">
      <details class="ap-mn"><summary class="btn tiny">${ic('download')} Exportar ${ic('chevron-down')}</summary><div class="ap-mn-l">
        ${n == null ? '' : op('evidTodo', 'file-text', `Todo lo del nº ${pad(n)}`, 'Sus pruebas evaluables, en un solo PDF')}
        ${op('csvCriterios', 'download', 'CSV por criterios', 'Una fila por alumno, actividad y criterio')}
        ${op('csvNotas', 'table', 'CSV de la tabla', 'Una fila por alumno y una columna por actividad')}
        ${op('copiarNotas', 'copy', 'Copiar la tabla', 'Para pegarla en una hoja de cálculo')}
        ${op('imprimirNotas', 'printer', 'Imprimir', 'La tabla de todo el grupo')}</div></details>
      <details class="ap-mn"><summary class="btn tiny">${ic('settings')} Opciones ${ic('chevron-down')}</summary><div class="ap-mn-l">
        ${op('medias', 'calculator', 'Medias por grupo', 'Solo informativas: no se guardan', !!A.medias)}
        ${extra ? '' : op('derOpc', 'settings', 'Corregir y publicar', 'Muestra esos botones en cada actividad y permite cambiar si es evaluable', !!A.derOpc)}</div></details>
    </div>`;
  }
  // Barra de opciones del panel derecho (las mismas de la barra de la tabla central).
  function derBarraHTML(g, n) {
    const N = filas(g); const i = n == null ? -1 : N.indexOf(n);
    const prev = i > 0 ? N[i - 1] : null; const next = i >= 0 && i < N.length - 1 ? N[i + 1] : (i < 0 && N.length ? N[0] : null);
    const nav = `<div class="ap-der-nav" role="group" aria-label="Nº de lista">
      <button type="button" class="btn tiny" data-ap="verAlumno" data-n="${prev ?? ''}" ${prev == null ? 'disabled' : ''} title="Alumno anterior" aria-label="Alumno anterior">${ic('chevron-left')}</button>
      <label class="ap-der-sel"><span>Nº</span> <select data-der="alumno" aria-label="Ver todo de un nº de lista"><option value=""${n == null ? ' selected' : ''}>Elige…</option>${N.map((x) => `<option value="${x}"${x === n ? ' selected' : ''}>${pad(x)}</option>`).join('')}</select></label>
      <button type="button" class="btn tiny" data-ap="verAlumno" data-n="${next ?? ''}" ${next == null ? 'disabled' : ''} title="Alumno siguiente" aria-label="Alumno siguiente">${ic('chevron-right')}</button>
    </div>`;
    const tabs = `<div class="ap-der-tabs">
      <span class="ap-vista" role="tablist" aria-label="Vista del alumno"><button type="button" role="tab" class="ap-vista-b ${A.derCrit ? '' : 'on'}" aria-selected="${!A.derCrit}" data-ap="derVista" data-v="actividad">${ic('table')} Por actividad</button><button type="button" role="tab" class="ap-vista-b ${A.derCrit ? 'on' : ''}" aria-selected="${!!A.derCrit}" data-ap="derVista" data-v="criterio">${ic('list-checks')} Por criterio</button></span>
      <span class="ap-vista ap-veval" role="tablist" aria-label="Qué notas ver"><button type="button" role="tab" class="ap-vista-b ${A.vistaEval === 'evaluable' ? '' : 'on'}" aria-selected="${A.vistaEval !== 'evaluable'}" data-ap="vistaEval" data-v="todo">${ic('layers')} Todo el trabajo</button><button type="button" role="tab" class="ap-vista-b ${A.vistaEval === 'evaluable' ? 'on' : ''}" aria-selected="${A.vistaEval === 'evaluable'}" data-ap="vistaEval" data-v="evaluable">${ic('graduation-cap')} Evaluable</button></span>
    </div>`;
    const acc = menusHTML(n);
    return `<div class="ap-der-bar${n == null ? ' sin-n' : ''}">${nav}${tabs}${acc}</div>`;
  }
  // «Ver» y «Exportar» la prueba de este alumno, actividad por actividad (solo si hay algo suyo). La marca de exportada, en Evidencias.
  const evid = crearEvidenciasPanel({ db, A, ps, st, aula, columnas, grupoSel, asigGrupo, tituloPractica, pintar: (f) => pintar(f), guardarApartados });
  function botonesEvid(c, n) {
    if (c.pct || c.media) return '';
    const g = grupoSel(); const x = evid.estado(g, asigGrupo(g), c, n); const lista = x?.p === 'lista'; const q = `data-col="${esc(c.k)}" data-n="${n}"${x ? '' : ' disabled'}`; const nom = esc(nombreCompleto(c));
    return `<span class="ap-al-evi"><button type="button" class="btn tiny" data-ap="evidVer" ${q} aria-label="Ver la prueba: ${nom}" title="${x ? 'Ver lo que hizo el alumno' : 'Sin entrega'}">${ic('eye')} Ver</button><button type="button" class="btn tiny${lista ? ' ev-ya' : ''}" data-ap="evidPDF" ${q} aria-label="Exportar en PDF: ${nom}" title="${!x ? 'Sin entrega' : lista ? 'Ya está exportada. Pulsa para volver a sacarla' : x.p === 'otra' ? 'Ha cambiado desde que la exportaste' : 'Guardar en PDF la prueba de este alumno'}">${ic(lista ? 'circle-check' : 'download')} ${lista ? 'Exportada' : 'Exportar'}</button></span>`;
  }
  async function verEvidencia(k, n, imprimir) {
    const g = grupoSel(); if (!g) return; const asig = asigGrupo(g); const c = columnas(g, asig).find((y) => y.k === k); const x = c && evid.estado(g, asig, c, n);
    if (!x) { await avisar('Este alumno no ha entregado esta actividad.'); return; }
    await evid.abrirUna(g, asig, x, imprimir);
  }
  // Menús de la barra («Exportar», «Opciones»): se cierran al elegir, al pulsar fuera o con Escape.
  const cerrarMenus = (menos) => document.querySelectorAll('.ap-mn[open]').forEach((d) => { if (d !== menos) d.open = false; });
  document.addEventListener('click', (ev) => cerrarMenus(ev.target.closest?.('.ap-mn-b') ? null : ev.target.closest?.('.ap-mn')));
  document.addEventListener('keydown', (ev) => { const d = ev.key === 'Escape' && document.querySelector('.ap-mn[open]'); if (d) { d.open = false; d.querySelector('summary').focus(); } });
  // Los apartados de cada alumno salen plegados; los que abre el profesor siguen abiertos al repintar o al volver a ese alumno.
  const abiertas = new Set();
  const catAbierta = (g, n, cat) => { const k = `${g.id}|${asigGrupo(g)}|${n}|${cat}`; return ` data-cat="${esc(k)}"${abiertas.has(k) ? ' open' : ''}`; };
  document.addEventListener('toggle', (ev) => { const k = ev.target?.dataset?.cat; if (k) { if (ev.target.open) abiertas.add(k); else abiertas.delete(k); } }, true);
  function alumnoApiladoHTML(g, n) {
    const asig = asigGrupo(g); const { cols: cols0, ocultas } = colsCalif(g, asig); const cols = cols0.filter((c) => !c.media);
    // en «Todo el trabajo» también salen las prácticas de laboratorio que no se evalúan (para ver lo que ha hecho cada uno)
    const ver = A.vistaEval === 'evaluable' ? cols : cols.concat(ocultas);
    const cats = apilarPorCategoria(ver, (c) => enriquecerCelda({ ...celda(g, c, n), _n: n }));
    const txtNota = (v) => (v.estado === 'pct' ? `${v.pct} %` : v.nota != null && (v.estado === 'nota' || v.auto) ? fmtNota(v.nota) : v.estado === 'entregado' ? 'Entregado' : v.estado === 'curso' ? 'Empezado' : v.estado === 'borrador' ? 'Borrador' : v.estado === 'devuelto' ? 'Devuelto' : '—');
    const filasCat = (F) => {
      let ult = null; let h = '';
      for (const { c, v } of F) {
        const gt = NOMBRE_GRUPO(c);
        if (gt !== ult) { h += `<li class="ap-al-g" aria-hidden="true">${esc(gt)}</li>`; ult = gt; }
        const nom = c.tipo ? `${c.tipo}${c.corto ? ' · ' + c.corto : ''}` : (c.titulo || '');
        const pct = c.pct ? ' ap-al-pct' : '';
        h += `<li class="ap-al-li${A.derOpc ? ' con-opc' : ''}"><div class="ap-al-row"><button type="button" class="ap-al-f${c._noeval ? ' ap-noeval' : ''}" data-celda="${esc(c.k)}" data-n="${n}" title="${esc(nombreCompleto(c))}"><span class="ap-al-t">${esc(nom)}</span>${c.pct || A.derOpc ? '' : `<span class="ap-al-no${c._noeval ? '' : ' si'}">${c._noeval ? 'No evaluable' : 'Evaluable'}</span>`}<b class="ap-al-v${pct}${v.nota != null && Number(v.nota) < 5 && (v.estado === 'nota' || v.auto) ? ' baja' : ''}${v.auto && v.estado !== 'nota' ? ' auto' : ''}">${esc(txtNota(v))}</b></button>${botonesEvid(c, n)}${A.derOpc ? actsDer(c) : ''}</div></li>`;
      }
      return h;
    };
    const hechas = (F) => F.filter(({ v }) => (v.estado === 'pct' ? v.hechas > 0 : v.estado !== 'nada')).length;
    const cuerpo = A.derCrit ? '<div id="apDerCrit"><p class="pn-small">Cargando…</p></div>'
      : cats.length ? cats.map((k) => `<details class="ap-al-cat"${catAbierta(g, n, k.titulo)}><summary>${ic(k.icono || 'list')}<span>${esc(k.titulo)}</span><small>${hechas(k.filas)}/${k.filas.length}</small>${ic('chevron-down')}</summary><ul>${filasCat(k.filas)}</ul></details>`).join('') : '<p class="pn-small">No hay actividades en esta vista.</p>';
    // Medias por grupo (informativas), como las columnas «Media» de la tabla central
    let medias = '';
    if (A.medias && !A.derCrit) {
      const med = cols0.filter((c) => c.media);
      if (med.length) medias = `<details class="ap-al-cat ap-al-med"${catAbierta(g, n, "medias")}><summary>${ic('calculator')}<span>Medias por grupo</span><small>informativas</small>${ic('chevron-down')}</summary><ul>${med.map((c) => { const v = celda(g, c, n); return `<li class="ap-al-li"><div class="ap-al-f ap-al-fm"><span class="ap-al-t">${esc(c.grupo?.titulo || '')}</span><b class="ap-al-v">${v.n ? esc(fmtNota(v.nota)) : '—'}</b></div></li>`; }).join('')}</ul></details>`;
    }
    const ocult = A.vistaEval === 'evaluable' ? '' : ocultasHTML(g, asig);
    return `<div class="ap-al">${derBarraHTML(g, n)}<div class="ap-al-h"><div class="ap-al-num">${pad(n)}</div><div><h3>${esc(g.nombre)} · nº ${pad(n)}</h3><div class="pn-small">${A.vistaEval === 'evaluable' ? 'Evaluable: solo lo que cuenta' : 'Todo el trabajo: todo lo hecho'}</div></div><button type="button" class="btn tiny" data-ap="cerrarAl" title="Todos los alumnos" aria-label="Todos los alumnos">${ic('x')}</button></div>${cuerpo}${medias}${ocult ? `<div class="ap-der-labs">${ocult}</div>` : ''}</div>`;
  }
  // Panel sin alumno elegido: el selector de nº de lista, las mismas opciones y la lista de todos los alumnos
  // (un botón por nº de lista, sin nombres) para ir a cualquiera. Solo lectura.
  function derInicioHTML(g) {
    const asig = asigGrupo(g); const ocult = A.vistaEval === 'evaluable' ? '' : ocultasHTML(g, asig);
    const N = filas(g);
    const todos = N.length ? `<section class="ap-der-todos" aria-label="Todos los alumnos"><h3>${ic('users')}<span>Todos los alumnos</span><small>${N.length}</small></h3><div class="ap-der-todos-l">${N.map((x) => `<button type="button" class="ap-der-todo" data-ap="verAlumno" data-n="${x}" title="Ver todo lo del nº ${pad(x)}" aria-label="Ver todo lo del nº ${pad(x)}">${pad(x)}</button>`).join('')}</div></section>` : '';
    return `<div class="ap-al">${derBarraHTML(g, null)}<p class="pn-small">Elige un nº de lista aquí arriba o en la lista de abajo para ver todo lo del alumno.</p>${todos}${ocult ? `<div class="ap-der-labs">${ocult}</div>` : ''}</div>`;
  }
  // «Por criterio» de un alumno: las notas de sus actividades agrupadas por criterio (sin medias).
  async function pintarDerCrit(g, n) {
    const W = $('#apDerCrit'); if (!W) return; const asig = asigGrupo(g); const tok = (A.derTok = (A.derTok || 0) + 1);
    let reg; try { reg = await registrosCriterios(g, asig); } catch (e) { if (W.isConnected) W.innerHTML = '<p class="pn-small">No se han podido cargar las notas.</p>'; return; }
    if (tok !== A.derTok || !W.isConnected) return;
    const T = tablaPorCriterio(reg); const f = T.filas.get(n) || {};
    const nom = (c) => c || 'Sin criterio';
    W.innerHTML = T.criterios.length ? T.criterios.map((c) => { const L = f[c] || []; return `<details class="ap-al-cat"${catAbierta(g, n, 'crit:' + c)}><summary>${ic('list-checks')}<span>${esc(nom(c))}</span><small>${L.length}</small>${ic('chevron-down')}</summary><ul>${L.length ? L.map((x) => `<li class="ap-al-li"><div class="ap-al-f ap-al-fm"><span class="ap-al-t">${esc(x.actividad)}</span><b class="ap-al-v${Number(x.nota) < 5 ? ' baja' : ''}">${esc(fmtNota(x.nota))}</b></div></li>`).join('') : '<li class="pn-small ap-al-vacio">Sin notas en este criterio.</li>'}</ul></details>`; }).join('') + '<p class="pn-small">Notas de cada actividad por criterio, sin medias: la calificación final la calcula QE.</p>' : '<p class="pn-vacio">Todavía no hay notas en este grupo y asignatura.</p>';
  }
  const volverAlHTML = (n) => `<div class="ap-der-volver">${A.desdeEvid ? `<a class="btn tiny primary" href="#panel/evidencias">${ic('arrow-left')} Volver a Evidencias</a>` : ''}<button type="button" class="btn tiny" data-ap="volverAl">${ic('arrow-left')} Volver a todo lo del nº ${pad(n)}</button></div>`;
  function pintarDetalle() {
    const D = $('#apDetalle'); if (!D) return;
    const g = grupoSel(); const ab = A.abierta;
    if (!ab && g && A.verAl != null) { D.innerHTML = alumnoApiladoHTML(g, A.verAl); if (A.derCrit) pintarDerCrit(g, A.verAl); return; }
    if (!ab || !g) { D.innerHTML = g && A.listoG ? derInicioHTML(g) : '<p class="pn-small">Elige una casilla del cuaderno o un nº de lista para ver todo lo del alumno.</p>'; return; }
    const pinB = `<button class="btn small" data-ap="pinReset" title="Si el alumno ha olvidado su PIN">🔑 Reiniciar PIN del nº ${pad(ab.n)}</button>`;
    if (ab.k.startsWith('lab:')) {
      const prac = ab.k.slice(4);
      const e = ps.entregas.filter((x) => x.grupo === g.id && x.numero === ab.n && x.practica === prac).sort((a, b) => b.fecha - a.fecha)[0];
      let extra = '';
      const base = baseEval(prac);
      if (base) {
        const alId = `${g.id}_${ab.n}`; const R = resumenEval(g.apartados, base, alId, e); const L = intentosDeEntrega(e); const mj = mejorIntentoLab(L);
        extra = `<div class="pn-inf ap-ex"><b>Oportunidades:</b> ha usado ${R.usados} de ${R.max}${L.length ? `<ul class="pn-small">${L.map((x) => `<li>Intento ${esc(x.k)}: ${esc(x.a)}/${esc(x.t)} · nota ${esc(fmtNota(x.n))}${x.g ? ' · <span class="ap-gd">guiado</span>' : ''}${mj && mj.k === x.k && L.length > 1 ? ' · <b>la mejor (la que cuenta)</b>' : ''}</li>`).join('')}</ul>` : e ? '' : '<div class="pn-small">Todavía no ha entregado.</div>'}
        <div class="pn-acts"><button class="btn small" type="button" data-ap="masIntentoLab">${ic('rotate-ccw')} +1 oportunidad para el nº ${pad(ab.n)}</button></div></div>`;
      }
      D.innerHTML = volverAlHTML(ab.n) + `<h3>${esc(g.nombre)} · nº ${pad(ab.n)}</h3><div class="pn-small">${esc(tituloPractica(prac))}</div>${extra}<p>Las prácticas del laboratorio (ESP32 y Circuitos) se califican en la pestaña <a href="#panel/entregas">📥 Entregas</a>.</p><div class="pn-acts">${pinB}</div>`; return;
    }
    const it = st.items.get(ab.k); if (!it) { D.innerHTML = '<p class="pn-small">Este elemento ya no existe.</p>'; return; }
    const id = idTrabajo(it.id, g.id, ab.n); const tr = A.trabajos.get(id); const nt = A.notas.get(id);
    let h = volverAlHTML(ab.n) + `<h3>${esc(g.nombre)} · nº ${pad(ab.n)}</h3><div class="pn-small">${TIPOS[it.tipo]?.icon || ''} ${esc(it.titulo)}</div>`;
    const escAl = esItemEscape(it) ? `${g.id}_${ab.n}` : null; const escS = escAl ? A.escape?.get(escAl) : null;
    if (!tr && escS && celdaEscape(escS)) h += detalleEscapeHTML(escS, A.escapePuertas?.get(escAl), ic);
    else if (!tr) h += '<p class="pn-small">Sin entrega. Puedes poner nota igualmente (p. ej., trabajo hecho en clase o en papel).</p>';
    else if (tr.tipo === 'tarea') h += `<div class="pn-small ap-est">${estadoChipHTML(estadoTrabajo(tr, nt))} · ${fFecha(tr.fecha)}${tr.nEntregas > 1 ? ` · ${tr.nEntregas}.ª entrega` : ''}${it.fechaEntrega && tr.estado === 'entregado' && tr.fecha > it.fechaEntrega ? ' · <b>con retraso</b>' : ''}</div>${tr.estado === 'borrador' ? '<p class="pn-small">Es un borrador: el alumno todavía no lo ha entregado.</p>' : ''}`;
    else h += `<div class="pn-small">${tr.estado === 'en_curso' ? '⏳ Examen empezado, sin entregar' : '📥 Entregado'} · ${fFecha(tr.fecha)}${it.fechaEntrega && tr.fecha > it.fechaEntrega ? ' · <b>con retraso</b>' : ''}</div>`;
    const det = nt?.detalle || {};
    let auto = null;
    if (esExamenActividad(it)) { // examen de una actividad 3D: intentos de este alumno y «+1 oportunidad»
      const alId = `${g.id}_${ab.n}`; const R = resumenIntentos(it.contenido, alId, tr); const L = entregasExamen(tr); const mj = mejorIntento(L);
      h += `<div class="pn-inf ap-ex"><b>Oportunidades:</b> ha usado ${R.usados} de ${R.max}${R.sinEntregar ? ` · <b>${R.sinEntregar} sin entregar</b> (se cerró o recargó a mitad)` : ''}.${L.length ? `<ul class="pn-small">${L.map((x) => `<li>Intento ${esc(x.k)}: ${esc(x.a)}/${esc(x.t)} · nota ${esc(fmtNota(x.n))}${mj && mj.k === x.k && L.length > 1 ? ' · <b>la mejor (la que cuenta)</b>' : ''}</li>`).join('')}</ul>` : ''}
        <div class="pn-acts"><button class="btn small" type="button" data-ap="masIntento">${ic('rotate-ccw')} +1 oportunidad para el nº ${pad(ab.n)}</button></div></div>`;
    }
    if (it.tipo === 'examen') {
      const ex = A.cargaEx.get(it.id);
      if (!ex) { h += '<p class="pn-small">Cargando el examen…</p>'; cargarExamenProfe(it.id).then(() => pintarDetalle()).catch(() => { }); }
      else {
        const pq = ex.examen?.preguntas || []; const k = ex.claves?.respuestas || {}; const r = tr?.respuestas || {};
        const manual = {}; pq.forEach((q) => { if (det[q.id] != null) manual[q.id] = det[q.id]; });
        const alId = `${grupoSel().id}_${ab.n}`; const V = versionAlumno(ex.examen, it.id, alId); const numEx = new Map(pq.map((q, i) => [q.id, i + 1]));
        auto = corregirExamen(pq, k, r, manual, { s: V.semilla });
        h += `<h4>Respuestas · ${esc(fmtNota(auto.puntos))} / ${esc(fmtNota(auto.max))} puntos</h4>${tr ? `<div class="pn-acts"><button class="btn small" type="button" data-ap="verExamen">${ic('clipboard-check')} Ver y corregir el examen completo</button></div>` : ''}${ex.examen?.barajar || pq.some((q) => q.tipo === 'variables') ? `<p class="pn-small ap-ver" id="apVersion">${ic('shuffle')} Su versión: ${ex.examen?.barajar ? 'preguntas y opciones en el orden que le salieron' : 'en el orden del examen'}${pq.some((q) => q.tipo === 'variables') ? ', con sus propios datos' : ''} · semilla <code>${V.semilla}</code></p>` : ''}<ol class="ap-resp">${V.preguntas.map((q) => {
          const v = r[q.id]; const txt = respuestaTexto(q, v);
          const sol = solucionTexto(q, k[q.id]);
          const p = auto.detalle[q.id]; const okk = p >= (q.puntos || 1);
          const ab = q.tipo === 'abierta';
          const resp = ab && q.extension === 'larga' && v != null ? `<div class="ap-ab dc-ro">${limpiarDoc(String(v))}</div>` : `<div>➜ <b>${esc(txt)}</b></div>`;
          const rub = ab && q.rubrica?.length ? `<table class="pn-t ap-qrub">${q.rubrica.map((rc, i) => `<tr><td>${esc(rc.c)}</td><td class="c"><span class="ap-niv" role="group" aria-label="Subniveles">${nivelesBotones(q.id, i, rc)}</span><input type="number" class="ap-qr" data-qid="${esc(q.id)}" data-ri="${i}" min="0" max="${esc(rc.p)}" step="${esc(rc.paso || 0.25)}" value="${esc(det[q.id + '_r' + i] ?? '')}"> / ${esc(fmtNota(rc.p))}</td></tr>`).join('')}</table>` : '';
          return `<li class="${ab && !(q.id in det) ? 'med' : okk ? 'ok' : p > 0 ? 'med' : 'ko'}"><div>${esc(q.tipo === 'variables' ? sustituir(q.enunciado, valoresAlumno(q.variables, V.semilla, q.id)) : q.enunciado)}${ex.examen?.barajar ? ` <span class="pn-small">(n.º ${numEx.get(q.id)} del examen)</span>` : ''}</div>${resp}${ab ? '' : `<div class="pn-small">Solución: ${esc(sol || '(manual)')}</div>`}${rub}
            <label class="pn-small">Puntos <input type="number" class="ap-qpts" data-qid="${esc(q.id)}" min="0" max="${esc(q.puntos || 1)}" step="${esc(q.paso || 0.25)}" value="${esc(p)}"> / ${esc(fmtNota(q.puntos || 1))}${q.paso ? ` <span class="pn-small">(de ${esc(fmtNota(q.paso))} en ${esc(fmtNota(q.paso))})</span>` : ''}${auto.revisar.includes(q.id) ? ' · <b>revisar</b>' : ''}</label>${ab || !tr ? '' : ajusteHTML(it, q, p, det, r, id)}</li>`;
        }).join('')}</ol>`;
        if (it.examen?.pantallaCompleta || ex.examen?.pantallaCompleta) h += salidasHTML(id);
      }
    } else if (tr) {
      if (conResultado(it.tipo)) { const r = leerResultado(tr.texto); if (r) { auto = { nota: r.nota }; h += `<div class="pn-inf ap-act">🧩 Resultado de la actividad: <b>${r.aciertos}/${r.total}</b> aciertos → nota sugerida <b>${esc(fmtNota(r.nota))}</b></div>`; } }
      h += `<div class="pn-inf"><b>Respuesta</b><div>${tr.texto ? textoHTML(tr.texto) : '<span class="pn-small">—</span>'}</div></div>${enlacesVivosHTML(tr.enlaces || [], tr.enlacesT || [])}${slotCopias(idTrabajo(it.id, g.id, ab.n))}`;
    }
    if (it.rubrica?.length) {
      h += `<h4>Rúbrica</h4><table class="pn-t ap-rub">${it.rubrica.map((r, i) => r.clase ? `<tr><td>${esc(r.c)}</td><td class="c pn-small">en clase</td></tr>` : `<tr><td>${esc(r.c)}</td><td class="c"><input type="number" class="ap-rpts" data-ri="${i}" min="0" max="${esc(r.p)}" step="0.25" value="${esc(det['r' + i] ?? '')}"> / ${esc(fmtNota(r.p))}</td></tr>`).join('')}</table>`;
    }
    const sug = auto ? auto.nota : it.rubrica?.length ? notaRubrica(it.rubrica, Object.fromEntries(it.rubrica.map((_, i) => [i, det['r' + i]]))).nota : null;
    h += `<h4>Calificación</h4><form id="apNotaForm" class="pn-form"><label class="pn-f">Nota (0–10)<input name="nota" id="apNota" type="number" min="0" max="10" step="0.01" value="${esc(nt?.nota ?? sug ?? '')}"></label>
      <label class="pn-f">Comentario para el alumno<textarea name="comentario" maxlength="2000" rows="3">${esc(nt?.comentario || '')}</textarea></label>
      <label class="pn-chk"><input type="checkbox" name="publicada" ${nt ? (nt.publicada ? 'checked' : '') : ''}> Publicar la nota al alumno</label>
      <div class="pn-acts"><button class="btn primary" type="submit">💾 Guardar nota</button>${nt ? '<button class="btn" type="button" data-ap="borrarNota">Quitar nota</button>' : ''}<span class="pn-msg" id="apNotaMsg"></span></div></form>
      ${tr?.tipo === 'tarea' ? seguimientoHTML(id, tr) : ''}
      <div class="pn-acts">${it.tipo !== 'examen' ? `<button class="btn small" data-ap="corregirAl">${ic('clipboard-check')} Vista de corrección</button>` : ''}${tr && it.tipo !== 'examen' && (tr.estado || 'entregado') === 'entregado' ? `<button class="btn small" data-ap="repetir" title="Devuelve la entrega para que la corrija y la vuelva a entregar (lo entregado se conserva)">↺ Permitir repetir</button>` : ''}${pinB}</div>`;
    D.innerHTML = h; rellenarCopias(D, db);
  }
  // Fase 9: devolver para corregir, comentarios privados y últimas versiones entregadas.
  function seguimientoHTML(id, tr) {
    if (!A.coms) A.coms = new Map();
    if (A.comsId !== id) { A.unsubCom?.(); A.comsId = id; A.coms.set(id, null); A.unsubCom = onSnapshot(query(collection(db, 'trabajos', id, 'comentarios'), orderBy('fecha')), (qs) => { A.coms.set(id, qs.docs.map((d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, fecha: x.fecha?.toMillis?.() || null }; })); const c = $('#apComs'); if (c) c.innerHTML = comsProfHTML(id); }, () => A.coms.set(id, [])); }
    if (!A.vers) A.vers = new Map();
    if (!A.vers.has(id)) { A.vers.set(id, null); getDocs(query(collection(db, 'versiones'), where('trabajo', '==', id))).then((qs) => { A.vers.set(id, ordenarVersiones(qs.docs.map((d) => { const x = d.data(); return { id: d.id, ...x, fecha: x.fecha?.toMillis?.() || null }; }))); const v = $('#apVers'); if (v) v.innerHTML = versionesHTML(id); }).catch(() => A.vers.set(id, [])); }
    const dev = tr.estado === 'entregado' ? `<form id="apDevForm" class="pn-form ap-dev"><label class="pn-f">Comentario para que lo corrija<textarea name="c" rows="2" maxlength="2000" placeholder="Qué tiene que cambiar"></textarea></label><div class="pn-acts"><button class="btn" type="submit">${ic('undo-2')} Devolver para corregir</button><span class="pn-msg" id="apDevMsg"></span></div></form>`
      : tr.estado === 'devuelto' ? `<p class="pn-small">${ic('undo-2')} Devuelto el ${fFecha(tr.devFecha)}. Cuando lo vuelva a entregar, aparecerá como entregado.</p>` : '';
    return `<h4>${ic('undo-2')} Seguimiento</h4>${dev}
      <h4>${ic('message-square')} Comentarios privados</h4><div id="apComs" class="en-coms">${comsProfHTML(id)}</div>
      <form id="apComForm" class="en-comf"><textarea name="c" rows="2" maxlength="2000" placeholder="Solo lo ve este alumno"></textarea><button class="btn small" type="submit">${ic('send')} Enviar</button></form>
      <details class="ap-vers"><summary>${ic('rotate-ccw-clock')} Versiones entregadas</summary><div id="apVers">${versionesHTML(id)}</div></details>`;
  }
  function comsProfHTML(id) {
    const L = A.coms?.get(id); if (L == null) return '<p class="pn-small">Cargando…</p>';
    return L.length ? L.map((c) => `<div class="en-com ${c.autor === 'profesor' ? 'yo' : 'prof'}"><b>${c.autor === 'profesor' ? 'Tú' : 'Alumno'}</b> <span class="pn-small">${fFecha(c.fecha)}</span><div>${esc(c.texto)}</div></div>`).join('') : '<p class="pn-small">Sin comentarios.</p>';
  }
  function versionesHTML(id) {
    const L = A.vers?.get(id); if (L == null) return '<p class="pn-small">Cargando…</p>';
    if (!L.length) return '<p class="pn-small">Sin versiones guardadas (las entregas anteriores a esta función no tienen historial).</p>';
    return L.map((v) => `<details class="ap-ver"><summary>${v.n}.ª entrega · ${fFecha(v.fecha)}</summary>${v.doc ? `<div class="doc-ver">${String(v.doc).startsWith('{"v":1') ? hojaLecturaHTML(st.items.get(v.item) || {}, v.doc) : String(v.doc).startsWith('{"v":"dv1"') ? despachoLecturaHTML(st.items.get(v.item) || {}, v.doc) : limpiarDoc(v.doc)}</div>` : textoHTML(v.texto || '')}${(v.enlaces || []).map((u) => `<div>${ic('link')} <a href="${esc(urlSegura(u))}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></div>`).join('')}</details>`).join('');
  }
  const idComP = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  async function comentarProf(id, texto) { await setDoc(doc(db, 'trabajos', id, 'comentarios', idComP()), { autor: 'profesor', texto: texto.slice(0, 2000), fecha: serverTimestamp() }); }
  async function devolver(f) {
    const g = grupoSel(); const ab = A.abierta; const id = idTrabajo(ab.k, g.id, ab.n); const msg = $('#apDevMsg');
    const c = String(new FormData(f).get('c') || '').trim();
    msg.textContent = 'Devolviendo…';
    try {
      await updateDoc(doc(db, 'trabajos', id), { estado: 'devuelto', devFecha: Date.now() });
      if (c) await comentarProf(id, c);
      A.vers?.delete(id); pintarDetalle();
    } catch (e) { msg.textContent = 'No se ha podido devolver (' + (e?.code || 'error') + ').'; msg.className = 'pn-msg ko'; }
  }

  // Modo examen: salidas de la pestaña / pantalla completa (informativo, no cambia la nota)
  function salidasHTML(id) {
    if (!A.salidas) A.salidas = new Map();
    if (!A.salidas.has(id)) { A.salidas.set(id, null); getDoc(doc(db, 'incidencias', id)).then((d) => { A.salidas.set(id, d.exists() ? d.data().salidas || [] : []); pintarDetalle(); }).catch(() => A.salidas.set(id, [])); return '<h4>' + ic('shield-check') + ' Modo examen</h4><p class="pn-small">Cargando el registro…</p>'; }
    const L = A.salidas.get(id); if (L == null) return '<h4>' + ic('shield-check') + ' Modo examen</h4><p class="pn-small">Cargando el registro…</p>';
    const R = resumenSalidas(L); const hora = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dur = (s) => (s == null ? 'no volvió (o cerró la página)' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);
    return `<h4>${ic('shield-check')} Modo examen · salidas</h4>${R.length ? `<table class="pn-t ex-sal"><thead><tr><th>Hora</th><th>De</th><th>Duración</th></tr></thead><tbody>${R.map((x) => `<tr><td>${esc(hora(x.t))}</td><td>${esc(({ pantalla: 'pantalla completa', 'pestaña': 'la pestaña', ventana: 'la ventana (otra aplicación)', bloqueo: 'BLOQUEO de la prueba' + (x.motivo ? ' (' + x.motivo + ')' : ''), desbloqueo: 'desbloqueo con el código' })[x.tipo] || x.tipo)}</td><td>${esc((x.tipo === "bloqueo" ? "—" : x.tipo === "desbloqueo" ? (x.dur == null ? "—" : "estuvo bloqueada " + dur(x.dur)) : dur(x.dur)))}</td></tr>`).join('')}</tbody></table><p class="pn-small">${R.length} salida${R.length === 1 ? '' : 's'}. Es solo informativo: no cambia la nota.</p>` : '<p class="pn-small">Sin salidas registradas.</p>'}`;
  }
  // Examen completo del alumno en pantalla completa (se puede corregir con los mismos ajustes)
  function verExamenCompleto() {
    const g = grupoSel(); const ab = A.abierta; const it = ab && st.items.get(ab.k); const ex = it && A.cargaEx.get(it.id); if (!g || !it || !ex) return;
    const id = idTrabajo(it.id, g.id, ab.n); const tr = A.trabajos.get(id); const nt = A.notas.get(id); const det = nt?.detalle || {};
    const pq = ex.examen?.preguntas || []; const k = ex.claves?.respuestas || {}; const r = tr?.respuestas || {};
    const manual = {}; pq.forEach((q) => { if (det[q.id] != null) manual[q.id] = det[q.id]; });
    const V = versionAlumno(ex.examen, it.id, `${g.id}_${ab.n}`);
    const auto = corregirExamen(pq, k, r, manual, { s: V.semilla });
    const mismos = {};
    if (tr) pq.forEach((q) => { if (q.tipo !== 'abierta') mismos[q.id] = igualesA(it, q, r, id).length; });
    abrirRevisionExamen({ titulo: it.titulo, quien: `${g.nombre} · nº ${pad(ab.n)}`, examen: ex.examen, V, K: k, resp: r, auto, estado: tr?.estado === 'en_curso' ? 'Examen empezado, sin entregar' : 'Entregado', fecha: fFecha(tr?.fecha), nota: nt?.nota ?? null, publicada: !!nt?.publicada, comentario: nt?.comentario || '', ajustes: det, mismos, ajustar: async (qid, pts, todos) => { await ajustar(it, g, ab.n, qid, pts, todos); pintarDetalle(); verExamenCompleto(); } });
  }
  // ===== Ajustes del profesor: «Dar por válida», puntos a mano y deshacer (lms/ajustes.js). Solo se escribe notas/{id}.
  function igualesA(it, q, r, id) {
    if (q.tipo === 'variables' || r?.[q.id] == null) return [];
    const c = claveRespuesta(r[q.id]); const max = Number(q.puntos) > 0 ? Number(q.puntos) : 1;
    return [...A.trabajos.values()].filter((t) => t.item === it.id && t.id !== id && t.estado !== 'en_curso' && claveRespuesta(t.respuestas?.[q.id]) === c && !ajusteDe(A.notas.get(t.id)?.detalle, q.id)
      && (A.notas.get(t.id)?.detalle?.[q.id] ?? corregirExamen([q], A.cargaEx.get(it.id)?.claves?.respuestas || {}, t.respuestas || {}, {}, { s: semillaAlumno(it.id, t.al) }).detalle[q.id]) < max);
  }
  function ajusteHTML(it, q, p, det, r, id) {
    const otros = ajusteDe(det, q.id) ? 0 : igualesA(it, q, r, id).length;
    return barraAjusteHTML({ q, p, det, otros, prefijo: 'ap' });
  }
  async function ajustar(it, g, n, qid, pts, todos = false) {
    const ex = A.cargaEx.get(it.id); if (!ex) return;
    await Promise.resolve(A.autoP).catch(() => { }); // un guardado automático en curso termina antes
    const id = idTrabajo(it.id, g.id, n); const tr = A.trabajos.get(id); if (!tr) return;
    const q = (ex.examen?.preguntas || []).find((x) => x.id === qid);
    const lista = [tr, ...(todos && q ? igualesA(it, q, tr.respuestas || {}, id) : [])];
    if (todos && !(await confirmar(`¿Dar por válida esta respuesta a ${lista.length} alumnos de ${g.nombre} que respondieron lo mismo? Se puede deshacer en cada uno.`, { aceptar: 'Dar por válida' }))) return;
    const ops = [];
    for (const t of lista) {
      const nt = A.notas.get(t.id) || null;
      const r = calcularAjuste({ preguntas: ex.examen?.preguntas || [], claves: ex.claves?.respuestas || {}, respuestas: t.respuestas || {}, s: semillaAlumno(it.id, t.al) }, nt, qid, pts);
      if (r.error) continue;
      const datos = { item: it.id, curso: it.curso, asig: it.asig, al: t.al || `${g.id}_${t.numero}`, grupo: g.id, numero: t.numero ?? n, comentario: nt?.comentario || '', ...r.datos, fecha: Date.now() };
      A.notas.set(t.id, { id: t.id, ...datos }); // se ve al momento; el snapshot lo confirma
      ops.push({ db, fn: (b) => b.set(doc(db, 'notas', t.id), datos) });
    }
    pintar(); // la tabla (Exámenes y Cuaderno) cambia al momento
    await enLotes(ops);
  }
  async function accionAjuste(acc, qid) {
    const g = grupoSel(); const ab = A.abierta; const it = ab && st.items.get(ab.k); if (!g || !it) return;
    const q = (A.cargaEx.get(it.id)?.examen?.preguntas || []).find((x) => x.id === qid); if (!q) return;
    const max = Number(q.puntos) > 0 ? Number(q.puntos) : 1;
    let pts = max;
    if (acc === 'ajPuntos') { const i = A.el.querySelector(`#apDetalle .ap-qpts[data-qid="${CSS.escape(qid)}"]`); const v = String(i?.value ?? '').replace(',', '.'); if (v === '' || Number.isNaN(+v)) return; pts = +v; }
    if (acc === 'ajDeshacer') pts = null;
    await ajustar(it, g, ab.n, qid, pts, acc === 'ajTodos');
    pintarDetalle();
  }
  function recalcular() {
    const D = $('#apDetalle'); const ab = A.abierta; if (!D || !ab) return;
    const it = st.items.get(ab.k); if (!it) return;
    let nota = null;
    if (it.tipo === 'examen') {
      const ex = A.cargaEx.get(it.id); if (!ex) return; const g = grupoSel(); const tr = A.trabajos.get(idTrabajo(it.id, g.id, ab.n));
      const manual = {}; D.querySelectorAll('.ap-qpts').forEach((i) => { manual[i.dataset.qid] = i.value; });
      nota = corregirExamen(ex.examen?.preguntas || [], ex.claves?.respuestas || {}, tr?.respuestas || {}, manual, { s: semillaAlumno(it.id, `${g.id}_${ab.n}`) }).nota;
    } else if (it.rubrica?.length) {
      const v = {}; D.querySelectorAll('.ap-rpts').forEach((i) => { if (i.value !== '') v[i.dataset.ri] = Number(i.value); });
      nota = notaRubrica(it.rubrica, v).nota;
    }
    if (nota != null) $('#apNota').value = nota;
  }
  // PIP-6: los puntos que el profesor escribe (o los niveles de la rúbrica que pulsa) en un examen se guardan solos al salir de la
  // casilla; antes eran un borrador que solo se guardaba con «Guardar nota» y el cuaderno no cambiaba. Se encadenan para que dos
  // guardados seguidos (o un «Dar por válida» justo después) no se pisen.
  function autoGuardar() {
    const f = $('#apNotaForm'); const ab = A.abierta; const it = ab && st.items.get(ab.k); if (!f || !it || it.tipo !== 'examen') return Promise.resolve();
    return (A.autoP = Promise.resolve(A.autoP).catch(() => { }).then(() => guardarNota(f, true)));
  }
  // Puntos escritos en una pregunta de un examen al salir de la casilla: en las de respuesta abierta (rúbrica) se guarda la nota con
  // «Guardar nota» automático; en las demás es «Aplicar puntos» (con su marca de ajuste y su «Deshacer»). El foco vuelve a la casilla
  // que el profesor estaba tocando para poder seguir corrigiendo con el teclado.
  function puntosEscritos(t) {
    const ab = A.abierta; const it = ab && st.items.get(ab.k); if (!it || it.tipo !== 'examen') return;
    const qid = t.dataset.qid; const q = (A.cargaEx.get(it.id)?.examen?.preguntas || []).find((x) => x.id === qid);
    setTimeout(() => {
      const d = descFoco(document.activeElement);
      if (t.matches('.ap-qpts') && q && q.tipo !== 'abierta') {
        const v = String(t.value ?? '').replace(',', '.'); if (v === '' || Number.isNaN(+v) || +v === Number(t.defaultValue)) return;
        A.autoP = accionAjuste('ajPuntos', qid).then(() => volverAFoco(d)).catch(() => { });
      } else autoGuardar();
    }, 0);
  }
  function descFoco(e) {
    const D = $('#apDetalle'); if (!e || !D || !D.contains(e) || !e.matches?.('input, textarea')) return null;
    return { cls: e.classList.contains('ap-qpts') ? '.ap-qpts' : e.classList.contains('ap-qr') ? '.ap-qr' : null, qid: e.dataset?.qid, ri: e.dataset?.ri, name: e.name, id: e.id };
  }
  function volverAFoco(d) {
    const D = $('#apDetalle'); if (!d || !D) return; let el = null;
    if (d.cls) el = D.querySelector(`${d.cls}[data-qid="${CSS.escape(d.qid)}"]${d.ri != null ? `[data-ri="${d.ri}"]` : ''}`);
    else if (d.id) el = D.querySelector('#' + CSS.escape(d.id)); else if (d.name) el = D.querySelector(`[name="${CSS.escape(d.name)}"]`);
    el?.focus();
  }
  async function guardarNota(f, auto = false) {
    const ab = A.abierta; const g = grupoSel(); const it = st.items.get(ab.k); const msg = $('#apNotaMsg');
    const fd = new FormData(f); const raw = String(fd.get('nota') || '').trim().replace(',', '.');
    const nota = raw === '' ? null : redondea(+raw);
    if (nota != null && !(nota >= 0 && nota <= 10)) { msg.textContent = 'La nota va de 0 a 10.'; msg.className = 'pn-msg ko'; return; }
    const detalle = {}; let puntos = null, max = null;
    A.el.querySelectorAll('#apDetalle .ap-rpts').forEach((i) => { if (i.value !== '') detalle['r' + i.dataset.ri] = Number(i.value); });
    A.el.querySelectorAll('#apDetalle .ap-qr').forEach((i) => { if (i.value !== '') detalle[i.dataset.qid + '_r' + i.dataset.ri] = Number(i.value); });
    if (it.tipo === 'examen' && A.cargaEx.get(it.id)) {
      const ex = A.cargaEx.get(it.id); const manual = {}; A.el.querySelectorAll('#apDetalle .ap-qpts').forEach((i) => { manual[i.dataset.qid] = i.value; });
      const r = corregirExamen(ex.examen?.preguntas || [], ex.claves?.respuestas || {}, A.trabajos.get(idTrabajo(it.id, g.id, ab.n))?.respuestas || {}, manual, { s: semillaAlumno(it.id, `${g.id}_${ab.n}`) });
      Object.assign(detalle, r.detalle); puntos = r.puntos; max = r.max;
      Object.assign(detalle, soloAjustes(A.notas.get(idTrabajo(it.id, g.id, ab.n))?.detalle)); // los ajustes del profesor se conservan
    } else if (it.rubrica?.length) { const r = notaRubrica(it.rubrica, Object.fromEntries(Object.entries(detalle).map(([k, v]) => [k.slice(1), v]))); puntos = r.puntos; max = r.max; }
    msg.textContent = 'Guardando…'; msg.className = 'pn-msg';
    const nid = idTrabajo(it.id, g.id, ab.n);
    const datos = { item: it.id, curso: it.curso, asig: it.asig, al: `${g.id}_${ab.n}`, grupo: g.id, numero: ab.n, nota, puntos, max, detalle, comentario: String(fd.get('comentario') || '').slice(0, 2000), publicada: !!fd.get('publicada'), fecha: Date.now() };
    const antes = A.notas.get(nid);
    A.notas.set(nid, { id: nid, ...datos }); pintar(); // el cuaderno cambia al momento; el snapshot lo confirma
    try {
      await setDoc(doc(db, 'notas', nid), datos);
      msg.textContent = auto ? '✔ Guardado automáticamente' : '✔ Guardado'; msg.className = 'pn-msg ok';
    } catch (e) {
      if (antes) A.notas.set(nid, antes); else A.notas.delete(nid); pintar();
      msg.textContent = '❌ No se ha podido guardar (' + (e?.code || 'error') + ').'; msg.className = 'pn-msg ko';
    }
  }
  async function autocorregir(itemId) {
    const g = grupoSel(); const it = st.items.get(itemId);
    const ex = await cargarExamenProfe(itemId); const pq = ex.examen?.preguntas || []; const k = ex.claves?.respuestas || {};
    const ops = []; let n = 0, revisar = 0;
    for (const tr of A.trabajos.values()) {
      if (tr.item !== itemId || A.notas.get(tr.id)?.nota != null) continue;
      const r = corregirExamen(pq, k, tr.respuestas || {}, {}, { s: semillaAlumno(itemId, tr.al) }); n++; if (r.revisar.length) revisar++;
      ops.push({ db, fn: (b) => b.set(doc(db, 'notas', tr.id), { item: it.id, curso: it.curso, asig: it.asig, al: tr.al, grupo: tr.grupo, numero: tr.numero, nota: r.nota, puntos: r.puntos, max: r.max, detalle: r.detalle, comentario: '', publicada: false, fecha: Date.now() }) });
    }
    await enLotes(ops);
    alert(n ? `✔ ${n} examen(es) corregidos (sin publicar).${revisar ? `\n${revisar} tienen respuestas cortas que conviene revisar.` : ''}` : 'No hay exámenes entregados sin nota.');
  }
  // Actividades de clase: la entrega trae «Aciertos: a/t» → nota sobre 10 (sin publicar, como el autocorrector).
  async function notasActividad(itemId) {
    const it = st.items.get(itemId); const ops = []; let n = 0;
    for (const tr of A.trabajos.values()) {
      if (tr.item !== itemId || A.notas.get(tr.id)?.nota != null || !cuentaComoEntrega(tr)) continue;
      const r = leerResultado(tr.texto); if (!r) continue; n++;
      ops.push({ db, fn: (b) => b.set(doc(db, 'notas', tr.id), { item: it.id, curso: it.curso, asig: it.asig, al: tr.al, grupo: tr.grupo, numero: tr.numero, nota: r.nota, puntos: r.aciertos, max: r.total, detalle: {}, comentario: `Actividad: ${r.aciertos}/${r.total} aciertos`, publicada: false, fecha: Date.now() }) });
    }
    await enLotes(ops);
    alert(n ? `✔ ${n} nota(s) puestas a partir del resultado de la actividad (sin publicar).` : 'No hay entregas de esta actividad sin nota.');
  }
  async function publicarNotas(itemId) {
    const L = [...A.notas.values()].filter((n) => n.item === itemId && !n.publicada && n.nota != null);
    if (!L.length || !await confirmar(`¿Publicar ${L.length} nota(s)? Los alumnos las verán al momento.`)) return;
    await enLotes(L.map((n) => ({ db, fn: (b) => b.update(doc(db, 'notas', n.id), { publicada: true }) })));
  }
  // La tabla que se ve (mismas columnas, mismo orden, mismos nombres) como filas planas: para CSV, copiar e imprimir.
  // Cabecera inequívoca: «Grupo · Tipo · Nombre» (sin ids internos). Solo lectura.
  function tablaPlana(g, asig) {
    const { cols, grupos } = colsCalif(g, asig);
    const celdaTxt = (x) => (x.estado === 'pct' ? x.pct + ' %' : x.estado === 'media' ? (x.n ? fmtNota(x.nota) : '') : x.nota != null ? fmtNota(x.nota) + (x.auto && x.estado !== 'nota' ? ' (auto)' : '') : x.estado === 'entregado' ? 'entregado' : '');
    const nombres = cols.map((c) => nombreCompleto(c));
    const filasT = filas(g).map((n) => [pad(n), ...cols.map((c) => celdaTxt(enriquecerCelda({ ...celda(g, c, n), _n: n })))]);
    return { cols, grupos, nombres, cab: ['Nº', ...nombres], filas: filasT };
  }
  const nombreFichero = (g, asig, ext) => `notas-${nombreArchivo(g.nombre).replace(/ /g, '_')}-${asig}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  function exportarCSV() {
    const g = grupoSel(); const asig = A.gAsig; const T = tablaPlana(g, asig); const filasCsv = [T.cab, ...T.filas];
    const url = URL.createObjectURL(new Blob([csv(filasCsv)], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a');
    a.href = url; a.download = nombreFichero(g, asig, 'csv'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function copiarNotas() {
    const g = grupoSel(); const T = tablaPlana(g, A.gAsig); const txt = [T.cab, ...T.filas].map((f) => f.map((x) => String(x).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
    try { await navigator.clipboard.writeText(txt); A.evalMsg = `Tabla copiada (${T.filas.length} filas × ${T.cols.length} columnas), con los mismos nombres y orden que ves. Pégala en la hoja de cálculo.`; pintar(true); }
    catch (e) { A.evalMsg = 'No se ha podido copiar: usa «CSV (tabla)».'; pintar(true); }
  }
  function imprimirNotas() {
    const g = grupoSel(); const asig = A.gAsig; const T = tablaPlana(g, asig);
    const w = window.open('', '_blank'); if (!w) { avisar('El navegador ha bloqueado la ventana de impresión. Permítela o usa «CSV (tabla)».'); return; }
    const head1 = `<tr><th rowspan="2">Nº</th>${T.grupos.map((x) => `<th colspan="${x.span}">${esc(x.titulo)}</th>`).join('')}</tr>`;
    const head2 = `<tr>${T.cols.map((c) => `<th>${c.tipo && c.corto ? `<small>${esc(c.tipo)}</small><br>${esc(c.corto)}` : esc(c.titulo)}</th>`).join('')}</tr>`;
    const body = T.filas.map((f) => `<tr>${f.map((x, i) => (i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`)).join('')}</tr>`).join('');
    w.document.write(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Cuaderno · ${esc(g.nombre)} · ${esc(asignatura(asig)?.corto || asig)}</title><style>body{font:12px/1.35 system-ui,sans-serif;margin:16px;color:#111}h1{font-size:16px;margin:0 0 4px}p{margin:0 0 10px;color:#555}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 5px;text-align:center}thead th{background:#f1f1f1;vertical-align:bottom}th small{color:#555;font-weight:400}tbody th{background:#f7f7f7}@media print{@page{size:landscape;margin:10mm}}</style><h1>Cuaderno · ${esc(g.nombre)} · ${esc(asignatura(asig)?.corto || asig)}</h1><p>${new Date().toLocaleDateString('es-ES')} · mismas columnas y mismo orden que en pantalla. Solo notas visibles; sin nombres de alumnos.</p><table><thead>${head1}${head2}</thead><tbody>${body}</tbody></table>`);
    w.document.close(); w.focus(); setTimeout(() => { try { w.print(); } catch (e) { /* el usuario puede imprimir a mano */ } }, 300);
  }

  // CSV «largo» de la asignatura (grupo elegido): nº de lista, actividad, fecha, nota (0–10), criterio.
  // Los exámenes con criterio en sus preguntas salen con una fila por criterio. Sin nombres.
  async function exportarCSVCriterios() {
    const g = grupoSel(); const asig = A.gAsig; if (!g) return;
    const reg = await registrosCriterios(g, asig);
    const F = filasCriterios(reg);
    if (F.length < 2) { alert('Todavía no hay notas que exportar en este grupo y asignatura.'); return; }
    const url = URL.createObjectURL(new Blob([csv(F)], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a');
    a.href = url; a.download = `notas-criterios-${asig}-${nombreArchivo(g.nombre).replace(/ /g, '_')}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  // v5 · vista «Por criterio» del cuaderno: nº de lista × criterio, con las notas de cada actividad (sin media)
  async function pintarCriterios(g) {
    const W = $('#apCritW'); if (!W || !g) return; const asig = asigGrupo(g); const tok = (A.critTok = (A.critTok || 0) + 1);
    let reg; try { reg = await registrosCriterios(g, asig); } catch (e) { W.innerHTML = '<p class="pn-small">No se han podido cargar las notas.</p>'; return; }
    if (tok !== A.critTok || !W.isConnected) return;
    const T = tablaPorCriterio(reg);
    if (!T.criterios.length) { W.innerHTML = '<p class="pn-vacio">Todavía no hay notas en este grupo y asignatura.</p>'; return; }
    const nom = (c) => c || 'Sin criterio';
    W.innerHTML = `<table class="pn-t ap-tabla ap-crit"><thead><tr><th class="ap-n">Nº</th>${T.criterios.map((c) => `<th class="ap-col" title="${esc(nom(c))}"><div class="ap-cth">${esc(nom(c).length > 30 ? nom(c).slice(0, 29) + '…' : nom(c))}</div></th>`).join('')}</tr></thead><tbody>${filas(g).map((n) => { const f = T.filas.get(n) || {}; return `<tr><th class="ap-n">${pad(n)}</th>${T.criterios.map((c) => { const L = f[c] || []; return `<td class="ap-c ap-cc">${L.length ? L.map((x) => `<span class="ap-cn" title="${esc(x.actividad)}">${esc(fmtNota(x.nota))}</span>`).join('') : '·'}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table>`;
  }
  async function registrosCriterios(g, asig) {
    const { cols } = colsCalif(g, asig); const reg = [];
    for (const c of cols) {
      if (c.pct || c.media) continue;
      if (c.lab) { for (const n of filas(g)) { const e = ps.entregas.filter((x) => x.grupo === g.id && x.numero === n && x.practica === c.lab && x.nota != null).sort((a, b) => b.fecha - a.fecha)[0]; if (e) reg.push({ n, actividad: c.titulo, fecha: e.fecha, nota: e.nota, criterio: '' }); } continue; }
      const it = c.it; const ex = it.tipo === 'examen' ? await cargarExamenProfe(it.id).catch(() => null) : null;
      for (const n of filas(g)) {
        const id = idTrabajo(c.k, g.id, n); const nt = A.notas.get(id); if (!nt || nt.nota == null) continue;
        const fecha = A.trabajos.get(id)?.fecha || nt.fecha;
        const L = ex ? notaPorCriterio(ex.examen?.preguntas || [], nt.detalle, nt.nota, it.criterio || '') : [{ criterio: it.criterio || '', nota: nt.nota }];
        L.forEach((x) => reg.push({ n, actividad: it.titulo, fecha, nota: x.nota, criterio: x.criterio }));
      }
    }
    return reg;
  }

  // =============================================================== ANALÍTICA (exámenes)
  function barra(p) { const v = p == null ? 0 : Math.max(0, Math.min(100, p)); const c = p == null ? '' : v < 50 ? 'mal' : v < 75 ? 'medio' : 'bien'; return `<span class="an-bar ${c}" role="img" aria-label="${p == null ? 'sin datos' : fmtNota(p) + ' % de acierto'}"><span style="width:${v}%"></span></span><b class="an-pct">${p == null ? '—' : fmtNota(p) + ' %'}</b>`; }
  function analiticaHTML() {
    const g = grupoSel();
    if (!g) return '<p class="pn-vacio">Todavía no hay grupos.</p>';
    const asig = asigGrupo(g); escucharGrupo(g);
    const exs = ordenarItems([...st.items.values()].filter((it) => it.asig === asig && it.tipo === 'examen' && (it.grupos || []).includes(g.id)));
    if (!exs.some((x) => x.id === A.anEx)) A.anEx = exs[0]?.id || '';
    const bar = `<div class="pn-bar"><label>Grupo <select data-ap-f="gGrupo">${[...ps.grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((x) => opt(x.id, x.nombre + (st.cursos.get(x.curso || '') ? ' · ' + st.cursos.get(x.curso).nombre : ''), g.id)).join('')}</select></label>
      <label>Asignatura <select data-ap-f="gAsig">${(g.asignaturas || []).filter((x) => asignatura(x)).map((x) => opt(x, asignatura(x).corto, asig)).join('')}</select></label>
      ${exs.length ? `<label>Examen <select data-ap-f="anEx">${exs.map((x) => opt(x.id, x.titulo, A.anEx)).join('')}</select></label>` : ''}</div>`;
    if (!A.listoG || !st.listo.items) return bar + '<p class="pn-small">Cargando…</p>';
    if (!exs.length) return bar + `<p class="pn-vacio">Todavía no hay exámenes de ${esc(asignatura(asig)?.corto || asig)} asignados a ${esc(g.nombre)}.</p>`;
    const it = st.items.get(A.anEx);
    if (!A.cargaEx.has(it.id)) { A.anCarga = A.anCarga || new Set(); if (!A.anCarga.has(it.id)) { A.anCarga.add(it.id); cargarExamenProfe(it.id).then(() => { if (A.sub === 'analitica') pintar(); }).catch(() => { }).finally(() => A.anCarga.delete(it.id)); } return bar + '<p class="pn-small">Cargando el examen…</p>'; }
    const ex = A.cargaEx.get(it.id);
    if (ex instanceof Promise || !ex) return bar + '<p class="pn-small">Cargando el examen…</p>';
    const entregas = [...A.trabajos.values()].filter((t) => t.item === it.id && t.estado !== 'en_curso').map((t) => ({ n: t.numero, respuestas: t.respuestas || {}, detalle: A.notas.get(t.id)?.detalle, s: semillaAlumno(it.id, t.al) }));
    const TC = examenAlumnoCriterio(ex.examen?.preguntas || [], ex.claves?.respuestas || {}, entregas, it.criterio || ''); A.anTC = { T: TC, titulo: it.titulo, grupo: g.nombre };
    const R = analizarExamen(ex.examen?.preguntas || [], ex.claves?.respuestas || {}, entregas);
    const corto = (t, n = 90) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
    if (!R.n) return bar + `<p class="pn-vacio">Nadie de ${esc(g.nombre)} ha entregado «${esc(it.titulo)}» todavía.</p>`;
    return bar + `<p class="pn-small">${R.n} entrega${R.n === 1 ? '' : 's'} de ${esc(g.nombre)}. % de acierto = puntos conseguidos / puntos posibles (las preguntas con puntuación parcial cuentan su parte). Si has cambiado a mano la puntuación de una pregunta, cuenta la tuya. Ordenado de menor a mayor.</p>
      <div class="an-grid">
        <section class="pn-card an-sec" id="anCrit"><h3>${ic('target')} Por criterio</h3><table class="pn-t an-t"><thead><tr><th>Criterio</th><th class="c">Preguntas</th><th>Acierto</th></tr></thead><tbody>${R.porCriterio.map((c) => `<tr><td><code>${esc(c.criterio || 'sin criterio')}</code></td><td class="c">${c.preguntas}</td><td>${barra(c.pct)}</td></tr>`).join('')}</tbody></table></section>
        <section class="pn-card an-sec" id="anFall"><h3>${ic('triangle-exclamation-point')} Preguntas más falladas</h3>${R.masFalladas.length ? `<ol class="an-fall">${R.masFalladas.map((q) => `<li><b>P${q.num}</b> ${esc(corto(q.enunciado))} <span class="pn-small">· ${esc(q.criterio || 'sin criterio')} · ${q.fallos} de ${R.n} sin la máxima${q.blanco ? ` · ${q.blanco} en blanco` : ''}</span> ${barra(q.pct)}</li>`).join('')}</ol>` : '<p class="pn-small">Todas las preguntas tienen un 100 % de acierto.</p>'}</section>
      </div>
      <section class="pn-card an-sec" id="anPreg"><h3>${ic('circle-question-mark')} Por pregunta</h3><table class="pn-t an-t"><thead><tr><th>Nº</th><th>Pregunta</th><th>Criterio</th><th class="c">Sin la máxima</th><th>Acierto</th></tr></thead><tbody>${R.porPregunta.map((q) => `<tr><td>P${q.num}</td><td>${esc(corto(q.enunciado, 120))}</td><td><code>${esc(q.criterio || '—')}</code></td><td class="c">${q.fallos}</td><td>${barra(q.pct)}</td></tr>`).join('')}</tbody></table></section>
      <section class="pn-card an-sec" id="anAlCrit"><h3>${ic('table')} Alumno × criterio</h3><p class="pn-small">Puntos de cada criterio en este examen y su nota (0–10), por nº de lista. Sin medias: para pasarlo a SuperProfe y a QE.</p><div class="an-scroll"><table class="pn-t an-t an-ac"><thead><tr><th class="ap-n">Nº</th>${TC.criterios.map((c) => `<th><code>${esc(c || 'sin criterio')}</code></th>`).join('')}</tr></thead><tbody>${TC.filas.map((f) => `<tr><th class="ap-n">${pad(f.n)}</th>${TC.criterios.map((c) => { const x = f.celdas[c]; return `<td>${x ? `<b>${esc(fmtNota(x.nota))}</b> <span class="pn-small">${esc(fmtNota(x.got))}/${esc(fmtNota(x.max))} pt</span>` : '·'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><div class="pn-acts"><button class="btn small" data-ap="csvExCrit">${ic('download')} CSV alumno × criterio</button></div></section>`;
  }

  // =============================================================== limpieza (aula)
  function limpiezaHTML() {
    const prev = { c: $('#apBorrarCurso')?.value, x: !!$('#apBorrarContenido')?.checked, m: $('#apBorrarMsg')?.textContent || '' }; // se repinta con cada cambio de datos
    const gs = [...ps.grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return `<section class="pn-card"><h3>PIN de los alumnos</h3><p class="pn-small">Cada nº de lista elige un PIN la primera vez. Si un alumno lo olvida, reinícialo desde el «Cuaderno de calificaciones» (casilla del alumno) o aquí todos los del grupo: la próxima vez que entre elegirá uno nuevo.</p>
      <div class="pn-acts"><select id="apPinGrupo">${gs.map((g) => opt(g.id, g.nombre, '')).join('')}</select><button class="btn" data-ap="pinesGrupo" ${gs.length ? '' : 'disabled'}>🔑 Reiniciar todos los PIN del grupo</button><span class="pn-msg" id="apPinMsg"></span></div></section>
      <section class="pn-card" id="apCopia"><h3>${ic('archive')} Curso escolar: copia y limpieza</h3><p class="pn-small">«Exportar todo» descarga un JSON con todo el curso: elementos, temas, anuncios, exámenes, trabajos (con comentarios, imágenes y modelos 3D), versiones, notas y registros. Mientras el curso está abierto no se borra ninguna evidencia (los elementos «borrados» van a la Papelera). «Limpiar curso escolar» solo funciona con el curso <b>cerrado hace más de 6 meses</b> (Manual de evaluación, §11.2): descarga antes la copia y después borra los datos del alumnado (doble confirmación). El contenido se conserva salvo que marques la casilla.</p>
      <div class="pn-acts"><select id="apBorrarCurso" aria-label="Curso escolar">${cursos().map((c) => opt(c.id, c.nombre, prev.c || '')).join('')}</select><button class="btn" data-ap="exportarCurso" ${st.cursos.size ? '' : 'disabled'}>${ic('download')} Exportar todo (JSON)</button><button class="btn" data-ap="visorEvidencias" title="Abre en el navegador un archivo de «Exportar evidencias» (no se sube a ningún sitio)">${ic('eye')} Abrir evidencias…</button></div>
      <div class="pn-acts"><label class="pn-chk"><input type="checkbox" id="apBorrarContenido" ${prev.x ? 'checked' : ''}> Borrar también el contenido (elementos, temas, anuncios y exámenes)</label></div>
      <div class="pn-acts"><button class="btn pn-peligro" data-ap="limpiarCurso" ${st.cursos.size ? '' : 'disabled'}>${ic('trash')} Limpiar curso escolar…</button><span class="pn-msg" id="apBorrarMsg" role="status" aria-live="polite">${esc(prev.m)}</span></div></section>`;
  }
  async function copiaCurso(acc) {
    const c = st.cursos.get($('#apBorrarCurso')?.value || ''); if (!c) return; const m = $('#apBorrarMsg'); const aviso = (t) => { if (m) m.textContent = t; };
    try {
      if (acc === 'exportarCurso') { const cp = await exportarCurso(db, c, aviso); aviso(`Copia descargada: ${totalCopia(cp)} documentos.`); }
      else await limpiarCurso(db, c, { contenido: !!$('#apBorrarContenido')?.checked }, aviso);
    } catch (e) { aviso('No se ha podido: ' + (e?.code || e?.message || e)); }
  }


  // =============================================================== eventos
  async function onClick(ev) {
    const t = ev.target;
    if (A.sub === 'notas' && A.corr && corr.onClick(ev)) return;
    const cel = t.closest('[data-celda]'); if (cel && A.sub === 'notas') { A.abierta = { k: cel.dataset.celda, n: +cel.dataset.n }; A.el.querySelectorAll('.ap-c.sel').forEach((x) => x.classList.remove('sel')); cel.classList.add('sel'); pintarDetalle(); return; }
    const qn = t.closest('[data-ap-qn]'); if (qn) { const [qid, ri, v] = qn.dataset.apQn.split('|'); const i = A.el.querySelector(`#apDetalle .ap-qr[data-qid="${CSS.escape(qid)}"][data-ri="${ri}"]`); if (i) { i.value = redondea(+v); sumarRubricaQ(qid); recalcular(); autoGuardar(); } return; }
    const b = t.closest('[data-ap]'); if (!b) return;
    // En «Ajustes y limpieza» el bloque del aula se pinta sin render(): A.el puede no estar puesto (al entrar directamente).
    if (!A.el?.contains(b)) { const pn = b.closest('.pn'); if (!pn) return; A.el = pn; }
    const acc = b.dataset.ap;
    try {
      if (await evid.onClick(b)) return;
      if (acc === 'evidTodo') { const g = grupoSel(); b.disabled = true; try { await evid.todoAlumno(g, asigGrupo(g), A.verAl, b); } finally { b.disabled = false; } return; }
      const c = st.cursos.get(b.closest('[data-curso]')?.dataset.curso || ''); if (c) return accionCurso(acc, c);
      if (acc === 'cursoCancelar') { A.cursoEdit = null; pintar(); }
      const asigB = b.closest('[data-asig]')?.dataset.asig;
      if (acc === 'importar' && asigB) window.PORTAL?.aula?.importar?.(asigB);
      if (acc === 'copiarDe' && asigB) await copiarDe(asigB);
      const col = b.closest('[data-col]')?.dataset.col;
      if (acc === 'autocorregir' && col) { b.disabled = true; await autocorregir(col); }
      if (acc === 'notasActividad' && col) { b.disabled = true; await notasActividad(col); }
      if (acc === 'corregir' && col && st.items.get(col)) { corr.abrir(st.items.get(col), grupoSel()); pintar(true); return; }
      if (acc === 'verExamen' && A.abierta) { verExamenCompleto(); return; }
      if (['ajValida', 'ajPuntos', 'ajDeshacer', 'ajTodos'].includes(acc) && A.abierta) { b.disabled = true; await accionAjuste(acc, b.dataset.qid); return; }
      if (acc === 'corregirAl' && A.abierta && st.items.get(A.abierta.k)) { corr.abrir(st.items.get(A.abierta.k), grupoSel(), A.abierta.n); pintar(true); return; }
      if (acc === 'publicarNotas' && col) await publicarNotas(col);
      if (acc === 'csvNotas') exportarCSV();
      if (acc === 'copiarNotas') return copiarNotas();
      if (acc === 'imprimirNotas') return imprimirNotas();
      if (acc === 'medias') { A.medias = !A.medias; try { localStorage.setItem('ap.medias', A.medias ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } return pintar(true); }
      if (acc === 'csvExCrit' && A.anTC) { const url = URL.createObjectURL(new Blob([csv(csvAlumnoCriterio(A.anTC.T))], { type: 'text/csv;charset=utf-8' })); const x = document.createElement('a'); x.href = url; x.download = `criterios-${nombreArchivo(A.anTC.titulo).replace(/ /g, '_')}-${nombreArchivo(A.anTC.grupo).replace(/ /g, '_')}.csv`; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
      if (acc === 'csvCriterios') { b.disabled = true; try { await exportarCSVCriterios(); } finally { b.disabled = false; } }
      if (acc === 'vistaEval') { A.vistaEval = b.dataset.v === 'evaluable' ? 'evaluable' : 'todo'; try { localStorage.setItem('ap.vistaEval', A.vistaEval); } catch (e) { /* sin almacenamiento */ } A.abierta = null; pintar(true); return; }
      if (acc === 'verAlumno') { if (!b.dataset.n) return; A.verAl = +b.dataset.n; A.abierta = null; A.el.querySelectorAll('.ap-c.sel').forEach((x) => x.classList.remove('sel')); pintarDetalle(); $('#apDetalle')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); return; }
      if (acc === 'cerrarAl') { A.verAl = null; A.abierta = null; pintarDetalle(); return; }
      if (acc === 'evidVer' || acc === 'evidPDF') {
        b.disabled = true;
        try { await verEvidencia(b.dataset.col, +b.dataset.n, acc === 'evidPDF'); } catch (e) { console.warn('evidencia', e?.code || e?.message); await avisar('No se ha podido leer la prueba completa. Comprueba la conexión y vuelve a intentarlo.'); }
        b.disabled = false; return;
      }
      if (acc === 'volverAl' && A.abierta) { A.verAl = A.abierta.n; A.abierta = null; A.el.querySelectorAll('.ap-c.sel').forEach((x) => x.classList.remove('sel')); pintarDetalle(); return; }
      if (acc === 'derVista') { A.derCrit = b.dataset.v === 'criterio'; pintarDetalle(); return; }
      if (acc === 'derOpc') { A.derOpc = !A.derOpc; try { localStorage.setItem('ap.derOpc', A.derOpc ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } pintarDetalle(); return; }
      // Solo guarda la configuración (config/secciones · asig['noeval:<asig>']). No toca notas, entregas ni intentos.
      if (acc === 'evalToggle' && col) {
        const g = grupoSel(); const asig = asigGrupo(g); const si = b.getAttribute('aria-pressed') !== 'true';
        b.disabled = true;
        try { await setDoc(doc(db, 'config', 'secciones'), parcheEval(asig, listaConMarca(st.secConf, asig, col, si, st.items.get(col))), { merge: true }); A.evalMsg = ''; }
        catch (e) { A.evalMsg = e?.code === 'permission-denied' ? 'No se ha podido guardar la marca (permiso denegado). No se ha cambiado ninguna nota.' : 'No se ha podido guardar la marca. Revisa la conexión. No se ha cambiado ninguna nota.'; pintar(true); }
        return;
      }
      if (acc === 'vistaNotas') { A.vistaNotas = b.dataset.v === 'criterio' ? 'criterio' : 'actividad'; A.abierta = null; pintar(true); return; }
      // P1: «Quitar nota» deja la nota en blanco y sin publicar; el documento (y su historial) se conserva.
      if (acc === 'borrarNota') { const g = grupoSel(); if (await confirmar('¿Quitar la nota? Quedará en blanco y sin publicar.', { aceptar: 'Quitar nota' })) { await updateDoc(doc(db, 'notas', idTrabajo(A.abierta.k, g.id, A.abierta.n)), { nota: null, publicada: false, fecha: Date.now() }); pintarDetalle(); } }
      // P1: la entrega ya no se borra. Una tarea se «devuelve para corregir» (se conserva lo entregado en Versiones);
      // un examen no se repite sobre el mismo intento: se crea una «Recuperación» para ese nº de lista.
      if (acc === 'repetir') {
        const g = grupoSel(); const it = st.items.get(A.abierta.k); const id = idTrabajo(A.abierta.k, g.id, A.abierta.n);
        if (it?.tipo === 'examen') { await avisar('El intento de un examen no se borra (es la evidencia). Si el alumno tiene que repetirlo, crea una «Recuperación» solo para su nº de lista.'); return; }
        if (!(await confirmar(`¿Devolver la entrega del nº ${pad(A.abierta.n)} para que la corrija y la vuelva a entregar?\n\nLo entregado se conserva en el historial. La nota, si la hay, queda en blanco y sin publicar.`, { aceptar: 'Devolver' }))) return;
        const bt = writeBatch(db); bt.update(doc(db, 'trabajos', id), { estado: 'devuelto', devFecha: Date.now() });
        if ((await getDoc(doc(db, 'notas', id))).exists()) bt.update(doc(db, 'notas', id), { nota: null, publicada: false, fecha: Date.now() });
        await bt.commit(); A.vers?.delete(id); pintarDetalle();
      }
      // Examen de una actividad 3D: una oportunidad más para este alumno. No toca su entrega ni su nota; si ya tenía nota,
      // se le «devuelve» la entrega (la regla de siempre para poder volver a entregar) y la nota se conserva.
      if (acc === 'masIntento') {
        const g = grupoSel(); const it = st.items.get(A.abierta.k); if (!it || !esExamenActividad(it)) return; const id = idTrabajo(it.id, g.id, A.abierta.n); const alId = `${g.id}_${A.abierta.n}`;
        const tr = A.trabajos.get(id); const R = resumenIntentos(it.contenido, alId, tr); const conNota = A.notas.get(id)?.nota != null; const devolver = !!tr && (tr.estado || 'entregado') === 'entregado' && conNota;
        if (!(await confirmar(`¿Dar una oportunidad más al nº ${pad(A.abierta.n)}? Pasará de ${R.max} a ${R.max + 1}.${devolver ? '\n\nYa tiene nota: se le devolverá la entrega para que pueda repetir. Su nota y su resultado anterior se conservan.' : ''}`, { aceptar: '+1 oportunidad' }))) return;
        const bt = writeBatch(db); bt.update(doc(db, 'items', it.id), { contenido: contenidoConIntentos(it.contenido, { al: alId, total: R.max + 1 }), actualizado: Date.now() });
        if (devolver) bt.update(doc(db, 'trabajos', id), { estado: 'devuelto', devFecha: Date.now() });
        await bt.commit(); pintarDetalle();
      }
      // Evaluación de circuitos (entrega del laboratorio): +1 al nº. Se guarda en el token evop de apartados (no toca el historial).
      // Si el profesor ya puso nota en la entrega, hay que dejarla en blanco para que Firestore permita reenviar; la nota automática del mejor intento se conserva en datos.
      if (acc === 'masIntentoLab') {
        const g = grupoSel(); const prac = A.abierta?.k?.startsWith('lab:') ? A.abierta.k.slice(4) : ''; const base = baseEval(prac); if (!g || !base) return;
        const alId = `${g.id}_${A.abierta.n}`; const e = ps.entregas.filter((x) => x.grupo === g.id && x.numero === A.abierta.n && x.practica === prac).sort((a, b) => b.fecha - a.fecha)[0];
        const R = resumenEval(g.apartados, base, alId, e); const quitarNota = e && e.nota != null;
        if (!(await confirmar(`¿Dar una oportunidad más al nº ${pad(A.abierta.n)} en esta evaluación? Pasará de ${R.max} a ${R.max + 1}.${quitarNota ? '\n\nYa tiene nota del profesor: se dejará en blanco para que pueda repetir (la regla del portal no permite reenviar una entrega calificada). La nota automática de su mejor intento se conserva.' : ''}`, { aceptar: '+1 oportunidad' }))) return;
        const apartados = escribirOportunidades(g.apartados, { id: base, al: alId, total: R.max + 1 });
        const bt = writeBatch(db);
        bt.update(doc(db, 'grupos', g.id), { apartados });
        if (g.codigo) bt.update(doc(db, 'codigos', g.codigo), { apartados });
        if (quitarNota) bt.update(doc(db, 'entregas', e.id), { nota: null });
        await bt.commit(); g.apartados = apartados; pintarDetalle();
      }
      if (acc === 'pinReset') { const g = grupoSel(); if (await confirmar(`¿Reiniciar el PIN del nº ${pad(A.abierta.n)} de ${g.nombre}?\n\nLa próxima vez que entre con ese número podrá elegir un PIN nuevo.`)) { await deleteDoc(doc(db, 'pines', `${g.id}_${A.abierta.n}`)); alert('✔ PIN reiniciado.'); } }
      if (acc === 'pinesGrupo') {
        const gid = $('#apPinGrupo').value; const g = ps.grupos.get(gid); if (!g) return;
        const qs = await getDocs(collection(db, 'pines')); const L = qs.docs.filter((d) => d.id.startsWith(gid + '_'));
        if (!L.length) { $('#apPinMsg').textContent = 'Ese grupo no tiene PIN registrados.'; return; }
        if (!await confirmar(`¿Reiniciar ${L.length} PIN de ${g.nombre}?`)) return;
        await enLotes(L.map((d) => ({ db, fn: (bt) => bt.delete(d.ref) }))); $('#apPinMsg').textContent = `✔ ${L.length} PIN reiniciados.`;
      }
      if (acc === 'visorEvidencias') { elegirYAbrirVisor().catch((e) => avisar('No se puede abrir: ' + (e?.message || 'archivo no válido'))); return; }
      if (acc === 'exportarCurso' || acc === 'limpiarCurso') { b.disabled = true; try { await copiaCurso(acc); } finally { b.disabled = false; } }
    } catch (e) { alert('No se ha podido completar la acción (' + (e?.code || e?.message || 'error') + ').'); }
  }
  function onChange(ev) {
    if (A.sub === 'notas' && A.corr && corr.onChange(ev)) return;
    const t = ev.target;
    if (t.dataset.apF === 'curso') { aula.elegirCurso(t.value); pintar(true); }
    if (t.dataset.apF === 'gGrupo') { A.gGrupo = t.value; A.abierta = null; A.anEx = ''; pintar(); }
    if (t.dataset.apF === 'gAsig') { A.gAsig = t.value; A.abierta = null; A.anEx = ''; pintar(); }
    if (A.sub === 'notas' && t.dataset.der === 'alumno') { A.verAl = t.value ? +t.value : null; A.abierta = null; pintarDetalle(); $('#apDetalle [data-der="alumno"]')?.focus(); return; }
    if (t.dataset.apF === 'anEx') { A.anEx = t.value; pintar(); }
    if (A.sub === 'notas' && t.matches?.('#apDetalle .ap-qpts, #apDetalle .ap-qr')) puntosEscritos(t);
  }
  function onInput(ev) {
    if (A.sub === 'notas' && A.corr && corr.onInput(ev)) return;
    if (ev.target.matches?.('.ap-qr')) sumarRubricaQ(ev.target.dataset.qid);
    if (ev.target.matches?.('.ap-rpts, .ap-qpts, .ap-qr')) recalcular();
  }
  // Fase 12: respuesta abierta con rúbrica → los puntos de la pregunta son la suma de sus criterios
  function sumarRubricaQ(qid) {
    const D = $('#apDetalle'); if (!D) return; const L = [...D.querySelectorAll(`.ap-qr[data-qid="${CSS.escape(qid)}"]`)];
    const t = L.reduce((a, i) => a + (Number(i.value) || 0), 0); const P = D.querySelector(`.ap-qpts[data-qid="${CSS.escape(qid)}"]`); if (P) P.value = redondea(t);
  }
  function onSubmit(ev) {
    if (A.sub === 'notas' && A.corr && corr.onSubmit(ev)) return true;
    if (ev.target.id === 'apCursoForm') { ev.preventDefault(); guardarCurso(ev.target); return true; }
    if (ev.target.id === 'apNotaForm') { ev.preventDefault(); guardarNota(ev.target); return true; }
    if (ev.target.id === 'apDevForm') { ev.preventDefault(); devolver(ev.target); return true; }
    if (ev.target.id === 'apComForm') {
      ev.preventDefault(); const f = ev.target; const t = String(new FormData(f).get('c') || '').trim(); if (!t) return true;
      const g = grupoSel(); const ab = A.abierta; f.querySelector('button').disabled = true;
      comentarProf(idTrabajo(ab.k, g.id, ab.n), t).then(() => { f.reset(); }).catch((e) => alert('No se ha podido enviar (' + (e?.code || 'error') + ').')).finally(() => { f.querySelector('button').disabled = false; });
      return true;
    }
    return false;
  }
  function fuera() { A.sub = null; pararGrupo(); }
  return { render, pintar, evidPendientes: () => evid.pendientes(), parar: pararGrupo, fuera, onClick, onChange, onInput, onSubmit, limpiezaHTML };
}
