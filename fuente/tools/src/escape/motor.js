// Escape room «Sobrevive a la vida real»: lógica pura (sin DOM ni Firebase). Probada en escape_test.mjs.
import { CV_BLOQUES, CORREO, EMPRESAS, EMPRESA_OK, INVERSOR } from './extra.js';

export const ESCENAS = ['E1', 'E2', 'E3', 'E4', 'E5'];
export const VERSION = 1;
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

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
export function escenasPermitidas(abiertas) {
  const A = abiertas instanceof Set ? abiertas : new Set(abiertas || []);
  const ok = ['E1'];
  for (let i = 0; i < ESCENAS.length - 1; i++) { if (A.has(ESCENAS[i])) ok.push(ESCENAS[i + 1]); else break; }
  return ok;
}
// Una escena pedida (por URL o por el estado guardado) solo vale si está permitida; si no, la última permitida.
export function escenaPermitida(pedida, abiertas) {
  const ok = escenasPermitidas(abiertas);
  return ok.includes(pedida) ? pedida : ok[ok.length - 1];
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
// Enviar el CV y el correo a una empresa del mapa (E2). Devuelve si te llaman y, si no, por qué.
export function postular(cv, correo, empresaId) {
  const e = EMPRESAS.find((x) => x.id === empresaId); if (!e) return { ok: false, motivo: 'Esa empresa no existe.' };
  const r = evaluarCV(cv);
  if (!r.completo) return { ok: false, motivo: `Tu CV está incompleto. Falta: ${r.faltan.join(', ')}.` };
  if (r.trampas.length) return { ok: false, motivo: r.trampas[0].motivo };
  const c = evaluarCorreo(correo);
  if (c.problemas.length) return { ok: false, motivo: CORREO.rechazos[c.problemas[0]] };
  if (e.imposible) return { ok: false, motivo: e.sinPide };
  const falta = (e.pide || []).filter((t) => !r.tags.has(t));
  if (falta.length) return { ok: false, motivo: e.sinPide };
  return { ok: true, motivo: EMPRESA_OK };
}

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
    if (largo(datos.texto) < (I.minNombre || 3) || !datos.logo) return { ok: false, msg: I.msg };
    return { ok: true, msg: INVERSOR.ok };
  }
  if (paso.tipo === 'eleccion_y_texto' && !(paso.opciones || []).includes(datos.eleccion)) return { ok: false, msg: I.msg };
  const min = paso.min_caracteres || 0;
  if (largo(datos.texto) < min) return { ok: false, msg: INVERSOR.corto(min) };
  for (const re of I.busca || []) if (!re.test(String(datos.texto || ''))) return { ok: false, msg: I.msg };
  if (I.departamentos) { const m = new Set((String(datos.texto || '').match(I.departamentos) || []).map(norm)); if (m.size < 2) return { ok: false, msg: I.msg }; }
  return { ok: true, msg: INVERSOR.ok };
}

// ---------------------------------------------------------------- reto y salida de cada escena
// Devuelve la lista de pasos con su casilla. «listo» = se puede llamar al guardián.
export function reto(esc, s, retoJuego = {}) {
  const ev = s.evid?.[esc.id] || {}; const mi = s.mini?.[esc.id] || {};
  const campoOk = (c) => campoTextoOk(c, ev[c.id]?.t);
  const textos = esc.evidencia.campos.filter((c) => c.tipo === 'texto');
  let pasos;
  if (esc.id === 'E1') {
    const cv = evaluarCV(mi.cv || {});
    pasos = [{ t: retoJuego.E1?.[0] || esc.reto[0], ok: cv.completo }, { t: retoJuego.E1?.[1] || esc.reto[1], ok: textos.every(campoOk) }, { t: retoJuego.E1?.[2] || esc.reto[2], ok: !!ev._entregado }];
  } else if (esc.id === 'E2') {
    pasos = [{ t: (retoJuego.E2 || [])[0] || 'Consigue una entrevista.', ok: !!mi.entrevista }, { t: esc.reto[0] + ' ' + esc.reto[1], ok: campoOk(textos[0] || {}) }, { t: esc.reto[2], ok: campoOk(textos[1] || {}) && !!ev._entregado }];
  } else if (esc.id === 'E3') {
    const n = esc.mini.caza.peligros.length; const hall = Object.keys(mi.hallados || {}).length;
    pasos = [{ t: `${esc.reto[0]} (${hall}/${n})`, ok: hall >= n }, { t: esc.reto[1], ok: hall >= n }, { t: esc.reto[2], ok: textos.every(campoOk) && !!ev._entregado }];
  } else if (esc.id === 'E4') {
    pasos = [{ t: esc.reto[0], ok: !!mi.cuadranteOk }, { t: esc.reto[1], ok: !!mi.facturaOk }];
  } else {
    const P = esc.mini.empresa.pasos;
    pasos = P.map((p, i) => ({ t: esc.reto[i] || p.etiqueta, ok: !!mi.pasos?.[p.id]?.ok }));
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
export const pinValido = (p) => /^[0-9]{4,8}$/.test(String(p || ''));
