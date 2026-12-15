// Panel del guardián (profesor) del escape room: PIN, cola de llamadas en directo, abrir puerta, «Repetir».
import * as M from './motor.js';
import * as X from './extra.js';
import { alternarCerrada } from '../circ/guiadas.js';
import { ic } from '../ui/iconos.js';
import { imprimirTexto } from './imprimir.js';
import { explicaEstado } from './final/modelo.js';
import { montarFinalPanel } from './final/panel-final.js';
import { htmlSaltosGrupo, htmlSaltosAlumno, clasePuerta, clicSaltos, CSS_SALTOS } from './e5/panel-saltos.js'; // I2 «Abrir escenario»
import { montarResultados } from './panel-resultados.js'; // «Tarea» (puerta de los alumnos) y «Resultados» como un examen
import { fichaHTML } from './e5/ui.js'; // ficha del E5 nuevo (spin-off)

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const min = (ms) => Math.max(0, Math.round(ms / 60000));
let ctx = null; const pitido = () => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); [660, 880, 660].forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = f; const t = ctx.currentTime + i * 0.13; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.22); }); } catch (e) { /* nada */ } };

export class PanelEscape {
  constructor(P, C) { this.P = P; this.C = C; this.F = P?.escape; this.st = null; this.sel = null; this.vistas = new Set(); }
  destruir() { this.parar?.(); this.parar = null; clearInterval(this.tReloj); if (this.el) this.el.removeEventListener('click', this._c); this.el = null; }
  montar(el) {
    this.destruir(); this.el = el; this._c = (e) => this.clic(e); el.addEventListener('click', this._c);
    if (!this.F || this.P?.rol !== 'profesor') { el.innerHTML = `<p class="esc-banda">${ic('info')} Entra como profesor en el portal para ver la cola del guardián. Mientras, puedes probar el juego en la otra pestaña.</p>`; return; }
    const G = this.P.circ?.grupos?.('proy2') || [];
    this.grupo = this.grupo || localStorage.getItem('escape:grupoProf') || G[0]?.id || null; if (!G.some((g) => g.id === this.grupo)) this.grupo = G[0]?.id || null;
    this.G = G;
    el.innerHTML = `<div class="escp"><section class="esc-caja" id="escpPin"><p class="esc-muted">Comprobando el PIN…</p></section>
      <section class="esc-caja"><div class="escp-cab"><h3>${ic('users')} Cola del guardián</h3>
        <label>Grupo <select id="escpGrupo">${G.length ? G.map((g) => `<option value="${esc(g.id)}" ${g.id === this.grupo ? 'selected' : ''}>${esc(g.nombre)}</option>`).join('') : '<option value="">(no hay grupos con Proyecto)</option>'}</select></label>
        <button type="button" class="esc-b" data-p="ranking">${ic('trophy')} Clasificación</button></div>
        <p class="esc-muted escp-ayuda">Cuando un alumno termina una escena, pulsa «Llamar al guardián» y aparece arriba con <b>Llama</b>: está esperando a que le abras la puerta. Pulsa su fila, mira sus textos y elige <b>Abrir puerta</b> (pasa a la siguiente) o <b>Repetir</b> con un comentario (la corrige y vuelve a llamar). Con «Jugando» no tienes que hacer nada.</p>
        <div id="escpTabla"><p class="esc-muted">Cargando…</p></div></section><section class="esc-caja" id="escpDet" hidden></section></div>`;
    el.querySelector('.escp').insertAdjacentHTML('afterbegin', '<section class="esc-caja" id="escpSes"></section><section class="esc-caja" id="escpSaltos"></section>'); this.pintarSesiones();
    if (!document.getElementById('escCSSSaltos')) { const st = document.createElement('style'); st.id = 'escCSSSaltos'; st.textContent = CSS_SALTOS; document.head.appendChild(st); }
    el.querySelector('#escpGrupo').addEventListener('change', (e) => { this.grupo = e.target.value; localStorage.setItem('escape:grupoProf', this.grupo); this.sel = null; this.escuchar(); this.pintarSesiones(); });
    this.pinCaja(); this.escuchar(); montarFinalPanel(this); montarResultados(this); this.tReloj = setInterval(() => this.tabla(), 30000);
  }
  // Sesiones: el profesor abre cada escena para la clase (E1 siempre abierta). Se guarda en «apartados» del grupo.
  // I2 · «Abrir escenario» por alumno o para todo el grupo
  pintarSaltos() { const c = this.el?.querySelector('#escpSaltos'); if (!c) return; const g = this.G?.find((x) => x.id === this.grupo); c.hidden = !g; c.innerHTML = htmlSaltosGrupo(this.C, g); }
  pintarSesiones() {
    this.pintarSaltos();
    const c = this.el?.querySelector('#escpSes'); if (!c) return; const g = this.G?.find((x) => x.id === this.grupo);
    if (!g) { c.innerHTML = `<h3>${ic('calendar')} Sesiones</h3><p class="esc-muted">No hay grupos con Proyecto.</p>`; return; }
    const S = M.sesionesAbiertas(g.apartados);
    c.innerHTML = `<div class="escp-cab"><h3>${ic('calendar')} Sesiones · ${esc(g.nombre)}</h3><span class="esc-muted">Abre cada escena cuando toque en clase. Una escena cerrada sale con candado («Se abre en la próxima sesión»), aunque el alumno haya terminado la anterior. No se pierde nada de lo hecho.</span></div>
      <ul class="escp-ses">${M.ESCENAS.map((e, i) => { const ab = S.has(e); const t = this.C.escenarios[i].titulo;
        return `<li class="${ab ? 'ab' : ''}"><span>${ic(ab ? 'lock-open' : 'lock')} <b>${esc(e)}</b> ${esc(t)}</span>${e === 'E1' ? '<small class="esc-muted">Siempre abierta</small>' : `<button type="button" class="esc-b ${ab ? '' : 'pri'}" role="switch" aria-checked="${ab}" data-p="sesion:${e}:${ab ? 'cerrar' : 'abrir'}">${ab ? ic('lock') + ' Cerrar escena' : ic('lock-open') + ' Abrir escena para la clase'}</button>`}</li>`; }).join('')}</ul><p class="esc-msg" id="escpSesMsg"></p>`;
  }
  async pinCaja(modo) {
    const c = this.el?.querySelector('#escpPin'); if (!c) return; const hay = modo === 'cambiar' ? false : await this.F.hayPin();
    if (hay === 'sinReglas') { c.innerHTML = `<p class="esc-banda mal">${ic('triangle-exclamation-point')} Las reglas del escape room aún no están desplegadas en Firebase: no se puede poner el PIN, ni guardar en la nube, ni abrir puertas. Despliega <code>fuente/tools/firebase/firestore.rules</code> (ver LEEME.txt).</p>`; return; }
    if (hay) { c.innerHTML = `<div class="escp-cab"><h3>${ic('key')} PIN del guardián</h3><span class="esc-est ok">${ic('circle-check')} Puesto. No se guarda en ningún sitio: solo su huella.</span><button type="button" class="esc-b" data-p="cambiarPin">Cambiar el PIN</button></div>`; return; }
    c.innerHTML = `<h3>${ic('key')} ${modo === 'cambiar' ? 'Nuevo PIN del guardián' : 'Pon tu PIN de guardián'}</h3><p class="esc-muted">Lo escribes tú en el móvil o el ordenador del alumno para abrirle la puerta. De 6 a 8 cifras. Al cambiarlo, el anterior deja de valer.</p>
      <div class="escp-pin"><input id="escpP1" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="PIN"><input id="escpP2" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="Repite el PIN"><button type="button" class="esc-b pri" data-p="fijarPin">Guardar PIN</button>${modo === 'cambiar' ? '<button type="button" class="esc-b" data-p="noCambiar">Cancelar</button>' : ''}</div><p class="esc-msg" id="escpPinMsg"></p>`;
  }
  escuchar() {
    this.parar?.(); this.parar = null; this.st = null; if (!this.grupo) { this.el.querySelector('#escpTabla').innerHTML = '<p class="esc-muted">Elige un grupo.</p>'; return; }
    this.parar = this.F.escucharGrupo(this.grupo, (st) => {
      const nuevas = [...st.estados.entries()].filter(([al, s]) => s.llamada && !st.abre.has(`${al}_${s.llamada.esc}`) && !this.vistas.has(al + s.llamada.ms));
      if (this.st && nuevas.length) pitido(); nuevas.forEach(([al, s]) => this.vistas.add(al + s.llamada.ms));
      this.st = st; this.tabla(); if (this.sel) this.detalle(this.sel);
    }, (e) => { const t = this.el?.querySelector('#escpTabla'); if (t) t.innerHTML = `<p class="esc-banda mal">${ic('triangle-exclamation-point')} No se pueden leer los datos (${esc(e?.code || e?.message || 'error')}). ¿Están desplegadas las reglas?</p>`; });
  }
  filas() {
    const st = this.st; if (!st) return [];
    return [...st.estados.entries()].map(([al, s]) => {
      const abiertas = new Set(M.ESCENAS.filter((e) => st.abre.has(`${al}_${e}`)));
      const llama = s.llamada && !abiertas.has(s.llamada.esc) ? s.llamada : null; const rep = st.prof.get(al)?.repetir || {};
      const repite = !llama && rep[s.escena] && !abiertas.has(s.escena);
      let flags = 0; for (const E of Object.values(s.evid || {})) for (const v of Object.values(E || {})) if (v && typeof v === 'object' && v.r && M.sospecha(v.r, v.t).aviso) flags++;
      return { al, n: +s.numero || +String(al).split('_').pop(), s, abiertas, llama, repite, flags };
    });
  }
  tabla() {
    const t = this.el?.querySelector('#escpTabla'); if (!t || !this.st) return; const F = this.filas(); const ahora = Date.now();
    F.sort((a, b) => (!!b.llama - !!a.llama) || (a.llama && b.llama ? a.llama.ms - b.llama.ms : a.n - b.n));
    if (!F.length) { t.innerHTML = '<p class="esc-muted">Todavía no ha entrado nadie de este grupo al escape room.</p>'; return; }
    t.innerHTML = `<div class="esc-tabla-w"><table class="escp-t"><thead><tr><th>Nº</th><th>Escena</th><th>Estado</th><th>Min.</th><th>Puertas</th><th>Avisos</th><th></th></tr></thead><tbody>${F.map((f) => `<tr class="${f.llama ? 'llama' : ''} ${this.sel === f.al ? 'sel' : ''}" data-p="ver:${esc(f.al)}">
      <td><b>${String(f.n).padStart(2, '0')}</b></td><td>${esc(f.s.escena || 'E1')}</td>
      <td title="${esc((({ espera, haz }) => `${espera} ${haz}`)(explicaEstado({ llama: f.llama, repite: f.repite, terminado: f.abiertas.has('E5') })))}">${f.llama ? `<span class="esc-est esp">${ic('bell')} Llama (${esc(f.llama.esc)})</span>` : f.repite ? `<span class="esc-est mal">${ic('rotate-ccw')} Repetir</span>` : f.abiertas.has('E5') ? `<span class="esc-est ok">${ic('trophy')} Terminado</span>` : 'Jugando'}</td>
      <td>${f.llama ? min(ahora - f.llama.ms) + ' esperando' : min(ahora - (f.s.log?.inicio || ahora))}</td>
      <td class="escp-pu">${M.ESCENAS.map((e) => { const cl = clasePuerta(this.G?.find((x) => x.id === this.grupo), f, e); return `<span class="${cl}" title="${e}${cl === 'nos' ? ' · no superada' : cl === 'sal' ? ' · escenario abierto por el profesor' : ''}">${e.slice(1)}</span>`; }).join('')}</td>
      <td>${f.flags ? `<span class="escp-flag" title="posible texto no escrito aquí">${ic('triangle-exclamation-point')} ${f.flags}</span>` : ''}</td>
      <td>${f.llama ? `<button type="button" class="esc-b pri" data-p="abrir:${esc(f.al)}:${esc(f.llama.esc)}">${ic('door-open')} Abrir</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  }
  detalle(al) {
    const d = this.el?.querySelector('#escpDet'); const f = this.filas().find((x) => x.al === al); if (!d || !f) return; this.sel = al; d.hidden = false;
    const s = f.s; const e = f.llama?.esc || s.escena || 'E1'; const E = this.C.escenarios.find((x) => x.id === e);
    const evid = (Ex) => {
      const ev = s.evid?.[Ex.id] || {}; const L = [];
      if (Ex.id === 'E1') { const r = M.revisarCV(ev, s.mini?.E1?.cv?.foto); const viejo = M.evaluarCV(s.mini?.E1?.cv || {}); L.push(`<p><b>CV:</b> ${r.completo ? 'completo' : `${r.hechos}/${r.total} · falta ` + esc(r.faltan.join(', '))}${r.trampas.length ? ` · <span class="esc-est mal">${esc(r.trampas.map((x) => x.motivo).join(' '))}</span>` : ''}${ev.cv?.enlace ? ` · <a href="${esc(/^https?:\/\//.test(ev.cv.enlace) ? ev.cv.enlace : '#')}" target="_blank" rel="noopener">enlace</a>` : ''}</p>${viejo.completo && !r.completo ? '<p class="esc-muted">Tenía el CV de la versión anterior (de elegir opciones): ahora tiene que escribirlo.</p>' : ''}`); }
      if (Ex.id === 'E2') { const m = s.mini?.E2 || {}; const nom = (id) => X.EMPRESAS.find((e) => e.id === id)?.nombre || id; const cur = M.cursosCV(s);
        L.push(`<p><b>Entrevista:</b> ${m.entrevista ? esc(nom(m.entrevista)) : 'todavía no'}${m.mejor && m.mejor !== m.entrevista ? ' · mejor oferta: ' + esc(nom(m.mejor)) : ''} · ${Object.keys(m.env || {}).length} ofertas probadas · <b>Cursos:</b> ${cur.length ? esc(cur.join(', ')) : 'ninguno'}${m.cursoFallos ? ` (${m.cursoFallos} intentos fallidos)` : ''}</p>`); }
      if (Ex.id === 'E3') { const m = s.mini?.E3 || {}; L.push(`<p><b>Peligros:</b> ${Object.keys(m.hallados || {}).length}/${Ex.mini.caza.peligros.length} · ${m.fallos || 0} fallos</p>`); }
      if (Ex.id === 'E5') L.push(`<div class="escp-ficha5">${fichaHTML(s, { panel: true })}</div>`);
      if (Ex.id === 'E4') { const m = s.mini?.E4 || {}; L.push(`<p><b>Cuadrante:</b> ${m.cuadranteOk ? 'correcto' : 'no'} · <b>Factura:</b> ${m.facturaOk ? 'correcta' : 'no'}${m.facTotal ? ' (escribió ' + esc(m.facTotal) + ')' : ''} · ${m.facFallos || 0} fallos</p>`); }
      const campos = M.listaTextos(this.C, Ex.id, s).map((x) => [x.id, x.etiqueta]);
      for (const [id, et] of campos) { const v = ev[id] || {}; const sos = M.sospecha(v.r, v.t); L.push(`<div class="escp-ev"><b>${esc(et)}</b>${sos.aviso ? ` <span class="escp-flag">${ic('triangle-exclamation-point')} posible texto no escrito aquí: ${esc(sos.motivos.join(', '))}</span>` : ''}<p>${esc(v.t || '') || '<i>vacío</i>'}</p></div>`); }
      return L.join('');
    };
    d.innerHTML = `<div class="escp-cab"><h3>${ic('user')} Nº ${String(f.n).padStart(2, '0')} · ${esc(e)}. ${esc(E.titulo)}</h3><button type="button" class="esc-b" data-p="cerrarDet">${ic('x')}</button></div>
      ${(() => { const L = this.C.escenarios.filter((x) => Object.values(s.evid?.[x.id] || {}).some((v) => v && v.r && M.sospecha(v.r, v.t).aviso)).map((x) => x.id); return L.length ? `<p class="escp-flag">${ic('triangle-exclamation-point')} posible texto no escrito aquí en: ${esc(L.join(', '))} (mira abajo). No es una prueba: pregúntale.</p>` : ''; })()}
      ${(() => { const X = explicaEstado({ llama: f.llama, repite: f.repite, terminado: f.abiertas.has('E5') }); return `<div class="escp-que"><p><b>Qué espera:</b> ${esc(X.espera)}</p><p><b>Qué tienes que hacer:</b> ${esc(X.haz)}</p></div>`; })()}
      <p class="escp-preg">${ic('message-circle')} <b>Pregunta del guardián:</b> ${esc(E.pregunta)}</p>
      ${evid(E)}
      <div class="esc-acts">${f.abiertas.has(e) ? `<span class="esc-est ok">${ic('door-open')} Puerta abierta</span><button type="button" class="esc-b" data-p="cerrarP:${esc(al)}:${esc(e)}">Volver a cerrarla</button>` : `<button type="button" class="esc-b pri" data-p="abrir:${esc(al)}:${esc(e)}">${ic('door-open')} Abrir puerta</button>`}
        <input id="escpRep" maxlength="120" placeholder="Comentario de 1 línea para repetir" autocomplete="off"><button type="button" class="esc-b" data-p="repetir:${esc(al)}:${esc(e)}">${ic('rotate-ccw')} Repetir</button>
        <button type="button" class="esc-b" data-p="imprimir:${esc(al)}">${ic('printer')} Imprimir todo</button></div>
      ${htmlSaltosAlumno(this.C, this.G?.find((x) => x.id === this.grupo), f)}
      <details><summary>Otras escenas</summary>${this.C.escenarios.filter((x) => x.id !== e).map((x) => `<h4>${esc(x.id)}. ${esc(x.titulo)} ${f.abiertas.has(x.id) ? ic('circle-check') : ''}</h4>${evid(x)}`).join('')}</details>`;
  }
  ranking() {
    const d = this.el.querySelector('#escpDet'); d.hidden = false; this.sel = null;
    const F = this.filas().map((f) => { const ult = Math.max(0, ...[...f.abiertas].map((e) => this.st.abre.get(`${f.al}_${e}`)?.fecha?.toMillis?.() || 0)); return { ...f, sup: f.abiertas.size, ult }; })
      .sort((a, b) => b.sup - a.sup || a.ult - b.ult || b.s.energia - a.s.energia);
    d.innerHTML = `<div class="escp-cab"><h3>${ic('trophy')} Clasificación</h3><button type="button" class="esc-b" data-p="cerrarDet">${ic('x')}</button></div><p class="esc-muted">Por escenas superadas y, a igualdad, quién llegó antes. Solo números de lista.</p>
      <ol class="escp-rank">${F.map((f) => `<li><b>Nº ${String(f.n).padStart(2, '0')}</b> · ${f.sup} ${f.sup === 1 ? 'escena' : 'escenas'}${f.ult ? ' · ' + new Date(f.ult).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : ''}</li>`).join('')}</ol>`;
  }
  async clic(e) {
    const b = e.target.closest('[data-p]'); if (!b) return; const [k, al, es] = b.dataset.p.split(':'); const F = this.F;
    try {
      if (await clicSaltos(this, k, al, es)) return;
      if (k === 'ver') { if (e.target.closest('button')) return; return this.detalle(al); }
      if (k === 'cerrarDet') { this.sel = null; this.el.querySelector('#escpDet').hidden = true; return this.tabla(); }
      if (k === 'ranking') return this.ranking();
      if (k === 'sesion') {
        const g = this.G?.find((x) => x.id === this.grupo); if (!g || !this.P.circ?.guardarApartados) return; b.disabled = true;
        // en el token, la clave cambia lo de por defecto (E1–E2 abiertas, E3–E5 cerradas)
        const quiere = es === 'abrir'; const nuevo = alternarCerrada(g.apartados, M.claveSesion(al), M.SESION_DEFECTO.has(al) === quiere);
        await this.P.circ.guardarApartados(g.id, nuevo); g.apartados = nuevo.slice();
        this.pintarSesiones(); const m = this.el.querySelector('#escpSesMsg'); if (m) m.innerHTML = `${ic('circle-check')} ${es === 'abrir' ? 'Abierta' : 'Cerrada'} para ${esc(g.nombre)}. Los alumnos lo ven al momento.`; return;
      }
      if (k === 'abrir') { b.disabled = true; await F.abrirPuerta(al, es); return; }
      if (k === 'cerrarP') { if (confirm('¿Volver a cerrar esta puerta?')) await F.cerrarPuerta(al, es); return; }
      if (k === 'repetir') { const t = this.el.querySelector('#escpRep')?.value.trim(); if (!t) { alert('Escribe un comentario corto para el alumno.'); return; } await F.repetir(al, es, t); this.el.querySelector('#escpRep').value = ''; return; }
      if (k === 'imprimir') { const f = this.filas().find((x) => x.al === al); return imprimirTexto(textoAlumno(this.C, f), `Escape room · nº ${f.n}`); }
      if (k === 'cambiarPin') return this.pinCaja('cambiar');
      if (k === 'noCambiar') return this.pinCaja();
      if (k === 'fijarPin') {
        const a = this.el.querySelector('#escpP1').value, c = this.el.querySelector('#escpP2').value; const m = this.el.querySelector('#escpPinMsg');
        if (!M.pinNuevoValido(a)) { m.textContent = 'El PIN nuevo tiene que tener de 6 a 8 cifras.'; return; }
        if (a !== c) { m.textContent = 'Los dos PIN no coinciden.'; return; }
        await F.fijarPin(a); return this.pinCaja();
      }
    } catch (er) { alert('No se ha podido hacer: ' + (er?.code || er?.message || er)); b.disabled = false; }
  }
}
export function textoAlumno(C, f) {
  const L = [`Nº ${f.n} · puertas abiertas: ${[...f.abiertas].join(', ') || 'ninguna'}`];
  for (const E of C.escenarios) L.push(`${E.id}. Pregunta del guardián: ${E.pregunta}`);
  return L.join('\n') + '\n\n' + M.resumenTexto(C, f.s, f.abiertas, (v) => (M.sospecha(v.r, v.t).aviso ? ' [posible texto no escrito aquí]' : ''));
}
