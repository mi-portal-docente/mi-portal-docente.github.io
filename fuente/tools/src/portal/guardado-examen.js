// Guardado del examen formal: copia local, reintentos con espera creciente y textos del aviso.
// Sin Firebase ni DOM (se prueban aparte): el aula le pasa «escribir» y pinta el aviso.
export const TEXTO_ERROR = 'No se ha podido guardar. Revisa la conexión; seguimos intentándolo.';
export const TEXTO_OK = 'Guardado';
export const TEXTO_ENTREGA_KO = 'No se ha podido entregar. Revisa la conexión y vuelve a intentarlo.';
export const ESPERAS_MS = [2000, 4000, 8000, 16000, 30000];

export const claveLocal = (itemId, al) => `examen:respuestas:${itemId}:${al}`;
export const TIEMPO_ESCRITURA_MS = 8000;
export function conTiempo(promesa, ms = TIEMPO_ESCRITURA_MS) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(Object.assign(new Error('tiempo'), { code: 'timeout' })), ms);
    Promise.resolve(promesa).then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); });
  });
}

export function siguienteEspera(fallos) {
  const i = Math.max(0, Math.min(Number(fallos) || 0, ESPERAS_MS.length - 1));
  return ESPERAS_MS[i];
}

const pad = (n) => String(n).padStart(2, '0');
export function fmtHora(ms, d = new Date(ms)) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const textoEstado = (ms) => (ms ? `${TEXTO_OK} ${fmtHora(ms)}` : '');

export function guardarLocal(store, clave, respuestas, { pendiente = false, t = Date.now() } = {}) {
  if (!store || !clave) return false;
  try {
    store.setItem(clave, JSON.stringify({ respuestas, pendiente: !!pendiente, t: Number(t) || Date.now() }));
    return true;
  } catch (e) { return false; }
}

export function leerLocal(store, clave) {
  if (!store || !clave) return null;
  try {
    const x = JSON.parse(store.getItem(clave) || 'null');
    if (!x || typeof x !== 'object' || !x.respuestas || typeof x.respuestas !== 'object' || Array.isArray(x.respuestas)) return null;
    return { respuestas: x.respuestas, pendiente: !!x.pendiente, t: Number(x.t) || 0 };
  } catch (e) { return null; }
}

export function borrarLocal(store, clave) {
  if (!store || !clave) return;
  try { store.removeItem(clave); } catch (e) { /* modo privado */ }
}

// Si hay una copia local pendiente (o más reciente), manda ella; si no, manda lo del servidor.
export function mezclarRespuestas(servidor, local, fechaServidor = 0) {
  const s = (servidor && typeof servidor === 'object') ? servidor : {};
  if (!local?.respuestas) return { ...s };
  if (local.pendiente || (Number(local.t) || 0) >= (Number(fechaServidor) || 0)) return { ...s, ...local.respuestas };
  return { ...local.respuestas, ...s };
}

export function crearControl({ escribir, store = null, clave = '', ahora = Date.now, programar = setTimeout, cancelar = clearTimeout, onCambio = () => {} } = {}) {
  let timer = null, fallos = 0, enVuelo = false, vivo = true;
  let pend = null, ultimoOk = null, error = false;

  function avisar(extra = {}) {
    onCambio({ error, ultimoOk, estado: textoEstado(ultimoOk), okReciente: !!extra.okReciente, textoError: error ? TEXTO_ERROR : '', textoOk: TEXTO_OK });
  }
  function local(pendiente) {
    if (pend != null) guardarLocal(store, clave, pend, { pendiente, t: ahora() });
  }
  function programarReintento() {
    cancelar(timer);
    const ms = siguienteEspera(fallos);
    fallos += 1;
    timer = programar(() => { timer = null; if (vivo) void enviar(); }, ms);
  }

  async function enviar() {
    if (!vivo || enVuelo || pend == null || typeof escribir !== 'function') return { ok: false };
    enVuelo = true;
    const enviado = pend;
    try {
      await escribir(enviado);
      if (!vivo && error) { /* se dejó el examen a medias: la copia local ya está */ }
      fallos = 0;
      const veniaDeError = error;
      error = false;
      ultimoOk = ahora();
      local(false);
      enVuelo = false;
      if (pend !== enviado) return enviar();
      avisar({ okReciente: veniaDeError });
      return { ok: true };
    } catch (e) {
      enVuelo = false;
      error = true;
      local(true);
      avisar();
      if (vivo) programarReintento();
      return { ok: false, error: e };
    }
  }

  function guardar(respuestas) {
    pend = respuestas;
    local(true);
    if (!vivo) return Promise.resolve({ ok: false });
    if (enVuelo) return Promise.resolve({ ok: false, motivo: 'en-vuelo' });
    cancelar(timer);
    return enviar();
  }

  function reintentar() {
    if (!vivo) return Promise.resolve({ ok: false });
    cancelar(timer);
    return enviar();
  }

  async function entregar(respuestas, escribirEntrega) {
    pend = respuestas;
    local(true);
    cancelar(timer);
    const t0 = ahora();
    while (enVuelo && ahora() - t0 < 8000) await new Promise((r) => programar(r, 50));
    if (enVuelo) return { ok: false, motivo: 'en-vuelo' };
    try {
      await (escribirEntrega || escribir)(respuestas);
      error = false;
      ultimoOk = ahora();
      borrarLocal(store, clave);
      avisar({ okReciente: true });
      return { ok: true };
    } catch (e) {
      error = true;
      local(true);
      avisar();
      if (vivo) programarReintento();
      return { ok: false, error: e };
    }
  }

  function parar() {
    vivo = false;
    cancelar(timer);
    timer = null;
  }

  return {
    guardar, reintentar, entregar, parar,
    hidratar: () => leerLocal(store, clave),
    get estado() { return { error, ultimoOk, pend, enVuelo }; },
  };
}

/** Se cierra el examen solo cuando el servidor ha confirmado la entrega (no un write local pendiente de acuse). */
export function cierrePorEntrega(tr) {
  return tr?.estado === 'entregado' && !tr?.pendiente;
}
