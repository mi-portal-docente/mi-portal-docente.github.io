// grok-mejoras-dic · segunda vuelta: códigos de desbloqueo de la «prueba sin elementos externos». Funciones puras.
//  · los nuevos tienen 6 cifras (las reglas admiten de 6 a 8); los de 4 que ya estaban guardados siguen valiendo
//    hasta que se usan o el profesor pide otro (entonces el nuevo ya tiene 6);
//  · caducan al cerrar el examen: el panel guarda «hasta» (fin del examen, ms) con el código; 2 min de margen.
export const CIFRAS_CODIGO_PRUEBA = 6;
export const MARGEN_CIERRE_MS = 120000;
export function nuevoCodigoPrueba(rnd = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
  return String(rnd() % 10 ** CIFRAS_CODIGO_PRUEBA).padStart(CIFRAS_CODIGO_PRUEBA, '0');
}
export const codigoAntiguo = (c) => /^[0-9]{4,5}$/.test(String(c || ''));
// Lo que puede escribir el alumno: 6 a 8 cifras, o 4 mientras quede algún código antiguo.
export const formatoCodigoAlumno = (c) => /^[0-9]{4}$|^[0-9]{6,8}$/.test(String(c || ''));
// Fin del examen (ms) o null si no es un examen con ventana (tareas: no caducan).
export const finExamen = (it) => (Number.isFinite(+it?.examen?.hasta) && +it.examen.hasta > 0 ? +it.examen.hasta : null);
export const caducado = (hasta, ahora = Date.now()) => hasta != null && ahora > hasta + MARGEN_CIERRE_MS;
