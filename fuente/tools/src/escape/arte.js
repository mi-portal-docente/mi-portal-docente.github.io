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
${edif(119, 56, 18, 11, '#d6dde6', '#6b7785')}${edif(90, 75, 16, 9, '#f6e7e2', R)}
${edif(52, 26, 13, 12, '#fff', R)}<rect x="53.5" y="23" width="10" height="2.4" rx=".6" fill="${R}"/>
${edif(92, 26, 11, 11, '#f7f1e3', '#b39064')}
${arbol(8, 30)}${arbol(22, 80)}${arbol(64, 66, 2.2)}${arbol(140, 78, 2.2)}${arbol(146, 30)}${arbol(150, 70)}${arbol(140, 46 - 8, 2)}
<rect x="66" y="56" width="5" height="1.2" rx=".5" fill="#9a7b5a"/><circle cx="91" cy="56.5" r="1" fill="#f0b429"/><line x1="91" y1="57" x2="91" y2="61" stroke="#6b7785" stroke-width=".5"/>
<g class="ea-coche"><rect x="0" y="44.6" width="7" height="3.2" rx="1" fill="${R}"/><rect x="1.6" y="45.1" width="3.6" height="2.2" rx=".5" fill="#ffd6d9"/></g>
<g class="ea-coche dos"><rect x="74.6" y="0" width="3.2" height="7" rx="1" fill="${A}"/><rect x="75.1" y="1.6" width="2.2" height="3.6" rx=".5" fill="#dbe6f1"/></g>
</svg>`;
export const ARTE = { E1, E2 };

// ---------------------------------------------------------------- piezas comunes
const sombra = (x, y, rx, ry = 1.6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity=".1"/>`;
const persona = (x, y, camisa, extra = '') => `${sombra(x, y + 7.5, 5, 1.4)}<rect x="${x - 4}" y="${y}" width="8" height="8" rx="3.4" fill="${camisa}"/><circle cx="${x}" cy="${y - 2.6}" r="3.4" fill="#f2c9a0"/><path d="M${x - 3.4} ${y - 3} q.4-3.6 3.4-3.6 q3 0 3.4 3.6 q-1.5-1.8 -3.4-1.8 q-2 0 -3.4 1.8z" fill="#3b2a20"/>${extra}`;
const puertaPared = (x, y = 2.5, w = 14, h = 20) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".8" fill="#c79a6b"/><rect x="${x + 1.4}" y="${y + 1.4}" width="${w - 2.8}" height="${h - 1.4}" fill="#d8ac7c"/><circle cx="${x + w - 3}" cy="${y + h / 2 + 1}" r=".8" fill="#f0c84a"/>`;
const pared = (h, c1, c2, id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="160" height="${h}" fill="url(#${id})"/><rect y="${h - 1.6}" width="160" height="1.8" fill="#c3cbd5"/>`;

// ---------------------------------------------------------------- E3 · el taller con 6 peligros (y 3 cosas que están bien)
const regleta = (x, y, n = 4) => `<rect x="${x}" y="${y}" width="${n * 2.6 + 1.4}" height="3" rx=".8" fill="#f4f5f7" stroke="#aab4bf" stroke-width=".35"/>${Array.from({ length: n }, (_, i) => `<circle cx="${x + 2 + i * 2.6}" cy="${y + 1.5}" r=".7" fill="#6b7785"/>`).join('')}<rect x="${x - 1.2}" y="${y + .9}" width="1.4" height="1.2" fill="${R}"/>`;
const E3 = `<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">${pared(22, '#e9edf2', '#d9dfe6', 'e3p')}
<rect y="22" width="160" height="78" fill="#d7dbe0"/>${tablas(30, 100, 9, '#c9ced5')}
<path d="M0 42 H160 M0 62 H160" stroke="#f0b429" stroke-width="1.1" stroke-dasharray="4 2.4"/>
<rect x="0" y="42.6" width="160" height="18.8" fill="#e4e7eb" opacity=".6"/>
<!-- botiquín (bien) --><rect x="9" y="7" width="8" height="7" rx="1" fill="#fff" stroke="#1d7a46" stroke-width=".6"/><path d="M13 8.6v3.8M11.1 10.5h3.8" stroke="#1d7a46" stroke-width="1.3"/>
<!-- cartel de señales --><rect x="73" y="3" width="20" height="14" rx="1" fill="#fff" stroke="#b9c2cd" stroke-width=".5"/><path d="M77 13 l3-6 l3 6z" fill="#f0b429"/><circle cx="87" cy="8.6" r="2.2" fill="none" stroke="${R}" stroke-width=".9"/><circle cx="87" cy="13.6" r="1.6" fill="#2d6cdf"/><rect x="76" y="14.4" width="3" height="1.8" fill="#1d7a46"/>
${puertaPared(140)}
<!-- banco de soldar con técnico sin gafas (p6) -->${sombra(58, 33.5, 20)}<rect x="40" y="22" width="36" height="9" rx="1" fill="#8c6b4f"/><rect x="40" y="22" width="36" height="2" fill="#a5825f"/>
<rect x="50" y="24" width="8" height="4.5" rx=".6" fill="#2f7d4f"/><path d="M52 25.5h4M52 27h3" stroke="#f0c84a" stroke-width=".4"/><path d="M58.5 26.6 l3.5 -1.6" stroke="#6b7785" stroke-width=".9" stroke-linecap="round"/><circle cx="58.2" cy="26.8" r=".9" fill="#ffd34d"/><circle cx="57.4" cy="25.6" r=".4" fill="#ff8a00"/><circle cx="59.3" cy="25.7" r=".35" fill="#ff8a00"/>
${persona(63, 31, A)}<circle cx="61.8" cy="28.2" r=".45" fill="#2b2b2b"/><circle cx="64.2" cy="28.2" r=".45" fill="#2b2b2b"/>
<!-- extintor tapado por cajas (p4) -->${sombra(137, 37, 10)}<rect x="134" y="22" width="4.4" height="13" rx="2" fill="${R}"/><rect x="135" y="20.6" width="2.4" height="2" fill="#333"/>
<rect x="129" y="27" width="9" height="8" fill="#c99a63" stroke="#a87a45" stroke-width=".3"/><rect x="136.5" y="25" width="9" height="10" fill="#d6aa72" stroke="#a87a45" stroke-width=".3"/><rect x="131" y="21.5" width="8" height="5.5" fill="#d6aa72" stroke="#a87a45" stroke-width=".3"/><path d="M129 30h9M136.5 29h9" stroke="#a87a45" stroke-width=".3"/>
<!-- estantería ordenada (bien) -->${sombra(148, 77.5, 9)}<rect x="140" y="56" width="16" height="21" rx=".8" fill="#9aa5b1"/><rect x="141" y="57" width="14" height="5.6" fill="#eef1f4"/><rect x="141" y="64" width="14" height="5.6" fill="#eef1f4"/><rect x="141" y="71" width="14" height="5" fill="#eef1f4"/>
<rect x="142" y="58.2" width="3" height="3.6" fill="${R}"/><rect x="146" y="58.8" width="4" height="3" fill="#f0b429"/><rect x="142" y="65.4" width="5" height="3" fill="${A}"/><rect x="149" y="65" width="4" height="3.6" fill="#6b7785"/>
<!-- regleta con cable pelado (p1) --><path d="M6 64 q6 -4 10 0 t8 1" stroke="#1f2933" stroke-width=".9" fill="none"/>${regleta(22, 63)}<path d="M15.5 63.2 l1.2 -1.4 l.6 1.6 l1-1.2" stroke="#ff8a00" stroke-width=".7" fill="none"/>
<!-- regletas encadenadas (p2) -->${regleta(34, 77)}${regleta(47, 79, 3)}<path d="M45.8 78.4 q.8 1 1.6 1.6 M56 80.5 q3 2 6 0" stroke="#1f2933" stroke-width=".7" fill="none"/><rect x="60" y="79" width="3" height="2.4" fill="#6b7785"/>
<!-- caja en mitad del pasillo (p3) -->${sombra(80, 57, 6, 1.2)}<rect x="75" y="47" width="10" height="9" fill="#c99a63" stroke="#a87a45" stroke-width=".4"/><path d="M75 50.5h10M80 47v3.5" stroke="#a87a45" stroke-width=".4"/>
<!-- puesto con pantalla baja y taburete sin respaldo (p5) -->${sombra(106, 75, 13)}<rect x="94" y="64" width="24" height="9" rx="1" fill="#f3f4f6" stroke="#c9ced6" stroke-width=".4"/><rect x="101" y="68" width="9" height="4.4" rx=".5" fill="#2f3b4a"/><rect x="101.8" y="68.7" width="7.4" height="3" fill="#4f86c6"/><circle cx="106" cy="79" r="3" fill="#506C88"/><circle cx="106" cy="79" r="1.6" fill="#6f8ba6"/>
<!-- papelera (bien) --><g transform="translate(7.6 3)">${sombra(118, 89.5, 3, .9)}<path d="M115.6 83.5 h4.8 l-.6 6 h-3.6z" fill="#8795a6"/><rect x="115.2" y="82.8" width="5.6" height="1" rx=".4" fill="#6b7785"/></g>
<!-- jefe y parte de mejora -->${persona(16, 84, '#f0b429', `<path d="M12.4 81 q3.6 -4.2 7.2 0z" fill="#f0b429"/><rect x="12" y="80.6" width="8" height="1" rx=".4" fill="#d19a14"/>`)}
${sombra(147, 93, 6, 1)}<rect x="141" y="86" width="12" height="7" rx=".8" fill="#8c6b4f"/><rect x="144" y="83" width="6" height="7.5" rx=".5" fill="#fff" stroke="#b9c2cd" stroke-width=".3"/><path d="M145 85.4h4M145 87h4M145 88.6h3" stroke="#9aa5b1" stroke-width=".35"/>
</svg>`;

// ---------------------------------------------------------------- E4 · la oficina del jefe de turno
const E4 = `<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">${pared(24, '#f6f1ea', '#e9e1d5', 'e4p')}
<rect y="24" width="160" height="76" fill="#ebe3d6"/>${tablas(30, 100, 7, '#ddd2c1')}${juntas(24, 100, 7)}
<!-- pizarra con el cuadrante --><rect x="16" y="3.5" width="32" height="18" rx="1" fill="#fff" stroke="#9aa5b1" stroke-width=".7"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${18.5 + i * 5.6}" y="7" width="4.6" height="5" fill="${i % 2 ? '#e8eef5' : '#fde8ea'}"/><rect x="${18.5 + i * 5.6}" y="13" width="4.6" height="5" fill="#eef2f6"/>`).join('')}<rect x="20" y="21.4" width="24" height="1" fill="#9aa5b1"/>
<!-- ventana y reloj --><rect x="62" y="4" width="30" height="15" rx="1" fill="#fff"/><rect x="63.4" y="5.4" width="27.2" height="12.2" fill="#cfe7f6"/><line x1="77" y1="5.4" x2="77" y2="17.6" stroke="#fff"/>
<circle cx="108" cy="10" r="5" fill="#fff" stroke="#6b7785" stroke-width=".6"/><path d="M108 7v3l2 1.4" stroke="#1f2933" stroke-width=".6" fill="none"/>${puertaPared(140, 3, 14, 21)}
<!-- teléfono en la mesita -->${sombra(128, 36, 9, 1.2)}<rect x="120" y="27" width="16" height="8" rx="1" fill="#c79a6b"/><rect x="124" y="28.4" width="7" height="4.6" rx="1" fill="#2f3b4a"/><rect x="124.6" y="27.6" width="5.8" height="1.6" rx=".8" fill="${R}"/>
<!-- archivador -->${sombra(19, 67, 9)}<rect x="12" y="44" width="14" height="22" rx="1" fill="#9aa5b1"/>${[0, 1, 2].map((i) => `<rect x="13.2" y="${45.4 + i * 6.8}" width="11.6" height="6" rx=".5" fill="#b7c0ca"/><rect x="17" y="${47.6 + i * 6.8}" width="4" height="1" rx=".5" fill="#6b7785"/>`).join('')}
<!-- escritorio con el ordenador -->${sombra(64, 49.5, 18)}<rect x="46" y="36" width="36" height="12" rx="1.2" fill="#f3f4f6" stroke="#c9ced6" stroke-width=".4"/><rect x="56" y="33" width="14" height="9" rx="1" fill="#2f3b4a"/><rect x="57" y="34" width="12" height="7" fill="#4f86c6"/>${[0, 1, 2, 3].map((i) => `<rect x="${57.8 + i * 2.8}" y="35" width="2.2" height="2.4" fill="#fff" opacity=".85"/><rect x="${57.8 + i * 2.8}" y="38" width="2.2" height="2.4" fill="#fff" opacity=".6"/>`).join('')}<rect x="60" y="43" width="7" height="2" rx=".4" fill="#c9ced6"/><rect x="58" y="50" width="10" height="6" rx="2.4" fill="${A}"/>
<!-- mesa con la factura -->${sombra(103, 63.5, 13)}<rect x="91" y="52" width="24" height="10" rx="1" fill="#c79a6b"/><rect x="95" y="50" width="9" height="11" rx=".4" fill="#fff" stroke="#b9c2cd" stroke-width=".3" transform="rotate(-6 99 55)"/><path d="M96.5 52.6h6M96.5 54.4h6M96.5 56.2h6M96.5 58.4h4" stroke="#9aa5b1" stroke-width=".35" transform="rotate(-6 99 55)"/><rect x="106" y="53.6" width="5" height="6.4" rx=".6" fill="#2f3b4a"/><rect x="106.8" y="54.4" width="3.4" height="1.4" fill="#cfe7f6"/>
<!-- jefe de turno -->${persona(141, 66, '#2f3b4a', `<path d="M141 66 l-.9 4 l.9 1 l.9 -1z" fill="${R}"/>`)}
<!-- planta y alfombra --><ellipse cx="70" cy="80" rx="26" ry="9" fill="${A}" opacity=".16"/>${sombra(154, 95, 4, 1)}<rect x="151" y="88" width="6" height="7" rx="1" fill="#c06c3e"/><path d="M154 88 q-5-6 -3-10 q2 4 3 10 q0-7 4-10 q1 6 -4 10z" fill="#4e9a62"/>
</svg>`;

// ---------------------------------------------------------------- E5 · el local de tu empresa (se amuebla con cada paso aprobado)
const hueco = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" fill="#fff" opacity=".35" stroke="#9aa5b1" stroke-width=".5" stroke-dasharray="2 1.4"/>`;
const MUEB = {
  nombre_logo: [hueco(34, 4, 28, 12), `<rect x="34" y="4" width="28" height="12" rx="1.6" fill="${R}"/><rect x="35.2" y="5.2" width="25.6" height="9.6" rx="1" fill="none" stroke="#fff" stroke-width=".4" opacity=".6"/>`],
  producto: [hueco(30, 34, 30, 12), `${sombra(45, 47, 16)}<rect x="30" y="34" width="30" height="12" rx="1.2" fill="#f3f4f6" stroke="#c9ced6" stroke-width=".4"/><rect x="30" y="34" width="30" height="3" fill="${A}"/><rect x="35" y="38.5" width="6" height="5" rx=".6" fill="#2f3b4a"/><rect x="44" y="39" width="5" height="4.4" rx=".6" fill="#f0b429"/><rect x="51.5" y="38.5" width="5" height="5" rx="2.5" fill="${R}"/>`],
  ventajas: [hueco(100, 33, 30, 14), `${sombra(115, 48, 16)}<ellipse cx="115" cy="40" rx="13" ry="6" fill="#c79a6b"/>${[[103, 40], [127, 40], [115, 32.5], [115, 47.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${A}"/>`).join('')}<rect x="110" y="38.5" width="5" height="3" fill="#fff" transform="rotate(-8 112 40)"/>`],
  organizacion: [hueco(30, 52, 36, 15), `${sombra(48, 67.5, 19)}${[0, 1, 2].map((i) => `<rect x="${31 + i * 12}" y="53" width="10" height="7" rx=".8" fill="#f3f4f6" stroke="#c9ced6" stroke-width=".35"/><rect x="${33 + i * 12}" y="54" width="6" height="3.6" rx=".4" fill="#2f3b4a"/><circle cx="${36 + i * 12}" cy="63.5" r="2.2" fill="${R}"/>`).join('')}`],
  tecnologia_ods: [hueco(98, 51, 26, 17), `${sombra(110, 68.5, 13)}<rect x="100" y="51" width="9" height="16" rx="1" fill="#2f3b4a"/>${[0, 1, 2, 3].map((i) => `<rect x="101.4" y="${53 + i * 3.4}" width="6.2" height="2" rx=".4" fill="#4f5d6e"/><circle cx="106.4" cy="${54 + i * 3.4}" r=".45" fill="#3ddc84"/>`).join('')}<rect x="114" y="60" width="7" height="7" rx="1" fill="#c06c3e"/><path d="M117.5 60 q-5-6 -3-10 q2 4 3 10 q0-7 4-10 q1 6 -4 10z" fill="#4e9a62"/>`],
};
const E5 = (ok = new Set()) => `<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">${pared(24, '#f7f3ec', '#ebe4d8', 'e5p')}
<rect y="24" width="160" height="76" fill="#efe9de"/>${tablas(30, 100, 8, '#e1d8c8')}
<!-- escaparate --><rect x="70" y="3" width="40" height="19" rx="1" fill="#fff"/><rect x="71.4" y="4.4" width="37.2" height="16.2" fill="#d7ecf8"/><path d="M71.4 16 h37.2 v4.6 h-37.2z" fill="#c9d6e3"/><rect x="76" y="11" width="6" height="5" fill="#f1d9c4"/><rect x="94" y="9" width="7" height="7" fill="#dfe6d2"/><line x1="90" y1="4.4" x2="90" y2="20.6" stroke="#fff" stroke-width=".8"/>
<!-- pizarra --><rect x="5" y="4" width="24" height="15" rx="1" fill="#fff" stroke="#9aa5b1" stroke-width=".6"/><circle cx="17" cy="11.5" r="2.4" fill="none" stroke="${A}" stroke-width=".6"/>${[0, 72, 144, 216, 288].map((g) => { const r = (g * Math.PI) / 180; return `<circle cx="${17 + 5.6 * Math.cos(r)}" cy="${11.5 + 5 * Math.sin(r)}" r="1.1" fill="${R}"/>`; }).join('')}
${puertaPared(142, 3, 14, 21)}
${Object.entries(MUEB).map(([k, [h, m]]) => (ok.has(k) ? m : h)).join('')}
<!-- socio, inversor y planta -->${persona(22, 66, '#1d7a46')}${persona(138, 66, '#2f3b4a', `<rect x="142.5" y="70" width="4" height="3" rx=".5" fill="#8c6b4f"/>`)}
${sombra(130, 38, 4, 1)}<rect x="127" y="31" width="6" height="7" rx="1" fill="#c06c3e"/><path d="M130 31 q-5-6 -3-10 q2 4 3 10 q0-7 4-10 q1 6 -4 10z" fill="#4e9a62"/>
</svg>`;
Object.assign(ARTE, { E3, E4, E5 });
