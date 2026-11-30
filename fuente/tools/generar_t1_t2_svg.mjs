// Genera los dibujos de los temas 1 (herramientas) y 2 (cables y conexiones) de EEE en img/eee/t1 y img/eee/t2.
// Dibujos propios y esquemáticos (sin fotos ni figuras del libro). Uso: node generar_t1_t2_svg.mjs
import { writeFileSync, mkdirSync } from 'fs';
const D1 = new URL('../../img/eee/t1/', import.meta.url); const D2 = new URL('../../img/eee/t2/', import.meta.url);
mkdirSync(D1, { recursive: true }); mkdirSync(D2, { recursive: true });
const ROJO = '#DE0714', AZUL = '#506C88', TINTA = '#1d1d1f', GRIS = '#8a96a3', METAL = '#c9d1d9', LATON = '#d9a441';
const F = 'font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"';
const svg = (w, h, cuerpo, alt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${alt}"><rect width="${w}" height="${h}" rx="18" fill="#fff"/>${cuerpo}</svg>\n`;
const T = (x, y, t, { s = 18, c = TINTA, w = 600, a = 'middle' } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${s}" font-weight="${w}" fill="${c}" text-anchor="${a}">${t}</text>`;
const L = (x1, y1, x2, y2, c = TINTA, w = 2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const r2 = (n) => Math.round(n * 100) / 100;
const estrella = (cx, cy, R, r, n, rot = -90) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180; const rr = i % 2 ? r : R; p.push(`${r2(cx + rr * Math.cos(a))},${r2(cy + rr * Math.sin(a))}`); } return p.join(' '); };
const poli = (cx, cy, R, n, rot = 0) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return `${r2(cx + R * Math.cos(a))},${r2(cy + R * Math.sin(a))}`; }).join(' ');

// ---------------------------------------------------------------- Tema 1 · cabezas de tornillo (8, numeradas)
// Rejilla de 4 × 2 celdas de 160 × 180: las zonas de la pregunta son x = col·25 %, y = fila·50 %, w = 25, h = 50.
const cabeza = (cx, cy, tipo) => {
  const fondo = `<circle cx="${cx}" cy="${cy}" r="52" fill="${METAL}" stroke="${GRIS}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="44" fill="#dfe5ea"/>`;
  const H = TINTA;
  const marca = {
    plano: `<rect x="${cx - 40}" y="${cy - 6}" width="80" height="12" rx="3" fill="${H}"/>`,
    phillips: `<rect x="${cx - 30}" y="${cy - 6}" width="60" height="12" rx="4" fill="${H}"/><rect x="${cx - 6}" y="${cy - 30}" width="12" height="60" rx="4" fill="${H}"/>`,
    pozidriv: `<rect x="${cx - 30}" y="${cy - 6}" width="60" height="12" rx="3" fill="${H}"/><rect x="${cx - 6}" y="${cy - 30}" width="12" height="60" rx="3" fill="${H}"/>${[45, 135, 225, 315].map((g) => { const a = g * Math.PI / 180; return L(r2(cx + 13 * Math.cos(a)), r2(cy + 13 * Math.sin(a)), r2(cx + 20 * Math.cos(a)), r2(cy + 20 * Math.sin(a)), H, 2.5); }).join('')}`,
    torx: `<polygon points="${estrella(cx, cy, 30, 17, 6)}" fill="${H}" stroke="${H}" stroke-width="6" stroke-linejoin="round"/>`,
    hexagonal: `<polygon points="${poli(cx, cy, 26, 6, 30)}" fill="${H}"/>`,
    triwing: [-90, 30, 150].map((g) => `<rect x="${cx - 6}" y="${cy - 34}" width="12" height="34" rx="4" fill="${H}" transform="rotate(${g + 90} ${cx} ${cy})"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="9" fill="${H}"/>`,
    spanner: `<circle cx="${cx - 18}" cy="${cy}" r="8" fill="${H}"/><circle cx="${cx + 18}" cy="${cy}" r="8" fill="${H}"/>`,
    torxseg: `<polygon points="${estrella(cx, cy, 30, 17, 6)}" fill="${H}" stroke="${H}" stroke-width="6" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="8" fill="${METAL}"/>`,
  }[tipo];
  return fondo + marca;
};
const CABEZAS = ['plano', 'phillips', 'pozidriv', 'torx', 'hexagonal', 'triwing', 'spanner', 'torxseg'];
export const ORDEN_CABEZAS = CABEZAS;
let cuerpo = '';
CABEZAS.forEach((t, i) => { const c = i % 4, f = Math.floor(i / 4); const cx = 80 + 160 * c, cy = 78 + 180 * f; cuerpo += cabeza(cx, cy, t) + `<circle cx="${cx}" cy="${cy + 78}" r="16" fill="${AZUL}"/>${T(cx, cy + 85, String(i + 1), { s: 18, c: '#fff', w: 800 })}`; });
writeFileSync(new URL('t1_cabezas.svg', D1), svg(640, 360, cuerpo, 'Ocho cabezas de tornillo numeradas del 1 al 8'));

// ---------------------------------------------------------------- Tema 1 · calibre (pie de rey) con nonio de 10 divisiones (0,1 mm)
// Regla fija en mm y nonio de 10 divisiones que ocupan 9 mm. Lectura = mm a la izquierda del 0 del nonio + n.º de la raya que coincide × 0,1.
function calibre(lectura) {
  const PX = 13, X0 = 40, Y = 130; const W = 640;
  let s = `<rect x="20" y="60" width="600" height="70" rx="6" fill="#eef1f4" stroke="${GRIS}" stroke-width="2"/>`;
  s += T(30, 50, 'Regla fija (mm)', { s: 14, c: AZUL, a: 'start' });
  for (let mm = 0; mm <= 44; mm++) { const x = X0 + mm * PX; const h = mm % 10 === 0 ? 34 : mm % 5 === 0 ? 24 : 15; s += L(x, Y, x, Y - h, TINTA, mm % 10 === 0 ? 2.4 : 1.4); if (mm % 10 === 0) s += T(x, Y - 40, String(mm), { s: 15, w: 700 }); }
  const x0 = X0 + lectura * PX;
  s += `<rect x="${r2(x0 - 22)}" y="${Y}" width="${r2(9 * PX + 44)}" height="58" rx="6" fill="#fff6e8" stroke="#c77700" stroke-width="2"/>`;
  for (let i = 0; i <= 10; i++) { const x = r2(x0 + i * 0.9 * PX); const h = i % 5 === 0 ? 26 : 16; s += L(x, Y, x, Y + h, i === 0 ? ROJO : TINTA, i === 0 ? 2.6 : 1.4); if (i % 5 === 0) s += T(x, Y + 44, String(i), { s: 14, c: i === 0 ? ROJO : TINTA, w: 700 }); }
  s += T(r2(x0 + 4.5 * PX), Y + 76, 'Nonio (10 divisiones)', { s: 13, c: '#c77700' });
  return svg(W, 230, s, 'Escala de un calibre con su nonio');
}
const CAL = { t1_calibre_a: 12.4, t1_calibre_b: 23.7, t1_calibre_c: 8.2 };
for (const [n, v] of Object.entries(CAL)) writeFileSync(new URL(n + '.svg', D1), calibre(v));

// ---------------------------------------------------------------- Tema 1 · micrómetro (paso 0,5 mm; tambor de 50 divisiones = 0,01 mm)
// Tambor fijo: rayas de mm arriba y de medio mm abajo. Lectura = lo que se ve en el tambor fijo + raya del tambor giratorio × 0,01.
function micrometro(fijo, giro) {
  const PX = 34, X0 = 60, Y = 120; let s = '';
  const borde = X0 + fijo * PX + 10; // borde del tambor giratorio (un poco después de la última raya visible)
  s += `<rect x="30" y="${Y - 34}" width="${borde - 30}" height="68" fill="#eef1f4" stroke="${GRIS}" stroke-width="2"/>`;
  s += L(30, Y, borde, Y, TINTA, 2);
  for (let k = 0; k * 0.5 <= fijo; k++) { const x = X0 + k * 0.5 * PX; if (k % 2 === 0) { s += L(x, Y, x, Y - 18, TINTA, 2); s += T(x, Y - 24, String(k / 2), { s: 14, w: 700 }); } else s += L(x, Y, x, Y + 14, TINTA, 2); }
  s += T(40, Y - 44, 'Tambor fijo', { s: 13, c: AZUL, a: 'start' });
  s += `<rect x="${borde}" y="${Y - 70}" width="150" height="140" rx="10" fill="#fff6e8" stroke="#c77700" stroke-width="2"/>`;
  const PG = 11; // px por división del tambor giratorio
  for (let d = -5; d <= 5; d++) { const v = (giro + d + 50) % 50; const y = Y - d * PG; s += L(borde, y, borde + (v % 5 === 0 ? 30 : 18), y, d === 0 ? ROJO : TINTA, d === 0 ? 2.4 : 1.4); if (v % 5 === 0) s += T(borde + 40, y + 5, String(v), { s: 14, w: 700, a: 'start' }); }
  s += T(borde + 75, Y + 92, 'Tambor giratorio', { s: 13, c: '#c77700' });
  return svg(Math.max(520, borde + 180), 240, s, 'Escalas de un micrómetro');
}
const MIC = { t1_micro_a: [5.5, 28], t1_micro_b: [7, 15], t1_micro_c: [3.5, 42] };
for (const [n, [f, g]] of Object.entries(MIC)) writeFileSync(new URL(n + '.svg', D1), micrometro(f, g));

// ---------------------------------------------------------------- Tema 2 · terminales (5, numerados)
// Rejilla de 5 celdas de 128 × 300: zonas x = col·20 %, w = 20, y = 0, h = 100.
const term = (cx, tipo) => {
  const cable = `<rect x="${cx - 7}" y="250" width="14" height="40" fill="${AZUL}"/><rect x="${cx - 4}" y="236" width="8" height="18" fill="${LATON}"/>`;
  const funda = `<rect x="${cx - 14}" y="186" width="28" height="54" rx="6" fill="${ROJO}"/>`;
  const p = {
    puntera: `<rect x="${cx - 6}" y="100" width="12" height="90" rx="2" fill="${METAL}" stroke="${GRIS}"/>${funda}`,
    ojal: `<circle cx="${cx}" cy="110" r="28" fill="${METAL}" stroke="${GRIS}" stroke-width="2"/><circle cx="${cx}" cy="110" r="12" fill="#fff" stroke="${GRIS}"/><rect x="${cx - 9}" y="136" width="18" height="54" fill="${METAL}" stroke="${GRIS}"/>${funda}`,
    horquilla: `<path d="M${cx - 26} 84 h18 v40 a8 8 0 0 0 16 0 v-40 h18 v44 a26 26 0 0 1 -52 0 z" fill="${METAL}" stroke="${GRIS}" stroke-width="2"/><rect x="${cx - 9}" y="150" width="18" height="40" fill="${METAL}" stroke="${GRIS}"/>${funda}`,
    faston: `<rect x="${cx - 16}" y="96" width="32" height="70" rx="5" fill="${METAL}" stroke="${GRIS}" stroke-width="2"/><rect x="${cx - 10}" y="100" width="20" height="56" rx="3" fill="#dfe5ea"/><rect x="${cx - 9}" y="164" width="18" height="26" fill="${METAL}" stroke="${GRIS}"/>${funda}`,
    pin: `<rect x="${cx - 3}" y="80" width="6" height="110" rx="3" fill="${METAL}" stroke="${GRIS}"/>${funda}`,
  }[tipo];
  return p + cable;
};
const TERM = ['puntera', 'ojal', 'horquilla', 'faston', 'pin'];
cuerpo = ''; TERM.forEach((t, i) => { const cx = 64 + 128 * i; cuerpo += term(cx, t) + `<circle cx="${cx}" cy="40" r="16" fill="${AZUL}"/>${T(cx, 47, String(i + 1), { s: 18, c: '#fff', w: 800 })}`; });
writeFileSync(new URL('t2_terminales.svg', D2), svg(640, 300, cuerpo, 'Cinco terminales de cable numerados del 1 al 5'));
console.log('ok');
