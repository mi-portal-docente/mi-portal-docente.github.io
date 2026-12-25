// Oportunidades de la «Evaluación de circuitos» (niveles n1, n2…; no de las prácticas guiadas ni autónomas).
// Funciones puras (sin DOM ni Firebase):
//   · el profesor guarda el ajuste en un token de «apartados» del grupo (y de su código),
//     «evop:n1=2,n3=1,n1:grupoId/5=3»: N por nivel para todos (por defecto 1, sin token);
//     «n1:grupoId/5=3» sube el total de UN alumno (nº de lista; nunca baja de N del nivel).
//     Así no hace falta cambiar las reglas de Firestore (apartados es una lista corta de textos).
//   · «Ejercicio guiado» (opción del profesor, por nivel, por defecto DESACTIVADO): va en el MISMO token como
//     «g:n1» («evop:n2=3,g:n1,g:n3»). Así no ocupa otra casilla de apartados (límite de 20 en las reglas) ni hay que
//     cambiar las reglas, y los clientes antiguos ya lo ignoran como no-apartado. Al enviar, el intento guiado
//     queda marcado dentro de datos.comprobacion (guiado: true e intentos[].g = 1), sin tocar la nota.
//   · la entrega guarda el historial en datos.comprobacion.intentos = [{ k, f, a, t, n, ok }]
//     (claves que las reglas ya permiten). montaje / nota / aciertos son los del MEJOR intento.
//   · una entrega anterior sin «intentos» cuenta como el intento 1 (su nota automática se conserva).
export const PREFIJO = 'evop:';
export const esTokenEvOp = (x) => typeof x === 'string' && x.startsWith(PREFIJO);
export const esEvalCircuitos = (id) => typeof id === 'string' && /^n\d+$/.test(id);
export const esNivel = (id) => typeof id === 'string' && /^(?:n|ve)\d+$/.test(id); // también los niveles de la evaluación de vivienda (ve1…)
export const MAX_OPORTUNIDADES = 10;
const entero = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : NaN; };
export const limitarN = (x, def = 1) => { const n = entero(x); return Number.isFinite(n) ? Math.min(MAX_OPORTUNIDADES, Math.max(1, n)) : def; };

const claveExtra = (id, al) => id + ':' + al;
const parseAl = (al) => {
  const m = String(al || '').match(/^([A-Za-z0-9_-]{1,40})_(\d{1,2})$/);
  return m ? { grupo: m[1], n: +m[2] } : null;
};

function leerTodo(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find(esTokenEvOp);
  const base = {}, extra = {}, guia = new Set();
  if (!t) return { base, extra, guia };
  for (const raw of t.slice(PREFIJO.length).split(',')) {
    const s = raw.trim(); if (!s) continue;
    let m = s.match(/^g:(n\d+)$/);
    if (m) { guia.add(m[1]); continue; }
    m = s.match(/^((?:n|ve)\d+)=([1-9]|10)$/);
    if (m) { base[m[1]] = +m[2]; continue; }
    m = s.match(/^((?:n|ve)\d+):([A-Za-z0-9_-]{1,40})\/(\d{1,2})=([1-9]|10)$/);
    if (m) extra[claveExtra(m[1], m[2] + '_' + (+m[3]))] = +m[4];
  }
  return { base, extra, guia };
}

export function leerOportunidades(apartados) { const { base, extra } = leerTodo(apartados); return { base, extra }; }

// ¿Tiene el profesor activado el ejercicio guiado en este nivel? Sin token = desactivado.
export const guiadoActivo = (apartados, evalId) => leerTodo(apartados).guia.has(evalId);

function serializar(base, extra, guia) {
  const parts = [];
  for (const id of [...(guia || [])].filter(esEvalCircuitos).sort()) parts.push('g:' + id);
  for (const id of Object.keys(base).sort()) {
    if (limitarN(base[id], 1) !== 1) parts.push(id + '=' + limitarN(base[id], 1));
  }
  for (const k of Object.keys(extra).sort()) {
    const i = k.indexOf(':'); if (i < 0) continue;
    const id = k.slice(0, i), al = k.slice(i + 1), p = parseAl(al);
    if (!p || !esNivel(id)) continue;
    const tot = limitarN(extra[k], 0); const b = limitarN(base[id], 1);
    if (!(tot > b)) continue;
    parts.push(id + ':' + p.grupo + '/' + p.n + '=' + tot);
  }
  return parts.length ? PREFIJO + parts.join(',') : null;
}

function conToken(apartados, base, extra, guia) {
  const resto = (Array.isArray(apartados) ? apartados : []).filter((x) => !esTokenEvOp(x));
  const tok = serializar(base, extra, guia);
  return tok ? [...resto, tok] : resto;
}

// N oportunidades de un alumno (al = 'grupo_nº') en un nivel: las del grupo, o las suyas si el profesor se las subió.
export function oportunidadesMax(apartados, evalId, al) {
  const { base, extra } = leerOportunidades(apartados);
  const b = limitarN(base[evalId], 1);
  const ex = al ? limitarN(extra[claveExtra(evalId, al)], 0) : 0;
  return Math.max(b, ex);
}

// Escribe N para un nivel (todos los alumnos) y/o `total` para un alumno. No toca los demás tokens de apartados.
export function escribirOportunidades(apartados, { id, n, al, total } = {}) {
  const { base, extra, guia } = leerTodo(apartados);
  if (id && n != null) base[id] = limitarN(n, base[id] || 1);
  if (id && al && total != null) extra[claveExtra(id, al)] = limitarN(total, oportunidadesMax(conToken(apartados, base, extra, guia), id, al));
  return conToken(apartados, base, extra, guia);
}

// Activa o desactiva el ejercicio guiado de un nivel. No toca oportunidades ni los demás tokens.
export function escribirGuiado(apartados, id, activo) {
  const { base, extra, guia } = leerTodo(apartados);
  if (!esEvalCircuitos(id)) return conToken(apartados, base, extra, guia);
  if (activo) guia.add(id); else guia.delete(id);
  return conToken(apartados, base, extra, guia);
}

// Al guardar el grupo (el formulario solo trae los apartados visibles) se copia el token evop que ya tenía.
export function copiarOportunidades(destino, origen) {
  const resto = (Array.isArray(destino) ? destino : []).filter((x) => !esTokenEvOp(x));
  const t = (Array.isArray(origen) ? origen : []).find(esTokenEvOp);
  return t ? [...resto, t] : resto;
}

export const mejorIntentoLab = (L) => (L || []).reduce((m, x) => (!m || (+x.n || 0) > (+m.n || 0) ? x : m), null);

function aciertosDe(ent, c) {
  const items = Array.isArray(c?.items) ? c.items : [];
  const m = String(ent?.datos?.aciertos || '').match(/(\d+)\s*\/\s*(\d+)/);
  const t = items.length || (m ? +m[2] : 0);
  const a = items.length ? items.filter((x) => x.ok).length : (m ? +m[1] : 0);
  return { a, t };
}

// Intentos entregados: el historial, o 1 si es una entrega de antes (con nota automática, sin «intentos»).
export function intentosDeEntrega(ent) {
  const c = ent?.datos?.comprobacion;
  if (!c || typeof c !== 'object') return [];
  const L = Array.isArray(c.intentos) ? c.intentos.filter((x) => x && typeof x === 'object' && Number.isFinite(+x.k)) : [];
  if (L.length) return L.slice().sort((a, b) => a.k - b.k);
  if (c.nota == null && c.ok == null && !c.items) return [];
  const { a, t } = aciertosDe(ent, c);
  return [{ k: 1, f: ent.fecha || 0, a, t, n: c.nota, ok: !!c.ok }];
}

export const intentosUsadosLab = (ent) => intentosDeEntrega(ent).length;

export function notaAutoLab(ent) {
  const m = mejorIntentoLab(intentosDeEntrega(ent));
  if (m && m.n != null && Number.isFinite(+m.n)) return { aciertos: m.a, total: m.t, nota: +m.n };
  return null;
}

export function resumenEval(apartados, evalId, al, ent) {
  const max = oportunidadesMax(apartados, evalId, al);
  const L = intentosDeEntrega(ent);
  const usados = L.length;
  return { max, usados, quedan: Math.max(0, max - usados), entregados: usados, mejor: mejorIntentoLab(L) };
}

// Puede volver a entregar si le quedan oportunidades y el profesor aún no ha puesto nota (la regla de Firestore no deja reescribir una entrega ya calificada).
export function puedeReentregar(apartados, evalId, al, ent) {
  if (ent && ent.nota != null) return false;
  return resumenEval(apartados, evalId, al, ent).quedan > 0;
}

function itemsDe(res) {
  const que = res.circuitos ? 'Circuito' : 'Montaje';
  return (res.circuitos || res.montajes || []).map((c, i) => ({ t: `${que} ${i + 1} · ${c.titulo}: ${c.ok ? 'correcto' : 'no correcto'} (${c.bien}/${c.n} requisitos)`.slice(0, 160), ok: !!c.ok }));
}

// Datos de la entrega al enviar (o reenviar) un intento: añade el historial y deja montaje/nota/aciertos del MEJOR.
// Nunca borra intentos anteriores. Solo usa claves ya permitidas en datos (montaje, comprobacion, aciertos, …).
export function datosAlReentregar(entAnterior, res, montaje, aciertos, { guiado = false } = {}) {
  const prev = intentosDeEntrega(entAnterior);
  const k = prev.length + 1;
  const nuevo = { k, f: Date.now(), a: res.correctos, t: (res.circuitos || res.montajes || []).length, n: res.nota, ok: !!res.ok, ...(guiado ? { g: 1 } : {}) };
  const L = [...prev, nuevo];
  const mejor = mejorIntentoLab(L);
  const usarNuevo = !mejor || mejor.k === k;
  const d0 = entAnterior?.datos && typeof entAnterior.datos === 'object' ? entAnterior.datos : {};
  const c0 = d0.comprobacion && typeof d0.comprobacion === 'object' ? d0.comprobacion : {};
  const datos = {};
  for (const key of ['montaje', 'respuestas', 'comprobacion', 'aciertos', 'informe', 'hecho', 'materiales']) {
    if (key in d0) datos[key] = d0[key];
  }
  datos.montaje = usarNuevo || !d0.montaje ? montaje : d0.montaje;
  datos.aciertos = usarNuevo || !d0.aciertos ? aciertos : d0.aciertos;
  datos.comprobacion = {
    ok: usarNuevo ? !!res.ok : !!c0.ok,
    nota: usarNuevo ? res.nota : c0.nota,
    items: usarNuevo ? itemsDe(res) : (Array.isArray(c0.items) ? c0.items : itemsDe(res)),
    intentos: L,
  };
  // «guiado» refleja el intento que cuenta (el mejor); cada intento guarda su propia marca en intentos[].g
  if (usarNuevo ? guiado : !!c0.guiado) datos.comprobacion.guiado = true;
  return datos;
}

// ¿El intento que cuenta (el mejor) se hizo con el ejercicio guiado? Para la marca «guiado» junto a la nota.
export const entregaGuiada = (ent) => { const m = mejorIntentoLab(intentosDeEntrega(ent)); return !!(m && m.g) || (!m && !!ent?.datos?.comprobacion?.guiado); };
