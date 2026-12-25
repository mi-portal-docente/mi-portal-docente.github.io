// Prueba de UN alumno (cuaderno): verla completa y exportarla a PDF, de una en una. Solo lectura: no escribe ni borra nada.
//  · abrirEvidencia(db, …): lee de Firestore lo de ese alumno y lo muestra en una hoja; con «imprimir» abre además el
//    cuadro de impresión del navegador (Guardar como PDF). Sin nombres: solo grupo y nº de lista.
//  · Si falla alguna lectura se avisa y no se enseña nada: una evidencia a medias no vale para una reclamación.
import { collection, doc as docRef, getDoc, getDocs, query, where } from 'firebase/firestore';
import { esc, nombreArchivo } from './util.js';
import { sha256Hex } from './copias-ui.js';
import { intentosDeEntrega } from '../circ/oportunidades.js';
import { fmtNota, versionAlumno, semillaAlumno } from '../lms/modelo.js';
import { limpiarDoc, imagenesDe } from '../lms/doc-html.js';
import { valoresAlumno, sustituir, evaluarFormula } from '../lms/formula.js';
import { ajusteDe } from '../lms/ajustes.js';
import { resumenSalidas } from './modo-examen.js';
import { respuestaTexto, solucionTexto, nombreTipoPregunta } from './examen-ui.js';
import { hojaLecturaHTML } from './hoja-ui.js';
import { despachoLecturaHTML } from './despacho-ui.js';
import { ic } from './ico.js';
import { aJSON } from '../lms/copia.js';

const ASIG = (a) => String(a || '').toUpperCase();
const TZ = 'Europe/Madrid';
const ms = (x) => (x?.__fecha ? Date.parse(x.__fecha) : typeof x === 'number' ? x : typeof x === 'string' && x ? Date.parse(x) : null);
const f = (x) => { const t = ms(x); return t ? new Date(t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: TZ }) : '—'; };
const hora = (t) => new Date(t).toLocaleTimeString('es-ES', { timeZone: TZ });
const br = (t) => esc(t).replace(/\n/g, '<br>');
const num = (x) => (typeof x === 'number' ? fmtNota(x) : null);
const fila = (t, v) => (v ? `<tr><th>${t}</th><td>${v}</td></tr>` : '');
const SAL = { pantalla: 'salió de pantalla completa', 'pestaña': 'cambió de pestaña', ventana: 'cambió de ventana', bloqueo: 'BLOQUEO de la prueba', desbloqueo: 'desbloqueo con código' };

function puntosQ(q, d) {
  if (!d) return null;
  if (typeof d[q.id] === 'number') return d[q.id];
  const p = (q.rubrica || []).map((_, i) => d[`${q.id}_r${i}`]).filter((x) => typeof x === 'number');
  return p.length ? p.reduce((a, b) => a + b, 0) : null;
}
const imgs = (q) => {
  const L = [];
  if (q.imagen && q.tipo !== 'zonas') L.push([q.imagen, '']);
  for (const [k, n] of [['opciones', (i) => String.fromCharCode(65 + i)], ['izquierda', (i) => `izq. ${i + 1}`], ['derecha', (i) => String.fromCharCode(65 + i)], ['elementos', (i) => String(i + 1)]])
    (q[k] || []).forEach((o, i) => { if (o && typeof o === 'object' && o.imagen) L.push([o.imagen, n(i)]); });
  return L.length ? `<div class="figs">${L.map(([u, t]) => `<figure><img src="${esc(u)}" alt="">${t ? `<figcaption>${esc(t)}</figcaption>` : ''}</figure>`).join('')}</div>` : '';
};
function preguntaHTML(E, a, q, i, pos) {
  const el = E.elemento; const r = a.trabajo?.respuestas?.[q.id]; const k = el.claves?.[q.id];
  let enun = q.enunciado || ''; let sol = k != null || q.tipo === 'abierta' ? solucionTexto(q, k) : '';
  if (q.tipo === 'variables') {
    const v = a.datosExamen?.[q.id] || valoresAlumno(q.variables, semillaAlumno(el.id, a.al), q.id);
    enun = sustituir(enun, v);
    try { const x = evaluarFormula(k.f, v); if (Number.isFinite(x)) sol = `${String(Math.round(x * 1e4) / 1e4).replace('.', ',')}${q.unidad ? ' ' + q.unidad : ''} (${sol})`; } catch (e) { /* se deja la fórmula */ }
  }
  const p = puntosQ(q, a.nota?.detalle); const max = q.puntos || 1; const vacia = r == null || r === '';
  const ops = q.tipo === 'test' ? `<ul class="ops">${(q.opciones || []).map((o, j) => `<li class="${r === j ? 'el' : ''}">${r === j ? '☒' : '☐'} ${esc(typeof o === 'string' ? o : o.texto || 'imagen ' + String.fromCharCode(65 + j))}</li>`).join('')}</ul>` : '';
  const texto = q.tipo === 'huecos' ? `<p class="huecos">${br((q.texto || '').replace(/\[\[(\d+)\]\]/g, '____($1)'))}</p>` : '';
  const tabla = q.tipo === 'tabla' ? `<table class="tb"><tr>${(q.columnas || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${(q.filas || []).map((x) => `<tr>${(x.c || []).map((c) => { const m = /^\[\[(\d+)\]\]$/.exec(c); return `<td>${m ? `<b>${esc((r || [])[m[1] - 1] || '—')}</b> <small>(${m[1]})</small>` : esc(c)}</td>`; }).join('')}</tr>`).join('')}</table>` : '';
  const zona = q.tipo === 'zonas' && q.imagen ? `<div class="zona"><img src="${esc(q.imagen)}" alt="">${r && r.x != null ? `<span style="left:${Number(r.x)}%;top:${Number(r.y)}%"></span>` : ''}</div>` : '';
  const larga = q.tipo === 'abierta' && q.extension === 'larga' && !vacia ? `<div class="doc">${limpiarDoc(String(r))}</div>` : '';
  const rub = q.rubrica?.length && a.nota?.detalle ? `<table class="tb">${q.rubrica.map((x, j) => `<tr><td>${esc(x.c)}</td><td class="n">${num(a.nota.detalle[`${q.id}_r${j}`]) ?? '—'} / ${fmtNota(x.p)}</td></tr>`).join('')}</table>` : '';
  const cls = p == null ? '' : p >= max ? 'ok' : p > 0 ? 'me' : 'no';
  return `<section class="q"><div class="qh"><b>${i + 1}. ${br(enun)}</b><span class="pt ${cls}">${p == null ? 'sin puntuar' : fmtNota(p)} / ${fmtNota(max)}</span></div>
    <small>${esc(nombreTipoPregunta(q.tipo))}${pos != null && pos !== i ? ` · en su examen salió la ${pos + 1}.ª` : ''}${ajusteDe(a.nota?.detalle, q.id) ? ' · puntos ajustados por el profesor' : ''}</small>${imgs(q)}${ops}${texto}${tabla}${zona}
    <p class="res"><span>Respuesta</span> ${vacia ? '— sin responder' : larga ? '' : br(respuestaTexto(q, r))}</p>${larga}${sol ? `<p class="sol"><span>Solución</span> ${br(sol)}</p>` : ''}${rub}</section>`;
}
function rubricaHTML(el, n) {
  if (!el.rubrica?.length) return '';
  return `<h2>Rúbrica</h2><table class="tb"><tr><th>Apartado</th><th>Valoración</th><th class="n">Máx.</th></tr>${el.rubrica.map((r, i) => { const v = n?.detalle?.['r' + i]; const k = typeof v === 'number' && r.p ? Math.round((v / r.p) * 4) : 0; const niv = k > 0 && (r.niveles || [])[k - 1]; const nt = r.clase ? 'se evalúa en clase' : typeof v === 'number' ? fmtNota(v) + (niv ? ` · ${niv}` : '') : v; return `<tr><td>${esc(r.c)}</td><td>${esc(nt ?? '—')}</td><td class="n">${fmtNota(r.p)}</td></tr>`; }).join('')}</table>`;
}
// extra: { copias: [{hash, ok, archivo, img}], imagenes: {img1: dataURL}, sha } (sale de «Exportar todo»)
export function paginaAlumno(E, a, extra = {}) {
  const el = E.elemento; const t = a.trabajo; const n = a.nota; const nn = String(a.numero).padStart(2, '0'); const avisos = [];
  const sal = resumenSalidas(a.incidencias || []); const P = el.examen?.preguntas || [];
  const pos = new Map(el.examen ? versionAlumno(el.examen, el.id, a.al).preguntas.map((q, i) => [q.id, i]) : []);
  let doc = '';
  if (t?.doc) {
    const s = String(t.doc);
    if (s.startsWith('{"v":1')) doc = hojaLecturaHTML(el, s).replace(/<details/g, '<details open');
    else if (s.startsWith('{"v":"dv1"')) doc = despachoLecturaHTML(el, s);
    else if (/^\s*[{[]/.test(s)) { avisos.push('trabajo interactivo: solo está en el JSON y en el portal'); doc = '<p class="av">Trabajo interactivo: no se puede dibujar aquí. Los datos completos salen en «Exportar evidencias» de la actividad.</p>'; }
    else {
      doc = limpiarDoc(s); const faltan = imagenesDe(doc).filter((i) => !extra.imagenes?.[i]);
      if (faltan.length) avisos.push(`faltan ${faltan.length} imagen(es) del documento`);
      const d = new DOMParser().parseFromString(`<body>${doc}</body>`, 'text/html');
      d.querySelectorAll('img[data-img]').forEach((im) => { const u = extra.imagenes?.[im.dataset.img]; if (/^data:image\//.test(u || '')) im.src = u; else im.outerHTML = '<p class="av">[Falta una imagen del documento]</p>'; });
      doc = d.body.innerHTML;
    }
  }
  const cop = (a.copias || []).map((c, i) => { const x = extra.copias?.find((y) => y.hash === c.hash); if (!x) avisos.push(`copia ${i + 1} sin archivo`); else if (!x.ok) avisos.push(`copia ${i + 1}: la huella NO coincide`);
    return `<tr><td>${i + 1}. ${esc(c.tipo || c.mime || 'archivo')} · ${Math.round((c.bytes || 0) / 1024)} KB · ${f(c.fecha)}<br><code>SHA-256 ${esc(c.hash)}</code><br>${x ? (x.ok ? 'Huella comprobada' : 'LA HUELLA NO COINCIDE') : 'Archivo no disponible'}${x && !x.img ? ' · el archivo se descarga aparte, desde esta misma vista' : ''}${x?.img ? `<br><img class="cop" src="${x.img}" alt="">` : ''}</td></tr>`; }).join('');
  const html = `<header><div><small>Evidencia de evaluación · ${esc(ASIG(el.asig))} · ${esc(String(el.curso || '').replace(/^c(?=\d)/, ''))}</small><h1>${esc(el.titulo)}</h1><p>${esc(a.grupoNombre)} · n.º ${nn}</p></div><div class="nota"><small>Nota</small><b>${n?.nota != null ? esc(fmtNota(n.nota)) : '—'}</b>${n?.puntos != null ? `<small>${fmtNota(n.puntos)} / ${fmtNota(n.max)} pt</small>` : ''}</div></header>
  <table class="ficha">
  ${fila('Estado', t ? esc(t.estado) + (t.nEntregas ? ` · ${t.nEntregas} entrega(s)` : '') : '<b>Sin entrega</b>')}
  ${t ? fila('Fechas', [t.inicio && `inicio ${f(t.inicio)}`, t.entregadoEn && `entregado ${f(t.entregadoEn)}`, `último guardado ${f(t.fecha)}`, t.devFecha && `devuelto ${f(t.devFecha)}`].filter(Boolean).join(' · ')) : ''}
  ${el.fechaEntrega ? fila('Fecha límite', f(el.fechaEntrega)) : ''}
  ${el.examen ? fila('Prueba', [el.examen.desde && `abierta de ${f(el.examen.desde)} a ${f(el.examen.hasta)}`, el.examen.limiteMin && `${el.examen.limiteMin} min`, a.prueba && `${a.prueba.nBloqueos} bloqueo(s)`].filter(Boolean).join(' · ')) : ''}
  ${fila('Criterio', esc(Array.isArray(el.criterio) ? el.criterio.join(', ') : typeof el.criterio === 'string' ? el.criterio : ''))}
  ${n ? fila('Calificación', `${n.publicada ? 'publicada' : 'sin publicar'}${n.fecha ? ' · ' + f(n.fecha) : ''}${n.comentario ? '<br>' + br(n.comentario) : ''}`) : ''}
  ${fila('Salidas', sal.map((s) => `${hora(s.t)} ${esc(SAL[s.tipo] || s.tipo)}${s.dur != null ? ` (${s.dur} s)` : ''}`).join('<br>'))}
  ${a.registro ? fila('Edición', `${Math.round((a.registro.seg || 0) / 60)} min escribiendo · ${a.registro.pegados?.length || 0} pegado(s)`) : ''}
  ${fila('Versiones', a.versiones?.length ? a.versiones.map((v) => `${v.n}.ª ${f(v.fecha)}`).join(' · ') : '')}
  ${fila('Enlaces', (t?.enlaces || []).map((e) => `${esc(e.u)} <small>(añadido ${f(e.fecha)}; el contenido pudo cambiar después)</small>`).join('<br>'))}
  ${fila('Comentarios', (a.comentarios || []).map((c) => `${f(c.fecha)} · ${esc(c.autor)}: ${br(c.texto)}`).join('<br>'))}
  </table>
  ${el.texto ? `<h2>Enunciado</h2><div class="enun">${br(el.texto)}</div>` : ''}
  ${P.length ? `<h2>${t?.respuestas ? 'Preguntas y respuestas' : 'Preguntas'}</h2>${P.map((q, i) => preguntaHTML(E, a, q, i, pos.get(q.id))).join('')}` : ''}
  ${!P.length && t?.respuestas ? `<h2>Respuestas</h2><pre>${esc(JSON.stringify(t.respuestas, null, 1))}</pre>` : ''}
  ${doc ? `<h2>Trabajo entregado</h2><div class="doc">${doc}</div>` : ''}${t?.texto ? `<h2>Texto entregado</h2><div class="doc">${br(t.texto)}</div>` : ''}
  ${rubricaHTML(el, n)}${cop ? `<h2>Archivos entregados</h2><table class="tb">${cop}</table>` : ''}
  ${extra.html || ''}
  <p class="pie">Sacado del portal el ${f(E.fecha)}. Sin nombres: grupo y n.º de lista.</p>`;
  return { html, avisos };
}

// Entrega de un laboratorio 3D (Circuitos, Vivienda, ESP32). El montaje se ve en el simulador, desde «Laboratorio».
export function paginaLab({ e, titulo, grupoNombre, asig = '' }) {
  const d = e.datos || {}; const c = d.comprobacion; const r = d.respuestas || {}; const inf = d.informe || {};
  const ks = Object.keys(r).sort((a, b) => a - b); const L = intentosDeEntrega(e);
  let mt = null; try { mt = JSON.parse(d.materiales || 'null'); } catch (x) { mt = null; }
  return `<header><div><small>Evidencia de evaluación · ${esc(ASIG(asig))} · Simuladores</small><h1>${esc(titulo)}</h1><p>${esc(grupoNombre)} · n.º ${String(e.numero).padStart(2, '0')}</p></div><div class="nota"><small>Nota</small><b>${e.nota != null ? esc(fmtNota(e.nota)) : '—'}</b></div></header>
  <table class="ficha">${fila('Entregado', f(e.fecha))}${fila('Aciertos', esc(d.aciertos || ''))}${typeof c?.nota === 'number' ? fila('Nota automática', esc(fmtNota(c.nota))) : ''}${fila('Comentario', br(e.comentario || ''))}${fila('Intentos', L.map((x) => `Intento ${esc(x.k)}: ${esc(x.a)}/${esc(x.t)} · nota ${esc(fmtNota(x.n))}${x.g ? ' · guiado' : ''}`).join('<br>'))}</table>
  ${c ? `<h2>${c.ok ? 'Comprobación correcta' : 'Comprobación con fallos'}</h2><ul class="ops">${(c.items || []).map((x) => `<li class="${x.ok ? 'ok' : 'no'}">${x.ok ? '☒' : '☐'} ${esc(x.t)}</li>`).join('')}</ul>` : ''}
  ${ks.length ? `<h2>Respuestas</h2><ul class="ops">${ks.map((k) => `<li>Pregunta ${esc(+k + 1)}: <b>${esc(r[k])}</b></li>`).join('')}</ul>` : ''}
  ${mt ? `<h2>Materiales · ${esc(String(mt.total ?? '').replace('.', ','))} €</h2><ul class="ops">${(mt.filas || []).map((x) => `<li>${esc(x.c)}: ${esc(String(x.n).replace('.', ','))} ${esc(x.u)}</li>`).join('')}</ul>` : ''}
  ${[['Mediciones', inf.mediciones], ['Problemas y soluciones', inf.problemas], ['Reto y conclusiones', inf.conclusiones]].filter((x) => x[1]).map(([t, v]) => `<h2>${t}</h2><div class="doc">${br(v)}</div>`).join('')}
  ${d.montaje ? (d.montaje.length <= 9000 ? `<h2>Montaje del alumno</h2><p><small>Datos del montaje tal como lo entregó. Con ellos se puede volver a abrir en el simulador.</small></p><pre class="mj">${esc(d.montaje)}</pre>` : '<p class="av">El montaje es grande y no cabe aquí: descárgalo con el botón «Montaje» y guárdalo junto a este PDF.</p>') : ''}
  <p class="pie">Sacado del portal el ${f(Date.now())}. Sin nombres: grupo y n.º de lista.</p>`;
}

// ---------------------------------------------------------------- lectura de un alumno
async function leerAlumno(db, it, id, { al, grupo, grupoNombre, numero, examen, claves }) {
  const uno = (col) => getDoc(docRef(db, col, id)).then((d) => (d.exists() ? { id: d.id, ...aJSON(d.data()) } : null));
  const sub = (col) => getDocs(collection(db, 'trabajos', id, col)).then((q) => q.docs.map((d) => ({ id: d.id, ...aJSON(d.data()) })));
  const [t, nota, registro, inc, prueba, versiones, comentarios, copias, imagenes] = await Promise.all([uno('trabajos'), uno('notas'), uno('registros'), uno('incidencias'), uno('pruebas'),
    getDocs(query(collection(db, 'versiones'), where('trabajo', '==', id))).then((q) => q.docs.map((d) => aJSON(d.data()))), sub('comentarios'), sub('copias'), sub('imagenes')]);
  const porFecha = (a, b) => (ms(a.fecha) || 0) - (ms(b.fecha) || 0);
  const a = { al, grupo, grupoNombre, numero, nota, registro, versiones: versiones.sort((x, y) => (x.n || 0) - (y.n || 0)), comentarios: comentarios.sort(porFecha), copias: copias.sort(porFecha),
    incidencias: inc?.salidas || [], prueba: prueba ? { nBloqueos: prueba.nBloqueos || 0 } : null,
    trabajo: t ? { ...t, estado: t.estado || 'entregado', enlaces: (t.enlaces || []).map((u, i) => ({ u, fecha: t.enlacesT?.[i] || null })) } : null };
  const E = { fecha: Date.now(), elemento: { ...it, examen: examen || null, claves: claves?.respuestas || null } };
  const arch = await Promise.all(a.copias.filter((c) => c.data?.__bytes).map(async (c) => {
    const bytes = Uint8Array.from(atob(c.data.__bytes), (x) => x.charCodeAt(0));
    return { hash: c.hash, ok: (await sha256Hex(bytes)) === c.hash, nombre: c.nombre, mime: c.mime, bytes, img: /^image\/(png|jpeg|webp|gif)$/.test(c.mime) ? `data:${c.mime};base64,${c.data.__bytes}` : null };
  }));
  return { E, a, extra: { copias: arch, imagenes: Object.fromEntries(imagenes.map((i) => [i.id, i.data])) } };
}

// ---------------------------------------------------------------- hoja en pantalla
const CSS = `*{box-sizing:border-box}body{font:10.5pt/1.45 "Liberation Sans",Arial,sans-serif;color:#1d1d1f;margin:0}
header{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #1d1d1f;padding-bottom:8px;margin-bottom:10px}
h1{font-size:16pt;line-height:1.2;margin:2px 0}h2{font-size:12pt;margin:16px 0 6px;break-after:avoid}p{margin:4px 0}small,.pie{color:#555;font-size:8.5pt}
.nota{border:1px solid #999;border-radius:8px;padding:6px 14px;text-align:center;align-self:flex-start;white-space:nowrap}.nota b{display:block;font-size:20pt;line-height:1.15}.nota small{display:block}
table{border-collapse:collapse;width:100%}.ficha th{width:88px;text-align:left}.ficha td,.ficha th{padding:3px 6px 3px 0;vertical-align:top;border-bottom:1px solid #ddd}
.tb{margin:6px 0}.tb td,.tb th,.doc td,.doc th{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}.tb .n{text-align:right;white-space:nowrap}
td,p,li,.qh b{overflow-wrap:anywhere}code{font-size:8pt;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:8.5pt}
.q{border-top:1px solid #ccc;padding:8px 0;break-inside:avoid}.qh{display:flex;justify-content:space-between;gap:12px;break-after:avoid}.pt{white-space:nowrap;font-weight:700}.ok{color:#17692e}.me{color:#8a5300}.no{color:#a3161a}
.ops{list-style:none;margin:4px 0;padding:0}.ops .el{font-weight:700}.res span,.sol span{font-weight:700;margin-right:4px}.sol{color:#17692e}
.figs{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.figs figure{margin:0;text-align:center;font-size:8.5pt}.figs img{max-height:150px;max-width:220px}
.zona{position:relative;display:block;width:fit-content;margin:6px 0}.zona img{max-width:340px;max-height:260px;display:block}.zona span{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border:3px solid #d00;border-radius:50%}
.doc{border:1px solid #bbb;border-radius:6px;padding:8px 10px;margin:4px 0}.doc img,.cop{max-width:100%;max-height:420px}.doc svg.ic{width:14px;height:14px}.av{color:#8a5300;font-weight:700}
.pie{margin-top:18px;border-top:1px solid #ddd;padding-top:6px}figure,img,tr{break-inside:avoid}
body{padding:28px 32px;background:#fff}@page{size:A4;margin:14mm}@media print{body{padding:0}}@media screen and (max-width:640px){body{padding:16px}header{flex-wrap:wrap}}
.ops .ok{color:#17692e}.ops .no{color:#a3161a}pre.mj{font-size:6.5pt;line-height:1.3;color:#444}.hoja+.hoja{break-before:page;margin-top:40px}@media print{.hoja+.hoja{margin-top:0}}.idx td.n,.idx th.n{text-align:right;white-space:nowrap}.pn-t,.hj-t{font-size:9pt}`;
const limpio = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
// alMarcar: tras imprimir se pregunta si se ha guardado el PDF; si dice que sí, se marca como exportada (el navegador no lo dice).
function hojaEnPantalla({ html, avisos = [], archivos = [], nombre, titulo, imprimir, alMarcar }) {
  document.querySelector('.evi-modal')?.remove(); const antes = document.activeElement;
  const m = document.createElement('div'); m.className = 'cl-modal evi-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', titulo);
  m.innerHTML = `<div class="cl-dlg evi-dlg"><header class="evi-h"><h3>${esc(titulo)}</h3><button type="button" class="btn small primary" data-evi="pdf">${ic('download')} Exportar en PDF</button><button type="button" class="btn small" data-evi="cerrar">${ic('x')} Cerrar</button></header>
    ${avisos.length ? `<p class="evi-av" role="status">${esc(avisos.join(' · '))}</p>` : ''}
    ${alMarcar ? `<div class="evi-ok" role="status" hidden><span><b>¿Has guardado el PDF?</b> Súbelo a su carpeta de Drive y márcala como exportada.</span><button type="button" class="btn small primary" data-evi="marcar">${ic('circle-check')} Sí, marcar como exportada</button><button type="button" class="btn small" data-evi="nomarcar">Todavía no</button></div>` : ''}
    ${archivos.length ? `<div class="evi-arch"><span>Archivos aparte:</span>${archivos.map((x, i) => `<button type="button" class="btn small" data-evi="archivo" data-i="${i}">${ic('paperclip')} ${esc(x.nombre || 'archivo')}</button>`).join('')}</div>` : ''}
    <iframe class="evi-hoja" title="Prueba del alumno" sandbox="allow-same-origin allow-modals"></iframe></div>`;
  const fr = m.querySelector('iframe');
  const cerrar = () => { m.remove(); document.body.classList.remove('cl-modal-abierto'); document.removeEventListener('keydown', tecla, true); antes?.isConnected && antes.focus?.(); };
  const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
  const pdf = () => { // el navegador propone como nombre del PDF el título de la página
    const t = document.title; document.title = nombre; const fin = () => { document.title = t; }; const w = fr.contentWindow;
    const preguntar = () => { const o = m.querySelector('.evi-ok'); if (o?.hidden) { o.hidden = false; o.querySelector('button').focus(); } };
    w.addEventListener('afterprint', fin, { once: true }); w.focus(); w.print(); setTimeout(fin, 60e3); setTimeout(preguntar, 400); // print() espera a que se cierre el cuadro en casi todos los navegadores
  };
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-evi]'); if (!b) { if (e.target === m) cerrar(); return; }
    if (b.dataset.evi === 'cerrar') cerrar();
    if (b.dataset.evi === 'pdf') pdf();
    if (b.dataset.evi === 'nomarcar') m.querySelector('.evi-ok').hidden = true;
    if (b.dataset.evi === 'marcar') { b.disabled = true; try { await alMarcar(); cerrar(); } catch (er) { b.disabled = false; m.querySelector('.evi-ok span').textContent = 'No se ha podido guardar la marca. Comprueba la conexión y vuelve a pulsar.'; } }
    if (b.dataset.evi === 'archivo') { const x = archivos[+b.dataset.i]; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([x.bytes], { type: x.mime || 'application/octet-stream' })); a.download = `${nombre}_${nombreArchivo(x.nombre) || 'archivo'}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3); }
  });
  document.addEventListener('keydown', tecla, true);
  fr.addEventListener('load', async () => {
    await Promise.all([...fr.contentDocument.images].map((i) => i.complete || new Promise((ok) => { i.onload = i.onerror = ok; })));
    if (imprimir && m.isConnected) pdf();
  }, { once: true });
  fr.srcdoc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(nombre)}</title><style>${CSS}</style></head><body>${html}</body></html>`;
  document.body.appendChild(m); document.body.classList.add('cl-modal-abierto'); m.querySelector('[data-evi=pdf]').focus();
}
const nombrePDF = (asig, titulo, grupo, n) => [ASIG(asig), titulo, grupo, n == null ? '' : String(n).padStart(2, '0')].map(limpio).filter(Boolean).join('_');
const dosCifras = (n) => String(n).padStart(2, '0');
// Página de una prueba: o = { it, … } (aula) o { e, titulo, … } (simulador). Devuelve { html, avisos, archivos }.
async function paginaDe(db, o) {
  if (o.e) { const mj = o.e.datos?.montaje; return { html: paginaLab(o), avisos: mj && mj.length > 9000 ? ['el montaje se descarga aparte'] : [], archivos: mj ? [{ nombre: `Montaje_n${dosCifras(o.e.numero)}_${limpio(o.titulo)}.json`, mime: 'application/json', bytes: mj }] : [] }; }
  const { E, a, extra } = await leerAlumno(db, o.it, o.id, o); extra.html = o.html || '';
  const { html, avisos } = paginaAlumno(E, a, extra); return { html, avisos, archivos: extra.copias };
}
export async function abrirEvidencia(db, o) {
  const p = await paginaDe(db, o); const titulo = o.titulo || o.it.titulo; const n = o.e?.numero ?? o.numero;
  hojaEnPantalla({ ...p, nombre: nombrePDF(o.asig || o.it?.asig, titulo, o.grupoNombre, n), titulo: `${titulo} · nº ${dosCifras(n)}`, imprimir: o.imprimir, alMarcar: o.alMarcar });
}
// Varias pruebas en un solo archivo, cada una en su página, con una portada que las enumera. Si una no se puede leer, no se enseña ninguna.
export async function abrirVarias(db, L, { titulo, nombre, resumen = '', asig, grupoNombre, numero = null, imprimir, alMarcar, alAvanzar }) {
  const P = []; for (const o of L) { alAvanzar?.(P.length + 1, L.length); P.push(await paginaDe(db, o)); }
  const indice = `<div class="hoja"><header><div><small>Evidencias de evaluación · ${esc(ASIG(asig))}</small><h1>${esc(titulo)}</h1><p>${esc(resumen)}</p></div></header>
    <table class="tb idx"><tr><th class="n">N.º</th><th>Prueba</th><th>Entregada</th><th class="n">Nota</th></tr>${L.map((o) => `<tr><td class="n">${dosCifras(o.numero ?? o.e?.numero)}</td><td>${esc(o.titulo)}</td><td>${f(o.fecha)}</td><td class="n">${o.nota != null ? esc(fmtNota(o.nota)) : 'sin nota'}</td></tr>`).join('')}</table>
    <p class="pie">Sacado del portal el ${f(Date.now())}. Sin nombres: grupo y n.º de lista.</p></div>`;
  hojaEnPantalla({ html: indice + P.map((p) => `<div class="hoja">${p.html}</div>`).join(''), avisos: P.flatMap((p, i) => p.avisos.map((x) => `${L[i].titulo}${numero == null ? ` (nº ${dosCifras(L[i].numero ?? L[i].e?.numero)})` : ''}: ${x}`)), archivos: P.flatMap((p) => p.archivos), nombre: nombrePDF(asig, nombre, grupoNombre, numero), titulo, imprimir, alMarcar });
}
