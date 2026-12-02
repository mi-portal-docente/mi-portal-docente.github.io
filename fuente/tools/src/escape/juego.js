// Escape room «Sobrevive a la vida real» (PIAC · Proyecto 2º CFGB). Juego 2D visto desde arriba, en DOM.
// Contenido: contenido.json (textos de Pablo, tal cual) + extra.js (lo inventado para el juego, editable).
// Lógica: motor.js (probada). Datos: window.PORTAL.escape (src/portal/escape-fb.js). Panel del profesor: panel.js.
import CONTENIDO from './contenido.json';
import * as M from './motor.js';
import * as X from './extra.js';
import { ic } from '../ui/iconos.js';
import { CSS } from './estilo.js';
import { PanelEscape } from './panel.js';
import { imprimirTexto } from './imprimir.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toFixed(2).replace('.', ',');
const ICO_ESC = { E1: 'bed-double', E2: 'map', E3: 'hard-hat', E4: 'calendar', E5: 'rocket' };
function ponerCSS() { if (document.getElementById('escCSS')) return; const s = document.createElement('style'); s.id = 'escCSS'; s.textContent = CSS; document.head.appendChild(s); }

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
    ponerCSS();
    this.host = host; this.def = def; this.opts = opts; this.P = window.PORTAL || null;
    this.C = M.importarContenido(CONTENIDO);
    this.prof = !!opts.esProfesor;
    this.fb = !this.prof && this.P?.rol === 'alumno' && this.P?.escape?.disponible?.() ? this.P.escape : null;
    this.clave = 'escape:' + (this.P?.ambito?.() || 'anon');
    this.mudo = localStorage.getItem('escape:mudo') === '1';
    this.abiertas = new Set(); this.sinReglas = false; this.prof_doc = {}; this.reg = {}; this.U = [];
    this.vista = this.prof ? 'panel' : 'juego';
    host.classList.add('esc-host');
    host.innerHTML = `${opts.cabecera || ''}<div class="esc" id="escRoot"><p class="esc-cargando">Cargando…</p></div><div class="esc-modal" id="escModal" hidden></div><div class="esc-toast" id="escToast" role="status" aria-live="polite"></div>`;
    this.$ = (s) => host.querySelector(s);
    this._click = (e) => this.onClick(e); host.addEventListener('click', this._click);
    this._kd = (e) => this.onKey(e, true); this._ku = (e) => this.onKey(e, false);
    window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
    this._vis = () => { if (document.hidden && this.campoActivo) { const r = this.registro(this.campoActivo); r.pestanas++; } };
    document.addEventListener('visibilitychange', this._vis);
    this.keys = new Set(); this.raf = 0;
    this.iniciar();
  }
  destruir() {
    this.muerto = true; cancelAnimationFrame(this.raf); clearTimeout(this.tGuardar); clearInterval(this.tPuertas);
    this.U.forEach((u) => { try { u(); } catch (e) { /* nada */ } }); this.panel?.destruir();
    this.host.removeEventListener('click', this._click); window.removeEventListener('keydown', this._kd); window.removeEventListener('keyup', this._ku);
    document.removeEventListener('visibilitychange', this._vis); this.host.classList.remove('esc-host');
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
    this.s = M.restaurar(serv, local);
    const pedida = (/\/escape\/(E[1-5])\b/.exec(location.hash) || [])[1];
    const ok = M.escenaPermitida(pedida || this.s.escena, this.abiertas);
    if (pedida && pedida !== ok) setTimeout(() => this.toast(`${ic('lock')} La escena ${pedida} sigue cerrada. Antes tiene que abrirte la puerta el guardián.`, 5000), 300);
    this.s.escena = ok; this.marcarURL();
    if (this.prof_doc && Object.keys(this.prof_doc).length) this.alProf(this.prof_doc);
    if (this.s.llamada) this.vigilarPuertas();
    this.pintar();
  }
  marcarURL() { const base = this.def ? `#asig/${this.def.asig}/actividades/${this.def.id}` : location.hash; const u = `${base}/${this.s.escena}`; if (location.hash !== u && this.vista === 'juego') history.replaceState(null, '', u); }
  guardar() {
    const s = this.s; s.log.actMs = Date.now();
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
  pintar() {
    const R = this.$('#escRoot'); if (!R) return;
    const tabs = this.prof ? `<div class="esc-tabs" role="tablist"><button role="tab" data-e="vista:panel" class="${this.vista === 'panel' ? 'on' : ''}">${ic('shield-check')} Panel del guardián</button><button role="tab" data-e="vista:juego" class="${this.vista === 'juego' ? 'on' : ''}">${ic('gamepad-2')} Probar el juego</button></div>` : '';
    if (this.vista === 'panel') { R.innerHTML = tabs + '<div id="escPanel"></div>'; cancelAnimationFrame(this.raf); this.panel = this.panel || new PanelEscape(this.P, this.C); this.panel.montar(R.querySelector('#escPanel')); return; }
    this.panel?.destruir(); this.panel = null;
    const s = this.s; const E = this.E;
    const mapa = M.ESCENAS.map((id, i) => { const sup = this.abiertas.has(id); const act = id === s.escena; const acc = M.escenasPermitidas(this.abiertas).includes(id);
      return `<li class="${sup ? 'sup' : act ? 'act' : acc ? 'acc' : 'cer'}"><button type="button" data-e="${acc ? 'ir:' + id : 'cerrada'}" aria-label="${esc(this.C.escenarios[i].titulo)}: ${sup ? 'superada' : act ? 'estás aquí' : acc ? 'abierta' : 'cerrada'}">${ic(sup ? 'circle-check' : act ? ICO_ESC[id] : acc ? 'lock-open' : 'lock')}<span>${i + 1}. ${esc(this.C.escenarios[i].titulo)}</span></button></li>`; }).join('');
    const aviso = this.prof ? `<p class="esc-banda">${ic('info')} Vista del profesor: aquí las puertas se abren sin PIN y nada se guarda en el portal.</p>`
      : !this.fb ? `<p class="esc-banda">${ic('info')} Sin sesión del portal: puedes jugar y escribir, pero se guarda solo en este navegador y las puertas no se abren. Entra con el código de tu grupo.</p>`
      : this.sinReglas ? `<p class="esc-banda mal">${ic('triangle-exclamation-point')} El escape room aún no está activado en el portal: se guarda solo en este navegador y las puertas no se abren todavía. Avisa a tu profesor.</p>` : '';
    R.innerHTML = `${tabs}${aviso}
      <header class="esc-top"><div class="esc-tit"><h1>${ic('door-open')} ${esc(this.def?.titulo || 'Sobrevive a la vida real')}</h1></div>
        <div class="esc-ener" title="Energía (no te bloquea nunca)">${ic('battery-charging')}<span class="esc-ener-b" id="escEnergia" style="--v:${s.energia}%"></span></div>
        <div class="esc-btns"><span class="esc-nube" id="escNube" title="Guardado">${ic('save')}</span>
          <button type="button" class="esc-b" data-e="sencillo" aria-pressed="${!!s.sencillo}">${ic(s.sencillo ? 'gamepad-2' : 'layout-grid')} ${s.sencillo ? 'Modo juego' : 'Modo sencillo'}</button>
          <button type="button" class="esc-b" data-e="mudo" aria-label="${this.mudo ? 'Activar sonido' : 'Quitar sonido'}">${ic(this.mudo ? 'volume-x' : 'volume-2')}</button>
          <button type="button" class="esc-b" data-e="historia">${ic('info')} Historia</button></div></header>
      <ol class="esc-mapa" aria-label="Escenas">${mapa}</ol>
      <div class="esc-main"><section class="esc-salaw" aria-label="${esc(E.titulo)}"><div class="esc-intro"><h2>${s.escena.slice(1)}. ${esc(E.titulo)}</h2><p>${esc(E.intro)}</p></div><div id="escSala"></div></section>
        <aside class="esc-lado" id="escLado" aria-live="polite"></aside></div>`;
    this.pintarSala(); this.pintarLado();
    if (!s.vistaIntro) { s.vistaIntro = 1; this.modal(`<h2>${ic('door-open')} ${esc(this.C.actividad)}</h2><p class="esc-big">${esc(this.C.historia)}</p>${this.ayudaControles()}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Empezar</button></div>`); }
  }
  ayudaControles() { return `<ul class="esc-ctrl"><li>${ic('gamepad-2')} Muévete con las flechas o W A S D. En el móvil, toca el suelo.</li><li>${ic('hand')} Toca un objeto para mirarlo (o acércate y pulsa E).</li><li>${ic('layout-grid')} ¿Te cuesta moverte? Usa el <b>modo sencillo</b>.</li><li>${ic('shield-check')} Al terminar cada escena, llama al guardián (tu profesor).</li></ul>`; }
  // --------------------------------------------------------------------------- la sala
  cosas() {
    const L = X.SALAS[this.s.escena]; const E = this.E; const out = [];
    for (const [id, [x, y, i, n]] of Object.entries(L.cosas)) { const o = E.objetos.find((q) => q.id === id); out.push({ id, x, y, i, n: n || (o ? id : null), pista: !!o, deco: !n && !o }); }
    if (this.s.escena === 'E2') for (const e of X.EMPRESAS) out.push({ id: 'emp:' + e.id, x: e.x, y: e.y, i: 'building', n: e.nombre, emp: e });
    if (this.s.escena === 'E3') {
      const hall = this.mi().hallados || {};
      for (const p of E.mini.caza.peligros) { const [x, y] = X.PELIGROS_POS[p.id] || [50, 50]; out.push({ id: 'pel:' + p.id, x, y, i: X.PELIGROS_ICONO[p.id] || 'circle', n: hall[p.id] ? p.objeto : null, oculto: !hall[p.id], hecho: !!hall[p.id] }); }
      for (const d of X.SENUELOS) out.push({ id: 'sen:' + d.id, x: d.x, y: d.y, i: d.icono, n: null, oculto: true });
    }
    if (this.s.escena === 'E5') { const P = this.mi().pasos || {}; for (const [k, [x, y, i]] of Object.entries(X.MUEBLES)) if (P[k]?.ok) out.push({ id: 'mueble:' + k, x, y, i: k === 'nombre_logo' ? (P[k].logo || i) : i, n: (this.E.mini.empresa.pasos.find((p) => p.id === k) || {}).mueble, deco: true, mueble: true }); }
    return out;
  }
  pintarSala() {
    const el = this.$('#escSala'); const L = X.SALAS[this.s.escena]; const C = this.cosas(); const vistos = new Set(this.s.inv.map((x) => x.k));
    if (this.s.sencillo) {
      cancelAnimationFrame(this.raf);
      el.innerHTML = `<div class="esc-grid">${C.filter((c) => !c.deco || c.mueble).map((c) => `<button type="button" class="esc-gb ${c.hecho ? 'hecho' : ''} ${vistos.has(this.s.escena + ':' + c.id) ? 'visto' : ''}" data-e="usar:${c.id}" ${c.mueble ? 'disabled' : ''}>${ic(c.i)}<span>${esc(c.n || (c.oculto ? 'Algo raro…' : c.id))}</span></button>`).join('')}</div>`;
      return;
    }
    const pos = this.s.pos[this.s.escena] || L.inicio; this.av = { x: pos[0], y: pos[1] };
    el.innerHTML = `<div class="esc-sala ${L.mapa ? 'mapa' : ''}" id="escPlano" style="--suelo:${L.suelo};--pared:${L.pared}" data-e="suelo" tabindex="0" aria-label="Sala: toca el suelo para moverte">
      ${L.mapa ? '<div class="esc-calle h"></div><div class="esc-calle v"></div><div class="esc-mar"></div>' : '<div class="esc-paredes"></div>'}
      ${C.map((c) => `<button type="button" class="esc-obj ${c.oculto ? 'oculto' : ''} ${c.hecho ? 'hecho' : ''} ${c.emp ? 'emp' : ''} ${c.deco ? 'deco' : ''} ${c.mueble ? 'mueble' : ''} ${c.id === 'puerta' ? 'puerta' + (this.abiertas.has(this.s.escena) ? ' abierta' : '') : ''} ${vistos.has(this.s.escena + ':' + c.id) ? 'visto' : ''}" style="left:${c.x}%;top:${c.y}%" data-e="${c.deco ? 'nada' : 'ir:obj:' + c.id}" ${c.deco ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${esc(c.n || 'Algo en el suelo')}"`}>${ic(c.id === 'puerta' && this.abiertas.has(this.s.escena) ? 'door-open' : c.i)}${c.n && !c.oculto ? `<span class="esc-et">${esc(c.n)}</span>` : ''}${c.hecho ? `<i class="esc-ok">${ic('check')}</i>` : ''}</button>`).join('')}
      <div class="esc-av" id="escAv" style="left:${this.av.x}%;top:${this.av.y}%" aria-hidden="true">${ic('user-round')}</div>
      <button type="button" class="esc-usar" id="escUsar" data-e="usarCerca" hidden>${ic('hand')} Usar</button></div>`;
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
      const a = this.$('#escAv'); if (a) { a.style.left = this.av.x + '%'; a.style.top = this.av.y + '%'; }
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
    if (mejor) { mejor.classList.add('cerca'); u.hidden = false; u.style.left = mejor.style.left; u.style.top = `calc(${mejor.style.top} + 34px)`; } else u.hidden = true;
  }
  onKey(e, abajo) {
    if (this.vista !== 'juego' || !this.s || this.s.sencillo) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable) return;
    if (!this.$('#escModal').hidden) { if (abajo && e.key === 'Escape') this.cerrarModal(); return; }
    const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' }[e.key];
    if (k) { e.preventDefault(); if (abajo) this.keys.add(k); else this.keys.delete(k); return; }
    if (abajo && (e.key === 'e' || e.key === 'E') && this.cercano) { e.preventDefault(); this.usar(this.cercano.dataset.e.slice(7)); }
  }
  // --------------------------------------------------------------------------- lateral: reto, inventario, guardián
  pintarLado() {
    const el = this.$('#escLado'); if (!el || !this.s) return; const E = this.E; const R = M.reto(E, this.s, X.RETO_JUEGO);
    const abierta = this.abiertas.has(E.id); const ll = this.s.llamada?.esc === E.id; const rep = this.repetirDe(E.id);
    const estado = abierta ? `<p class="esc-est ok">${ic('door-open')} Puerta abierta. ${E.id === 'E5' ? '¡Has terminado!' : 'Ve a la puerta para pasar.'}</p>`
      : ll ? `<p class="esc-est esp">${ic('bell')} ${esc(X.TEXTOS.esperando)}</p>` : rep ? `<p class="esc-est mal">${ic('rotate-ccw')} El guardián dice: repite. «${esc(rep.txt)}»</p>` : '';
    const ev = E.evidencia.campos.some((c) => c.tipo === 'texto');
    el.innerHTML = `<section class="esc-caja"><h3>${ic('list-checks')} Reto</h3><ul class="esc-reto">${R.pasos.map((p) => `<li class="${p.ok ? 'ok' : ''}">${ic(p.ok ? 'square-check-big' : 'square')}<span>${esc(p.t)}</span></li>`).join('')}</ul>
        ${ev ? `<button type="button" class="esc-b" data-e="evid">${ic('notebook-pen')} Escribir mis evidencias</button>` : ''}</section>
      <section class="esc-caja"><h3>${ic('backpack')} Inventario</h3>${this.s.inv.length ? `<ul class="esc-inv">${this.s.inv.map((x, i) => `<li><button type="button" data-e="inv:${i}" title="${esc(x.t)}">${ic(x.i)}<span>${esc(x.t.length > 38 ? x.t.slice(0, 36) + '…' : x.t)}</span></button></li>`).join('')}</ul>` : '<p class="esc-muted">Vacío. Mira los objetos de la sala.</p>'}</section>
      <section class="esc-caja esc-guard"><h3>${ic('shield-check')} Guardián</h3>${estado}
        ${abierta ? `<button type="button" class="esc-b pri" data-e="usar:puerta">${ic('door-open')} ${E.id === 'E5' ? 'Ver el final' : 'Pasar a la siguiente escena'}</button>`
          : `<button type="button" class="esc-b ${R.listo ? 'pri' : ''}" data-e="guardian">${ic('bell')} ${ll ? 'Ya has llamado: abrir con PIN' : 'Llamar al guardián'}</button>${R.listo ? '' : '<p class="esc-muted">Termina el reto para llamar.</p>'}`}</section>`;
  }
  repetirDe(id) { const r = this.prof_doc?.repetir?.[id]; if (!r || this.s.llamada?.esc === id || this.abiertas.has(id)) return null; return r.ms === this.s.log.repVisto?.[id] ? r : null; }
  // El profesor ha pulsado «Repetir»: se cuelga la llamada y se ve su comentario (comparando con el último visto).
  alProf(d) {
    if (!d || !this.s) { if (d) this.prof_doc = d; return; } this.prof_doc = d; let cambio = false;
    for (const [id, r] of Object.entries(d.repetir || {})) {
      if (r.ms === this.s.log.repVisto?.[id]) continue;
      this.s.log.repVisto = { ...(this.s.log.repVisto || {}), [id]: r.ms }; cambio = true;
      if (this.s.llamada?.esc === id) { this.s.llamada = null; pitido('aviso', this.mudo); this.toast(`${ic('rotate-ccw')} El guardián dice: repite. «${esc(r.txt)}»`, 8000); if (!this.$('#escModal').hidden && this.$('#escPin')) this.cerrarModal(); }
    }
    if (cambio) this.guardar(); if (this.vista === 'juego') this.pintarLado();
  }
  // --------------------------------------------------------------------------- clics
  onClick(e) {
    const b = e.target.closest('[data-e]'); if (!b || !this.host.contains(b)) return;
    const [k, ...r] = b.dataset.e.split(':'); const v = r.join(':');
    if (k === 'vista') { this.vista = v; if (v === 'juego' && !this.s) return; this.pintar(); return; }
    if (k === 'cerrar') return this.cerrarModal();
    if (k === 'nada') return;
    if (k === 'suelo') { if (e.target.closest('.esc-obj,.esc-usar')) return; const R = b.getBoundingClientRect(); this.dest = { x: ((e.clientX - R.left) / R.width) * 100, y: ((e.clientY - R.top) / R.height) * 100 }; return; }
    if (k === 'ir' && r[0] === 'obj') { const id = r.slice(1).join(':'); const o = b; this.dest = { x: parseFloat(o.style.left), y: parseFloat(o.style.top) + 7, f: () => this.usar(id) }; if (Math.hypot(this.dest.x - this.av.x, this.dest.y - this.av.y) < 9) { this.dest = null; this.usar(id); } return; }
    if (k === 'ir') return this.irEscena(v);
    if (k === 'cerrada') return this.toast(`${ic('lock')} Cerrada. Antes tiene que abrirte la puerta el guardián.`);
    if (k === 'usar') return this.usar(v);
    if (k === 'usarCerca') return this.cercano && this.usar(this.cercano.dataset.e.slice(7));
    if (k === 'sencillo') { this.s.sencillo = !this.s.sencillo; this.guardar(); return this.pintar(); }
    if (k === 'mudo') { this.mudo = !this.mudo; localStorage.setItem('escape:mudo', this.mudo ? '1' : '0'); return this.pintar(); }
    if (k === 'historia') return this.modal(`<h2>${ic('info')} Historia</h2><p class="esc-big">${esc(this.C.historia)}</p>${this.ayudaControles()}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Seguir</button></div>`);
    if (k === 'inv') { const x = this.s.inv[+v]; if (!x) return; if (x.k === 'cv') return this.editorCV(); return this.modal(`<h2>${ic(x.i)} Inventario</h2><p class="esc-big">${esc(x.t)}</p><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`); }
    if (k === 'evid') return this.evidencias();
    if (k === 'guardian') return this.guardian();
    if (this.accion) this.accion(k, v, b, e);
  }
  irEscena(id) { if (!M.escenasPermitidas(this.abiertas).includes(id)) return; this.s.escena = id; this.cerrarModal(); this.guardar(); this.marcarURL(); this.pintar(); }
  // --------------------------------------------------------------------------- modal
  modal(html, accion = null, opts = {}) {
    const m = this.$('#escModal'); this.accion = accion;
    m.innerHTML = `<div class="esc-mfondo" ${opts.fijo ? '' : 'data-e="cerrar"'}></div><div class="esc-mcaja ${opts.ancho ? 'ancho' : ''}" role="dialog" aria-modal="true">${opts.fijo ? '' : `<button type="button" class="esc-mx" data-e="cerrar" aria-label="Cerrar">${ic('x')}</button>`}${html}</div>`;
    m.hidden = false; this.keys.clear();
    this.prepararCampos(m);
    setTimeout(() => (m.querySelector('textarea,input,button.pri') || m.querySelector('button'))?.focus({ preventScroll: true }), 30);
  }
  cerrarModal() { const m = this.$('#escModal'); if (!m || m.hidden) return; m.hidden = true; m.innerHTML = ''; this.accion = null; this.campoActivo = null; this.pintarLado(); if (!this.s.sencillo) this.$('#escPlano')?.focus({ preventScroll: true }); this.alCerrar?.(); this.alCerrar = null; }
  // --------------------------------------------------------------------------- escritura propia: no se puede pegar
  registro(id) { const ev = this.ev(); const k = id; ev[k] = ev[k] || { t: '' }; ev[k].r = ev[k].r || M.nuevoRegistro(); return (this.reg[k] = this.reg[k] || Object.assign(M.nuevoRegistro(), ev[k].r)); }
  prepararCampos(raiz) {
    for (const t of raiz.querySelectorAll('textarea[data-campo],input[data-campo]')) {
      const id = t.dataset.campo; const reg = this.registro(id);
      t.setAttribute('autocomplete', 'off'); t.setAttribute('autocorrect', 'off'); t.setAttribute('autocapitalize', 'sentences'); t.setAttribute('spellcheck', 'true');
      const avisar = (m) => { pitido('mal', this.mudo); const a = raiz.querySelector(`[data-aviso="${id}"]`); if (a) { a.innerHTML = `${ic('triangle-exclamation-point')} ${esc(m)}`; a.hidden = false; } };
      const bloquear = (e) => { e.preventDefault(); M.registrarEntrada(reg, { tipo: 'paste' }); this.ev()[id].r = M.limpiarRegistro(reg); avisar(X.TEXTOS.pegar); this.guardar(); };
      t.addEventListener('paste', bloquear); t.addEventListener('drop', bloquear); t.addEventListener('dragover', (e) => e.preventDefault());
      t.addEventListener('beforeinput', (e) => { if (/^insertFrom(Paste|Drop|Yank)/.test(e.inputType)) bloquear(e); });
      t.addEventListener('contextmenu', (e) => { /* se permite el menú (corrector), pero «Pegar» queda bloqueado arriba */ });
      let antes = t.value.length;
      t.addEventListener('focus', () => { this.campoActivo = id; antes = t.value.length; });
      t.addEventListener('input', (e) => {
        const sen = M.registrarEntrada(reg, { antes, despues: t.value.length, t: Date.now(), tipo: e.inputType || '' }); antes = t.value.length;
        const ev = this.ev(); ev[id] = { ...(ev[id] || {}), t: t.value, r: M.limpiarRegistro(reg) };
        if (sen === 'salto' || sen === 'rapido') avisar(X.TEXTOS.sospecha);
        const c = raiz.querySelector(`[data-cuenta="${id}"]`); if (c) { const min = +c.dataset.min || 0; const n = M.largo(t.value); c.textContent = min ? `${n} / ${min} letras` : `${n} letras`; c.classList.toggle('ok', n >= min); }
        this.guardar(); this.alEscribir?.(id, t.value);
      });
    }
  }
  campo(id, etiqueta, min, { filas = 5, valor, pista = '' } = {}) {
    const v = valor ?? this.ev()[id]?.t ?? ''; const n = M.largo(v); const sos = M.sospecha(this.ev()[id]?.r, v);
    return `<label class="esc-lab" for="escC_${id}">${esc(etiqueta)}</label>${pista ? `<p class="esc-muted">${pista}</p>` : ''}
      <textarea id="escC_${id}" data-campo="${id}" rows="${filas}" autocomplete="off">${esc(v)}</textarea>
      <div class="esc-cfila"><span class="esc-cuenta ${n >= min ? 'ok' : ''}" data-cuenta="${id}" data-min="${min}">${min ? `${n} / ${min} letras` : `${n} letras`}</span><span class="esc-muted">${ic('pen-line')} Escríbelo tú: aquí no se puede pegar.</span></div>
      <p class="esc-aviso" data-aviso="${id}" ${sos.aviso ? '' : 'hidden'}>${ic('triangle-exclamation-point')} ${esc(X.TEXTOS.sospecha)}</p>`;
  }
  // --------------------------------------------------------------------------- usar un objeto
  usar(id) {
    const E = this.E; const o = E.objetos.find((q) => q.id === id);
    if (id === 'puerta') return this.puerta();
    if (o) {
      this.inv(E.id + ':' + id, 'lightbulb', o.texto); this.guardar(); pitido('ok', this.mudo);
      const extra = E.id === 'E1' && id === 'ordenador' ? `<p class="esc-muted">${ic('info')} En este juego montas el CV aquí mismo. Si además lo haces en Canva, pega el enlace en el buzón (es opcional).</p><div class="esc-acts"><button class="esc-b pri" data-e="cv">${ic('laptop')} Montar mi CV</button></div>` : '';
      const tit = X.SALAS[E.id].cosas[id]?.[3] || id;
      this.modal(`<h2>${ic(X.SALAS[E.id].cosas[id]?.[2] || 'lightbulb')} ${esc(tit)}</h2><p class="esc-big esc-pista">${esc(o.texto)}</p><p class="esc-muted">${ic('backpack')} Guardado en tu inventario.</p>${extra || '<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>'}`, (k) => { if (k === 'cv') this.editorCV(); });
      this.pintarSala(); return;
    }
    if (id === 'buzon' || id === 'mesa') return this.evidencias();
    if (id.startsWith('emp:')) return this.empresa(id.slice(4));
    if (id.startsWith('pel:')) return this.peligro(id.slice(4));
    if (id.startsWith('sen:')) { pitido('mal', this.mudo); this.energia(-3); const d = X.SENUELOS.find((x) => x.id === id.slice(4)); return this.modal(`<h2>${ic('search')} ${esc(d?.texto || '')}</h2><p class="esc-big">${esc(X.SENUELO_MSG)}</p><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Seguir buscando</button></div>`); }
    if (id === 'cuadrante') return this.cuadrante();
    if (id === 'factura') return this.factura();
    if (id === 'jefe_turno') { const m = this.mi(); return this.modal(`<h2>${ic('user-round')} Jefe de turno</h2><p class="esc-big">${esc(X.JEFE_E4)}</p><ul class="esc-reto"><li class="${m.cuadranteOk ? 'ok' : ''}">${ic(m.cuadranteOk ? 'square-check-big' : 'square')} Cuadrante</li><li class="${m.facturaOk ? 'ok' : ''}">${ic(m.facturaOk ? 'square-check-big' : 'square')} Factura</li></ul><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`); }
    if (id === 'inversor') return this.inversor();
  }
  // --------------------------------------------------------------------------- E1 · el CV
  editorCV() {
    const m = this.s.mini.E1 = this.s.mini.E1 || {}; m.cv = m.cv || {};
    const pinta = () => {
      const cv = m.cv; const r = M.evaluarCV(cv);
      return `<h2>${ic('laptop')} Mi CV</h2><p class="esc-muted">Elige un bloque de cada tipo. Cuidado: algunas opciones son trampas que las empresas no perdonan.</p>
      <div class="esc-cv">${X.CV_BLOQUES.map((b) => `<fieldset class="esc-cvb"><legend>${ic(b.icono)} ${esc(b.titulo)}${b.multiple ? ` <small>(hasta ${b.max})</small>` : ''}</legend>${b.opciones.map((o) => { const on = b.multiple ? (cv[b.id] || []).includes(o.id) : cv[b.id] === o.id; return `<button type="button" class="esc-op ${on ? 'on' : ''}" data-e="cvop:${b.id}:${o.id}" aria-pressed="${on}">${esc(o.texto)}</button>`; }).join('')}</fieldset>`).join('')}</div>
      <p class="esc-est ${r.completo ? 'ok' : ''}">${r.completo ? `${ic('circle-check')} CV completo. Guárdalo y envíalo desde el buzón.` : `${ic('info')} Falta: ${esc(r.faltan.join(', '))}.`}</p>
      <div class="esc-acts"><button class="esc-b pri" data-e="cerrar">${ic('save')} Guardar</button></div>`;
    };
    this.modal(pinta(), (k, v) => {
      if (k !== 'cvop') return; const [bid, oid] = v.split(':'); const b = X.CV_BLOQUES.find((x) => x.id === bid);
      if (b.multiple) { const L = new Set(m.cv[bid] || []); if (L.has(oid)) L.delete(oid); else if (L.size < b.max) L.add(oid); else return this.toast(`Máximo ${b.max}.`); m.cv[bid] = [...L]; } else m.cv[bid] = oid;
      if (M.evaluarCV(m.cv).completo) this.inv('cv', 'id-card', 'Mi CV (tócalo para cambiarlo)');
      this.guardar(); const c = this.$('#escModal .esc-mcaja'); const sc = c.scrollTop; this.modal(pinta(), this.accion, {}); this.$('#escModal .esc-mcaja').scrollTop = sc;
    }, { ancho: true });
  }
  vistaCV() {
    const cv = this.s.mini.E1?.cv || {}; const L = X.CV_BLOQUES.map((b) => { const ids = b.multiple ? (cv[b.id] || []) : cv[b.id] ? [cv[b.id]] : []; return `<li><b>${esc(b.titulo)}:</b> ${ids.length ? esc(ids.map((i) => b.opciones.find((o) => o.id === i)?.texto).join('; ')) : '<i>falta</i>'}</li>`; });
    return `<ul class="esc-cvv">${L.join('')}</ul>`;
  }
  // --------------------------------------------------------------------------- evidencias de la escena (texto escrito aquí)
  evidencias() {
    const E = this.E; const ev = this.ev();
    const partes = E.evidencia.campos.map((c) => {
      if (c.tipo === 'texto') return this.campo(c.id, c.etiqueta, c.min_caracteres || 0, { filas: c.min_caracteres >= 150 ? 7 : 4, pista: E.id === 'E1' && c.id === 'correo' ? 'Saludo, quién eres, qué puesto quieres, por qué y despedida. Máximo 6 líneas.' : '' });
      if (c.tipo === 'archivo_o_enlace') return `<div class="esc-lab">${esc(c.etiqueta)}</div>${this.vistaCV()}<button type="button" class="esc-b" data-e="cv">${ic('laptop')} Cambiar mi CV</button>
        <label class="esc-lab" for="escEnl">Enlace a tu CV de Canva <small>(opcional)</small></label><input id="escEnl" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(ev.cv?.enlace || '')}" data-e="nada">`;
      return `<div class="esc-lab">${esc(c.etiqueta)}</div><p class="esc-muted">${esc(this.resumenAuto(E.id, c.id))}</p>`;
    }).join('');
    const ent = ev._entregado ? `<p class="esc-est ok">${ic('circle-check')} Entregado. Si lo cambias, vuelve a entregarlo.</p>` : '';
    this.modal(`<h2>${ic(E.id === 'E1' ? 'mail' : 'notebook-pen')} ${E.id === 'E1' ? 'Buzón: envía tu CV y tu correo' : 'Mis evidencias'}</h2>${partes}<p class="esc-msg" id="escMsg"></p>${ent}<div class="esc-acts"><button class="esc-b" data-e="cerrar">Guardar y cerrar</button><button class="esc-b pri" data-e="entregar">${ic('send')} Entregar</button></div>`, (k) => {
      if (k === 'cv') { this.editorCV(); this.alCerrar = () => this.evidencias(); return; }
      if (k !== 'entregar') return;
      const enl = this.$('#escEnl'); if (enl) { ev.cv = { ...(ev.cv || {}), enlace: enl.value.trim().slice(0, 300) }; }
      const falta = E.evidencia.campos.filter((c) => c.tipo === 'texto' && !M.campoTextoOk(c, ev[c.id]?.t));
      const msg = this.$('#escMsg');
      if (E.id === 'E1' && !M.evaluarCV(this.s.mini.E1?.cv).completo) { msg.innerHTML = `${ic('circle-x')} Antes monta tu CV en el ordenador.`; pitido('mal', this.mudo); return; }
      if (falta.length) { msg.innerHTML = `${ic('circle-x')} Te falta escribir más en: ${esc(falta.map((c) => `${c.etiqueta} (mínimo ${c.min_caracteres} letras)`).join('; '))}.`; pitido('mal', this.mudo); this.energia(-4); return; }
      ev._entregado = Date.now(); if (E.id === 'E1') { const c = M.evaluarCorreo(ev.correo?.t); if (c.problemas.length) this.toast(`${ic('info')} Entregado. Ojo: ${esc(X.CORREO.rechazos[c.problemas[0]])}`, 6000); }
      this.energia(+5); this.guardar(); pitido('ok', this.mudo); this.cerrarModal(); if (E.id !== 'E1') this.toast(`${ic('circle-check')} Entregado.`);
    }, { ancho: true });
    const enl = this.$('#escEnl'); if (enl) enl.addEventListener('change', () => { ev.cv = { ...(ev.cv || {}), enlace: enl.value.trim().slice(0, 300) }; this.guardar(); });
  }
  resumenAuto(e, id) {
    const m = this.s.mini[e] || {};
    if (e === 'E3') return `${Object.keys(m.hallados || {}).length} de ${this.C.escenarios[2].mini.caza.peligros.length} peligros encontrados · ${m.fallos || 0} fallos.`;
    if (id === 'cuadrante') return m.cuadranteOk ? 'Cuadrante correcto: cumple las 3 reglas.' : 'Todavía no está resuelto.';
    if (id === 'factura') return m.facturaOk ? `Error encontrado (IVA). Total correcto: ${fmt(this.C.escenarios[3].mini.factura.total_correcto)} €.` : 'Todavía no está resuelta.';
    if (e === 'E5') { const P = m.pasos || {}; return `${Object.values(P).filter((p) => p.ok).length} de ${this.C.escenarios[4].mini.empresa.pasos.length} pasos aprobados por el inversor.`; }
    return '';
  }
  // --------------------------------------------------------------------------- E2 · empresas ficticias del mapa
  empresa(eid) {
    const e = X.EMPRESAS.find((x) => x.id === eid); const m = this.mi(); m.env = m.env || {};
    const prev = m.env[eid];
    this.modal(`<h2>${ic('building')} ${esc(e.nombre)} <small>· ${esc(e.lugar)}</small></h2><p class="esc-muted">${ic('info')} Empresa inventada para el juego.</p>
      <dl class="esc-dl"><dt>Qué hace</dt><dd>${esc(e.hace)}</dd><dt>Busca</dt><dd>${esc(e.busca)}</dd></dl>
      ${prev ? `<p class="esc-est ${prev.ok ? 'ok' : 'mal'}">${ic(prev.ok ? 'circle-check' : 'circle-x')} ${esc(prev.motivo)}</p>` : ''}
      <div class="esc-acts"><button class="esc-b" data-e="cv">${ic('id-card')} Revisar mi CV</button><button class="esc-b pri" data-e="enviar">${ic('send')} Enviar mi CV y mi correo</button></div>`, (k) => {
      if (k === 'cv') { this.editorCV(); this.alCerrar = () => this.empresa(eid); return; }
      if (k !== 'enviar') return;
      const r = M.postular(this.s.mini.E1?.cv, this.s.evid.E1?.correo?.t, eid); m.env[eid] = r;
      if (r.ok) { m.entrevista = m.entrevista || eid; this.inv('entrevista:' + eid, 'briefcase', `Entrevista en ${e.nombre}`); this.energia(+8); pitido('ok', this.mudo); }
      else { this.energia(-6); pitido('mal', this.mudo); }
      this.guardar(); this.empresa(eid);
    });
  }
  // --------------------------------------------------------------------------- E3 · caza de peligros
  peligro(pid) {
    const C = this.E.mini.caza; const p = C.peligros.find((x) => x.id === pid); const m = this.mi(); m.hallados = m.hallados || {};
    if (m.hallados[pid]) return this.modal(`<h2>${ic('circle-check')} ${esc(p.objeto)}</h2><dl class="esc-dl"><dt>Riesgo</dt><dd>${esc(p.riesgo)}</dd><dt>Señal</dt><dd>${esc(p.senal)}</dd><dt>Medida o EPI</dt><dd>${esc(p.medida)}</dd></dl><div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`);
    const sel = { riesgo: null, senal: null, medida: null };
    const grupo = (k, tit, L) => `<fieldset class="esc-cvb"><legend>${esc(tit)}</legend>${L.map((o, i) => `<button type="button" class="esc-op ${sel[k] === o ? 'on' : ''}" data-e="pel:${k}:${i}">${esc(o)}</button>`).join('')}</fieldset>`;
    const pinta = (msg = '') => `<h2>${ic('triangle-exclamation-point')} ¡Peligro! ${esc(p.objeto)}</h2>${grupo('riesgo', 'Tipo de riesgo', C.opciones_riesgo)}${grupo('senal', 'Señal', C.opciones_senal)}${grupo('medida', 'Medida o EPI', C.opciones_medida)}<p class="esc-msg">${msg}</p><div class="esc-acts"><button class="esc-b pri" data-e="pelok">Comprobar</button></div>`;
    const L = { riesgo: C.opciones_riesgo, senal: C.opciones_senal, medida: C.opciones_medida };
    this.modal(pinta(), (k, v) => {
      if (k === 'pel') { const [g, i] = v.split(':'); sel[g] = L[g][+i]; return this.modal(pinta(), this.accion, { ancho: true }); }
      if (k !== 'pelok') return;
      if (!sel.riesgo || !sel.senal || !sel.medida) return this.modal(pinta(`${ic('info')} Elige una opción de cada grupo.`), this.accion, { ancho: true });
      const r = M.cazaComprobar(p, sel);
      if (!r.ok) { m.fallos = (m.fallos || 0) + 1; this.energia(-8); pitido('mal', this.mudo); this.guardar(); return this.modal(pinta(`${ic('circle-x')} No es correcto. ${esc(r.mal.map((x) => X.PISTAS_PELIGRO[x]).join(' '))}`), this.accion, { ancho: true }); }
      m.hallados[pid] = 1; this.energia(+5); pitido('ok', this.mudo); this.guardar();
      const n = Object.keys(m.hallados).length; this.cerrarModal(); this.pintarSala();
      this.toast(`${ic('circle-check')} Peligro resuelto (${n}/${C.peligros.length}).${n === C.peligros.length ? ' ¡Todos! Escribe tu mejora en el parte.' : ''}`, 4000);
    }, { ancho: true });
  }
  // --------------------------------------------------------------------------- E4 · cuadrante (arrastrar o tocar)
  cuadrante() {
    const D = this.E.mini.cuadrante; const m = this.mi(); const A = m.asign = m.asign || {}; let elegido = null;
    const pinta = (comprobar = false) => {
      const r = M.cuadranteComprobar(D, A); const malas = new Set(r.avisos.map((a) => a.celda).filter(Boolean)); const malP = new Set(r.avisos.map((a) => a.persona).filter(Boolean));
      return `<h2>${ic('calendar')} Cuadrante de la semana</h2>
        <ul class="esc-reglas">${D.reglas.map((g) => `<li class="${r.avisos.some((a) => a.regla === g.id) ? 'mal' : 'ok'}">${ic(r.avisos.some((a) => a.regla === g.id) ? 'circle-x' : 'circle-check')} ${esc(g.texto)}</li>`).join('')}</ul>
        <p class="esc-muted">Arrastra cada persona a un turno, o tócala y luego toca el turno. Toca un nombre del cuadrante para quitarlo.</p>
        <div class="esc-pers">${D.personas.map((p) => `<button type="button" class="esc-chip ${elegido === p ? 'on' : ''} ${malP.has(p) ? 'mal' : ''}" draggable="true" data-p="${esc(p)}" data-e="cpers:${esc(p)}">${ic('user')} ${esc(p)} <small>${r.turnosDe[p]}</small></button>`).join('')}</div>
        <div class="esc-tabla-w"><table class="esc-tabla"><thead><tr><th></th>${D.dias.map((d) => `<th>${esc(d)}</th>`).join('')}</tr></thead><tbody>${D.turnos.map((t) => `<tr><th>${esc(t)}</th>${D.dias.map((d) => { const k = `${d}|${t}`; return `<td class="esc-celda ${malas.has(k) ? 'mal' : ''}" data-celda="${esc(k)}" data-e="ccel:${esc(k)}">${(A[k] || []).map((p) => `<button type="button" class="esc-chip pq" data-e="cquita:${esc(k)}|${esc(p)}">${esc(p)}</button>`).join('')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
        ${comprobar ? (r.ok ? `<p class="esc-est ok">${ic('circle-check')} ¡Cuadrante correcto!</p>` : `<ul class="esc-avisos">${[...r.avisos].sort((a, b) => (a.regla === 'r2') - (b.regla === 'r2')).slice(0, 8).map((a) => `<li>${ic('triangle-exclamation-point')} ${esc(a.texto)}</li>`).join('')}</ul>`) : ''}
        <div class="esc-acts"><button class="esc-b" data-e="cvaciar">${ic('rotate-ccw')} Vaciar</button><button class="esc-b pri" data-e="ccomp">Comprobar</button></div>`;
    };
    const re = (c) => { const box = this.$('#escModal .esc-mcaja'); const sc = box?.scrollTop || 0; this.modal(pinta(c), this.accion, { ancho: true }); this.$('#escModal .esc-mcaja').scrollTop = sc; arrastre(); };
    const poner = (k, p) => { const L = new Set(A[k] || []); L.add(p); A[k] = [...L]; m.cuadranteOk = false; this.guardar(); };
    const arrastre = () => {
      const mo = this.$('#escModal');
      mo.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', b.dataset.p)));
      mo.querySelectorAll('[data-celda]').forEach((c) => { c.addEventListener('dragover', (e) => e.preventDefault()); c.addEventListener('drop', (e) => { e.preventDefault(); const p = e.dataTransfer.getData('text/plain'); if (D.personas.includes(p)) { poner(c.dataset.celda, p); re(false); } }); });
    };
    this.modal(pinta(), (k, v) => {
      if (k === 'cpers') { elegido = elegido === v ? null : v; return re(false); }
      if (k === 'ccel') { if (!elegido) return this.toast('Primero toca una persona.'); poner(v, elegido); return re(false); }
      if (k === 'cquita') { const [d, t, p] = v.split('|'); const kk = `${d}|${t}`; A[kk] = (A[kk] || []).filter((x) => x !== p); m.cuadranteOk = false; this.guardar(); return re(false); }
      if (k === 'cvaciar') { for (const kk of Object.keys(A)) delete A[kk]; m.cuadranteOk = false; this.guardar(); return re(false); }
      if (k === 'ccomp') { const r = M.cuadranteComprobar(D, A); m.cuadranteOk = r.ok; if (r.ok) { this.inv('cuadrante', 'calendar', 'Cuadrante correcto'); this.energia(+6); pitido('ok', this.mudo); } else { this.energia(-6); pitido('mal', this.mudo); } this.guardar(); return re(true); }
    }, { ancho: true });
    arrastre();
  }
  // --------------------------------------------------------------------------- E4 · factura con trampa
  factura() {
    const F = this.E.mini.factura; const m = this.mi(); let msg = '';
    const pinta = () => `<h2>${ic('receipt')} Factura de ${esc(F.proveedor)}</h2><p class="esc-muted">Toca la línea que está mal.</p>
      <table class="esc-fact"><tbody>${F.lineas.map((l) => `<tr class="${m.facLinea && l.id === F.linea_erronea ? 'mal' : ''} ${['base', 'total'].includes(l.id) ? 'tot' : ''}" data-e="fl:${esc(l.id)}" tabindex="0" role="button"><td>${esc(l.concepto)}</td><td>${l.cantidad != null ? l.cantidad + ' × ' + fmt(l.precio) + ' €' : ''}</td><td class="n">${fmt(l.importe)} €</td></tr>`).join('')}</tbody></table>
      ${m.facLinea ? `<label class="esc-lab" for="escTot">¿Cuál es el TOTAL correcto?</label><input id="escTot" inputmode="decimal" autocomplete="off" data-e="nada" value="${esc(m.facTotal || '')}" placeholder="0,00"><p class="esc-muted">Escribe el número con coma, por ejemplo 123,45.</p>` : ''}
      <p class="esc-msg">${msg}</p>${m.facturaOk ? `<p class="esc-est ok">${ic('circle-check')} ${esc(F.explicacion)}</p>` : ''}
      <div class="esc-acts">${m.facLinea && !m.facturaOk ? `<button class="esc-b pri" data-e="ftot">Comprobar el total</button>` : `<button class="esc-b pri" data-e="cerrar">Cerrar</button>`}</div>`;
    const bloquearPegar = () => { const t = this.$('#escTot'); if (t) { t.addEventListener('paste', (e) => { e.preventDefault(); this.toast(X.TEXTOS.pegar); }); t.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.accion('ftot'); } }); } };
    this.modal(pinta(), (k, v) => {
      if (k === 'fl') { if (m.facturaOk) return; if (M.facturaLineaOk(F, v)) { m.facLinea = 1; msg = `${ic('circle-check')} ¡Esa es! Ahora calcula el total bien.`; pitido('ok', this.mudo); } else { m.facFallos = (m.facFallos || 0) + 1; msg = `${ic('circle-x')} ${esc(X.FACTURA_MAL)}`; this.energia(-5); pitido('mal', this.mudo); } this.guardar(); this.modal(pinta(), this.accion, { ancho: true }); bloquearPegar(); return; }
      if (k === 'ftot') { const val = this.$('#escTot')?.value || ''; m.facTotal = val.slice(0, 20);
        if (M.facturaTotalOk(F, val)) { m.facturaOk = true; msg = ''; this.inv('factura', 'receipt', 'Factura revisada'); this.energia(+6); pitido('ok', this.mudo); }
        else { m.facFallos = (m.facFallos || 0) + 1; msg = `${ic('circle-x')} Ese total no es correcto. Base imponible + 21 % de IVA.`; this.energia(-5); pitido('mal', this.mudo); }
        this.guardar(); this.modal(pinta(), this.accion, { ancho: true }); bloquearPegar(); }
    }, { ancho: true });
    bloquearPegar();
  }
  // --------------------------------------------------------------------------- E5 · el inversor revisa cada paso
  inversor() {
    const pasos = this.E.mini.empresa.pasos; const m = this.mi(); m.pasos = m.pasos || {};
    const i = pasos.findIndex((p) => !m.pasos[p.id]?.ok); const p = pasos[i];
    if (!p) return this.modal(`<h2>${ic('briefcase')} El inversor</h2><p class="esc-big">¡Tu empresa está lista! Llama al guardián para la inauguración.</p>${this.fichaEmpresa()}<div class="esc-acts"><button class="esc-b pri" data-e="cerrar">Vale</button></div>`, null, { ancho: true });
    const d = m.pasos[p.id] = m.pasos[p.id] || {}; const cid = 'inv_' + p.id; const ev = this.ev(); let msg = '';
    const pinta = () => `<h2>${ic('briefcase')} Paso ${i + 1} de ${pasos.length}: ${esc(p.etiqueta)}</h2><p class="esc-muted">${ic('armchair')} Si el inversor lo aprueba: ${esc(p.mueble)}.</p>
      ${p.tipo === 'texto_y_archivo' ? `<label class="esc-lab" for="escC_${cid}">Nombre de tu empresa</label><input id="escC_${cid}" data-campo="${cid}" autocomplete="off" maxlength="40" value="${esc(ev[cid]?.t || '')}">
        <div class="esc-lab">Elige tu logo</div><div class="esc-logos">${X.LOGOS.map((l) => `<button type="button" class="esc-op ${d.logo === l ? 'on' : ''}" data-e="logo:${l}" aria-label="Logo ${l}">${ic(l)}</button>`).join('')}</div>`
        : `${p.tipo === 'eleccion_y_texto' ? `<div class="esc-logos">${p.opciones.map((o) => `<button type="button" class="esc-op ${d.eleccion === o ? 'on' : ''}" data-e="elige:${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}${this.campo(cid, p.etiqueta, p.min_caracteres || 0, { filas: 5 })}`}
      <p class="esc-msg">${msg}</p><div class="esc-acts"><button class="esc-b pri" data-e="invok">${ic('send')} Presentar al inversor</button></div>`;
    const re = () => { this.modal(pinta(), this.accion, { ancho: true }); };
    this.modal(pinta(), (k, v) => {
      if (k === 'logo') { d.logo = v; this.guardar(); return re(); }
      if (k === 'elige') { d.eleccion = v; this.guardar(); return re(); }
      if (k !== 'invok') return;
      const r = M.inversor(p, { texto: ev[cid]?.t || this.$('#escC_' + cid)?.value || '', logo: d.logo, eleccion: d.eleccion });
      if (!r.ok) { msg = `${ic('circle-x')} Inversor: «${esc(r.msg)}»`; this.energia(-5); pitido('mal', this.mudo); this.guardar(); return re(); }
      d.ok = true; this.energia(+6); pitido('ok', this.mudo); this.guardar(); this.cerrarModal(); this.pintarSala();
      this.toast(`${ic('armchair')} ${esc(r.msg)} Nuevo en tu local: ${esc(p.mueble)}.`, 4500);
    }, { ancho: true });
  }
  fichaEmpresa(s = this.s) {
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
      : !ll ? `<p class="esc-big">${esc(X.TEXTOS.guardian)}</p><div class="esc-acts"><button class="esc-b pri" data-e="llamar">${ic('bell')} Llamar al guardián</button></div>`
      : `<p class="esc-est esp">${ic('bell')} ${esc(X.TEXTOS.esperando)} Enséñale lo que has hecho y contesta a su pregunta.</p>${pinHTML}<p class="esc-msg" id="escMsg">${msg}</p><div class="esc-acts"><button class="esc-b" data-e="nollamar">Cancelar la llamada</button><button class="esc-b pri" data-e="pin">${ic('key')} Abrir</button></div>`;
    this.modal(`<h2>${ic('shield-check')} El guardián</h2>${cuerpo}`, (k) => this.accionGuardian(k));
    const p = this.$('#escPin'); if (p) { p.addEventListener('paste', (e) => e.preventDefault()); p.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.accionGuardian('pin'); } }); }
  }
  async accionGuardian(k) {
    const E = this.E;
    if (k === 'abrirprof') { this.abiertas.add(E.id); localStorage.setItem(this.clave + ':puertas', JSON.stringify([...this.abiertas])); return this.abierta(E.id); }
    if (k === 'llamar') { const ms = Date.now(); this.s.llamada = { esc: E.id, ms }; this.s.log.ultLlamada = { ...(this.s.log.ultLlamada || {}), [E.id]: ms }; this.guardar(); clearTimeout(this.tGuardar); this.fb?.guardar(this.s).catch(() => {}); pitido('aviso', this.mudo); this.vigilarPuertas(); this.pintarLado(); return this.guardian(); }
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
    this.abiertas.add(id); if (this.s.llamada?.esc === id) this.s.llamada = null; this.guardar(); clearInterval(this.tPuertas);
    pitido('puerta', this.mudo); this.inv('llave:' + id, 'key', `Llave de «${this.C.escenarios[M.ESCENAS.indexOf(id)].titulo}»`);
    this.pintar();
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
  resumen() {
    const L = [`${this.C.actividad}`];
    for (const E of this.C.escenarios) {
      L.push('', `${E.id}. ${E.titulo} · ${this.abiertas.has(E.id) ? 'superada' : 'sin terminar'}`);
      for (const c of E.evidencia.campos) {
        if (c.tipo === 'texto') L.push(`- ${c.etiqueta}: ${this.s.evid[E.id]?.[c.id]?.t || '(vacío)'}`);
        else if (c.tipo === 'archivo_o_enlace') L.push(`- CV: ${X.CV_BLOQUES.map((b) => { const v = this.s.mini.E1?.cv?.[b.id]; const ids = Array.isArray(v) ? v : v ? [v] : []; return `${b.titulo}: ${ids.map((i) => b.opciones.find((o) => o.id === i)?.texto).join('; ') || '-'}`; }).join(' · ')}${this.s.evid.E1?.cv?.enlace ? ' · Enlace: ' + this.s.evid.E1.cv.enlace : ''}`);
        else L.push(`- ${c.etiqueta}: ${this.resumenAuto(E.id, c.id)}`);
      }
      if (E.id === 'E5') for (const p of E.mini.empresa.pasos) { const d = this.s.mini.E5?.pasos?.[p.id] || {}; L.push(`- ${p.etiqueta}: ${d.eleccion ? d.eleccion + '. ' : ''}${this.s.evid.E5?.['inv_' + p.id]?.t || '(vacío)'}`); }
    }
    return L.join('\n');
  }
  fin() {
    const a = this.opts.asignacion?.();
    this.modal(`<h2>${ic('trophy')} ¡Has sobrevivido a la vida real!</h2><p class="esc-big">${esc(X.TEXTOS.fin)}</p>${this.fichaEmpresa()}
      ${a ? `<p class="esc-muted">Tu profesor lo ha puesto como tarea: entrégalo para que te lo corrija.</p>` : ''}<p class="esc-msg" id="escMsg"></p>
      <div class="esc-acts"><button class="esc-b" data-e="imprimir">${ic('printer')} Imprimir o guardar en PDF</button>${a ? `<button class="esc-b pri" data-e="entregarT">${ic('send')} Entregar al cuaderno</button>` : `<button class="esc-b pri" data-e="cerrar">Cerrar</button>`}</div>`, async (k) => {
      if (k === 'imprimir') return imprimirTexto(this.resumen());
      if (k === 'entregarT') { const msg = this.$('#escMsg'); try { await this.opts.entregar(a.itemId, this.resumen()); msg.innerHTML = `${ic('circle-check')} Entregado.`; } catch (e) { msg.innerHTML = `${ic('circle-x')} No se ha podido entregar. Prueba otra vez.`; } }
    }, { ancho: true });
  }
}
