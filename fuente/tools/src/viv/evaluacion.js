// «Evaluación de vivienda» por niveles, como «Evaluación de circuitos» (src/circ/evaluaciones.js). Módulo puro.
// Cada nivel tiene varios montajes de examen del tablero, sin pasos ni pistas. La nota es la media de los montajes; cada
// montaje se puntúa con una lista FIJA de requisitos (sacada de la solución, igual para todos) repartida en tres partes:
// conexiones, posiciones de los mandos y normas (REBT). Lo que ya cumple el montaje de partida no da puntos; si el alumno lo
// estropea, resta. Las notas (10, 7 con un solo fallo, 0) y los pesos están en NOTA_EXAMEN_TABLERO. Las notas ya guardadas no se recalculan.
// Cada nivel se entrega en su propio documento (v7, v8, v9: ids que las reglas de Firestore ya admiten).
import { practica, modeloInicial, modeloSolucion, comprobarPractica, proyDe } from './practicas.js';
import { conexionesMontaje, posicionesMontaje } from './proyectos.js';
import { sanear } from './modelo.js';

const M = (de, enunciado, averia = null) => ({ de, enunciado, averia });
export const EVALS_VIV = [
  { id: 've1', entrega: 'v7', nivel: 1, title: 'Puntos de luz', sub: 'Interruptor simple y conmutada (circuito C1)', duration: '50 min',
    montajes: [M('vp2', 'Desde el C1 (PIA de 10 A, 1,5 mm²), monta un punto de luz mandado por un <b>interruptor simple</b>, con los empalmes en la caja de registro. El interruptor tiene que cortar la fase.'),
      M('vp3', 'Monta una <b>conmutada</b>: la misma lámpara se enciende y se apaga desde dos conmutadores. La fase entra por el común del primero.')] },
  { id: 've2', entrega: 'v8', nivel: 2, title: 'Schuko y caja de registro', sub: 'Toma con tierra (C2) y empalmes de dos circuitos', duration: '60 min',
    montajes: [M('vp4', 'Desde el C2 (PIA de 16 A, 2,5 mm²), conecta una <b>base schuko</b> con su conductor de protección hasta la barra de tierra.'),
      M('vp5', 'Coloca los <b>conectores</b> de la caja de registro y empalma en ella el punto de luz del C1. El enchufe del C2 va por su propio tubo, con 2,5 mm² y tierra.')] },
  { id: 've3', entrega: 'v9', nivel: 3, title: 'Cuadro y avería', sub: 'Cablear el cuadro y reparar una instalación con fallos', duration: '60 min',
    montajes: [M('vp1', 'Cablea el <b>cuadro</b>: bornero → IGA → diferencial → PIAs C1 y C2, con la tierra a la barra. Entrada por arriba, salida por abajo.'),
      M('vp6', 'Esta instalación completa tiene <b>dos fallos</b> que incumplen el REBT. Pruébala, encuéntralos y repáralos hasta que funcione y cumpla la norma.', 'cuadro')] },
];
export const evalVivDe = (id) => EVALS_VIV.find((e) => e.id === id) || null;
export const evalVivPorEntrega = (pr) => EVALS_VIV.find((e) => e.entrega === pr) || null;
export const practicaDeMontaje = (mt) => practica(mt.de);
// Montaje de partida del examen: el de la práctica (piezas sin cables) o, en la avería, la solución con dos fallos:
// el retorno de la lámpara en azul (color del neutro, ITC-BT-19) y la base sin su conductor de protección (ITC-BT-18).
export function modeloExamen(mt) {
  const Pr = practica(mt.de); if (!mt.averia) { const m = modeloInicial(Pr); m.examen = true; return m; }
  const m = modeloSolucion(Pr); const r = m.cables.find((c) => c.id === 'r2'); if (r) r.color = 'azul';
  m.cables = m.cables.filter((c) => c.id !== 'epe'); m.examen = true; return sanear(m);
}
// Nota de cada montaje del examen del tablero (decisión del profesor, 16/12/2026). Todo en esta constante:
// · completo: funciona y cumple el REBT → 10.
// · unFallo: le falta UN solo arreglo para estar bien (un cable que falta o sobra, un cable con el color, la sección o
//   las puntas mal, o una pieza sin atornillar) → 7. En la avería (vp6), reparar uno de los dos fallos es esto mismo.
//   Nunca baja de minUnFallo ni pasa de maxUnFallo.
// · con dos fallos o más: la parte proporcional (pesos por conexiones, posiciones y REBT; lo que ya cumplía el montaje
//   de partida no da puntos) y como mucho topeVariosFallos, para que más fallos nunca den más nota. Sin arreglar nada → 0.
export const NOTA_EXAMEN_TABLERO = Object.freeze({
  completo: 10, unFallo: 7, minUnFallo: 6, maxUnFallo: 9, topeVariosFallos: 6, nada: 0,
  pesos: Object.freeze({ conexiones: 0.6, posiciones: 0.1, rebt: 0.3 }),
});
// Se mantienen por compatibilidad (los pesos solo cuentan con dos fallos o más).
export const PESOS_EXAMEN_TABLERO = NOTA_EXAMEN_TABLERO.pesos;
const claveItems = (items) => { const n = {}; return items.filter((x) => x.k !== 'funciona').map((x) => { const k = x.k || ('t:' + String(x.t).split(':')[0]); n[k] = (n[k] || 0) + 1; return { key: `${k}#${n[k]}`, ok: !!x.ok, t: x.t }; }); };
const _req = new Map();
// Requisitos fijos de un montaje (los de la solución) y lo que ya cumple el de partida. Se calcula una vez por montaje.
export function requisitosMontaje(mt, opts = {}) {
  const id = `${mt.de}|${mt.averia || ''}|${opts.realista !== false}`; if (_req.has(id)) return _req.get(id);
  const Pr = practica(mt.de), P = proyDe(Pr), sol = modeloSolucion(Pr), ini = modeloExamen(mt);
  const rs = claveItems(comprobarPractica(Pr, sol, opts).items), ri = new Map(claveItems(comprobarPractica(Pr, ini, opts).items).map((x) => [x.key, x.ok]));
  const ci = conexionesMontaje(P, ini), pi = posicionesMontaje(P, ini);
  const R = { rebt: rs.map((x) => ({ key: x.key, ini: !!ri.get(x.key) })), conexiones: ci.req.map((key, i) => ({ key, ini: !!ci.hechas[i] })), sobranIni: ci.sobran,
    posiciones: pi.req.map((key, i) => ({ key, ini: !!pi.ok[i] })), extrasIni: new Set([...ri].filter(([k, ok]) => !ok && !rs.some((x) => x.key === k)).map(([k]) => k)) };
  _req.set(id, R); return R;
}
// Una parte: ganados (lo que no cumplía y ahora cumple) menos perdidos (lo que cumplía y ahora no), sobre lo que había por hacer
function parte(lista, estado) {
  let gan = 0, per = 0; const porHacer = lista.filter((x) => !x.ini).length;
  lista.forEach((x, i) => { if (!x.ini && estado[i]) gan++; if (x.ini && !estado[i]) per++; });
  return { total: lista.length, porHacer, gan, per };
}
export function notaMontaje(mt, m, opts = {}, pesos = PESOS_EXAMEN_TABLERO) {
  const Pr = practica(mt.de), P = proyDe(Pr); const Q = requisitosMontaje(mt, opts);
  const items = claveItems(comprobarPractica(Pr, m, opts).items); const porKey = new Map(items.map((x) => [x.key, x.ok]));
  const c = conexionesMontaje(P, m), p = posicionesMontaje(P, m);
  const partes = {
    conexiones: parte(Q.conexiones, c.hechas), posiciones: parte(Q.posiciones, p.ok),
    rebt: parte(Q.rebt, Q.rebt.map((x) => !!porKey.get(x.key))),
  };
  partes.conexiones.per += Math.max(0, c.sobran - Q.sobranIni); // uniones de más: cada una resta como una que falta
  partes.rebt.per += items.filter((x) => !x.ok && !Q.rebt.some((r) => r.key === x.key) && !Q.extrasIni.has(x.key)).length; // normas que solo aparecen al fallar
  let suma = 0, peso = 0, resta = 0;
  for (const [k, d] of Object.entries(partes)) {
    const w = pesos[k] || 0;
    if (mt.averia && k !== 'rebt') { d.gan = 0; d.porHacer = 0; }
    if (d.porHacer) { d.valor = Math.max(0, Math.min(1, (d.gan - d.per) / d.porHacer)); suma += w * d.valor; peso += w; }
    else { d.valor = null; if (d.per) resta += w * Math.min(1, d.per / (d.total || 1)); }
  }
  let score = peso ? Math.max(0, suma / peso - resta) : 0;
  return { score, partes };
}
// Arreglos sueltos que se prueban para saber si al montaje le falta UN solo arreglo: añadir un cable de la solución,
// quitar un cable del alumno, poner a un cable el color, la sección y las puntas de la solución, o atornillar una pieza.
const mismoPar = (c, d) => (c.a.p === d.a.p && c.a.t === d.a.t && c.b.p === d.b.p && c.b.t === d.b.t) || (c.a.p === d.b.p && c.a.t === d.b.t && c.b.p === d.a.p && c.b.t === d.a.t);
function* arreglosSueltos(m, sol) {
  const cs = m.cables || []; let n = 0;
  for (const s of sol.cables) {
    const k = cs.findIndex((c) => mismoPar(c, s));
    if (k < 0) { const x = structuredClone(m); x.cables.push({ ...structuredClone(s), id: 'arr' + n++ }); yield x; continue; }
    const c = cs[k]; const al = c.a.p === s.a.p && c.a.t === s.a.t;
    const ea = al ? s.ea : s.eb, eb = al ? s.eb : s.ea;
    if (c.color !== s.color || c.sec !== s.sec || JSON.stringify(c.ea) !== JSON.stringify(ea) || JSON.stringify(c.eb) !== JSON.stringify(eb)) {
      const x = structuredClone(m); Object.assign(x.cables[k], { color: s.color, sec: s.sec, ea: structuredClone(ea), eb: structuredClone(eb) }); yield x;
    }
  }
  for (let k = 0; k < cs.length; k++) { const x = structuredClone(m); x.cables.splice(k, 1); yield x; }
  for (let k = 0; k < (m.parts || []).length; k++) if ('fijado' in m.parts[k] && !m.parts[k].fijado) { const x = structuredClone(m); x.parts[k].fijado = true; yield x; }
}
// Bien del todo: funciona, cumple el REBT y están todas las uniones de la solución (el simulador no nota algunas que faltan,
// como el puente de neutro al C2 o la tierra del bornero a la barra).
function estaBien(Pr, m, opts) { return comprobarPractica(Pr, m, opts).ok && conexionesMontaje(proyDe(Pr), m).hechas.every(Boolean); }
export function aUnArreglo(mt, m, opts = {}) {
  const Pr = practica(mt.de), sol = modeloSolucion(Pr);
  for (const x of arreglosSueltos(m, sol)) if (estaBien(Pr, x, opts)) return true;
  return false;
}
export function corregirMontaje(mt, m, opts = {}, nota = NOTA_EXAMEN_TABLERO) {
  const Pr = practica(mt.de); const mm = m || modeloExamen(mt); const R = comprobarPractica(Pr, mm, opts);
  const n = R.items.length, bien = R.items.filter((x) => x.ok).length;
  const funciona = !!R.items[0]?.ok && !R.items.some((x) => !x.ok && /^No funciona|sin fase|no le llegan/i.test(x.t));
  const N = notaMontaje(mt, mm, opts, nota.pesos);
  let score, caso;
  if (R.ok && estaBien(Pr, mm, opts)) { score = nota.completo / 10; caso = 'completo'; }
  else if (aUnArreglo(mt, mm, opts)) { score = Math.max(nota.minUnFallo, Math.min(nota.maxUnFallo, nota.unFallo)) / 10; caso = 'unFallo'; }
  else { score = Math.min(N.score, nota.topeVariosFallos / 10); caso = 'variosFallos'; }
  return { ok: R.ok, funciona, items: R.items.map((x) => ({ t: x.t, ok: !!x.ok })), bien, n, score, caso, partes: N.partes };
}
export function corregirNivelViv(ev, modelos, opts = {}) {
  const montajes = ev.montajes.map((mt, k) => ({ titulo: practica(mt.de).title, ...corregirMontaje(mt, modelos?.[k], opts) }));
  const media = montajes.reduce((a, c) => a + c.score, 0) / (montajes.length || 1);
  return { montajes, nota: Math.round(media * 100) / 10, correctos: montajes.filter((c) => c.ok).length, ok: montajes.every((c) => c.ok) };
}
