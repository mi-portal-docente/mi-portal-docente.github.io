// Prácticas guiadas que el profesor desbloquea una a una (módulo puro, probado en guiadas_test.mjs).
// Se guarda como un elemento más de la lista «apartados» del grupo (y de su código), que los alumnos ya
// reciben en directo: «guiadas:c1,c2,c13». Sin ese elemento, el grupo trabaja como siempre (todas abiertas).
// Así no hace falta cambiar las reglas de Firestore (apartados es una lista corta de textos).
import { vencida, escribirFin } from '../lms/cierres.js';
export const PREFIJO = 'guiadas:';
export const esToken = (x) => typeof x === 'string' && x.startsWith(PREFIJO);
export function leerGuiadas(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find(esToken);
  if (t == null) return null;
  return new Set(t.slice(PREFIJO.length).split(',').map((x) => x.trim()).filter((x) => /^[a-z0-9_-]{1,20}$/i.test(x)));
}
export function escribirGuiadas(apartados, ids) {
  const resto = (Array.isArray(apartados) ? apartados : []).filter((x) => !esToken(x));
  if (ids == null) return resto;
  return [...resto, PREFIJO + [...new Set(ids)].join(',')];
}
export const guiadaAbierta = (apartados, id) => { const s = leerGuiadas(apartados); return !s || s.has(id); };
export const sinTokens = (apartados) => (Array.isArray(apartados) ? apartados : []).filter((x) => !esToken(x) && !esTokenEv(x) && !(typeof x === 'string' && (x.startsWith('evfin:') || x.startsWith('cierre:') || x.startsWith('vivienda:') || x.startsWith('vivev:') || x.startsWith('union:') || x.startsWith('baja:') || x.startsWith('cerradas:') || x.startsWith('evop:'))));
// «Evaluación de circuitos»: los niveles (n1, n2…) van en otro token, «evaluacion:n1,n2». A diferencia de
// las prácticas guiadas, sin token están TODOS cerrados para los alumnos: el profesor abre cada nivel.
export const PREFIJO_EV = 'evaluacion:';
export const esTokenEv = (x) => typeof x === 'string' && x.startsWith(PREFIJO_EV);
export function leerEvaluaciones(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find(esTokenEv);
  return new Set(t == null ? [] : t.slice(PREFIJO_EV.length).split(',').map((x) => x.trim()).filter((x) => /^[a-z0-9_-]{1,20}$/i.test(x)));
}
export function escribirEvaluaciones(apartados, ids) {
  const resto = (Array.isArray(apartados) ? apartados : []).filter((x) => !esTokenEv(x));
  const L = [...new Set(ids || [])]; return L.length ? [...resto, PREFIJO_EV + L.join(',')] : resto;
}
// Abierta = la abrió el profesor y no ha pasado su hora de cierre («evfin:», lms/cierres.js).
export const evaluacionAbierta = (apartados, id, ahora) => leerEvaluaciones(apartados).has(id) && !vencida(apartados, id, ahora);
// Candado rápido del profesor en la lista del laboratorio: abre o cierra UNA práctica guiada (cN, y con ella su
// autónoma aN) o un nivel de evaluación (nN) para un grupo. Usa los mismos tokens que el panel (Grupos →
// «Prácticas guiadas»), así los dos quedan sincronizados. Si el grupo aún no tenía el control de guiadas
// (todas abiertas), al cerrar una se activa con todas las demás abiertas.
export function alternarBloqueo(apartados, id, abrir, idsGuiadas, idsEval) {
  if (/^n\d+$/.test(id)) { const s = leerEvaluaciones(apartados); if (abrir) s.add(id); else s.delete(id); return escribirFin(escribirEvaluaciones(apartados, idsEval.filter((x) => s.has(x))), id, null); }
  const s0 = leerGuiadas(apartados); if (!s0 && abrir) return (Array.isArray(apartados) ? apartados : []).slice();
  const s = s0 ? new Set(s0) : new Set(idsGuiadas); if (abrir) s.add(id); else s.delete(id);
  return escribirGuiadas(apartados, idsGuiadas.filter((x) => s.has(x)));
}
// «Instalación de vivienda»: prácticas del tablero (vp1, vp2…) que el profesor abre una a una. Mismo criterio que
// las guiadas de Circuitos (sin token, todas abiertas), en su propio token «vivienda:vp1,vp2» de «apartados».
export const PREFIJO_VIV = 'vivienda:';
export const esTokenViv = (x) => typeof x === 'string' && x.startsWith(PREFIJO_VIV);
export function leerViv(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find(esTokenViv);
  if (t == null) return null;
  return new Set(t.slice(PREFIJO_VIV.length).split(',').map((x) => x.trim()).filter((x) => /^[a-z0-9_-]{1,20}$/i.test(x)));
}
export function escribirViv(apartados, ids) {
  const resto = (Array.isArray(apartados) ? apartados : []).filter((x) => !esTokenViv(x));
  if (ids == null) return resto;
  return [...resto, PREFIJO_VIV + [...new Set(ids)].join(',')];
}
export const vivAbierta = (apartados, id) => { const s = leerViv(apartados); return !s || s.has(id); };
export function alternarViv(apartados, id, abrir, ids) {
  const s0 = leerViv(apartados); if (!s0 && abrir) return (Array.isArray(apartados) ? apartados : []).slice();
  const s = s0 ? new Set(s0) : new Set(ids); if (abrir) s.add(id); else s.delete(id);
  return escribirViv(apartados, ids.filter((x) => s.has(x)));
}
// «Evaluación de vivienda»: niveles ve1, ve2… en el token «vivev:ve1,ve2». Como en «Evaluación de circuitos», sin token
// están TODOS cerrados para los alumnos: el profesor abre cada nivel cuando toca el examen.
export const PREFIJO_VIVEV = 'vivev:';
export const esTokenVivEv = (x) => typeof x === 'string' && x.startsWith(PREFIJO_VIVEV);
export function leerVivEv(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find(esTokenVivEv);
  return new Set(t == null ? [] : t.slice(PREFIJO_VIVEV.length).split(',').map((x) => x.trim()).filter((x) => /^[a-z0-9_-]{1,20}$/i.test(x)));
}
export function escribirVivEv(apartados, ids) {
  const resto = (Array.isArray(apartados) ? apartados : []).filter((x) => !esTokenVivEv(x));
  const L = [...new Set(ids || [])]; return L.length ? [...resto, PREFIJO_VIVEV + L.join(',')] : resto;
}
export const vivEvAbierta = (apartados, id, ahora) => leerVivEv(apartados).has(id) && !vencida(apartados, id, ahora);
export function alternarVivEv(apartados, id, abrir, ids) { const s = leerVivEv(apartados); if (abrir) s.add(id); else s.delete(id); return escribirFin(escribirVivEv(apartados, ids.filter((x) => s.has(x))), id, null); }

// Candado de laboratorios y actividades (todas las asignaturas): el profesor cierra o abre cada laboratorio, actividad 3D o
// proyecto de ESP32 para un grupo. Token «cerradas:eee.circuitos,tic1.web,eee.act-cables,eee.p3» en «apartados» (mismo sitio y mismo
// criterio que los demás candados: sin token, todo abierto, como siempre). Clave = «<asignatura>.<id>»; actividades «<asig>.act-<id>»;
// proyectos de ESP32 «eee.p<n>». Cerrar solo impide ENTRAR: no toca avance, entregas ni notas.
export const PREFIJO_CERR = 'cerradas:';
export const esTokenCerr = (x) => typeof x === 'string' && x.startsWith(PREFIJO_CERR);
export const claveLab = (asig, id) => `${asig}.${id}`;
export const claveAct = (asig, id) => `${asig}.act-${id}`;
export const claveProy = (n) => `eee.p${n}`;
export function leerCerradas(apartados) {
  const t = (Array.isArray(apartados) ? apartados : []).find(esTokenCerr);
  return new Set(t == null ? [] : t.slice(PREFIJO_CERR.length).split(',').map((x) => x.trim()).filter((x) => /^[a-z0-9_.-]{1,30}$/i.test(x)));
}
export function escribirCerradas(apartados, ids) {
  const resto = (Array.isArray(apartados) ? apartados : []).filter((x) => !esTokenCerr(x));
  const L = [...new Set(ids || [])]; return L.length ? [...resto, PREFIJO_CERR + L.join(',')] : resto;
}
export const labAbierto = (apartados, clave) => !leerCerradas(apartados).has(clave);
export function alternarCerrada(apartados, clave, abrir) {
  const s = leerCerradas(apartados); if (abrir) s.delete(clave); else s.add(clave);
  return escribirCerradas(apartados, [...s]);
}
