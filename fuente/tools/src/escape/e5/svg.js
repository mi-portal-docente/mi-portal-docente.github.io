// E5 · dibujos en SVG (sin DOM) del organigrama y del esquema «del ordenador del cliente al servidor».
// Se usan en la ficha del alumno, el panel del profesor y los bloques de escaparate / Mi historia / PDF.
import { PIEZAS } from './modelo.js';
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const R = '#DE0714', A = '#506C88';
const corta = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
// Flecha entre dos cajas (centro a centro, recortada al borde de la caja). W×H del lienzo, w×h de la caja.
export function flecha(a, b, W, H, w, h) {
  const ax = (a.x / 100) * W, ay = (a.y / 100) * H, bx = (b.x / 100) * W, by = (b.y / 100) * H;
  const dx = bx - ax, dy = by - ay; const d = Math.hypot(dx, dy) || 1;
  const t = (x, y) => Math.min(Math.abs((w / 2 + 2) / (x || 1e-6)), Math.abs((h / 2 + 2) / (y || 1e-6)));
  const k1 = t(dx / d, dy / d), k2 = t(dx / d, dy / d);
  return { x1: ax + (dx / d) * k1, y1: ay + (dy / d) * k1, x2: bx - (dx / d) * (k2 + 1.5), y2: by - (dy / d) * (k2 + 1.5) };
}
// ficha = fichaE5(s). Devuelve un <svg> con las cajas (nombre + qué hace) y las flechas.
// Parte un texto en n líneas de como mucho m letras (la última con «…» si no cabe).
function partir(t, m, n) { const P = String(t || '').trim().split(/\s+/).filter(Boolean); const L = []; let a = '';
  for (const w of P) { if ((a + ' ' + w).trim().length <= m) a = (a + ' ' + w).trim(); else { if (a) L.push(a); a = w; } }
  if (a) L.push(a); if (L.length > n) { L.length = n; L[n - 1] = corta(L[n - 1] + ' …', m); } return L.map((l) => corta(l, m)); }
export function svgOrganigrama(ficha, { ancho = 640 } = {}) {
  const N = ficha?.org?.nodos || []; const F = ficha?.org?.flechas || []; const W = 200, H = 110, w = 38, h = 19;
  const pos = (n) => ({ x: n.x, y: Math.min(n.y, 92) * 0.95 + 2 });
  const flechas = F.map(([a, b]) => { const A1 = N.find((x) => x.id === a), B1 = N.find((x) => x.id === b); if (!A1 || !B1) return ''; const f = flecha(pos(A1), pos(B1), W, H, w, h);
    return `<line x1="${f.x1.toFixed(1)}" y1="${f.y1.toFixed(1)}" x2="${f.x2.toFixed(1)}" y2="${f.y2.toFixed(1)}" stroke="${A}" stroke-width="1" marker-end="url(#e5fl)"/>`; }).join('');
  const cajas = N.map((n) => { const p = pos(n); const x = (p.x / 100) * W - w / 2, y = (p.y / 100) * H - h / 2; const dir = n.id === 'dir';
    return `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="2.5" fill="${dir ? R : '#fff'}" stroke="${dir ? R : A}" stroke-width=".8"/>
      <text x="${(x + w / 2).toFixed(1)}" y="${(y + 6.2).toFixed(1)}" font-size="4.4" font-weight="700" text-anchor="middle" fill="${dir ? '#fff' : '#1f2a37'}">${esc(corta(n.nombre || 'Dirección', 20))}</text>
      ${partir(n.hace, 24, 2).map((l, i) => `<text x="${(x + w / 2).toFixed(1)}" y="${(y + 11 + i * 3.6).toFixed(1)}" font-size="3" text-anchor="middle" fill="${dir ? '#fff' : '#4b5563'}">${esc(l)}</text>`).join('')}</g>`; }).join('');
  const ys = N.map((n) => (pos(n).y / 100) * H); const y0 = Math.max(0, Math.floor((ys.length ? Math.min(...ys) : 0) - h / 2 - 3)), y1 = Math.min(H, Math.ceil((ys.length ? Math.max(...ys) : H) + h / 2 + 3));
  return `<svg class="e5-svg-org" viewBox="0 ${y0} ${W} ${y1 - y0}" width="${ancho}" style="width:${ancho}px!important;max-width:100%!important;height:auto!important;display:block" role="img" aria-label="Organigrama ${esc(ficha?.org?.tipo || '')}" font-family="system-ui,sans-serif">
    <defs><marker id="e5fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${A}"/></marker></defs>${flechas}${cajas}</svg>`;
}
// Esquema de 3 huecos con flechas. iconos: función (nombre) → SVG del icono (para no depender del DOM).
export function svgEsquema(ficha, iconos = () => '', { ancho = 520 } = {}) {
  const e = ficha?.esquema || {}; const W = 300, H = 90;
  const caja = (k, i) => { const p = PIEZAS.find((x) => x.id === e[k]); const x = 10 + i * 100; const ok = !!p;
    return `<g><rect x="${x}" y="15" width="80" height="60" rx="10" fill="${ok ? '#fff' : '#f4f6f9'}" stroke="${ok ? A : '#c9d3df'}" stroke-width="1.6" ${ok ? '' : 'stroke-dasharray="4 3"'}/>
      ${ok ? `<g transform="translate(${x + 28} 22) scale(1)" color="${A}" stroke="${A}">${String(iconos(p.icono)).replace('<svg ', '<svg style="width:24px!important;height:24px!important;vertical-align:0!important" ')}</g>` : ''}
      <text x="${x + 40}" y="62" font-size="9" font-weight="700" text-anchor="middle" fill="#1f2a37">${esc(ok ? p.titulo : `Hueco ${i + 1}`)}</text></g>`; };
  const fl = [0, 1].map((i) => `<path d="M${92 + i * 100} 45 h14" stroke="${R}" stroke-width="2.2" marker-end="url(#e5fe)"/>`).join('');
  return `<svg class="e5-svg-esq" viewBox="0 0 ${W} ${H}" width="${ancho}" style="width:${ancho}px!important;max-width:100%!important;height:auto!important;display:block" role="img" aria-label="Esquema del ordenador del cliente al servidor" font-family="system-ui,sans-serif">
    <defs><marker id="e5fe" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${R}"/></marker></defs>${['s1', 's2', 's3'].map(caja).join('')}${fl}</svg>`;
}
