// E5 · «Mi propia empresa» (spin-off): pantallas del alumno. Se engancha a EscapeRoom (juego.js) con pocas llamadas:
//   abrirE5(g) (el inversor), objetivoE5(g), mueblesSala(g), muebleSala(g, c), arteE5(g, base), fichaHTML(s).
// g = la instancia de EscapeRoom: usa g.modal, g.campo (anti-pegar y lista en directo), g.guardar, g.energia, g.toast.
import * as E from './modelo.js';
import { svgOrganigrama, svgEsquema, flecha } from './svg.js';
import { comprimir } from './imagen.js';
import { ic5 as ic } from './iconos.js';
import { ponerCSSE5 } from './estilo.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const eur = (n) => (Number.isFinite(n) ? n : 0).toFixed(2).replace('.', ',') + ' €';
const S = (g) => E.spin(g.s);
const sonar = (g, t) => { try { g.sonar?.(t); } catch (e) { /* sin sonido */ } };
const iconoSVG = (n) => ic(n).replace('<svg ', '<svg width="24" height="24" ');
const estado = (g) => (g._e5 = g._e5 || { unir: false, sel: null, pieza: null, msg: null });

// ---------------------------------------------------------------- objetivo, muebles y dibujo del local
export function objetivoE5(g) {
  const k = E.aprobados(g.s); const N = E.PASOS_E5.length; const i = E.pasoActual(g.s); const p = E.PASOS_E5[i];
  return [{ t: k >= N ? 'Plan aprobado' : `Convence al inversor (${k}/${N})${p ? ': ' + p.titulo : ''}`, obj: 'inversor', ic: 'briefcase', ok: k >= N, pistas: ['socio', 'pizarra', 'planta'] }];
}
export const POS_MUEBLE = { ref: [30, 10, 'store'], producto: [28, 40, 'package'], spinoff: [72, 40, 'sofa'], organizacion: [30, 59, 'armchair'], tecnologia: [69, 59, 'server'], seguridad: [7.5, 34, 'fire-extinguisher'], ods: [79.5, 11, 'sprout'] };
export function mueblesSala(g) {
  const P = E.leerSpin(g.s).pasos || {};
  return E.PASOS_E5.filter((p) => P[p.id]?.ok).map((p) => { const [x, y, i] = POS_MUEBLE[p.id]; return { id: 'mueble:' + p.id, x, y, i, n: p.mueble, deco: true, mueble: true }; });
}
// Lo que se pinta en HTML encima del dibujo (cartel con el logo, imagen del producto en el mostrador, ODS del tablón)
export function muebleSala(g, c) {
  const sp = E.leerSpin(g.s); const f = (id) => esc(E.nombreDe(g.s, id).slice(0, 22));
  if (c.id === 'mueble:ref') return `<span class="esc-rotulo" style="left:${c.x}%;top:${c.y}%" aria-hidden="true">${sp.img?.logo ? `<img class="e5-logo" src="${esc(sp.img.logo)}" alt="">` : ic('store')}<b>${f('emp_nombre')}</b></span>`;
  if (c.id === 'mueble:producto' && sp.img?.producto) return `<img class="e5-prodsala" src="${esc(sp.img.producto)}" alt="" style="left:${c.x}%;top:${c.y - 1}%">`;
  if (c.id === 'mueble:ods' && sp.ods) return `<span class="e5-odssala" style="left:${c.x}%;top:${c.y}%">ODS ${sp.ods}</span>`;
  return '';
}
export function arteE5(g, base) {
  const P = E.leerSpin(g.s).pasos || {}; const ok = new Set(E.PASOS_E5.filter((p) => P[p.id]?.ok).map((p) => p.id));
  const svg = base(new Set(E.PASOS_E5.filter((p) => ok.has(p.id)).map((p) => p.arte)));
  const hueco = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" fill="#fff" opacity=".35" stroke="#9aa5b1" stroke-width=".5" stroke-dasharray="2 1.4"/>`;
  const seg = ok.has('seguridad') ? `<ellipse cx="12" cy="41.5" rx="8" ry="1.4" fill="#000" opacity=".12"/><rect x="6" y="29.5" width="4.2" height="11.5" rx="1.8" fill="#DE0714"/><rect x="7.1" y="27.4" width="2" height="2.4" fill="#2f3b4a"/><path d="M9.1 28.1h2.7v1.6" stroke="#2f3b4a" stroke-width=".6" fill="none"/><rect x="6.6" y="33" width="3" height="2.4" fill="#fff" opacity=".85"/><rect x="11.6" y="29.2" width="7.4" height="6.4" rx="1" fill="#fff" stroke="#c9ced6" stroke-width=".4"/><path d="M15.3 30.4v4M13.3 32.4h4" stroke="#1d7a46" stroke-width="1.1"/>` : hueco(5, 27, 15, 15);
  const odsC = E.ODS.find((o) => o.n === E.leerSpin(g.s).ods)?.color || '#3F7E44';
  const ods = ok.has('ods') ? `<rect x="117" y="4" width="21" height="14" rx="1" fill="${odsC}" stroke="#fff" stroke-width=".7"/><circle cx="121" cy="8" r="1.6" fill="#fff" opacity=".8"/><path d="M119 14h16M119 16h11" stroke="#fff" stroke-width=".6" opacity=".7"/>` : hueco(117, 4, 21, 14);
  return svg.replace(/<\/svg>\s*$/, `${seg}${ods}</svg>`);
}

// ---------------------------------------------------------------- el inversor: plan de 7 pasos
export function abrirE5(g, pid = null) {
  ponerCSSE5(); const sp = S(g);
  // compatibilidad: si tenía la empresa de la versión anterior, su nombre pasa a «Nombre de tu empresa» (sin borrar nada)
  const viejo = g.s.evid?.E5?.inv_nombre_logo; const ev = g.ev('E5');
  if (viejo?.t && !ev.emp_nombre?.t) ev.emp_nombre = { t: String(viejo.t).slice(0, 30), r: viejo.r ? { ...viejo.r } : undefined };
  if (pid) return paso(g, pid);
  const i = E.pasoActual(g.s); const N = E.PASOS_E5.length; const P = sp.pasos || {}; const F = E.fichaE5(g.s);
  const marca = F.nombre || F.logo ? `<div class="e5-marca">${F.logo ? `<img src="${esc(F.logo)}" alt="Logo">` : ''}<div><b>${esc(F.nombre)}</b>${F.eslogan ? `<i>«${esc(F.eslogan)}»</i>` : ''}</div></div>` : '';
  const lista = E.PASOS_E5.map((p, k) => { const ok = !!P[p.id]?.ok; const on = k === i; const cer = !ok && k > i;
    return `<li class="${ok ? 'ok' : on ? 'on' : cer ? 'cer' : ''}"><span class="e5-pn">${ok ? ic('check') : k + 1}</span><span class="t">${esc(p.titulo)}<small>${ic(ok ? 'armchair' : 'lock')} ${esc(p.mueble)}</small></span>
      ${ok ? `<button type="button" class="esc-b" data-e="e5ir:${p.id}">${ic('pencil')} Revisar</button>` : on ? `<button type="button" class="esc-b pri" data-e="e5ir:${p.id}">${P[p.id]?.intentos ? 'Seguir' : 'Empezar'} ${ic('arrow-right')}</button>` : `<span class="esc-muted">${ic('lock')}</span>`}</li>`; }).join('');
  const fin = i < 0;
  g.modal(`<div class="e5"><div class="e5-cab"><span class="e5-tico">${ic('briefcase')}</span><div><span class="e5-n">El inversor · ${E.aprobados(g.s)} de ${N} aprobados</span><h2>El plan de tu empresa</h2></div></div>
    ${marca}<p class="esc-big">${fin ? '¡Tu plan está completo! Llama al guardián para inaugurar tu empresa.' : 'Convénceme paso a paso. Cada paso que apruebo es un mueble nuevo para tu local.'}</p>
    <ol class="e5-plan">${lista}</ol>
    ${F.antigua ? `<p class="e5-antigua">${ic('info')} Lo que hiciste en la versión anterior está guardado y tu profesor lo puede ver. Ahora el plan tiene ${N} pasos.</p>` : ''}
    <div class="esc-acts"><button type="button" class="esc-b" data-e="cerrar">Ver mi local</button>${fin ? `<button type="button" class="esc-b pri grande" data-e="guardian">${ic('bell')} Llamar al guardián</button>` : `<button type="button" class="esc-b pri grande" data-e="e5ir:${E.PASOS_E5[i].id}">${P[E.PASOS_E5[i].id]?.intentos || i ? 'Seguir' : 'Empezar'} ${ic('arrow-right')}</button>`}</div></div>`,
  (k, v) => { if (k === 'e5ir') return paso(g, v); }, { ancho: true });
}

// ---------------------------------------------------------------- un paso
function campo(g, id, o = {}) { const c = E.CAMPOS[id]; return g.campo(id, o.titulo || c.titulo, c.min || 0, { filas: c.filas || 3, linea: !!c.linea, regla: E.regla(id), ctx: () => E.ctxE5(g.s), pista: o.pista ?? (c.pista ? esc(c.pista) : ''), icono: o.icono ?? c.icono ?? '', escena: 'E5' }); }
const sec = (titulo, icono, html) => `<section class="e5-sec"><h3>${ic(icono)} ${esc(titulo)}</h3>${html}</section>`;
function imagen(g, k, titulo, ayuda) {
  const u = E.leerSpin(g.s).img?.[k];
  return `<div class="e5-img"><div class="e5-prev">${u ? `<img src="${esc(u)}" alt="${esc(titulo)}">` : ic('image')}</div>
    <label class="esc-b ${u ? '' : 'pri'}">${ic('upload')} ${u ? 'Cambiar' : 'Subir'} ${esc(titulo.toLowerCase())}<input type="file" accept="image/*" data-e5img="${k}"></label><p>${esc(ayuda)}</p></div><p class="esc-msg" data-e5imgmsg="${k}"></p>`;
}
function cuerpo(g, pid) {
  const s = g.s; const sp = E.leerSpin(s); const ctx = E.ctxE5(s); const ref = ctx.ref || 'tu empresa de referencia';
  if (pid === 'ref') return sec('La empresa real de la que nace', 'building', campo(g, 'ref_nombre') + campo(g, 'ref_hace') + campo(g, 'ref_producto'))
    + sec('Tu marca', 'rocket', campo(g, 'emp_nombre') + campo(g, 'emp_eslogan') + `<div class="esc-lab">${ic('image')} Logo</div>` + imagen(g, 'logo', 'Logo', 'Hazlo en Paint o Canva, o dibújalo en papel y hazle una foto. Que sea tuyo, no de internet.'));
  if (pid === 'producto') return sec('El producto que mejoras', 'package-search', campo(g, 'prod_base', { titulo: `¿Qué producto de ${ref} mejoras?` }))
    + sec('Tus mejoras (mínimo 2)', 'gauge', `<div class="e5-opts">${E.MEJORAS.map((m) => `<button type="button" class="e5-opt ${(sp.mejoras || []).includes(m.id) ? 'on' : ''}" data-e="e5mej:${m.id}" aria-pressed="${(sp.mejoras || []).includes(m.id)}">${ic(m.icono)}<span><b>${esc(m.titulo)}</b><small>${esc(m.sub)}</small></span></button>`).join('')}</div>`
      + E.MEJORAS.filter((m) => (sp.mejoras || []).includes(m.id)).map((m) => campo(g, `mej_${m.id}`)).join(''))
    + sec('Tu producto', 'tag', `<div class="e5-g2"><div>${campo(g, 'prod_nombre')}</div><div>${campo(g, 'prod_precio')}</div></div><div class="esc-lab">${ic('image')} Imagen del producto</div>` + imagen(g, 'producto', 'Imagen', 'Un dibujo, un boceto o un montaje tuyo del producto mejorado.'));
  if (pid === 'spinoff') return sec('Qué es una spin-off', 'git-fork', campo(g, 'spin_que') + campo(g, 'spin_dif', { titulo: `¿En qué se diferencia tu empresa de ${ref}?` }))
    + sec('Ventajas e inconvenientes', 'scale', `<div class="e5-g2"><div>${campo(g, 'spin_v1')}${campo(g, 'spin_v2')}</div><div>${campo(g, 'spin_i1')}${campo(g, 'spin_i2')}</div></div>`);
  if (pid === 'organizacion') return orgHTML(g);
  if (pid === 'tecnologia') return sec('Elige 2 tecnologías', 'cloud', `<div class="e5-opts">${E.TECNOLOGIAS.map((t) => `<button type="button" class="e5-opt ${(sp.tec || []).includes(t.id) ? 'on' : ''}" data-e="e5tec:${t.id}" aria-pressed="${(sp.tec || []).includes(t.id)}">${ic(t.icono)}<span><b>${esc(t.titulo)}</b><small>${esc(t.sub)}</small></span></button>`).join('')}</div>`
      + E.TECNOLOGIAS.filter((t) => (sp.tec || []).includes(t.id)).map((t) => campo(g, `tec_${t.id}`)).join(''))
    + esquemaHTML(g)
    + sec('Tu competencia', 'swords', `<div class="e5-g2"><div>${campo(g, 'comp1_nombre')}${campo(g, 'comp1_mejor')}</div><div>${campo(g, 'comp2_nombre')}${E.nombreDe(s, 'comp2_nombre') ? campo(g, 'comp2_mejor') : '<p class="esc-muted">Si pones un segundo competidor, di también en qué sois mejores.</p>'}</div></div>`);
  if (pid === 'seguridad') return segHTML(g);
  if (pid === 'ods') return odsHTML(g);
  return '';
}
function paso(g, pid, bocadillo = '') {
  ponerCSSE5(); const k = E.PASOS_E5.findIndex((p) => p.id === pid); const p = E.PASOS_E5[k]; const sp = S(g); const P = sp.pasos || {};
  const i = E.pasoActual(g.s); if (!p || (k > i && i >= 0 && !P[pid]?.ok)) return abrirE5(g);
  const caja = g.$('#escModal .esc-mcaja'); const mismo = g._e5paso === pid && caja; const top = mismo ? caja.scrollTop : 0; g._e5paso = pid;
  const dots = E.PASOS_E5.map((q, j) => `<span class="${P[q.id]?.ok ? 'ok' : j === k ? 'on' : ''}"></span>`).join('');
  g.modal(`<div class="e5" data-paso="${pid}"><div class="e5-cab"><span class="e5-tico">${ic(p.icono)}</span><div><span class="e5-n">Paso ${k + 1} de ${E.PASOS_E5.length}</span><h2>${esc(p.titulo)}</h2></div></div>
    <div class="e5-dots" aria-hidden="true">${dots}</div>
    <div class="e5-explica">${ic('info')}<span>${esc(p.explica)}</span></div>
    <p class="esc-ejemplo"><small>Ejemplo (no lo copies):</small> ${esc(p.ejemplo)}</p>
    <p class="e5-premio">${ic('armchair')} Premio: <b>${esc(p.mueble)}</b></p>
    ${bocadillo}${cuerpo(g, pid)}
    <div class="esc-acts"><button type="button" class="esc-b" data-e="e5plan">${ic('list-checks')} Plan</button><button type="button" class="esc-b pri grande" data-e="e5presentar">${ic('send')} Presentar al inversor</button></div></div>`,
  (a, v, b) => accion(g, pid, a, v, b), { ancho: true });
  const c2 = g.$('#escModal .esc-mcaja'); if (c2) { if (bocadillo) { const bb = c2.querySelector('.e5-inv'); setTimeout(() => bb?.scrollIntoView({ block: 'center' }), 40); } else if (top) c2.scrollTop = top; }
  montar(g, pid);
}
function accion(g, pid, a, v, b) {
  const sp = S(g); const st = estado(g);
  if (a === 'e5plan') return abrirE5(g);
  if (a === 'e5ir') return paso(g, v);
  if (a === 'e5presentar') return presentar(g, pid);
  if (a === 'e5mej') { const L = new Set(sp.mejoras || []); L.has(v) ? L.delete(v) : L.add(v); sp.mejoras = E.MEJORAS.map((m) => m.id).filter((x) => L.has(x)); g.guardar(); return paso(g, pid); }
  if (a === 'e5tec') { const L = new Set(sp.tec || []); if (L.has(v)) L.delete(v); else { if (L.size >= 2) { g.toast(`${ic('info')} Elige solo 2. Quita una antes.`); return; } L.add(v); } sp.tec = E.TECNOLOGIAS.map((t) => t.id).filter((x) => L.has(x)); g.guardar(); return paso(g, pid); }
  if (a === 'e5tipo') { sp.org = { ...(sp.org || {}), tipo: v }; g.guardar(); return paso(g, pid); }
  if (a === 'e5unir') { st.unir = !st.unir; st.sel = null; return paso(g, pid); }
  if (a === 'e5deshacer') { const fl = E.flechasDe(sp); if (fl.length) { fl.pop(); E.guardarFlechas(sp, fl); g.guardar(); } return paso(g, pid); }
  if (a === 'e5masdep') { sp.org = { ...(sp.org || {}), n: Math.min(6, (sp.org?.n || E.MIN_DEP) + 1) }; g.guardar(); return paso(g, pid); }
  if (a === 'e5menosdep') { const n = sp.org?.n || E.MIN_DEP; const id = 'd' + n; if (n > E.MIN_DEP && !E.nombreDe(g.s, `org_${id}_n`) && !E.nombreDe(g.s, `org_${id}_h`)) { sp.org.n = n - 1; E.guardarFlechas(sp, E.flechasDe(sp).filter(([x, y]) => x !== id && y !== id)); g.guardar(); } else g.toast(`${ic('info')} Solo se quita si el último departamento está vacío.`); return paso(g, pid); }
  if (a === 'e5masepi') { sp.epiN = Math.min(E.EPI_FILAS, (sp.epiN || E.EPI_MIN) + 1); g.guardar(); return paso(g, pid); }
  if (a === 'e5ods') { sp.ods = +v; g.guardar(); return paso(g, pid); }
}
function presentar(g, pid) {
  const sp = S(g); sp.pasos = sp.pasos || {}; const P = (sp.pasos[pid] = sp.pasos[pid] || {});
  const r = E.inversorE5(pid, g.s, P.intentos || 0);
  if (!r.ok) {
    P.intentos = (P.intentos || 0) + 1; P.ultPega = r.pegas[0]; if (P.ok) P.ok = false; g.energia(-4); sonar(g, 'mal'); g.guardar();
    return paso(g, pid, `<div class="e5-inv no" role="alert"><span>${ic('briefcase')}</span><div><b>El inversor: «${esc(r.titulo)}»</b><ul>${r.pegas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${r.total > r.pegas.length ? `<small class="esc-muted">Y ${r.total - r.pegas.length} cosa${r.total - r.pegas.length === 1 ? '' : 's'} más.</small>` : ''}</div></div>`);
  }
  const nuevo = !P.ok; P.ok = true; P.ms = Date.now(); g.energia(+6); sonar(g, 'ok'); g.guardar(); g.pintarSala?.();
  const k = E.PASOS_E5.findIndex((p) => p.id === pid); const p = E.PASOS_E5[k]; const sig = E.PASOS_E5[E.pasoActual(g.s)];
  g._e5paso = null;
  g.modal(`<div class="e5"><div class="e5-cab"><span class="e5-tico">${ic(p.icono)}</span><div><span class="e5-n">Paso ${k + 1} de ${E.PASOS_E5.length}</span><h2>${esc(p.titulo)}</h2></div></div>
    <div class="e5-inv ok" role="status"><span>${ic('briefcase')}</span><div><b>¡Aprobado!</b><p>«${esc(r.titulo)}»</p></div></div>
    ${nuevo ? `<p class="esc-big">${ic('armchair')} Nuevo en tu local: <b>${esc(p.mueble)}</b></p>` : ''}
    <div class="esc-acts"><button type="button" class="esc-b" data-e="cerrar">Ver mi local</button>${sig ? `<button type="button" class="esc-b pri grande" data-e="e5ir:${sig.id}">Siguiente paso ${ic('arrow-right')}</button>` : `<button type="button" class="esc-b pri grande" data-e="guardian">${ic('bell')} Llamar al guardián</button>`}</div></div>`,
  (a, v) => { if (a === 'e5ir') return paso(g, v); }, { ancho: true });
}

// ---------------------------------------------------------------- F4 · organigrama arrastrable
const DIB_LINEAL = `<svg class="dib" viewBox="0 0 100 60" aria-hidden="true"><rect x="38" y="4" width="24" height="12" rx="3" fill="#DE0714"/>${[8, 38, 68].map((x) => `<rect x="${x}" y="40" width="24" height="12" rx="3" fill="#fff" stroke="#506C88" stroke-width="2"/><path d="M50 16 L${x + 12} 40" stroke="#506C88" stroke-width="2"/>`).join('')}</svg>`;
const DIB_CIRC = `<svg class="dib" viewBox="0 0 100 60" aria-hidden="true">${[[8, 6], [68, 6], [8, 42], [68, 42]].map(([x, y]) => `<path d="M50 30 L${x + 12} ${y + 6}" stroke="#506C88" stroke-width="2"/><rect x="${x}" y="${y}" width="24" height="12" rx="3" fill="#fff" stroke="#506C88" stroke-width="2"/>`).join('')}<rect x="38" y="24" width="24" height="12" rx="3" fill="#DE0714"/></svg>`;
function orgHTML(g) {
  const sp = E.leerSpin(g.s); const st = estado(g); const tipo = sp.org?.tipo; const N = E.nodosOrg(g.s); const n = N.length - 1;
  const nodo = (x) => `<button type="button" class="e5-nodo ${x.id === 'dir' ? 'dir' : ''} ${x.nombre ? '' : 'vacio'} ${st.sel === x.id ? 'sel' : ''}" data-nodo="${x.id}" style="left:${x.x}%;top:${x.y}%" aria-label="${esc(x.nombre || (x.id === 'dir' ? 'Dirección' : 'Departamento ' + x.id.slice(1)))}">${esc(x.nombre || (x.id === 'dir' ? 'Dirección' : 'Dpto. ' + x.id.slice(1)))}</button>`;
  const filas = N.map((x) => `<div class="e5-nf"><div>${campo(g, `org_${x.id}_n`, { titulo: x.id === 'dir' ? 'Dirección (nombre)' : `Departamento ${x.id.slice(1)}`, pista: x.id === 'dir' ? '' : '', icono: '' })}</div><div>${campo(g, `org_${x.id}_h`, { titulo: 'Qué hace (1 línea)', pista: '', icono: '' })}</div></div>`).join('');
  return sec('Lineal o circular', 'network', `<div class="e5-tipos"><button type="button" class="e5-tipo ${tipo === 'lineal' ? 'on' : ''}" data-e="e5tipo:lineal" aria-pressed="${tipo === 'lineal'}">${DIB_LINEAL}<b>Lineal</b><small>jerárquica: dirección arriba</small></button><button type="button" class="e5-tipo ${tipo === 'circular' ? 'on' : ''}" data-e="e5tipo:circular" aria-pressed="${tipo === 'circular'}">${DIB_CIRC}<b>Circular</b><small>dirección en el centro</small></button></div>${campo(g, 'org_porque')}`)
    + sec('Tus departamentos', 'users', `<p class="esc-muted">Mínimo ${E.MIN_DEP} departamentos y la dirección. Nombre y 1 línea sobre qué hace cada uno.</p><div class="e5-nodos">${filas}</div>
      <div class="e5-orgbar">${n < 6 ? `<button type="button" class="esc-b" data-e="e5masdep">${ic('plus')} Añadir departamento</button>` : ''}${n > E.MIN_DEP ? `<button type="button" class="esc-b" data-e="e5menosdep">${ic('minus')} Quitar el último</button>` : ''}</div>`)
    + sec('Tu organigrama', 'move', `<p class="esc-muted">${st.unir ? `${ic('spline')} <b>Unir:</b> toca una caja y luego otra para poner una flecha de la primera a la segunda.` : `${ic('hand')} <b>Arrastra</b> las cajas de la bandeja y colócalas. Después pulsa «Unir con flecha».`}</p>
      <div class="e5-orgbar"><button type="button" class="esc-b ${st.unir ? '' : 'on'}" data-e="${st.unir ? 'e5unir' : 'nada'}" aria-pressed="${!st.unir}">${ic('move')} Mover</button><button type="button" class="esc-b ${st.unir ? 'on' : ''}" data-e="${st.unir ? 'nada' : 'e5unir'}" aria-pressed="${st.unir}">${ic('spline')} Unir con flecha</button><button type="button" class="esc-b" data-e="e5deshacer" ${(sp.org?.fl || []).length ? '' : 'disabled'}>${ic('rotate-ccw')} Quitar última flecha</button></div>
      <div class="e5-org ${st.unir ? 'unir' : ''}" id="e5Org"><div class="e5-bandeja">Bandeja: saca las cajas de aquí</div><svg class="fl" id="e5Fl" aria-hidden="true"></svg>${N.map(nodo).join('')}</div>`);
}
function pintarFlechas(g) {
  const B = g.$('#e5Org'); const sv = g.$('#e5Fl'); if (!B || !sv) return; const W = B.clientWidth, H = B.clientHeight; const sp = E.leerSpin(g.s);
  const pos = (id) => { const el = B.querySelector(`[data-nodo="${id}"]`); return el ? { x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: el.offsetWidth, h: el.offsetHeight } : null; };
  sv.setAttribute('viewBox', `0 0 ${W} ${H}`);
  sv.innerHTML = `<defs><marker id="e5flu" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#506C88"/></marker></defs>` + E.flechasDe(sp).map(([a, b]) => { const A = pos(a), C = pos(b); if (!A || !C) return ''; const f = flecha(A, C, W, H, A.w, A.h);
    return `<line x1="${f.x1}" y1="${f.y1}" x2="${f.x2}" y2="${f.y2}" stroke="#506C88" stroke-width="2.5" marker-end="url(#e5flu)"/>`; }).join('');
}
function montarOrg(g, pid) {
  const B = g.$('#e5Org'); if (!B) return; const st = estado(g); requestAnimationFrame(() => pintarFlechas(g));
  g.alEscribir = (id, v) => { const m = /^org_(dir|d\d)_n$/.exec(id); if (!m) return; const el = B.querySelector(`[data-nodo="${m[1]}"]`); if (el) { el.textContent = v.trim() || (m[1] === 'dir' ? 'Dirección' : 'Dpto. ' + m[1].slice(1)); el.classList.toggle('vacio', !v.trim()); } requestAnimationFrame(() => pintarFlechas(g)); };
  for (const el of B.querySelectorAll('[data-nodo]')) {
    let ini = null; const id = el.dataset.nodo;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); ini = { x: e.clientX, y: e.clientY, mov: false }; el.setPointerCapture?.(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!ini) return; if (!ini.mov && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 6) return; ini.mov = true; el.classList.add('arr');
      const R = B.getBoundingClientRect(); const x = Math.max(8, Math.min(92, ((e.clientX - R.left) / R.width) * 100)); const y = Math.max(7, Math.min(94, ((e.clientY - R.top) / R.height) * 100));
      el.style.left = x.toFixed(1) + '%'; el.style.top = y.toFixed(1) + '%'; pintarFlechas(g);
    });
    const fin = (e) => {
      if (!ini) return; const mov = ini.mov; ini = null; el.classList.remove('arr');
      const sp = S(g); sp.org = { ...(sp.org || {}) };
      if (mov) { sp.org.pos = { ...(sp.org.pos || {}), [id]: [Math.round(parseFloat(el.style.left) * 10) / 10, Math.round(parseFloat(el.style.top) * 10) / 10] }; g.guardar(); return; }
      if (e.type === 'pointercancel') return;
      if (!st.unir) { g.toast(`${ic('hand')} Arrastra la caja para moverla. Para unir, pulsa «Unir con flecha».`); return; }
      if (!st.sel) { st.sel = id; el.classList.add('sel'); return; }
      if (st.sel === id) { st.sel = null; el.classList.remove('sel'); return; }
      const a = st.sel; st.sel = null; B.querySelector('.e5-nodo.sel')?.classList.remove('sel');
      const fl = E.flechasDe(sp).filter(([x, y]) => !((x === a && y === id) || (x === id && y === a)));
      const habia = E.flechasDe(sp).some(([x, y]) => x === a && y === id);
      if (!habia) fl.push([a, id]); E.guardarFlechas(sp, fl); g.guardar(); sonar(g, 'ok'); pintarFlechas(g);
      const d = g.$('[data-e="e5deshacer"]'); if (d) d.disabled = !fl.length;
    };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  }
}

// ---------------------------------------------------------------- F5 · esquema del ordenador del cliente al servidor
function esquemaHTML(g) {
  const e = E.leerSpin(g.s).esquema || {}; const st = estado(g); const usadas = new Set(Object.values(e));
  const hueco = (k, i) => { const p = E.PIEZAS.find((x) => x.id === e[k]); return `<button type="button" class="e5-hueco ${p ? 'lleno' : ''}" data-e5hueco="${k}" aria-label="Hueco ${i + 1}${p ? ': ' + esc(p.titulo) : ''}">${p ? ic(p.icono) + esc(p.titulo) : `${ic('circle-dashed')}Hueco ${i + 1}`}</button>`; };
  return sec('Del ordenador del cliente al servidor', 'globe', `<p class="esc-muted">Arrastra (o toca y luego toca el hueco) las piezas por las que viajan los datos de tu cliente. Sobran 2.</p>
    <div class="e5-piezas" id="e5Piezas">${E.PIEZAS.map((p) => `<button type="button" class="e5-pieza ${usadas.has(p.id) ? 'usada' : ''} ${st.pieza === p.id ? 'sel' : ''}" data-e5pieza="${p.id}">${ic(p.icono)} ${esc(p.titulo)}</button>`).join('')}</div>
    <div class="e5-esq" id="e5Esq">${hueco('s1', 0)}<i>${ic('arrow-right')}</i>${hueco('s2', 1)}<i>${ic('arrow-right')}</i>${hueco('s3', 2)}</div>`);
}
function poner(g, pid, pieza, k) {
  const sp = S(g); const e = { ...(sp.esquema || {}) }; for (const x of Object.keys(e)) if (e[x] === pieza) delete e[x]; e[k] = pieza; sp.esquema = e; estado(g).pieza = null; g.guardar(); sonar(g, 'ok'); paso(g, pid);
}
function montarEsquema(g, pid) {
  const Z = g.$('#e5Esq'); if (!Z) return; const st = estado(g);
  for (const h of Z.querySelectorAll('[data-e5hueco]')) h.addEventListener('click', () => { const k = h.dataset.e5hueco; const sp = S(g);
    if (st.pieza) return poner(g, pid, st.pieza, k);
    if (sp.esquema?.[k]) { const e = { ...sp.esquema }; delete e[k]; sp.esquema = e; g.guardar(); return paso(g, pid); }
    g.toast(`${ic('hand')} Primero toca una pieza de arriba.`); });
  for (const el of g.$('#e5Piezas').querySelectorAll('[data-e5pieza]')) {
    let ini = null; let fan = null; const id = el.dataset.e5pieza;
    el.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY, mov: false }; el.setPointerCapture?.(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (!ini) return; if (!ini.mov && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 8) return;
      if (!ini.mov) { ini.mov = true; fan = el.cloneNode(true); fan.classList.add('e5-fant'); document.body.appendChild(fan); }
      fan.style.left = e.clientX + 'px'; fan.style.top = e.clientY + 'px';
      Z.querySelectorAll('.sobre').forEach((x) => x.classList.remove('sobre')); fan.hidden = true; const h = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-e5hueco]'); fan.hidden = false; h?.classList.add('sobre'); });
    const fin = (e) => { if (!ini) return; const mov = ini.mov; ini = null; if (fan) { fan.remove(); fan = null; }
      if (mov) { el.dataset.arrastrada = '1'; setTimeout(() => delete el.dataset.arrastrada, 50); const h = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-e5hueco]'); Z.querySelectorAll('.sobre').forEach((x) => x.classList.remove('sobre')); if (h && e.type !== 'pointercancel') poner(g, pid, id, h.dataset.e5hueco); } };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('click', () => { if (el.dataset.arrastrada) return; st.pieza = st.pieza === id ? null : id; g.$('#e5Piezas').querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); if (st.pieza) el.classList.add('sel'); });
  }
}

// ---------------------------------------------------------------- F6 · empresa segura y tabla de EPI
function segHTML(g) {
  const sp = E.leerSpin(g.s); const deps = E.nodosOrg(g.s).filter((x) => x.id !== 'dir' && x.nombre); const F = E.filasEPI(g.s);
  const dep = (k) => { const v = (sp.segDep || [])[k - 1] || ''; return `<div class="e5-dep"><label class="esc-lab" for="e5dep${k}">${ic('users')} Departamento ${k}</label><select id="e5dep${k}" data-e5dep="${k}"><option value="">Elige un departamento…</option>${deps.map((d) => `<option value="${d.id}" ${v === d.id ? 'selected' : ''}>${esc(d.nombre)}</option>`).join('')}</select>
    ${campo(g, `seg_${k}_riesgo`, { icono: 'triangle-exclamation-point' })}<div class="e5-g2"><div>${campo(g, `seg_${k}_colectiva`, { icono: 'shield-check' })}</div><div>${campo(g, `seg_${k}_epi`, { icono: 'hard-hat' })}</div></div></div>`; };
  const fila = (f) => { const r = (sp.epi || [])[f.i - 1] || {}; return `<tr><td>${g.campo(`epi_${f.i}_n`, `EPI ${f.i}`, 0, { linea: true, escena: 'E5' }).replace(/<label[^>]*>.*?<\/label>/s, '').replace(/<div class="esc-cfila">[\s\S]*?<\/div>/, '')}</td>
    <td class="c-u"><input data-e5epi="${f.i}:u" inputmode="numeric" maxlength="2" value="${esc(r.u ?? '')}" aria-label="Unidades EPI ${f.i}"></td><td class="c-p"><input data-e5epi="${f.i}:p" inputmode="decimal" maxlength="7" value="${esc(r.p ?? '')}" aria-label="Precio EPI ${f.i}"></td><td class="num c-s" data-e5sub="${f.i}">${eur(f.sub)}</td></tr>`; };
  return sec('Quién hace qué', 'scale', campo(g, 'seg_empresa') + campo(g, 'seg_trabajador'))
    + sec('3 departamentos de tu organigrama', 'hard-hat', deps.length ? [1, 2, 3].map(dep).join('') : '<p class="esc-aviso">Primero termina tu organigrama (paso 4).</p>')
    + sec('Lo que cuestan los EPI', 'calculator', `<p class="esc-muted">Mínimo ${E.EPI_MIN} filas: EPI, unidades y precio de cada uno. El juego hace la suma.</p>
      <div class="esc-tabla-w"><table class="e5-tabla"><thead><tr><th>EPI</th><th class="c-u">Unid.</th><th class="c-p">Precio €</th><th class="c-s num">Total</th></tr></thead><tbody>${F.map(fila).join('')}</tbody>
      <tfoot><tr><td colspan="3">Total de los EPI</td><td class="num" id="e5Total">${eur(E.totalEPI(g.s))}</td></tr></tfoot></table></div>
      ${F.length < E.EPI_FILAS ? `<div class="e5-orgbar"><button type="button" class="esc-b" data-e="e5masepi">${ic('plus')} Añadir fila</button></div>` : ''}`)
    + sec('Tu mejora de seguridad', 'lightbulb', campo(g, 'seg_mejora'));
}
function montarSeg(g) {
  for (const s of g.$('#escModal').querySelectorAll('[data-e5dep]')) s.addEventListener('change', () => { const sp = S(g); const L = (sp.segDep || []).slice(0, 3); while (L.length < 3) L.push(''); L[+s.dataset.e5dep - 1] = s.value; sp.segDep = L; g.guardar(); });
  for (const inp of g.$('#escModal').querySelectorAll('[data-e5epi]')) {
    inp.addEventListener('paste', (e) => e.preventDefault());
    inp.addEventListener('input', () => { const [i, k] = inp.dataset.e5epi.split(':'); const sp = S(g); const L = Array.isArray(sp.epi) ? sp.epi.slice() : []; while (L.length < +i) L.push({});
      L[+i - 1] = { ...(L[+i - 1] || {}), [k]: inp.value.replace(k === 'u' ? /[^0-9]/g : /[^0-9.,]/g, '').slice(0, 7) }; if (inp.value !== L[+i - 1][k]) inp.value = L[+i - 1][k]; sp.epi = L; g.guardar(); totales(g); });
  }
}
function totales(g) { for (const f of E.filasEPI(g.s)) { const c = g.$(`[data-e5sub="${f.i}"]`); if (c) c.textContent = eur(f.sub); } const t = g.$('#e5Total'); if (t) t.textContent = eur(E.totalEPI(g.s)); }

// ---------------------------------------------------------------- F7 · ODS y correo al equipo
function odsHTML(g) {
  const sp = E.leerSpin(g.s); const n = sp.ods; const emp = E.nombreDe(g.s, 'emp_nombre') || 'tu empresa';
  return sec('Elige 1 de los 17 ODS', 'sprout', `<div class="e5-ods ${n ? 'elegido' : ''}" role="radiogroup">${E.ODS.map((o) => `<button type="button" role="radio" aria-checked="${n === o.n}" class="e5-od ${n === o.n ? 'on' : ''}" style="background:${o.color}" data-e="e5ods:${o.n}">${ic(o.icono)}<b>${o.n}</b>${esc(o.nombre)}</button>`).join('')}</div>
      <p class="e5-pref">${esc(E.ODS_PREFIJO(n))}</p>${campo(g, 'ods_porque', { titulo: 'Termina la frase (2 líneas)', icono: '' })}`)
    + sec('Correo a tu equipo', 'mail', `<div class="e5-mail"><div class="e5-mh">De: <b>Dirección de ${esc(emp)}</b><br>Para: <b>Equipo de ${esc(emp)}</b></div><div class="e5-mb">${campo(g, 'correo_asunto')}${campo(g, 'correo_equipo', { pista: 'Saluda, presenta la empresa (con su nombre) y reparte una tarea a alguien. Máximo 6 líneas.' })}</div></div>`);
}

// ---------------------------------------------------------------- imágenes y montaje de cada paso
function montar(g, pid) {
  for (const inp of g.$('#escModal').querySelectorAll('input[data-e5img]')) inp.addEventListener('change', async () => {
    const k = inp.dataset.e5img; const msg = g.$(`[data-e5imgmsg="${k}"]`); const f = inp.files?.[0]; if (!f) return;
    if (msg) msg.innerHTML = `${ic('upload')} Preparando la imagen…`;
    try { const r = await comprimir(f); const sp = S(g); sp.img = { ...(sp.img || {}), [k]: r.url }; g.guardar(); sonar(g, 'ok'); paso(g, pid); }
    catch (e) { if (msg) msg.innerHTML = `${ic('circle-x')} ${esc(e.message || 'No se ha podido usar esa imagen.')}`; sonar(g, 'mal'); }
  });
  if (pid === 'organizacion') montarOrg(g, pid);
  if (pid === 'tecnologia') montarEsquema(g, pid);
  if (pid === 'seguridad') montarSeg(g);
}

// ---------------------------------------------------------------- ficha (final del alumno y panel del profesor)
export function fichaHTML(s, { panel = false } = {}) {
  ponerCSSE5(); const F = E.fichaE5(s); const d = (t) => esc(t) || '<i>sin hacer</i>';
  const P = F.pasos; const est = (id) => (panel ? ` <small class="esc-muted">${P[id].ok ? 'aprobado' : 'sin aprobar'}${P[id].intentos ? ` · ${P[id].intentos} pega${P[id].intentos === 1 ? '' : 's'} del inversor` : ''}</small>` : '');
  return `<dl class="e5-ficha">
    <dt>${ic('store')} F1 · Empresa y marca${est('ref')}</dt><dd><div class="e5-marca">${F.logo ? `<img src="${esc(F.logo)}" alt="Logo">` : ''}<div><b>${d(F.nombre)}</b>${F.eslogan ? `<i>«${esc(F.eslogan)}»</i>` : ''}</div></div>Nace de <b>${d(F.ref.nombre)}</b>: ${d(F.ref.hace)} Producto suyo: ${d(F.ref.producto)}.</dd>
    <dt>${ic('package')} F2 · Producto innovador${est('producto')}</dt><dd><div class="e5-fimg">${F.producto.img ? `<img src="${esc(F.producto.img)}" alt="Producto">` : ''}<div><b>${d(F.producto.nombre)}</b> · ${d(F.producto.precio)} € · mejora de ${d(F.producto.base)}<ul>${F.producto.mejoras.map((m) => `<li><b>${esc(m.titulo)}:</b> ${d(m.t)}</li>`).join('')}</ul></div></div></dd>
    <dt>${ic('git-fork')} F3 · Spin-off${est('spinoff')}</dt><dd>${d(F.spinoff.que)}<br>${d(F.spinoff.dif)}<ul>${F.spinoff.ventajas.map((v) => `<li>Ventaja: ${d(v)}</li>`).join('')}${F.spinoff.inconvenientes.map((v) => `<li>Inconveniente: ${d(v)}</li>`).join('')}</ul></dd>
    <dt>${ic('network')} F4 · Organización ${esc(F.org.tipo)}${est('organizacion')}</dt><dd>${d(F.org.porque)}${F.org.nodos.length ? svgOrganigrama(F) : ''}</dd>
    <dt>${ic('cloud')} F5 · Tecnologías${est('tecnologia')}</dt><dd><ul>${F.tec.map((t) => `<li><b>${esc(t.titulo)}:</b> ${d(t.t)}</li>`).join('')}</ul>${svgEsquema(F, iconoSVG)}${F.competidores.map((c) => `<p>Competidor <b>${esc(c.nombre)}</b>: ${d(c.mejor)}</p>`).join('')}</dd>
    <dt>${ic('hard-hat')} F6 · Empresa segura${est('seguridad')}</dt><dd><p><b>Empresa:</b> ${d(F.seguridad.empresa)}</p><p><b>Trabajador:</b> ${d(F.seguridad.trabajador)}</p><ul>${F.seguridad.deps.map((x) => `<li><b>${d(x.dep)}</b>: ${d(x.riesgo)} · Colectiva: ${d(x.colectiva)} · EPI: ${d(x.epi)}</li>`).join('')}</ul>
      ${F.seguridad.epi.length ? `<table class="e5-tabla"><thead><tr><th>EPI</th><th>Unid.</th><th>Precio</th><th class="num">Total</th></tr></thead><tbody>${F.seguridad.epi.map((f) => `<tr><td>${esc(f.n)}</td><td>${Number.isFinite(f.u) ? f.u : ''}</td><td>${Number.isFinite(f.p) ? eur(f.p) : ''}</td><td class="num">${eur(f.sub)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${eur(F.seguridad.total)}</td></tr></tfoot></table>` : ''}<p><b>Mejora:</b> ${d(F.seguridad.mejora)}</p></dd>
    <dt>${ic('sprout')} F7 · ODS y correo${est('ods')}</dt><dd>${F.ods.n ? `<p><span class="esc-est" style="background:${F.ods.color};color:#fff">ODS ${F.ods.n} · ${esc(F.ods.nombre)}</span></p><p>${esc(E.ODS_PREFIJO(F.ods.n).replace('…', ''))} ${d(F.ods.porque)}</p>` : '<i>sin elegir</i>'}<p><b>Asunto:</b> ${d(F.correo.asunto)}</p><p style="white-space:pre-line">${d(F.correo.t)}</p></dd>
  </dl>`;
}
