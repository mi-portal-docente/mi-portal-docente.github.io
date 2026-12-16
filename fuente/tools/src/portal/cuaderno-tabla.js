// Cuaderno de calificaciones (solo presentación): agrupa y ordena columnas, pinta la tabla
// y muestra la nota automática ya guardada en la entrega. No escribe en Firestore ni cambia ids.
import { leerResultado } from '../act/resultado.js';
import { entregasExamen, mejorIntento } from '../act/intentos.js';
import { notaAutoLab, entregaGuiada } from '../circ/oportunidades.js';
import { seccionDe, esActividad3D } from '../lms/secciones.js';
import { FAMILIAS, nombreCompleto } from '../lms/nombres-calif.js';

export const ORDEN_SECC_CALIF = { teoria: 0, clase: 1, tareas: 2, test: 3, examenes: 4, laboratorio: 5 };

export function numeroTemaDe(texto) {
  const s = String(texto || '');
  const m = s.match(/\btemas?\s*(\d+)\b/i) || s.match(/\bt(?:ema)?\s*(\d{1,2})\b/i);
  return m ? +m[1] : null;
}

export function esPractica3D(c) {
  if (c?.lab || c?.pct) return true;
  const it = c?.it; if (!it) return false;
  if (esActividad3D(it) || seccionDe(it) === 'laboratorio') return true;
  return /^(practica|averia)$/.test(it.tipo || '');
}

export function grupoDeColumna(c, temas) {
  if (c?.fam && FAMILIAS[c.fam]) return { id: 'lab-' + c.fam, titulo: FAMILIAS[c.fam].nombre + ' · laboratorio', orden: 10000 + FAMILIAS[c.fam].orden };
  if (esPractica3D(c)) return { id: 'practicas3d', titulo: 'Prácticas 3D', orden: 10000 };
  const T = c?.it?.tema && temas && typeof temas.get === 'function' ? temas.get(c.it.tema) : null;
  const n = numeroTemaDe(c?.titulo) ?? numeroTemaDe(T?.nombre) ?? numeroTemaDe(c?.it?.unidadNombre);
  if (n != null) return { id: 'tema-' + n, titulo: 'Tema ' + n, orden: n };
  if (T?.nombre) return { id: 'th-' + T.id, titulo: String(T.nombre), orden: 500 + (Number(T.orden) || 0) };
  if (c?.it?.unidadNombre) return { id: 'u-' + (c.it.unidad || c.it.unidadNombre), titulo: String(c.it.unidadNombre), orden: 800 };
  return { id: 'otros', titulo: 'Otros', orden: 9000 };
}

function tipoOrden(c) {
  if (c.pct || c.lab) return c.ord ?? 6;
  const s = c.it ? seccionDe(c.it) : 'tareas';
  return ORDEN_SECC_CALIF[s] ?? 3;
}

// Reordena una copia de las columnas. No muta el array original ni los ids (c.k).
export function ordenarColumnasCalif(cols, temas) {
  const L = (cols || []).map((c, i) => {
    const g = grupoDeColumna(c, temas);
    return { ...c, _i: i, grupo: g };
  });
  L.sort((a, b) => a.grupo.orden - b.grupo.orden || a.grupo.id.localeCompare(b.grupo.id, 'es')
    || tipoOrden(a) - tipoOrden(b) || (a.titulo || '').localeCompare(b.titulo || '', 'es', { numeric: true }) || a._i - b._i);
  const grupos = [];
  for (const c of L) {
    const last = grupos[grupos.length - 1];
    if (!last || last.id !== c.grupo.id) grupos.push({ id: c.grupo.id, titulo: c.grupo.titulo, span: 1, desde: grupos.reduce((n, x) => n + x.span, 0) });
    else last.span++;
  }
  return { cols: L, grupos };
}

// Si el profesor ya puso nota (en la colección «notas»), esa manda. Si no, se lee la de la entrega
// («Aciertos: a/t» en el texto, o el mejor intento en datos.examen). Solo lectura: no escribe.
export function notaDeEntrega(tr) {
  if (!tr) return null;
  const r = leerResultado(tr.texto);
  if (r) return r;
  const m = mejorIntento(entregasExamen(tr));
  if (m && m.n != null && Number.isFinite(+m.n)) return { aciertos: m.a, total: m.t, nota: +m.n };
  return null;
}

export function enriquecerCelda(v) {
  if (!v) return v;
  const guiado = v.entrega && entregaGuiada(v.entrega) ? { guiado: true } : null; /* marca «guiado»: solo informa, no cambia la nota */
  if (v.estado === 'nota' && v.nota != null) return guiado ? { ...v, ...guiado } : v; /* la nota del profesor no se toca */
  const r = notaDeEntrega(v.tr) || notaAutoLab(v.entrega);
  if (r && (v.estado === 'entregado' || v.estado === 'curso' || v.estado === 'devuelto')) {
    return { ...v, nota: r.nota, auto: true, aciertos: r.aciertos, total: r.total, ...guiado };
  }
  return guiado ? { ...v, ...guiado } : v;
}

function clsNota(v) {
  if (v.estado === 'nota' && v.nota != null) return Number(v.nota) < 5 ? 'baja' : '';
  if (v.auto && v.nota != null) return Number(v.nota) < 5 ? 'baja' : '';
  return '';
}

export function htmlCeldaCalif(c, v, { esc, ic, fmtNota, abierta } = {}) {
  const E = esc || ((x) => String(x ?? ''));
  const ic_ = ic || (() => '');
  const fmt = fmtNota || ((n) => String(n).replace('.', ','));
  // «% de prácticas realizadas» de un laboratorio: solo un dato, sin nota ni clic
  if (c?.pct) return `<td class="ap-c ap-pct e-pct" data-pct="${E(c.pct)}" data-n="${v._n}" title="${E(`${v.hechas} de ${v.total} prácticas realizadas (guiadas y autónomas). No es una nota.`)}">${v.total ? `<b>${E(v.pct)}</b> %` : '<span class="ap-vacio" aria-hidden="true">—</span>'}</td>`;
  // media de un grupo: solo se calcula para mirar (no se guarda ni se exporta como nota oficial)
  if (c?.media) return `<td class="ap-c ap-media" data-media="${E(c.media)}" data-n="${v._n}" title="${E(v.n ? `Media de ${v.n} nota${v.n === 1 ? '' : 's'} que cuentan en este grupo. Solo informativa: no se guarda. Incluye notas automáticas o sin publicar.` : 'Sin notas todavía')}">${v.n ? `<b>${E(fmt(v.nota))}</b>` : '<span class="ap-vacio" aria-hidden="true">—</span>'}</td>`;
  const sel = abierta && abierta.k === c.k && abierta.n === v._n ? ' sel' : '';
  const title = v.estado === 'nota' ? (v.pub ? 'Nota publicada' : 'Nota sin publicar')
    : v.auto ? `Nota automática de la actividad (la que vio el alumno): ${fmt(v.nota)}${v.aciertos != null ? ` · ${v.aciertos}/${v.total} aciertos` : ''}. Aún no está publicada.`
    : v.estado === 'entregado' ? 'Entregado, sin nota'
    : v.estado === 'curso' ? 'Examen empezado'
    : v.estado === 'borrador' ? 'Borrador: aún no lo ha entregado'
    : v.estado === 'devuelto' ? 'Devuelto para corregir'
    : 'Sin entrega';
  let cuerpo;
  if (v.nota != null && (v.estado === 'nota' || v.auto)) cuerpo = E(fmt(v.nota));
  else if (v.estado === 'entregado') cuerpo = ic_('inbox') || '—';
  else if (v.estado === 'curso') cuerpo = ic_('timer') || '—';
  else if (v.estado === 'borrador') cuerpo = ic_('pencil') || '—';
  else if (v.estado === 'devuelto') cuerpo = ic_('undo-2') || '—';
  else cuerpo = '<span class="ap-vacio" aria-hidden="true">—</span>';
  const gd = v.guiado ? `<span class="ap-gd" title="Hecha con el modo guiado">guiado</span>` : '';
  const tarde = v.tarde ? `<sup class="ap-tarde" title="Con retraso">${ic_('clock') || '!'}</sup>` : '';
  const auto = v.auto && v.estado !== 'nota' ? ' e-auto' : '';
  const baja = clsNota(v) ? ' ap-baja-nota' : '';
  return `<td class="ap-c e-${E(v.estado)}${v.pub === false ? ' nopub' : ''}${auto}${baja}${sel}" data-celda="${E(c.k)}" data-n="${v._n}" tabindex="0" title="${E(title)}">${cuerpo}${tarde}${gd}</td>`;
}

export function htmlTablaCalif({ cols, grupos, numeros, valor, esc, ic, fmtNota, pad, abierta, esBaja, verAlumno } = {}) {
  const E = esc || ((x) => String(x ?? ''));
  const ic_ = ic || (() => '');
  const pad_ = pad || ((n) => String(n).padStart(2, '0'));
  const fmt = fmtNota;
  const G = grupos || [];
  const C = cols || [];
  const headG = `<tr class="ap-grupos"><th class="ap-n" scope="col">Nº</th>${G.map((g) => `<th class="ap-g" scope="colgroup" colspan="${g.span}">${E(g.titulo)}</th>`).join('')}</tr>`;
  const headC = `<tr class="ap-cols"><th class="ap-n" scope="col"><span class="ap-n-vis">Nº</span></th>${C.map((c) => {
    const acts = c._acts || '';
    // nombre claro: tipo (Test, Examen, Evaluación…) + nombre corto; el nombre completo, en el tooltip
    const cab = c.tipo ? `<div class="ap-ctipo">${E(c.tipo)}</div>${c.corto ? `<div class="ap-cth">${E(c.corto)}</div>` : ''}` : `<div class="ap-cth">${E(c.titulo)}</div>`;
    return `<th class="ap-col cat-${E(c.cat || '')}${c._noeval ? ' ap-noeval' : ''}${c.media ? ' ap-media-h' : ''}" data-col="${E(c.k)}" data-nombre="${E(nombreCompleto(c))}" title="${E(nombreCompleto(c) + (c.nota ? ' — ' + c.nota : ''))}">${cab}${acts}</th>`;
  }).join('')}</tr>`;
  const body = (numeros || []).map((n) => {
    const baja = esBaja?.(n) ? ' ap-baja' : '';
    const titBaja = esBaja?.(n) ? ' title="De baja en esta asignatura: se conservan su trabajo y sus notas"' : '';
    const mark = esBaja?.(n) ? ` <span class="ap-bj">${ic_('ban')}</span>` : '';
    const tds = C.map((c) => {
      const v = enriquecerCelda({ ...(valor?.(c, n) || { estado: 'nada' }), _n: n });
      return htmlCeldaCalif(c, v, { esc: E, ic: ic_, fmtNota: fmt, abierta });
    }).join('');
    // «Ver todo» del alumno (opcional): el nº de lista abre su listado apilado por categoría.
    const num = verAlumno ? `<button type="button" class="ap-n-b" data-ap="verAlumno" data-n="${n}" title="Ver todo del nº ${pad_(n)}">${pad_(n)}</button>` : pad_(n);
    return `<tr class="${baja.trim()}"><th class="ap-n" scope="row"${titBaja}>${num}${mark}</th>${tds}</tr>`;
  }).join('');
  return `<table class="pn-t ap-tabla ap-tabla-calif"><thead>${headG}${headC}</thead><tbody>${body}</tbody></table>`;
}

// Comprueba que, tras ordenar, cada celda sigue alineada con su columna (mismo id).
export function alineacionCalif(cols, grupos, valoresPorId /* { [n]: { [k]: valor } } */) {
  const ok = [];
  const ids = cols.map((c) => c.k);
  let col = 0;
  for (const g of grupos) { col += g.span; }
  if (col !== cols.length) return { ok: false, error: 'los grupos no suman las columnas' };
  for (const n of Object.keys(valoresPorId)) {
    for (const c of cols) {
      const esperado = valoresPorId[n][c.k];
      ok.push({ n, k: c.k, esperado });
      if (!(c.k in valoresPorId[n])) return { ok: false, error: `falta el valor de ${c.k} en el nº ${n}` };
    }
  }
  return { ok: true, ids, n: ok.length };
}
