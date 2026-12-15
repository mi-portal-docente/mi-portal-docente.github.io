// Semilla de prueba: asigna el escape room como tarea (tipo «actividad», publicada, con el enlace del escape room) a todos los
// grupos del emulador. Imita lo que hace el profesor con «Asignar como tarea». Solo datos de prueba, por REST con el dueño del emulador.
const V = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(V) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
};
export const URL_ESCAPE = '#asig/proy2/actividades/escape';
const listar = async (REST, owner, col) => { const j = await (await fetch(`${REST}/${col}?pageSize=300`, owner)).json(); return j.documents || []; };
export async function asignarEscape({ REST, owner, id = 'escapeTarea', publicado = true, grupos = null }) {
  const curso = (await listar(REST, owner, 'cursos'))[0]?.name.split('/').pop() || null;
  const G = grupos || (await listar(REST, owner, 'grupos')).map((d) => d.name.split('/').pop());
  const it = { tipo: 'actividad', asig: 'proy2', curso, titulo: 'Escape room: Rumbo al empleo', texto: 'Escape room individual.', enlaces: [{ t: 'Escape room (actividad 3D)', u: URL_ESCAPE }], grupos: G, visible: G, publicado, pub: null, actualizado: Date.now(), puntos: 10, categoria: 'tareas' };
  const r = await fetch(`${REST}/items/${id}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(it).mapValue.fields }) });
  if (!r.ok) throw new Error('semilla de la tarea ' + r.status);
  return { id, grupos: G };
}
