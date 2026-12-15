// Escape room «Rumbo al empleo» (antes «Sobrevive a la vida real»): lógica pura (sin DOM ni Firebase). Probada en escape_test.mjs.
import { CV_BLOQUES, CORREO, EMPRESAS, EMPRESA_OK, INVERSOR, CV_CAMPOS, CV_FOTO, REGLA_CORREO, REGLA_CARTA, LIBRETA, REGLA_ELECCION, PELIGRO_TEXTO, REGLA_MEJORA, PROTECCION, RESPONSABLE, REGLA_INF_CUADRANTE, REGLA_INF_FACTURA, INV_REGLAS, CURSOS, COMPETENCIA, contarItems } from './extra.js';
import { PASOS_E5, leerSpin, textosE5, aprobados as aprobadosE5, resumenE5 } from './e5/modelo.js'; // E5 spin-off (bloque F)

export const ESCENAS = ['E1', 'E2', 'E3', 'E4', 'E5'];
export const VERSION = 1;
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// ---------------------------------------------------------------- importador del JSON del contenido
// Comprueba la forma del JSON y lo deja listo. El «pin_inicial» se ignora a propósito (el PIN lo pone el profesor).
export function importarContenido(j) {
  const errores = [];
  if (!j || typeof j !== 'object') throw new Error('El contenido no es un objeto JSON.');
  if (!Array.isArray(j.escenarios) || j.escenarios.length !== 5) errores.push('Tiene que haber 5 escenarios.');
  const esc = (j.escenarios || []).map((e, i) => {
    const id = ESCENAS[i];
    if (!e || e.id !== id) errores.push(`El escenario ${i + 1} tiene que tener id «${id}».`);
    if (!e?.titulo) errores.push(`${id}: falta el título.`);
    if (!Array.isArray(e?.objetos) || e.objetos.some((o) => !o?.id || typeof o.texto !== 'string')) errores.push(`${id}: los objetos necesitan id y texto.`);
    if (!Array.isArray(e?.reto)) errores.push(`${id}: falta el reto.`);
    const campos = e?.evidencia?.campos || [];
    if (!Array.isArray(campos) || campos.some((c) => !c?.id || !c?.tipo)) errores.push(`${id}: los campos de evidencia necesitan id y tipo.`);
    const L = Array.isArray(e?.minijuego) ? e.minijuego : e?.minijuego ? [e.minijuego] : [];
    const mini = {};
    for (const m of L) {
      if (m.tipo === 'caza_peligros') { if (!Array.isArray(m.peligros) || !m.peligros.length) errores.push(`${id}: caza_peligros sin peligros.`); mini.caza = m; }
      else if (m.tipo === 'cuadrante') { if (!m.personas?.length || !m.dias?.length || !m.turnos?.length) errores.push(`${id}: cuadrante incompleto.`); mini.cuadrante = m; }
      else if (m.tipo === 'factura_trampa') { if (!m.lineas?.some((l) => l.id === m.linea_erronea)) errores.push(`${id}: la línea errónea no está en la factura.`); mini.factura = m; }
      else if (m.tipo === 'construye_empresa') { if (!m.pasos?.length) errores.push(`${id}: construye_empresa sin pasos.`); mini.empresa = m; }
      else errores.push(`${id}: minijuego desconocido «${m.tipo}».`);
    }
    return { id, titulo: e?.titulo || id, intro: e?.intro || '', objetos: e?.objetos || [], reto: e?.reto || [], mini, evidencia: { tipo: e?.evidencia?.tipo || 'texto', campos }, pregunta: e?.pregunta_guardian || '' };
  });
  if (errores.length) { const er = new Error('Contenido no válido:\n' + errores.join('\n')); er.errores = errores; throw er; }
  return { actividad: j.actividad || 'Escape room', historia: j.historia || '', escenarios: esc, pinIgnorado: 'pin_inicial' in j };
}

// ---------------------------------------------------------------- estado y puertas
export function estadoInicial() {
  return { v: VERSION, escena: 'E1', pos: {}, inv: [], mini: {}, evid: {}, energia: 100, llamada: null, log: { tabs: 0, seg: 0, inicio: Date.now() }, sencillo: false };
}
// Mezcla lo guardado en el servidor y en el navegador: gana el más reciente (log.actMs). Nunca pierde evidencias escritas.
export function restaurar(servidor, local) {
  const a = servidor && typeof servidor === 'object' ? servidor : null; const b = local && typeof local === 'object' ? local : null;
  const ta = +(a?.log?.actMs || 0), tb = +(b?.log?.actMs || 0);
  const base = !a ? b : !b ? a : (tb > ta ? b : a);
  const s = { ...estadoInicial(), ...(base || {}) };
  for (const k of ['pos', 'mini', 'evid', 'log']) s[k] = { ...estadoInicial()[k], ...(base?.[k] || {}) };
  s.inv = Array.isArray(base?.inv) ? base.inv.slice() : [];
  if (!ESCENAS.includes(s.escena)) s.escena = 'E1';
  return s;
}
// Escenas a las que se puede entrar: E1 y cada una cuya puerta anterior esté abierta (en orden).
// «saltos» (I2, «Abrir escenario» del profesor): escenas a las que puede entrar aunque no haya superado las anteriores.
export function escenasPermitidas(abiertas, saltos = null) {
  const A = abiertas instanceof Set ? abiertas : new Set(abiertas || []); const S = saltos instanceof Set ? saltos : new Set(saltos || []);
  const ok = ['E1']; let prev = true;
  for (let i = 1; i < ESCENAS.length; i++) { const e = ESCENAS[i]; const si = S.has(e) || (prev && A.has(ESCENAS[i - 1])); if (si) ok.push(e); prev = si; }
  return ok;
}
// Una escena pedida (por URL o por el estado guardado) solo vale si está permitida; si no, la última permitida.
export function escenaPermitida(pedida, abiertas, saltos = null) {
  const ok = escenasPermitidas(abiertas, saltos);
  return ok.includes(pedida) ? pedida : ok[ok.length - 1];
}
// ---------------------------------------------------------------- I2 · «Abrir escenario» (por alumno o para todo el grupo)
// Claves en el mismo token «cerradas:» de «apartados» (sin cambiar reglas): «proy2.escsalto-E5» = todo el grupo;
// «proy2.escsalto-E5-n7» = solo el nº 7. Saltar NO abre puertas ni borra nada: las escenas saltadas quedan «no superada».
export const claveSalto = (e, numero = null) => `proy2.escsalto-${e}${numero ? '-n' + (+numero) : ''}`;
const clavesCerr = (apartados) => { const t = (Array.isArray(apartados) ? apartados : []).find((x) => typeof x === 'string' && x.startsWith('cerradas:')); return new Set(t ? t.slice(9).split(',').map((x) => x.trim()) : []); };
// Escenas con salto para este alumno (numero = su nº de lista; null = solo las del grupo).
export function saltosDe(apartados, numero = null) {
  const L = clavesCerr(apartados); return new Set(ESCENAS.filter((e) => e !== 'E1' && (L.has(claveSalto(e)) || (numero != null && L.has(claveSalto(e, numero))))));
}
// Todos los saltos del grupo: { grupo: Set, alumnos: Map(nº → Set) } (para el panel)
export function saltosGrupo(apartados) {
  const L = clavesCerr(apartados); const grupo = new Set(); const alumnos = new Map();
  for (const k of L) { const m = /^proy2\.escsalto-(E[2-5])(?:-n(\d{1,3}))?$/.exec(k); if (!m) continue; if (!m[2]) grupo.add(m[1]); else { const n = +m[2]; if (!alumnos.has(n)) alumnos.set(n, new Set()); alumnos.get(n).add(m[1]); } }
  return { grupo, alumnos };
}
// Escenas anteriores al salto más alto que no tienen la puerta abierta: se muestran como «no superada».
export function noSuperadas(abiertas, saltos) {
  const A = abiertas instanceof Set ? abiertas : new Set(abiertas || []); const S = saltos instanceof Set ? saltos : new Set(saltos || []);
  const max = Math.max(-1, ...[...S].map((e) => ESCENAS.indexOf(e))); return ESCENAS.slice(0, Math.max(0, max)).filter((e) => !A.has(e));
}
// ---------------------------------------------------------------- sesiones: el profesor abre cada escena para la clase
// Se guarda en «apartados» del grupo, dentro del token de candados «cerradas:» que ya existe (sin cambiar reglas).
// OJO: la clave «proy2.escses-E3» en esa lista CAMBIA lo que hay por defecto: por defecto E1, E2 y E3 abiertas y E4–E5
// cerradas; con la clave, E3 se abre (o E2 se cierra). E1 está siempre abierta. Sin sesión de alumno (profesor o sin entrar) no hay candado.
export const SESION_DEFECTO = new Set(['E1', 'E2', 'E3', 'E4']); // jueves 3/12: intro + E1–E4; E5 la abre el profesor
export const claveSesion = (e) => `proy2.escses-${e}`;
export function sesionesAbiertas(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find((x) => typeof x === 'string' && x.startsWith('cerradas:'));
  const L = new Set(t ? t.slice(9).split(',').map((x) => x.trim()) : []);
  return new Set(ESCENAS.filter((e) => e === 'E1' || (SESION_DEFECTO.has(e) !== L.has(claveSesion(e)))));
}
// Escenas en las que puede jugar ahora: puerta anterior abierta Y sesión abierta por el profesor.
// Con «saltos» (I2): la escena saltada se puede jugar aunque su sesión esté cerrada (lo ha decidido el profesor).
export function escenasJugables(abiertas, sesiones = null, saltos = null) {
  const S = saltos instanceof Set ? saltos : new Set(saltos || []);
  const P = escenasPermitidas(abiertas, S); if (!sesiones) return P;
  const ok = []; for (let i = 0; i < P.length; i++) { const e = P[i]; if (sesiones.has(e) || S.has(e)) ok.push(e); else if (!P.slice(i + 1).some((x) => S.has(x))) break; }
  return ok.length ? ok : ['E1'];
}
export function escenaJugable(pedida, abiertas, sesiones = null, saltos = null) { const ok = escenasJugables(abiertas, sesiones, saltos); return ok.includes(pedida) ? pedida : ok[ok.length - 1]; }
// A7 · En casa no se abre ninguna puerta: el PIN del guardián solo vale en horario de clase (L–V 8:00–15:00, hora de Madrid).
//  Si el grupo tiene horario propio en el portal, manda ese. El profesor siempre puede abrir desde su panel.
export const HORARIO_PUERTA = { dias: [1, 2, 3, 4, 5], desde: 8 * 60, hasta: 15 * 60 };
export function minutosMadrid(ahora = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ahora)).map((x) => [x.type, x.value]));
  return { dia: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1, min: (+p.hour) * 60 + (+p.minute) };
}
export function puertaEnClase(ahora = Date.now(), horario = null) {
  const h = horario && Array.isArray(horario.dias) ? horario : HORARIO_PUERTA;
  let dia, min;
  if (h === horario && h.offset != null) { const t = new Date(ahora + h.offset * 60000); dia = t.getUTCDay() || 7; min = t.getUTCHours() * 60 + t.getUTCMinutes(); } else ({ dia, min } = minutosMadrid(ahora));
  return h.dias.includes(dia) && min >= h.desde && min < h.hasta;
}
export const terminado = (abiertas) => (abiertas instanceof Set ? abiertas : new Set(abiertas || [])).has('E5');

// ---------------------------------------------------------------- E1 · CV y correo
export function evaluarCV(cv = {}) {
  const faltan = [], trampas = [], tags = new Set();
  for (const b of CV_BLOQUES) {
    const v = cv[b.id]; const ids = b.multiple ? (Array.isArray(v) ? v : []) : (v ? [v] : []);
    if (!ids.length) { faltan.push(b.titulo); continue; }
    for (const id of ids) {
      const o = b.opciones.find((x) => x.id === id); if (!o) continue;
      if (!o.ok) trampas.push({ bloque: b.id, motivo: o.motivo });
      (o.tags || []).forEach((t) => tags.add(t));
    }
  }
  return { completo: faltan.length === 0, faltan, trampas, tags };
}
export function evaluarCorreo(texto) {
  const t = String(texto || ''); const lineas = t.split(/\n/).filter((l) => l.trim()).length;
  const problemas = [];
  if (t.trim().length < 150) problemas.push('corto');
  if (lineas > CORREO.maxLineas || t.length > CORREO.maxCaracteres) problemas.push('largo');
  if (!CORREO.saludo.test(t)) problemas.push('saludo');
  if (!CORREO.despedida.test(t)) problemas.push('despedida');
  return { lineas, problemas, ok: !problemas.length };
}
// ---------------------------------------------------------------- trabajo escrito: mínimos y calidad (03/12)
// Palabras «de verdad» (2 letras o más). Sirve para los mínimos de palabras.
export const palabras = (t) => (norm(t).match(/[a-z0-9ñ]+/g) || []).filter((w) => w.length >= 2);
const PARADAS = new Set(['para', 'como', 'pero', 'este', 'esta', 'esto', 'muy', 'mas', 'que', 'los', 'las', 'con', 'por', 'una', 'del', 'sus', 'mis', 'tengo', 'soy']);
// Devuelve '' si el texto parece escrito de verdad, o el motivo si es relleno (teclear al azar, repetir…).
export function calidad(texto) {
  const t = norm(texto); const sin = t.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+|\S+\.(es|com|net|org|eu)\b/g, ' ');
  const letras = sin.replace(/[^a-zñ]/g, '');
  if (letras.length >= 15 && new Set(letras).size < 7) return 'Parece que has tecleado letras al azar. Escribe frases de verdad.';
  if (/([a-zñ])\1{3,}/.test(sin)) return 'Hay letras repetidas sin sentido. Escribe frases de verdad.';
  if (/(asdf|sdfg|dfgh|fghj|ghjk|hjkl|jklñ|qwer|rtyu|tyui|yuio|uiop|zxcv|xcvb|cvbn|vbnm|poiu|lkjh|mnbv)/.test(sin.replace(/\s/g, ''))) return 'Eso parece tecleado al azar. Escribe frases de verdad.';
  const W = sin.match(/[a-zñ]+/g) || []; const largas = W.filter((w) => w.length >= 4); const sinV = largas.filter((w) => !/[aeiouy]/.test(w));
  if (sinV.length >= 2 && sinV.length / largas.length > 0.25) return 'Hay palabras que no existen. Escribe frases de verdad.';
  if (/\b([a-zñ]{2,})(\s+\1\b){2,}/.test(sin)) return 'Has repetido la misma palabra varias veces seguidas.';
  if (W.length >= 8) { const n = {}; for (const w of W) if (w.length >= 4 && !PARADAS.has(w)) n[w] = (n[w] || 0) + 1; const [top, c] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['', 0]; if (c >= 4 && c > W.length * 0.25) return `Repites mucho «${top}». Escribe algo con más contenido.`; }
  const frases = t.split(/[.\n!?;]+/).map((x) => x.trim()).filter((x) => x.length >= 15);
  if (new Set(frases).size < frases.length) return 'Has repetido la misma frase. Escribe algo nuevo.';
  return '';
}
// ¿Ha copiado el ejemplo? (comparte trozos de 4 palabras seguidas con él, o es igual)
export function copiaEjemplo(texto, ejemplo) {
  const sh = (x) => { const w = palabras(x); const S = new Set(); for (let i = 0; i + 4 <= w.length; i++) S.add(w.slice(i, i + 4).join(' ')); return S; };
  const E = sh(ejemplo); if (!E.size) return !!norm(texto) && norm(texto).replace(/\W+/g, '') === norm(ejemplo).replace(/\W+/g, '');
  const T = sh(texto); let h = 0; for (const x of E) if (T.has(x)) h++;
  return h >= Math.max(3, Math.ceil(E.size * 0.6));
}
// Revisa un texto con su regla. Devuelve la lista de comprobaciones (para la lista en directo) y los fallos.
export function revisarTexto(regla = {}, texto, ctx = {}) {
  const raw = String(texto || ''); const t = norm(raw); const n = largo(raw); const w = palabras(raw).length; const checks = [];
  const min = Math.max(regla.min || 0, ctx.min || 0);
  if (min) checks.push({ k: 'min', chip: `${Math.min(n, min)}/${min} letras`, ok: n >= min, msg: `Escribe más: mínimo ${min} letras (llevas ${n}).` });
  if (regla.palabras) checks.push({ k: 'pal', chip: `${Math.min(w, regla.palabras)}/${regla.palabras} palabras`, ok: w >= regla.palabras, msg: `Escribe al menos ${regla.palabras} palabras (llevas ${w}).` });
  if (regla.items) { const k = contarItems(raw); checks.push({ k: 'items', chip: `${Math.min(k, regla.items)}/${regla.items} cosas`, ok: k >= regla.items, msg: `Pon al menos ${regla.items}, separadas por comas (llevas ${k}).` }); }
  if (regla.maxLineas) { const L = raw.split(/\n/).filter((l) => l.trim()).length; checks.push({ k: 'max', chip: `Máx. ${regla.maxLineas} líneas`, ok: L <= regla.maxLineas && raw.length <= (regla.maxCaracteres || 1e9), msg: CORREO.rechazos.largo }); }
  for (const c of regla.pide || []) { const ok = c.fn ? !!c.fn(t, ctx) : c.no ? !c.no.test(t) : c.re.test(t); checks.push({ k: 'pide', chip: c.chip, ok, msg: c.msg }); }
  if (!regla.sinCalidad && n > 0) { const cal = calidad(raw); checks.push({ k: 'cal', chip: 'Texto de verdad', ok: !cal, msg: cal }); }
  if (regla.ejemplo && regla.noCopiar && n > 0) checks.push({ k: 'copia', chip: 'Con tus palabras', ok: !copiaEjemplo(raw, regla.ejemplo), msg: 'Has copiado el ejemplo. Escríbelo con tus datos y tus palabras.' });
  const fallos = checks.filter((c) => !c.ok).map((c) => c.msg);
  if (!n) fallos.unshift('Está vacío.');
  return { ok: n > 0 && !fallos.length, checks, fallos, n, w };
}
const txt = (ev, id) => ev?.[id]?.t || '';

// ---------------------------------------------------------------- E1 · el CV escrito (todos los apartados) y el correo
// ev = s.evid.E1 (textos), foto = s.mini.E1.cv.foto. «completo» solo si TODOS los apartados están bien.
export function revisarCV(ev = {}, foto) {
  const campos = {}; const faltan = []; const vistos = new Map(); let hechos = 0;
  for (const c of CV_CAMPOS) {
    const r = revisarTexto(c, txt(ev, c.id)); const clave = norm(txt(ev, c.id)).replace(/\W+/g, '');
    if (clave.length > 5 && vistos.has(clave)) { r.ok = false; r.fallos.push(`Es igual que «${vistos.get(clave)}». Escribe algo distinto.`); r.checks.push({ k: 'dup', chip: 'Distinto de otro apartado', ok: false, msg: r.fallos[r.fallos.length - 1] }); }
    vistos.set(clave, c.titulo); campos[c.id] = r; if (r.ok) hechos++; else faltan.push(c.titulo);
  }
  const fo = CV_FOTO.opciones.find((o) => o.id === foto); const trampas = [];
  if (!fo) faltan.splice(0, 0, CV_FOTO.titulo); else if (!fo.ok) trampas.push({ bloque: 'foto', motivo: fo.motivo }); else hechos++;
  return { completo: !faltan.length && !trampas.length, faltan, trampas, campos, hechos, total: CV_CAMPOS.length + 1 };
}
export const revisarCorreo = (t) => revisarTexto(REGLA_CORREO, t);

// ---------------------------------------------------------------- E2 · libreta, carta, cursos y ofertas
export const FICHAS = [1, 2, 3];
export const idFicha = (i, k) => `emp${i}_${k}`;
export function revisarLibreta(ev = {}) {
  const ficticias = EMPRESAS.map((e) => norm(e.nombre));
  const fichas = FICHAS.map((i) => { const o = {}; for (const [k, R] of Object.entries(LIBRETA)) o[k] = revisarTexto(R, txt(ev, idFicha(i, k))); return o; });
  const nombres = FICHAS.map((i) => norm(txt(ev, idFicha(i, 'nombre'))));
  fichas.forEach((f, j) => {
    const n = nombres[j]; if (!n) return;
    if (ficticias.some((x) => x === n || (n.length >= 5 && x.includes(n)))) { f.nombre.ok = false; f.nombre.fallos.push('Esa empresa es inventada (es del juego). Busca una empresa real en internet.'); }
    if (nombres.indexOf(n) !== j) { f.nombre.ok = false; f.nombre.fallos.push('Ya has puesto esa empresa. Busca otra distinta.'); }
  });
  const okF = fichas.map((f) => Object.values(f).every((r) => r.ok));
  const ele = revisarTexto(REGLA_ELECCION, txt(ev, 'eleccion'), { nombres: nombres.filter(Boolean) });
  return { fichas, okF, ok: okF.every(Boolean), eleccion: ele, nombres };
}
export const revisarCarta = (t, empresa) => revisarTexto(REGLA_CARTA, t, { empresa });
export function revisarCurso(curso, respuestas = [], texto = '') {
  const mal = curso.preguntas.map((q, i) => (+respuestas[i] === q.ok ? -1 : i)).filter((i) => i >= 0);
  const tx = revisarTexto(curso.texto, texto);
  return { ok: !mal.length && tx.ok, mal, texto: tx };
}
// ¿Cumple un requisito de una oferta? d = { cv: s.evid.E1, cursos: s.mini.E2.cursos }
export function cumpleReq(d, r) {
  if (r.tipo === 'curso') return !!d.cursos?.[r.id];
  if (r.tipo === 'cv') return r.donde.some((k) => r.re.test(norm(txt(d.cv, k))));
  return false;
}
export function requisitos(d, empresaId) {
  const e = EMPRESAS.find((x) => x.id === empresaId); if (!e) return null;
  return { obligatorio: e.obligatorio.map((r) => ({ ...r, ok: cumpleReq(d, r) })), valora: (e.valora || []).map((r) => ({ ...r, ok: cumpleReq(d, r) })) };
}
// Enviar el CV y la carta a una oferta del mapa (E2). d = { cv, foto, carta, cursos }. Devuelve si te llaman y, si no, el motivo concreto.
export function postular(d = {}, empresaId) {
  const e = EMPRESAS.find((x) => x.id === empresaId); if (!e) return { ok: false, motivo: 'Esa empresa no existe.' };
  const cv = revisarCV(d.cv || {}, d.foto);
  if (cv.trampas.length) return { ok: false, tipo: 'cv', motivo: cv.trampas[0].motivo };
  if (!cv.completo) return { ok: false, tipo: 'cv', motivo: `Tu CV está incompleto. Falta: ${cv.faltan.join(', ')}.` };
  const ca = revisarCarta(d.carta, e);
  if (!ca.ok) return { ok: false, tipo: 'carta', motivo: `Tu carta de presentación no convence: ${ca.fallos[0]}` };
  if (e.imposible) return { ok: false, tipo: 'nivel', motivo: e.sinPide };
  for (const r of e.obligatorio) if (!cumpleReq(d, r)) return { ok: false, tipo: r.tipo === 'curso' ? 'formacion' : 'cv', falta: r.t, curso: r.tipo === 'curso' ? r.id : null,
    motivo: r.motivo || (r.tipo === 'curso' ? `Te falta: ${r.t}. Sin eso no podemos contratarte. Puedes sacarlo en el Centro de formación.` : `En tu CV no aparece: ${r.t}.`) };
  if (e.competencia) { const v = (e.valora || []).filter((r) => cumpleReq(d, r)).length; if (v < e.competencia) return { ok: false, tipo: 'competencia', motivo: COMPETENCIA(e, e.valora.map((r) => r.t)) }; }
  return { ok: true, motivo: EMPRESA_OK };
}

// ---------------------------------------------------------------- E3 y E4 · textos nuevos
export const revisarPeligroTexto = (pid, t) => revisarTexto({ min: PELIGRO_TEXTO.min, palabras: PELIGRO_TEXTO.palabras, pide: PELIGRO_TEXTO.re[pid] ? [{ chip: 'Qué daño hace', msg: PELIGRO_TEXTO.msg, re: PELIGRO_TEXTO.re[pid] }] : [] }, t);
export const revisarMejora = (t) => revisarTexto(REGLA_MEJORA, t);
export const revisarInforme = (ev = {}) => ({ cuadrante: revisarTexto(REGLA_INF_CUADRANTE, txt(ev, 'inf_cuadrante')), factura: revisarTexto(REGLA_INF_FACTURA, txt(ev, 'inf_factura')) });

// ---------------------------------------------------------------- lista de TODOS los textos escritos (Mis textos, panel, resumen)
export function listaTextos(C, escId, s = {}) {
  const ev = s.evid?.[escId] || {}; const L = [];
  if (escId === 'E1') { for (const c of CV_CAMPOS) L.push({ id: c.id, etiqueta: 'CV · ' + c.titulo }); L.push({ id: 'correo', etiqueta: 'Correo de candidatura' }); }
  if (escId === 'E2') {
    L.push({ id: 'carta', etiqueta: 'Carta de presentación' });
    for (const i of FICHAS) for (const k of Object.keys(LIBRETA)) L.push({ id: idFicha(i, k), etiqueta: `Empresa ${i} · ${LIBRETA[k].titulo}` });
    L.push({ id: 'eleccion', etiqueta: 'Empresa elegida, departamento y por qué' });
    for (const c of CURSOS) if (ev['curso_' + c.id]?.t) L.push({ id: 'curso_' + c.id, etiqueta: 'Curso · ' + c.titulo });
    if (ev.empresas?.t) L.push({ id: 'empresas', etiqueta: 'Tus 3 empresas (versión anterior)' });
  }
  if (escId === 'E3') { for (const p of C.escenarios[2].mini.caza.peligros) if (ev['pel_' + p.id]?.t) { const pr = s?.mini?.E3?.prot?.[p.id]; L.push({ id: 'pel_' + p.id, etiqueta: 'Peligro · ' + p.objeto + (pr ? ` (colectiva: ${pr.colectiva} · EPI: ${pr.epi})` : '') }); } L.push({ id: 'mejora', etiqueta: 'Tu mejora y su coste aproximado' }); L.push({ id: 'responsable', etiqueta: '¿Quién es responsable? ' + (({ empresa: 'Solo la empresa', trabajador: 'Solo el trabajador', ambos: 'La empresa y el trabajador' })[s?.mini?.E3?.quien] || '') }); }
  if (escId === 'E4') { L.push({ id: 'inf_cuadrante', etiqueta: 'Informe · ' + REGLA_INF_CUADRANTE.titulo }); L.push({ id: 'inf_factura', etiqueta: 'Informe · ' + REGLA_INF_FACTURA.titulo }); }
  if (escId === 'E5') { L.push(...textosE5(s).map(({ id, etiqueta }) => ({ id, etiqueta })));
    for (const p of C.escenarios[4].mini.empresa.pasos) if (ev['inv_' + p.id]?.t) L.push({ id: 'inv_' + p.id, etiqueta: '(versión anterior) ' + p.etiqueta + (s.mini?.E5?.pasos?.[p.id]?.eleccion ? ' (' + s.mini.E5.pasos[p.id].eleccion + ')' : '') }); }
  return L;
}
// Cursos hechos en el Centro de formación, tal y como salen en el CV
export const cursosCV = (s = {}) => CURSOS.filter((c) => s.mini?.E2?.cursos?.[c.id]).map((c) => c.cv);

// ---------------------------------------------------------------- textos de las evidencias
export const largo = (t) => String(t || '').trim().length;
export function campoTextoOk(campo, valor) {
  if (campo.tipo !== 'texto') return true;
  return largo(valor) >= (campo.min_caracteres || 1);
}

// ---------------------------------------------------------------- E3 · caza de peligros
export function cazaComprobar(peligro, eleccion = {}) {
  const mal = ['riesgo', 'senal', 'medida'].filter((k) => norm(eleccion[k]) !== norm(peligro[k]));
  return { ok: mal.length === 0, mal };
}

// D2: protección colectiva y EPI de un peligro (índices o textos de PROTECCION). Peligros sin datos: no se pregunta.
export function protComprobar(pid, eleccion = {}) {
  const P = PROTECCION[pid]; if (!P) return { ok: true, mal: [] };
  const mal = ['colectiva', 'epi'].filter((k) => norm(eleccion[k]) !== norm(PROTECCION[k][P[k]]));
  return { ok: mal.length === 0, mal };
}
// D3: quién es responsable (empresa, trabajador o ambos) + por qué.
export function revisarResponsable(quien, texto) {
  const t = revisarTexto(RESPONSABLE.regla, texto); const eleccionOk = quien === RESPONSABLE.ok;
  const fallos = [...(!quien ? ['Elige quién es responsable.'] : !eleccionOk ? [RESPONSABLE.mal[quien] || 'Revisa quién es responsable.'] : []), ...t.fallos];
  return { ok: eleccionOk && t.ok, eleccionOk, texto: t, fallos };
}

// ---------------------------------------------------------------- E4 · cuadrante y factura
// asign: { 'Lunes|Mañana': ['Ana', 'Luis'], ... }
export function cuadranteComprobar(def, asign = {}) {
  const avisos = []; const turnosDe = {}; def.personas.forEach((p) => { turnosDe[p] = 0; });
  for (const d of def.dias) for (const t of def.turnos) for (const p of asign[`${d}|${t}`] || []) if (p in turnosDe) turnosDe[p]++;
  for (const r of def.reglas) {
    if (r.tipo === 'max_turnos_persona') for (const p of def.personas) if (turnosDe[p] > r.valor) avisos.push({ regla: r.id, texto: `${p} tiene ${turnosDe[p]} turnos (máximo ${r.valor}).`, persona: p });
    if (r.tipo === 'min_por_turno') for (const d of def.dias) for (const t of def.turnos) {
      const n = new Set(asign[`${d}|${t}`] || []).size; const min = r.valor?.[t] ?? 1;
      if (n < min) avisos.push({ regla: r.id, texto: `${d} por la ${t.toLowerCase()}: hay ${n} y hacen falta ${min}.`, celda: `${d}|${t}` });
    }
    if (r.tipo === 'persona_no_dia') for (const t of def.turnos) if ((asign[`${r.valor.dia}|${t}`] || []).includes(r.valor.persona)) avisos.push({ regla: r.id, texto: `${r.valor.persona} no puede trabajar el ${r.valor.dia.toLowerCase()}.`, celda: `${r.valor.dia}|${t}` });
  }
  // el reto dice «coloca a las 4 personas»: nadie se puede quedar sin turnos
  for (const p of def.personas) if (!turnosDe[p]) avisos.push({ regla: 'todas', texto: `Falta ${p}: las ${def.personas.length} personas tienen que trabajar.`, persona: p });
  return { ok: avisos.length === 0, avisos, turnosDe };
}
export const numero = (s) => { const t = String(s ?? '').replace(/[€\s]/g, ''); const n = Number(/,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(n) ? n : NaN; };
export const facturaLineaOk = (def, id) => id === def.linea_erronea;
export const facturaTotalOk = (def, valor) => Math.abs(numero(valor) - def.total_correcto) < 0.005;

// ---------------------------------------------------------------- E5 · el inversor revisa cada paso
export function inversor(paso, datos = {}) {
  const I = INVERSOR[paso.id] || {};
  if (paso.tipo === 'texto_y_archivo') {
    if (largo(datos.texto) < (I.minNombre || 3) || !datos.logo || calidad(datos.texto)) return { ok: false, msg: I.msg };
    return { ok: true, msg: INVERSOR.ok };
  }
  if (paso.tipo === 'eleccion_y_texto' && !(paso.opciones || []).includes(datos.eleccion)) return { ok: false, msg: I.msg };
  const R = INV_REGLAS[paso.id];
  if (R) { const r = revisarTexto(R, datos.texto, { min: paso.min_caracteres || 0 }); return r.ok ? { ok: true, msg: INVERSOR.ok, r } : { ok: false, msg: r.fallos[0], r }; }
  const min = paso.min_caracteres || 0;
  if (largo(datos.texto) < min) return { ok: false, msg: INVERSOR.corto(min) };
  for (const re of I.busca || []) if (!re.test(String(datos.texto || ''))) return { ok: false, msg: I.msg };
  return { ok: true, msg: INVERSOR.ok };
}
export const reglaInversor = (paso) => ({ ...(INV_REGLAS[paso.id] || {}), min: Math.max(INV_REGLAS[paso.id]?.min || 0, paso.min_caracteres || 0) });

// ---------------------------------------------------------------- reto y salida de cada escena
// Devuelve la lista de pasos con su casilla. «listo» = se puede llamar al guardián.
export function reto(esc, s, retoJuego = {}) {
  const ev = s.evid?.[esc.id] || {}; const mi = s.mini?.[esc.id] || {}; const R = retoJuego[esc.id] || [];
  let pasos;
  if (esc.id === 'E1') {
    const cv = revisarCV(ev, mi.cv?.foto); const co = revisarCorreo(txt(ev, 'correo'));
    pasos = [{ t: R[0] || esc.reto[0], ok: cv.completo }, { t: R[1] || esc.reto[1], ok: co.ok }, { t: R[2] || esc.reto[2], ok: co.ok && cv.completo && !!ev._entregado }];
  } else if (esc.id === 'E2') {
    const L = revisarLibreta(ev);
    pasos = [{ t: R[0] || 'Consigue una entrevista.', ok: !!mi.entrevista }, { t: R[1] || esc.reto[0] + ' ' + esc.reto[1], ok: L.ok }, { t: R[2] || esc.reto[2], ok: L.ok && L.eleccion.ok && !!ev._entregado }];
  } else if (esc.id === 'E3') {
    const n = esc.mini.caza.peligros.length; const hall = Object.keys(mi.hallados || {}).length;
    pasos = [{ t: `${esc.reto[0]} (${hall}/${n})`, ok: hall >= n }, { t: R[1] || esc.reto[1], ok: hall >= n }, { t: esc.reto[2], ok: revisarMejora(txt(ev, 'mejora')).ok && revisarResponsable(mi.quien, txt(ev, 'responsable')).ok && !!ev._entregado }];
  } else if (esc.id === 'E4') {
    const I = revisarInforme(ev);
    pasos = [{ t: esc.reto[0], ok: !!mi.cuadranteOk }, { t: esc.reto[1], ok: !!mi.facturaOk }, { t: R[2] || 'Escribe tu informe al jefe de turno.', ok: I.cuadrante.ok && I.factura.ok && !!ev._entregado }];
  } else {
    // E5 nuevo (spin-off, 7 pasos F1–F7): lo aprobado por el inversor está en mini.E5.spin.pasos
    const P = leerSpin(s).pasos || {};
    pasos = PASOS_E5.map((p) => ({ t: p.titulo, ok: !!P[p.id]?.ok }));
  }
  return { pasos, listo: pasos.every((p) => p.ok) };
}

// ---------------------------------------------------------------- escritura propia (anti-pegar / anti-IA)
// No se puede saber con certeza si un texto lo ha escrito una IA. Se registran señales y el profesor ve un aviso.
export function nuevoRegistro() { return { teclas: 0, pegar: 0, saltos: 0, rapido: 0, pestanas: 0, ms: 0, ultimo: 0 }; }
// Una entrada de texto: antes/después (longitudes) y la hora. Devuelve qué señal ha saltado (si alguna).
export function registrarEntrada(reg, { antes = 0, despues = 0, t = Date.now(), tipo = '' } = {}) {
  const r = reg; const d = despues - antes; let senal = null;
  if (/paste|drop/i.test(tipo)) { r.pegar++; return 'pegar'; }
  if (d > 0) r.teclas += Math.min(d, 1);
  if (d > 25) { r.saltos++; senal = 'salto'; }
  if (r.ultimo && t - r.ultimo < 4000) r.ms += t - r.ultimo;
  r.ultimo = t;
  // ritmo: más de 12 caracteres por segundo seguidos durante 3 s no es escribir a mano
  r._v = (r._v || []).filter((x) => t - x.t < 3000); r._v.push({ t, d: Math.max(0, d) });
  const suma = r._v.reduce((n, x) => n + x.d, 0);
  if (!senal && suma > 36 && r._v.length >= 2) { r.rapido++; r._v = []; senal = 'rapido'; }
  return senal;
}
export function limpiarRegistro(reg) { const { _v, ultimo, ...x } = reg || {}; return x; }
// Resumen para el profesor. «aviso» = posible texto no escrito aquí (no es una prueba).
export function sospecha(reg, texto) {
  const r = reg || {}; const n = largo(texto); const motivos = [];
  if (r.pegar) motivos.push(`intentó pegar ${r.pegar} ${r.pegar === 1 ? 'vez' : 'veces'}`);
  if (r.saltos) motivos.push(`texto que aparece de golpe (${r.saltos})`);
  if (r.rapido) motivos.push('escritura demasiado rápida');
  if (n >= 60 && (r.teclas || 0) < n * 0.5) motivos.push('hay más texto que pulsaciones');
  if (r.pestanas) motivos.push(`cambió de pestaña ${r.pestanas} ${r.pestanas === 1 ? 'vez' : 'veces'} mientras escribía`);
  const fuerte = !!(r.saltos || r.rapido || (n >= 60 && (r.teclas || 0) < n * 0.5));
  return { aviso: fuerte || r.pegar > 0 || r.pestanas > 2, fuerte, motivos };
}

// ---------------------------------------------------------------- PIN del profesor
export const pinValido = (p) => /^[0-9]{4,8}$/.test(String(p || '')); // para ENTRAR: el PIN ya puesto puede tener 4 cifras
export const pinNuevoValido = (p) => /^[0-9]{6,8}$/.test(String(p || '')); // para PONER uno nuevo: 6 a 8 cifras

// ---------------------------------------------------------------- resumen para imprimir o entregar (alumno y profesor)
const f2 = (n) => Number(n).toFixed(2).replace('.', ',');
export function resumenAuto(C, s, e, id) {
  const m = s.mini?.[e] || {};
  if (e === 'E3') return `${Object.keys(m.hallados || {}).length} de ${C.escenarios[2].mini.caza.peligros.length} peligros resueltos · ${m.fallos || 0} fallos.`;
  if (id === 'cuadrante') return m.cuadranteOk ? 'Cuadrante correcto: cumple las 3 reglas.' : 'Todavía no está resuelto.';
  if (id === 'factura') return m.facturaOk ? `Error encontrado (IVA). Total correcto: ${f2(C.escenarios[3].mini.factura.total_correcto)} €.` : 'Todavía no está resuelta.';
  if (e === 'E5') return `${aprobadosE5(s)} de ${PASOS_E5.length} pasos aprobados por el inversor.`;
  return '';
}
export function resumenTexto(C, s, abiertas = new Set(), marca = () => '') {
  const A = abiertas instanceof Set ? abiertas : new Set(abiertas || []); const L = [`${C.actividad}`];
  for (const E of C.escenarios) {
    const ev = s.evid?.[E.id] || {}; const m = s.mini?.[E.id] || {};
    L.push('', `${E.id}. ${E.titulo} · ${A.has(E.id) ? 'superada' : 'sin terminar'}`);
    if (E.id === 'E1') { const fo = CV_FOTO.opciones.find((o) => o.id === m.cv?.foto); L.push(`- CV · Foto o avatar: ${fo ? fo.texto : '(sin elegir)'}${ev.cv?.enlace ? ' · Enlace: ' + ev.cv.enlace : ''}`); }
    if (E.id === 'E2') {
      const cur = cursosCV(s); L.push(`- Cursos del Centro de formación: ${cur.length ? cur.join('; ') : 'ninguno'}`);
      const env = Object.entries(m.env || {}); if (env.length) L.push(`- Candidaturas: ${env.map(([id, r]) => `${EMPRESAS.find((e) => e.id === id)?.nombre || id}: ${r.ok ? 'entrevista' : 'rechazo (' + r.motivo + ')'}`).join(' | ')}`);
    }
    if (E.id === 'E5') L.push(...resumenE5(s));
    for (const x of listaTextos(C, E.id, s)) { const v = ev[x.id] || {}; L.push(`- ${x.etiqueta}${marca(v)}: ${v.t || '(vacío)'}`); }
    for (const c of E.evidencia.campos) if (c.tipo === 'automatico') L.push(`- ${c.etiqueta}: ${resumenAuto(C, s, E.id, c.id)}`);
  }
  return L.join('\n');
}
