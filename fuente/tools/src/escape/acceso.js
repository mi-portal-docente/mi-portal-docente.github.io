// Acceso al escape room «Rumbo al empleo»: solo se entra si el profesor lo ha ASIGNADO COMO TAREA (tarea de tipo «actividad»
// publicada para el grupo con el enlace del escape room). Lógica pura (sin DOM ni Firebase), probada en escape_acceso_test.mjs.
//
// Regla de oro: este módulo NUNCA escribe ni borra nada. Solo decide qué se ve. El avance de un alumno (Firestore `escape/{al}`
// y copia local) queda igual en todos los casos y el profesor lo ve siempre en su panel.
//
// Casos del alumno:
//   · tarea asignada y publicada ............ 'jugar'
//   · sin tarea y SIN avance guardado ....... 'cerrado'  (no puede empezar)
//   · sin tarea y CON avance guardado ....... 'congelado' (ve su avance, no puede seguir)  o  'jugar' si el profesor activa
//                                              «Los que ya empezaron pueden continuar sin la tarea» (continuarSinTarea).
//   · aún no han llegado las tareas ......... 'cargando' (nunca se decide con datos a medias)
// El profesor y quien no ha entrado (sin sesión) no tienen puerta: 'jugar'.
export const URL_ESCAPE = '#asig/proy2/actividades/escape';
// Interruptor del profesor, guardado en «apartados» del grupo dentro del token «cerradas:» que ya existe (sin tocar reglas).
// OJO: como las sesiones, la clave CAMBIA lo de por defecto. Por defecto (sin la clave) los que ya empezaron quedan congelados.
export const CLAVE_SIN_TAREA = 'proy2.escsintarea';

const tokenCerradas = (apartados) => (Array.isArray(apartados) ? apartados : []).find((x) => typeof x === 'string' && x.startsWith('cerradas:'));
export function continuarSinTarea(apartados) {
  const t = tokenCerradas(apartados); if (!t) return false;
  return t.slice(9).split(',').map((x) => x.trim()).includes(CLAVE_SIN_TAREA);
}
// ¿Hay avance guardado que proteger? Cualquier estado en el servidor o en el navegador con algo hecho cuenta.
export function tieneAvance(servidor, local) {
  const hay = (s) => !!s && typeof s === 'object' && (Object.keys(s.evid || {}).length > 0 || Object.keys(s.mini || {}).length > 0 || (s.inv || []).length > 0 || !!s.log?.intro || !!s.log?.actMs || !!s.llamada || (s.energia != null && s.energia < 100) || (s.escena && s.escena !== 'E1'));
  return hay(servidor) || hay(local);
}
export function decidirAcceso({ rol, itemsListos, asignada, avance, continuar }) {
  if (rol !== 'alumno') return 'jugar';
  if (!itemsListos) return 'cargando';
  if (asignada) return 'jugar';
  if (avance) return continuar ? 'jugar' : 'congelado';
  return 'cerrado';
}
// Resumen del avance guardado para la pantalla «congelado» (solo lectura): escenas superadas, última actividad.
export function resumenAvance(s, abiertas) {
  const A = abiertas instanceof Set ? abiertas : new Set(abiertas || []);
  return { superadas: ['E1', 'E2', 'E3', 'E4', 'E5'].filter((e) => A.has(e)).length, escena: s?.escena || 'E1', ult: +(s?.log?.actMs || 0) || null };
}
