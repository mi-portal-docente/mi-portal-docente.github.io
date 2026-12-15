// Escape room «Rumbo al empleo» · lo final (G, H, I5, I6): datos en Firestore. Reglas: firestore.rules, bloque «escape final».
//  escapeVivo/{grupo}      escaparate activo del grupo (solo el profesor escribe; los alumnos del grupo lo leen)
//  escapeVoto/{a}__{de}    voto ODS + comentario de un compañero (lo escribe él, solo mientras «a» está en el escaparate)
//  escapeRubrica/{al}      rúbrica por criterios (solo el profesor). Nunca se borra: cada guardado se añade al historial.
//  escapeAbre/{al}_H       puerta de «Mi historia» (la abre el profesor o el PIN, como las demás)
// La nota del cuaderno (notas/{item}_{al}) solo se CREA si no hay ya una nota: nunca se sobrescribe.
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp, collection, query, where, arrayUnion } from 'firebase/firestore';

const PUERTAS = ['E1', 'E2', 'E3', 'E4', 'E5', 'H'];
const ms = (f) => (f?.toMillis ? f.toMillis() : +f || null);
export function crearEscapeFinalFB({ fb, rol, ses, idAl }) {
  const db = () => fb().db; const R = () => rol(); const S = () => ses();
  const yo = () => (R() === 'alumno' && S() ? idAl(S().grupo, S().numero) : null);
  return {
    disponible: () => !!fb()?.db && (R() === 'alumno' ? !!yo() : R() === 'profesor'),
    yo,
    // ---------------- alumno
    async fechasPuertas() {
      const F = {}; await Promise.all(PUERTAS.map(async (e) => { try { const d = await getDoc(doc(db(), 'escapeAbre', `${yo()}_${e}`)); if (d.exists()) F[e] = ms(d.data().fecha) || Date.now(); } catch (er) { /* sin reglas */ } }));
      return F;
    },
    escucharVivo(cb) { try { return onSnapshot(doc(db(), 'escapeVivo', S().grupo), (d) => cb(d.exists() ? d.data() : null), () => cb(null)); } catch (e) { return () => {}; } },
    async miVoto(a) { try { const d = await getDoc(doc(db(), 'escapeVoto', `${a}__${yo()}`)); return d.exists() ? d.data() : null; } catch (e) { return null; } },
    votar: (a, ods, com) => setDoc(doc(db(), 'escapeVoto', `${a}__${yo()}`), { a, de: yo(), grupo: S().grupo, ods: Math.trunc(+ods), com: String(com || '').trim().slice(0, 140), fecha: serverTimestamp() }),
    // ---------------- profesor
    fijarVivo: (grupo, v) => setDoc(doc(db(), 'escapeVivo', grupo), { al: v?.al || null, n: v?.n || null, nombre: String(v?.nombre || '').slice(0, 80), producto: String(v?.producto || '').slice(0, 80), abierta: !!v?.abierta, ms: Date.now(), act: serverTimestamp() }),
    escucharVivoProf(grupo, cb) { return onSnapshot(doc(db(), 'escapeVivo', grupo), (d) => cb(d.exists() ? d.data() : null), () => cb(null)); },
    escucharVotos(grupo, cb, err) { return onSnapshot(query(collection(db(), 'escapeVoto'), where('grupo', '==', grupo)), (q) => cb(q.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => err?.(e)); },
    escucharRubricas(grupo, cb, err) { return onSnapshot(query(collection(db(), 'escapeRubrica'), where('grupo', '==', grupo)), (q) => cb(new Map(q.docs.map((d) => [d.id, d.data()]))), (e) => err?.(e)); },
    guardarRubrica: (al, grupo, r) => setDoc(doc(db(), 'escapeRubrica', al), { al, grupo, crit: { ...(r.crit || {}), _v: 2 } /* _v: 2 = códigos de criterio nuevos (dic. 2026); sin _v se convierten al leer */, autoria: r.autoria === 'copia' ? 'copia' : 'ok', com: String(r.com || '').slice(0, 500), nota: r.nota ?? null, act: serverTimestamp(), hist: arrayUnion({ ms: Date.now(), nota: r.nota ?? null, crit: { ...(r.crit || {}), _v: 2 }, autoria: r.autoria === 'copia' ? 'copia' : 'ok' }) }, { merge: true }),
    // Pasa la nota al cuaderno de la tarea del escape room. Si ya hay nota, NO la toca y devuelve { ya: nota }.
    async notaCuaderno(itemId, al, nota, comentario) {
      const [grupo, n] = [al.slice(0, al.lastIndexOf('_')), +al.slice(al.lastIndexOf('_') + 1)];
      const ref = doc(db(), 'notas', `${itemId}_${al}`); const prev = await getDoc(ref);
      if (prev.exists() && prev.data().nota != null) return { ya: prev.data().nota };
      const it = await getDoc(doc(db(), 'items', itemId)); const I = it.exists() ? it.data() : {};
      const datos = { item: itemId, al, grupo, numero: n, nota: Math.round(+nota * 100) / 100, comentario: String(comentario || '').slice(0, 2000), publicada: false, fecha: Date.now(), detalle: {} };
      if (I.curso) datos.curso = I.curso; if (I.asig) datos.asig = I.asig;
      await setDoc(ref, datos, prev.exists() ? { merge: true } : undefined);
      return { ok: true };
    },
  };
}
