// «Generar mi informe» (H5) y exportar evidencias del profesor (I6): hoja HTML que el navegador guarda en PDF
// («Imprimir» → «Guardar como PDF»). Sin librerías ni Storage: la evidencia guardada son los DATOS; el PDF se regenera igual.
import * as M from '../motor.js';
import { ic } from '../../ui/iconos.js';
import { fichaE5, lineaTiempo, fechaCorta, TITULOS, ESC, idFrase, ID_CONCL, recuento, odsDe, CRITERIOS, notaRubrica, etiquetaEvidencia, migrarRubrica } from './modelo.js';
import { esc, fichaHTML, logoHTML, localHTML, odsHTML } from './dibujos.js';
import { CSS_FICHA } from './estilo.js';

const estrellas = (n) => `<span class="inf-estr" aria-label="${n || 0} de 5 estrellas">${[1, 2, 3, 4, 5].map((k) => `<span class="${k <= n ? 'on' : ''}">${ic('star')}</span>`).join('')}</span>`;
const parrafos = (t) => esc(t || '').split(/\n+/).map((x) => `<p>${x}</p>`).join('') || '<p class="fin-muted">(vacío)</p>';

// datos: { s, C, n, grupo, fechas, abiertas, repetir, noSuperadas, votos, rubrica, completo }
export function informeCuerpo(d) {
  const { s = {}, C, n, completo = false } = d; const f = fichaE5(s); const ev5 = s.evid?.E5 || {}; const F = s.mini?.final || {};
  const LT = lineaTiempo(s, { fechas: d.fechas || {}, abiertas: [...(d.abiertas || [])], repetir: d.repetir || {}, noSuperadas: d.noSuperadas || [], C });
  const portada = `<section class="inf-portada">${logoHTML(f, 130)}<h1>${esc(f.nombre || 'Mi empresa')}</h1>${f.eslogan ? `<p class="fin-esl">«${esc(f.eslogan)}»</p>` : ''}
    <p class="inf-sub">Rumbo al empleo · Mi historia</p><p>Nº de lista ${String(n ?? s.numero ?? '').padStart(2, '0')}${d.grupo ? ' · ' + esc(d.grupo) : ''}</p>
    <p class="fin-muted">Proyecto · 2.º CFGB · ${esc(new Date(F.informe?.ms || Date.now()).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }))}</p></section>`;
  const tiempo = `<section class="inf-sec"><h2>${ic('clock')} Línea del tiempo</h2><ol class="inf-lt">${LT.map((x) => `<li class="${x.estado}"><b>${esc(x.titulo)}</b><span>${fechaCorta(x.fecha)}</span><span>${x.estado === 'hecho' ? 'Superada' : x.estado === 'nosup' ? 'No superada' : 'Pendiente'}${x.repite ? ` · repitió ${x.repite} ${x.repite === 1 ? 'vez' : 'veces'}` : ''}${x.llamadas ? ` · ${x.llamadas} ${x.llamadas === 1 ? 'llamada' : 'llamadas'}` : ''}</span>${x.detalle ? `<small>${esc(x.detalle)}</small>` : ''}</li>`).join('')}</ol></section>`;
  const resumen = `<section class="inf-sec"><h2>${ic('list-checks')} Resumen por escenario</h2>${ESC.map((e) => `<div class="inf-esc"><h3>${esc(e)} · ${esc(TITULOS[e])} ${estrellas(+F.estrellas?.[e] || 0)}</h3>${parrafos(ev5[idFrase(e)]?.t)}</div>`).join('')}</section>`;
  const local = `<section class="inf-sec inf-salto"><h2>${ic('store')} Mi empresa</h2>${localHTML(f)}${fichaHTML(f)}</section>`;
  const concl = `<section class="inf-sec inf-salto"><h2>${ic('lightbulb')} Conclusión</h2>${parrafos(ev5[ID_CONCL]?.t)}</section>`;
  let extra = '';
  if (completo) {
    const marca = (v) => { const so = M.sospecha(v?.r, v?.t); return so.aviso ? ` <span class="inf-flag">[posible texto no escrito aquí: ${esc(so.motivos.join(', '))}]</span>` : ''; };
    const textos = C ? C.escenarios.map((E) => { const L = M.listaTextos(C, E.id, s).filter((x) => s.evid?.[E.id]?.[x.id]?.t); return `<div class="inf-esc"><h3>${esc(E.id)} · ${esc(E.titulo)}</h3>${E.id === 'E3' || E.id === 'E4' ? `<p class="fin-muted">${esc(M.resumenAuto(C, s, E.id, E.id === 'E4' ? 'cuadrante' : '') || '')} ${E.id === 'E4' ? esc(M.resumenAuto(C, s, 'E4', 'factura')) : ''}</p>` : ''}${L.length ? L.map((x) => { const v = s.evid[E.id][x.id]; return `<p><b>${esc(x.etiqueta)}</b>${marca(v)}<br>${esc(v.t)}</p>`; }).join('') : '<p class="fin-muted">Sin textos.</p>'}</div>`; }).join('') : '';
    const R = recuento(d.votos || []);
    const votos = `<div class="inf-esc"><h3>Votación ODS de la clase (${R.total})</h3>${R.orden.length ? `<p>${R.orden.map((o) => `${odsHTML(o.n)} × ${o.k}`).join(' ')}</p>` : '<p class="fin-muted">Sin votos.</p>'}${R.comentarios.length ? `<ul>${R.comentarios.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}<p>ODS elegido por el alumno: ${odsHTML(f.ods.n)}</p></div>`;
    const rb = d.rubrica ? migrarRubrica(d.rubrica) : null; const nr = rb ? notaRubrica(rb) : null;
    const rub = `<div class="inf-esc"><h3>Rúbrica por criterios</h3><table class="fin-t"><thead><tr><th>Criterio</th><th>Evidencia</th><th>Puntos</th></tr></thead><tbody>${CRITERIOS.map((c) => `<tr><td><b>${c.id}</b> ${esc(c.que)}</td><td>${c.ev.map((e) => esc(etiquetaEvidencia(e))).join('<br>')}</td><td>${rb?.crit?.[c.id] ?? '—'}</td></tr>`).join('')}<tr><td colspan="2"><b>Autoría</b></td><td>${rb?.autoria === 'copia' ? 'Copia o IA (0)' : 'Propia'}</td></tr><tr><td colspan="2"><b>Nota final</b></td><td><b>${nr?.nota != null ? String(nr.nota).replace('.', ',') : '—'}</b></td></tr></tbody></table>${rb?.com ? `<p>${esc(rb.com)}</p>` : ''}</div>`;
    extra = `<section class="inf-sec inf-salto"><h2>${ic('notebook-pen')} Todos sus textos</h2>${textos}</section><section class="inf-sec inf-salto"><h2>${ic('presentation')} Escaparate y evaluación</h2>${votos}${rub}</section>`;
  }
  return `<article class="inf">${portada}${tiempo}${resumen}${local}${concl}${extra}</article>`;
}
export const CSS_INFORME = `
@page{size:A4;margin:14mm}
body{margin:0;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1f2933;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.inf{max-width:780px;margin:0 auto;padding:16px}
.inf svg{width:1.05em;height:1.05em;vertical-align:-.15em}
.inf h2{color:#DE0714;font-size:20px;border-bottom:2px solid #DE0714;padding-bottom:4px;margin:18px 0 10px}
.inf h3{font-size:16px;margin:10px 0 4px;color:#506C88;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.inf-portada{min-height:880px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;break-after:page;page-break-after:always;gap:6px}
.inf-portada h1{font-size:40px;margin:16px 0 0;color:#1f2933}.inf-sub{font-size:22px;color:#DE0714;font-weight:700;margin:18px 0 4px}
.inf-salto{break-before:page;page-break-before:always}
.inf-lt{list-style:none;padding:0;margin:0;border-left:4px solid #506C88}.inf-lt li{position:relative;padding:4px 0 8px 16px;display:grid;grid-template-columns:200px 150px 1fr;gap:4px 10px;break-inside:avoid}
.inf-lt li::before{content:"";position:absolute;left:-9px;top:9px;width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #9aa5b1}.inf-lt li.hecho::before{background:#1d7a46;border-color:#1d7a46}.inf-lt li.nosup::before{background:#DE0714;border-color:#DE0714}
.inf-lt small{grid-column:1/-1;color:#52606d}
.inf-esc{break-inside:avoid;border:1px solid #dde3ea;border-radius:12px;padding:8px 12px;margin:8px 0}.inf-esc p{margin:4px 0}
.inf-estr span{color:#c4cdd5}.inf-estr span.on{color:#f0b429}.inf-estr svg{fill:currentColor}
.inf-flag{color:#b25e00;font-weight:600}
@media print{.inf{padding:0}.inf-noprint{display:none}}
`;
export function documentoInforme(cuerpo, titulo) {
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title><style>${CSS_FICHA}${CSS_INFORME}</style><body>${cuerpo}</body></html>`;
}
// Abre la hoja y el diálogo de imprimir (ahí se elige «Guardar como PDF»). Si el navegador bloquea la ventana, usa un iframe.
export function abrirInforme(html, { imprimir = true } = {}) {
  let w = null; try { w = window.open('', '_blank'); } catch (e) { w = null; }
  if (w) { w.document.open(); w.document.write(html); w.document.close(); w.focus(); if (imprimir) setTimeout(() => { try { w.print(); } catch (e) { /* nada */ } }, 500); return w; }
  const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(fr);
  fr.contentDocument.open(); fr.contentDocument.write(html); fr.contentDocument.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { /* nada */ } setTimeout(() => fr.remove(), 60000); }, 500);
  return fr.contentWindow;
}
