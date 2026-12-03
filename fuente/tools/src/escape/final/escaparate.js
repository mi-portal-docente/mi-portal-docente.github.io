// «Modo escaparate» (G2) en el panel del profesor: pantalla completa para proyectar el local terminado y la ficha
// del E5 de un alumno. Con «Abrir votación» (G3) sus compañeros votan desde su dispositivo; aquí se ven los votos en directo.
import { ic } from '../../ui/iconos.js';
import * as FM from './modelo.js';
import { esc, localHTML, odsHTML, logoHTML, organigramaSVG, esquemaSVG } from './dibujos.js';
import { ponerCSSFinal } from './estilo.js';

export function abrirEscaparate(panel, alInicial = null) {
  ponerCSSFinal();
  const FB = panel.P?.escapeFinal; const grupo = panel.grupo;
  const el = document.createElement('div'); el.className = 'fin-escap esc-host'; el.id = 'finEscap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Modo escaparate');
  document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
  const st = { al: alInicial, votos: [], vivo: null, crono: 0, tCrono: 0, sinReglas: false };
  const U = [];
  const filas = () => panel.filas().filter((f) => f.s?.mini?.E5 || f.s?.evid?.E5).sort((a, b) => a.n - b.n);
  if (!st.al) st.al = filas()[0]?.al || null;
  if (FB?.escucharVotos && grupo) U.push(FB.escucharVotos(grupo, (L) => { st.votos = L; pintarVotos(); }, (e) => { if (FM.esPermiso(e)) { st.sinReglas = true; pintarVotos(); } }));
  if (FB?.escucharVivoProf && grupo) U.push(FB.escucharVivoProf(grupo, (d) => { st.vivo = d; pintarBarra(); pintarVotos(); }));
  const votando = () => !!(st.vivo?.abierta && st.vivo.al === st.al);
  const pintarBarra = () => {
    const b = el.querySelector('#finEbar'); if (!b) return; const F = filas();
    b.innerHTML = `<h1>${ic('store')} Modo escaparate</h1><label class="fin-muted">Alumno <select id="finEsel" aria-label="Alumno">${F.map((f) => `<option value="${esc(f.al)}" ${f.al === st.al ? 'selected' : ''}>Nº ${String(f.n).padStart(2, '0')}${FM.fichaE5(f.s).nombre ? ' · ' + esc(FM.fichaE5(f.s).nombre.slice(0, 24)) : ''}</option>`).join('')}</select></label>
      <button type="button" class="esc-b" data-f="crono">${ic('timer')} ${st.crono ? `${Math.floor(st.crono / 60)}:${String(st.crono % 60).padStart(2, '0')}` : '2 min'}</button>
      <span class="esp"></span>
      ${FB ? (votando() ? `<button type="button" class="esc-b pri" data-f="cerrarV">${ic('lock')} Cerrar votación</button>` : `<button type="button" class="esc-b pri" data-f="abrirV" ${st.al ? '' : 'disabled'}>${ic('star')} Abrir votación</button>`) : ''}
      <button type="button" class="esc-b" data-f="full" aria-label="Pantalla completa">${ic('maximize')}</button>
      <button type="button" class="esc-b" data-f="salir">${ic('x')} Salir</button>`;
    b.querySelector('#finEsel')?.addEventListener('change', async (e) => { const era = votando(); st.al = e.target.value; pintar(); if (era) await abrirV(); });
  };
  const pintarVotos = () => {
    const v = el.querySelector('#finEvotos'); if (!v) return;
    const R = FM.recuento(st.votos.filter((x) => x.a === st.al)); const max = Math.max(1, ...R.orden.map((o) => o.k));
    if (st.sinReglas) { v.innerHTML = `<h3>${ic('star')} Votos de la clase</h3><p class="esc-banda mal">${ic('triangle-exclamation-point')} ${esc(FM.AVISO_REGLAS)}</p>`; return; }
    v.innerHTML = `<h3>${ic('star')} Votos de la clase <small class="fin-muted">${R.total}</small> ${votando() ? `<span class="esc-est esp">${ic('bell')} Votación abierta</span>` : ''}</h3>
      ${R.orden.length ? `<div class="fin-barras">${R.orden.slice(0, 6).map((o) => { const d = FM.odsDe(o.n); return `<div class="fin-barra" style="--c:${d.color}" title="${esc(d.nombre)}"><b>${o.n}</b><i style="width:${(o.k / max) * 100}%"></i><span>${o.k}</span></div>`; }).join('')}</div>` : `<p class="fin-muted">${votando() ? 'Esperando votos: tus alumnos ven el botón «Votar» en su pantalla.' : 'Pulsa «Abrir votación» para que voten desde su dispositivo.'}</p>`}
      ${R.comentarios.length ? `<ul class="fin-coms">${R.comentarios.slice(-12).reverse().map((c) => `<li>${ic('message-circle')} ${esc(c)}</li>`).join('')}</ul>` : ''}`;
  };
  const pintar = () => {
    const f = filas().find((x) => x.al === st.al);
    el.innerHTML = `<div class="fin-ebar fin-glass" id="finEbar"></div>${!f ? `<div class="fin-vacio fin-glass"><h2>${ic('store')} Todavía no hay empresas</h2><p>Cuando los alumnos lleguen a «Mi propia empresa» aparecerán aquí.</p></div>`
      : (() => { const F = FM.fichaE5(f.s); const caja = (h) => `<section class="fin-glass fin-ecaja">${h}</section>`;
        const tec = F.tec.elegidas.map((t) => `<span class="fin-chip">${esc(t.nombre)}</span>`).join('');
        return `<div class="fin-egrid"><div class="fin-ecol">${localHTML(F)}
          ${caja(`<div class="fin-fcab">${logoHTML(F, 110)}<div><h2>${esc(F.nombre || 'Sin nombre')}</h2>${F.eslogan ? `<p class="fin-esl">«${esc(F.eslogan)}»</p>` : ''}${F.ref.empresa ? `<p class="fin-muted">Spin-off de ${esc(F.ref.empresa)}</p>` : ''}</div></div>`)}
          ${caja(`<h3>${ic('package')} Producto</h3>${F.producto.imagen ? `<img class="fin-prodimg" src="${esc(F.producto.imagen)}" alt="${esc(F.producto.nombre || 'Producto')}">` : ''}<p class="fin-big"><b>${esc(F.producto.nombre || '—')}</b>${F.producto.precio ? ` · ${esc(F.producto.precio)}${/€/.test(F.producto.precio) ? '' : ' €'}` : ''}</p>${F.producto.mejoras.length ? `<ul>${F.producto.mejoras.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : F.producto.texto ? `<p>${esc(F.producto.texto)}</p>` : ''}`)}</div>
        <div class="fin-ecol"><div class="fin-glass fin-votos" id="finEvotos"></div>
          ${caja(`<h3>${ic('network')} Organización ${F.org.tipo ? `<small class="fin-muted">${esc(F.org.tipo)}</small>` : ''}</h3>${organigramaSVG(F.org)}`)}
          ${caja(`<h3>${ic('server')} Tecnologías</h3>${tec}${esquemaSVG(F.tec)}`)}
          ${caja(`<h3>${ic('sprout')} Su ODS</h3>${odsHTML(F.ods.n, { grande: true })}${F.ods.porque ? `<p>${esc(F.ods.porque)}</p>` : ''}`)}</div></div>`; })()}`;
    pintarBarra(); pintarVotos();
  };
  const abrirV = async () => { const f = filas().find((x) => x.al === st.al); if (!f) return; const F = FM.fichaE5(f.s); await FB.fijarVivo(grupo, { al: f.al, n: f.n, nombre: F.nombre, producto: F.producto.nombre, abierta: true }); };
  const cerrarV = () => FB?.fijarVivo(grupo, { al: null, abierta: false });
  const salir = async () => {
    clearInterval(st.tCrono); document.removeEventListener('keydown', tecla); U.forEach((u) => { try { u(); } catch (e) { /* nada */ } });
    if (st.vivo?.abierta) await cerrarV()?.catch(() => {});
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    el.remove(); document.documentElement.style.overflow = '';
  };
  const tecla = (e) => { if (e.key === 'Escape' && !document.fullscreenElement) salir(); };
  document.addEventListener('keydown', tecla);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return; const k = b.dataset.f;
    try {
      if (k === 'salir') return salir();
      if (k === 'full') { if (document.fullscreenElement) await document.exitFullscreen(); else await el.requestFullscreen?.(); return; }
      if (k === 'abrirV') { b.disabled = true; await abrirV(); return; }
      if (k === 'cerrarV') { b.disabled = true; await cerrarV(); return; }
      if (k === 'crono') { clearInterval(st.tCrono); if (st.crono) { st.crono = 0; return pintarBarra(); } st.crono = 120; pintarBarra(); st.tCrono = setInterval(() => { st.crono = Math.max(0, st.crono - 1); pintarBarra(); if (!st.crono) clearInterval(st.tCrono); }, 1000); return; }
    } catch (er) { alert(FM.esPermiso(er) ? FM.AVISO_REGLAS : 'No se ha podido hacer: ' + (er?.code || er?.message || er)); b.disabled = false; }
  });
  pintar();
  return { el, salir, st };
}
