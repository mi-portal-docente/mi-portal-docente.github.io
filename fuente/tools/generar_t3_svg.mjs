// Genera los dibujos del Tema 3 (ley de Ohm) de EEE en img/eee/t3/. Dibujos propios (sin copyright de terceros).
// Uso: node generar_t3_svg.mjs
import { writeFileSync, mkdirSync } from 'fs';
const DIR = new URL('../../img/eee/t3/', import.meta.url);
mkdirSync(DIR, { recursive: true });
const ROJO = '#DE0714', AZUL = '#506C88', TINTA = '#1d1d1f', VERDE = '#1f8a4c', AMBAR = '#c77700';
const F = 'font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"';
const svg = (w, h, cuerpo, alt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${alt}"><rect width="${w}" height="${h}" rx="18" fill="#fff"/>${cuerpo}</svg>\n`;
const T = (x, y, t, { s = 18, c = TINTA, w = 600, a = 'middle' } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${s}" font-weight="${w}" fill="${c}" text-anchor="${a}">${t}</text>`;
const L = (x1, y1, x2, y2, c = AZUL, w = 4) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
// Pila vertical en (x, y): placa larga (+) arriba y corta (−) abajo
const pila = (x, y, etq) => `<rect x="${x - 26}" y="${y - 22}" width="52" height="44" fill="#fff"/>${L(x - 22, y - 8, x + 22, y - 8, TINTA, 4)}${L(x - 11, y + 8, x + 11, y + 8, TINTA, 7)}${T(x + 30, y - 12, '+', { s: 18, c: ROJO, a: 'start' })}${T(x + 30, y + 22, '−', { s: 18, a: 'start' })}${etq ? T(x - 34, y + 7, etq, { s: 20, c: AZUL, a: 'end', w: 700 }) : ''}`;
// Resistencia (rectángulo IEC) horizontal centrada en (x, y)
const resH = (x, y, etq, c = AMBAR) => `<rect x="${x - 36}" y="${y - 13}" width="72" height="26" rx="4" fill="#fff6e8" stroke="${c}" stroke-width="4"/>${etq ? T(x, y - 24, etq, { s: 20, c, w: 700 }) : ''}`;
const resV = (x, y, etq, c = AMBAR) => `<rect x="${x - 13}" y="${y - 36}" width="26" height="72" rx="4" fill="#fff6e8" stroke="${c}" stroke-width="4"/>${etq ? T(x + 24, y + 7, etq, { s: 20, c, w: 700, a: 'start' }) : ''}`;
const bombilla = (x, y, r = 22, luz = 0) => `${luz ? `<circle cx="${x}" cy="${y}" r="${r + 10 + luz * 10}" fill="#ffd24a" opacity="${0.25 + luz * 0.2}"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="${luz ? '#fff2b3' : '#fff'}" stroke="${TINTA}" stroke-width="4"/>${L(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, TINTA, 3)}${L(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7, TINTA, 3)}`;
const flecha = (x, y, dir = 'r', etq = 'I') => { const p = { r: `${x - 14},${y - 9} ${x + 6},${y} ${x - 14},${y + 9}`, l: `${x + 14},${y - 9} ${x - 6},${y} ${x + 14},${y + 9}`, d: `${x - 9},${y - 14} ${x},${y + 6} ${x + 9},${y - 14}`, u: `${x - 9},${y + 14} ${x},${y - 6} ${x + 9},${y + 14}` }[dir];
  return `<polygon points="${p}" fill="${ROJO}"/>${etq ? T(dir === 'd' || dir === 'u' ? x + 26 : x, dir === 'd' || dir === 'u' ? y + 6 : y - 16, etq, { s: 20, c: ROJO, w: 700 }) : ''}`; };
const medidor = (x, y, letra, c) => `<circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="${c}" stroke-width="4"/>${T(x, y + 8, letra, { s: 22, c, w: 800 })}`;
const caja = (x, y, w, h, t, c = AZUL) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" opacity=".1"/>${T(x + w / 2, y + h / 2 + 7, t, { s: 19, c, w: 700 })}`;
const out = {};

// 1 · Circuito básico: pila, resistencia, corriente
out['t3_circuito_basico.svg'] = svg(520, 300, `${L(120, 70, 400, 70)}${L(400, 70, 400, 230)}${L(400, 230, 120, 230)}${L(120, 230, 120, 70)}${pila(120, 150, 'V')}${resV(400, 150, 'R')}${flecha(260, 70, 'r', 'I')}${flecha(260, 230, 'l', '')}
  ${T(260, 280, 'La pila da la tensión (V), la resistencia (R) frena y circula la intensidad (I)', { s: 15, c: AZUL, w: 500 })}`, 'Circuito con una pila V, una resistencia R y la corriente I');

// 2 · Triángulo de la ley de Ohm
out['t3_triangulo.svg'] = svg(520, 370, `<polygon points="260,30 470,290 50,290" fill="#fdeced" stroke="${ROJO}" stroke-width="5" stroke-linejoin="round"/>${L(140, 180, 380, 180, ROJO, 5)}${L(260, 180, 260, 290, ROJO, 5)}
  ${T(260, 150, 'V', { s: 64, c: ROJO, w: 800 })}${T(195, 262, 'I', { s: 58, c: AZUL, w: 800 })}${T(325, 262, 'R', { s: 58, c: AMBAR, w: 800 })}${T(260, 250, '×', { s: 36, c: TINTA })}
  ${T(260, 322, 'Tapa con el dedo la letra que buscas:', { s: 16, c: AZUL, w: 500 })}${T(95, 352, 'V = I × R', { s: 19, c: ROJO, w: 700 })}${T(260, 352, 'I = V ÷ R', { s: 19, c: AZUL, w: 700 })}${T(425, 352, 'R = V ÷ I', { s: 19, c: AMBAR, w: 700 })}`, 'Triángulo de la ley de Ohm: V arriba, I y R abajo');

// 3 · Unidades e instrumentos
out['t3_magnitudes.svg'] = svg(600, 260, `${[['Tensión', 'V', 'voltio (V)', 'voltímetro', ROJO], ['Intensidad', 'I', 'amperio (A)', 'amperímetro', AZUL], ['Resistencia', 'R', 'ohmio (Ω)', 'óhmetro', AMBAR]].map(([n, l, u, ins, c], i) => { const x = 20 + i * 190; return `<rect x="${x}" y="20" width="180" height="220" rx="16" fill="${c}" opacity=".09"/>${T(x + 90, 80, l, { s: 56, c, w: 800 })}${T(x + 90, 125, n, { s: 21, w: 700 })}${T(x + 90, 165, u, { s: 18, c, w: 600 })}${T(x + 90, 205, 'se mide con el', { s: 14, c: AZUL, w: 500 })}${T(x + 90, 226, ins, { s: 16, w: 700 })}`; }).join('')}`, 'Tensión en voltios, intensidad en amperios y resistencia en ohmios');

// 4 · Gráfica V–I con dos resistencias
const gx = (v) => 80 + v * 36, gy = (i) => 300 - i * 80; // V 0..12, I 0..3
let rej = ''; for (let v = 0; v <= 12; v += 2) rej += `${L(gx(v), gy(0), gx(v), gy(3), '#e3e6ea', 1.5)}${T(gx(v), 326, String(v), { s: 14, c: AZUL, w: 500 })}`;
for (let i = 0; i <= 3; i += 0.5) rej += `${L(gx(0), gy(i), gx(12), gy(i), '#e3e6ea', 1.5)}${Number.isInteger(i) ? T(66, gy(i) + 5, String(i), { s: 14, c: AZUL, w: 500, a: 'end' }) : ''}`;
out['t3_grafica_vi.svg'] = svg(620, 370, `${rej}${L(gx(0), gy(0), gx(12.3), gy(0), TINTA, 3)}${L(gx(0), gy(0), gx(0), gy(3.2), TINTA, 3)}${T(gx(12.3) + 10, gy(0) + 5, 'V (voltios)', { s: 15, a: 'start' })}${T(gx(0), gy(3.2) - 10, 'I (amperios)', { s: 15 })}
  ${L(gx(0), gy(0), gx(12), gy(3), ROJO, 5)}${T(gx(12) + 8, gy(3) + 6, 'A', { s: 24, c: ROJO, w: 800, a: 'start' })}
  ${L(gx(0), gy(0), gx(12), gy(1), AZUL, 5)}${T(gx(12) + 8, gy(1) + 6, 'B', { s: 24, c: AZUL, w: 800, a: 'start' })}
  <circle cx="${gx(8)}" cy="${gy(2)}" r="7" fill="${ROJO}"/><circle cx="${gx(6)}" cy="${gy(0.5)}" r="7" fill="${AZUL}"/>`, 'Gráfica tensión-intensidad de dos resistencias A y B');

// 5 · Ejercicios resueltos y de práctica con números
const circ = (V, R, I, extra = '') => svg(520, 290, `${L(120, 70, 400, 70)}${L(400, 70, 400, 230)}${L(400, 230, 120, 230)}${L(120, 230, 120, 70)}${pila(120, 150, V)}${resV(400, 150, R)}${flecha(260, 70, 'r', I)}${extra}`, `Circuito: tensión ${V}, resistencia ${R}, intensidad ${I}`);
out['t3_ej_i.svg'] = circ('12 V', '6 Ω', 'I = ?');
out['t3_ej_v.svg'] = circ('V = ?', '10 Ω', '2 A');
out['t3_ej_r.svg'] = circ('230 V', 'R = ?', '2 A');
out['t3_ej_i2.svg'] = circ('9 V', '3 Ω', 'I = ?');
out['t3_ej_v2.svg'] = circ('V = ?', '24 Ω', '0,5 A');
out['t3_ej_r2.svg'] = circ('12 V', 'R = ?', '3 A');
out['t3_generico.svg'] = circ('V', 'R', 'I');

// 6 · Brillo de la bombilla según la resistencia (misma pila)
const mini = (ox, R, luz, letra) => `${L(ox + 40, 70, ox + 220, 70)}${L(ox + 220, 70, ox + 220, 230)}${L(ox + 220, 230, ox + 40, 230)}${L(ox + 40, 230, ox + 40, 70)}${pila(ox + 40, 150, '')}${T(ox + 8, 157, '9 V', { s: 16, c: AZUL, w: 700, a: 'end' })}${resH(ox + 130, 70, R)}${bombilla(ox + 220, 150, 20, luz)}${T(ox + 130, 275, letra, { s: 22, w: 800 })}`;
out['t3_brillo.svg'] = svg(560, 300, `${mini(30, '10 Ω', 2, 'Circuito A')}${mini(300, '100 Ω', 0, 'Circuito B')}`, 'Dos circuitos con la misma pila de 9 V: A con 10 ohmios y B con 100 ohmios');

// 7 · Serie y paralelo
out['t3_serie.svg'] = svg(560, 280, `${L(100, 70, 460, 70)}${L(460, 70, 460, 220)}${L(460, 220, 100, 220)}${L(100, 220, 100, 70)}${pila(100, 145, '12 V')}${resH(220, 70, 'R1 = 2 Ω')}${resH(360, 70, 'R2 = 4 Ω')}${flecha(460, 150, 'd', 'I')}
  ${T(280, 262, 'En serie: un solo camino. La corriente es la misma en las dos', { s: 15, c: AZUL, w: 500 })}`, 'Dos resistencias en serie de 2 y 4 ohmios con una pila de 12 voltios');
out['t3_paralelo.svg'] = svg(560, 300, `${L(100, 60, 440, 60)}${L(100, 240, 440, 240)}${L(100, 60, 100, 240)}${pila(100, 150, '12 V')}${L(300, 60, 300, 240)}${L(440, 60, 440, 240)}${resV(300, 150, 'R1 = 6 Ω')}${resV(440, 150, 'R2 = 6 Ω')}
  <circle cx="300" cy="60" r="6" fill="${AZUL}"/><circle cx="300" cy="240" r="6" fill="${AZUL}"/>${T(280, 285, 'En paralelo: varios caminos. La tensión es la misma en las dos', { s: 15, c: AZUL, w: 500 })}`, 'Dos resistencias en paralelo de 6 ohmios con una pila de 12 voltios');

// 8 · Cómo se conecta el polímetro: A en serie, V en paralelo
const med = (ox, tipo, letra) => { const base = `${L(ox + 40, 70, ox + 230, 70)}${L(ox + 230, 70, ox + 230, 230)}${L(ox + 230, 230, ox + 40, 230)}${L(ox + 40, 230, ox + 40, 70)}${pila(ox + 40, 150, '')}${resV(ox + 230, 150, '')}`;
  const m = tipo === 'A-serie' ? `<rect x="${ox + 110}" y="55" width="50" height="30" fill="#fff"/>${medidor(ox + 135, 70, 'A', AZUL)}`
    : tipo === 'V-paralelo' ? `${L(ox + 230, 95, ox + 285, 95, ROJO, 3)}${L(ox + 230, 205, ox + 285, 205, ROJO, 3)}${L(ox + 285, 95, ox + 285, 205, ROJO, 3)}<rect x="${ox + 262}" y="130" width="46" height="40" fill="#fff"/>${medidor(ox + 285, 150, 'V', ROJO)}`
    : tipo === 'A-paralelo' ? `${L(ox + 230, 95, ox + 285, 95, AZUL, 3)}${L(ox + 230, 205, ox + 285, 205, AZUL, 3)}${L(ox + 285, 95, ox + 285, 205, AZUL, 3)}<rect x="${ox + 262}" y="130" width="46" height="40" fill="#fff"/>${medidor(ox + 285, 150, 'A', AZUL)}`
    : `<rect x="${ox + 110}" y="55" width="50" height="30" fill="#fff"/>${medidor(ox + 135, 70, 'V', ROJO)}`;
  return base + m + T(ox + 150, 280, letra, { s: 22, w: 800 }); };
out['t3_medir.svg'] = svg(640, 300, `${med(0, 'A-serie', 'A')}${med(320, 'A-paralelo', 'B')}`, 'Dos formas de conectar un amperímetro: A en serie y B en paralelo');
out['t3_medir_v.svg'] = svg(640, 300, `${med(0, 'V-serie', 'A')}${med(320, 'V-paralelo', 'B')}`, 'Dos formas de conectar un voltímetro: A en serie y B en paralelo');

// 9 · Selector del polímetro (para pulsar la posición correcta). Zonas en % (5 casillas iguales).
const pos = [['V⎓', 'Tensión continua'], ['V~', 'Tensión alterna'], ['A', 'Intensidad'], ['Ω', 'Resistencia'], ['•)))', 'Continuidad']];
out['t3_selector.svg'] = svg(600, 220, `<rect x="10" y="10" width="580" height="200" rx="20" fill="#2b2f36"/>${T(300, 48, 'POLÍMETRO · elige la posición', { s: 18, c: '#fff', w: 700 })}${pos.map(([s, n], i) => { const x = 22 + i * 112; return `<rect x="${x}" y="70" width="100" height="120" rx="14" fill="#3a404a" stroke="#ffd24a" stroke-width="2"/>${T(x + 50, 132, s, { s: 30, c: '#ffd24a', w: 800 })}${T(x + 50, 170, n, { s: 12, c: '#fff', w: 500 })}`; }).join('')}`, 'Selector del polímetro con 5 posiciones: tensión continua, tensión alterna, intensidad, resistencia y continuidad');

for (const [n, s] of Object.entries(out)) writeFileSync(new URL(n, DIR), s);
console.log(Object.keys(out).length, 'dibujos en img/eee/t3/');
