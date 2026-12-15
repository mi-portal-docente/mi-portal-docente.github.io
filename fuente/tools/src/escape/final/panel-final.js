// Panel del profesor · lo final: «Modo escaparate» (G2-G3), estado de «Mi historia» (H), rúbrica por criterios (I5)
// y exportar evidencias en PDF (I6). Se engancha al PanelEscape con montarFinalPanel(panel) (1 línea en panel.js).
import { ic } from '../../ui/iconos.js';
import * as M from '../motor.js';
import * as FM from './modelo.js';
import { esc, fichaHTML, odsHTML } from './dibujos.js';
import { ponerCSSFinal } from './estilo.js';
import { abrirEscaparate } from './escaparate.js';
import { informeCuerpo, documentoInforme, abrirInforme } from './informe.js';
import { noSuperadas } from './e5.js';

const URL_ESCAPE = '#asig/proy2/actividades/escape';
const ms = (f) => (f?.toMillis ? f.toMillis() : +f || null);
const dos = (n) => String(n).padStart(2, '0');

export function montarFinalPanel(panel) {
  ponerCSSFinal();
  const FB = panel.P?.escapeFinal; const raiz = panel.el?.querySelector('.escp'); if (!raiz || !FB) return;
  const caja = document.createElement('section'); caja.className = 'esc-caja'; caja.id = 'escpFinal'; raiz.appendChild(caja);
  const det = document.createElement('section'); det.className = 'esc-caja'; det.id = 'finDet'; det.hidden = true; raiz.appendChild(det);
  const F = (panel._fin = { rub: new Map(), votos: [], sel: null, borr: null, U: [], sinReglas: false });
  const escuchar = () => {
    F.U.forEach((u) => u()); F.U = []; if (!panel.grupo) return;
    F.U.push(FB.escucharRubricas(panel.grupo, (m) => { F.rub = new Map([...m].map(([k, r]) => [k, FM.migrarRubrica(r)])); pintar(); }, (e) => { if (FM.esPermiso(e)) { F.sinReglas = true; pintar(); } }));
    F.U.push(FB.escucharVotos(panel.grupo, (L) => { F.votos = L; pintar(); }, (e) => { if (FM.esPermiso(e)) { F.sinReglas = true; pintar(); } }));
  };
  // ganchos sobre esta instancia (sin tocar la lógica del panel): repintar con sus datos y detalle de la puerta «H»
  // la llamada «H» ya atendida (puerta abierta) no cuenta como llamada aunque el alumno haya cerrado la pestaña
  const filas0 = panel.filas.bind(panel); panel.filas = () => filas0().map((f) => (f.llama?.esc === 'H' && panel.st?.abre?.has(`${f.al}_H`) ? { ...f, llama: null } : f));
  const tabla0 = panel.tabla.bind(panel); panel.tabla = () => { tabla0(); pintar(); };
  const det0 = panel.detalle.bind(panel); panel.detalle = (al) => { const f = panel.filas().find((x) => x.al === al); if (f && (f.llama?.esc === 'H' || (!f.llama && f.s.escena === 'H'))) return detalleH(f); return det0(al); };
  const destr0 = panel.destruir.bind(panel); panel.destruir = () => { F.U.forEach((u) => u()); F.U = []; for (const k of ['tabla', 'detalle', 'filas', 'destruir']) delete panel[k]; destr0(); };
  const sel = panel.el.querySelector('#escpGrupo'); sel?.addEventListener('change', () => { F.sel = null; det.hidden = true; escuchar(); });

  const datosAl = (f) => {
    const fechas = {}; for (const e of [...FM.ESC, 'H']) { const d = panel.st?.abre?.get(`${f.al}_${e}`); if (d) fechas[e] = ms(d.fecha) || Date.now(); }
    const abiertasM = new Set(Object.keys(fechas)); return { s: f.s, C: panel.C, n: f.n, fechas, abiertas: Object.keys(fechas), repetir: panel.st?.prof?.get(f.al)?.repetir || {}, noSuperadas: noSuperadas(abiertasM, panel.G?.find((g) => g.id === panel.grupo)?.apartados, f.n), votos: F.votos.filter((v) => v.a === f.al), rubrica: F.rub.get(f.al) || null };
  };
  function pintar() {
    if (!panel.st) { caja.innerHTML = `<h3>${ic('store')} Final</h3><p class="esc-muted">Cargando…</p>`; return; }
    const L = panel.filas().sort((a, b) => a.n - b.n);
    caja.innerHTML = `<div class="escp-cab"><h3>${ic('presentation')} Final: escaparate, «Mi historia» y rúbrica</h3>
      <button type="button" class="esc-b pri" data-f="escap">${ic('store')} Modo escaparate</button><button type="button" class="esc-b" data-f="pdfTodos">${ic('printer')} Evidencias del grupo (PDF)</button></div>
      ${F.sinReglas ? `<p class="esc-banda mal">${ic('triangle-exclamation-point')} ${esc(FM.AVISO_REGLAS)}</p>` : ''}
      ${L.length ? `<div class="esc-tabla-w"><table class="escp-t"><thead><tr><th>Nº</th><th>Empresa</th><th>Mi historia</th><th>Votos</th><th>Nota</th><th></th></tr></thead><tbody>${L.map((f) => {
        const ff = FM.fichaE5(f.s); const h = FM.revisarHistoria(f.s); const val = panel.st.abre.has(`${f.al}_H`); const R = F.rub.get(f.al); const nr = R ? FM.notaRubrica(R) : null; const nv = F.votos.filter((v) => v.a === f.al).length;
        return `<tr class="${F.sel === f.al ? 'sel' : ''}"><td><b>${dos(f.n)}</b></td><td>${esc(ff.nombre || '—')}</td>
          <td>${val ? `<span class="esc-est ok">${ic('trophy')} Validada</span>` : f.llama?.esc === 'H' ? `<span class="esc-est esp">${ic('bell')} Llama</span>` : h.ok ? `<span class="esc-est">${ic('circle-check')} Lista${h.informe ? ' · informe' : ''}</span>` : f.abiertas.has('E5') ? `${11 - h.faltan.length}/11` : '—'}</td>
          <td>${nv || ''}</td><td>${nr?.nota != null ? `<b>${String(nr.nota).replace('.', ',')}</b>${nr.faltan && !nr.copia ? ` <span class="esc-muted" title="Faltan ${esc(nr.faltanIds.join(', '))}">(${FM.CRITERIOS.length - nr.faltan}/${FM.CRITERIOS.length})</span>` : ''}` : ''}</td>
          <td><button type="button" class="esc-b" data-f="rub:${esc(f.al)}">${ic('list-checks')} Rúbrica</button> <button type="button" class="esc-b" data-f="pdf:${esc(f.al)}" aria-label="PDF de evidencias de nº ${dos(f.n)}">${ic('printer')}</button></td></tr>`;
      }).join('')}</tbody></table></div>` : '<p class="esc-muted">Todavía no hay alumnos en el escape room.</p>'}`;
    if (F.sel && !det.hidden) rubrica(F.sel, true);
  }
  // ---------------------------------------------------------------- rúbrica por criterios (I5)
  function rubrica(al, refresco = false) {
    const f = panel.filas().find((x) => x.al === al); if (!f) return; F.sel = al; det.hidden = false;
    const guardada = F.rub.get(al) || FM.migrarRubrica({ crit: {} }); if (!refresco || !F.borr || F.borr.al !== al) F.borr = { al, crit: { ...FM.migrarCrit(guardada.crit).crit }, autoria: guardada.autoria || 'ok', com: guardada.com || '', ev: F.borr?.al === al ? F.borr.ev : null };
    const B = F.borr; const nr = FM.notaRubrica(B); const ff = FM.fichaE5(f.s);
    det.innerHTML = `<div class="escp-cab"><h3>${ic('list-checks')} Rúbrica · Nº ${dos(f.n)}${ff.nombre ? ' · ' + esc(ff.nombre) : ''}</h3><button type="button" class="esc-b" data-f="cerrarDet" aria-label="Cerrar">${ic('x')}</button></div>
      <p class="esc-muted">Puntúa cada criterio mirando su evidencia (0 · 2,5 · 5 · 7,5 · 10, o escribe otro valor con dos decimales). Puedes dejar criterios en blanco: la nota es la media de los puntuados. CV, carta, ofertas, factura y cuadrante no cuentan (son llaves del juego). Copia o IA = 0.</p>
      ${guardada.convertida && F.rub.has(al) ? `<p class="esc-banda">${ic('info')} Esta rúbrica se guardó con los códigos antiguos y se ve ya con los nuevos (1.d→5.c, 3.a→3.e, 3.c→3.a, 3.d→3.c, 3.e→3.d, 5.c→1.d). Los puntos y la nota no cambian.${guardada.revisar?.includes('4.a') ? ' <b>Revisa el 4.a</b>: el criterio ha cambiado y conserva la puntuación de antes.' : ''} Se guarda así al pulsar «Guardar rúbrica».</p>` : ''}
      <div class="esc-acts"><button type="button" class="esc-b" data-f="todas:${esc(al)}">${ic('eye')} Ver todas sus evidencias</button></div>
      <div class="esc-tabla-w"><table class="fin-rub"><tbody>${FM.CRITERIOS.map((c) => { const v = B.crit[c.id]; return `<tr><td class="crit">${c.id}${c.id === '4.a' && guardada.revisar?.includes('4.a') && guardada.convertida ? ' <span class="escp-flag">revisar</span>' : ''}</td><td>${esc(c.que)}<div class="evs">${c.ev.map((e, i) => `<button type="button" data-f="ev:${c.id}:${i}">${ic('eye')} ${esc(FM.etiquetaEvidencia(e))}</button>`).join('')}</div></td>
        <td><div class="fin-niv">${FM.NIVELES.map(([n, t]) => `<button type="button" class="${+v === n && v !== '' && v != null ? 'on' : ''}" title="${esc(t)}" data-f="niv:${c.id}:${n}">${String(n).replace('.', ',')}</button>`).join('')}<input type="number" min="0" max="10" step="0.01" inputmode="decimal" aria-label="Puntos ${c.id}" data-crit="${c.id}" value="${v ?? ''}"></div></td></tr>`; }).join('')}
        <tr><td class="crit">Autoría</td><td>Copia o IA en sus textos = 0 en toda la actividad.${avisosHTML(f)}</td>
          <td><div class="fin-niv"><button type="button" class="${B.autoria !== 'copia' ? 'on' : ''}" data-f="aut:ok">Propia</button><button type="button" class="${B.autoria === 'copia' ? 'on' : ''}" data-f="aut:copia">Copia o IA (0)</button></div></td></tr></tbody></table></div>
      <label class="esc-lab" for="finRCom">Comentario (opcional)</label><input id="finRCom" maxlength="500" autocomplete="off" value="${esc(B.com)}" style="width:100%;font:inherit;padding:8px;border-radius:10px;border:2px solid #c4cdd5;box-sizing:border-box">
      <div class="esc-acts" style="align-items:center"><span>Nota: <span class="fin-nota ${nr.copia ? 'cero' : ''}">${nr.nota != null ? String(nr.nota).replace('.', ',') : '—'}</span>${nr.faltan && !nr.copia ? ` <small class="esc-muted">${nr.nota != null ? 'media de los puntuados · ' : ''}en blanco: ${esc(nr.faltanIds.join(', '))}</small>` : ''}</span>
        <button type="button" class="esc-b pri" data-f="guardarR">${ic('save')} Guardar rúbrica</button><button type="button" class="esc-b" data-f="cuaderno" ${nr.nota != null ? '' : 'disabled'}>${ic('clipboard-list')} Pasar al cuaderno</button><button type="button" class="esc-b" data-f="pdf:${esc(al)}">${ic('printer')} Evidencias (PDF)</button></div>
      <p class="esc-msg" id="finRMsg">${guardada.act ? `${ic('circle-check')} Guardada${guardada.nota != null ? ' · nota ' + String(guardada.nota).replace('.', ',') : ''}.` : ''}</p>
      <div class="fin-evid" id="finEv">${B.ev === 'todas' ? todasHTML(f) : B.ev ? evidencia(f, B.ev) : ''}</div>`;
    for (const i of det.querySelectorAll('input[data-crit]')) i.addEventListener('change', () => { const v = i.value === '' ? null : Math.round(Math.max(0, Math.min(10, +String(i.value).replace(',', '.'))) * 100) / 100; if (v == null) delete B.crit[i.dataset.crit]; else B.crit[i.dataset.crit] = v; rubrica(al, true); });
    det.querySelector('#finRCom')?.addEventListener('input', (e) => { B.com = e.target.value; });
  }
  // Avisos de posible texto no escrito: escena, campo y si puntúa (indicios, no pruebas)
  function avisosHTML(f) {
    const A = FM.avisosTexto(f.s, panel.C); if (!A.length) return '';
    const p = A.filter((x) => x.puntua).length;
    return `<details class="fin-avisos"><summary><span class="escp-flag">${ic('triangle-exclamation-point')} ${A.length} ${A.length === 1 ? 'aviso' : 'avisos'} de posible texto no escrito por el alumno${p ? ` (${p} en campos que puntúan)` : ''}</span></summary>
      <p class="esc-muted">Son indicios (pegar, texto que aparece de golpe, escritura muy rápida, cambiar de pestaña), no pruebas: pregúntale antes de decidir.</p>
      <ul>${A.map((x) => `<li><b>${esc(x.escena)} · ${esc(x.campo)}</b> — ${esc(x.motivos.join(', '))} · ${x.puntua ? `<b>puntúa</b> (${esc(x.criterios.join(', '))})` : 'no puntúa (llave del juego o «Mi historia»)'}</li>`).join('')}</ul></details>`;
  }
  // Todas las evidencias escritas que puntúan, con el % hecho y las vacías
  function todasHTML(f) {
    const E = FM.evidenciasAlumno(f.s, panel.C); const A = new Map(FM.avisosTexto(f.s, panel.C).map((x) => [x.escena + ':' + x.id, x]));
    let h = `<h4>${ic('eye')} Todas sus evidencias · ${E.pct} % hecho (${E.hechos} de ${E.total} campos)</h4>`; let grupo = '';
    for (const x of E.campos) {
      const g = x.escena === 'E3' ? 'E3 · Taller (peligros y parte)' : `E5 · ${x.paso || ''}`; if (g !== grupo) { h += `<h5>${esc(g)}</h5>`; grupo = g; }
      const av = A.get(x.escena + ':' + x.id);
      h += `<div class="escp-ev"><b>${esc(x.campo)}</b>${av ? ` <span class="escp-flag">${ic('triangle-exclamation-point')} ${esc(av.motivos.join(', '))}</span>` : ''}${x.vacio ? ' <span class="esc-est mal">Sin hacer</span>' : `<p>${esc(x.t)}</p>`}</div>`;
    }
    return h;
  }
  // Evidencia de un criterio: paso del E5, E3, votos o escaparate
  function evidencia(f, [cid, i]) {
    const e = FM.CRITERIOS.find((c) => c.id === cid)?.ev[+i]; if (!e) return ''; const ff = FM.fichaE5(f.s);
    const cab = `<h4>${ic('eye')} ${cid} · ${esc(FM.etiquetaEvidencia(e))}</h4>`;
    if (e.t === 'E5') { const tmp = document.createElement('div'); tmp.innerHTML = fichaHTML(ff); const p = tmp.querySelector(`[data-paso="${e.paso}"]`); return cab + (p ? p.outerHTML : '<p class="esc-muted">Sin hacer.</p>'); }
    if (e.t === 'E3') { const ev = f.s.evid?.E3 || {}; const L = M.listaTextos(panel.C, 'E3', f.s); return cab + `<p>${esc(M.resumenAuto(panel.C, f.s, 'E3', ''))}</p>${L.map((x) => { const v = ev[x.id] || {}; const so = M.sospecha(v.r, v.t); return `<div class="escp-ev"><b>${esc(x.etiqueta)}</b>${so.aviso ? ` <span class="escp-flag">${ic('triangle-exclamation-point')} ${esc(so.motivos.join(', '))}</span>` : ''}<p>${esc(v.t || '') || '<i>vacío</i>'}</p></div>`; }).join('')}`; }
    if (e.t === 'voto') { const R = FM.recuento(F.votos.filter((v) => v.a === f.al)); return cab + `<p>ODS elegido por el alumno: ${odsHTML(ff.ods.n)}</p><p>${R.total} votos: ${R.orden.map((o) => `${odsHTML(o.n)} × ${o.k}`).join(' ') || '—'}</p>${R.comentarios.length ? `<ul>${R.comentarios.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}`; }
    return cab + `<p>Exposición en el escaparate (1-2 min): se puntúa en clase.</p><button type="button" class="esc-b" data-f="escapAl:${esc(f.al)}">${ic('store')} Abrir su escaparate</button>`;
  }
  // Detalle cuando el alumno llama al guardián desde «Mi historia» (puerta H)
  function detalleH(f) {
    const d = panel.el.querySelector('#escpDet'); if (!d) return; panel.sel = f.al; d.hidden = false;
    const s = f.s; const ev = s.evid?.E5 || {}; const h = FM.revisarHistoria(s); const ab = panel.st.abre.has(`${f.al}_H`);
    d.innerHTML = `<div class="escp-cab"><h3>${ic('user')} Nº ${dos(f.n)} · Mi historia</h3><button type="button" class="esc-b" data-p="cerrarDet">${ic('x')}</button></div>
      <p class="escp-preg">${ic('message-circle')} <b>Pregunta del guardián:</b> ¿Qué es lo más importante que has aprendido en todo el camino?</p>
      ${FM.ESC.map((e) => `<div class="escp-ev"><b>${e} · ${esc(FM.TITULOS[e])}</b> · ${h.estrellas[e] || 0}/5<p>${esc(ev[FM.idFrase(e)]?.t || '') || '<i>vacío</i>'}</p></div>`).join('')}
      <div class="escp-ev"><b>Conclusión</b><p>${esc(ev[FM.ID_CONCL]?.t || '') || '<i>vacía</i>'}</p></div>
      <p>${h.informe ? `${ic('circle-check')} Informe generado` : `${ic('circle-x')} Sin informe`}</p>
      <div class="esc-acts">${ab ? `<span class="esc-est ok">${ic('trophy')} Validada</span>` : `<button type="button" class="esc-b pri" data-p="abrir:${esc(f.al)}:H">${ic('door-open')} Validar y terminar</button>`}
        <input id="escpRep" maxlength="120" placeholder="Comentario de 1 línea para repetir" autocomplete="off"><button type="button" class="esc-b" data-p="repetir:${esc(f.al)}:H">${ic('rotate-ccw')} Repetir</button>
        <button type="button" class="esc-b" data-f="pdf:${esc(f.al)}">${ic('printer')} Evidencias (PDF)</button></div>`;
  }
  const pdf = (L, titulo) => abrirInforme(documentoInforme(L.map((f) => informeCuerpo({ ...datosAl(f), completo: true })).join('<div style="break-before:page;page-break-before:always"></div>'), titulo));
  async function clic(e) {
    const b = e.target.closest('[data-f]'); if (!b) return; const [k, a1, a2] = b.dataset.f.split(':');
    try {
      if (k === 'escap') return abrirEscaparate(panel);
      if (k === 'escapAl') return abrirEscaparate(panel, a1);
      if (k === 'pdfTodos') { const L = panel.filas().sort((x, y) => x.n - y.n); if (!L.length) return; return pdf(L, 'Evidencias del grupo · Rumbo al empleo'); }
      if (k === 'pdf') { const f = panel.filas().find((x) => x.al === a1); if (f) pdf([f], `Evidencias nº ${dos(f.n)} · Rumbo al empleo`); return; }
      if (k === 'rub') { F.borr = null; return rubrica(a1); }
      if (k === 'cerrarDet') { det.hidden = true; F.sel = null; return pintar(); }
      if (!F.borr) return; const B = F.borr;
      if (k === 'niv') { B.crit[a1] = +a2; return rubrica(B.al, true); }
      if (k === 'aut') { B.autoria = a1 === 'copia' ? 'copia' : 'ok'; return rubrica(B.al, true); }
      if (k === 'todas') { B.ev = 'todas'; rubrica(B.al, true); det.querySelector('#finEv')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
      if (k === 'ev') { B.ev = [a1, a2]; rubrica(B.al, true); det.querySelector('#finEv')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
      if (k === 'guardarR') { b.disabled = true; const nr = FM.notaRubrica(B); await FB.guardarRubrica(B.al, panel.grupo, { ...B, nota: nr.nota }); const m = det.querySelector('#finRMsg'); if (m) m.innerHTML = `${ic('circle-check')} Guardada.`; b.disabled = false; return; }
      if (k === 'cuaderno') {
        const nr = FM.notaRubrica(B); const m = det.querySelector('#finRMsg'); if (nr.nota == null) return;
        const it = panel.P?.aula?.examenActividad?.(URL_ESCAPE);
        if (!it) { m.innerHTML = `${ic('info')} Para pasar la nota, asigna antes el escape room como tarea (tarjeta de la actividad → «Asignar»).`; return; }
        b.disabled = true; await FB.guardarRubrica(B.al, panel.grupo, { ...B, nota: nr.nota });
        const com = `Rúbrica escape room: ${FM.CRITERIOS.map((c) => `${c.id} ${B.crit[c.id] ?? '—'}`).join(' · ')}${B.autoria === 'copia' ? ' · copia o IA' : ''}${B.com ? '. ' + B.com : ''}`;
        const r = await FB.notaCuaderno(it.id, B.al, nr.nota, com);
        m.innerHTML = r.ya != null ? `${ic('info')} En el cuaderno ya hay una nota (${String(r.ya).replace('.', ',')}). No la he cambiado: si quieres otra, cámbiala allí.` : `${ic('circle-check')} Nota pasada al cuaderno (sin publicar). Publícala desde el cuaderno cuando quieras.`;
        b.disabled = false; return;
      }
    } catch (er) { alert(FM.esPermiso(er) ? FM.AVISO_REGLAS : 'No se ha podido hacer: ' + (er?.code || er?.message || er)); b.disabled = false; }
  }
  caja.addEventListener('click', clic); det.addEventListener('click', clic); panel.el.querySelector('#escpDet')?.addEventListener('click', clic);
  escuchar(); pintar();
}
