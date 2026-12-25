// Panel › Evidencias: qué falta por corregir, qué falta por exportar y qué está ya guardado, clase por clase.
// El camino de cada prueba es siempre el mismo: entregada → nota → exportada (PDF que el profesor sube a su Drive).
// Solo salen las actividades evaluables con algo entregado. Aquí no se borra nada: lo único que se escribe es la marca
// «exportada» (lms/marcas-evidencia.js) y, si el profesor lo pide, el cierre de una prueba abierta.
import { collection, doc, getDoc, getDocs, query, where, setDoc } from 'firebase/firestore';
import { esc } from './util.js';
import { ic } from './ico.js';
import { confirmar, avisar } from './dialogo.js';
import { asignatura } from '../lms/biblioteca.js';
import { fmtNota, idTrabajo } from '../lms/modelo.js';
import { noCuentanEfectivo } from '../lms/evaluable.js';
import { idMarcas, firma, marcaDe, paso, parcheMarcas, vencidoSinEntregar, contar } from '../lms/marcas-evidencia.js';
import { abrirEvidencia, abrirVarias } from './evidencia-alumno.js';
import { esItemEscape, detalleEscapeHTML } from '../escape/cuaderno-escape.js';
import { EVALS } from '../circ/evaluaciones.js';
import { VIV_EV } from '../viv/indice.js';
import { pruebaAbierta, abrirPrueba } from '../ui/cierre-pruebas.js';
import { finDe } from '../lms/cierres.js';
import { cierreExamen, examenVencido } from '../act/intentos.js';
import { cuando } from './acceso-clase.js';

const pad = (n) => String(n).padStart(2, '0');
const dia = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const aMs = (x) => x?.toMillis?.() ?? (typeof x === 'number' ? x : null);

export function crearEvidenciasPanel({ db, A, ps, st, aula, columnas, grupoSel, asigGrupo, tituloPractica, pintar, guardarApartados }) {
  const C = { cache: new Map(), cargando: false, vista: 'prueba', abiertos: new Set(), msg: '' };
  try { C.vista = localStorage.getItem('ap.evidVista') === 'alumno' ? 'alumno' : 'prueba'; } catch (e) { /* sin almacenamiento */ }
  document.addEventListener('toggle', (ev) => { const k = ev.target?.dataset?.evd; if (k) { if (ev.target.open) C.abiertos.add(k); else C.abiertos.delete(k); } }, true);

  // ------------------------------------------------------------ datos
  const vivo = (g, asig) => A.gEsc === `${g.id}|${asig}` && A.listoG;
  function datos(g, asig) {
    if (vivo(g, asig)) return { trabajos: A.trabajos, notas: A.notas, marcas: A.evid };
    const c = C.cache.get(g.id); if (!c) return null; const mismo = A.gEsc?.startsWith(g.id + '|') && A.listoG;
    return mismo ? { trabajos: c.trabajos, notas: A.notas, marcas: A.evid } : c;
  }
  const labsDe = (g, c) => ps.entregas.filter((e) => e.grupo === g.id && e.practica === c.lab);
  function ficha(g, asig, c, n, D, dato) {
    const nt = c.lab ? { nota: dato.nota, comentario: dato.comentario } : D.notas.get(idTrabajo(c.k, g.id, n));
    const nota = nt?.nota ?? null; const h = firma({ fecha: dato.fecha, nota, comentario: nt?.comentario, detalle: c.lab ? null : nt?.detalle }); const marca = marcaDe(D.marcas, c.k, n);
    return { c, k: c.k, n, fecha: dato.fecha, nota, h, marca, p: paso({ nota, marca, h }), e: c.lab ? dato : null, tiempo: dato.estado === 'en_curso', titulo: c.lab ? tituloPractica(c.lab, dato.titulo) : c.it.titulo };
  }
  const entregado = (tr, it) => !!tr && (tr.estado === 'en_curso' ? it.tipo === 'examen' && vencidoSinEntregar(tr, it.examen) : !['borrador', 'devuelto'].includes(tr.estado));
  // Lista de pruebas entregadas de una clase y asignatura (null = todavía no se ha leído)
  function fichas(g, asig) {
    const D = datos(g, asig); if (!D) return null; const cols = columnas(g, asig).filter((c) => !c.pct); const no = noCuentanEfectivo(st.secConf, asig, cols); const L = [];
    const por = new Map(); for (const tr of D.trabajos.values()) { if (!por.has(tr.item)) por.set(tr.item, []); por.get(tr.item).push(tr); }
    for (const c of cols) {
      if (no.has(c.k)) continue;
      if (c.lab) { for (const e of labsDe(g, c)) L.push(ficha(g, asig, c, e.numero, D, e)); continue; }
      for (const tr of por.get(c.k) || []) if (tr.grupo === g.id && entregado(tr, c.it)) L.push(ficha(g, asig, c, tr.numero, D, tr));
    }
    return L;
  }
  /** Estado de una sola casilla del cuaderno (o null si no hay entrega que exportar). */
  function estado(g, asig, c, n) {
    const D = datos(g, asig); if (!D || c.pct || c.media) return null;
    const x = c.lab ? labsDe(g, c).find((e) => e.numero === n) : A.trabajos.get(idTrabajo(c.k, g.id, n)); return x && (c.lab || entregado(x, c.it)) ? ficha(g, asig, c, n, D, x) : null;
  }
  const clases = () => [...ps.grupos.values()].filter((g) => !g.curso || g.curso === st.cursoSel).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).flatMap((g) => (g.asignaturas || []).filter((a) => asignatura(a)).map((a) => [g, a]));
  // El recuento del resto de clases se lee una vez por sesión (y al pulsar «Actualizar»).
  async function cargarTodo(otra = false) {
    if (C.cargando) return; const G = [...new Set(clases().map(([g]) => g))].filter((g) => otra || !C.cache.has(g.id)); if (!G.length) return; C.cargando = true;
    try {
      await Promise.all(G.map(async (g) => {
        const q = (col) => getDocs(query(collection(db, col), where('grupo', '==', g.id)));
        const [T, N, M] = await Promise.all([q('trabajos'), q('notas'), getDoc(doc(db, 'claves', idMarcas(g.id)))]);
        C.cache.set(g.id, { trabajos: new Map(T.docs.map((d) => { const x = d.data(); return [d.id, { ...x, id: d.id, fecha: aMs(x.fecha), inicio: aMs(x.inicio) }]; })), notas: new Map(N.docs.map((d) => [d.id, d.data()])), marcas: M.exists() ? M.data().m || {} : {} });
      })); C.msg = '';
    } catch (e) { C.msg = 'No se ha podido leer alguna clase. Pulsa «Actualizar» para volver a intentarlo.'; }
    C.cargando = false; pintar(); window.dispatchEvent(new CustomEvent('portal-evidencias'));
  }
  const pendientes = () => { let n = 0; for (const [g, a] of clases()) { const L = fichas(g, a); if (!L) return null; n += contar(L).pend; } return n; };

  // ------------------------------------------------------------ pantalla
  const det = (k) => `data-evd="${esc(k)}"${C.abiertos.has(k) ? ' open' : ''}`;
  const resumen = (c) => (c.pend ? `${c.nota ? `<span class="ev-c nota">${c.nota} por corregir</span>` : ''}${c.exportar ? `<span class="ev-c exp">${c.exportar} por exportar</span>` : ''}` : `<span class="ev-c ok">${ic('circle-check')} Todo exportado</span>`);
  const paso1 = (si, t, cl = '') => `<span class="ev-p ${si ? 'si' : ''} ${cl}">${ic(si ? 'circle-check' : 'circle-dashed')} ${t}</span>`;
  function filaHTML(x, porAlumno) {
    const q = `data-col="${esc(x.k)}" data-n="${x.n}"`; const quien = porAlumno ? esc(x.titulo) : `Nº ${pad(x.n)}`; const de = `${esc(x.titulo)}, nº ${x.n}`;
    const exp = x.p === 'lista' ? `Exportada el ${dia(x.marca.f)}` : x.p === 'otra' ? 'Ha cambiado: exporta otra vez' : 'Sin exportar';
    return `<li class="ev-li ${x.p}"><b class="ev-q">${quien}</b><span class="ev-ps">${paso1(true, `Entregada${x.tiempo ? ' por tiempo' : ''} ${dia(x.fecha)}`)}${paso1(x.nota != null, x.nota != null ? `Nota ${esc(fmtNota(x.nota))}` : 'Sin nota')}${paso1(x.p === 'lista', exp, x.p === 'otra' ? 'otra' : '')}</span>
      <span class="ev-a">${x.p === 'nota' ? `<button type="button" class="btn small primary" data-ap="evCorregir" ${q} aria-label="Corregir: ${de}">${ic('clipboard-check')} Corregir</button>` : ''}<button type="button" class="btn small" data-ap="evVer" ${q} aria-label="Ver: ${de}">${ic('eye')} Ver</button>${x.p === 'nota' ? '' : `<button type="button" class="btn small ${x.p === 'lista' ? '' : 'primary'}" data-ap="evPDF" ${q} aria-label="Exportar en PDF: ${de}">${ic('download')} Exportar</button>`}${x.p === 'lista' ? `<button type="button" class="btn small ev-des" data-ap="evDesmarcar" ${q} title="Volver a ponerla como pendiente de exportar" aria-label="Desmarcar: ${de}">${ic('rotate-ccw')}</button>` : ''}</span></li>`;
  }
  const orden = { nota: 0, otra: 1, exportar: 1, lista: 2 };
  function tarjeta(id, titulo, L, porAlumno) {
    const c = contar(L); const F = L.slice().sort((a, b) => orden[a.p] - orden[b.p] || (porAlumno ? b.fecha - a.fecha : a.n - b.n)); const faltan = L.filter((x) => ['exportar', 'otra'].includes(x.p)).length;
    const bot = porAlumno ? `<button type="button" class="btn primary" data-ap="evTodo" data-n="${L[0].n}">${ic('download')} Exportar todo lo del nº ${pad(L[0].n)} en un archivo</button>`
      : faltan > 1 ? `<button type="button" class="btn" data-ap="evLote" data-col="${esc(L[0].k)}">${ic('download')} Exportar las ${faltan} que faltan en un archivo</button>` : '';
    return `<details class="ev-t ${c.pend ? '' : 'fin'}" ${det(id)}><summary><span class="ev-tt">${titulo}</span><span class="ev-cs"><small>${pl(c.total, 'entrega', 'entregas')}</small>${resumen(c)}</span>${ic('chevron-down')}</summary><ul>${F.map((x) => filaHTML(x, porAlumno)).join('')}</ul>${bot ? `<div class="ev-lote">${bot}</div>` : ''}</details>`;
  }
  // Pruebas que los alumnos tienen abiertas en este momento, con su hora de cierre.
  function abiertas(g, asig) {
    const L = []; const t = Date.now(); const hasta = (f) => (f && f - t < 20 * 864e5 ? `Se cierra sola ${cuando(f)}` : 'Abierta hasta que la cierres');
    if (asig === 'eee') { for (const e of EVALS) if (pruebaAbierta(g.apartados, e.id)) L.push({ lab: e.id, t: `Circuitos · Nivel ${e.nivel} · ${e.title}`, f: hasta(finDe(g.apartados, e.id)) }); for (const e of VIV_EV) if (pruebaAbierta(g.apartados, e.id)) L.push({ lab: e.id, t: `Vivienda · Nivel ${e.nivel} · ${e.title}`, f: hasta(finDe(g.apartados, e.id)) }); }
    for (const it of st.items.values()) {
      if (it.asig !== asig || !it.publicado || !(it.grupos || []).includes(g.id)) continue; const n = (it.grupos || []).length;
      if (it.tipo === 'examen' && it.examen && t >= (it.examen.desde || 0) && t < (it.examen.hasta || 0)) L.push({ it: it.id, t: it.titulo, f: hasta(it.examen.hasta), n });
      else if (it.tipo === 'actividad' && (it.enlaces || []).some((e) => /\/actividades\/[^/]+-examen$/.test(e.u || '')) && !examenVencido(it.contenido)) L.push({ it: it.id, t: it.titulo, f: hasta(cierreExamen(it.contenido)), n });
    }
    return L;
  }
  function html() {
    const T = clases(); if (!T.length) return '<p class="pn-vacio">Todavía no hay grupos con asignaturas.</p>';
    // La primera vez se abre por la clase que tiene algo pendiente, si la actual no tiene nada.
    if (!C.elegida && !C.cargando && T.every(([x, a]) => fichas(x, a))) {
      C.elegida = true; const g0 = grupoSel(); const pend = ([x, a]) => contar(fichas(x, a)).pend;
      const t = g0 && pend([g0, asigGrupo(g0)]) ? null : T.find(pend); if (t) { A.gGrupo = t[0].id; A.gAsig = t[1]; }
    }
    const g = grupoSel(); const asig = asigGrupo(g); cargarTodo();
    const chips = `<div class="ev-clases" role="group" aria-label="Clase">${T.map(([x, a]) => { const L = fichas(x, a); const c = L && contar(L); const on = x.id === g?.id && a === asig; return `<button type="button" class="ev-cl ${on ? 'on' : ''}" aria-pressed="${on}" data-ap="evClase" data-g="${esc(x.id)}" data-a="${esc(a)}"><span>${esc(x.nombre)}<small>${esc(asignatura(a).corto)}</small></span>${!c ? '<i class="ev-n esp">…</i>' : c.pend ? `<i class="ev-n" aria-label="${pl(c.pend, 'pendiente', 'pendientes')}">${c.pend}</i>` : c.total ? `<i class="ev-n ok" aria-label="todo hecho">${ic('check')}</i>` : ''}</button>`; }).join('')}</div>${C.msg ? `<p class="ap-eval-info" role="alert">${esc(C.msg)}</p>` : ''}`;
    const L = g && st.listo.items ? fichas(g, asig) : null; if (!L) return chips + '<p class="pn-small">Cargando…</p>';
    const c = contar(L); const ab = abiertas(g, asig);
    { const n = pendientes(); if (n !== C.pend) { C.pend = n; setTimeout(() => window.dispatchEvent(new CustomEvent('portal-evidencias')), 0); } }
    const abH = ab.length ? `<section class="ev-ab"><h3>${ic('lock-open')} Pruebas abiertas ahora</h3><ul>${ab.map((x) => `<li><span><b>${esc(x.t)}</b><small>${esc(x.f)}</small></span><button type="button" class="btn small" data-ap="evCerrar" ${x.lab ? `data-lab="${esc(x.lab)}"` : `data-it="${esc(x.it)}" data-gs="${x.n}"`} data-t="${esc(x.t)}">${ic('lock')} Cerrar ahora</button></li>`).join('')}</ul></section>` : '';
    const tile = (cl, icono, n, t) => `<div class="ev-tile ${cl} ${n ? '' : 'cero'}">${ic(icono)}<b>${n}</b><span>${t}</span></div>`;
    const cab = `<div class="ev-tiles">${tile('nota', 'clipboard-check', c.nota, 'por corregir')}${tile('exp', 'download', c.exportar, 'por exportar')}${tile('ok', 'circle-check', c.lista, 'exportadas')}</div>`;
    const vista = `<div class="ev-bar"><span class="ap-vista" role="group" aria-label="Ordenar"><button type="button" class="ap-vista-b ${C.vista === 'prueba' ? 'on' : ''}" aria-pressed="${C.vista === 'prueba'}" data-ap="evVista" data-v="prueba">Por prueba</button><button type="button" class="ap-vista-b ${C.vista === 'alumno' ? 'on' : ''}" aria-pressed="${C.vista === 'alumno'}" data-ap="evVista" data-v="alumno">Por alumno</button></span><span class="pn-grow"></span><button type="button" class="btn small" data-ap="evActualizar" ${C.cargando ? 'disabled' : ''}>${ic('refresh-cw')} Actualizar</button></div>`;
    if (!L.length) return chips + abH + cab + '<p class="pn-vacio">Todavía no hay entregas evaluables en esta clase.</p>';
    const por = new Map(); for (const x of L) { const k = C.vista === 'alumno' ? x.n : x.k; if (!por.has(k)) por.set(k, []); por.get(k).push(x); }
    const G = [...por.entries()].sort((a, b) => (C.vista === 'alumno' ? a[0] - b[0] : Math.max(...b[1].map((x) => x.fecha || 0)) - Math.max(...a[1].map((x) => x.fecha || 0))));
    const tj = ([k, F]) => tarjeta(`${g.id}|${asig}|${C.vista}|${k}`, C.vista === 'alumno' ? `Nº ${pad(k)}` : esc(F[0].titulo), F, C.vista === 'alumno');
    const pend = G.filter((x) => contar(x[1]).pend), fin = G.filter((x) => !contar(x[1]).pend);
    return chips + abH + cab + vista + (pend.length ? `<div class="ev-l">${pend.map(tj).join('')}</div>` : `<p class="ev-hecho">${ic('circle-check')} No queda nada pendiente en esta clase.</p>`) + (fin.length ? `<h3 class="ev-fin-h">Terminadas</h3><div class="ev-l">${fin.map(tj).join('')}</div>` : '');
  }

  // ------------------------------------------------------------ acciones
  const buscar = (g, asig, k, n) => (fichas(g, asig) || []).find((x) => x.k === k && x.n === n);
  async function marcar(g, L, quitar = false) {
    const M = L.filter((x) => x.nota != null); if (!M.length) return; const P = parcheMarcas(M, { quitar }); await setDoc(doc(db, 'claves', idMarcas(g.id)), P, { merge: true });
    const c = C.cache.get(g.id); if (c) for (const [k, v] of Object.entries(P.m)) c.marcas[k] = { ...c.marcas[k], ...v };
    pintar(true); window.dispatchEvent(new CustomEvent('portal-evidencias'));
  }
  // Lo que necesita la hoja para dibujar esta prueba (en los exámenes, también las preguntas y las respuestas correctas).
  async function origen(g, asig, x) {
    const base = { titulo: x.titulo, grupoNombre: g.nombre, asig, fecha: x.fecha, nota: x.nota, numero: x.n }; if (x.e) return { ...base, e: x.e };
    const it = x.c.it; const ex = it.tipo === 'examen' ? await aula.examen(it.id, { claves: true }) : null; if (it.tipo === 'examen' && !ex?.examen) throw new Error('sin examen');
    const al = `${g.id}_${x.n}`; const escS = esItemEscape(it) ? A.escape?.get(al) : null;
    return { ...base, it, id: idTrabajo(it.id, g.id, x.n), al, grupo: g.id, examen: ex?.examen, claves: ex?.claves, html: escS ? detalleEscapeHTML(escS, A.escapePuertas?.get(al)) : '' };
  }
  async function abrirUna(g, asig, x, imprimir) { await abrirEvidencia(db, { ...(await origen(g, asig, x)), imprimir, alMarcar: x.nota != null ? () => marcar(g, [x]) : null }); }
  async function abrirLista(g, asig, L, o, b) {
    const t = b.innerHTML; try { const O = []; for (const x of L) O.push(await origen(g, asig, x)); await abrirVarias(db, O, { asig, grupoNombre: g.nombre, imprimir: true, alMarcar: L.some((x) => x.nota != null) ? () => marcar(g, L) : null, alAvanzar: (i, n) => { b.textContent = `Preparando ${i} de ${n}…`; }, ...o }); } finally { b.innerHTML = t; }
  }
  // Todo lo evaluable de un alumno, en un solo archivo.
  async function todoAlumno(g, asig, n, b) {
    const L = (fichas(g, asig) || []).filter((x) => x.n === n).sort((a, z) => (a.fecha || 0) - (z.fecha || 0)); if (!L.length) { await avisar('Este alumno todavía no tiene entregas evaluables.'); return; }
    const sin = L.filter((x) => x.nota == null).length; if (sin && !(await confirmar(`${pl(sin, 'prueba está', 'pruebas están')} sin corregir. Saldrán en el archivo sin nota y seguirán como pendientes.`, { aceptar: 'Exportar igualmente' }))) return;
    await abrirLista(g, asig, L, { titulo: `Todas las evidencias del nº ${pad(n)}`, nombre: 'Evidencias', resumen: `${g.nombre} · n.º ${pad(n)} · ${pl(L.length, 'prueba', 'pruebas')}`, numero: n }, b);
  }
  async function onClick(b) {
    const acc = b.dataset.ap; if (!/^ev[A-Z]/.test(acc) || acc === 'evalToggle') return false; const g = grupoSel(); const asig = g && asigGrupo(g); const x = b.dataset.col && b.dataset.n ? buscar(g, asig, b.dataset.col, +b.dataset.n) : null;
    if (acc === 'evClase') { C.elegida = true; A.gGrupo = b.dataset.g; A.gAsig = b.dataset.a; A.abierta = null; A.verAl = null; pintar(true); return true; }
    if (acc === 'evVista') { C.vista = b.dataset.v; try { localStorage.setItem('ap.evidVista', C.vista); } catch (e) { /* sin almacenamiento */ } pintar(true); return true; }
    if (acc === 'evActualizar') { cargarTodo(true); pintar(true); return true; }
    if (acc === 'evCorregir' && x) {
      if (x.e) { ps.abierta = x.e.id; ps.desdeEvid = true; location.hash = '#panel/entregas'; return true; }
      A.abierta = { k: x.k, n: x.n }; A.verAl = x.n; A.vistaNotas = 'actividad'; A.desdeEvid = true; location.hash = '#panel/notas'; return true;
    }
    if (acc === 'evDesmarcar' && x) { if (await confirmar(`¿Volver a poner como pendiente de exportar «${x.titulo}» del nº ${pad(x.n)}?`, { aceptar: 'Sí, pendiente' })) await marcar(g, [x], true); return true; }
    if (acc === 'evCerrar') {
      const n = +b.dataset.gs || 1; if (!(await confirmar(`¿Cerrar ya «${b.dataset.t}»?\n\nA quien la tenga abierta se le entrega lo que lleve hecho y ya no podrá volver a entrar.${n > 1 ? ` Se cierra en las ${n} clases que la tienen.` : ''}`, { aceptar: 'Cerrar la prueba' }))) return true;
      b.disabled = true; if (b.dataset.lab) await guardarApartados(g, abrirPrueba(g.apartados, b.dataset.lab, null)); else await window.PORTAL.aula.tiempoPrueba(b.dataset.it, null); pintar(true); return true;
    }
    if (!['evVer', 'evPDF', 'evTodo', 'evLote'].includes(acc)) return true; b.disabled = true;
    try {
      if (acc === 'evTodo') await todoAlumno(g, asig, +b.dataset.n, b);
      else if (acc === 'evLote') { const L = fichas(g, asig).filter((y) => y.k === b.dataset.col && ['exportar', 'otra'].includes(y.p)).sort((a, z) => a.n - z.n); await abrirLista(g, asig, L, { titulo: L[0].titulo, nombre: L[0].titulo, resumen: `${g.nombre} · ${pl(L.length, 'alumno', 'alumnos')}` }, b); }
      else if (x) await abrirUna(g, asig, x, acc === 'evPDF');
    } catch (e) { console.warn('evidencia', e?.code || e?.message); await avisar('No se ha podido leer la prueba completa. Comprueba la conexión y vuelve a intentarlo.'); }
    b.disabled = false; return true;
  }
  return { html, onClick, estado, abrirUna, todoAlumno, pendientes };
}
