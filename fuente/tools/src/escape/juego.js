// Escape room «Rumbo al empleo» (PIAC · Proyecto 2º CFGB). Juego 2D visto desde arriba, en DOM.
// Contenido: contenido.json (textos de Pablo, tal cual) + extra.js (lo inventado para el juego, editable).
// Lógica: motor.js (probada). Datos: window.PORTAL.escape (src/portal/escape-fb.js). Panel del profesor: panel.js.
import CONTENIDO from './contenido.json';
import * as M from './motor.js';
import * as X from './extra.js';
import { ic } from '../ui/iconos.js';
import { CSS, CSS2 } from './estilo.js';
import { PanelEscape } from './panel.js';
import { imprimirTexto } from './imprimir.js';
import { ARTE } from './arte.js';
import { abrirHistoria, anotarPuerta, anotarLlamada, anotarRepetir } from './final/historia.js';
import * as Prueba from './profe-prueba.js';
import { iniciarVoto } from './final/voto.js';
import { URL_ESCAPE, decidirAcceso, tieneAvance, continuarSinTarea, resumenAvance } from './acceso.js'; // el escape solo se abre si el profesor lo ha asignado como tarea
import { pintarBloqueo, CSS_ACCESO } from './acceso-ui.js';
import * as E5 from './e5/ui.js'; // E5 «Mi propia empresa» (spin-off, bloque F) y sus muebles
// Objetos que son personas dibujadas en la escena: su diana es un aro transparente para que se vea la persona.
const PERSONAS = new Set(['jefe', 'jefe_turno', 'socio', 'inversor']);

const AVATAR = `<svg viewBox="0 0 40 48" aria-hidden="true"><ellipse cx="20" cy="45" rx="11" ry="3" fill="#000" opacity=".18"/><rect x="9" y="22" width="22" height="20" rx="9" fill="#DE0714"/><rect x="9" y="34" width="22" height="8" rx="4" fill="#506C88"/><circle cx="20" cy="15" r="10" fill="#f2c9a0"/><path d="M10 14 q1-10 10-10 q9 0 10 10 q-4-5 -10-5 q-6 0 -10 5z" fill="#3b2a20"/><circle cx="16.5" cy="16" r="1.3" fill="#2b2b2b"/><circle cx="23.5" cy="16" r="1.3" fill="#2b2b2b"/><path d="M17 20 q3 2 6 0" stroke="#a0522d" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toFixed(2).replace('.', ',');
const ICO_ESC = { E1: 'bed-double', E2: 'map', E3: 'hard-hat', E4: 'calendar', E5: 'rocket' };
function ponerCSS() { if (document.getElementById('escCSS')) return; const s = document.createElement('style'); s.id = 'escCSS'; s.textContent = CSS + CSS2 + CSS_ACCESO; document.head.appendChild(s); }

// --------------------------------------------------------------------------- sonidos suaves (sin música)
let actx = null;
function pitido(tipo, mudo) {
  if (mudo) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const T = { ok: [660, 880], mal: [300, 220], puerta: [440, 660, 880], aviso: [520, 520] }[tipo] || [600];
    T.forEach((f, i) => { const o = actx.createOscillator(); const g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; const t = actx.currentTime + i * 0.11; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.2); });
  } catch (e) { /* sin sonido */ }
}

export class EscapeRoom {
  constructor(host, def, opts = {}) {
    ponerCSS(); Prueba.ponerCSS();
    this.host = host; this.def = def; this.opts = opts; this.P = window.PORTAL || null;
    this.C = M.importarContenido(CONTENIDO);
    this.prof = !!opts.esProfesor;
    // Vista de prueba del profesor: se marca solo si el rol interno es «profesor» (no basta un flag en la consola).
    const prueba = Prueba.marcar(this);
    this.fb = prueba ? null : (!this.prof && this.P?.rol === 'alumno' && this.P?.escape?.disponible?.() ? this.P.escape : null);
    this.clave = prueba ? Prueba.CLAVE : 'escape:' + (this.P?.ambito?.() || 'anon');
    this.mudo = localStorage.getItem('escape:mudo') === '1';
    this.abiertas = new Set(); this.sinReglas = false; this.prof_doc = {}; this.reg = {}; this.U = [];
    this.vista = this.prof ? 'panel' : 'juego';
    host.classList.add('esc-host');
    host.innerHTML = `${opts.cabecera || ''}<div class="esc" id="escRoot"><p class="esc-cargando">Cargando…</p></div><div class="esc-modal" id="escModal" hidden></div><div class="esc-toast" id="escToast" role="status" aria-live="polite"></div>`;
    this.$ = (s) => host.querySelector(s);
    this._click = (e) => this.onClick(e); host.addEventListener('click', this._click);
    this._kd = (e) => this.onKey(e, true); this._ku = (e) => this.onKey(e, false);
    window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
    this._vis = () => { if (document.hidden && this.campoActivo) { const r = this.registro(this.campoActivo, this.campoEsc); r.pestanas++; } };
    document.addEventListener('visibilitychange', this._vis);
    this._ap = () => { if (!this.arrancado) { this.acceso(); return; } if (this.s && this.vista === 'juego' && this.$('#escSala')) { const ok = M.escenaJugable(this.s.escena, this.abiertas, this.sesiones(), this.saltos()); if (ok !== this.s.escena) { this.s.escena = ok; this.marcarURL(); } this.pintarTodo(); } };
    window.addEventListener('portal-apartados', this._ap);
    this.keys = new Set(); this.raf = 0;
    this.iniciar();
  }
  destruir() {
    this.muerto = true; cancelAnimationFrame(this.raf); clearTimeout(this.tGuardar); clearInterval(this.tPuertas); clearInterval(this.tAcceso);
    this.U.forEach((u) => { try { u(); } catch (e) { /* nada */ } }); this.panel?.destruir();
    this.host.removeEventListener('click', this._click); window.removeEventListener('keydown', this._kd); window.removeEventListener('keyup', this._ku);
    document.removeEventListener('visibilitychange', this._vis); window.removeEventListener('portal-apartados', this._ap); this.host.classList.remove('esc-host');
    document.getElementById('escPruebaFija')?.remove();
  }
  // --------------------------------------------------------------------------- arranque y guardado
  async iniciar() {
    let local = null; try { local = JSON.parse(localStorage.getItem(this.clave) || 'null'); } catch (e) { local = null; }
    let serv = null;
    if (this.fb) {
      const r = await this.fb.cargar(); serv = r.estado; this.sinReglas = r.sinReglas;
      const p = await this.fb.puertas(); this.abiertas = p.abiertas; this.sinReglas = this.sinReglas || p.sinReglas;
      this.U.push(this.fb.escucharProf((d) => this.alProf(d)));
    } else if (this.prof) { try { this.abiertas = new Set(JSON.parse(localStorage.getItem(this.clave + ':puertas') || '[]')); } catch (e) { /* nada */ } }
    if (this.muerto) return;
    // Puerta de la tarea: sin tarea asignada el alumno no empieza; si ya tenía avance se conserva tal cual (solo lectura).
    this.cargado = { serv, local }; this.acceso();
  }
  // Decide si se puede jugar (ver acceso.js). No escribe nada: ni en Firestore ni en el navegador.
  acceso() {
    if (this.muerto || this.arrancado || !this.cargado) return;
    const A = this.P?.aula; const { serv, local } = this.cargado;
    const d = decidirAcceso({ rol: this.P?.rol, itemsListos: !!A?.itemsListos?.(), asignada: !!A?.asignacionActividad?.(URL_ESCAPE), avance: tieneAvance(serv, local), continuar: continuarSinTarea(window.PORTAL_SESION?.apartados) });
    if (d === 'jugar') { this.arrancado = true; clearInterval(this.tAcceso); return this.arrancar(serv, local); }
    this.vista = 'bloqueo';
    const base = M.restaurar(serv, local); const R = this.$('#escRoot'); if (R) pintarBloqueo(R, { tipo: d, resumen: resumenAvance(base, this.abiertas), volver: this.opts.volver, cab: ic });
    if (!this.tAcceso) this.tAcceso = setInterval(() => this.acceso(), 1500); // por si la tarea llega sin avisar
  }
  arrancar(serv, local) {
    this.vista = this.prof ? 'panel' : 'juego';
    this.s = M.restaurar(serv, local);
    const pedida = (/\/escape\/(E[1-5])\b/.exec(location.hash) || [])[1];
    const quiere = pedida || this.s.escena; const ok = M.escenaJugable(quiere, this.abiertas, this.sesiones(), this.saltos());
    if (quiere !== ok && M.escenasPermitidas(this.abiertas, this.saltos()).includes(quiere)) setTimeout(() => this.toast(`${ic('lock')} «${esc(this.C.escenarios[M.ESCENAS.indexOf(quiere)].titulo)}» se abre en la próxima sesión. Tu avance está guardado.`, 6000), 300);
    else if (pedida && pedida !== ok) setTimeout(() => this.toast(`${ic('lock')} La escena ${pedida} sigue cerrada. Antes tiene que abrirte la puerta el guardián.`, 5000), 300);
    this.s.escena = ok; this.marcarURL();
    if (this.prof_doc && Object.keys(this.prof_doc).length) this.alProf(this.prof_doc);
    if (this.s.llamada) this.vigilarPuertas();
    this.pintarTodo();
    if (this.fb) iniciarVoto(this); // escaparate (G3): botón «Votar» cuando el profesor abre la votación
  }
  marcarURL() { const base = this.def ? `#asig/${this.def.asig}/actividades/${this.def.id}` : location.hash; const u = `${base}/${this.s.escena}`; if (location.hash !== u && this.vista === 'juego') history.replaceState(null, '', u); }
  guardar() {
    const s = this.s; s.log.actMs = Date.now();
    if (Prueba.esVistaPrueba(this)) { Prueba.guardarPrueba(this); return; }
    try { localStorage.setItem(this.clave, JSON.stringify(s)); } catch (e) { /* lleno */ }
    if (!this.fb || this.sinReglas) return;
    clearTimeout(this.tGuardar);
    this.tGuardar = setTimeout(() => this.fb.guardar(this.s).then(() => { this.$('#escNube')?.classList.remove('mal'); }).catch(() => { this.$('#escNube')?.classList.add('mal'); }), 1500);
  }
  get E() { return this.C.escenarios.find((e) => e.id === this.s.escena); }
  ev(e = this.s.escena) { return (this.s.evid[e] = this.s.evid[e] || {}); }
  mi(e = this.s.escena) { return (this.s.mini[e] = this.s.mini[e] || {}); }
  energia(d) { this.s.energia = Math.max(10, Math.min(100, (this.s.energia ?? 100) + d)); const b = this.$('#escEnergia'); if (b) b.style.setProperty('--v', this.s.energia + '%'); }
  inv(k, icono, t) { if (this.s.inv.some((x) => x.k === k)) return; this.s.inv.push({ k, i: icono, t }); this.pintarLado(); }
  toast(html, ms = 3200) { const t = this.$('#escToast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(this.tToast); this.tToast = setTimeout(() => t.classList.remove('on'), ms); }

  // --------------------------------------------------------------------------- pintado general
  // El portal llama a pintar() cada vez que cambian sus datos (tareas, avisos…): antes de cargar no hace nada y,
  // con la sala ya pintada, solo refresca el lateral (no rehace la sala, el panel del guardián ni abre el tutorial otra vez).
  pintar() {
    if (!this.arrancado) return this.acceso();
    const R = this.$('#escRoot'); if (!R) return;
    if (this.vista === 'juego' && !this.s) return;
    if (this.vista === 'juego' && R.querySelector('#escSala')) return this.pintarLado();
    if (this.vista === 'panel' && this.panel?.el && R.contains(this.panel.el)) return;
    return this.pintarTodo();
  }
  pintarTodo() {
    const R = this.$('#escRoot'); if (!R) return; if (this.vista === 'juego' && !this.s) return;
    const tabs = this.prof ? `<div class="esc-tabs" role="tablist"><button role="tab" data-e="vista:panel" class="${this.vista === 'panel' ? 'on' : ''}">${ic('shield-check')} Panel del guardián</button><button role="tab" data-e="vista:juego" class="${this.vista === 'juego' ? 'on' : ''}">${ic('gamepad-2')} Probar el juego</button></div>` : '';
    if (this.vista === 'panel') { R.innerHTML = tabs + '<div id="escPanel"></div>'; cancelAnimationFrame(this.raf); this.panel = this.panel || new PanelEscape(this.P, this.C); this.panel.montar(R.querySelector('#escPanel')); Prueba.elevarBarra(this); return; }
    this.panel?.destruir(); this.panel = null;
    const s = this.s; const E = this.E;
    const jug = M.escenasJugables(this.abiertas, this.sesiones(), this.saltos()); const SES = this.sesiones(); const NOS = new Set(M.noSuperadas(this.abiertas, this.saltos()));
    const mapa = M.ESCENAS.map((id, i) => { const sup = this.abiertas.has(id); const act = id === s.escena; const acc = jug.includes(id); const nos = NOS.has(id) && !act; const ses = !!SES && !SES.has(id) && !act && !nos;
      return `<li class="${sup ? 'sup' : ''} ${act ? 'act' : ''} ${!sup && !act ? (acc ? 'acc' : 'cer') : ''}"><button type="button" data-e="${acc ? 'ir:' + id : ses ? 'sesion:' + id : 'cerrada'}" aria-label="${esc(this.C.escenarios[i].titulo)}: ${sup ? 'superada' : ''}${sup && act ? ', ' : ''}${act ? 'estás aquí' : ''}${!sup && !act ? (nos ? 'no superada' : acc ? 'abierta' : ses ? 'se abre en la próxima sesión' : 'cerrada') : ''}" ${act ? 'aria-current="step"' : ''}><b>${ses && !sup ? ic('lock') : sup ? ic('check') : act ? ic(ICO_ESC[id]) : acc ? ic('lock-open') : ic('lock')}</b><span>${esc(this.C.escenarios[i].titulo)}</span>${ses ? '<small class="esc-ses">Próxima sesión</small>' : ''}${nos ? '<small class="esc-ses nosup">No superada</small>' : ''}</button></li>`; }).join('');
    const aviso = this.prof ? `<p class="esc-banda">${ic('info')} Vista del profesor: las puertas se abren sin PIN y no se guarda en el portal.</p>`
      : !this.fb ? `<p class="esc-banda">${ic('info')} Sin sesión: se guarda solo en este navegador y las puertas no se abren.</p>`
      : this.sinReglas ? `<p class="esc-banda mal">${ic('triangle-exclamation-point')} El escape room aún no está activado: avisa a tu profesor.</p>` : '';
    R.innerHTML = `${tabs}${aviso}${Prueba.htmlBarra(this)}
      <header class="esc-top"><div class="esc-tit"><h1>${ic('door-open')} Rumbo al empleo</h1></div>
        <div class="esc-btns"><div class="esc-ener" title="Energía">${ic('battery-charging')}<span class="esc-ener-b" id="escEnergia" style="--v:${s.energia}%"></span></div><span class="esc-nube" id="escNube" title="Guardado">${ic('save')}</span>
          <button type="button" class="esc-b ic" data-e="sencillo" aria-pressed="${!!s.sencillo}" title="${s.sencillo ? 'Modo juego' : 'Modo sencillo'}" aria-label="${s.sencillo ? 'Modo juego' : 'Modo sencillo'}">${ic(s.sencillo ? 'gamepad-2' : 'layout-grid')}</button>
          <button type="button" class="esc-b ic" data-e="mudo" aria-label="${this.mudo ? 'Activar sonido' : 'Quitar sonido'}" title="Sonido">${ic(this.mudo ? 'volume-x' : 'volume-2')}</button>
          <button type="button" class="esc-b ic" data-e="ayuda" aria-label="Ayuda" title="Ayuda">${ic('circle-question-mark')}</button></div></header>
      <ol class="esc-mapa" aria-label="Escenas">${mapa}</ol>
      <div id="escObjetivo"></div>
      <div class="esc-main"><section class="esc-salaw" aria-label="${esc(E.titulo)}"><div id="escSala"></div></section>
        <aside class="esc-lado" id="escLado" aria-live="polite"></aside></div>`;
    this.pintarSala(); this.pintarLado();
    Prueba.elevarBarra(this);
    if (!this.$('#escModal').hidden) return;
    if (!this.s.log?.intro) return this.intro(0);
    let visto = false; try { visto = localStorage.getItem('escape:tuto') === '1'; } catch (e) { /* nada */ }
    if (!visto) this.tutorial(0);
  }
  // Introducción (3 pantallas): de qué va, qué vas a crear y cómo se supera. Se ve una vez por alumno (log.intro).
  intro(i = 0) {
    const I = X.INTRO; const N = 3;
    const escenas = `<ol class="esc-iesc">${I.escenas.map(([ico, t, ses], k) => `<li><b>${ic(ico)}</b><span>${k + 1}. ${esc(t)}${ses ? `<small>${esc(ses)}</small>` : ''}</span></li>`).join('')}</ol><p class="esc-muted">${ic('clock')} ${esc(I.sesiones)}</p>`;
    const lista = (L) => `<ul class="esc-ilista">${L.map(([ico, t]) => `<li><b>${ic(ico)}</b><span>${esc(t)}</span></li>`).join('')}</ul>`;
    const P = [
      { i: 'door-open', t: I.titulo, h: `<p class="esc-big">${esc(I.historia)}</p>${escenas}` },
      { i: 'pen-line', t: 'Lo que vas a crear', h: lista(I.produces) },
      { i: 'shield-check', t: 'Cómo se supera', h: lista(I.reglas) },
    ];
    const p = P[i];
    this.modal(`<div class="esc-tuto esc-intro"><div class="esc-tpuntos">${P.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div><div class="esc-tico">${ic(p.i)}</div><h2>${esc(p.t)}</h2>${p.h}
      <div class="esc-acts">${i > 0 ? `<button class="esc-b" data-e="introatras">${ic('arrow-left')} Atrás</button>` : '<span></span>'}<button class="esc-b pri" data-e="${i < N - 1 ? 'introsig' : 'introfin'}">${i < N - 1 ? 'Siguiente ' + ic('arrow-right') : '¡Empezar!'}</button></div></div>`, (k) => {
      if (k === 'introsig') return this.intro(i + 1);
      if (k === 'introatras') return this.intro(i - 1);
      if (k === 'introfin') { this.s.log.intro = Date.now(); this.guardar(); this.cerrarModal(); let visto = false; try { visto = localStorage.getItem('escape:tuto') === '1'; } catch (e) { /* nada */ } if (!visto) this.tutorial(0); }
    }, { fijo: true, ancho: true });
  }
  // Mini tutorial de 3 pasos (se puede saltar y volver a abrir con «?»)
  tutorial(i = 0) {
    const P = [
      { i: 'footprints', t: 'Muévete', d: this.esMovil() ? 'Toca el suelo para andar.' : 'Flechas o W A S D. O toca el suelo.', demo: this.esMovil() ? `<div class="esc-tdemo"><span class="esc-tap"><i></i>${ic('hand')}</span></div>` : `<div class="esc-tdemo">${['arrow-left', 'arrow-up', 'arrow-down', 'arrow-right'].map((x) => `<kbd>${ic(x === 'arrow-down' ? 'chevron-down' : x === 'arrow-up' ? 'arrow-up' : x)}</kbd>`).join('')}</div>` },
      { i: 'hand', t: 'Toca lo que brilla', d: 'La flecha roja te dice qué hacer ahora. Lo amarillo son pistas.', demo: `<div class="esc-tdemo"><span class="esc-hs objetivo demo"><span class="esc-hs-c">${ic('laptop')}</span><i class="esc-flecha">${ic('chevron-down')}</i></span><span class="esc-hs demo"><span class="esc-hs-c">${ic('sticky-note')}</span><i class="esc-bpista">${ic('lightbulb')}</i></span></div>` },
      { i: 'bell', t: 'Llama al guardián', d: 'Al terminar, tu profesor abre la puerta.', demo: `<div class="esc-tdemo"><span class="esc-b pri">${ic('bell')} Llamar al guardián</span></div>` },
    ];
    const p = P[i];
    this.modal(`<div class="esc-tuto"><div class="esc-tpuntos">${P.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div><div class="esc-tico">${ic(p.i)}</div><h2>${i + 1}. ${esc(p.t)}</h2><p class="esc-big">${esc(p.d)}</p>${p.demo}
      <div class="esc-acts"><button class="esc-b" data-e="tutofin">Saltar</button><button class="esc-b pri" data-e="${i < 2 ? 'tutosig' : 'tutofin'}">${i < 2 ? 'Siguiente ' + ic('arrow-right') : '¡A jugar!'}</button></div></div>`, (k) => {
      if (k === 'tutosig') return this.tutorial(i + 1);
      if (k === 'tutofin') { try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ } this.s.vistaIntro = 1; this.cerrarModal(); }
    });
  }
  esMovil() { return matchMedia('(pointer: coarse)').matches || innerWidth < 600; }
  // --------------------------------------------------------------------------- objetivo: la ÚNICA cosa que toca hacer ahora
  objetivo() {
    const E = this.E; const s = this.s; const m = s.mini[E.id] || {}; const ev = s.evid[E.id] || {};
    const abierta = this.abiertas.has(E.id); const ll = s.llamada?.esc === E.id;
    const R = M.reto(E, s, X.RETO_JUEGO).pasos;
    let pasos = [], i = 0;
    const final = abierta ? { t: E.id === 'E5' ? '¡Terminado! Mira tu final' : 'Puerta abierta: ¡sal!', obj: 'puerta', ic: 'door-open' }
      : ll ? { t: 'Espera al guardián (tu profesor)', obj: 'guardian', ic: 'bell', esp: true } : { t: 'Llama al guardián', obj: 'guardian', ic: 'bell' };
    if (E.id === 'E1') {
      const cv = M.revisarCV(ev, m.cv?.foto);
      pasos = [{ t: `Escribe tu CV en el ordenador (${cv.hechos}/${cv.total})`, obj: 'ordenador', ic: 'laptop', ok: R[0].ok, pistas: ['corcho', 'movil'] },
        { t: 'Escribe y envía tu correo en el buzón', obj: 'buzon', ic: 'mail', ok: R[2].ok, pistas: ['cajon'] }];
    } else if (E.id === 'E2') {
      pasos = [{ t: 'Consigue una entrevista: elige una oferta', obj: 'ofertas', ic: 'building', ok: R[0].ok, todasEmp: true, pistas: ['academia'] },
        { t: 'Apunta 3 empresas reales en tu libreta', obj: 'mesa', ic: 'notebook-pen', ok: R[2].ok, pistas: ['oficina_empleo', 'tablon', 'kiosco', 'farola'] }];
    } else if (E.id === 'E3') {
      const n = Object.keys(m.hallados || {}).length; const T = E.mini.caza.peligros.length;
      pasos = [{ t: `Encuentra los peligros (${n}/${T})`, obj: null, ic: 'search', ok: n >= T, pistas: ['cartel', 'jefe'] },
        { t: 'Escribe tu mejora en el parte', obj: 'mesa', ic: 'notebook-pen', ok: R[2].ok }];
    } else if (E.id === 'E4') {
      pasos = [{ t: 'Haz el cuadrante en el ordenador', obj: 'cuadrante', ic: 'calendar', ok: !!m.cuadranteOk, pistas: ['pizarra', 'telefono'] },
        { t: 'Revisa la factura', obj: 'factura', ic: 'receipt', ok: !!m.facturaOk, pistas: ['archivador'] },
        { t: 'Escribe tu informe al jefe de turno', obj: 'jefe_turno', ic: 'notebook-pen', ok: R[2].ok }];
    } else {
      pasos = E5.objetivoE5(this);
    }
    pasos.push({ ...final, ok: false });
    i = pasos.findIndex((p) => !p.ok); if (i < 0) i = pasos.length - 1;
    return { pasos, i, actual: pasos[i] };
  }
  pintarObjetivo() {
    const el = this.$('#escObjetivo'); if (!el) return; const O = this.objetivo(); const a = O.actual;
    el.innerHTML = `<div class="esc-obj-banda ${a.esp ? 'esp' : ''}"><div class="esc-ob-n"><small>Paso</small><b>${O.i + 1}</b><small>de ${O.pasos.length}</small></div>
      <div class="esc-ob-t"><div class="esc-ob-dots">${O.pasos.map((p, k) => `<span class="${p.ok ? 'ok' : k === O.i ? 'on' : ''}">${p.ok ? ic('check') : k + 1}</span>`).join('<i></i>')}</div><p>${ic(a.ic)} ${esc(a.t)}</p></div>
      ${a.esp ? `<button type="button" class="esc-b" data-e="guardian">${ic('key')} PIN</button>` : a.obj ? `<button type="button" class="esc-b pri esc-ob-ir" data-e="objetivo">${a.obj === 'guardian' ? ic('bell') + ' Llamar' : 'Ir ' + ic('arrow-right')}</button>` : ''}</div>`;
  }
  ayudaControles() { return `<ul class="esc-ctrl"><li>${ic('gamepad-2')} Muévete con las flechas o W A S D. En el móvil, toca el suelo.</li><li>${ic('hand')} Toca un objeto para mirarlo (o acércate y pulsa E).</li><li>${ic('layout-grid')} ¿Te cuesta moverte? Usa el <b>modo sencillo</b>.</li><li>${ic('shield-check')} Al terminar cada escena, llama al guardián (tu profesor).</li></ul>`; }
  // --------------------------------------------------------------------------- la sala
  cosas() {
    const L = X.SALAS[this.s.escena]; const E = this.E; const out = [];
    for (const [id, [x, y, i, n]] of Object.entries(L.cosas)) { const o = E.objetos.find((q) => q.id === id); out.push({ id, x, y, i, n: n || (o ? id : null), pista: !!o, deco: !n && !o }); }
    if (this.s.escena === 'E2') for (const e of X.EMPRESAS) out.push({ id: 'emp:' + e.id, x: e.x, y: e.y, i: 'building', n: e.nombre, emp: e });
    if (this.s.escena === 'E3') {
      const hall = this.mi().hallados || {};
      for (const p of E.mini.caza.peligros) { const [x, y] = X.PELIGROS_POS[p.id] || [50, 50]; out.push({ id: 'pel:' + p.id, x, y, i: hall[p.id] ? (X.PELIGROS_ICONO[p.id] || 'circle') : 'search', n: hall[p.id] ? p.objeto : null, oculto: !hall[p.id], hecho: !!hall[p.id] }); }
      const sv = this.mi().sen || {};
      for (const d of X.SENUELOS) out.push({ id: 'sen:' + d.id, x: d.x, y: d.y, i: sv[d.id] ? d.icono : 'search', n: null, oculto: !sv[d.id], bien: !!sv[d.id] });
    }
    if (this.s.escena === 'E5') out.push(...E5.mueblesSala(this));
    return out;
  }
  pintarSala() {
    const el = this.$('#escSala'); const L = X.SALAS[this.s.escena]; const C = this.cosas(); const vistos = new Set(this.s.inv.map((x) => x.k));
    const O = this.objetivo(); const a = O.actual; const meta = a.obj === 'guardian' ? 'puerta' : a.obj;
    const est = (c) => {
      const L2 = []; if (c.id === meta || (a.todasEmp && c.emp && !c.emp.imposible && !(this.mi().env || {})[c.emp.id]?.ok)) L2.push('objetivo');
      if (c.pista && !vistos.has(this.s.escena + ':' + c.id)) L2.push('pista'); if (c.pista && vistos.has(this.s.escena + ':' + c.id)) L2.push('visto');
      if (c.hecho || (c.emp && this.mi().env?.[c.emp.id]?.ok)) L2.push('hecho'); if (c.emp && this.mi().env?.[c.emp.id] && !this.mi().env[c.emp.id].ok) L2.push('no');
      return L2;
    };
    this.pintarObjetivo();
    if (this.s.sencillo) {
      cancelAnimationFrame(this.raf);
      const orden = C.filter((c) => !c.deco || c.mueble).sort((x, y) => est(y).includes('objetivo') - est(x).includes('objetivo'));
      el.innerHTML = `<div class="esc-grid">${orden.map((c) => { const e = est(c); return `<button type="button" class="esc-gb ${e.join(' ')}" data-e="usar:${c.id}" ${c.mueble ? 'disabled' : ''}>${ic(c.id === 'puerta' && this.abiertas.has(this.s.escena) ? 'door-open' : c.i)}<span>${esc(c.n || (c.oculto ? '¿?' : c.id))}</span>${e.includes('objetivo') ? `<i class="esc-gb-ya">Ahora</i>` : e.includes('pista') ? `<i class="esc-bpista">${ic('lightbulb')}</i>` : ''}</button>`; }).join('')}</div>`;
      return;
    }
    const pos = this.s.pos[this.s.escena] || L.inicio; this.av = { x: pos[0], y: pos[1] };
    let arte = ARTE[this.s.escena];
    if (typeof arte === 'function') { if (this.s.escena === 'E5') arte = E5.arteE5(this, arte); else { const P = this.mi().pasos || {}; arte = arte(new Set(Object.keys(P).filter((k) => P[k]?.ok))); } }
    const rotulo = (c) => `<span class="esc-rotulo" style="left:${c.x}%;top:${c.y}%" aria-hidden="true">${ic(c.i)}<b>${esc((this.s.evid.E5?.inv_nombre_logo?.t || '').slice(0, 22))}</b></span>`;
    el.innerHTML = `<div class="esc-sala ${arte ? 'arte' : ''} ${L.mapa ? 'mapa' : ''}" id="escPlano" style="--suelo:${L.suelo};--pared:${L.pared}" data-e="suelo" tabindex="0" aria-label="Sala: toca el suelo para moverte">
      ${arte || (L.mapa ? '<div class="esc-calle h"></div><div class="esc-calle v"></div><div class="esc-mar"></div>' : '<div class="esc-paredes"></div>')}
      ${C.map((c) => { const e = est(c); const puerta = c.id === 'puerta'; const ab = puerta && this.abiertas.has(this.s.escena);
        if (c.mueble && arte) return this.s.escena === 'E5' ? E5.muebleSala(this, c) : c.id === 'mueble:nombre_logo' ? rotulo(c) : '';
        if (c.deco) return `<span class="esc-hs deco ${c.mueble ? 'mueble' : ''}" style="left:${c.x}%;top:${c.y}%" aria-hidden="true"><span class="esc-hs-c">${ic(c.i)}</span>${c.n ? `<span class="esc-et">${esc(c.n)}</span>` : ''}</span>`;
        return `<button type="button" class="esc-hs esc-obj ${e.join(' ')} ${c.oculto ? 'oculto' : ''} ${c.bien ? 'bien' : ''} ${arte && PERSONAS.has(c.id) ? 'persona' : ''} ${c.x > 85 ? 'der' : c.x < 12 ? 'izq' : ''} ${c.emp ? 'emp' : ''} ${puerta ? 'puerta' + (ab ? ' abierta' : '') : ''}" style="left:${c.x}%;top:${c.y}%" data-e="ir:obj:${c.id}" aria-label="${esc(c.n || (c.bien ? 'Esto está bien' : 'Algo sospechoso'))}${e.includes('objetivo') ? ' (ahora)' : ''}">
          ${e.includes('objetivo') ? `<i class="esc-flecha">${ic('chevron-down')}</i>` : ''}<span class="esc-hs-c">${ic(ab ? 'door-open' : c.i)}</span>${c.n && !c.oculto ? `<span class="esc-et">${esc(c.n)}</span>` : ''}
          ${e.includes('hecho') ? `<i class="esc-ok">${ic('check')}</i>` : e.includes('no') ? `<i class="esc-ok no">${ic('x')}</i>` : e.includes('pista') ? `<i class="esc-bpista" title="Pista">${ic('lightbulb')}</i>` : ''}</button>`; }).join('')}
      <div class="esc-av" id="escAv" style="left:${this.av.x}%;top:${this.av.y}%" aria-hidden="true">${AVATAR}</div>
      <button type="button" class="esc-usar" id="escUsar" data-e="usarCerca" hidden>${ic('hand')} Usar</button></div>
      <p class="esc-leyenda"><span><i class="esc-l-obj"></i> Ahora</span><span><i class="esc-l-pista">${ic('lightbulb')}</i> Pista</span><span><i class="esc-l-ok">${ic('check')}</i> Hecho</span></p>`;
    this.bucle();
  }
  bucle() {
    cancelAnimationFrame(this.raf); let t0 = performance.now();
    const paso = (t) => {
      if (this.muerto || this.s.sencillo || this.vista !== 'juego') return;
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; const v = 34 * dt; let dx = 0, dy = 0;
      if (!this.$('#escModal').hidden) this.keys.clear();
      if (this.keys.has('l')) dx -= 1; if (this.keys.has('r')) dx += 1; if (this.keys.has('u')) dy -= 1; if (this.keys.has('d')) dy += 1;
      if (dx || dy) { this.dest = null; const n = Math.hypot(dx, dy); this.av.x += (dx / n) * v; this.av.y += (dy / n) * v * 1.4; }
      else if (this.dest) { const ex = this.dest.x - this.av.x, ey = (this.dest.y - this.av.y) / 1.4; const d = Math.hypot(ex, ey); if (d < 1.2) { const f = this.dest.f; this.dest = null; f && f(); } else { this.av.x += (ex / d) * Math.min(v, d); this.av.y += (ey / d) * Math.min(v, d) * 1.4; } }
      this.av.x = Math.max(3, Math.min(97, this.av.x)); this.av.y = Math.max(5, Math.min(95, this.av.y));
      const a = this.$('#escAv'); if (a) { a.style.left = this.av.x + '%'; a.style.top = this.av.y + '%'; a.classList.toggle('anda', !!(dx || dy || this.dest)); if (dx) a.classList.toggle('izq', dx < 0); }
      if (dx || dy || this.dest) { this.s.pos[this.s.escena] = [Math.round(this.av.x), Math.round(this.av.y)]; this.moviendo = true; } else if (this.moviendo) { this.moviendo = false; this.guardar(); }
      this.cerca();
      this.raf = requestAnimationFrame(paso);
    };
    this.raf = requestAnimationFrame(paso);
  }
  cerca() {
    let mejor = null, dm = 9;
    for (const b of this.host.querySelectorAll('.esc-obj:not(.deco)')) { const x = parseFloat(b.style.left), y = parseFloat(b.style.top); const d = Math.hypot(x - this.av.x, (y - this.av.y) / 1.4); if (d < dm) { dm = d; mejor = b; } }
    if (mejor === this.cercano) return; this.cercano?.classList.remove('cerca'); this.cercano = mejor;
    const u = this.$('#escUsar'); if (!u) return;
    if (mejor && this.teclado) { mejor.classList.add('cerca'); u.hidden = false; u.style.left = mejor.style.left; u.style.top = `calc(${mejor.style.top} + 34px)`; } else u.hidden = true;
  }
  onKey(e, abajo) {
    if (this.vista !== 'juego' || !this.s || this.s.sencillo) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable) return;
    if (!this.$('#escModal').hidden) { if (abajo && e.key === 'Escape') this.cerrarModal(); return; }
    const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' }[e.key];
    if (k) { e.preventDefault(); this.teclado = true; if (abajo) this.keys.add(k); else this.keys.delete(k); return; }
    if (abajo && (e.key === 'e' || e.key === 'E') && this.cercano) { e.preventDefault(); this.usar(this.cercano.dataset.e.slice(7)); }
  }
  // --------------------------------------------------------------------------- lateral: reto, inventario, guardián
  pintarLado() {
    const el = this.$('#escLado'); if (!el || !this.s) return; const E = this.E; const R = M.reto(E, this.s, X.RETO_JUEGO);
    const abierta = this.abiertas.has(E.id); const ll = this.s.llamada?.esc === E.id; const rep = this.repetirDe(E.id);
    const estado = abierta ? `<p class="esc-est ok">${ic('door-open')} Puerta abierta</p>`
      : ll ? `<p class="esc-est esp">${ic('bell')} ${esc(X.TEXTOS.esperando)}</p>` : rep ? `<p class="esc-est mal">${ic('rotate-ccw')} Repite: «${esc(rep.txt)}»</p>` : '';
    const ev = E.evidencia.campos.some((c) => c.tipo === 'texto');
    const pistas = this.s.inv.map((x, i) => ({ ...x, i })).filter((x) => x.k.startsWith(E.id + ':')); const otros = this.s.inv.map((x, i) => ({ ...x, i })).filter((x) => !/^E\d:/.test(x.k));
    el.innerHTML = `<section class="esc-caja"><h3>${ic('list-checks')} ${esc(E.titulo)}</h3><ul class="esc-reto corto">${this.objetivo().pasos.map((p, k, L) => { const ok = p.ok || (k === L.length - 1 && abierta); return `<li class="${ok ? 'ok' : ''}">${ic(ok ? 'square-check-big' : 'square')}<span>${esc(p.t)}</span></li>`; }).join('')}</ul>
        <details class="esc-retoc"><summary>${ic('info')} Ver reto completo</summary><ul class="esc-reto">${R.pasos.map((p) => `<li class="${p.ok ? 'ok' : ''}">${ic(p.ok ? 'square-check-big' : 'square')}<span>${esc(p.t)}</span></li>`).join('')}</ul></details>
        <div class="esc-lado-btns">${E.id === 'E2' ? `<button type="button" class="esc-b" data-e="ofertasL">${ic('clipboard-list')} Ofertas</button><button type="button" class="esc-b" data-e="centroL">${ic('graduation-cap')} Formación</button>` : ''}<button type="button" class="esc-b" data-e="evid">${ic('notebook-pen')} Mis textos</button></div></section>
      <section class="esc-caja"><h3>${ic('lightbulb')} Pistas <small>${pistas.length}/${E.objetos.length}</small></h3>${pistas.length ? `<ul class="esc-inv">${pistas.map((x) => `<li><button type="button" data-e="inv:${x.i}" title="${esc(x.t)}">${ic('lightbulb')}<span>${esc(x.t.length > 44 ? x.t.slice(0, 42) + '…' : x.t)}</span></button></li>`).join('')}</ul>` : `<p class="esc-muted">Toca lo que tiene ${ic('lightbulb')}</p>`}</section>
      ${otros.length ? `<section class="esc-caja"><h3>${ic('backpack')} Mochila</h3><ul class="esc-inv mochila">${otros.map((x) => `<li><button type="button" data-e="inv:${x.i}" title="${esc(x.t)}">${ic(x.i)}<span>${esc(x.t)}</span></button></li>`).join('')}</ul></section>` : ''}
      <section class="esc-caja esc-guard"><h3>${ic('shield-check')} Guardián</h3>${estado}
        ${abierta ? `<button type="button" class="esc-b pri" data-e="usar:puerta">${ic('door-open')} ${E.id === 'E5' ? 'Ver el final' : 'Siguiente escena'}</button>`
          : `<button type="button" class="esc-b ${R.listo ? 'pri' : ''}" data-e="guardian" ${R.listo || ll ? '' : 'aria-disabled="true"'}>${ic('bell')} ${ll ? 'Abrir con PIN' : 'Llamar al guardián'}</button>`}</section>`;
    this.pintarObjetivo();
  }
  repetirDe(id) { const r = this.prof_doc?.repetir?.[id]; if (!r || this.s.llamada?.esc === id || this.abiertas.has(id)) return null; return r.ms === this.s.log.repVisto?.[id] ? r : null; }
  // El profesor ha pulsado «Repetir»: se cuelga la llamada y se ve su comentario (comparando con el último visto).
  alProf(d) {
    if (!d || !this.s) { if (d) this.prof_doc = d; return; } this.prof_doc = d; let cambio = false;
    for (const [id, r] of Object.entries(d.repetir || {})) {
      if (r.ms === this.s.log.repVisto?.[id]) continue;
      this.s.log.repVisto = { ...(this.s.log.repVisto || {}), [id]: r.ms }; cambio = true; anotarRepetir(this.s, id);
      if (this.s.llamada?.esc === id) { this.s.llamada = null; pitido('aviso', this.mudo); this.toast(`${ic('rotate-ccw')} El guardián dice: repite. «${esc(r.txt)}»`, 8000); if (!this.$('#escModal').hidden && this.$('#escPin')) this.cerrarModal(); }
    }
    if (cambio) this.guardar(); if (this.vista === 'juego') this.pintarLado();
  }
  // --------------------------------------------------------------------------- clics
  onClick(e) {
    const b = e.target.closest('[data-e]'); if (!b || !this.host.contains(b)) return;
    const [k, ...r] = b.dataset.e.split(':'); const v = r.join(':');
    if (Prueba.clic(this, k, v)) return;
    if (k === 'vista') { this.vista = v; if (v === 'juego' && !this.s) return; this.pintarTodo(); return; }
    if (k === 'cerrar') return this.cerrarModal();
    if (k === 'nada') return;
    if (k === 'suelo') { if (e.target.closest('.esc-obj,.esc-usar')) return; const R = b.getBoundingClientRect(); this.dest = { x: ((e.clientX - R.left) / R.width) * 100, y: ((e.clientY - R.top) / R.height) * 100 }; return; }
    if (k === 'ir' && r[0] === 'obj') { const id = r.slice(1).join(':'); const o = b; this.dest = { x: Math.max(3, Math.min(97, parseFloat(o.style.left))), y: Math.max(5, Math.min(95, parseFloat(o.style.top) + 7)), f: () => this.usar(id) }; if (Math.hypot(this.dest.x - this.av.x, this.dest.y - this.av.y) < 9) { this.dest = null; this.usar(id); } return; }
    if (k === 'ir') return this.irEscena(v);
    if (k === 'sesion') return this.avisoSesion(v);
    if (k === 'cerrada') return this.toast(`${ic('lock')} Cerrada. Antes tiene que abrirte la puerta el guardián.`);
    if (k === 'usar') return this.usar(v);
    if (k === 'usarCerca') return this.cercano && this.usar(this.cercano.dataset.e.slice(7));
    if (k === 'sencillo') { this.s.sencillo = !this.s.sencillo; this.guardar(); return this.pintarTodo(); }
    if (k === 'mudo') { this.mudo = !this.mudo; localStorage.setItem('escape:mudo', this.mudo ? '1' : '0'); return this.pintarTodo(); }
    if (k === 'ayuda') return this.tutorial(0);
    if (k === 'objetivo') { const a = this.objetivo().actual; if (a.obj === 'guardian') return this.guardian(); if (!a.obj) return; if (this.s.sencillo) return this.usar(a.obj); const b2 = this.host.querySelector(`[data-e="ir:obj:${a.obj}"]`); if (b2) b2.click(); else this.usar(a.obj); return; }
    if (k === 'intro') return this.intro(0);
    if (k === 'historia') return this.modal(`<h2>${ic('info')} Historia</h2><p class="esc-big">${esc(this.C.historia)}</p>${this.ayudaControles()}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Seguir</button></div>`);
    if (k === 'inv') { const x = this.s.inv[+v]; if (!x) return; if (x.k === 'cv') return this.editorCV(); return this.modal(`<h2>${ic(x.i)} Inventario</h2><p class="esc-big">${esc(x.t)}</p><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`); }
    if (k === 'evid') return this.misTextos();
    if (k === 'ofertasL') return this.ofertas();
    if (k === 'centroL') return this.centro();
    if (k === 'guardian') return this.guardian();
    if (this.accion) this.accion(k, v, b, e);
  }
  // Sesiones: qué escenas ha abierto el profesor para la clase (null = sin candado: profesor o sin sesión)
  sesiones() { if (!this.fb || this.prof) return null; return M.sesionesAbiertas(window.PORTAL_SESION?.apartados); }
  // I2 · «Abrir escenario»: escenas a las que el profesor le deja entrar aunque no haya superado las anteriores
  saltos() { if (!this.fb || this.prof) return new Set(); return M.saltosDe(window.PORTAL_SESION?.apartados, window.PORTAL_SESION?.numero); }
  sonar(t) { pitido(t, this.mudo); }
  avisoSesion(id) {
    const t = this.C.escenarios[M.ESCENAS.indexOf(id)]?.titulo || id;
    this.modal(`<div class="esc-tuto"><div class="esc-tico">${ic('lock')}</div><h2>Se abre en la próxima sesión</h2><p class="esc-big">«${esc(t)}» todavía está cerrada. Tu profesor la abrirá en la próxima clase.</p><p class="esc-muted">Tu avance está guardado. Mientras, repasa y mejora lo que has escrito.</p><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div></div>`);
  }
  irEscena(id) { if (!M.escenasPermitidas(this.abiertas, this.saltos()).includes(id)) return; if (!M.escenasJugables(this.abiertas, this.sesiones(), this.saltos()).includes(id)) return this.avisoSesion(id); this.s.escena = id; this.cerrarModal(); this.guardar(); this.marcarURL(); this.pintarTodo(); }
  // --------------------------------------------------------------------------- modal
  modal(html, accion = null, opts = {}) {
    const m = this.$('#escModal'); this.accion = accion; this.alEscribir = null; this.vivas = this.vivasSig || {}; this.vivasSig = null;
    m.innerHTML = `<div class="esc-mfondo" ${opts.fijo ? '' : 'data-e="cerrar"'}></div><div class="esc-mcaja ${opts.ancho ? 'ancho' : ''}" role="dialog" aria-modal="true">${opts.fijo ? '' : `<button type="button" class="esc-mx" data-e="cerrar" aria-label="Cerrar">${ic('x')}</button>`}${html}</div>`;
    m.hidden = false; this.keys.clear();
    // La barra fija del portal (asignatura/menú) queda por encima del modal: dejamos hueco arriba para que no tape la «X» ni el título.
    try { const h = Math.max(0, ...[...document.querySelectorAll('.asigbar, header.top, .scr-top, .as-tabs')].map((el) => { const r = el.getBoundingClientRect(); return r.height && r.height < 220 && r.top <= 2 && !m.contains(el) ? r.bottom : 0; })); m.style.paddingTop = h ? `${Math.ceil(h) + 8}px` : ''; } catch (e) { /* nada */ }
    this.prepararCampos(m);
    Prueba.elevarBarra(this);
    setTimeout(() => (m.querySelector('textarea,input,button.pri') || m.querySelector('button'))?.focus({ preventScroll: true }), 30);
  }
  cerrarModal() { const m = this.$('#escModal'); if (!m || m.hidden) return; m.hidden = true; m.innerHTML = ''; this.accion = null; this.campoActivo = null; this.pintarLado(); if (this.vista === 'juego' && this.$('#escSala')) this.pintarSala(); if (!this.s.sencillo) this.$('#escPlano')?.focus({ preventScroll: true }); this.alCerrar?.(); this.alCerrar = null; Prueba.elevarBarra(this); }
  // --------------------------------------------------------------------------- escritura propia: no se puede pegar
  registro(id, e = this.s.escena) { const ev = this.ev(e); const k = id; ev[k] = ev[k] || { t: '' }; ev[k].r = ev[k].r || M.nuevoRegistro(); const rk = e + ':' + k; return (this.reg[rk] = this.reg[rk] || Object.assign(M.nuevoRegistro(), ev[k].r)); }
  prepararCampos(raiz) {
    for (const t of raiz.querySelectorAll('textarea[data-campo],input[data-campo]')) {
      const id = t.dataset.campo; const escId = t.dataset.esc || this.s.escena; const reg = this.registro(id, escId);
      t.setAttribute('autocomplete', 'off'); t.setAttribute('autocorrect', 'off'); t.setAttribute('autocapitalize', 'sentences'); t.setAttribute('spellcheck', 'true');
      const avisar = (m) => { pitido('mal', this.mudo); const a = raiz.querySelector(`[data-aviso="${id}"]`); if (a) { a.innerHTML = `${ic('triangle-exclamation-point')} ${esc(m)}`; a.hidden = false; } };
      const bloquear = (ev0) => { ev0.preventDefault(); M.registrarEntrada(reg, { tipo: 'paste' }); this.ev(escId)[id].r = M.limpiarRegistro(reg); avisar(X.TEXTOS.pegar); this.guardar(); };
      t.addEventListener('paste', bloquear); t.addEventListener('drop', bloquear); t.addEventListener('dragover', (e) => e.preventDefault());
      t.addEventListener('beforeinput', (ev0) => { if (/^insertFrom(Paste|Drop|Yank)/.test(ev0.inputType)) bloquear(ev0); });
      t.addEventListener('contextmenu', (e) => { /* se permite el menú (corrector), pero «Pegar» queda bloqueado arriba */ });
      let antes = t.value.length;
      t.addEventListener('focus', () => { this.campoActivo = id; this.campoEsc = escId; antes = t.value.length; });
      t.addEventListener('input', (ev0) => {
        const sen = M.registrarEntrada(reg, { antes, despues: t.value.length, t: Date.now(), tipo: ev0.inputType || '' }); antes = t.value.length;
        const ev = this.ev(escId); ev[id] = { ...(ev[id] || {}), t: t.value, r: M.limpiarRegistro(reg) };
        if (sen === 'salto' || sen === 'rapido') avisar(X.TEXTOS.sospecha);
        const c = raiz.querySelector(`[data-cuenta="${id}"]`); if (c) { const min = +c.dataset.min || 0; const n = M.largo(t.value); c.textContent = min ? `${n} / ${min} letras` : `${n} letras`; c.classList.toggle('ok', n >= min); }
        this.guardar(); this.actualizarChk(id, t.value); this.alEscribir?.(id, t.value);
      });
    }
  }
  // Un campo de texto escrito por el alumno. Con «regla», lleva debajo la lista en directo de lo que falta.
  campo(id, etiqueta, min, { filas = 5, valor, pista = '', regla = null, ctx = {}, linea = false, ejemplo = '', icono = '', escena = this.s.escena } = {}) {
    const v = valor ?? this.ev(escena)[id]?.t ?? ''; const n = M.largo(v); const sos = M.sospecha(this.ev(escena)[id]?.r, v); const de = `data-esc="${escena}"`;
    if (regla) { this.vivasSig = this.vivasSig || {}; this.vivasSig[id] = { regla, ctx }; }
    const cx = typeof ctx === 'function' ? ctx() : ctx;
    const caja = linea ? `<input id="escC_${id}" data-campo="${id}" ${de} autocomplete="off" maxlength="160" value="${esc(v)}">` : `<textarea id="escC_${id}" data-campo="${id}" ${de} rows="${filas}" autocomplete="off">${esc(v)}</textarea>`;
    return `<label class="esc-lab" for="escC_${id}">${icono ? ic(icono) + ' ' : ''}${esc(etiqueta)}</label>${pista ? `<p class="esc-muted esc-pista">${pista}</p>` : ''}
      ${ejemplo ? `<p class="esc-ejemplo"><small>Ejemplo (no lo copies):</small> ${esc(ejemplo)}</p>` : ''}${caja}
      ${regla ? `<div class="esc-chks" data-chk="${id}">${this.chips(regla, v, cx)}</div>` : `<div class="esc-cfila"><span class="esc-cuenta ${n >= min ? 'ok' : ''}" data-cuenta="${id}" data-min="${min}">${min ? `${n} / ${min} letras` : `${n} letras`}</span><span class="esc-muted">${ic('pen-line')} Escríbelo tú: aquí no se puede pegar.</span></div>`}
      <p class="esc-aviso" data-aviso="${id}" ${sos.aviso ? '' : 'hidden'}>${ic('triangle-exclamation-point')} ${esc(X.TEXTOS.sospecha)}</p>`;
  }
  // Lista de comprobaciones de un texto (verde = hecho, naranja = falta), con el primer fallo explicado.
  chips(regla, v, ctx = {}) {
    const r = M.revisarTexto(regla, v, ctx);
    const L = r.checks.filter((c) => !(c.k === 'cal' && c.ok) && !(c.k === 'copia' && c.ok));
    const malo = r.checks.find((c) => !c.ok && (c.k === 'cal' || c.k === 'copia' || c.k === 'dup'));
    return L.map((c) => `<span class="esc-chk ${c.ok ? 'ok' : 'no'}">${ic(c.ok ? 'check' : 'circle')} ${esc(c.chip)}</span>`).join('') + (malo ? `<p class="esc-chkmsg">${ic('triangle-exclamation-point')} ${esc(malo.msg)}</p>` : '');
  }
  actualizarChk(id, v) { const V = this.vivas?.[id]; const el = this.$(`[data-chk="${id}"]`); if (V && el) el.innerHTML = this.chips(V.regla, v, typeof V.ctx === 'function' ? V.ctx() : V.ctx); }
  // --------------------------------------------------------------------------- usar un objeto
  usar(id) {
    const E = this.E; const o = E.objetos.find((q) => q.id === id);
    if (id === 'puerta') return this.puerta();
    if (o) {
      this.inv(E.id + ':' + id, 'lightbulb', o.texto); this.guardar(); pitido('ok', this.mudo);
      if (E.id === 'E1' && id === 'ordenador') { this.pintarSala(); return this.editorCV(); }
      const extra = E.id === 'E1' && id === 'ordenador' ? `<div class="esc-acts"><button class="esc-b pri grande" data-e="cv">${ic('laptop')} Montar mi CV</button></div>`
        : E.id === 'E1' && id === 'cajon' ? `<div class="esc-acts"><button class="esc-b" data-e="cerrar">Vale</button><button class="esc-b pri" data-e="buzon">${ic('mail')} Ir al buzón</button></div>` : '';
      const tit = X.SALAS[E.id].cosas[id]?.[3] || id;
      this.modal(`<div class="esc-pcard"><span class="esc-pico">${ic(X.SALAS[E.id].cosas[id]?.[2] || 'lightbulb')}</span><div><small>${ic('lightbulb')} Pista · ${esc(tit)}</small><p>${esc(o.texto)}</p></div></div>${extra || '<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>'}`, (k) => { if (k === 'cv') this.editorCV(); if (k === 'buzon') this.evidencias(); });
      this.pintarSala(); return;
    }
    if (id === 'buzon' || id === 'mesa' || id === 'jefe_turno') return this.evidencias();
    if (id === 'academia') return this.centro();
    if (id === 'ofertas') return this.ofertas();
    if (id.startsWith('emp:')) return this.empresa(id.slice(4));
    if (id.startsWith('pel:')) return this.peligro(id.slice(4));
    if (id.startsWith('sen:')) { pitido('mal', this.mudo); this.energia(-3); const d = X.SENUELOS.find((x) => x.id === id.slice(4)); const ms = this.mi(); ms.sen = { ...(ms.sen || {}), [id.slice(4)]: 1 }; this.guardar(); return this.modal(`<h2>${ic(d?.icono || 'search')} ${esc(d?.texto || '')}</h2><div class="esc-resp ok"><span>${ic('thumbs-up')}</span><div><b>Esto está bien</b><p>No es un peligro. Sigue buscando.</p></div></div><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Seguir buscando</button></div>`); }
    if (id === 'cuadrante') return this.cuadrante();
    if (id === 'factura') return this.factura();
    if (id === 'inversor') return this.inversor();
  }
  // --------------------------------------------------------------------------- E1 · el CV escrito, por pantallas (todo obligatorio)
  editorCV(paso) {
    const m = this.s.mini.E1 = this.s.mini.E1 || {}; m.cv = m.cv || {}; const ev1 = this.ev('E1'); const PG = X.CV_PAGINAS; const N = PG.length;
    const rev = () => M.revisarCV(ev1, m.cv.foto);
    const pagOk = (i, r = rev()) => X.CV_CAMPOS.filter((c) => c.pagina === i).every((c) => r.campos[c.id].ok) && (i !== 0 || (m.cv.foto && X.CV_FOTO.opciones.find((o) => o.id === m.cv.foto)?.ok));
    let k = paso ?? (rev().completo ? N : Math.max(0, PG.findIndex((_, i) => !pagOk(i)))); let msg = '';
    const barra = (r) => `<div class="esc-prog"><div class="esc-prog-b"><i style="width:${Math.round((r.hechos / r.total) * 100)}%"></i></div><small>${r.hechos} de ${r.total} apartados bien</small></div>`;
    const puntos = (r) => `<div class="esc-wpuntos">${PG.map((t, i) => `<button type="button" class="${i === k ? 'on' : pagOk(i, r) ? 'ok' : ''}" data-e="cvir:${i}" aria-label="${esc(t)}">${pagOk(i, r) && i !== k ? ic('check') : i + 1}</button>`).join('<i></i>')}<button type="button" class="${k === N ? 'on' : ''}" data-e="cvir:${N}" aria-label="Mi CV">${ic('id-card')}</button></div>`;
    const ctxCampo = (c) => ({ regla: c, linea: !!c.linea, filas: c.filas || 4, pista: esc(c.pista || ''), ejemplo: c.ejemplo, icono: c.icono, escena: 'E1' });
    const pinta = () => {
      const r = rev();
      if (k === N) {
        const sec = (c) => `<div class="esc-cvsec ${r.campos[c.id].ok ? '' : 'falta'}"><h4>${ic(c.icono)} ${esc(c.titulo)} <button type="button" class="esc-cvcam" data-e="cvir:${c.pagina}">${ic('pen-line')} ${r.campos[c.id].ok ? 'cambiar' : 'completar'}</button></h4><p>${esc(ev1[c.id]?.t || '') || '<i>falta</i>'}</p></div>`;
        const cursos = M.cursosCV(this.s);
        return `<h2>${ic('id-card')} Tu CV</h2>${barra(r)}${puntos(r)}<div class="esc-cvhoja"><div class="esc-cvcab"><span class="esc-cvfoto">${ic(m.cv.foto === 'fiesta' ? 'glasses' : 'user-round')}</span><div><b>${esc(ev1.cv_nombre?.t || 'Tu nombre')}</b><small>${esc(ev1.cv_contacto?.t || '—')}</small></div></div>
          ${X.CV_CAMPOS.filter((c) => c.pagina > 0).map(sec).join('')}${cursos.length ? `<div class="esc-cvsec"><h4>${ic('graduation-cap')} Formación complementaria</h4><p>${esc(cursos.join(' · '))}</p></div>` : ''}</div>
          ${r.completo ? `<p class="esc-est ok">${ic('circle-check')} CV completo. Las empresas lo leerán con lupa.</p>` : `<p class="esc-est mal">${ic('info')} Te falta: ${esc([...r.faltan, ...r.trampas.map((x) => x.motivo)].join(', '))}</p>`}
          <div class="esc-acts">${r.completo ? `<button class="esc-b pri" data-e="cvfin">${ic('save')} Guardar mi CV</button>` : `<button class="esc-b pri" data-e="cvir:${Math.max(0, PG.findIndex((_, i) => !pagOk(i, r)))}">${ic('pen-line')} Completar lo que falta</button>`}</div>`;
      }
      const campos = X.CV_CAMPOS.filter((c) => c.pagina === k);
      const foto = k === 0 ? `<div class="esc-lab">${ic('image')} ${esc(X.CV_FOTO.titulo)}</div><div class="esc-wops fila">${X.CV_FOTO.opciones.map((o) => `<button type="button" class="esc-wop ${m.cv.foto === o.id ? 'on' : ''} ${m.cv.foto === o.id && !o.ok ? 'mal' : ''}" data-e="cvfoto:${o.id}" aria-pressed="${m.cv.foto === o.id}"><span class="esc-wradio">${m.cv.foto === o.id ? ic('check') : ''}</span>${esc(o.texto)}</button>`).join('')}</div>${m.cv.foto && !X.CV_FOTO.opciones.find((o) => o.id === m.cv.foto)?.ok ? this.resp(false, 'Cámbiala', esc(X.CV_FOTO.opciones.find((o) => o.id === m.cv.foto).motivo)) : ''}` : '';
      return `<h2>${ic('laptop')} Tu CV · ${esc(PG[k])}</h2>${barra(r)}${puntos(r)}${k === 0 ? `<p class="esc-info">${ic("shield-check")} ${esc(X.CV_AVISO)}</p>` : ''}${msg}
        ${campos.map((c) => this.campo(c.id, c.titulo, c.min, ctxCampo(c))).join('')}${foto}
        <div class="esc-acts">${k > 0 ? `<button class="esc-b" data-e="cvir:${k - 1}">${ic('arrow-left')} Atrás</button>` : ''}<button class="esc-b pri" data-e="cvsig">${k === N - 1 ? 'Ver mi CV ' + ic('id-card') : 'Siguiente ' + ic('arrow-right')}</button></div>`;
    };
    const re = () => { this.modal(pinta(), this.accion, { ancho: true }); this.$('#escModal .esc-mcaja').scrollTop = 0; };
    this.modal(pinta(), (a, v) => {
      if (a === 'cvir') { k = +v; msg = ''; return re(); }
      if (a === 'cvfoto') { m.cv.foto = v; this.guardar(); msg = ''; return re(); }
      if (a === 'cvsig') {
        const r = rev(); const mal = X.CV_CAMPOS.filter((c) => c.pagina === k && !r.campos[c.id].ok);
        const fotoMal = k === 0 && !(m.cv.foto && X.CV_FOTO.opciones.find((o) => o.id === m.cv.foto)?.ok);
        if (mal.length || fotoMal) { pitido('mal', this.mudo); msg = this.resp(false, 'Aún no puedes seguir', esc([...mal.map((c) => `${c.titulo}: ${r.campos[c.id].fallos[0]}`), ...(fotoMal ? ['Elige una foto o avatar adecuado.'] : [])].join(' · '))); return re(); }
        pitido('ok', this.mudo); msg = ''; k = k + 1; return re();
      }
      if (a === 'cvfin') { if (rev().completo) { this.inv('cv', 'id-card', 'Mi CV (tócalo para cambiarlo)'); pitido('ok', this.mudo); this.toast(`${ic('circle-check')} CV guardado. Ahora, el correo: ve al buzón.`); } this.guardar(); return this.cerrarModal(); }
    }, { ancho: true });
  }
  vistaCV() {
    const r = M.revisarCV(this.s.evid.E1 || {}, this.s.mini.E1?.cv?.foto);
    return `<div class="esc-cvmini">${ic('id-card')} <b>Tu CV</b> ${r.completo ? `<span class="esc-chipok">${ic('check')} completo</span>` : `<span class="esc-chipno">${r.hechos}/${r.total}</span>`}</div>`;
  }
  // --------------------------------------------------------------------------- textos de la escena: buzón (E1), libreta (E2), parte (E3), informe (E4)
  evidencias() {
    const E = this.E; const ev = this.ev(); const paso = (n, h) => `<div class="esc-paso"><span class="esc-pn">${n}</span><div class="esc-pc">${h}</div></div>`;
    const jsonMin = (id) => E.evidencia.campos.find((c) => c.id === id)?.min_caracteres || 0;
    let partes = '', tit = 'Mis textos', icono = 'notebook-pen', boton = 'Entregar';
    if (E.id === 'E1') {
      tit = 'Buzón'; icono = 'mail'; boton = 'Enviar';
      partes = paso(1, `${this.vistaCV()} <button type="button" class="esc-b" data-e="cv">${ic('laptop')} ${M.revisarCV(ev, this.s.mini.E1?.cv?.foto).completo ? 'Ver mi CV' : 'Completar mi CV'}</button>
        <details class="esc-det"><summary>Tengo mi CV en Canva (opcional)</summary><input id="escEnl" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(ev.cv?.enlace || '')}" data-e="nada"></details>`)
        + paso(2, this.campo('correo', 'Escribe tu correo de candidatura', 0, { filas: 6, regla: X.REGLA_CORREO, ctx: { min: jsonMin('correo') }, pista: 'Saludo, quién eres, qué puesto quieres, por qué y despedida. Máximo 6 líneas.' }));
    } else if (E.id === 'E2') {
      tit = 'Mi libreta';
      const nombres = () => M.FICHAS.map((i) => M.norm(ev[M.idFicha(i, 'nombre')]?.t || '')).filter(Boolean);
      const L = M.revisarLibreta(ev);
      const ficha = (i) => `<fieldset class="esc-ficha ${L.okF[i - 1] ? 'ok' : ''}"><legend>${ic('building')} Empresa real ${i} ${L.okF[i - 1] ? ic('circle-check') : ''}</legend>
        <div class="esc-ficha-g">${['nombre', 'lugar', 'web'].map((k) => `<div>${this.campo(M.idFicha(i, k), X.LIBRETA[k].titulo, 0, { linea: true, regla: X.LIBRETA[k], pista: X.LIBRETA[k].pista ? esc(X.LIBRETA[k].pista) : '' })}</div>`).join('')}</div>
        ${this.campo(M.idFicha(i, 'hace'), X.LIBRETA.hace.titulo, 0, { filas: 2, regla: X.LIBRETA.hace })}${(L.fichas[i - 1].nombre.fallos.find((f) => /inventada|Ya has/.test(f))) ? `<p class="esc-chkmsg">${ic('triangle-exclamation-point')} ${esc(L.fichas[i - 1].nombre.fallos.find((f) => /inventada|Ya has/.test(f)))}</p>` : ''}</fieldset>`;
      const viejo = ev.empresas?.t ? `<details class="esc-det"><summary>Lo que escribiste antes</summary><p class="esc-muted">${esc(ev.empresas.t)}</p></details>` : '';
      partes = paso(1, `<p class="esc-big">${ic('search')} Busca en internet 3 empresas <b>reales</b> de informática o telecomunicaciones de la zona.</p>${viejo}${M.FICHAS.map(ficha).join('')}`)
        + paso(2, this.campo('eleccion', 'Elige una de las 3: ¿en qué departamento trabajarías y por qué?', 0, { filas: 4, regla: X.REGLA_ELECCION, ctx: () => ({ nombres: nombres() }) }));
    } else if (E.id === 'E3') {
      tit = 'Parte de mejora';
      partes = paso(1, this.campo('mejora', 'Tu mejora para el taller y su coste aproximado', 0, { filas: 5, regla: X.REGLA_MEJORA, ctx: { min: jsonMin('mejora') }, pista: 'Qué cambiarías, por qué es más seguro y cuánto costaría (en €).' }))
        + paso(2, `<p class="esc-big esc-preg">${ic('user-check')} ${esc(X.RESPONSABLE.preg)}</p><div class="esc-wops">${X.RESPONSABLE.opciones.map(([id, t]) => `<button type="button" class="esc-wop ${this.mi().quien === id ? 'on' : ''}" data-e="quien:${id}" aria-pressed="${this.mi().quien === id}"><span class="esc-wradio">${this.mi().quien === id ? ic('check') : ''}</span>${esc(t)}</button>`).join('')}</div>${this.mi().quien && this.mi().quien !== X.RESPONSABLE.ok ? this.resp(false, 'Piénsalo otra vez', esc(X.RESPONSABLE.mal[this.mi().quien])) : ''}`
          + this.campo('responsable', X.RESPONSABLE.regla.titulo, 0, { filas: 3, regla: X.RESPONSABLE.regla }));
    } else if (E.id === 'E4') {
      tit = 'Informe al jefe de turno';
      const m = this.mi(); if (!m.cuadranteOk || !m.facturaOk) return this.modal(`<h2>${ic('user-round')} Jefe de turno</h2><p class="esc-big">${esc(X.JEFE_E4)}</p><ul class="esc-reto"><li class="${m.cuadranteOk ? 'ok' : ''}">${ic(m.cuadranteOk ? 'square-check-big' : 'square')} Cuadrante</li><li class="${m.facturaOk ? 'ok' : ''}">${ic(m.facturaOk ? 'square-check-big' : 'square')} Factura</li><li>${ic('square')} Informe (cuando tengas lo de arriba)</li></ul><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`);
      partes = `<p class="esc-big">${ic('user-round')} «Buen trabajo. Antes de irte, explícame por escrito qué has hecho.»</p>`
        + paso(1, this.campo('inf_cuadrante', X.REGLA_INF_CUADRANTE.titulo, 0, { filas: 4, regla: X.REGLA_INF_CUADRANTE }))
        + paso(2, this.campo('inf_factura', X.REGLA_INF_FACTURA.titulo, 0, { filas: 3, regla: X.REGLA_INF_FACTURA }));
    } else return this.misTextos();
    const n = (partes.match(/class="esc-pn"/g) || []).length + 1;
    const ent = ev._entregado ? `<p class="esc-est ok">${ic('circle-check')} ${E.id === 'E1' ? 'Enviado' : 'Entregado'}. Si lo cambias, vuelve a ${E.id === 'E1' ? 'enviarlo' : 'entregarlo'}.</p>` : '';
    this.modal(`<h2>${ic(icono)} ${tit}</h2>${partes}${paso(n, `<button class="esc-b pri grande" data-e="entregar">${ic('send')} ${boton}</button><p class="esc-msg" id="escMsg"></p>${ent}`)}`, (k, v) => {
      if (k === 'cv') { this.editorCV(); this.alCerrar = () => this.evidencias(); return; }
      if (k === 'quien') { this.mi().quien = v; this.guardar(); const y = this.$('#escModal .esc-mcaja')?.scrollTop || 0; this.evidencias(); const c = this.$('#escModal .esc-mcaja'); if (c) c.scrollTop = y; return; }
      if (k !== 'entregar') return;
      const enl = this.$('#escEnl'); if (enl) { ev.cv = { ...(ev.cv || {}), enlace: enl.value.trim().slice(0, 300) }; }
      const fallos = this.fallosEscena(E);
      const msg = this.$('#escMsg');
      if (fallos.length) { msg.innerHTML = `${ic('circle-x')} <b>Aún falta:</b><ul class="esc-faltan">${fallos.slice(0, 6).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`; pitido('mal', this.mudo); this.energia(-3); return; }
      ev._entregado = Date.now();
      this.energia(+5); this.guardar(); pitido('ok', this.mudo); this.cerrarModal(); this.toast(`${ic('circle-check')} ${E.id === 'E1' ? 'Enviado' : 'Entregado'}. Mira el paso siguiente arriba.`);
    }, { ancho: true });
    const enl = this.$('#escEnl'); if (enl) enl.addEventListener('change', () => { ev.cv = { ...(ev.cv || {}), enlace: enl.value.trim().slice(0, 300) }; this.guardar(); });
    // en la libreta, al cambiar un nombre se revisa otra vez la elección
    this.alEscribir = (id) => { if (E.id === 'E2' && /_nombre$/.test(id)) this.actualizarChk('eleccion', ev.eleccion?.t || ''); };
  }
  // Lo que falta para entregar los textos de la escena (mensajes concretos)
  fallosEscena(E) {
    const ev = this.ev(E.id); const L = [];
    const jsonMin = (id) => E.evidencia.campos.find((c) => c.id === id)?.min_caracteres || 0;
    if (E.id === 'E1') { const cv = M.revisarCV(ev, this.s.mini.E1?.cv?.foto); if (!cv.completo) L.push(`Tu CV: falta ${[...cv.faltan, ...cv.trampas.map((x) => x.motivo)].join(', ')}.`); M.revisarTexto(X.REGLA_CORREO, ev.correo?.t, { min: jsonMin('correo') }).fallos.forEach((f) => L.push('Correo: ' + f)); }
    if (E.id === 'E2') { const R = M.revisarLibreta(ev); R.fichas.forEach((f, i) => Object.entries(f).forEach(([k, r]) => { if (!r.ok) L.push(`Empresa ${i + 1} · ${X.LIBRETA[k].titulo}: ${r.fallos[r.fallos.length - 1]}`); })); R.eleccion.fallos.forEach((f) => L.push('Elección: ' + f)); }
    if (E.id === 'E3') { M.revisarTexto(X.REGLA_MEJORA, ev.mejora?.t, { min: jsonMin('mejora') }).fallos.forEach((f) => L.push('Mejora: ' + f)); M.revisarResponsable(this.mi().quien, ev.responsable?.t).fallos.forEach((f) => L.push('Responsable: ' + f)); }
    if (E.id === 'E4') { const I = M.revisarInforme(ev); I.cuadrante.fallos.forEach((f) => L.push('Cuadrante: ' + f)); I.factura.fallos.forEach((f) => L.push('Factura: ' + f)); }
    return L;
  }
  // Todos los textos escritos hasta ahora (solo lectura): lo que verá el profesor.
  misTextos() {
    const bloques = this.C.escenarios.map((Ex) => { const ev = this.s.evid[Ex.id] || {}; const L = M.listaTextos(this.C, Ex.id, this.s).filter((x) => ev[x.id]?.t);
      return L.length ? `<h3 class="esc-mt-h">${ic(ICO_ESC[Ex.id])} ${esc(Ex.titulo)}</h3><dl class="esc-dl">${L.map((x) => `<dt>${esc(x.etiqueta)}</dt><dd>${esc(ev[x.id].t)}</dd>`).join('')}</dl>` : ''; }).join('');
    this.modal(`<h2>${ic('notebook-pen')} Mis textos</h2><p class="esc-muted">Todo lo que has escrito. Tu profesor lo ve y lo corrige.</p>${bloques || '<p class="esc-muted">Todavía no has escrito nada.</p>'}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`, null, { ancho: true });
  }
  resumenAuto(e, id) { return M.resumenAuto(this.C, this.s, e, id); }

  // --------------------------------------------------------------------------- E2 · ofertas de empleo (empresas ficticias del mapa)
  datosPostular() { return { cv: this.s.evid.E1 || {}, foto: this.s.mini.E1?.cv?.foto, carta: this.s.evid.E2?.carta?.t || '', cursos: this.s.mini.E2?.cursos || {} }; }
  tarjetaOferta(e, corta = false) {
    const R = M.requisitos(this.datosPostular(), e.id); const env = this.s.mini.E2?.env?.[e.id];
    const req = (r, val) => `<li class="${r.tipo === 'imposible' ? 'no' : r.ok ? 'ok' : val ? '' : 'no'}">${ic(r.tipo === 'imposible' ? 'lock' : r.ok ? 'circle-check' : r.tipo === 'curso' ? 'graduation-cap' : 'circle')} ${esc(r.t)}${r.tipo === 'curso' && !r.ok ? ' <small>(curso)</small>' : ''}</li>`;
    return `<div class="esc-oferta2 ${e.imposible ? 'imp' : ''}"><div class="esc-of-cab"><span class="esc-of-ico">${ic(e.icono)}</span><div><b>${esc(e.busca)}</b><small>${esc(e.nombre)} · ${esc(e.lugar)} · empresa inventada</small></div>${env ? `<span class="esc-of-est ${env.ok ? 'ok' : 'no'}">${ic(env.ok ? 'circle-check' : 'circle-x')}</span>` : ''}</div>
      <div class="esc-of-datos"><span class="esc-of-sueldo">${ic('tag')} ${esc(e.sueldo)}</span><span>${ic('users')} ${e.candidatos} candidatos</span><span>${ic('clock')} ${esc(e.contrato)}</span></div>
      <p class="esc-of-nivel">${esc(e.nivel)}</p>
      ${corta ? '' : `<p class="esc-muted">${esc(e.hace)}</p>`}
      <div class="esc-of-req"><div><small>Requisitos</small><ul>${R.obligatorio.map((r) => req(r, false)).join('')}</ul></div>${R.valora.length ? `<div><small>Se valora${e.competencia ? ' (hay mucha competencia: necesitas algo de esto)' : ''}</small><ul>${R.valora.map((r) => req(r, true)).join('')}</ul></div>` : ''}</div></div>`;
  }
  ofertas() {
    const L = [...X.EMPRESAS].sort((a, b) => a.sueldoMes - b.sueldoMes);
    this.modal(`<h2>${ic('clipboard-list')} Ofertas de empleo</h2><p class="esc-muted">De menos a más sueldo. Las mejores piden más: fórmate en el ${ic('graduation-cap')} Centro de formación.</p>
      <div class="esc-ofertas">${L.map((e) => `<div class="esc-of-item">${this.tarjetaOferta(e, true)}<button type="button" class="esc-b ${e.imposible ? '' : 'pri'}" data-e="verof:${e.id}">${ic('send')} Ver y presentarme</button></div>`).join('')}</div>
      <div class="esc-acts"><button class="esc-b" data-e="centro">${ic('graduation-cap')} Centro de formación</button><button class="esc-b" data-e="cerrar">Cerrar</button></div>`, (k, v) => {
      if (k === 'verof') return this.empresa(v, () => this.ofertas());
      if (k === 'centro') return this.centro(() => this.ofertas());
    }, { ancho: true });
  }
  empresa(eid, volver = null) {
    const e = X.EMPRESAS.find((x) => x.id === eid); const m = this.s.mini.E2 = this.s.mini.E2 || {}; m.env = m.env || {};
    let res = null;
    const pinta = () => {
      const prev = res || m.env[eid]; const paso = res ? 3 : 2;
      const pasos = `<div class="esc-wpuntos chico">${['Oferta', 'Carta', 'Respuesta'].map((t, i) => `<button type="button" tabindex="-1" disabled aria-hidden="true" class="${i + 1 === paso ? 'on' : i + 1 < paso ? 'ok' : ''}">${i + 1 < paso ? ic('check') : i + 1}</button><small>${t}</small>`).join('<i></i>')}</div>`;
      const resp = prev ? `<div class="esc-resp ${prev.ok ? 'ok' : 'no'}"><span>${ic(prev.ok ? 'circle-check' : 'circle-x')}</span><div><b>${prev.ok ? '¡Te llaman!' : 'No te cogen'}</b><p>${esc(prev.motivo)}</p></div></div>` : '';
      const arreglo = prev && !prev.ok ? (prev.tipo === 'formacion' || prev.tipo === 'competencia' ? `<button class="esc-b pri" data-e="centro">${ic('graduation-cap')} Ir al Centro de formación</button>` : prev.tipo === 'cv' ? `<button class="esc-b pri" data-e="cv">${ic('pen-line')} Arreglar mi CV</button>` : '') : '';
      return `<h2>${ic('building')} ${esc(e.nombre)}</h2>${pasos}${this.tarjetaOferta(e)}${resp}
        ${prev?.ok ? '' : e.imposible ? '' : this.campo('carta', `Tu carta de presentación para ${e.nombre}`, 0, { escena: 'E2', filas: 7, regla: X.REGLA_CARTA, ctx: { empresa: e }, pista: `Saluda, nombra a <b>${esc(e.nombre)}</b> y el puesto, di qué sabes hacer que les sirva y por qué quieres trabajar allí. Despídete.` })}
        <div class="esc-acts">${arreglo}${prev?.ok ? `<button class="esc-b pri" data-e="volver">${ic('check')} Seguir</button>` : `<button class="esc-b" data-e="volver">${volver ? ic('arrow-left') + ' Otras ofertas' : 'Cerrar'}</button>${e.imposible ? '' : `<button class="esc-b ${arreglo ? '' : 'pri grande'}" data-e="enviar">${ic('send')} ${prev ? 'Enviar otra vez' : 'Enviar CV y carta'}</button>`}`}</div>`;
    };
    const re = () => { this.modal(pinta(), this.accion, { ancho: true }); };
    this.modal(pinta(), (k) => {
      if (k === 'volver') { if (volver) return volver(); return this.cerrarModal(); }
      if (k === 'cv') { this.editorCV(); this.alCerrar = () => this.empresa(eid, volver); return; }
      if (k === 'centro') return this.centro(() => this.empresa(eid, volver));
      if (k !== 'enviar') return;
      const r = M.postular(this.datosPostular(), eid); m.env[eid] = r; res = r;
      if (r.ok) { if (!m.entrevista) m.entrevista = eid; if (!m.mejor || (X.EMPRESAS.find((x) => x.id === m.mejor)?.sueldoMes || 0) < e.sueldoMes) m.mejor = eid; this.inv('entrevista:' + eid, 'briefcase', `Entrevista en ${e.nombre} (${e.sueldo})`); this.energia(+8); pitido('ok', this.mudo); }
      else { this.energia(-4); pitido('mal', this.mudo); }
      this.guardar(); re(); this.$('#escModal .esc-resp')?.scrollIntoView({ block: 'center' });
    }, { ancho: true });
  }
  // --------------------------------------------------------------------------- E2 · Centro de formación (cursos: 3 preguntas + un texto)
  centro(volver = null) {
    const m = this.s.mini.E2 = this.s.mini.E2 || {}; const H = m.cursos || {};
    this.modal(`<h2>${ic('graduation-cap')} ${esc(X.CENTRO.nombre)} <small class="esc-muted">${esc(X.CENTRO.sub)}</small></h2><p class="esc-big">${esc(X.CENTRO.intro)}</p>
      <div class="esc-cursos">${X.CURSOS.map((c) => { const abre = X.EMPRESAS.filter((e) => [...e.obligatorio, ...(e.valora || [])].some((r) => r.tipo === 'curso' && r.id === c.id)).map((e) => e.nombre);
        return `<button type="button" class="esc-curso ${H[c.id] ? 'ok' : ''}" data-e="curso:${c.id}"><span class="esc-of-ico">${ic(H[c.id] ? 'circle-check' : c.icono)}</span><span><b>${esc(c.titulo)}</b><small>${esc(c.horas)}${H[c.id] ? ' · hecho, ya está en tu CV' : ''}</small>${abre.length ? `<small>Lo piden o valoran: ${esc(abre.join(', '))}</small>` : ''}</span></button>`; }).join('')}</div>
      <div class="esc-acts">${volver ? `<button class="esc-b" data-e="volver">${ic('arrow-left')} Volver</button>` : ''}<button class="esc-b pri" data-e="ofertas">${ic('clipboard-list')} Ver ofertas</button></div>`, (k, v) => {
      if (k === 'curso') return this.curso(v, () => this.centro(volver));
      if (k === 'volver') return volver();
      if (k === 'ofertas') return this.ofertas();
    }, { ancho: true });
  }
  curso(cid, volver) {
    const c = X.CURSOS.find((x) => x.id === cid); const m = this.s.mini.E2 = this.s.mini.E2 || {}; m.cursos = m.cursos || {};
    const tid = 'curso_' + cid; const resp = (m.resp = m.resp || {})[cid] = (m.resp[cid] || []).slice(0, c.preguntas.length); let mal = []; let msg = '';
    if (m.cursos[cid]) return this.modal(`<h2>${ic('circle-check')} ${esc(c.titulo)}</h2>${this.resp(true, 'Curso aprobado', `Ya está en tu CV: «${esc(c.cv)}».`)}<dl class="esc-dl"><dt>Lo que escribiste</dt><dd>${esc(this.s.evid.E2?.[tid]?.t || '')}</dd></dl><div class="esc-acts"><button class="esc-b pri" data-e="volver">${ic('arrow-left')} Volver</button></div>`, (k) => { if (k === 'volver') volver(); });
    const pinta = () => `<h2>${ic(c.icono)} ${esc(c.titulo)}</h2><p class="esc-muted">${esc(c.horas)}. Acierta las 3 preguntas y escribe lo que has aprendido.</p>${msg}
      ${c.preguntas.map((q, i) => `<div class="esc-preg2 ${mal.includes(i) ? 'mal' : ''}"><p><b>${i + 1}.</b> ${esc(q.p)}</p><div class="esc-wops fila">${q.o.map((o, j) => `<button type="button" class="esc-wop ${resp[i] === j ? 'on' : ''} ${mal.includes(i) && resp[i] === j ? 'mal' : ''}" data-e="cresp:${i}:${j}" aria-pressed="${resp[i] === j}"><span class="esc-wradio">${resp[i] === j ? ic('check') : ''}</span>${esc(o)}</button>`).join('')}</div></div>`).join('')}
      ${this.campo(tid, c.texto.titulo, 0, { escena: 'E2', filas: 3, regla: c.texto })}
      <div class="esc-acts"><button class="esc-b" data-e="volver">${ic('arrow-left')} Volver</button><button class="esc-b pri" data-e="cfin">${ic('graduation-cap')} Terminar el curso</button></div>`;
    const re = () => { const sc = this.$('#escModal .esc-mcaja')?.scrollTop || 0; this.modal(pinta(), this.accion, { ancho: true }); this.$('#escModal .esc-mcaja').scrollTop = sc; };
    this.modal(pinta(), (k, v) => {
      if (k === 'volver') return volver();
      if (k === 'cresp') { const [i, j] = v.split(':').map(Number); resp[i] = j; mal = mal.filter((x) => x !== i); this.guardar(); return re(); }
      if (k !== 'cfin') return;
      const r = M.revisarCurso(c, resp, this.s.evid.E2?.[tid]?.t || '');
      if (!r.ok) { mal = r.mal; m.cursoFallos = (m.cursoFallos || 0) + 1; pitido('mal', this.mudo); this.energia(-3);
        msg = this.resp(false, 'Aún no apruebas', esc([...(r.mal.length ? [`Revisa ${r.mal.length === 1 ? 'la pregunta' : 'las preguntas'} ${r.mal.map((i) => i + 1).join(', ')}.`] : []), ...r.texto.fallos.slice(0, 2)].join(' '))); this.guardar(); re(); this.$('#escModal .esc-mcaja').scrollTop = 0; return; }
      m.cursos[cid] = Date.now(); this.inv('curso:' + cid, 'graduation-cap', c.cv); this.energia(+6); pitido('ok', this.mudo); this.guardar();
      this.modal(`<h2>${ic('circle-check')} ¡Curso aprobado!</h2>${this.resp(true, esc(c.titulo), `Añadido a tu CV: «${esc(c.cv)}». Ahora puedes optar a más ofertas.`)}<div class="esc-acts"><button class="esc-b" data-e="volver">${ic('graduation-cap')} Más cursos</button><button class="esc-b pri" data-e="ofertas">${ic('clipboard-list')} Ver ofertas</button></div>`, (k2) => { if (k2 === 'volver') volver(); if (k2 === 'ofertas') this.ofertas(); }, { ancho: true });
    }, { ancho: true });
  }
  // --------------------------------------------------------------------------- E3 · caza de peligros
  puntos(L, paso) { return `<div class="esc-wpuntos chico">${L.map((t, i) => `<button type="button" tabindex="-1" disabled aria-hidden="true" class="${i + 1 === paso ? 'on' : i + 1 < paso ? 'ok' : ''}">${i + 1 < paso ? ic('check') : i + 1}</button>${t ? `<small>${esc(t)}</small>` : ''}`).join('<i></i>')}</div>`; }
  resp(ok, t, d, icono) { return `<div class="esc-resp ${ok ? 'ok' : 'no'}"><span>${ic(icono || (ok ? 'circle-check' : 'circle-x'))}</span><div><b>${t}</b>${d ? `<p>${d}</p>` : ''}</div></div>`; }
  peligro(pid) {
    const C = this.E.mini.caza; const p = C.peligros.find((x) => x.id === pid); const m = this.mi(); m.hallados = m.hallados || {};
    const icp = X.PELIGROS_ICONO[pid] || 'triangle-exclamation-point'; const T = C.peligros.length;
    const pr = X.PROTECCION[pid]; const ficha = () => `<dl class="esc-dl"><dt>Riesgo</dt><dd>${esc(p.riesgo)}</dd><dt>Señal</dt><dd>${esc(p.senal)}</dd><dt>Medida</dt><dd>${esc(p.medida)}</dd>${pr ? `<dt>Colectiva</dt><dd>${esc(X.PROTECCION.colectiva[pr.colectiva])}</dd><dt>EPI</dt><dd>${esc(X.PROTECCION.epi[pr.epi])}</dd>` : ''}</dl>`;
    if (!m.hallados[pid] && m.elec?.[pid]) return this.peligroTexto(pid);
    if (m.hallados[pid]) return this.modal(`<h2>${ic(icp)} ${esc(p.objeto)}</h2>${this.resp(true, 'Peligro resuelto')}${ficha()}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`);
    const G = [['riesgo', '¿Qué riesgo hay?', 'triangle-exclamation-point', C.opciones_riesgo], ['senal', '¿Qué señal pondrías?', 'signpost', C.opciones_senal], ['medida', '¿Cómo se arregla?', 'shield-check', C.opciones_medida]];
    if (X.PROTECCION[pid]) G.push(['colectiva', 'Protección COLECTIVA: ¿qué pone la empresa para proteger a todos?', 'users', X.PROTECCION.colectiva], ['epi', 'EPI (protección individual): ¿qué lleva puesto el trabajador?', 'hard-hat', X.PROTECCION.epi]);
    const ETQ = G.map((g) => ({ riesgo: 'Riesgo', senal: 'Señal', medida: 'Medida', colectiva: 'Colectiva', epi: 'EPI' })[g[0]]);
    const sel = {}; let k = 0, mal = null;
    const pinta = () => { const [g, tit, icg, L] = G[k];
      return `<h2>${ic(icp)} ${esc(p.objeto)}</h2>${this.puntos(ETQ, k + 1)}${mal ? this.resp(false, 'Casi. Cambia esta respuesta', esc(X.PISTAS_PELIGRO[mal])) : ''}
        <p class="esc-big esc-preg">${ic(icg)} ${tit}</p><div class="esc-wops">${L.map((o, i) => `<button type="button" class="esc-wop ${sel[g] === o ? 'on' : ''} ${mal === g && sel[g] === o ? 'mal' : ''}" data-e="pel:${g}:${i}"><span class="esc-wradio">${sel[g] === o ? ic('check') : ''}</span>${esc(o)}</button>`).join('')}</div>
        <div class="esc-acts">${k > 0 ? `<button class="esc-b" data-e="pelatras">${ic('arrow-left')} Atrás</button>` : ''}<button class="esc-b" data-e="cerrar">Luego</button></div>`; };
    const re = () => this.modal(pinta(), this.accion, { ancho: true });
    this.modal(pinta(), (a, v) => {
      if (a === 'pelatras') { k = Math.max(0, k - 1); return re(); }
      if (a !== 'pel') return;
      const [g, i] = v.split(':'); const gi = G.findIndex((x) => x[0] === g); if (gi < 0) return; sel[g] = G[gi][3][+i]; if (mal === g) mal = null;
      const falta = G.findIndex((x) => !sel[x[0]]); if (falta >= 0) { k = falta; return re(); }
      const r0 = M.cazaComprobar(p, sel); const rp = M.protComprobar(pid, sel); const r = { ok: r0.ok && rp.ok, mal: [...r0.mal, ...rp.mal] };
      if (!r.ok) { m.fallos = (m.fallos || 0) + 1; this.energia(-8); pitido('mal', this.mudo); this.guardar(); mal = r.mal[0]; k = G.findIndex((x) => x[0] === mal); return re(); }
      m.elec = { ...(m.elec || {}), [pid]: 1 }; if (X.PROTECCION[pid]) m.prot = { ...(m.prot || {}), [pid]: { colectiva: sel.colectiva, epi: sel.epi } }; pitido('ok', this.mudo); this.guardar();
      return this.peligroTexto(pid);
    }, { ancho: true });
  }
  // Último paso de cada peligro: escribir qué le puede pasar a alguien (va al parte del profesor)
  peligroTexto(pid) {
    const C = this.E.mini.caza; const p = C.peligros.find((x) => x.id === pid); const m = this.mi(); const T = C.peligros.length;
    const icp = X.PELIGROS_ICONO[pid] || 'triangle-exclamation-point'; const P = X.PELIGRO_TEXTO;
    const regla = { min: P.min, palabras: P.palabras, pide: P.re[pid] ? [{ chip: 'Qué daño hace', msg: P.msg, re: P.re[pid] }] : [] };
    const pr = m.prot?.[pid]; const ficha = `<dl class="esc-dl"><dt>Riesgo</dt><dd>${esc(p.riesgo)}</dd><dt>Señal</dt><dd>${esc(p.senal)}</dd><dt>Medida</dt><dd>${esc(p.medida)}</dd>${pr ? `<dt>Colectiva</dt><dd>${esc(pr.colectiva)}</dd><dt>EPI</dt><dd>${esc(pr.epi)}</dd>` : ''}</dl>`;
    let msg = '';
    const pinta = () => `<h2>${ic(icp)} ${esc(p.objeto)}</h2>${this.puntos(X.PROTECCION[pid] ? ['Riesgo', 'Señal', 'Medida', 'Colectiva', 'EPI', 'Explica'] : ['Riesgo', 'Señal', 'Medida', 'Explica'], X.PROTECCION[pid] ? 6 : 4)}${this.resp(true, '¡Bien elegido!', 'Último paso: explícalo con tus palabras.')}${ficha}${msg}
      ${this.campo('pel_' + pid, P.preg, 0, { filas: 3, regla })}
      <div class="esc-acts"><button class="esc-b" data-e="cerrar">Luego</button><button class="esc-b pri" data-e="peltxt">${ic('notebook-pen')} Apuntar en el parte</button></div>`;
    this.modal(pinta(), (k) => {
      if (k !== 'peltxt') return;
      const r = M.revisarPeligroTexto(pid, this.ev()['pel_' + pid]?.t || '');
      if (!r.ok) { msg = this.resp(false, 'Aún no', esc(r.fallos[0])); pitido('mal', this.mudo); this.modal(pinta(), this.accion, { ancho: true }); return; }
      m.hallados = m.hallados || {}; m.hallados[pid] = 1; this.energia(+5); pitido('ok', this.mudo); this.guardar();
      const n = Object.keys(m.hallados).length;
      this.modal(`<h2>${ic(icp)} ${esc(p.objeto)}</h2>${this.resp(true, `¡Peligro resuelto! ${n}/${T}`, n === T ? '¡Todos! Ahora escribe tu mejora en el parte.' : 'Busca el siguiente.')}<div class="esc-acts"><button class="esc-b pri grande" data-e="cerrar">${ic('search')} Seguir</button></div>`, null, { ancho: true });
    }, { ancho: true });
  }
  // --------------------------------------------------------------------------- E4 · cuadrante (arrastrar o tocar)
  cuadrante() {
    const D = this.E.mini.cuadrante; const m = this.mi(); const A = m.asign = m.asign || {}; let elegido = null;
    const pinta = (comprobar = false) => {
      const r = M.cuadranteComprobar(D, A); const malas = new Set(r.avisos.map((a) => a.celda).filter(Boolean)); const malP = new Set(r.avisos.map((a) => a.persona).filter(Boolean));
      return `<h2>${ic('calendar')} Cuadrante de la semana</h2>
        <ul class="esc-reglas">${D.reglas.map((g) => `<li class="${r.avisos.some((a) => a.regla === g.id) ? 'mal' : 'ok'}">${ic(r.avisos.some((a) => a.regla === g.id) ? 'circle-x' : 'circle-check')} ${esc(g.texto)}</li>`).join('')}</ul>
        ${comprobar ? (r.ok ? this.resp(true, '¡Cuadrante correcto!', 'Cumple las 3 reglas.') : this.resp(false, `Aún no: ${r.avisos.length} ${r.avisos.length === 1 ? 'fallo' : 'fallos'}`, 'Mira lo marcado en rojo.')) : ''}
        <p class="esc-pasoq">${ic('hand')} <b>1</b> Toca una persona <b>2</b> Toca su turno</p>
        <div class="esc-pers">${D.personas.map((p) => `<button type="button" class="esc-chip ${elegido === p ? 'on' : ''} ${malP.has(p) ? 'mal' : ''}" draggable="true" data-p="${esc(p)}" data-e="cpers:${esc(p)}">${ic('user')} ${esc(p)} <small>${r.turnosDe[p]}</small></button>`).join('')}</div>
        <div class="esc-tabla-w"><table class="esc-tabla"><thead><tr><th></th>${D.dias.map((d) => `<th><span class="esc-largo">${esc(d)}</span><span class="esc-corto">${esc(d.slice(0, 3))}</span></th>`).join('')}</tr></thead><tbody>${D.turnos.map((t) => `<tr><th><span class="esc-largo">${esc(t)}</span><span class="esc-corto">${esc(t.slice(0, 3))}</span></th>${D.dias.map((d) => { const k = `${d}|${t}`; return `<td class="esc-celda ${malas.has(k) ? 'mal' : ''}" data-celda="${esc(k)}" data-e="ccel:${esc(k)}">${(A[k] || []).map((p) => `<button type="button" class="esc-chip pq" data-e="cquita:${esc(k)}|${esc(p)}" aria-label="${esc(p)} (tocar para quitar)">${esc(p)}${ic('x')}</button>`).join('')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
        ${comprobar ? (r.ok ? '' : `<ul class="esc-avisos">${[...r.avisos].sort((a, b) => (a.regla === 'r2') - (b.regla === 'r2')).slice(0, 8).map((a) => `<li>${ic('triangle-exclamation-point')} ${esc(a.texto)}</li>`).join('')}</ul>`) : ''}
        <div class="esc-acts">${comprobar && r.ok ? `<button class="esc-b pri grande" data-e="cerrar">${ic('check')} Seguir</button>` : `<button class="esc-b" data-e="cvaciar">${ic('rotate-ccw')} Vaciar</button><button class="esc-b pri" data-e="ccomp">${ic('circle-check')} Comprobar</button>`}</div>`;
    };
    const re = (c) => { const box = this.$('#escModal .esc-mcaja'); const sc = box?.scrollTop || 0; this.modal(pinta(c), this.accion, { ancho: true }); this.$('#escModal .esc-mcaja').scrollTop = c ? 0 : sc; arrastre(); };
    const poner = (k, p) => { const L = new Set(A[k] || []); L.add(p); A[k] = [...L]; m.cuadranteOk = false; this.guardar(); };
    const arrastre = () => {
      const mo = this.$('#escModal');
      mo.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', b.dataset.p)));
      mo.querySelectorAll('[data-celda]').forEach((c) => { c.addEventListener('dragover', (e) => e.preventDefault()); c.addEventListener('drop', (e) => { e.preventDefault(); const p = e.dataTransfer.getData('text/plain'); if (D.personas.includes(p)) { poner(c.dataset.celda, p); re(false); } }); });
    };
    this.modal(pinta(), (k, v) => {
      if (k === 'cpers') { elegido = elegido === v ? null : v; return re(false); }
      if (k === 'ccel') { if (!elegido) return this.toast(`${ic('hand')} Primero toca una persona (arriba) y luego su turno.`); poner(v, elegido); return re(false); }
      // con una persona elegida, tocar la celda (aunque sea encima de otro nombre) la añade; si no, el nombre se quita
      if (k === 'cquita' && elegido && v.split('|')[2] !== elegido) { const [d, t] = v.split('|'); poner(`${d}|${t}`, elegido); return re(false); }
      if (k === 'cquita') { const [d, t, p] = v.split('|'); const kk = `${d}|${t}`; A[kk] = (A[kk] || []).filter((x) => x !== p); m.cuadranteOk = false; this.guardar(); return re(false); }
      if (k === 'cvaciar') { elegido = null; for (const kk of Object.keys(A)) delete A[kk]; m.cuadranteOk = false; this.guardar(); return re(false); }
      if (k === 'ccomp') { const r = M.cuadranteComprobar(D, A); m.cuadranteOk = r.ok; if (r.ok) { this.inv('cuadrante', 'calendar', 'Cuadrante correcto'); this.energia(+6); pitido('ok', this.mudo); } else { this.energia(-6); pitido('mal', this.mudo); } this.guardar(); return re(true); }
    }, { ancho: true });
    arrastre();
  }
  // --------------------------------------------------------------------------- E4 · factura con trampa
  factura() {
    const F = this.E.mini.factura; const m = this.mi(); let msg = '';
    const pinta = () => `<h2>${ic('receipt')} Factura de ${esc(F.proveedor)}</h2>${this.puntos(['Toca la línea mal', 'Escribe el total'], m.facturaOk ? 3 : m.facLinea ? 2 : 1)}${m.facturaOk ? this.resp(true, '¡Factura revisada!', esc(F.explicacion)) : msg}${!m.facLinea ? `<p class="esc-pasoq">${ic('hand')} Toca la línea que está mal</p>` : ''}
      <table class="esc-fact"><tbody>${F.lineas.map((l) => `<tr class="${m.facLinea && l.id === F.linea_erronea ? 'mal' : ''} ${['base', 'total'].includes(l.id) ? 'tot' : ''}" data-e="fl:${esc(l.id)}" tabindex="0" role="button"><td>${esc(l.concepto)}</td><td>${l.cantidad != null ? l.cantidad + ' × ' + fmt(l.precio) + ' €' : ''}</td><td class="n">${fmt(l.importe)} €</td></tr>`).join('')}</tbody></table>
      ${m.facLinea ? `<label class="esc-lab" for="escTot">¿Cuál es el TOTAL correcto?</label><input id="escTot" inputmode="decimal" autocomplete="off" data-e="nada" value="${esc(m.facTotal || '')}" placeholder="0,00"><p class="esc-muted">Con coma, por ejemplo 123,45.</p>` : ''}
      <div class="esc-acts">${m.facLinea && !m.facturaOk ? `<button class="esc-b pri" data-e="ftot">${ic('circle-check')} Comprobar</button>` : `<button class="esc-b ${m.facturaOk ? 'pri grande' : ''}" data-e="cerrar">${m.facturaOk ? ic('check') + ' Seguir' : 'Cerrar'}</button>`}</div>`;
    const bloquearPegar = () => { const t = this.$('#escTot'); if (t) { t.addEventListener('paste', (e) => { e.preventDefault(); this.toast(X.TEXTOS.pegar); }); t.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.accion('ftot'); } }); } };
    this.modal(pinta(), (k, v) => {
      if (k === 'fl') { if (m.facturaOk) return; if (M.facturaLineaOk(F, v)) { m.facLinea = 1; msg = this.resp(true, '¡Esa es!', 'Ahora calcula el total bien.'); pitido('ok', this.mudo); } else { m.facFallos = (m.facFallos || 0) + 1; msg = this.resp(false, 'Esa línea está bien', esc(X.FACTURA_MAL)); this.energia(-5); pitido('mal', this.mudo); } this.guardar(); this.modal(pinta(), this.accion, { ancho: true }); bloquearPegar(); return; }
      if (k === 'ftot') { const val = this.$('#escTot')?.value || ''; m.facTotal = val.slice(0, 20);
        if (M.facturaTotalOk(F, val)) { m.facturaOk = true; msg = ''; this.inv('factura', 'receipt', 'Factura revisada'); this.energia(+6); pitido('ok', this.mudo); }
        else { m.facFallos = (m.facFallos || 0) + 1; msg = this.resp(false, 'Ese total no es', 'Base imponible + 21 % de IVA.'); this.energia(-5); pitido('mal', this.mudo); }
        this.guardar(); this.modal(pinta(), this.accion, { ancho: true }); bloquearPegar(); }
    }, { ancho: true });
    bloquearPegar();
  }
  // --------------------------------------------------------------------------- E5 · el inversor revisa cada paso
  inversor() { return E5.abrirE5(this); }
  // versión anterior del E5 (5 pasos del JSON); ya no se usa, se deja por si hay que volver a ella
  inversorAntiguo() {
    const pasos = this.E.mini.empresa.pasos; const m = this.mi(); m.pasos = m.pasos || {};
    const i = pasos.findIndex((p) => !m.pasos[p.id]?.ok); const p = pasos[i];
    if (!p) return this.modal(`<h2>${ic('briefcase')} El inversor</h2><p class="esc-big">¡Tu empresa está lista! Llama al guardián para la inauguración.</p>${this.fichaEmpresa()}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`, null, { ancho: true });
    const d = m.pasos[p.id] = m.pasos[p.id] || {}; const cid = 'inv_' + p.id; const ev = this.ev(); let msg = '';
    const pinta = () => `<h2>${ic('briefcase')} ${esc(p.etiqueta)}</h2>${this.puntos(pasos.map(() => ''), i + 1)}${msg}<p class="esc-muted">${ic('armchair')} Premio: ${esc(p.mueble)}</p>
      ${p.tipo === 'texto_y_archivo' ? `<label class="esc-lab" for="escC_${cid}">Nombre de tu empresa</label><input id="escC_${cid}" data-campo="${cid}" autocomplete="off" maxlength="40" value="${esc(ev[cid]?.t || '')}">
        <div class="esc-lab">Elige tu logo</div><div class="esc-logos">${X.LOGOS.map((l) => `<button type="button" class="esc-op ${d.logo === l ? 'on' : ''}" data-e="logo:${l}" aria-label="Logo ${l}">${ic(l)}</button>`).join('')}</div>`
        : `${p.tipo === 'eleccion_y_texto' ? `<div class="esc-logos">${p.opciones.map((o) => `<button type="button" class="esc-op ${d.eleccion === o ? 'on' : ''}" data-e="elige:${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}${this.campo(cid, p.etiqueta, p.min_caracteres || 0, { filas: 5, regla: X.INV_REGLAS[p.id] ? M.reglaInversor(p) : null, valor: ev[cid]?.t || X.INV_REGLAS[p.id]?.plantilla || '' })}`}
      <div class="esc-acts"><button class="esc-b pri" data-e="invok">${ic('send')} Presentar al inversor</button></div>`;
    const re = () => { this.modal(pinta(), this.accion, { ancho: true }); };
    this.modal(pinta(), (k, v) => {
      if (k === 'logo') { d.logo = v; this.guardar(); return re(); }
      if (k === 'elige') { d.eleccion = v; this.guardar(); return re(); }
      if (k !== 'invok') return;
      const r = M.inversor(p, { texto: ev[cid]?.t || this.$('#escC_' + cid)?.value || '', logo: d.logo, eleccion: d.eleccion });
      if (!r.ok) { msg = this.resp(false, 'El inversor dice:', `«${esc(r.msg)}»`, 'message-circle'); this.energia(-5); pitido('mal', this.mudo); this.guardar(); return re(); }
      d.ok = true; this.energia(+6); pitido('ok', this.mudo); this.guardar(); this.pintarSala();
      const fin = !pasos.some((q) => !m.pasos[q.id]?.ok);
      this.modal(`<h2>${ic('briefcase')} ${esc(p.etiqueta)}</h2>${this.puntos(pasos.map(() => ''), i + 2)}${this.resp(true, '¡Aprobado!', `«${esc(r.msg)}»`)}<p class="esc-big">${ic('armchair')} Nuevo en tu local: <b>${esc(p.mueble)}</b></p>
        <div class="esc-acts"><button class="esc-b" data-e="cerrar">Ver mi local</button>${fin ? '' : `<button class="esc-b pri grande" data-e="invsig">Siguiente ${ic('arrow-right')}</button>`}</div>`, (a) => { if (a === 'invsig') this.inversor(); }, { ancho: true });
    }, { ancho: true });
  }
  fichaEmpresa(s = this.s) { return E5.fichaHTML(s); }
  fichaEmpresaAntigua(s = this.s) {
    const P = this.C.escenarios[4].mini.empresa.pasos; const m = s.mini.E5 || {}; const ev = s.evid.E5 || {};
    return `<dl class="esc-dl">${P.map((p) => { const d = m.pasos?.[p.id] || {}; const t = ev['inv_' + p.id]?.t || ''; return `<dt>${esc(p.etiqueta)}</dt><dd>${d.logo ? ic(d.logo) + ' ' : ''}${d.eleccion ? '<b>' + esc(d.eleccion) + '.</b> ' : ''}${esc(t) || '<i>sin hacer</i>'}</dd>`; }).join('')}</dl>`;
  }
  // --------------------------------------------------------------------------- puerta y guardián
  puerta() {
    const E = this.E;
    if (this.abiertas.has(E.id)) { pitido('puerta', this.mudo); if (E.id === 'E5') return this.fin(); return this.irEscena(M.ESCENAS[M.ESCENAS.indexOf(E.id) + 1]); }
    return this.guardian();
  }
  guardian(msg = '') {
    const E = this.E; const R = M.reto(E, this.s, X.RETO_JUEGO);
    if (this.abiertas.has(E.id)) return this.puerta();
    if (!R.listo) {
      const jefe = E.id === 'E4' ? `<p class="esc-big">${ic('user-round')} ${esc(X.JEFE_E4)}</p>` : '';
      return this.modal(`<h2>${ic('lock')} La puerta está cerrada</h2>${jefe}<p>Antes de llamar al guardián te falta:</p><ul class="esc-reto">${R.pasos.filter((p) => !p.ok).map((p) => `<li>${ic('square')} ${esc(p.t)}</li>`).join('')}</ul><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`);
    }
    const ll = this.s.llamada?.esc === E.id;
    const pinHTML = `<label class="esc-lab" for="escPin">PIN del guardián</label><input id="escPin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" data-e="nada" placeholder="••••"><p class="esc-muted">Solo lo escribe tu profesor.</p>`;
    const cuerpo = this.prof ? `<p class="esc-big">${ic('shield-check')} Eres el profesor: puedes abrir esta puerta para probar.</p><div class="esc-acts"><button class="esc-b pri" data-e="abrirprof">${ic('door-open')} Abrir (profesor)</button></div>`
      : !this.fb || this.sinReglas ? `<p class="esc-big">${esc(X.TEXTOS.casa)}</p><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`
      : !this.enClase() ? `<p class="esc-big">${ic('house')} ${esc(X.TEXTOS.enCasa)}</p><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`
      : !ll ? `<p class="esc-big">${esc(X.TEXTOS.guardian)}</p><div class="esc-acts"><button class="esc-b pri" data-e="llamar">${ic('bell')} Llamar al guardián</button></div>`
      : `<p class="esc-est esp">${ic('bell')} ${esc(X.TEXTOS.esperando)} Enséñale lo que has hecho y contesta a su pregunta.</p>${pinHTML}<p class="esc-msg" id="escMsg">${msg}</p><div class="esc-acts"><button class="esc-b" data-e="nollamar">Cancelar la llamada</button><button class="esc-b pri" data-e="pin">${ic('key')} Abrir</button></div>`;
    this.modal(`<h2>${ic('shield-check')} El guardián</h2>${cuerpo}`, (k) => this.accionGuardian(k));
    const p = this.$('#escPin'); if (p) { p.addEventListener('paste', (e) => e.preventDefault()); p.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.accionGuardian('pin'); } }); }
  }
  // A7: fuera del horario de clase (en casa) no se llama al guardián ni vale el PIN. En pruebas locales se puede fijar la hora.
  enClase() { const loc = /^(127\.0\.0\.1|localhost)$/.test(location.hostname); const t = loc && window.__ESC_HORA ? window.__ESC_HORA : Date.now(); return M.puertaEnClase(t, window.PORTAL_SESION?.horario || null); }
  async accionGuardian(k) {
    const E = this.E;
    if (k === 'abrirprof') { this.abiertas.add(E.id); localStorage.setItem(this.clave + ':puertas', JSON.stringify([...this.abiertas])); return this.abierta(E.id); }
    if ((k === 'pin' || k === 'llamar') && !this.prof && !this.enClase()) return this.guardian();
    if (k === 'llamar') { const ms = Date.now(); this.s.llamada = { esc: E.id, ms }; anotarLlamada(this.s, E.id); this.s.log.ultLlamada = { ...(this.s.log.ultLlamada || {}), [E.id]: ms }; this.guardar(); clearTimeout(this.tGuardar); this.fb?.guardar(this.s).catch(() => {}); pitido('aviso', this.mudo); this.vigilarPuertas(); this.pintarLado(); return this.guardian(); }
    if (k === 'nollamar') { this.s.llamada = null; this.guardar(); return this.cerrarModal(); }
    if (k === 'pin') {
      const pin = this.$('#escPin')?.value || ''; if (!M.pinValido(pin)) return this.guardian(`${ic('circle-x')} El PIN tiene de 4 a 8 cifras.`);
      if (this.esperaPin > Date.now()) return this.guardian(`${ic('clock')} Espera ${Math.ceil((this.esperaPin - Date.now()) / 1000)} s.`);
      const r = await this.fb.abrirConPin(E.id, pin);
      if (r.ok) return this.abierta(E.id);
      this.fallosPin = (this.fallosPin || 0) + 1; if (this.fallosPin >= 3) { this.esperaPin = Date.now() + 30000; this.fallosPin = 0; }
      pitido('mal', this.mudo); return this.guardian(`${ic('circle-x')} ${r.motivo === 'red' ? 'Sin conexión. Prueba otra vez.' : 'PIN incorrecto.'}`);
    }
  }
  abierta(id) {
    this.abiertas.add(id); anotarPuerta(this.s, id); if (this.s.llamada?.esc === id) this.s.llamada = null; this.guardar(); clearInterval(this.tPuertas);
    pitido('puerta', this.mudo); this.inv('llave:' + id, 'key', `Llave de «${this.C.escenarios[M.ESCENAS.indexOf(id)].titulo}»`);
    this.pintarTodo();
    this.modal(`<h2>${ic('door-open')} ¡Puerta abierta!</h2><p class="esc-big">${id === 'E5' ? esc(X.TEXTOS.fin) : 'Has superado esta escena.'}</p><div class="esc-acts"><button class="esc-b pri" data-e="usar:puerta">${id === 'E5' ? 'Ver el final' : 'Pasar a la siguiente escena'}</button></div>`);
  }
  vigilarPuertas() {
    clearInterval(this.tPuertas); if (!this.fb || this.sinReglas) return;
    this.tPuertas = setInterval(async () => {
      if (this.muerto || !this.s.llamada) return clearInterval(this.tPuertas);
      const p = await this.fb.puertas(); for (const e of p.abiertas) if (!this.abiertas.has(e)) { this.cerrarModal(); this.abierta(e); }
    }, 4000);
  }
  // --------------------------------------------------------------------------- final y entrega al cuaderno
  resumen() { return M.resumenTexto(this.C, this.s, this.abiertas); }
  // Final: pantalla «Mi historia» (src/escape/final/historia.js). Sustituye al antiguo resumen con «Entregar».
  fin() { return abrirHistoria(this); }
}
