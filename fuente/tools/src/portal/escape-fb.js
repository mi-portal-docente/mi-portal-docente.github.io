// Escape room «Rumbo al empleo»: datos en Firestore (reglas en firebase/firestore.rules, bloque «escape»).
//  escape/{grupo_nº}      estado del alumno (lo escribe él; nunca abre puertas)
//  escapeProf/{grupo_nº}  «Repetir» con comentario y nota (solo el profesor)
//  escapeAbre/{al_E1..5}  puertas abiertas: por el profesor, o por el alumno con el PIN (las reglas comparan el hash)
//  escapeConf/pin         sal + hash SHA-256 del PIN (solo el profesor lo lee; el PIN no se guarda nunca)
import { doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, onSnapshot, serverTimestamp, collection, query, where } from 'firebase/firestore';

const ESC = ['E1', 'E2', 'E3', 'E4', 'E5'];
const sinPermiso = (e) => /permission|insufficient/i.test(String(e?.code || e?.message || ''));
export async function sha256hex(txt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const salAleatoria = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');

export function crearEscapeFB({ fb, rol, ses, idAl }) {
  const db = () => fb().db; const R = () => rol(); const S = () => ses();
  const yo = () => (R() === 'alumno' && S() ? idAl(S().grupo, S().numero) : null);
  const api = {
    disponible: () => !!fb()?.db && (R() === 'alumno' ? !!yo() : R() === 'profesor'),
    yo,
    // ---------------- alumno
    // Devuelve { estado, sinReglas }: sinReglas = las reglas nuevas aún no están desplegadas (se guarda solo en este navegador).
    async cargar() {
      try { const d = await getDoc(doc(db(), 'escape', yo())); return { estado: d.exists() ? d.data() : null, sinReglas: false }; }
      catch (e) { return { estado: null, sinReglas: sinPermiso(e), error: e }; }
    },
    async guardar(estado) {
      const s = S(); const d = JSON.parse(JSON.stringify({ ...estado, al: yo(), grupo: s.grupo, numero: s.numero }));
      for (const k of Object.keys(d)) if (!['al', 'grupo', 'numero', 'escena', 'pos', 'inv', 'mini', 'evid', 'energia', 'llamada', 'log', 'sencillo', 'v'].includes(k)) delete d[k];
      try { await setDoc(doc(db(), 'escape', yo()), { ...d, act: serverTimestamp() }); api.hSinReglas = false; }
      catch (e) {
        // Reglas nuevas aún sin desplegar: la llamada «H» (Mi historia) no se admite. Se guarda todo lo demás sin ella: no se pierde nada.
        if (d.llamada?.esc !== 'H' || !sinPermiso(e)) throw e;
        await setDoc(doc(db(), 'escape', yo()), { ...d, llamada: null, act: serverTimestamp() }); api.hSinReglas = true;
      }
    },
    async puertas() {
      const A = new Set(); let sinReglas = false;
      await Promise.all(ESC.map(async (e) => {
        try { const d = await getDoc(doc(db(), 'escapeAbre', `${yo()}_${e}`)); if (d.exists()) A.add(e); }
        catch (er) { if (sinPermiso(er)) sinReglas = true; }
      }));
      return { abiertas: A, sinReglas };
    },
    // El PIN viaja una sola vez: las reglas lo comprueban con el hash del profesor y el alumno lo borra al momento.
    async abrirConPin(esc, pin) {
      const id = `${yo()}_${esc}`;
      try { await setDoc(doc(db(), 'escapeAbre', id), { al: yo(), esc, por: 'pin', pin: String(pin), fecha: serverTimestamp() }); }
      catch (e) { return { ok: false, motivo: sinPermiso(e) ? 'pin' : 'red' }; }
      try { await updateDoc(doc(db(), 'escapeAbre', id), { pin: deleteField() }); } catch (e) { /* lo limpia el panel del profesor */ }
      return { ok: true };
    },
    escucharProf(cb) {
      try { return onSnapshot(doc(db(), 'escapeProf', yo()), (d) => cb(d.exists() ? d.data() : {}), () => cb(null)); } catch (e) { return () => {}; }
    },
    // ---------------- profesor
    async hayPin() { try { return (await getDoc(doc(db(), 'escapeConf', 'pin'))).exists(); } catch (e) { return sinPermiso(e) ? 'sinReglas' : false; } },
    async fijarPin(pin) {
      if (!/^[0-9]{6,8}$/.test(String(pin))) throw new Error('El PIN nuevo tiene que tener de 6 a 8 cifras.');
      const sal = salAleatoria(); const hash = await sha256hex(sal + pin);
      await setDoc(doc(db(), 'escapeConf', 'pin'), { sal, hash, fecha: serverTimestamp() });
    },
    escucharGrupo(grupoId, cb, err) {
      const U = []; const st = { estados: new Map(), abre: new Map(), prof: new Map() }; const emit = () => cb(st);
      const fallo = (e) => err?.(e);
      U.push(onSnapshot(query(collection(db(), 'escape'), where('grupo', '==', grupoId)), (q) => { st.estados = new Map(q.docs.map((d) => [d.id, d.data()])); emit(); }, fallo));
      U.push(onSnapshot(collection(db(), 'escapeAbre'), (q) => {
        st.abre = new Map(); for (const d of q.docs) { const x = d.data(); if (!String(x.al || '').startsWith(grupoId + '_')) continue; st.abre.set(d.id, x); if ('pin' in x) updateDoc(d.ref, { pin: deleteField() }).catch(() => {}); }
        emit();
      }, fallo));
      U.push(onSnapshot(collection(db(), 'escapeProf'), (q) => { st.prof = new Map(q.docs.filter((d) => d.id.startsWith(grupoId + '_')).map((d) => [d.id, d.data()])); emit(); }, fallo));
      return () => U.forEach((u) => u());
    },
    abrirPuerta: (al, esc) => setDoc(doc(db(), 'escapeAbre', `${al}_${esc}`), { al, esc, por: 'profesor', fecha: serverTimestamp() }),
    cerrarPuerta: (al, esc) => deleteDoc(doc(db(), 'escapeAbre', `${al}_${esc}`)),
    repetir: (al, esc, txt) => setDoc(doc(db(), 'escapeProf', al), { repetir: { [esc]: { txt: String(txt || '').slice(0, 200), ms: Date.now() } }, act: serverTimestamp() }, { merge: true }),
    nota: (al, nota) => setDoc(doc(db(), 'escapeProf', al), { nota, act: serverTimestamp() }, { merge: true }),
  };
  return api;
}
