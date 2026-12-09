// «Práctica de examen» de vivienda: los mismos montajes de la Evaluación (ve1, ve2, ve3), con ayuda o sin ella, para
// ensayar antes de la prueba real. NO es la prueba: no se envía, no cuenta para la nota, no gasta el intento y no
// escribe nada de la Evaluación (ni evres:…, ni entregas v7/v8/v9, ni el registro v6). Tampoco tiene parte autónoma.
// Lo único que guarda, solo en este navegador y por usuario, va con su propia clave: «pe:ayuda» (con/sin ayuda),
// «pe:ok:<modo>» (montaje comprobado bien) y el borrador del montaje («pr:m:pe-…», con modo propio «pe-ve1-0»).
import { EVALS_VIV, evalVivDe, modeloExamen, corregirMontaje, practicaDeMontaje } from './evaluacion.js';
import { sanear, varianteMarcas } from './modelo.js';
import { conReserva, comprobarPractica } from './practicas.js';
import { planoSVG } from './proyectos.js';
import { ic } from '../ui/iconos.js';
import { leeViv, guardaViv } from './almacen.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lee = leeViv;
const guarda = guardaViv;
const fNota = (n) => (n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ','));
export const modoPE = (ev, k) => 'pe-' + ev.id + '-' + k;
export const conAyudaPE = () => lee('pe:ayuda') !== false;

const M = {
  // portada: un bloque por nivel, con sus montajes
  peHomeHTML() {
    return `<section class="vv-prs vv-pe" id="vvPracticaExamen"><h2>Práctica de examen <small>los mismos montajes que la Evaluación</small></h2>
      <p class="cx-ev-intro">Ensaya <b>antes de la prueba real</b>: son los mismos montajes de la Evaluación de vivienda, pero aquí puedes hacerlos <b>con ayuda</b> (pasos, pistas y «Hazlo por mí») o <b>sin ayuda</b> (solo el enunciado, como en el examen) y comprobar tu montaje las veces que quieras.</p>
      <p class="vv-pe-nota">${ic('shield-check')} <span><b>No cuenta para la nota</b> ni gasta tu intento: no se envía nada a tu profesor y la Evaluación real queda como está.</span></p>
      <div class="cx-cards vv-prcards vv-pecards">${EVALS_VIV.map((e) => {
        const hechos = e.montajes.filter((_, k) => lee('pe:ok:' + modoPE(e, k))).length;
        return `<div class="cx-card vv-evc vv-pec"><div class="cx-card-h"><span class="cx-num">N${e.nivel}</span><span class="cx-ic">${ic('flask-conical')}</span>${hechos ? `<span class="cx-badge ok">${ic('check')} ${hechos}/${e.montajes.length} bien</span>` : ''}</div>
        <h3>Nivel ${e.nivel} · ${esc(e.title)}</h3><div class="cx-sub">${esc(e.sub)}</div>
        <ul class="vv-pelist">${e.montajes.map((mt, k) => `<li><a href="#eee/vivienda/pe-${e.id}-${k}">${ic(lee('pe:ok:' + modoPE(e, k)) ? 'circle-check' : 'play')} <span>Montaje ${k + 1} · ${esc(practicaDeMontaje(mt).title)}</span></a></li>`).join('')}</ul>
        <div class="cx-meta"><span>${e.montajes.length} montajes</span><span>${ic('clock')} ${esc(e.duration)} en el examen</span></div></div>`; }).join('')}</div></section>`;
  },
  rutaPE(v) {
    const m = /^pe-(ve\d)-(\d)$/.exec(v || ''); const ev = m && evalVivDe(m[1]); if (!ev) return null; const k = +m[2]; if (k >= ev.montajes.length) return null;
    return { pe: { ev, k, mt: ev.montajes[k] }, Pr: practicaDeMontaje(ev.montajes[k]), auto: !conAyudaPE() };
  },
  abrirPE(pe) {
    const { ev, k, mt } = pe; const Pr = practicaDeMontaje(mt); const modo = modoPE(ev, k); const mismo = this.kind === 'practica' && this.modo === modo; const ayuda = conAyudaPE();
    varianteMarcas(true);
    this.pr = Pr; this.prAuto = !ayuda; this.prEval = null; this.pe = pe; this.kind = 'practica'; this.modo = modo; this.proy = null; this.rev = null; this.ro = false;
    const root = this.$('.vv'); root.dataset.modo = 'practica'; ['es-casa', 'es-taller', 'es-montaje', 'es-proy'].forEach((c) => root.classList.remove(c));
    this.$('#vvTitulo').innerHTML = `<span class="vv-pn">N${ev.nivel}</span><span>Práctica de examen · ${esc(ev.title)} · montaje ${k + 1}</span>`;
    this.crumbs(); this.initScene(); this.vistaActiva = 'tablero'; this.activarControles(); this.stepbar(); this.strip();
    if (!mismo) {
      this.red = false; this.test = false; this.res = null; this.chk = null; this.prchk = null; this.sel = null; this.undoS = []; this.redoS = []; this.multi.a = this.multi.b = null; this.tool = 'mover'; this.tapas = false; this._prOrden = null; this.prAviso = null;
      this.m = sanear(conReserva(Pr, lee('pr:m:' + modo) || modeloExamen(mt))); this.prAcc = lee('pr:acc:' + modo) || {}; this.tab = ayuda ? 'guia' : 'enunciado'; this._dimKey = null;
    }
    this.cambio(false); this.vista(); this.resume();
  },
  // montaje de partida de esta práctica (el mismo que el del examen)
  mtActual() { return this.pe?.mt || (this.prEval ? this.prEval.ev.montajes[this.prEval.k] : null); },
  peBarHTML() {
    const { ev, k } = this.pe; const ay = !this.prAuto;
    return `<div class="vv-pebar"><p class="vv-pe-nota">${ic('shield-check')} <span><b>Práctica de examen</b> · Nivel ${ev.nivel} · montaje ${k + 1}. No cuenta para la nota ni gasta tu intento.</span></p>
      <div class="vv-pesw" role="group" aria-label="Ayuda"><button type="button" data-pr="peayuda" aria-pressed="${ay}" class="${ay ? 'on' : ''}">${ic('life-buoy')} Con ayuda</button><button type="button" data-pr="pesin" aria-pressed="${!ay}" class="${!ay ? 'on' : ''}">${ic('target')} Sin ayuda</button></div>
      <nav class="vv-evk" aria-label="Montajes de la práctica">${ev.montajes.map((m, i) => `<a href="#eee/vivienda/pe-${ev.id}-${i}" class="vv-btn small ${i === k ? 'primary' : ''}" aria-current="${i === k}">${i + 1} · ${esc(practicaDeMontaje(m).title)}</a>`).join('')}</nav></div>`;
  },
  peEnunciadoHTML() {
    const { mt } = this.pe; const Pr = this.pr;
    return `<h4>Enunciado del examen</h4><p class="vv-printro">${mt.enunciado}</p><div class="vv-prcirc">${ic('zap')} ${esc(Pr.circuito)}</div>
      <details open><summary>${ic('drafting-compass')} Plano de piezas</summary><div class="vv-plano">${planoSVG(mt.averia ? modeloExamen(mt) : conReserva(Pr, modeloExamen(mt)))}</div></details>`;
  },
  peSinAyudaHTML() {
    const Pr = this.pr;
    return `<div class="cx-panel vv-cxguia vv-pesin">${this.cabeceraPrHTML(Pr, ' · sin ayuda')}
      <p class="vv-small">Como en el examen: sin pasos ni pistas. Monta y pulsa <b>Comprobar mi montaje</b>.</p>${this.peEnunciadoHTML()}${this.peResultadoHTML(Pr, true)}</div>`;
  },
  peResultadoHTML(Pr, listo) {
    const R = this.prchk; const sin = !!this.prAuto; const { ev, k, mt } = this.pe; const ok = !!lee('pe:ok:' + this.modo);
    let h = `<div class="vv-fila"><button class="vv-btn primary" data-pr="comprobar" ${listo ? '' : 'disabled'}>${ic('clipboard-check')} Comprobar ${sin ? 'mi montaje' : 'la práctica'}</button><button class="vv-btn small" data-pr="reiniciar">${ic('rotate-ccw')} Empezar de nuevo</button></div>`;
    if (!listo) h += '<p class="vv-small">Completa los pasos en orden: cada uno se pone en verde solo cuando el montaje lo cumple.</p>';
    if (R) {
      const malos = R.items.filter((i) => !i.ok); const c = corregirMontaje(mt, this.m, { realista: this.realista });
      h += `<div class="vv-check ${R.ok ? 'ok' : 'ko'}"><div class="vv-ch">${R.ok ? `${ic('circle-check')} ¡Funciona y cumple el REBT!` : `${ic('circle-x')} ${malos.length} cosa${malos.length > 1 ? 's' : ''} por corregir`}</div>
        <p class="vv-small">Nota orientativa de este montaje: <b>${fNota(c.score * 10)}</b> / 10 <span>(es solo un ensayo: no se guarda)</span></p>`;
      if (sin) h += R.ok ? '' : `<details class="vv-pe-ver"><summary>${ic('lightbulb')} Ver qué falla (ayuda)</summary><ul>${malos.slice(0, 8).map((i) => `<li class="ko">${esc(i.t)}</li>`).join('')}</ul></details>`;
      else h += `<ul>${R.items.filter((i) => (!R.ok ? !i.ok : true)).slice(0, 8).map((i) => `<li class="${i.ok ? 'ok' : 'ko'}">${esc(i.t)}</li>`).join('')}</ul>${!R.ok && R.pistas?.length ? `<div class="vv-pistas"><b>Pistas:</b><ul>${R.pistas.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}`;
      h += '</div>';
    }
    if (ok) h += `<p class="vv-okline">${ic('check')} Este montaje ya te ha salido bien.</p>`;
    const sig = ev.montajes[k + 1];
    h += `<div class="vv-fila vv-navfin"><a class="vv-btn small" href="#eee/vivienda/practica-examen">${ic('arrow-left')} Volver a la práctica de examen</a>${sig ? `<a class="vv-btn primary" href="#eee/vivienda/pe-${ev.id}-${k + 1}">${ic('arrow-right')} Siguiente montaje</a>` : ''}</div>`;
    return h;
  },
  peLado() {
    const S = this.$('#vvSide'); const Pr = this.pr; const ay = !this.prAuto;
    const T = ay ? [['guia', 'Guía'], ['esquema', 'Esquema'], ['norma', 'REBT']] : [['enunciado', 'Enunciado'], ['norma', 'REBT']];
    if (!T.some(([k]) => k === this.tab)) this.tab = T[0][0];
    const cuerpo = this.tab === 'esquema' ? this.esquemaPrHTML(Pr) : this.tab === 'norma' ? this.normaPrHTML(Pr) : ay ? `<div class="cx-panel vv-cxguia vv-pe-enun">${this.peEnunciadoHTML()}</div>${this.guiaPrHTML(Pr)}` : this.peSinAyudaHTML();
    S.innerHTML = `${this.inspectorHTML()}${this.simHTML()}<nav class="vv-tabs">${T.map(([k, n]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="vv-tab vv-prtab">${this.peBarHTML()}${cuerpo}</div>`;
  },
  comprobarPE() {
    const Pr = this.pr; const R = comprobarPractica(Pr, this.m, { realista: this.realista }); this.prchk = R;
    const malos = new Set(), tubos = new Set(); for (const i of R.items) if (!i.ok) { (i.cables || []).forEach((c) => malos.add(c)); (i.tubos || []).forEach((t) => tubos.add(t)); }
    this.chk = this.prAuto && !R.ok ? null : { ok: R.ok, items: R.items, cables: malos, tubos };
    if (R.ok) { guarda('pe:ok:' + this.modo, true); this.toast('Montaje correcto. Es una práctica: no cuenta para la nota.', 3500); }
    this.construir(); this.lado(); return R;
  },
  // «Con ayuda / Sin ayuda» y el resto de botones propios de la práctica
  onClickPE(v) {
    if (v === 'peayuda' || v === 'pesin') {
      const sin = v === 'pesin'; if (this.prAuto === sin) return true;
      this.prAuto = sin; guarda('pe:ayuda', !sin); this.tab = sin ? 'enunciado' : 'guia'; this.prchk = null; this.chk = null; this._prOrden = null; this.prAviso = null;
      this.cambio(false); this.construir(); this.lado(); this.toast(sin ? 'Sin ayuda: solo el enunciado, como en el examen.' : 'Con ayuda: pasos, pistas y «Hazlo por mí».', 2500); return true;
    }
    if (v === 'hazlo' && this.prAuto) return true;
    return false;
  },
};
export function instalarPExamen(C) { Object.assign(C.prototype, M); }
