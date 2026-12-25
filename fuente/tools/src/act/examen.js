// Modo «Examen» de una actividad de clase en 3D (p. ej. «Cables: colores y secciones»). La tarea de siempre sigue igual
// (práctica con ayudas, repetir y entregar); el examen usa el mismo juego pero:
//   · sin ayudas ni pistas: no se ven el texto de ayuda, la explicación, si has acertado ni la vitrina de la pieza;
//   · un solo intento: al terminar se entrega solo y ya no se puede repetir (si ya está entregado, no se abre);
//   · con tiempo: la suma de los tiempos de los niveles; si se acaba, se entrega lo que haya;
//   · cerrado hasta que el profesor lo abre: es una tarea «actividad» con el enlace del examen, que nace en borrador
//     (candado cerrado) y el profesor publica (abre) o retira (cierra) desde la tarjeta de la actividad.
// El resultado va al cuaderno igual que la tarea («Aciertos: a/t»), en el trabajo de esa tarea de examen.
import { ic } from '../ui/iconos.js';
import { nota10, textoResultado, leerResultado } from './resultado.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fN = (n) => String(n).replace('.', ',');

export function instalarExamen(C) {
  const P = C.prototype; const orig = {};
  for (const k of ['pintar', 'hud', 'empezar', 'elegir', 'opcion', 'comprobarColores', 'mostrar', 'siguiente', 'onClick', 'clic3D']) orig[k] = P[k];
  const ex = (o) => !!o.opts?.examen;
  Object.assign(P, {
    limiteExamen() { return this.def.niveles.reduce((a, n) => a + (n.tiempo || 120), 0); },
    estadoExamen() { // 'prof' | 'cerrado' | 'hecho' | 'abierto'
      if (this.opts.esProfesor) return 'prof'; const a = this.opts.asignacion?.(); if (!a || (a.cierre && Date.now() >= a.cierre)) return 'cerrado';
      const I = a.intentos; if (I) return I.quedan > 0 ? 'abierto' : 'hecho'; // oportunidades (el profesor elige cuántas; por defecto 1)
      return a.entregado || this._exEnviado ? 'hecho' : 'abierto';
    },
    pintar() {
      if (!ex(this)) return orig.pintar.call(this);
      const s = this.estado; const d = this.def; const L = this.$('#acLado'); if (!L) return; const total = d.niveles.reduce((a, n) => a + n.rondas.length, 0);
      const cab = `<h2 class="ax-tit">${ic('clipboard-check')} Examen: ${esc(d.titulo)}</h2>`;
      if (s.fase === 'intro') {
        const e = this.estadoExamen(); const a = this.opts.asignacion?.(); const I = a?.intentos;
        const reglas = `<ul class="ax-reglas"><li>${ic('list-checks')} ${total} preguntas de ${d.niveles.length} niveles (${d.niveles.map((n) => esc(n.n)).join(', ')}).</li>
          ${a?.cierre ? `<li>${ic('clock')} Se cierra a las <b>${new Date(a.cierre).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</b>.</li>` : ''}
          <li>${ic('timer')} Tiempo total: <b>${mmss(this.limiteExamen())}</b>. Si se acaba, se entrega lo que lleves.</li>
          <li>${ic('eye-off')} Sin ayudas: no verás si aciertas ni la explicación hasta el final.</li>
          <li>${ic('lock')} ${I && I.max > 1 ? `Tienes <b>${I.max} oportunidades</b> (te ${I.quedan === 1 ? 'queda 1' : 'quedan ' + I.quedan}): cuenta la mejor nota. Cada intento se entrega solo al terminar.` : 'Un solo intento: al terminar se entrega solo y no se puede repetir.'}</li>
          <li>${ic('triangle-exclamation-point')} Cada respuesta se guarda sola. Si sales a mitad o recargas la página, cuenta lo que llevaras contestado y no podrás seguir.</li></ul>`;
        if (e === 'cerrado') { L.innerHTML = `${cab}<div class="ax-aviso">${ic('lock')} <b>Examen cerrado.</b> Tu profesor lo abrirá cuando toque. Mientras tanto, practica con la tarea (la actividad normal).</div>${reglas}<div class="ac-acts"><a class="btn" href="${esc(this.opts.tarea || this.opts.volver || '#asignaturas')}">${ic('arrow-left')} Ir a la tarea</a></div>`; return; }
        if (e === 'hecho') {
          const r = leerResultado(a?.texto); const R = a?.resultados || []; const sin = I && I.entregados === 0 && I.usados > 0;
          const lista = R.length > 1 ? `<ol class="ac-repaso ax-repaso">${R.map((x) => `<li>${ic('check')} Intento ${esc(x.k)}: ${esc(x.a)}/${esc(x.t)} · nota ${fN(x.n)}</li>`).join('')}</ol>` : '';
          L.innerHTML = `${cab}${sin ? `<div class="ax-aviso ko">${ic('triangle-exclamation-point')} <b>Tu intento se quedó sin entregar</b> (se cerró o se recargó la página a mitad). Si tu profesor te da otra oportunidad, podrás repetirlo.</div>`
            : `<div class="ax-aviso ok">${ic('circle-check')} <b>${I && I.max > 1 ? 'Has usado tus ' + I.max + ' oportunidades.' : 'Ya has hecho este examen.'}</b> ${r ? `${R.length > 1 ? 'Mejor resultado' : 'Aciertos'}: <b>${r.aciertos}/${r.total}</b> · nota automática <b>${fN(r.nota)}</b>.` : ''}${a?.nota != null ? ` Nota del profesor: <b>${esc(fN(a.nota))}</b>.` : ''}</div>${lista}`}<div class="ac-acts"><a class="btn" href="${esc(this.opts.volver || '#asignaturas')}">${ic('arrow-left')} Actividades</a></div>`; return; }
        L.innerHTML = `${cab}<p>${esc(d.intro)}</p>${reglas}${e === 'prof' ? '<p class="ac-small">Vista del profesor: puedes probarlo; tu resultado no se guarda. El alumno solo puede hacerlo cuando abres el candado del examen en la tarjeta de la actividad.</p>' : `<p class="ac-small">Examen: <b>${esc(a?.titulo || '')}</b>${I && I.max > 1 ? ` · intento <b>${I.usados + 1} de ${I.max}</b>` : ''}</p>${this._exAviso ? `<div class="ax-aviso ko">${ic('triangle-exclamation-point')} ${this._exAviso}</div>` : ''}`}
          <div class="ac-acts"><button class="btn primary" data-ac="empezar">${ic('play')} Empezar el examen</button></div>`; return;
      }
      if (s.fase === 'fin') {
        const n = nota10(s.aciertos, s.rondas.length); const env = this._exMsg || '';
        L.innerHTML = `${cab}<div class="ax-fin"><div class="ac-nota"><b>${s.aciertos}</b> de ${s.rondas.length} aciertos · Nota <b>${fN(n)}</b></div>${s.porCierre ? `<p class="ac-small">${ic('lock')} El examen se ha cerrado: las preguntas sin contestar cuentan como fallo.</p>` : ''}${s.porTiempo ? `<p class="ac-small">${ic('timer')} Se acabó el tiempo: las preguntas sin contestar cuentan como fallo.</p>` : ''}</div>
          <ol class="ac-repaso ax-repaso">${s.detalle.map((x) => `<li class="${x.ok ? 'ok' : 'ko'}">${ic(x.ok ? 'check' : 'x')} ${esc(x.q)}${x.sin ? ' <small>(sin contestar)</small>' : ''}</li>`).join('')}</ol>
          <div class="ax-envio" id="axEnvio">${env}</div>
          <div class="ac-acts">${this._exError ? `<button class="btn primary" data-ac="exreenviar">${ic('send')} Volver a enviar</button>` : ''}${this._exEnviado && this.opts.asignacion?.()?.intentos?.quedan > 0 ? `<button class="btn" data-ac="exotro">${ic('rotate-ccw')} Hacer otro intento (te quedan ${this.opts.asignacion().intentos.quedan})</button>` : ''}<a class="btn" href="${esc(this.opts.volver || '#asignaturas')}">${ic('arrow-left')} Actividades</a></div>`; return;
      }
      const R = this.ronda(); const r = s.resp; const lista = [...this.objs.values()]; const N = d.niveles[R.nivel];
      let cuerpo = '';
      if (R.tipo === 'objeto') cuerpo = `<p class="ac-small">Pulsa la pieza en la mesa o su número:</p><div class="ac-nums" role="group" aria-label="Piezas">${lista.map((x, i) => `<button class="ac-num" data-ac="pieza" data-id="${esc(x.o.id)}" aria-label="Pieza ${i + 1}">${i + 1}</button>`).join('')}</div>`;
      else if (R.tipo === 'colores') {
        const cols = ['marron', 'negro', 'gris', 'azul', 'tierra']; const NC = { marron: 'Marrón', negro: 'Negro', gris: 'Gris', azul: 'Azul', tierra: 'Amarillo-verde' };
        cuerpo = `<p class="ac-small">Elige el color del conductor para cada borne y pulsa «Contestar».</p><div class="aj-cols">${[['L', 'Borne de fase (L)'], ['N', 'Borne de neutro (N)'], ['PE', 'Borne central de tierra']].map(([b, n]) => `<div class="aj-col"><b>${n}</b><div>${cols.map((c) => `<button class="aj-c c-${c} ${s.asig[b] === c ? 'on' : ''}" data-ac="col" data-b="${b}" data-c="${c}">${NC[c]}</button>`).join('')}</div></div>`).join('')}</div>
          <div class="ac-acts"><button class="btn primary" data-ac="comprobar" ${Object.keys(s.asig).length < 3 ? 'disabled' : ''}>${ic('check')} Contestar</button></div>`;
      } else cuerpo = `<div class="ac-ops ${R.tipo !== 'opcion' ? 'aj-ops' : ''}" role="group" aria-label="Opciones">${R.opciones.map((o, k) => `<button class="ac-op" data-ac="op" data-k="${k}" ${r ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
      L.innerHTML = `<div class="ac-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${s.rondas.length}" aria-valuenow="${s.i + 1}"><span style="width:${(s.i / s.rondas.length) * 100}%"></span></div>
        <div class="ac-n">Examen · pregunta ${s.i + 1} de ${s.rondas.length} · ${esc(N.n)}</div><h3 class="ac-q">${esc(R.q)}</h3>${cuerpo}`;
    },
    hud() {
      if (!ex(this)) return orig.hud.call(this);
      const s = this.estado; const h = this.$('#ajHud'); if (!h || s.fase !== 'ronda') return;
      if (this._exItem) { const a = this.opts.asignacion?.(); if (!a || (a.cierre && Date.now() >= a.cierre)) { s.porCierre = true; return this.acabarExamen(false); } } // lo ha cerrado el profesor o ha llegado su hora
      const queda = Math.max(0, Math.ceil(s.limite - (performance.now() - s.tIni) / 1000)); if (queda <= 0) return this.acabarExamen(true);
      const k = `${s.i}|${queda}`; if (h._k === k) return; h._k = k;
      h.innerHTML = `<span class="aj-niv">${ic('clipboard-check')} Examen</span><span class="aj-r">${s.i + 1}/${s.rondas.length}</span><span class="aj-t ${queda < 60 ? 'tarde' : ''}">${ic('timer')} ${mmss(queda)}</span>`;
    },
    async empezar() {
      if (!ex(this)) return orig.empezar.call(this);
      this._exEnviado = false; this._exItem = null; this._exCola = null;
      const e = this.estadoExamen(); if (e === 'cerrado' || e === 'hecho') { this.pintar(); return; }
      if (this._exIniciando) return; this._exAviso = ''; this._exK = 1;
      const a = this.opts.asignacion?.(); if (!this.opts.esProfesor && a) { this._exItem = a.itemId; this._exMax = a.intentos?.max || 1; }
      if (!this.opts.esProfesor && a && this.opts.iniciar) { // se anota el intento ANTES de empezar (así recargar a mitad lo gasta)
        this._exIniciando = true;
        try { const r = await this.opts.iniciar(a.itemId); this._exK = r?.k || 1; }
        catch (er) {
          this._exAviso = er?.code === 'cerrado' ? 'El examen se acaba de cerrar.' : er?.code === 'sin-intentos' ? 'Ya no te quedan oportunidades.' : er?.code === 'permission-denied' ? 'Tu profesor ya ha calificado este examen: pídele que te devuelva la entrega para poder repetirlo.' : `No se ha podido empezar (${esc(er?.code || er?.message || 'error')}). Revisa la conexión y vuelve a pulsar «Empezar el examen».`;
          this.pintar(); return;
        } finally { this._exIniciando = false; }
      }
      orig.empezar.call(this); this.estado.tIni = performance.now(); this.estado.limite = this.limiteExamen(); this._exMsg = ''; this._exError = false; this.pintar();
    },
    // en el examen, cada respuesta pasa a la siguiente pregunta sin decir si está bien
    elegir(id) { orig.elegir.call(this, id); if (ex(this) && this.estado.resp) { this.estado.vistos = new Set(); this.siguiente(); } }, // sin revelar la pieza correcta
    opcion(k) { orig.opcion.call(this, k); if (ex(this) && this.estado.resp) this.siguiente(); },
    comprobarColores() { orig.comprobarColores.call(this); if (ex(this) && this.estado.resp) this.siguiente(); },
    mostrar(id) { if (ex(this) && this.estado.fase !== 'fin') return; return orig.mostrar.call(this, id); },
    clic3D(e) { if (ex(this) && this.estado.fase !== 'ronda') return; return orig.clic3D.call(this, e); },
    siguiente() { orig.siguiente.call(this); if (!ex(this)) return; if (this.estado.fase === 'fin') this.enviarExamen(); else this.guardarParcial(); },
    // Lo contestado se guarda tras cada respuesta (el resto cuenta como «sin contestar»): si se cierra la pestaña o el examen, no se pierde.
    textoExamen(aciertos, detalle, sinTerminar) {
      const s = this.estado; const max = this._exMax || 1; const k = this._exK || 1;
      return (max > 1 ? `Examen (sin ayudas) · Intento ${k} de ${max} · ` : 'Examen (un intento, sin ayudas) · ') + (sinTerminar ? 'Sin terminar · ' : '') + textoResultado({ ...this.def, titulo: 'Examen: ' + this.def.titulo }, aciertos, s.rondas.length, detalle);
    },
    guardarParcial() {
      const s = this.estado; if (!this._exItem || this.opts.esProfesor || !this.opts.entregarIntento || s.fase !== 'ronda') return;
      const det = s.detalle.slice(); const ac = det.filter((d) => d.ok).length; for (let i = det.length; i < s.rondas.length; i++) det.push({ q: s.rondas[i].q, ok: false, sin: true });
      const txt = this.textoExamen(ac, det, true); const item = this._exItem, k = this._exK || 1, total = s.rondas.length;
      this._exPend = { item, k, ac, total, txt }; if (this._exCola) return;
      this._exCola = (async () => { while (this._exPend) { const p = this._exPend; this._exPend = null; try { await this.opts.entregarIntento(p.item, p.k, { aciertos: p.ac, total: p.total }, p.txt); this._exParcial = true; } catch (e) { /* se reintenta con la siguiente respuesta o al terminar */ } } this._exCola = null; })();
    },
    acabarExamen(porTiempo) {
      const s = this.estado; if (s.fase !== 'ronda') return;
      for (let i = s.i + (s.resp ? 1 : 0); i < s.rondas.length; i++) s.detalle.push({ q: s.rondas[i].q, ok: false, sin: true });
      s.porTiempo = !!porTiempo; s.i = s.rondas.length - 1; s.resp = { ok: false }; orig.siguiente.call(this); this.enviarExamen();
    },
    async enviarExamen() {
      const s = this.estado; if (this._exEnviando) return; const a = this.opts.asignacion?.(); const item = this._exItem;
      if (this.opts.esProfesor || !item) { this._exMsg = `<p class="ac-small">${ic('info')} Prueba del profesor: el resultado no se guarda.</p>`; this.pintar(); return; }
      this._exEnviando = true; this._exError = false; this._exPend = null; this._exMsg = `<p class="ac-small">${ic('hourglass')} Enviando al profesor…</p>`; this.pintar();
      const k = this._exK || 1; const txt = this.textoExamen(s.aciertos, s.detalle, false); await this._exCola;
      if (!a) { // cerrado por el profesor: el servidor ya no admite cambios, pero cada respuesta se fue guardando
        this._exEnviando = false; this._exEnviado = true; this._exMsg = `<div class="ax-aviso ok">${ic('circle-check')} <b>El profesor ha cerrado el examen.</b> Se ha guardado lo que llevabas contestado.</div>`; this.pintar(); return;
      }
      try { if (this.opts.entregarIntento) await this.opts.entregarIntento(item, k, { aciertos: s.aciertos, total: s.rondas.length }, txt); else await this.opts.entregar(item, txt); this._exEnviado = true; this._exMsg = `<div class="ax-aviso ok">${ic('circle-check')} <b>Examen entregado.</b> Tu profesor ya tiene tu resultado.</div>`; }
      catch (e) { this._exError = true; this._exMsg = `<div class="ax-aviso ko">${ic('triangle-exclamation-point')} No se ha podido entregar (${esc(e?.code || e?.message || 'error')}). Pulsa «Volver a enviar».</div>`; }
      finally { this._exEnviando = false; this.pintar(); }
    },
    onClick(e) {
      const b = e.target.closest('[data-ac]'); if (ex(this) && b && b.dataset.ac === 'exreenviar') { this.enviarExamen(); return; }
      if (ex(this) && b && b.dataset.ac === 'exotro') { this._exEnviado = false; this._exMsg = ''; this._exError = false; this.estado = { fase: 'intro' }; this.pintar(); return; }
      if (ex(this) && b && b.dataset.ac === 'sig') return; // no hay «Siguiente»: se pasa solo
      return orig.onClick.call(this, e);
    },
  });
}
