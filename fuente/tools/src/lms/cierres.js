// Cierres: pruebas que se cierran por tiempo y cierre ordenado del acceso de una clase (módulo puro, cierres_test.mjs).
// Van en «apartados» del grupo (y de su código), como los demás candados: el alumnado los recibe en directo y no hay que
// cambiar las reglas de Firestore.
//   · «evfin:n1=1798200000000,ve2=…»: hora (ms) a la que se cierra sola una prueba abierta (niveles de Circuitos y Vivienda).
//   · «cierre:1798200000000»: la clase se cierra a esa hora (unos segundos después de pulsar «Cerrar acceso»), para que los
//     ordenadores conectados guarden lo que tengan a medias.
export const PREFIJO_FIN = 'evfin:';
export const PREFIJO_CIERRE = 'cierre:';
export const esTokenFin = (x) => typeof x === 'string' && x.startsWith(PREFIJO_FIN);
export const esTokenCierre = (x) => typeof x === 'string' && x.startsWith(PREFIJO_CIERRE);
const L = (a) => (Array.isArray(a) ? a : []);

export function leerFines(apartados) {
  const t = L(apartados).find(esTokenFin); const m = {};
  if (t) for (const s of t.slice(PREFIJO_FIN.length).split(',')) { const r = s.trim().match(/^((?:n|ve)\d+)=(\d{12,14})$/); if (r) m[r[1]] = +r[2]; }
  return m;
}
// ms = null quita la hora de esa prueba. No toca los demás elementos.
export function escribirFin(apartados, id, ms) {
  const m = leerFines(apartados); if (ms) m[id] = Math.round(ms); else delete m[id];
  const resto = L(apartados).filter((x) => !esTokenFin(x)); const k = Object.keys(m).sort();
  return k.length ? [...resto, PREFIJO_FIN + k.map((i) => `${i}=${m[i]}`).join(',')] : resto;
}
export const finDe = (apartados, id) => leerFines(apartados)[id] || null;
export const vencida = (apartados, id, ahora = Date.now()) => { const f = finDe(apartados, id); return !!f && ahora >= f; };
// Deja solo las horas de cierre de las pruebas que siguen abiertas (ids) y no han vencido.
export function podarFines(apartados, prefijo, abiertas, ahora = Date.now()) {
  let A = L(apartados); const s = new Set(abiertas); const re = new RegExp('^' + prefijo + '\\d+$');
  for (const [id, f] of Object.entries(leerFines(A))) if (re.test(id) && (!s.has(id) || ahora >= f)) A = escribirFin(A, id, null);
  return A;
}

export function leerCierre(apartados) { const t = L(apartados).find(esTokenCierre); const n = t ? +t.slice(PREFIJO_CIERRE.length) : 0; return Number.isFinite(n) && n > 0 ? n : null; }
export const conCierre = (apartados, ms) => [...L(apartados).filter((x) => !esTokenCierre(x)), ...(ms ? [PREFIJO_CIERRE + Math.round(ms)] : [])];
// Al guardar el formulario del grupo se copian las horas de cierre que ya tenía (el «cierre:» de la clase no se copia).
export const copiarFines = (destino, origen) => [...L(destino).filter((x) => !esTokenFin(x)), ...L(origen).filter(esTokenFin)];

// Próximo momento en que hay que revisar los candados de pruebas (o null).
export function proximoFin(apartados, ahora = Date.now()) { const v = Object.values(leerFines(apartados)).filter((f) => f > ahora); return v.length ? Math.min(...v) : null; }

// Horario de la clase h = { dias:[1..7], desde, hasta, offset }: ¿abre o cierra después? → { abierto, cambio } (cambio en ms; null si no hay días)
export function proximoCambio(h, ahora = Date.now()) {
  if (!h || !(h.dias || []).length) return { abierto: !h, cambio: null };
  const off = (h.offset || 0) * 60000; const loc = ahora + off; const dia0 = Math.floor(loc / 864e5) * 864e5;
  for (let d = 0; d < 9; d++) {
    const base = dia0 + d * 864e5; const n = new Date(base).getUTCDay() || 7; if (!h.dias.includes(n)) continue;
    const a = base + h.desde * 60000, c = base + h.hasta * 60000;
    if (loc < a) return { abierto: false, cambio: a - off };
    if (loc < c) return { abierto: true, cambio: c - off };
  }
  return { abierto: false, cambio: null };
}
