// Dibujos planos (SVG hecho a mano, sin imágenes) del fondo de cada escena. viewBox 160×100 = la sala en % (x·1,6, y).
// Los objetos con los que se juega van encima (botones); aquí solo el decorado.
const R = '#DE0714', A = '#506C88';
const tablas = (y0, y1, paso, color) => { let s = ''; for (let y = y0; y < y1; y += paso) s += `<line x1="0" y1="${y}" x2="160" y2="${y}" stroke="${color}" stroke-width=".35"/>`; return s; };
const juntas = (y0, y1, paso) => { let s = ''; let k = 0; for (let y = y0; y < y1; y += paso, k++) for (let x = (k % 2) * 13; x < 160; x += 26) s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + paso}" stroke="#cdb48f" stroke-width=".3"/>`; return s; };

const E1 = `<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
<defs><linearGradient id="eaPared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f9"/><stop offset="1" stop-color="#e3e8ee"/></linearGradient>
<linearGradient id="eaSuelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c9a4"/><stop offset="1" stop-color="#eed9b9"/></linearGradient>
<linearGradient id="eaCielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ef"/><stop offset="1" stop-color="#d9eefa"/></linearGradient>
<radialGradient id="eaLuz" cx=".45" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="160" height="32" fill="url(#eaPared)"/><rect y="30" width="160" height="2.2" fill="#cfd6df"/>
<rect y="32" width="160" height="68" fill="url(#eaSuelo)"/>${tablas(38, 100, 6.5, '#d2b78f')}${juntas(32, 100, 6.5)}
<!-- ventana -->
<rect x="60" y="4" width="30" height="20" rx="1.5" fill="#fff"/><rect x="61.5" y="5.5" width="27" height="17" fill="url(#eaCielo)"/>
<circle cx="82" cy="10" r="3" fill="#ffe08a"/><path d="M62 20 q6-5 12-1 q5-4 13 0 v2.5 h-25z" fill="#bfe3c6"/>
<line x1="75" y1="5.5" x2="75" y2="22.5" stroke="#fff" stroke-width="1"/><line x1="61.5" y1="14" x2="88.5" y2="14" stroke="#fff" stroke-width="1"/>
<path d="M57 3 h6 q-1 10 1 22 h-7z" fill="${A}" opacity=".85"/><path d="M93 3 h-6 q1 10 -1 22 h7z" fill="${A}" opacity=".85"/><rect x="56" y="2.2" width="38" height="1.4" rx=".7" fill="#8795a6"/>
<!-- corcho -->
<rect x="27" y="5" width="22" height="15" rx="1.2" fill="#b98a5a"/><rect x="28.2" y="6.2" width="19.6" height="12.6" fill="#d9ae7e"/>
<rect x="30" y="8" width="6" height="7" fill="#fff" transform="rotate(-4 33 11)"/><rect x="38" y="7.5" width="7" height="5" fill="#fff6c9" transform="rotate(3 41 10)"/><rect x="38.5" y="13.5" width="6" height="4" fill="#e7f0fb"/>
<circle cx="33" cy="8.3" r=".8" fill="${R}"/><circle cx="41.5" cy="7.8" r=".8" fill="${A}"/><circle cx="41.5" cy="13.8" r=".8" fill="${R}"/>
<!-- estantería con libros -->
<rect x="4" y="9" width="18" height="1.4" fill="#9a7b5a"/><rect x="5" y="4.5" width="2" height="4.5" fill="${R}"/><rect x="7.4" y="5.3" width="2" height="3.7" fill="${A}"/><rect x="9.8" y="4.8" width="1.6" height="4.2" fill="#f0b429"/><rect x="12" y="6" width="5" height="3" rx=".6" fill="#7bb08a"/>
<!-- buzón de pared (enviar) -->
<rect x="101" y="10" width="10" height="9" rx="1.4" fill="${A}"/><rect x="102.5" y="12" width="7" height="1.4" rx=".7" fill="#2f4256"/><rect x="104" y="15" width="4" height="1.6" fill="#fff"/>
<!-- puerta -->
<rect x="124" y="2.5" width="22" height="29.5" rx="1" fill="#c79a6b"/><rect x="126" y="4.5" width="18" height="27.5" fill="#d8ac7c"/><rect x="128" y="7" width="14" height="9" rx=".8" fill="#cfa071"/><rect x="128" y="18.5" width="14" height="10" rx=".8" fill="#cfa071"/><circle cx="141.5" cy="18" r="1" fill="#f0c84a"/>
<rect x="122" y="31.5" width="26" height="2.4" rx="1" fill="#a8b3c0" opacity=".7"/>
<!-- alfombra -->
<ellipse cx="78" cy="72" rx="30" ry="15" fill="${A}" opacity=".22"/><ellipse cx="78" cy="72" rx="24" ry="11" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="2 1.6" opacity=".8"/>
<!-- escritorio con portátil, cajonera y silla -->
<ellipse cx="29" cy="49" rx="25" ry="3" fill="#000" opacity=".08"/>
<rect x="6" y="33" width="46" height="13" rx="1.5" fill="#f3f4f6"/><rect x="6" y="44.5" width="46" height="2.5" rx="1" fill="#c9ced6"/>
<rect x="38" y="35" width="13" height="11" rx="1" fill="#e7e9ee"/><rect x="40" y="37.2" width="9" height="2.6" rx=".8" fill="#fff" stroke="#b7bfca" stroke-width=".35"/><rect x="40" y="41.2" width="9" height="2.6" rx=".8" fill="#fff" stroke="#b7bfca" stroke-width=".35"/><rect x="43.5" y="38" width="2" height=".8" rx=".4" fill="#8795a6"/><rect x="43.5" y="42" width="2" height=".8" rx=".4" fill="#8795a6"/>
<rect x="13" y="34.2" width="17" height="10" rx="1" fill="#2f3b4a"/><rect x="14.2" y="35.4" width="14.6" height="7.6" fill="#4f86c6"/><rect x="15.5" y="36.6" width="6" height="1.2" fill="#fff" opacity=".9"/><rect x="15.5" y="38.8" width="10" height=".8" fill="#fff" opacity=".6"/><rect x="15.5" y="40.4" width="8" height=".8" fill="#fff" opacity=".6"/>
<rect x="31.5" y="40" width="4" height="3" rx=".5" fill="#fff" stroke="#c7cdd5" stroke-width=".3"/><circle cx="9" cy="37" r="1.6" fill="${R}" opacity=".85"/>
<ellipse cx="22" cy="55" rx="7" ry="4" fill="#000" opacity=".08"/><rect x="16" y="49" width="12" height="7" rx="2.5" fill="${R}"/><rect x="16.5" y="47.5" width="11" height="3" rx="1.5" fill="#b8060f"/>
<!-- planta -->
<ellipse cx="7" cy="94" rx="5" ry="1.6" fill="#000" opacity=".1"/><rect x="3.5" y="86" width="7" height="8" rx="1.2" fill="#c06c3e"/><path d="M7 86 q-6-7 -4-12 q3 5 4 12 q0-9 5-13 q1 7 -5 13 q4-6 8-5 q-2 5 -8 5z" fill="#4e9a62"/>
<!-- cama, mesilla y lámpara -->
<ellipse cx="134" cy="93" rx="24" ry="3" fill="#000" opacity=".09"/>
<rect x="112" y="44" width="44" height="48" rx="3" fill="#8c6b4f"/><rect x="114" y="46" width="40" height="44" rx="2.4" fill="#fff"/>
<rect x="116" y="48" width="17" height="9" rx="3" fill="#eef2f7" stroke="#d5dce6" stroke-width=".4"/><rect x="135" y="48" width="17" height="9" rx="3" fill="#eef2f7" stroke="#d5dce6" stroke-width=".4"/>
<path d="M114 62 h40 v25 q0 3 -3 3 h-34 q-3 0 -3-3z" fill="${R}"/><path d="M114 62 h40 v4 h-40z" fill="#f45a63"/><path d="M118 70 h32 M118 77 h32 M118 84 h32" stroke="#b8060f" stroke-width=".4" opacity=".6"/>
<rect x="100" y="40" width="10" height="9" rx="1" fill="#c79a6b"/><circle cx="105" cy="42.5" r="3.2" fill="#ffe7a3"/><circle cx="105" cy="42.5" r="1.5" fill="#f0b429"/>
<rect width="160" height="100" fill="url(#eaLuz)"/>
</svg>`;

// La ciudad (Campo de Gibraltar): calles en cruz, aceras, paso de cebra, árboles, coches y la bahía abajo.
const edif = (x, y, w, h, c, techo) => { let v = ''; for (let i = x + 2; i < x + w - 2; i += 4) for (let j = y + 3; j < y + h - 4; j += 4.5) v += `<rect x="${i}" y="${j}" width="2.2" height="2.4" rx=".3" fill="#fff" opacity=".85"/>`;
  return `<ellipse cx="${x + w / 2}" cy="${y + h + .6}" rx="${w / 2 + 1}" ry="1.4" fill="#000" opacity=".12"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${c}"/><rect x="${x - .6}" y="${y - 1.4}" width="${w + 1.2}" height="2" rx=".6" fill="${techo}"/>${v}<rect x="${x + w / 2 - 1.6}" y="${y + h - 3.6}" width="3.2" height="3.6" fill="#3b4a5a"/>`; };
const arbol = (x, y, r = 2.6) => `<ellipse cx="${x}" cy="${y + r}" rx="${r}" ry=".9" fill="#000" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="#5aa46c"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 2.2}" fill="#79bf88"/>`;
const E2 = `<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
<rect width="160" height="100" fill="#dcebd5"/>
<rect y="88" width="160" height="12" fill="#8cc3e0"/><path d="M0 90 q5-1.5 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0" stroke="#fff" stroke-width=".5" fill="none" opacity=".8"/>
<rect y="85" width="160" height="3.4" fill="#e9dcb8"/>
<rect y="42" width="160" height="12" fill="#e6e9ed"/><rect y="43.6" width="160" height="8.8" fill="#9aa3ad"/>
<rect x="72" y="0" width="16" height="85" fill="#e6e9ed"/><rect x="73.6" y="0" width="12.8" height="85" fill="#9aa3ad"/>
<path d="M0 48 H72 M88 48 H160" stroke="#fff" stroke-width=".6" stroke-dasharray="3 3"/><path d="M80 0 V42 M80 54 V85" stroke="#fff" stroke-width=".6" stroke-dasharray="3 3"/>
${[0, 1, 2, 3, 4].map((i) => `<rect x="${74 + i * 2.6}" y="38.5" width="1.4" height="3.5" fill="#fff"/><rect x="${74 + i * 2.6}" y="54.2" width="1.4" height="3.5" fill="#fff"/>`).join('')}
${edif(20, 14, 18, 16, '#c9d6e3', A)}${edif(106, 10, 16, 18, '#f1d9c4', '#c46b3c')}${edif(38, 60, 18, 15, '#dfe6d2', '#7a8f55')}
${edif(116, 60, 18, 14, '#d6dde6', '#6b7785')}${edif(133, 76, 16, 8, '#f6e7e2', R)}
${edif(52, 26, 13, 12, '#fff', R)}<rect x="53.5" y="23" width="10" height="2.4" rx=".6" fill="${R}"/>
${edif(92, 26, 11, 11, '#f7f1e3', '#b39064')}
${arbol(8, 30)}${arbol(22, 80)}${arbol(64, 66, 2.2)}${arbol(100, 70, 2.2)}${arbol(146, 30)}${arbol(104, 80)}${arbol(140, 46 - 8, 2)}
<rect x="66" y="56" width="5" height="1.2" rx=".5" fill="#9a7b5a"/><circle cx="91" cy="56.5" r="1" fill="#f0b429"/><line x1="91" y1="57" x2="91" y2="61" stroke="#6b7785" stroke-width=".5"/>
<g class="ea-coche"><rect x="0" y="44.6" width="7" height="3.2" rx="1" fill="${R}"/><rect x="1.6" y="45.1" width="3.6" height="2.2" rx=".5" fill="#ffd6d9"/></g>
<g class="ea-coche dos"><rect x="74.6" y="0" width="3.2" height="7" rx="1" fill="${A}"/><rect x="75.1" y="1.6" width="2.2" height="3.6" rx=".5" fill="#dbe6f1"/></g>
</svg>`;
export const ARTE = { E1, E2 };
