// Editor de publicaciones del «Trabajo de clase» (ventana sobre la página, como «+ Crear» de Classroom):
// tarea, tarea de cuestionario (examen del portal con autocorrección), pregunta, material y cuestionario
// externo (formulario). Título, instrucciones, adjuntos (enlaces), puntos, fecha de entrega, tema,
// grupos y estado: publicar ahora, programar o borrador. Las soluciones del examen van aparte (claves).
import { doc, writeBatch, Timestamp, getDoc } from 'firebase/firestore';
import { TIPOS_INTERACTIVO, validarInteractivo } from '../lms/caras.js';
import { esc } from './util.js';
import { ic } from './ico.js';
import { asignatura, TIPOS, CATEGORIAS } from '../lms/biblioteca.js';
import { IDS_ELEMENTO, seccionDe, seccionesDe, seccionesActivas, pestanasDe } from '../lms/secciones.js';
import { criterioValido, motor } from '../lms/elemento.js';
import '../lms/motores/index.js';
import { TIPOS_PREGUNTA, separarPregunta, unirPregunta, validarPregunta, leerRubricaQ, rubricaQTexto, txtEl, imgEl, imagenValida, imagenDe } from '../lms/preguntas.js';
import { categoriaDe, idItem, leeEnlaces, enlacesTexto, TIPOS_ENTREGA, enlaceValido, visibleAlDe } from '../lms/modelo.js';
import { editorRubricaHTML, leerEditorRubrica, accionRubrica, cambioRubrica } from './rubrica-ui.js';
import { completarPiac } from '../lms/motores/piac.js';
import { plantillaHTML, leerPlantilla, accionPlantilla } from './doc-editor.js';
import { confirmar } from './dialogo.js';
import { subirArchivo } from './archivos.js';
import { leeVariables, textoVariables } from '../lms/formula.js';

export const fFecha = (t) => (t ? new Date(t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const aLocal = (t) => { if (!t) return ''; const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const deLocal = (v) => (v ? new Date(v).getTime() : null);
const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;
export const TIPOS_CREAR = ['tarea', 'examen', 'pregunta', 'material', 'cuestionario'];
const TIPOS_EDITOR = ['tarea', 'examen', 'pregunta', 'material', 'cuestionario', 'actividad', 'practica', 'proyecto', 'explicacion', 'p5', 'web', 'info', 'ciber', 'bloques', 'averia', 'recuperacion', 'piac', 'documento', 'interactiva', 'hoja', 'despacho'];
const entregableDe = (t) => TIPOS_ENTREGA.includes(t) || t === 'examen' || !!motor(t)?.entregable;
const ICO_TIPO = {
  tarea: 'clipboard-list', examen: 'clipboard-check', pregunta: 'circle-question-mark',
  material: 'file-text', cuestionario: 'list-checks', actividad: 'puzzle',
  practica: 'wrench', proyecto: 'rocket', explicacion: 'graduation-cap',
  p5: 'palette', web: 'globe', info: 'binary', ciber: 'shield-check',
  bloques: 'blocks', averia: 'construction', recuperacion: 'rotate-ccw',
  piac: 'users', documento: 'notebook-text', interactiva: 'target',
  hoja: 'table-2', despacho: 'briefcase',
};
const iconoTipo = (t) => ic(ICO_TIPO[t] || 'file-text');
export const PEND = 'Contenido pendiente de subir.';
export const PEND_T = 'Pendiente de completar';
const BASICAS = ['test', 'vf', 'corta'];
const EXTRA_NUEVA = { emparejar: { pares: [['', ''], ['', '']], distractores: [] }, ordenar: { elementos: ['', '', ''] }, huecos: { texto: '' }, numerica: { valor: 0, tolerancia: 0, modo: 'abs', unidad: '' }, variables: { variables: { R: { min: 10, max: 100, paso: 10 }, V: { min: 5, max: 24, paso: 1 } }, formula: 'V / R', tolerancia: 2, modo: 'pct', unidad: 'A' }, zonas: { imagen: '', zonas: [] }, clasificar: { grupos: [{ nombre: '', elementos: [] }, { nombre: '', elementos: [] }] }, tabla: { columnas: ['', ''], filas: [{ c: ['', ''] }] }, abierta: { extension: 'corta' } };
// Fase 12: textos del editor para clasificar y tabla («|» separa celdas, pero no dentro de [[ ]])
const celdas = (l) => { const o = []; let cur = '', d = 0; for (let i = 0; i < l.length; i++) { const c = l[i]; if (l.startsWith('[[', i)) d++; if (l.startsWith(']]', i) && d) d--; if (c === '|' && !d) { o.push(cur.trim()); cur = ''; } else cur += c; } o.push(cur.trim()); return o; };
const clasificarTexto = (G) => (G || []).map((g) => `${g.nombre}: ${(g.elementos || []).join('; ')}`).join('\n');
const tablaTexto = (q) => [(q.columnas || []).join(' | '), ...(q.filas || []).map((f) => (f.c || f).join(' | '))].join('\n');
const nuevaPregunta = (tipo) => ({ id: 'q' + Math.random().toString(36).slice(2, 8), tipo, enunciado: '', opciones: tipo === 'test' ? ['', '', ''] : [], correcta: tipo === 'test' ? 0 : tipo === 'vf' ? true : [], puntos: 1, ...(EXTRA_NUEVA[tipo] ? JSON.parse(JSON.stringify(EXTRA_NUEVA[tipo])) : {}) });
const zonasTexto = (Z) => (Z || []).map((z) => `${z.x}, ${z.y}, ${z.w}, ${z.h} | ${z.nombre || ''} | ${z.correcta === false ? 'no' : 'sí'}`).join('\n');
const leeZonas = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 20).map((l) => { const [n, nombre = '', c = 'sí'] = l.split('|').map((x) => x.trim()); const [x, y, w, h] = n.split(/[,;\s]+/).map((v) => Number(v.replace(',', '.'))); return { x, y, w, h, nombre, correcta: !/^(no|n|false|0)$/i.test(c) }; });

// Estado de una publicación para el profesor: borrador, programada o publicada.
export function estadoPub(it, now = Date.now()) {
  if (!it.publicado) return { k: 'borr', t: 'Borrador' };
  if (it.pub && it.pub > now) return { k: 'prog', t: 'Programado · ' + fFecha(it.pub) };
  return { k: 'pub', t: 'Publicado' };
}

export function crearEditor({ db, aula, gruposDe }) {
  const st = aula.st;
  // v5: elegir sección solo si la asignatura tiene secciones y las reglas nuevas están pegadas
  const conSecciones = (e) => st.reglasV5 === true && seccionesActivas(st.secConf, e.asig);
  const E = { edit: null, preguntas: [], el: null, alGuardar: null };
  const temasDe = (curso, asig) => [...st.temas.values()].filter((t) => t.curso === curso && t.asig === asig).sort((a, b) => a.orden - b.orden);

  // Archivos subidos que hay en los adjuntos: cada uno con su casilla «Permitir descargar» (cambia el final del enlace)
  const RE_ARCH = /^(.*\|\s*)?#archivo\/([A-Za-z0-9]{6,40})(\/descarga)?\s*$/;
  function pintarArch(f = E.el?.querySelector('#apItemForm')) {
    const c = f?.querySelector('[data-ed-arch]'); if (!c || !f.enlaces) return;
    const L = f.enlaces.value.split('\n').map((l, i) => { const m = l.match(RE_ARCH); return m ? { i, t: (m[1] || '').replace(/\|\s*$/, '').trim() || 'Archivo', d: !!m[3] } : null; }).filter(Boolean);
    c.innerHTML = L.length ? `<span class="pn-small">Archivos subidos:</span>${L.map((x) => `<label class="cl-adj-a"><span>📎 ${esc(x.t)}</span><span><input type="checkbox" data-ed-desc="${x.i}" ${x.d ? 'checked' : ''}> Permitir descargar</span></label>`).join('')}` : '';
  }
  function cambiarDescarga(t) {
    const f = t.form; const L = f.enlaces.value.split('\n'); const i = +t.dataset.edDesc; const m = (L[i] || '').match(RE_ARCH); if (!m) return;
    L[i] = `${m[1] || ''}#archivo/${m[2]}${t.checked ? '/descarga' : ''}`; f.enlaces.value = L.join('\n');
  }
  async function subirAdjuntos(f) {
    const L = [...(f.adjF.files || [])]; f.adjF.value = ''; if (!L.length) return;
    const msg = f.querySelector('[data-ed-sub]'); const btn = f.querySelector('[data-ed=subir]'); btn.disabled = true;
    try {
      for (const [i, file] of L.entries()) {
        msg.textContent = `Subiendo ${L.length > 1 ? `${i + 1}/${L.length} · ` : ''}${file.name}…`;
        const r = await subirArchivo(db, file, { asig: E.edit.asig, curso: E.edit.curso, progreso: (x) => { msg.textContent = `Subiendo ${L.length > 1 ? `${i + 1}/${L.length} · ` : ''}${file.name}… ${Math.round(x * 100)} %`; } });
        f.enlaces.value = (f.enlaces.value.trim() ? f.enlaces.value.trim() + '\n' : '') + `${r.nombre} | ${r.u}`;
      }
      msg.textContent = `${L.length === 1 ? 'Archivo subido' : L.length + ' archivos subidos'} (solo para ver). Pulsa «Guardar» para que quede en el elemento.`; pintarArch(f);
    } catch (e) { msg.textContent = e?.code === 'permission-denied' ? 'No se ha podido subir: falta publicar las reglas nuevas.' : (e?.message || 'No se ha podido subir el archivo.'); }
    finally { btn.disabled = false; }
  }
  function cerrar() { E.edit = null; E.preguntas = []; if (E.el) { E.el.remove(); E.el = null; } document.body.classList.remove('cl-modal-abierto'); }
  function montar() {
    if (!E.el) {
      E.el = document.createElement('div'); E.el.className = 'cl-modal'; E.el.setAttribute('role', 'dialog'); E.el.setAttribute('aria-modal', 'true');
      E.el.addEventListener('click', onClick); E.el.addEventListener('change', onChange); E.el.addEventListener('input', (ev) => { if (ev.target.name === 'enlaces') pintarArch(ev.target.form); else cambioRubrica(ev.target); }); E.el.addEventListener('submit', onSubmit);
      E.el.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrar(); });
      document.body.appendChild(E.el); document.body.classList.add('cl-modal-abierto');
    }
    E.el.innerHTML = `<div class="cl-dlg cl-dlg-ed" id="apEditor">${html()}</div>`;
    pintarArch();
    E.el.querySelector('input[name=titulo]')?.focus();
  }
  // abrir(it) edita; abrir(null, {tipo, tema, curso, asig}) crea.
  function abrir(it, nuevo = {}) {
    E.origen = null; E.origenExiste = false;
    // v5 · origen en Drive (solo profesor, origenes/{id}): se carga aparte y se rellena al llegar
    if (it && st.reglasV5 === true) getDoc(doc(db, 'origenes', it.id)).then((d) => {
      if (E.edit?.id !== it.id) return; E.origenExiste = d.exists(); E.origen = d.exists() ? d.data() : null;
      const f = E.el?.querySelector('#apItemForm'); if (f && E.origen) { for (const [k, n] of [['drive', 'orDrive'], ['ruta', 'orRuta'], ['version', 'orVer']]) if (f.elements[n] && !f.elements[n].value) f.elements[n].value = E.origen[k] || ''; const d = f.querySelector('[data-ed-grupo=caras]'); if (d && (E.origen.drive || E.origen.ruta || E.origen.version)) d.open = true; }
    }).catch(() => {});
    if (it) {
      E.edit = { ...it, tema: it.tema ?? null, estado: !it.publicado ? 'borrador' : it.pub && it.pub > Date.now() ? 'programar' : 'publicar' };
      E.preguntas = [];
      if (it.tipo === 'examen') {
        E.edit.cargando = true;
        aula.examen(it.id, { claves: true }).then(({ examen, claves }) => {
          const k = claves?.respuestas || {};
          E.preguntas = (examen?.preguntas || []).map((q) => (BASICAS.includes(q.tipo) ? { ...q, correcta: k[q.id] ?? (q.tipo === 'corta' ? [] : q.tipo === 'vf' ? true : 0) } : unirPregunta(q, k[q.id])));
          if (examen) E.edit.examen = { ...E.edit.examen, desde: examen.desde, hasta: examen.hasta, limiteMin: examen.limiteMin, barajar: examen.barajar, pantallaCompleta: !!examen.pantallaCompleta };
          E.edit.cargando = false; if (E.el) montar();
        }).catch(() => { E.edit.cargando = false; if (E.el) montar(); });
      }
    } else {
      const curso = nuevo.curso || st.cursoSel; const asig = nuevo.asig;
      const tipo = nuevo.tipo || 'tarea';
      const enTema = [...st.items.values()].filter((x) => x.curso === curso && x.asig === asig && (x.tema ?? null) === (nuevo.tema ?? null));
      E.edit = { id: null, curso, asig, tema: nuevo.tema ?? null, tipo, titulo: '', texto: '', enlaces: [], fechaEntrega: null, puntos: tipo === 'material' ? null : 10, rubrica: [], opciones: [],
        categoria: categoriaDe(tipo), grupos: gruposDe(curso, asig).map((g) => g.id), publicado: false, estado: 'publicar', pub: null,
        orden: enTema.length ? Math.min(...enTema.map((x) => x.orden ?? 0)) - 1000 : 1000, origen: null, examen: tipo === 'examen' ? { desde: Date.now(), hasta: Date.now() + 864e5, limiteMin: 30, barajar: true } : null };
      // relleno previo (p. ej. «Asignar como tarea» de una actividad de clase)
      for (const k of ['titulo', 'texto', 'enlaces', 'puntos', 'estado', 'criterio', 'contenido', 'rubrica', 'categoria', 'fechaEntrega', 'seccion']) if (nuevo[k] !== undefined) E.edit[k] = nuevo[k];
      E.preguntas = [];
    }
    montar();
  }

  // v5 · PDF oficial (uno de los adjuntos subidos al portal), versión interactiva y origen en Drive (solo profesor)
  function carasEditorHTML(e) {
    const arch = (e.enlaces || []).map((x) => ({ t: x.t || x.u, m: String(x.u).match(/^#archivo\/([A-Za-z0-9]{6,40})/) })).filter((x) => x.m);
    const sel = e.pdf?.archivo || ''; const o = E.origen || {};
    return `<div class="ap-fila"><label class="pn-f">PDF oficial<select name="pdfArch">${opt('', arch.length ? 'El primer PDF adjunto' : 'Sube el PDF en «Adjuntos» y elígelo aquí', sel)}${sel && !arch.some((x) => 'archivos/' + x.m[1] === sel) ? opt(sel, e.pdf.nombre || sel, sel) : ''}${arch.map((x) => opt('archivos/' + x.m[1], x.t, sel)).join('')}</select></label>
      <label class="pn-chk"><input type="checkbox" name="pdfDesc" ${e.pdf?.descarga ? 'checked' : ''}> Permitir descargarlo</label></div>
      <div class="ap-fila"><label class="pn-f">Versión interactiva<select name="intTipo">${opt('', 'No tiene', e.interactivo?.tipo || '')}${Object.entries(TIPOS_INTERACTIVO).map(([k, n]) => opt(k, n, e.interactivo?.tipo || '')).join('')}</select></label>
      <label class="pn-f">Elemento o enlace del portal<input type="text" name="intRef" maxlength="300" value="${esc(e.interactivo?.ref || '')}" placeholder="id de otro elemento o #eee/circuitos/c3"></label></div>
      <fieldset class="cl-origen"><legend>${ic('lock')} Origen en Drive · solo lo ves tú</legend><div class="ap-fila">
        <label class="pn-f">Id del archivo<input type="text" name="orDrive" maxlength="120" value="${esc(o.drive || '')}" autocomplete="off"></label>
        <label class="pn-f">Ruta<input type="text" name="orRuta" maxlength="300" value="${esc(o.ruta || '')}" placeholder="1_PIAC_SA1/T3_Empresa_espejo"></label>
        <label class="pn-f">Versión<input type="text" name="orVer" maxlength="30" value="${esc(o.version || '')}" placeholder="v3"></label></div>
        <p class="pn-small">Para saber de qué archivo sale el PDF. Los alumnos no lo ven y el portal no abre Drive.</p></fieldset>`;
  }
  function html() {
    const e = E.edit; const a = asignatura(e.asig);
    const ex = e.examen || { desde: Date.now(), hasta: Date.now() + 864e5, limiteMin: 30, barajar: true };
    const gs = gruposDe(e.curso, e.asig);
    const entregable = entregableDe(e.tipo); const M = motor(e.tipo);
    const temas = temasDe(e.curso, e.asig);
    const hayAdj = !!(e.enlaces && e.enlaces.length);
    const hayRubrica = !!(e.rubrica && e.rubrica.length);
    const hayNota = !!(e.nota) || !!e.pendiente;
    const hayCaras = !!(e.pdf || e.interactivo || E.origen);
    const hayAvanzado = !!(e.seccion || e.criterio || e.sinExternos || e.examen?.sinExternos || (entregable && e.tipo !== 'examen' && e.copia === false));
    const card = (titulo, ico, inner) => `<section class="ed-card"><h4 class="ed-h">${ic(ico)}<span>${esc(titulo)}</span></h4><div class="ed-card-c">${inner}</div></section>`;
    const fold = (id, titulo, ico, inner, open) => `<details class="ed-card ed-fold${id === 'caras' ? ' cl-v5' : ''}" data-ed-grupo="${id}"${open ? ' open' : ''}><summary class="ed-h">${ic(ico)}<span>${esc(titulo)}</span><span class="ed-chev">${ic('chevron-down')}</span></summary><div class="ed-card-c">${inner}</div></details>`;
    const adjuntosInner = `<textarea name="enlaces" rows="3" maxlength="10000" placeholder="Título | https://drive.google.com/…  (uno por línea)">${esc(enlacesTexto(e.enlaces))}</textarea>
        <div class="cl-adj-add"><input type="text" name="adjT" maxlength="120" placeholder="Título (opcional)"><input type="text" name="adjU" maxlength="500" placeholder="https://… (Drive, Docs, YouTube, cualquier web) o materiales/…">
          <button type="button" class="btn small" data-ed="adj">${ic('plus')} Añadir</button></div>
        <div class="cl-adj-sub"><button type="button" class="btn small primary" data-ed="subir">${ic('upload')} Subir archivo</button><input type="file" name="adjF" multiple hidden accept=".pdf,image/*,.doc,.docx,.odt,.ppt,.pptx,.odp,.xls,.xlsx,.ods,.csv,.txt,.zip"><span class="pn-small" data-ed-sub></span></div>
        <div class="cl-adj-arch" data-ed-arch></div>
        <p class="pn-small">Sube el PDF, la imagen o el documento (máx. 15 MB cada uno): se guarda en el portal y los alumnos lo ven dentro de la página, sin Drive ni cuentas. Por defecto es solo para ver: marca «Permitir descargar» en el archivo que quieras. PDF e imágenes se ven en el visor; el resto (Word, PowerPoint…) solo sirve si permites descargarlo: mejor súbelo en PDF. También puedes pegar enlaces (YouTube, Canva, cualquier web).</p>`;
    const notaInner = `${e.pendiente ? `<p class="cl-pend-aviso"><b>${ic('triangle-exclamation-point')} ${PEND_T}.</b> Al importarlo de Classroom no constaban todos los detalles. Añade instrucciones o adjuntos y guarda: el aviso desaparece solo.</p>` : ''}
        <textarea name="nota" rows="2" maxlength="2000" placeholder="Recordatorios para ti; los alumnos no la ven.">${esc(e.nota || '')}</textarea>
        ${e.pendiente ? '<label class="pn-chk"><input type="checkbox" name="quitarPend"> Ya está completo: quitar el aviso «Pendiente de completar»</label>' : ''}`;
    const avanzadoInner = `<label class="pn-f">Tipo<select name="tipo">${TIPOS_EDITOR.map((t) => opt(t, TIPOS[t].nombre, e.tipo)).join('')}</select></label>
      ${conSecciones(e) ? (() => { const S = pestanasDe(seccionesDe(st.secConf, e.asig)); const nom = (id) => S.find((x) => x.id === (id === 'tareas' ? 'clase' : id))?.nombre || id; const rot = (id) => id === 'clase' ? nom(id) + ' · en clase' : id === 'tareas' ? nom(id) + ' · para casa' : nom(id); return `<label class="pn-f">Sección<select name="seccion">${opt('', 'Según el tipo (' + rot(seccionDe({ ...e, seccion: null })) + ')', e.seccion || '')}${IDS_ELEMENTO.map((id) => opt(id, rot(id), e.seccion || '')).join('')}</select></label>`; })() : ''}
      ${entregable && e.tipo !== 'examen' ? `<label class="pn-f">Criterio (opcional)<input type="text" name="criterio" maxlength="60" placeholder="p. ej. eee_c1_1" value="${esc(e.criterio || '')}"></label>` : ''}
      ${entregable ? `<label class="pn-f">Categoría en el cuaderno<select name="categoria">${CATEGORIAS.map((c) => opt(c.id, c.nombre, e.categoria || categoriaDe(e.tipo))).join('')}</select></label>` : ''}
      ${entregable && e.tipo !== 'examen' ? `<label class="pn-chk" title="Si entrega un enlace (Canva, Drive, Tinkercad…), tiene que subir también un PDF, capturas o el archivo de ese momento. Queda con fecha y huella y no se puede cambiar."><input type="checkbox" name="copia" ${e.copia !== false ? 'checked' : ''}> ${ic('lock')} Pedir copia congelada si entrega un enlace</label>` : ''}
      ${entregable ? `<label class="pn-chk" title="Pantalla completa obligatoria; si sale de la pantalla se bloquea y solo sigue con tu código de 4 cifras. Sin pegar texto."><input type="checkbox" name="sinExternos" ${e.sinExternos || e.examen?.sinExternos ? 'checked' : ''}> ${ic('shield-check')} Prueba sin elementos externos</label>` : ''}`;
    const entregaInner = `${entregable ? `<label class="pn-f">Puntos<input type="number" name="puntos" min="1" max="1000" step="0.5" placeholder="Sin calificar" value="${e.puntos ?? ''}"></label>` : ''}
      ${entregable && e.tipo !== 'examen' ? `<label class="pn-f">Fecha de entrega<input type="datetime-local" name="fechaEntrega" value="${esc(aLocal(e.fechaEntrega))}"></label>` : ''}
      <label class="pn-f">Tema<select name="tema">${opt('', 'Sin tema', e.tema || '')}${temas.map((t) => opt(t.id, t.nombre, e.tema || '')).join('')}</select></label>`;
    const examInner = `<div class="ap-fila"><label class="pn-f">Se abre<input type="datetime-local" name="desde" value="${esc(aLocal(ex.desde))}"></label><label class="pn-f">Se cierra<input type="datetime-local" name="hasta" value="${esc(aLocal(ex.hasta))}"></label>
        <label class="pn-f">Tiempo límite (min, vacío = sin límite)<input type="number" name="limiteMin" min="1" max="600" value="${ex.limiteMin || ''}"></label></div>
        <label class="pn-chk"><input type="checkbox" name="barajar" ${ex.barajar !== false ? 'checked' : ''}> Barajar preguntas y opciones para cada alumno</label>
        <label class="pn-chk"><input type="checkbox" name="pantallaCompleta" ${ex.pantallaCompleta ? 'checked' : ''}> ${ic('shield-check')} Modo examen: pantalla completa y registro de salidas de la pestaña (informativo, solo lo ves tú)</label>
        <p class="pn-small">Las soluciones se guardan aparte (solo las puede leer el profesor). Test y verdadero/falso se corrigen solos; las respuestas cortas se corrigen solas si coinciden con alguna aceptada (sin tildes ni mayúsculas) y si no, las revisas tú.</p>
        <div id="apPreguntas">${e.cargando ? '<p class="pn-small">Cargando preguntas…</p>' : preguntasHTML()}</div>
        <div class="pn-acts"><button type="button" class="btn small" data-ed="q+test">${ic('plus')} Test</button><button type="button" class="btn small" data-ed="q+vf">${ic('plus')} Verdadero/falso</button><button type="button" class="btn small" data-ed="q+corta">${ic('plus')} Respuesta corta</button><button type="button" class="btn small" data-ed="q+emparejar">${ic('plus')} Emparejar</button><button type="button" class="btn small" data-ed="q+ordenar">${ic('plus')} Ordenar</button><button type="button" class="btn small" data-ed="q+huecos">${ic('plus')} Huecos</button><button type="button" class="btn small" data-ed="q+variables" title="Cada alumno recibe datos distintos">${ic('plus')} Numérica con datos por alumno</button><button type="button" class="btn small" data-ed="q+numerica">${ic('plus')} Numérica</button><button type="button" class="btn small" data-ed="q+zonas">${ic('plus')} Imagen con zonas</button><button type="button" class="btn small" data-ed="q+clasificar">${ic('plus')} Clasificar</button><button type="button" class="btn small" data-ed="q+tabla">${ic('plus')} Tabla</button><button type="button" class="btn small" data-ed="q+abierta">${ic('plus')} Respuesta abierta</button><button type="button" class="btn small" data-ed="banco">${ic('archive')} Del banco…</button></div>`;
    return `<form id="apItemForm" class="pn-form ap-form cl-form" autocomplete="off">
    <header class="cl-dlg-h"><span class="cl-dlg-ic">${iconoTipo(e.tipo)}</span><div class="cl-dlg-ht"><h3>${e.id ? 'Editar' : 'Crear'}: ${esc(TIPOS[e.tipo]?.nombre || e.tipo)}</h3><span class="pn-small">${esc(a?.corto || e.asig)}</span></div><span class="pn-grow"></span>${e.id ? '<button class="btn small" type="button" data-ed="exportar" title="Exportar este elemento en JSON (lo guardado)">' + ic('download') + ' JSON</button>' : ''}<button class="btn" type="button" data-ed="cancelar" aria-label="Cerrar">${ic('x')}</button></header>
    <div class="cl-dlg-b"><div class="cl-dlg-main">
      ${card('Qué hay que hacer', 'pencil', `<label class="pn-f">${e.tipo === 'pregunta' ? 'Pregunta' : 'Título'}<input type="text" name="titulo" maxlength="150" required value="${esc(e.titulo)}"></label>
      <label class="pn-f">Instrucciones${e.tipo === 'material' ? ' / descripción' : ''} (opcional)<textarea name="texto" rows="7" maxlength="20000" placeholder="Explica qué hay que hacer. **negrita** y los enlaces se ven como enlaces.">${esc(e.texto || '')}</textarea></label>
      ${e.tipo === 'pregunta' ? `<label class="pn-f">Opciones (una por línea; vacío = respuesta corta)<textarea name="opciones" rows="3" maxlength="2000">${esc((e.opciones || []).join('\n'))}</textarea></label>` : ''}`)}
      ${card('Entrega', 'calendar', entregaInner)}
    </div><aside class="cl-dlg-side">
      ${e.tipo === 'recuperacion' ? card('Solo para estos nº', 'user-check', `<label class="pn-f">${ic('user-check')} Solo para los nº de lista<input type="text" name="para" inputmode="numeric" maxlength="200" placeholder="p. ej. 3, 7, 12" value="${esc((e.para || []).join(', '))}"></label><p class="pn-small">Solo la ven estos alumnos de los grupos marcados. El resto del grupo no sabe que existe.</p>`) : ''}
      ${card('Para', 'users', `${gs.map((g) => `<label class="pn-chk"><input type="checkbox" name="grupos" value="${esc(g.id)}" ${(e.grupos || []).includes(g.id) ? 'checked' : ''}> ${esc(g.nombre)}</label>`).join('') || '<span class="pn-small">No hay grupos de esta asignatura en este curso: créalos en el panel → «Grupos y códigos».</span>'}`)}
      ${card('Estado', 'eye', `<fieldset class="pn-f cl-estado"><legend class="sr-only">Estado</legend>
        <label class="pn-chk"><input type="radio" name="estado" value="publicar" ${e.estado === 'publicar' ? 'checked' : ''}> Publicar ahora</label>
        <label class="pn-chk"><input type="radio" name="estado" value="programar" ${e.estado === 'programar' ? 'checked' : ''}> Programar</label>
        <input type="datetime-local" name="pub" value="${esc(aLocal(e.pub || Date.now() + 864e5))}" aria-label="Fecha de publicación">
        <label class="pn-chk"><input type="radio" name="estado" value="borrador" ${e.estado === 'borrador' ? 'checked' : ''}> Guardar borrador</label></fieldset>`)}
    </aside><div class="cl-dlg-more">
      ${M?.documento ? `<section class="ed-card ap-motor"><h4 class="ed-h">${ic('file-text')}<span>Documento · plantilla de partida (opcional)</span></h4><div class="ed-card-c">${plantillaHTML(e.contenidoTxt ? (() => { try { return JSON.parse(e.contenidoTxt); } catch (x) { return e.contenido || {}; } })() : e.contenido || M.ejemplo || {})}<p class="pn-small">El alumno empieza con esta plantilla y escribe en el portal: títulos, listas, tablas, enlaces, imágenes y código. Se guarda solo; puede imprimirlo o descargarlo en .docx.</p></div></section>` : ''}
      ${M && !M.documento ? `<section class="ed-card ap-motor"><h4 class="ed-h">${iconoTipo(e.tipo)}<span>${esc(M.nombre || TIPOS[e.tipo]?.nombre || e.tipo)} · contenido (JSON)</span></h4><div class="ed-card-c">
        <textarea name="contenido" class="js-ta" rows="14" spellcheck="false" maxlength="400000">${esc(e.contenidoTxt ?? JSON.stringify((e.contenido && M.paraEditar ? M.paraEditar(e.contenido) : e.contenido) || M.ejemplo || {}, null, 2))}</textarea>
        <div class="pn-acts"><button type="button" class="btn small" data-ed="ejemplo">Poner el ejemplo</button><span class="pn-small">Formato y ejemplos en «FORMATO_IMPORTAR.md». Se comprueba al guardar.</span></div>
        ${M.entregable ? '<p class="pn-small">Al terminar, el alumno entrega su resultado («Aciertos: a/t»); en el cuaderno, «Poner notas» lo pasa a nota sobre 10.</p>' : ''}</div></section>` : ''}
      ${e.tipo === 'examen' ? `<section class="ed-card ap-exam"><h4 class="ed-h">${ic('clipboard-check')}<span>Cuestionario del portal (autocorregido)</span></h4><div class="ed-card-c">${examInner}</div></section>` : ''}
      ${fold('adjuntos', 'Adjuntos', 'paperclip', adjuntosInner, hayAdj)}
      ${st.reglasV5 === true ? fold('caras', 'PDF, interactivo y origen', 'file-text', carasEditorHTML(e), hayCaras) : ''}
      ${entregable && e.tipo !== 'examen' ? fold('rubrica', 'Rúbrica', 'list-checks', editorRubricaHTML(e.rubrica), hayRubrica) : ''}
      ${fold('nota', 'Nota privada', 'lock', notaInner, hayNota)}
      ${fold('avanzado', 'Más opciones', 'settings', avanzadoInner, hayAvanzado)}
    </div></div>
    <footer class="cl-dlg-f"><span class="pn-msg" id="apItemMsg"></span><span class="pn-grow"></span><button class="btn" type="button" data-ed="cancelar">Cancelar</button><button class="btn primary" type="submit">${e.id ? ic('save') + ' Guardar' : ic('plus') + ' Crear'}</button></footer>
    </form>`;
  }

  function preguntasHTML() {
    if (!E.preguntas.length) return '<p class="pn-small">Sin preguntas todavía.</p>';
    return E.preguntas.map((q, i) => `<div class="ap-q" data-qi="${i}"><div class="ap-qh"><b>${i + 1}.</b> ${esc(TIPOS_PREGUNTA[q.tipo]?.nombre || q.tipo)}
        <label>Puntos <input type="number" class="ap-qp" data-qf="puntos" min="0.25" max="100" step="0.25" value="${esc(q.puntos ?? 1)}"></label>
        <label class="ap-qc">Criterio <input type="text" data-qf="criterio" maxlength="60" value="${esc(q.criterio || '')}" placeholder="p. ej. eee_c1_1" title="Criterio de evaluación (opcional)"></label>
        <span class="pn-grow"></span><button type="button" class="btn small" data-ed="qUp" ${i ? '' : 'disabled'} aria-label="Subir">↑</button><button type="button" class="btn small" data-ed="qDown" ${i < E.preguntas.length - 1 ? '' : 'disabled'} aria-label="Bajar">↓</button><button type="button" class="btn small pn-peligro" data-ed="qDel" aria-label="Quitar">🗑</button></div>
      <textarea data-qf="enunciado" rows="2" maxlength="2000" placeholder="Enunciado de la pregunta">${esc(q.enunciado)}</textarea>
      ${q.tipo !== 'zonas' ? `<label class="pn-f ap-qimg">Imagen encima del enunciado (opcional: https://…, materiales/… o img/…)<input data-qf="imgq" maxlength="500" value="${esc(q.imagen || '')}" placeholder="img/eee/test/…svg"></label>` : ''}
      ${q.tipo === 'test' ? `<div class="ap-ops">${q.opciones.map((o, j) => `<label class="ap-op"><input type="radio" name="corr_${esc(q.id)}" data-qf="correcta" value="${j}" ${Number(q.correcta) === j ? 'checked' : ''} title="Respuesta correcta"><input type="text" data-qf="op" data-j="${j}" maxlength="500" value="${esc(txtEl(o))}" placeholder="Opción ${j + 1}">${imgEl(o) ? `<span class="pn-small" title="${esc(imgEl(o))}">+ imagen</span>` : ''}</label>`).join('')}
          <button type="button" class="btn small" data-ed="op+">➕ Opción</button>${q.opciones.length > 2 ? '<button type="button" class="btn small" data-ed="op-">➖ Opción</button>' : ''}<span class="pn-small"> Marca el círculo de la correcta.</span></div>`
      : q.tipo === 'vf' ? `<label class="ap-op">Respuesta correcta: <select data-qf="correcta"><option value="true" ${q.correcta === true ? 'selected' : ''}>Verdadero</option><option value="false" ${q.correcta === false ? 'selected' : ''}>Falso</option></select></label>`
      : q.tipo === 'corta' ? `<label class="pn-f">Respuestas aceptadas (una por línea; vacío = corrección manual)<textarea data-qf="aceptadas" rows="2" maxlength="2000">${esc((q.correcta || []).join('\n'))}</textarea></label>`
      : (q.tipo === 'emparejar' && [...(q.pares || []).flat(), ...(q.distractores || [])].some(imgEl)) || (q.tipo === 'clasificar' && (q.grupos || []).some((g) => (g.elementos || []).some(imgEl))) ? `<p class="pn-small">${ic('image')} Esta pregunta lleva imágenes en sus elementos: sus parejas o grupos solo se cambian por JSON (Exportar / Importar). El enunciado, los puntos y la imagen sí se pueden cambiar aquí.</p>`
      : q.tipo === 'emparejar' ? `<label class="pn-f">Parejas (una por línea: «izquierda | derecha»; se puntúa cada pareja)<textarea data-qf="pares" rows="4" maxlength="4000">${esc((q.pares || []).map((p) => p.join(' | ')).join('\n'))}</textarea></label><label class="pn-f">Distractores (opcional: opciones de la derecha que no van con ninguna, una por línea)<textarea data-qf="distractores" rows="2" maxlength="2000">${esc((q.distractores || []).join('\n'))}</textarea></label>`
      : q.tipo === 'ordenar' ? `<label class="pn-f">Elementos EN EL ORDEN CORRECTO (uno por línea; al alumno le salen desordenados)<textarea data-qf="elementos" rows="4" maxlength="4000">${esc((q.elementos || []).join('\n'))}</textarea></label>`
      : q.tipo === 'huecos' ? `<label class="pn-f">Texto con huecos: escribe la respuesta entre [[ ]]; otras válidas con «|». Ej.: La ley de [[Ohm]] relaciona [[intensidad|corriente]]…<textarea data-qf="texto" rows="3" maxlength="3000">${esc(q.texto || '')}</textarea></label>`
      : q.tipo === 'numerica' ? `<div class="ap-fila"><label class="pn-f">Valor correcto<input type="text" inputmode="decimal" data-qf="valor" value="${esc(String(q.valor ?? 0).replace('.', ','))}"></label><label class="pn-f">Tolerancia<input type="text" inputmode="decimal" data-qf="tolerancia" value="${esc(String(q.tolerancia ?? 0).replace('.', ','))}"></label><label class="pn-f">Tipo de tolerancia<select data-qf="modo"><option value="abs" ${q.modo !== 'pct' ? 'selected' : ''}>Absoluta (±)</option><option value="pct" ${q.modo === 'pct' ? 'selected' : ''}>En %</option></select></label><label class="pn-f">Unidad (opcional)<input data-qf="unidad" maxlength="20" value="${esc(q.unidad || '')}"></label></div>`
      : q.tipo === 'variables' ? `<p class="pn-small">Escribe los datos en el enunciado entre llaves, p. ej. «Una resistencia de {R} Ω a {V} V. ¿Qué intensidad circula?». Cada alumno recibe valores distintos (siempre los mismos para él). La fórmula solo la ves tú.</p><label class="pn-f">Datos (uno por línea: «R = 10..100 paso 10»)<textarea data-qf="variables" rows="2" maxlength="600">${esc(textoVariables(q.variables))}</textarea></label><div class="ap-fila"><label class="pn-f">Fórmula de la solución<input data-qf="formula" maxlength="200" value="${esc(q.formula || '')}" placeholder="V / R"></label><label class="pn-f">Tolerancia<input type="text" inputmode="decimal" data-qf="tolerancia" value="${esc(String(q.tolerancia ?? 2).replace('.', ','))}"></label><label class="pn-f">Tipo de tolerancia<select data-qf="modo"><option value="pct" ${q.modo !== 'abs' ? 'selected' : ''}>En %</option><option value="abs" ${q.modo === 'abs' ? 'selected' : ''}>Absoluta (±)</option></select></label><label class="pn-f">Unidad (opcional)<input data-qf="unidad" maxlength="20" value="${esc(q.unidad || '')}"></label></div>`
      : q.tipo === 'zonas' ? `<label class="pn-f">Imagen (https://… o materiales/…)<input data-qf="imagen" maxlength="500" value="${esc(q.imagen || '')}"></label><label class="pn-f">Zonas en % de la imagen, una por línea: «x, y, ancho, alto | nombre | sí» (sí = correcta)<textarea data-qf="zonasTxt" rows="3" maxlength="2000" placeholder="40, 30, 20, 15 | Condensador | sí">${esc(zonasTexto(q.zonas))}</textarea></label>${q.imagen ? `<div class="ex-zonas ex-zonas-prof"><img src="${esc(q.imagen)}" alt="">${(q.zonas || []).map((z) => `<span class="ex-zona ${z.correcta === false ? '' : 'ok'}" style="left:${z.x}%;top:${z.y}%;width:${z.w}%;height:${z.h}%" title="${esc(z.nombre || '')}"></span>`).join('')}</div>` : ''}`
      : q.tipo === 'clasificar' ? `<label class="pn-f">Grupos, uno por línea: «Grupo: elemento; elemento; …» (al alumno le salen todos mezclados y los arrastra)<textarea data-qf="grupos" rows="3" maxlength="4000" placeholder="Conductores: cobre; hierro&#10;Aislantes: plástico; madera">${esc(clasificarTexto(q.grupos))}</textarea></label>`
      : q.tipo === 'tabla' ? `<label class="pn-f">Tabla: 1.ª línea, los títulos; después una fila por línea. Celdas separadas por «|»; las que completa el alumno, entre [[ ]] (otras válidas con «|» dentro)<textarea data-qf="tabla" rows="4" maxlength="6000" placeholder="Magnitud | Unidad | Símbolo&#10;Tensión | [[voltio]] | [[V]]">${esc(tablaTexto(q))}</textarea></label>`
      : q.tipo === 'abierta' ? `<div class="ap-fila"><label class="pn-f">Extensión<select data-qf="extension"><option value="corta" ${q.extension !== 'larga' ? 'selected' : ''}>Corta (unas líneas)</option><option value="larga" ${q.extension === 'larga' ? 'selected' : ''}>Larga (editor con formato)</option></select></label></div><label class="pn-f">Rúbrica por apartados (opcional, «Criterio | puntos» o «Criterio | puntos | paso» por línea, p. ej. «Plantea | 1 | 0,25»; los puntos de la pregunta serán la suma)<textarea data-qf="rubricaQ" rows="3" maxlength="3000" placeholder="Explica la causa | 2&#10;Usa el vocabulario técnico | 1">${esc(rubricaQTexto(q.rubrica))}</textarea></label>`
      : ''}</div>`).join('');
  }
  function leerPreguntas() {
    const box = E.el?.querySelector('#apPreguntas'); if (!box) return;
    box.querySelectorAll('.ap-q').forEach((el) => {
      const q = E.preguntas[+el.dataset.qi]; if (!q) return;
      q.enunciado = el.querySelector('[data-qf=enunciado]').value.slice(0, 2000);
      q.puntos = Math.max(0.25, Math.min(100, Number(String(el.querySelector('[data-qf=puntos]').value).replace(',', '.')) || 1));
      const qc = el.querySelector('[data-qf=criterio]'); if (qc) { const v = qc.value.trim().slice(0, 60); if (v) q.criterio = v; else delete q.criterio; }
      const qi = el.querySelector('[data-qf=imgq]'); if (qi) { const v = qi.value.trim().slice(0, 500); if (v) q.imagen = v; else { delete q.imagen; delete q.alt; } }
      if (q.tipo === 'test') { const prev = q.opciones || []; q.opciones = [...el.querySelectorAll('[data-qf=op]')].map((x, j) => (imgEl(prev[j]) ? { ...prev[j], texto: x.value.slice(0, 500) } : x.value.slice(0, 500))); const c = el.querySelector('[data-qf=correcta]:checked'); q.correcta = c ? Number(c.value) : 0; }
      if (q.tipo === 'vf') q.correcta = el.querySelector('[data-qf=correcta]').value === 'true';
      if (q.tipo === 'corta') q.correcta = el.querySelector('[data-qf=aceptadas]').value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 20);
      const lineas = (k) => (el.querySelector(`[data-qf=${k}]`)?.value || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const conImgs = (q.tipo === 'emparejar' && [...(q.pares || []).flat(), ...(q.distractores || [])].some(imgEl)) || (q.tipo === 'clasificar' && (q.grupos || []).some((g) => (g.elementos || []).some(imgEl)));
      if (q.tipo === 'emparejar' && !conImgs) { q.pares = lineas('pares').slice(0, 12).map((l) => { const i = l.indexOf('|'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }); q.distractores = lineas('distractores').slice(0, 6); }
      if (q.tipo === 'ordenar') q.elementos = lineas('elementos').slice(0, 12);
      if (q.tipo === 'huecos') q.texto = el.querySelector('[data-qf=texto]').value.slice(0, 3000);
      if (q.tipo === 'numerica') { const n = (k) => Number(String(el.querySelector(`[data-qf=${k}]`).value).trim().replace(',', '.')); q.valor = n('valor'); q.tolerancia = n('tolerancia') || 0; q.modo = el.querySelector('[data-qf=modo]').value; q.unidad = el.querySelector('[data-qf=unidad]').value.trim().slice(0, 20); }
      if (q.tipo === 'variables') { const r = leeVariables(el.querySelector('[data-qf=variables]').value); q.variables = r.V; q.formula = el.querySelector('[data-qf=formula]').value.trim().slice(0, 200); q.tolerancia = Number(String(el.querySelector('[data-qf=tolerancia]').value).trim().replace(',', '.')) || 0; q.modo = el.querySelector('[data-qf=modo]').value; q.unidad = el.querySelector('[data-qf=unidad]').value.trim().slice(0, 20); }
      if (q.tipo === 'zonas') { q.imagen = el.querySelector('[data-qf=imagen]').value.trim(); q.zonas = leeZonas(el.querySelector('[data-qf=zonasTxt]').value); }
      if (q.tipo === 'clasificar' && !conImgs) q.grupos = lineas('grupos').slice(0, 6).map((l) => { const i = l.indexOf(':'); return { nombre: (i < 0 ? l : l.slice(0, i)).trim(), elementos: i < 0 ? [] : l.slice(i + 1).split(';').map((x) => x.trim()).filter(Boolean) }; });
      if (q.tipo === 'tabla') { const L = lineas('tabla').map(celdas); q.columnas = L[0] || []; q.filas = L.slice(1, 31).map((c) => ({ c })); }
      if (q.tipo === 'abierta') { q.extension = el.querySelector('[data-qf=extension]').value; const R = leerRubricaQ(lineas('rubricaQ'), q.rubrica); if (R.length) { q.rubrica = R; q.puntos = R.reduce((a, r) => a + r.p, 0); } else delete q.rubrica; }
    });
  }
  function leer(f) {
    leerPreguntas();
    const fd = new FormData(f); const e = E.edit;
    e.tipo = String(fd.get('tipo')); e.titulo = String(fd.get('titulo') || '').trim().slice(0, 150);
    e.texto = String(fd.get('texto') || '').slice(0, 20000); e.enlaces = leeEnlaces(fd.get('enlaces'));
    e.grupos = fd.getAll('grupos').map(String); e.estado = String(fd.get('estado') || 'borrador'); e.pub = deLocal(fd.get('pub'));
    e.tema = String(fd.get('tema') || '') || null;
    if (f.elements.pdfArch) { const v = String(fd.get('pdfArch') || ''); const o = f.elements.pdfArch.selectedOptions[0]; e.pdf = v ? { archivo: v, nombre: (o?.textContent || '').trim().slice(0, 150), descarga: !!fd.get('pdfDesc') } : null; }
    if (f.elements.intTipo) { const t = String(fd.get('intTipo') || ''); e.intErr = null; e.interactivo = t ? validarInteractivo({ tipo: t, ref: String(fd.get('intRef') || '').trim() }, (r, x) => { e.intErr = x; }) : null; }
    if (f.elements.orDrive) { const o = { drive: String(fd.get('orDrive') || '').trim().slice(0, 120), ruta: String(fd.get('orRuta') || '').trim().slice(0, 300), version: String(fd.get('orVer') || '').trim().slice(0, 30) }; E.origen = o.drive || o.ruta || o.version ? o : null; }
    if (f.elements.seccion) e.seccion = IDS_ELEMENTO.includes(String(fd.get('seccion'))) ? String(fd.get('seccion')) : null;
    e.nota = String(fd.get('nota') || '').trim().slice(0, 2000); if (fd.get('quitarPend')) e.pendiente = false;
    if (f.elements.puntos) { const p = Number(String(fd.get('puntos') || '').replace(',', '.')); e.puntos = p > 0 ? Math.min(1000, p) : null; }
    if (f.elements.fechaEntrega) e.fechaEntrega = deLocal(fd.get('fechaEntrega'));
    { const R = leerEditorRubrica(f); if (R) e.rubrica = R.filter((r) => r.c); }
    if (f.elements.categoria) e.categoria = String(fd.get('categoria'));
    if (f.elements.contenido) e.contenidoTxt = String(fd.get('contenido') || '');
    if (f.querySelector('#dcPlantilla')) e.contenidoTxt = JSON.stringify(leerPlantilla(f));
    if (f.elements.para) e.para = [...new Set(String(fd.get('para') || '').split(/[,;\s]+/).filter(Boolean).map(Number))].filter((n) => Number.isInteger(n) && n >= 1 && n <= 99).slice(0, 40);
    if (f.elements.copia) e.copia = !!fd.get('copia');
    if (f.elements.sinExternos) e.sinExternos = !!fd.get('sinExternos');
    if (f.elements.criterio) e.criterio = String(fd.get('criterio') || '').trim().slice(0, 60) || null;
    if (f.elements.opciones) e.opciones = String(fd.get('opciones') || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10).map((s) => s.slice(0, 300));
    if (f.elements.desde) e.examen = { desde: deLocal(fd.get('desde')), hasta: deLocal(fd.get('hasta')), limiteMin: parseInt(fd.get('limiteMin'), 10) || null, barajar: !!fd.get('barajar'), pantallaCompleta: !!fd.get('pantallaCompleta'), n: E.preguntas.length };
  }
  async function guardar(f) {
    leer(f); const e = E.edit; const msg = E.el.querySelector('#apItemMsg');
    const err = (t) => { msg.textContent = t; msg.className = 'pn-msg ko'; };
    if (!e.titulo) return err('Escribe un título.');
    const publicado = e.estado !== 'borrador';
    if (publicado && !e.grupos.length) return err('Para publicarlo, marca al menos un grupo en «Para».');
    if (e.estado === 'programar' && !(e.pub > Date.now())) return err('La fecha de publicación programada tiene que ser futura.');
    if (e.intErr) return err(e.intErr);
    const esRec = e.tipo === 'recuperacion';
    if (esRec && publicado && !(e.para || []).length) return err('Escribe los nº de lista que hacen la recuperación (p. ej. 3, 7, 12).');
    const esEx = e.tipo === 'examen';
    if (e.criterio && !criterioValido(e.criterio)) return err('El criterio solo puede llevar letras, números, «_», «.» o «-» (sin espacios), p. ej. eee_c1_1.');
    for (const [i, q] of (esEx ? E.preguntas : []).entries()) if (q.criterio && !criterioValido(q.criterio)) return err(`Pregunta ${i + 1}: el criterio solo puede llevar letras, números, «_», «.» o «-» (sin espacios).`);
    if (esEx) {
      const x = e.examen || {};
      if (!x.desde || !x.hasta || !(x.desde < x.hasta)) return err('El cuestionario tiene que abrirse antes de cerrarse.');
      if (publicado && !E.preguntas.length) return err('El cuestionario no tiene preguntas: añade alguna o guárdalo como borrador.');
      for (const [i, q] of E.preguntas.entries()) {
        if (!q.enunciado.trim()) return err(`La pregunta ${i + 1} no tiene enunciado.`);
        if (q.imagen && q.tipo !== 'zonas' && !imagenValida(q.imagen)) return err(`La pregunta ${i + 1}: la imagen tiene que ser una URL https://… o una ruta materiales/… / img/…`);
        if (q.tipo === 'test' && (q.opciones.filter((o) => txtEl(o).trim() || imgEl(o)).length < 2 || !(txtEl(q.opciones[q.correcta]).trim() || imgEl(q.opciones[q.correcta])))) return err(`La pregunta ${i + 1} necesita al menos 2 opciones y la correcta marcada.`);
        if (!BASICAS.includes(q.tipo)) { const errs = []; validarPregunta(q, i, (r, t) => errs.push(t)); if (errs.length) return err(errs[0]); }
      }
    }
    const M = motor(e.tipo);
    if (M) {
      let j; try { j = JSON.parse(e.contenidoTxt ?? JSON.stringify(e.contenido || {})); } catch (x) { return err('El contenido no es un JSON válido: revisa comas, comillas y llaves.'); }
      if (!j || typeof j !== 'object' || Array.isArray(j)) return err('El contenido tiene que ser un objeto JSON { … }.');
      const errs = []; const limpio = M.validar(j, (r, t) => errs.push(`contenido${r ? '.' + r : ''}: ${t}`));
      if (errs.length) return err(errs.slice(0, 3).join(' · '));
      e.contenido = e.tipo === 'piac' ? completarPiac(limpio, e.grupos) : limpio;
    }
    msg.textContent = 'Guardando…'; msg.className = 'pn-msg';
    const id = e.id || idItem();
    const entregable = entregableDe(e.tipo);
    const data = { curso: e.curso, asig: e.asig, tema: e.tema || null, tipo: e.tipo, titulo: e.titulo, texto: e.texto, enlaces: e.enlaces,
      fechaEntrega: entregable && !esEx ? e.fechaEntrega || null : null, puntos: entregable ? e.puntos ?? null : null,
      rubrica: entregable && !esEx ? e.rubrica || [] : [], categoria: entregable ? e.categoria || categoriaDe(e.tipo) : null, opciones: e.tipo === 'pregunta' ? e.opciones || [] : null,
      grupos: e.grupos, visible: publicado && !esRec ? e.grupos : [], publicado, pub: e.estado === 'programar' ? e.pub : null,
      orden: e.orden ?? 1000, origen: e.origen || null, pendiente: !!e.pendiente && !e.texto.replace(PEND, '').trim() && !e.enlaces.length, nota: e.nota || null,
      examen: esEx ? { desde: e.examen.desde, hasta: e.examen.hasta, limiteMin: e.examen.limiteMin, n: E.preguntas.length, ...(e.examen.pantallaCompleta || e.sinExternos ? { pantallaCompleta: true } : {}), ...(e.sinExternos ? { sinExternos: true } : {}) } : null, actualizado: Date.now() };
    if (entregable && !esEx) data.copia = e.copia !== false;
    if (entregable) data.sinExternos = !!e.sinExternos;
    if (e.unidad) data.unidad = e.unidad;
    if (esRec) { data.para = e.para || []; data.visibleAl = publicado ? visibleAlDe(e.grupos, data.para) : []; }
    if (e.criterio && entregable && !esEx) data.criterio = e.criterio;
    if (e.contenido && M) data.contenido = e.contenido;
    else if (e.id && st.items.get(e.id)?.contenido?.examenAct) data.contenido = { examenAct: st.items.get(e.id).contenido.examenAct }; // las oportunidades del examen de una actividad no se pierden al editar
    // v5: sección, PDF y versión interactiva (solo con las reglas nuevas; al editar no se pierden)
    if (st.reglasV5) { if (e.seccion) data.seccion = e.seccion; if (e.pdf?.archivo) data.pdf = e.pdf; if (e.interactivo?.tipo) data.interactivo = e.interactivo; }
    try {
      const b = writeBatch(db);
      b.set(doc(db, 'items', id), data);
      if (st.reglasV5 === true) { if (E.origen) b.set(doc(db, 'origenes', id), { ...E.origen, asig: e.asig, curso: e.curso }); else if (E.origenExiste) b.delete(doc(db, 'origenes', id)); }
      if (esEx) {
        const sep = E.preguntas.map((q) => (BASICAS.includes(q.tipo) ? null : separarPregunta(validarPregunta(q, 0, () => { }) || q)));
        const qs = E.preguntas.map((q, i) => sep[i] ? sep[i].publica : ({ id: q.id, tipo: q.tipo, enunciado: q.enunciado, puntos: q.puntos, ...(q.criterio ? { criterio: q.criterio } : {}), ...imagenDe(q), ...(q.tipo === 'test' ? { opciones: q.opciones } : {}) }));
        b.set(doc(db, 'examenes', id), { grupos: e.grupos, publicado, desde: Timestamp.fromMillis(e.examen.desde), hasta: Timestamp.fromMillis(e.examen.hasta), limiteMin: e.examen.limiteMin, barajar: e.examen.barajar, preguntas: qs, ...(e.examen.pantallaCompleta || e.sinExternos ? { pantallaCompleta: true } : {}), ...(e.sinExternos ? { sinExternos: true } : {}) });
        b.set(doc(db, 'claves', id), { respuestas: Object.fromEntries(E.preguntas.map((q, i) => [q.id, sep[i] ? sep[i].clave : q.correcta])) });
      } else if (e.id && st.items.get(e.id)?.tipo === 'examen') { b.update(doc(db, 'examenes', id), { publicado: false }); } // P1: las preguntas y claves de un examen no se borran (evidencia)
      await b.commit(); aula.olvidarExamen(id);
      const cb = E.alGuardar; cerrar(); cb?.(id);
    } catch (er) { err('❌ No se ha podido guardar (' + (er?.code || er?.message || 'error') + ').'); }
  }
  async function onClick(ev) {
    if (ev.target === E.el) { if (await confirmar('¿Cerrar sin guardar?')) cerrar(); return; }
    const bp = ev.target.closest('[data-dp]'); if (bp) { ev.preventDefault(); accionPlantilla(bp); return; }
    const b = ev.target.closest('[data-ed]'); if (!b) return;
    const acc = b.dataset.ed;
    if (acc === 'cancelar') return cerrar();
    if (acc === 'ejemplo') { const M = motor(E.edit.tipo); const ta = b.form?.elements.contenido; if (M && ta && (!ta.value.trim() || await confirmar('¿Cambiar el contenido por el ejemplo?'))) { ta.value = JSON.stringify(M.ejemplo || {}, null, 2); E.edit.contenidoTxt = ta.value; } return; }
    if (acc === 'plantillaRubrica' || acc.startsWith('rb')) { await accionRubrica(b, confirmar); return; }
    if (acc === 'exportar') { const it = st.items.get(E.edit?.id); if (it) api.exportar?.(it); return; }
    if (acc === 'subir') { b.form.adjF.click(); return; }
    if (acc === 'adj') {
      const f = b.form; const u = f.adjU.value.trim(); const t = f.adjT.value.trim();
      if (!enlaceValido(u)) { f.adjU.setCustomValidity('Pega un enlace que empiece por https:// (o materiales/…)'); f.adjU.reportValidity(); f.adjU.setCustomValidity(''); return; }
      f.enlaces.value = (f.enlaces.value.trim() ? f.enlaces.value.trim() + '\n' : '') + (t ? `${t} | ${u}` : u); f.adjU.value = ''; f.adjT.value = ''; return;
    }
    if (acc === 'banco') { leerPreguntas(); api.desdeBanco?.(E.edit.asig, (L) => { E.preguntas.push(...L); E.el.querySelector('#apPreguntas').innerHTML = preguntasHTML(); }); return; }
    if (acc.startsWith('q+')) { leerPreguntas(); E.preguntas.push(nuevaPregunta(acc.slice(2))); E.el.querySelector('#apPreguntas').innerHTML = preguntasHTML(); return; }
    const qi = +b.closest('[data-qi]')?.dataset.qi;
    if (['qUp', 'qDown', 'qDel', 'op+', 'op-'].includes(acc)) {
      leerPreguntas(); const P = E.preguntas;
      if (acc === 'qUp' && qi > 0) [P[qi - 1], P[qi]] = [P[qi], P[qi - 1]];
      if (acc === 'qDown' && qi < P.length - 1) [P[qi + 1], P[qi]] = [P[qi], P[qi + 1]];
      if (acc === 'qDel' && await confirmar('¿Quitar esta pregunta?')) P.splice(qi, 1);
      if (acc === 'op+' && P[qi].opciones.length < 8) P[qi].opciones.push('');
      if (acc === 'op-' && P[qi].opciones.length > 2) { P[qi].opciones.pop(); if (P[qi].correcta >= P[qi].opciones.length) P[qi].correcta = 0; }
      E.el.querySelector('#apPreguntas').innerHTML = preguntasHTML();
    }
  }
  function onChange(ev) {
    const t = ev.target;
    if (t.name === 'adjF' && t.form) { subirAdjuntos(t.form); return; }
    if (t.dataset.edDesc != null) { cambiarDescarga(t); return; }
    if (t.name === 'tipo' && t.form?.id === 'apItemForm') {
      leer(t.form); const e = E.edit;
      if (e.tipo === 'examen' && !e.examen) e.examen = { desde: Date.now(), hasta: Date.now() + 864e5, limiteMin: 30, barajar: true };
      e.categoria = categoriaDe(e.tipo); if (e.tipo === 'material') e.puntos = null; else if (e.puntos == null) e.puntos = 10;
      montar();
    }
    if (t.name === 'pub') { const r = t.form.querySelector('input[name=estado][value=programar]'); if (r) r.checked = true; }
  }
  function onSubmit(ev) { if (ev.target.id === 'apItemForm') { ev.preventDefault(); guardar(ev.target); } }
  const api = { abrir, cerrar, abierto: () => !!E.el, set alGuardar(f) { E.alGuardar = f; }, exportar: null };
  return api;
}
