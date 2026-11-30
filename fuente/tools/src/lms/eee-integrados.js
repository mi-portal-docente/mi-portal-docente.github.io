// 30/11/2026 · Ejercicios de clase de EEE (temas 1, 2 y 3) incluidos en el portal: el profesor no tiene que importar nada.
// Lógica pura (sin Firebase ni DOM), igual en la web y en las pruebas.
//  · Las entregas y notas de los alumnos necesitan un elemento real en items/{id} (lo exigen las reglas de Firestore),
//    así que estos ejercicios se crean UNA vez en el curso activo, desde la sesión del profesor, al abrir el portal.
//  · Solo AÑADE: ids fijos por curso («eeeX…»), nunca se reescribe ni se borra nada. Si el elemento ya existe (aunque
//    el profesor lo haya editado, despublicado o mandado a la Papelera) no se vuelve a tocar.
//  · Si ya hay un elemento PUBLICADO con el mismo título en el curso (lo importó a mano), no se duplica.
//  · Van publicados a los grupos de EEE del curso, en el tema de la SA1, en «Ejercicios en clase», sin fecha de entrega,
//    con intentos ilimitados y soluciones, igual que los que se importaban con «Importar JSON».
import DATOS from './semilla/eee_ejercicios_clase.json' with { type: 'json' };
import { leerJSON } from './elemento.js';
import './motores/index.js';
import { categoriaDe, semilla } from './modelo.js';

export const ASIG_INTEGRADOS = 'eee';
export const VERSION_INTEGRADOS = DATOS.version || 1;
// Tema por defecto (el de la SA1 en la copia de Classroom). Se reconoce también por su origen o por el nombre parecido.
export const TEMA_SA1 = 'SA 1- B1 (Tema 1,2,3,4)- Construimos nuestro tablero eléctrico.';
const ORIGEN_TEMA_SA1 = 'eee:t02-sa-1-b1-tema-1-2-3-4-construim';
const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

let cache = null;
// [{ clave, el }] ya validados con el mismo lector que «Importar JSON».
export function elementosIntegrados() {
  if (cache) return cache;
  const r = leerJSON(JSON.stringify({ elementos: DATOS.elementos }));
  if (r.errores.length) throw new Error('Ejercicios integrados de EEE con errores: ' + r.errores.map((e) => `${e.ruta} ${e.texto}`).join(' · '));
  cache = r.elementos.map((el, i) => ({ clave: DATOS.elementos[i].clave, el }));
  return cache;
}

const b36 = (s) => semilla(s).toString(36).padStart(7, '0').slice(0, 7);
// Ids fijos (las reglas piden ^[A-Za-z0-9]{6,30}$ en items y ^[A-Za-z0-9_-]{4,40}$ en temas).
export const idIntegrado = (cursoId, clave) => ('eeeX' + b36(cursoId) + clave.replace(/[^A-Za-z0-9]/g, '')).slice(0, 30);
export const idTemaIntegrado = (cursoId) => 'eeeXtema' + b36(cursoId);

// Tema de la SA1 del curso: por origen, por nombre exacto o por nombre parecido («construimos nuestro tablero»).
export function temaSA1(temas, cursoId) {
  const L = [...temas].filter((t) => t && t.curso === cursoId && t.asig === ASIG_INTEGRADOS);
  return L.find((t) => t.origen === ORIGEN_TEMA_SA1) || L.find((t) => norm(t.nombre) === norm(TEMA_SA1))
    || L.find((t) => norm(t.nombre).includes('construimos nuestro tablero')) || L.find((t) => /\bsa ?1\b/.test(norm(t.nombre))) || null;
}

// Plan de lo que hay que crear (nada si ya está todo). Entradas: listas de items, temas y grupos (como en aula.st).
//  → { tema: { id, datos } | null, crear: [{ id, clave, datos }], yaEstan: n, motivo? }
export function planIntegrados({ curso, items = [], temas = [], grupos = [], v5 = false, ahora = Date.now() }) {
  const vacio = (motivo) => ({ tema: null, crear: [], yaEstan: 0, motivo });
  if (!curso?.id) return vacio('sin curso');
  if (Array.isArray(curso.asignaturas) && curso.asignaturas.length && !curso.asignaturas.includes(ASIG_INTEGRADOS)) return vacio('el curso no tiene EEE');
  const gr = [...grupos].filter((g) => g && (g.asignaturas || []).includes(ASIG_INTEGRADOS) && (g.curso ? g.curso === curso.id : true) && g.activo !== false).map((g) => g.id).sort();
  if (!gr.length) return vacio('sin grupos de EEE');
  const delCurso = [...items].filter((x) => x && x.curso === curso.id && x.asig === ASIG_INTEGRADOS);
  const ids = new Set(delCurso.map((x) => x.id));
  const publicados = new Set(delCurso.filter((x) => x.publicado && !x.papelera).map((x) => norm(x.titulo)));
  let tema = temaSA1(temas, curso.id); let temaNuevo = null;
  const crear = []; let yaEstan = 0;
  const enTema = (tid) => delCurso.filter((x) => (x.tema ?? null) === tid);
  let orden = null;
  for (const { clave, el } of elementosIntegrados()) {
    const id = idIntegrado(curso.id, clave);
    if (ids.has(id) || publicados.has(norm(el.titulo))) { yaEstan++; continue; }
    if (!tema) { const n = [...temas].filter((t) => t.curso === curso.id && t.asig === ASIG_INTEGRADOS); temaNuevo = { id: idTemaIntegrado(curso.id), datos: { curso: curso.id, asig: ASIG_INTEGRADOS, nombre: TEMA_SA1, orden: Math.max(0, ...n.map((t) => Number(t.orden) || 0)) + 1000, origen: ORIGEN_TEMA_SA1 } }; tema = { id: temaNuevo.id }; }
    if (orden == null) orden = Math.max(0, ...enTema(tema.id).map((x) => Number(x.orden) || 0)) + 1000;
    const datos = { curso: curso.id, asig: ASIG_INTEGRADOS, tema: tema.id, tipo: el.tipo, titulo: el.titulo, texto: el.texto || '', enlaces: el.enlaces || [],
      fechaEntrega: null, puntos: el.puntos ?? 10, rubrica: [], categoria: el.categoria || categoriaDe(el.tipo), opciones: null,
      grupos: gr, visible: gr, publicado: true, pub: null, orden, origen: `eee:integrado-${clave}`, pendiente: false, nota: null, examen: null,
      contenido: el.contenido, actualizado: ahora };
    if (v5 && el.seccion) datos.seccion = el.seccion;
    crear.push({ id, clave, datos }); orden += 1000;
  }
  return { tema: temaNuevo, crear, yaEstan };
}
