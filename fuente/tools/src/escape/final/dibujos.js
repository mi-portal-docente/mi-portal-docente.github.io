// Dibujos de lo final en HTML/SVG (sin librerías): logo, local amueblado, organigrama, esquema cliente→red→nube, ODS y ficha del E5.
// Sirven igual en pantalla, en el escaparate proyectado y en la hoja para PDF.
import { ic } from '../../ui/iconos.js';
import { PASOS_E5 } from './e5.js';
import { odsDe } from './modelo.js';

export const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AZ = '#506C88', RO = '#DE0714';

export function logoHTML(f, tam = 64) {
  const L = f?.logo; const st = `width:${tam}px;height:${tam}px`;
  if (L?.img) return `<img class="fin-logo" style="${st}" src="${esc(L.img)}" alt="Logo de ${esc(f.nombre || 'la empresa')}">`;
  return `<span class="fin-logo fin-logo-i" style="${st}" aria-hidden="true">${ic(L?.icono || 'rocket')}</span>`;
}
export function odsHTML(n, { grande = false } = {}) {
  const o = odsDe(n); if (!o) return '<span class="fin-ods vacio">ODS sin elegir</span>';
  return `<span class="fin-ods ${grande ? 'g' : ''}" style="--c:${o.color}"><b>${o.n}</b>${ic(o.icono)}<span>${esc(o.nombre)}</span></span>`;
}

// Local: fachada con el cartel y un mueble por cada paso aprobado del E5 (los que faltan, en gris).
export function localHTML(f) {
  return `<div class="fin-local"><div class="fin-fachada"><div class="fin-cartel">${logoHTML(f, 54)}<div><b>${esc(f.nombre || 'Mi empresa')}</b>${f.eslogan ? `<small>${esc(f.eslogan)}</small>` : ''}</div></div></div>
    <div class="fin-sala">${PASOS_E5.map((p) => `<div class="fin-mueble ${f.pasos?.[p.id] ? 'ok' : ''}" title="${esc(p.titulo)}">${ic(p.icono)}<span>${esc(p.mueble)}</span></div>`).join('')}</div></div>`;
}

// Organigrama: usa las posiciones que dejó el alumno (x, y en %) o las calcula (lineal: arriba la dirección; circular: en corro).
export function organigramaSVG(org = {}, { ancho = 520, alto = 300 } = {}) {
  const D = (org.deps || []).filter((d) => d.nombre); if (!D.length) return '<p class="fin-muted">Sin organigrama.</p>';
  const W = 150, H = 46; const pos = {};
  let conPos = D.every((d) => d.x || d.y);
  if (conPos) { // posiciones del alumno (en %); si dos cajas se pisan al dibujarlas, se usa el esquema automático
    D.forEach((d) => { pos[d.id] = [(d.x / 100) * (ancho - W) + W / 2, (d.y / 100) * (alto - H) + H / 2]; });
    conPos = D.every((a, i) => D.slice(i + 1).every((b) => Math.abs(pos[a.id][0] - pos[b.id][0]) >= W + 6 || Math.abs(pos[a.id][1] - pos[b.id][1]) >= H + 6));
  }
  D.forEach((d, i) => {
    if (conPos) return;
    else if (org.tipo === 'circular') { const a = (i / D.length) * Math.PI * 2 - Math.PI / 2; pos[d.id] = [ancho / 2 + Math.cos(a) * (ancho / 2 - W / 2 - 6), alto / 2 + Math.sin(a) * (alto / 2 - H / 2 - 6)]; }
    else if (i === 0) pos[d.id] = [ancho / 2, H / 2 + 8];
    else { const n = D.length - 1; pos[d.id] = [((i - 0.5) / n) * ancho, alto - H / 2 - 8]; }
  });
  let F = (org.flechas || []).filter(([a, b]) => pos[a] && pos[b]);
  if (!F.length) F = org.tipo === 'circular' ? D.map((d, i) => [d.id, D[(i + 1) % D.length].id]) : D.slice(1).map((d) => [D[0].id, d.id]);
  const borde = ([x1, y1], [x2, y2]) => { const dx = x2 - x1, dy = y2 - y1; const k = Math.min(Math.abs((W / 2 + 4) / (dx || 1e-9)), Math.abs((H / 2 + 4) / (dy || 1e-9))); return [x2 - dx * k, y2 - dy * k, x1 + dx * k, y1 + dy * k]; };
  const flechas = F.map(([a, b]) => { const [x2, y2, x1, y1] = borde(pos[a], pos[b]); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${AZ}" stroke-width="2.4" marker-end="url(#finFl)"/>`; }).join('');
  const cajas = D.map((d, i) => { const [x, y] = pos[d.id]; return `<g><rect x="${(x - W / 2).toFixed(1)}" y="${(y - H / 2).toFixed(1)}" width="${W}" height="${H}" rx="12" fill="${i === 0 && org.tipo !== 'circular' ? RO : '#fff'}" stroke="${i === 0 && org.tipo !== 'circular' ? RO : AZ}" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="700" font-family="system-ui,sans-serif" fill="${i === 0 && org.tipo !== 'circular' ? '#fff' : '#1f2933'}">${esc(d.nombre.slice(0, 18))}</text></g>`; }).join('');
  return `<svg class="fin-svg" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Organigrama ${esc(org.tipo || '')}"><defs><marker id="finFl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${AZ}"/></marker></defs>${flechas}${cajas}</svg>`;
}

// Esquema «del ordenador del cliente al servidor»: el del alumno si lo hay; si no, el básico con sus tecnologías.
export function esquemaSVG(tec = {}) {
  const N = tec.esquema?.nodos?.length ? tec.esquema.nodos : null;
  const base = [{ id: 'cliente', t: 'Ordenador del cliente' }, { id: 'red', t: 'Red / Internet' }, { id: 'nube', t: 'Nube / servidor' }];
  const nodos = N ? N.map((n) => ({ id: n.id, t: n.t || n.nombre || n.tipo || n.id })) : base;
  const W = 170, H = 54, gap = 46, ancho = nodos.length * W + (nodos.length - 1) * gap + 20, alto = 110;
  const xs = nodos.map((_, i) => 10 + i * (W + gap));
  const orden = N && tec.esquema.flechas?.length ? tec.esquema.flechas.map((f) => (Array.isArray(f) ? f : [f.de, f.a])) : nodos.slice(1).map((n, i) => [nodos[i].id, n.id]);
  const idx = Object.fromEntries(nodos.map((n, i) => [n.id, i]));
  const fl = orden.filter(([a, b]) => a in idx && b in idx).map(([a, b]) => { const i = idx[a], j = idx[b]; const x1 = xs[i] + (j > i ? W : 0), x2 = xs[j] + (j > i ? -2 : W + 2); return `<line x1="${x1}" y1="${alto / 2}" x2="${x2}" y2="${alto / 2}" stroke="${AZ}" stroke-width="2.6" marker-end="url(#finFl2)"/>`; }).join('');
  const cajas = nodos.map((n, i) => `<rect x="${xs[i]}" y="${alto / 2 - H / 2}" width="${W}" height="${H}" rx="14" fill="#fff" stroke="${i === 0 ? RO : AZ}" stroke-width="2"/><text x="${xs[i] + W / 2}" y="${alto / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" font-family="system-ui,sans-serif" fill="#1f2933">${esc(String(n.t).slice(0, 22))}</text>`).join('');
  return `<svg class="fin-svg" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Esquema del cliente al servidor"><defs><marker id="finFl2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${AZ}"/></marker></defs>${fl}${cajas}</svg>`;
}

const fila = (t, v) => (v ? `<p><b>${esc(t)}:</b> ${esc(v)}</p>` : '');
const lista = (t, L) => (L?.length ? `<p><b>${esc(t)}:</b></p><ul>${L.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
// Ficha completa del E5 (7 pasos). corta = la del escaparate (lo que se ve desde el fondo de la clase).
export function fichaHTML(f, { corta = false } = {}) {
  const P = (id, cuerpo) => { const p = PASOS_E5.find((x) => x.id === id); return `<section class="fin-paso ${f.pasos?.[id] ? 'ok' : ''}" data-paso="${id}"><h4>${ic(p.icono)} ${id} · ${esc(p.titulo)}${f.pasos?.[id] ? ` <span class="fin-okp">${ic('circle-check')}</span>` : ''}</h4>${cuerpo || '<p class="fin-muted">Sin hacer.</p>'}</section>`; };
  const tec = (f.tec.elegidas || []).map((t) => `<span class="fin-chip">${esc(t.nombre)}${t.para && !corta ? ` · ${esc(t.para)}` : ''}</span>`).join('');
  const prod = `${f.producto.imagen ? `<img class="fin-prodimg" src="${esc(f.producto.imagen)}" alt="${esc(f.producto.nombre || 'Producto')}">` : ''}${fila('Producto', f.producto.nombre)}${fila('Precio', f.producto.precio ? f.producto.precio + (/€/.test(f.producto.precio) ? '' : ' €') : '')}${corta ? '' : lista('Mejoras', f.producto.mejoras) + fila('Cómo lo mejora', f.producto.texto)}`;
  if (corta) {
    return `<div class="fin-ficha corta"><div class="fin-fcab">${logoHTML(f, 96)}<div><h2>${esc(f.nombre || 'Sin nombre')}</h2>${f.eslogan ? `<p class="fin-esl">«${esc(f.eslogan)}»</p>` : ''}${f.ref.empresa ? `<p class="fin-muted">Spin-off de ${esc(f.ref.empresa)}</p>` : ''}</div></div>
      <div class="fin-fgrid"><section class="fin-paso"><h4>${ic('package')} Producto</h4>${prod || '<p class="fin-muted">—</p>'}</section>
      <section class="fin-paso"><h4>${ic('network')} Organización ${f.org.tipo ? `<small>${esc(f.org.tipo)}</small>` : ''}</h4>${organigramaSVG(f.org)}</section>
      <section class="fin-paso"><h4>${ic('server')} Tecnologías</h4>${tec || '<p class="fin-muted">—</p>'}${esquemaSVG(f.tec)}</section>
      <section class="fin-paso"><h4>${ic('sprout')} ODS</h4>${odsHTML(f.ods.n, { grande: true })}</section></div></div>`;
  }
  return `<div class="fin-ficha">
    ${P('F1', `<div class="fin-fcab">${logoHTML(f, 72)}<div><h3>${esc(f.nombre || '—')}</h3>${f.eslogan ? `<p class="fin-esl">«${esc(f.eslogan)}»</p>` : ''}</div></div>${fila('Empresa de referencia', f.ref.empresa)}${fila('Qué hace', f.ref.hace)}${fila('Un producto suyo', f.ref.producto)}`)}
    ${P('F2', prod)}
    ${P('F3', fila('Qué es una spin-off', f.spinoff.que) + fila('En qué se diferencia', f.spinoff.diferencia) + lista('Ventajas', f.spinoff.ventajas) + lista('Inconvenientes', f.spinoff.inconvenientes) + fila('Texto', f.spinoff.texto))}
    ${P('F4', fila('Tipo', f.org.tipo === 'lineal' ? 'Lineal (jerárquica)' : f.org.tipo === 'circular' ? 'Circular' : '') + fila('Por qué', f.org.porque) + organigramaSVG(f.org) + (f.org.deps.length ? `<ul>${f.org.deps.map((d) => `<li><b>${esc(d.nombre)}</b>${d.hace ? ': ' + esc(d.hace) : ''}</li>`).join('')}</ul>` : ''))}
    ${P('F5', (tec ? `<p>${tec}</p>` : '') + esquemaSVG(f.tec) + (f.tec.competidores.length ? `<ul>${f.tec.competidores.map((c) => `<li><b>${esc(c.nombre)}</b>${c.mejor ? ': ' + esc(c.mejor) : ''}</li>`).join('')}</ul>` : '') + fila('Texto', f.tec.texto))}
    ${P('F6', fila('Qué hace la empresa', f.seguridad.empresa) + fila('Qué hace el trabajador', f.seguridad.trabajador) + (f.seguridad.deps.length ? `<table class="fin-t"><thead><tr><th>Departamento</th><th>Riesgo</th><th>Protección colectiva</th><th>EPI</th></tr></thead><tbody>${f.seguridad.deps.map((d) => `<tr><td>${esc(d.dep)}</td><td>${esc(d.riesgo)}</td><td>${esc(d.colectiva)}</td><td>${esc(d.epi)}</td></tr>`).join('')}</tbody></table>` : '') + (f.seguridad.epis.length ? `<table class="fin-t"><thead><tr><th>EPI</th><th>Cant.</th><th>Precio</th><th>Total</th></tr></thead><tbody>${f.seguridad.epis.map((e) => `<tr><td>${esc(e.nombre)}</td><td>${e.cant}</td><td>${e.precio.toFixed(2)} €</td><td>${(e.cant * e.precio).toFixed(2)} €</td></tr>`).join('')}<tr><td colspan="3"><b>Total</b></td><td><b>${f.seguridad.total.toFixed(2)} €</b></td></tr></tbody></table>` : '') + fila('Mejora de seguridad', f.seguridad.mejora))}
    ${P('F7', odsHTML(f.ods.n) + fila('Por qué', f.ods.porque) + (f.correo.texto ? `<p><b>Correo a mi equipo:</b></p><pre class="fin-pre">${esc(f.correo.texto)}</pre>` : ''))}
  </div>`;
}
