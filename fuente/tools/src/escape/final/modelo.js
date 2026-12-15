// Lógica pura de lo final (sin DOM ni Firebase): ODS, criterios de la rúbrica, «Mi historia», línea del tiempo y votos.
// Probada en fuente/tools/escape_final_test.mjs. Los textos de aquí son editables.
import { revisarTexto, listaTextos, sospecha } from '../motor.js';
import { PASOS_E5 as PASOS_SPIN, textosE5 } from '../e5/modelo.js';
import { fichaE5, PASOS_E5 } from './e5.js';

export const ESC = ['E1', 'E2', 'E3', 'E4', 'E5'];
export const PUERTA_FINAL = 'H'; // escapeAbre/{al}_H: el profesor valida «Mi historia» (H6)
export const TITULOS = { E1: 'Mi habitación (CV)', E2: 'La ciudad (buscar empleo)', E3: 'Mi primer día (taller)', E4: 'Jefe de turno', E5: 'Mi propia empresa', H: 'Mi historia' };

// ---------------------------------------------------------------- los 17 ODS (colores oficiales de la ONU; iconos de línea propios)
export const ODS = [
  [1, 'Fin de la pobreza', '#E5243B', 'hand'], [2, 'Hambre cero', '#DDA63A', 'cooking-pot'], [3, 'Salud y bienestar', '#4C9F38', 'biceps-flexed'],
  [4, 'Educación de calidad', '#C5192D', 'graduation-cap'], [5, 'Igualdad de género', '#FF3A21', 'users'], [6, 'Agua limpia y saneamiento', '#26BDE2', 'cloud'],
  [7, 'Energía limpia', '#FCC30B', 'sun'], [8, 'Trabajo decente y economía', '#A21942', 'briefcase'], [9, 'Industria e innovación', '#FD6925', 'factory'],
  [10, 'Menos desigualdades', '#DD1367', 'arrow-left-right'], [11, 'Ciudades sostenibles', '#FD9D24', 'building'], [12, 'Consumo responsable', '#BF8B2E', 'recycle'],
  [13, 'Acción por el clima', '#3F7E44', 'thermometer'], [14, 'Vida submarina', '#0A97D9', 'fish'], [15, 'Vida en la tierra', '#56C02B', 'trees'],
  [16, 'Paz y justicia', '#00689D', 'landmark'], [17, 'Alianzas', '#19486A', 'link'],
].map(([n, nombre, color, icono]) => ({ n, nombre, color, icono }));
export const odsDe = (n) => ODS.find((o) => o.n === +n) || null;

// ---------------------------------------------------------------- rúbrica por criterios (A6). Evidencia: paso del E5, E3, voto o escaparate.
// ev: { t: 'E5', paso: 'F4' } | { t: 'E3' } | { t: 'voto' } | { t: 'escaparate' }
// Códigos corregidos (diciembre de 2026, t309u). Antes: 1.d equipo, 3.a empresa y producto, 3.c spin-off, 3.d organización,
// 3.e tecnologías, 4.a riesgos del puesto, 5.c ODS. Las rúbricas guardadas con los códigos antiguos se convierten al leerlas
// (migrarCrit), una sola vez: la marca crit._v = 2 dice que ya están en los códigos nuevos.
export const CRITERIOS = [
  { id: '1.d', que: 'Relaciona su producto con un ODS', ev: [{ t: 'E5', paso: 'F7' }, { t: 'voto' }] },
  { id: '1.g', que: 'Expone su empresa en el escaparate (1-2 minutos)', ev: [{ t: 'escaparate' }] },
  { id: '3.a', que: 'Qué es una spin-off: diferencias, ventajas e inconvenientes', ev: [{ t: 'E5', paso: 'F3' }] },
  { id: '3.b', que: 'Ficha de su empresa en el escaparate y valoración de la clase', ev: [{ t: 'escaparate' }, { t: 'voto' }] },
  { id: '3.c', que: 'Organización (lineal o circular) y organigrama', ev: [{ t: 'E5', paso: 'F4' }] },
  { id: '3.d', que: 'Tecnologías para competir y competidores', ev: [{ t: 'E5', paso: 'F5' }] },
  { id: '3.e', que: 'Producto innovador: empresa real del sector y producto que la mejora', ev: [{ t: 'E5', paso: 'F1' }, { t: 'E5', paso: 'F2' }] },
  { id: '4.a', que: 'Responsabilidad de la empresa y de los trabajadores en un entorno de trabajo seguro', ev: [{ t: 'E3' }, { t: 'E5', paso: 'F6' }] },
  { id: '4.b', que: 'Distingue protección colectiva y EPI', ev: [{ t: 'E3' }, { t: 'E5', paso: 'F6' }] },
  { id: '4.c', que: 'Obligaciones de empresa y trabajador; coste de los EPI', ev: [{ t: 'E5', paso: 'F6' }] },
  { id: '4.d', que: 'Propone medidas y mejoras de seguridad', ev: [{ t: 'E3' }, { t: 'E5', paso: 'F6' }] },
  { id: '5.c', que: 'Transmite información a su equipo: presenta la empresa y reparte una tarea', ev: [{ t: 'E5', paso: 'F7' }] },
];
export const VERSION_RUBRICA = 2;
// Código antiguo → código nuevo (todos a la vez). 1.g, 3.b, 4.a, 4.b, 4.c y 4.d no cambian.
export const CAMBIO_CODIGOS = { '1.d': '5.c', '3.a': '3.e', '3.c': '3.a', '3.d': '3.c', '3.e': '3.d', '5.c': '1.d' };
const puntuado = (v) => v != null && v !== '' && Number.isFinite(+v);
// Convierte una rúbrica guardada a los códigos nuevos sin tocar los valores. Si ya lleva la marca, no hace nada.
// La 4.a antigua (riesgos del puesto) se conserva, pero el criterio 4.a ha cambiado: se avisa «revisar».
export function migrarCrit(crit) {
  const c = crit && typeof crit === 'object' ? crit : {};
  if (+c._v >= VERSION_RUBRICA) return { crit: { ...c }, convertida: false, revisar: [] };
  const out = {}; for (const [k, v] of Object.entries(c)) { if (k === '_v') continue; out[CAMBIO_CODIGOS[k] || k] = v; }
  out._v = VERSION_RUBRICA;
  return { crit: out, convertida: true, revisar: puntuado(c['4.a']) ? ['4.a'] : [] };
}
// Rúbrica leída de Firestore → la misma con los códigos nuevos (no se escribe nada; se guarda así cuando el profesor pulsa Guardar)
export function migrarRubrica(r) {
  if (!r || typeof r !== 'object') return r; if (r._migrada) return r;
  const M = migrarCrit(r.crit); return { ...r, crit: M.crit, revisar: M.revisar, convertida: M.convertida, _migrada: true };
}
// Niveles de cada criterio. Un valor guardado que no sea de estos (por ejemplo un 3 de antes) se respeta tal cual.
export const NIVELES = [[0, 'No hecho'], [2.5, 'Insuficiente'], [5, 'Suficiente'], [7.5, 'Bien'], [10, 'Excelente']];
// Nota = media de los criterios puntuados (los que están en blanco no cuentan y se avisa de cuáles faltan). Copia o IA = 0.
export function notaRubrica(r = {}) {
  const P = migrarCrit(r.crit).crit; const hechos = CRITERIOS.filter((c) => puntuado(P[c.id]));
  const faltanIds = CRITERIOS.filter((c) => !puntuado(P[c.id])).map((c) => c.id); const faltan = faltanIds.length;
  if (r.autoria === 'copia') return { nota: 0, faltan, faltanIds, media: 0, copia: true };
  if (!hechos.length) return { nota: null, faltan, faltanIds, media: null };
  const media = hechos.reduce((a, c) => a + Math.max(0, Math.min(10, +P[c.id])), 0) / hechos.length;
  const red = Math.round(media * 100) / 100;
  return { nota: red, media: red, faltan, faltanIds };
}
// Avisos de «posible texto no escrito por el alumno» (pegar, texto de golpe, escritura muy rápida…), uno por campo, con la
// escena, el campo y si ese campo puntúa en la rúbrica (y en qué criterios). Son INDICIOS, no pruebas.
export function avisosTexto(s = {}, C = null) {
  const porEv = {}; for (const c of CRITERIOS) for (const e of c.ev) { const k = e.t === 'E5' ? 'E5:' + e.paso : e.t; (porEv[k] ||= []).push(c.id); }
  const nPaso = Object.fromEntries(PASOS_SPIN.map((p) => [p.id, p.n])); const out = [];
  for (const esc of ESC) {
    const ev = s.evid?.[esc] || {}; const etq = new Map();
    if (C) { try { for (const x of listaTextos(C, esc, s)) etq.set(x.id, x); } catch (e) { /* contenido incompleto: se usa el id */ } }
    if (esc === 'E5') for (const x of textosE5(s)) etq.set(x.id, x);
    for (const [id, v] of Object.entries(ev)) {
      if (!v || typeof v !== 'object' || !v.r) continue; const so = sospecha(v.r, v.t); if (!so.aviso) continue;
      const x = etq.get(id); const paso = x?.paso ? nPaso[x.paso] : null;
      const campo = x?.etiqueta || (id === ID_CONCL ? 'Mi historia · conclusión' : id.startsWith('fin_') ? `Mi historia · frase de ${id.slice(4)}` : id);
      const criterios = esc === 'E3' ? porEv.E3 || [] : paso ? porEv['E5:' + paso] || [] : [];
      out.push({ escena: esc, titulo: TITULOS[esc], id, campo, paso, motivos: so.motivos, fuerte: so.fuerte, puntua: criterios.length > 0, criterios });
    }
  }
  return out;
}
// Todas las evidencias escritas de un alumno que puntúan (E3 y los 7 pasos del E5), con las vacías («Sin hacer») y el % hecho
export function evidenciasAlumno(s = {}, C = null) {
  const L = []; const nPaso = Object.fromEntries(PASOS_SPIN.map((p) => [p.id, p.n]));
  const pel = C?.escenarios?.[2]?.mini?.caza?.peligros || []; const e3 = s.evid?.E3 || {}; const vistos = new Set();
  if (C) { try { for (const x of listaTextos(C, 'E3', s)) { vistos.add(x.id); L.push({ escena: 'E3', paso: null, id: x.id, campo: x.etiqueta, t: String(e3[x.id]?.t || '').trim() }); } } catch (e) { /* sin contenido */ } }
  for (const p of pel) if (!vistos.has('pel_' + p.id)) L.push({ escena: 'E3', paso: null, id: 'pel_' + p.id, campo: 'Peligro · ' + p.objeto, t: String(e3['pel_' + p.id]?.t || '').trim() });
  const e5 = s.evid?.E5 || {}; for (const x of textosE5(s)) L.push({ escena: 'E5', paso: nPaso[x.paso] || null, id: x.id, campo: x.etiqueta, t: String(e5[x.id]?.t || '').trim() });
  for (const x of L) x.vacio = !x.t;
  const hechos = L.filter((x) => !x.vacio).length;
  return { campos: L, hechos, total: L.length, pct: L.length ? Math.round((hechos / L.length) * 100) : 0 };
}
// Cola del guardián: qué espera el alumno y qué tiene que hacer el profesor, en palabras
export function explicaEstado({ llama = null, repite = false, terminado = false } = {}) {
  if (llama) return { estado: 'Llama', espera: `Ha terminado ${llama.esc === 'H' ? '«Mi historia»' : 'la escena ' + llama.esc} y espera delante de la puerta a que se la abras.`,
    haz: 'Pulsa su fila, lee la pregunta del guardián y sus textos. Si está bien, «Abrir puerta». Si hay que corregir algo, escribe una línea y pulsa «Repetir».' };
  if (repite) return { estado: 'Repetir', espera: 'Le has pedido que corrija algo: está rehaciendo la escena y verá tu comentario.', haz: 'Nada por ahora. Cuando lo corrija volverá a llamar.' };
  if (terminado) return { estado: 'Terminado', espera: 'Ha abierto todas las puertas.', haz: 'Puntúa su rúbrica en «Final» cuando quieras.' };
  return { estado: 'Jugando', espera: 'Está jugando: todavía no te necesita.', haz: 'Nada. Cuando termine la escena, aparecerá arriba con «Llama».' };
}
export const etiquetaEvidencia = (e) => (e.t === 'E5' ? `E5 · ${e.paso} ${PASOS_E5.find((p) => p.id === e.paso)?.titulo || ''}` : e.t === 'E3' ? 'E3 · Taller (peligros y parte)' : e.t === 'voto' ? 'Votación ODS de la clase' : 'Modo escaparate');

// ---------------------------------------------------------------- «Mi historia» (H2–H4): reglas de los textos
const frases = (t) => String(t || '').split(/[.!?\n]+/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 3).length;
export const REGLA_FRASE = { min: 80, palabras: 15, pide: [{ chip: '2 frases o más', msg: 'Escribe al menos 2 frases: qué tenías que hacer y cómo lo hiciste.', fn: (t) => frases(t) >= 2 }] };
export const REGLA_CONCLUSION = {
  min: 240, palabras: 45,
  pide: [
    { chip: '4 frases o más', msg: 'Escribe al menos 4 frases (4 líneas).', fn: (t) => frases(t) >= 4 },
    { chip: 'Buscar trabajo', msg: 'Di qué has aprendido sobre buscar trabajo (CV, ofertas, entrevista…).', re: /(trabaj|empleo|curricul|\bcv\b|oferta|entrevista|carta)/ },
    { chip: 'Trabajar seguro', msg: 'Di qué has aprendido sobre trabajar seguro (riesgos, EPI…).', re: /(segur|riesgo|\bepi|prevenc|peligro|proteg)/ },
    { chip: 'Crear una empresa', msg: 'Di qué has aprendido sobre crear una empresa.', re: /(empresa|spin|negocio|emprend|producto)/ },
  ],
};
export const idFrase = (e) => 'fin_' + e; export const ID_CONCL = 'fin_concl';
// Estado de «Mi historia»: qué falta para generar el informe y llamar al guardián.
export function revisarHistoria(s = {}) {
  const ev = s.evid?.E5 || {}; const F = s.mini?.final || {}; const faltan = [];
  const frasesOk = {}; for (const e of ESC) { frasesOk[e] = revisarTexto(REGLA_FRASE, ev[idFrase(e)]?.t).ok; if (!frasesOk[e]) faltan.push(`Escribe tu frase de ${TITULOS[e]}`); }
  const estrellas = {}; for (const e of ESC) { const n = +F.estrellas?.[e]; estrellas[e] = n >= 1 && n <= 5 ? n : 0; if (!estrellas[e]) faltan.push(`Ponte estrellas en ${TITULOS[e]}`); }
  const concl = revisarTexto(REGLA_CONCLUSION, ev[ID_CONCL]?.t); if (!concl.ok) faltan.push('Termina tu conclusión');
  return { ok: !faltan.length, faltan, frasesOk, estrellas, concl, informe: !!F.informe?.ms };
}

// ---------------------------------------------------------------- línea del tiempo (H1)
// fechas: { E1: ms, … } de escapeAbre (servidor); s.log.puertas (navegador) si falta. rep: escapeProf.repetir.
export function lineaTiempo(s = {}, { fechas = {}, abiertas = [], repetir = {}, noSuperadas = [], C = null } = {}) {
  const A = new Set(abiertas); const NS = new Set(noSuperadas); const L = s.log || {}; const m = s.mini || {};
  const out = [{ id: 'inicio', titulo: 'Empieza el reto', fecha: +L.inicio || null, estado: 'hecho', detalle: '' }];
  for (const e of ESC) {
    const fecha = +fechas[e] || +L.puertas?.[e] || null; const rep = Math.max(+L.repN?.[e] || 0, repetir?.[e] ? 1 : 0); const llam = +L.llamN?.[e] || 0;
    let det = '';
    if (e === 'E3') { const n = Object.keys(m.E3?.hallados || {}).length; const T = C?.escenarios?.[2]?.mini?.caza?.peligros?.length || 6; det = `${n}/${T} peligros resueltos · ${fallos(m.E3?.fallos)}`; }
    if (e === 'E4') det = `Cuadrante ${m.E4?.cuadranteOk ? 'correcto' : 'sin resolver'} · factura ${m.E4?.facturaOk ? 'correcta' : 'sin resolver'} · ${fallos((m.E4?.facFallos || 0) + (m.E4?.cuaFallos || 0))}`;
    if (e === 'E5') { const f = fichaE5(s); det = `${Object.values(f.pasos).filter(Boolean).length}/7 pasos aprobados por el inversor`; }
    const estado = NS.has(e) ? 'nosup' : A.has(e) ? 'hecho' : 'pendiente';
    out.push({ id: e, titulo: TITULOS[e], fecha, estado, repite: rep, llamadas: llam, detalle: det });
  }
  const fh = +fechas.H || +L.puertas?.H || null;
  out.push({ id: 'H', titulo: 'Mi historia validada', fecha: fh, estado: A.has('H') ? 'hecho' : 'pendiente', repite: +L.repN?.H || 0, detalle: '' });
  return out;
}
const fallos = (n) => `${+n || 0} ${+n === 1 ? 'fallo' : 'fallos'}`;
export const fechaCorta = (ms) => (ms ? new Date(ms).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

// ---------------------------------------------------------------- votos del escaparate (G3)
export const MAX_COMENTARIO = 140;
export const idVoto = (a, de) => `${a}__${de}`;
export function votoValido(v = {}, { yo, presentado } = {}) {
  if (!presentado) return 'No hay nadie en el escaparate ahora.';
  if (yo && yo === presentado) return 'No puedes votarte a ti mismo.';
  if (!(Number.isInteger(+v.ods) && +v.ods >= 1 && +v.ods <= 17)) return 'Elige un ODS.';
  const c = String(v.com || '').trim();
  if (c.length < 10) return 'Escribe un comentario corto (10 letras o más).';
  if (c.length > MAX_COMENTARIO) return `Máximo ${MAX_COMENTARIO} letras.`;
  return '';
}
export function recuento(votos = []) {
  const cuenta = {}; for (const v of votos) { const n = +v.ods; if (n >= 1 && n <= 17) cuenta[n] = (cuenta[n] || 0) + 1; }
  const orden = Object.entries(cuenta).map(([n, k]) => ({ n: +n, k })).sort((a, b) => b.k - a.k || a.n - b.n);
  return { total: votos.length, cuenta, top: orden[0] || null, orden, comentarios: votos.map((v) => String(v.com || '').trim()).filter(Boolean) };
}

// Pasos del E5 hechos (para el local amueblado)
export const pasosHechos = (s) => { const f = fichaE5(s); return PASOS_E5.filter((p) => f.pasos[p.id]); };
export { fichaE5, PASOS_E5 };

// Reglas nuevas de Firestore sin desplegar (votos, rúbrica, puerta «H»): se detecta el permiso denegado y se avisa sin romper nada.
export const esPermiso = (e) => /permission|insufficient/i.test(String(e?.code || e?.message || e || ''));
export const AVISO_REGLAS = 'Faltan las reglas nuevas de Firestore (votos, rúbrica y puerta de «Mi historia»). Despliega el archivo reglas-firebase-listas-final.txt y recarga. Mientras tanto no se pierde nada: lo demás funciona.';
