// Fase 14 · Copia de un curso escolar (JSON) y plan de limpieza. Funciones puras (sin Firestore) para poder probarlas.
export const FORMATO_COPIA = 'portal-docente/copia-curso@1';
// Colecciones de un curso escolar. «curso»: tienen el campo curso; «item»: van ligadas a los elementos del curso;
// «id»: su id es el del elemento (examen y claves). contenido = lo que prepara el profesor (se puede conservar).
export const COLECCIONES_CURSO = [
  { col: 'items', por: 'curso', contenido: true }, { col: 'temas', por: 'curso', contenido: true }, { col: 'anuncios', por: 'curso', contenido: true },
  { col: 'examenes', por: 'id', contenido: true }, { col: 'claves', por: 'id', contenido: true }, { col: 'directo', por: 'curso', contenido: true },
  { col: 'trabajos', por: 'curso' }, { col: 'notas', por: 'curso' }, { col: 'versiones', por: 'curso' }, { col: 'registros', por: 'item' },
  { col: 'incidencias', por: 'item' }, { col: 'piac', por: 'item' }, { col: 'piacEval', por: 'item' }, { col: 'respDirecto', por: 'directo' },
];
// Evidencias que no cuelgan de un elemento del curso: entran en «Exportar todo», pero la limpieza NO las borra.
//  por 'grupo' → where('grupo', 'in', grupos del curso) · por 'item' → where('item', 'in', elementos del curso).
//  entregas: laboratorios (circuitos, vivienda, ESP32) · escape*: «Rumbo al empleo» · pruebas: bloqueos de la prueba
//  sin elementos externos · despachos: despacho virtual (PIAC). escapeProf se añade aparte (por id de alumno).
export const COLECCIONES_EXTRA = [
  { col: 'entregas', por: 'grupo' }, { col: 'escape', por: 'grupo' }, { col: 'escapeRubrica', por: 'grupo' },
  { col: 'escapeVoto', por: 'grupo' }, { col: 'pruebas', por: 'item' }, { col: 'despachos', por: 'item' },
  { col: 'historial', por: 'grupo' }, // grok-mejoras-dic · fase 5: entregas, intentos y cambios de nota (solo crece)
];
// Valor de Firestore → JSON (las fechas como {"__fecha": "ISO"}).
export function aJSON(v) {
  if (v == null || typeof v !== 'object') return v;
  if (typeof v.toBase64 === 'function' && typeof v.toUint8Array === 'function') return { __bytes: v.toBase64() }; // copias congeladas
  if (typeof v.toDate === 'function') { try { return { __fecha: v.toDate().toISOString() }; } catch (e) { return null; } }
  if (Array.isArray(v)) return v.map(aJSON);
  if (typeof v.latitude === 'number' && typeof v.longitude === 'number') return { lat: v.latitude, lon: v.longitude };
  const o = {}; for (const [k, x] of Object.entries(v)) o[k] = aJSON(x); return o;
}
// Trozos de ≤ 30 para las consultas «in».
export const trozos = (L, n = 30) => { const r = []; for (let i = 0; i < L.length; i += n) r.push(L.slice(i, i + n)); return r; };
// Imágenes que usa un documento (<img data-img="img1">) y si el trabajo tiene modelo 3D.
export const imagenesDe = (tr) => [...new Set(String(tr?.doc || '').match(/data-img="(img[1-3])"/g)?.map((m) => m.slice(10, 14)) || [])];
// Resumen de una copia: número de documentos por colección (lo que se enseña antes de borrar).
export function resumenCopia(c) {
  const n = {}; for (const [k, L] of Object.entries(c?.colecciones || {})) n[k] = L.length;
  for (const [k, L] of Object.entries(c?.subcolecciones || {})) n[k] = (n[k] || 0) + L.length;
  return n;
}
export const totalCopia = (c) => Object.values(resumenCopia(c)).reduce((a, b) => a + b, 0);
export const alumnadoCopia = (c) => ['trabajos', 'notas', 'versiones', 'registros', 'incidencias', 'piac', 'piacEval', 'respDirecto', 'comentarios', 'imagenes', 'modelos']
  .reduce((a, k) => a + (resumenCopia(c)[k] || 0), 0);
// Nombre del archivo: copia-curso-2026-27-AAAAMMDD.json
// P3: AAAAMMDD_SuperProfe_Alumnos_<curso>.json (fecha local del día de la copia)
export const nombreCopia = (nombre, fecha = new Date()) => `${fecha.getFullYear()}${String(fecha.getMonth() + 1).padStart(2, '0')}${String(fecha.getDate()).padStart(2, '0')}_SuperProfe_Alumnos_${String(nombre || 'curso').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '')}.json`;
// Comprueba la confirmación escrita (doble confirmación): hay que escribir el nombre del curso.
export const confirmacionOk = (escrito, nombre) => String(escrito || '').trim().toLowerCase() === String(nombre || '').trim().toLowerCase() && !!String(nombre || '').trim();
