// 30/11/2026 · Crea en el curso activo los ejercicios de clase de EEE incluidos en el portal (temas 1, 2 y 3), desde la
// sesión del profesor y sin que tenga que importar nada. Solo añade (ids fijos; si ya existe, no se toca). Ver
// lms/eee-integrados.js. No cambia reglas ni configuración; usa los mismos permisos que «Importar JSON».
import { doc, getDoc, writeBatch } from 'firebase/firestore';
import { planIntegrados } from '../lms/eee-integrados.js';

export function iniciarIntegradosEEE({ db, aula, aviso = () => {} }) {
  const st = aula.st; const hechos = new Set(); let enCurso = false; let vivo = true;
  const listo = () => st.listo.items && st.listo.temas && st.listo.cursos && st.listo.grupos && st.reglasV5 !== null && st.cursoSel;
  async function revisar() {
    if (!vivo || enCurso || !listo()) return;
    const activo = aula.cursoActivo?.(); const curso = st.cursos.get(st.cursoSel);
    if (!curso || !activo || activo.id !== curso.id || hechos.has(curso.id)) return;
    const plan = planIntegrados({ curso, items: [...st.items.values()], temas: [...st.temas.values()], grupos: [...st.grupos.values()], v5: st.reglasV5 === true });
    if (!plan.crear.length) { if (!plan.motivo) hechos.add(curso.id); return; } // sin grupos de EEE todavía: se vuelve a mirar cuando cambien
    enCurso = true;
    try {
      // Comprobación en el servidor: lo que ya exista (aunque no esté en la lista local) no se vuelve a escribir.
      const existe = await Promise.all(plan.crear.map((c) => getDoc(doc(db, 'items', c.id)).then((d) => d.exists())));
      const nuevos = plan.crear.filter((_, i) => !existe[i]);
      if (nuevos.length) {
        const b = writeBatch(db);
        if (plan.tema && !(await getDoc(doc(db, 'temas', plan.tema.id))).exists()) b.set(doc(db, 'temas', plan.tema.id), plan.tema.datos);
        nuevos.forEach((c) => b.set(doc(db, 'items', c.id), c.datos));
        await b.commit();
        aviso(`EEE: ${nuevos.length} ejercicio${nuevos.length === 1 ? '' : 's'} de clase de los temas 1, 2 y 3 añadido${nuevos.length === 1 ? '' : 's'} y publicado${nuevos.length === 1 ? '' : 's'} en «Ejercicios en clase».`);
      }
      hechos.add(curso.id);
    } catch (e) {
      console.warn('[portal] ejercicios integrados de EEE: no se han podido crear', e?.code || e);
      hechos.add(curso.id); // no se reintenta en bucle en esta sesión
    } finally { enCurso = false; }
  }
  const al = () => { revisar(); };
  window.addEventListener('portal-aula', al);
  return { revisar, parar: () => { vivo = false; window.removeEventListener('portal-aula', al); } };
}
