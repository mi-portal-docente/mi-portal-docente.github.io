// Pantalla final «Mi historia» (H1–H6) del alumno. Se abre al terminar el E5 (gancho en juego.js → fin()).
// Textos en evid.E5.fin_* (con el bloqueo de pegar de juego.js) y el resto en mini.final. La actividad termina
// cuando el guardián abre la puerta «H» (PIN o panel), igual que las demás.
import { ic } from '../../ui/iconos.js';
import * as FM from './modelo.js';
import { informeCuerpo, documentoInforme, abrirInforme } from './informe.js';
import { ponerCSSFinal } from './estilo.js';
import { esc } from './dibujos.js';
import { noSuperadas as noSuperadasI2 } from './e5.js';

// ---------------------------------------------------------------- marcas de tiempo (aditivas: no cambian nada de lo guardado)
const suma = (o, k) => ({ ...(o || {}), [k]: (+o?.[k] || 0) + 1 });
export function anotarPuerta(s, id) { s.log = s.log || {}; if (!s.log.puertas?.[id]) s.log.puertas = { ...(s.log.puertas || {}), [id]: Date.now() }; }
export function anotarLlamada(s, id) { s.log = s.log || {}; s.log.llamN = suma(s.log.llamN, id); }
export function anotarRepetir(s, id) { s.log = s.log || {}; s.log.repN = suma(s.log.repN, id); }

const N = 8; // 0 camino · 1-5 escenas · 6 conclusión · 7 informe y guardián
const ICO = { E1: 'bed-double', E2: 'map', E3: 'hard-hat', E4: 'calendar', E5: 'rocket' };
const fin = (s) => (s.mini.final = s.mini.final || {});

export async function abrirHistoria(J, pag) {
  ponerCSSFinal();
  const s = J.s; const F = fin(s); const FB = J.fb ? J.P?.escapeFinal : null;
  if (FB && !J._finFechas) { try { J._finFechas = await FB.fechasPuertas(); } catch (e) { J._finFechas = {}; } }
  const fechas = () => ({ ...(J._finFechas || {}) });
  const validada = () => !!(F.validada || J._finFechas?.H);
  if (validada() && !F.validada) { F.validada = J._finFechas.H; J.guardar(); }
  let k = pag ?? (validada() ? 7 : F.pag ?? 0); let msg = '';
  const nosup = () => noSuperadasI2(J.abiertas, window.PORTAL_SESION?.apartados, window.PORTAL_SESION?.numero); // I2: escenas saltadas por el profesor
  const rev = () => FM.revisarHistoria(s);
  const pagOk = (i, r = rev()) => (i === 0 ? true : i <= 5 ? r.frasesOk[FM.ESC[i - 1]] && r.estrellas[FM.ESC[i - 1]] > 0 : i === 6 ? r.concl.ok : r.ok && r.informe);
  const puntos = (r) => `<div class="fin-hpuntos">${Array.from({ length: N }, (_, i) => `<button type="button" class="${i === k ? 'on' : pagOk(i, r) && i ? 'ok' : ''}" data-e="hir:${i}" aria-label="${i === 0 ? 'Tu camino' : i <= 5 ? FM.TITULOS[FM.ESC[i - 1]] : i === 6 ? 'Conclusión' : 'Informe'}">${i === 0 ? ic('clock') : i === 7 ? ic('file-text') : pagOk(i, r) && i !== k ? ic('check') : i}</button>`).join('<i></i>')}</div>`;
  const nav = (sig = 'Siguiente') => `<p class="esc-msg" id="finMsg">${msg}</p><div class="esc-acts">${k > 0 ? `<button class="esc-b" data-e="hatras">${ic('chevron-left')} Atrás</button>` : ''}<button class="esc-b pri" data-e="hsig">${sig} ${ic('chevron-right')}</button></div>`;
  const repH = () => { const r = J.prof_doc?.repetir?.H; return r && !validada() && s.llamada?.esc !== 'H' ? `<p class="esc-est mal">${ic('rotate-ccw')} El guardián dice: repite. «${esc(r.txt)}»</p>` : ''; };

  const pinta = () => {
    const r = rev(); F.pag = k; let cuerpo;
    if (k === 0) {
      const LT = FM.lineaTiempo(s, { fechas: fechas(), abiertas: [...J.abiertas, ...(validada() ? ['H'] : [])], repetir: J.prof_doc?.repetir || {}, noSuperadas: nosup(), C: J.C });
      cuerpo = `<h2>${ic('trophy')} Mi historia</h2><p class="esc-big">Has llegado al final. Ahora cuenta tu camino.</p>
        <ol class="esc-reto"><li>${ic('pen-line')} 1 frase por escena y tus estrellas</li><li>${ic('lightbulb')} Tu conclusión</li><li>${ic('file-text')} Tu informe en PDF y el guardián</li></ol>
        <h3>${ic('clock')} Tu camino</h3><ol class="fin-lt">${LT.map((x) => `<li class="${x.estado}"><b>${esc(x.titulo)}</b><span>${FM.fechaCorta(x.fecha)} · ${x.estado === 'hecho' ? 'superada' : x.estado === 'nosup' ? 'no superada' : 'pendiente'}${x.repite ? ` · repetiste ${x.repite}` : ''}${x.detalle ? ' · ' + esc(x.detalle) : ''}</span></li>`).join('')}</ol>${nav('Empezar')}`;
    } else if (k <= 5) {
      const e = FM.ESC[k - 1]; const n = r.estrellas[e];
      cuerpo = `<div class="fin-escq">${ic(ICO[e])}<div><b>${e} · ${esc(FM.TITULOS[e])}</b><br><small>Qué tenías que hacer, cómo lo hiciste y qué te costó más.</small></div></div>
        ${J.campo(FM.idFrase(e), 'Escríbelo con tus palabras', 0, { escena: 'E5', filas: 4, regla: FM.REGLA_FRASE, pista: 'Ejemplo de cómo empezar: «Tenía que… Lo hice… Lo que más me costó fue…»' })}
        <div class="esc-lab">${ic('star')} ¿Cómo te salió?</div><div class="fin-estr" role="radiogroup" aria-label="Estrellas de ${esc(FM.TITULOS[e])}">${[1, 2, 3, 4, 5].map((x) => `<button type="button" role="radio" aria-checked="${x === n}" aria-label="${x} ${x === 1 ? 'estrella' : 'estrellas'}" class="${x <= n ? 'on' : ''}" data-e="hestr:${e}:${x}">${ic('star')}</button>`).join('')}</div>${nav()}`;
    } else if (k === 6) {
      cuerpo = `<div class="fin-escq">${ic('lightbulb')}<div><b>Tu conclusión</b><br><small>Mínimo 4 líneas: qué has aprendido sobre buscar trabajo, trabajar seguro y crear una empresa.</small></div></div>
        ${J.campo(FM.ID_CONCL, 'Lo que he aprendido', 0, { escena: 'E5', filas: 8, regla: FM.REGLA_CONCLUSION })}${nav()}`;
    } else {
      const ll = s.llamada?.esc === 'H'; const a = J.opts.asignacion?.();
      const guard = validada() ? `<div class="fin-fin"><div class="fin-trofeo">${ic('trophy')}</div><h2>¡Actividad terminada!</h2><p class="esc-big">El guardián ha validado tu historia. Enhorabuena.</p></div>`
        : !r.ok ? `<p class="esc-est mal">${ic('info')} Te falta:</p><ul class="esc-reto">${r.faltan.map((t) => `<li>${ic('square')} ${esc(t)}</li>`).join('')}</ul>`
        : !r.informe ? `<p class="esc-big">${ic('file-text')} Genera tu informe. Después llama al guardián.</p>`
        : J.prof ? `<div class="esc-acts"><button class="esc-b pri" data-e="habrirprof">${ic('door-open')} Validar (profesor)</button></div>`
        : !J.fb || J.sinReglas ? `<p class="esc-big">${esc('El guardián solo valida en clase. Tu historia está guardada.')}</p>`
        : !ll ? `${repH()}<p class="esc-big">${ic('shield-check')} Enseña tu historia al guardián para terminar.</p><div class="esc-acts"><button class="esc-b pri" data-e="hllamar">${ic('bell')} Llamar al guardián</button></div>`
        : `<p class="esc-est esp">${ic('bell')} El guardián viene. Enséñale tu informe.</p><label class="esc-lab" for="finPin">PIN del guardián</label><input id="finPin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" data-e="nada" placeholder="••••"><p class="esc-muted">Solo lo escribe tu profesor.</p><div class="esc-acts"><button class="esc-b" data-e="hnollamar">Cancelar la llamada</button><button class="esc-b pri" data-e="hpin">${ic('key')} Validar</button></div>`;
      cuerpo = `<h2>${ic('file-text')} Tu informe</h2>
        <div class="esc-acts"><button class="esc-b ${r.ok && !r.informe ? 'pri' : ''}" data-e="hinforme" ${r.ok ? '' : 'aria-disabled="true"'}>${ic('printer')} Generar mi informe (PDF)</button>${a ? `<button class="esc-b" data-e="hentregar">${ic('send')} Entregar al cuaderno</button>` : ''}</div>
        ${F.informe?.ms ? `<p class="esc-est ok">${ic('circle-check')} Informe generado: ${FM.fechaCorta(F.informe.ms)}. En la ventana de imprimir elige «Guardar como PDF».</p>` : ''}
        <h3>${ic('shield-check')} Guardián</h3>${guard}<p class="esc-msg" id="finMsg">${msg}</p>
        <div class="esc-acts"><button class="esc-b" data-e="hatras">${ic('chevron-left')} Atrás</button></div>`;
    }
    return `<div class="fin-h">${puntos(r)}${cuerpo}</div>`;
  };
  const re = () => { J.modal(pinta(), accion, { ancho: true }); msg = ''; const p = J.$('#finPin'); if (p) { p.addEventListener('paste', (e) => e.preventDefault()); p.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); accion('hpin'); } }); } };
  const vigilar = () => {
    clearInterval(J._finT); if (!FB || validada()) return;
    J._finT = setInterval(async () => {
      if (J.muerto || s.llamada?.esc !== 'H') return clearInterval(J._finT);
      const f = await FB.fechasPuertas().catch(() => ({})); if (f.H) { J._finFechas = f; validar(f.H); }
    }, 4000);
  };
  const validar = (ms) => {
    clearInterval(J._finT); F.validada = ms || Date.now(); anotarPuerta(s, 'H'); if (s.llamada?.esc === 'H') s.llamada = null; J.guardar();
    J.inv('llave:H', 'trophy', 'Mi historia validada por el guardián'); k = 7; re();
  };
  async function accion(c, v) {
    if (c === 'hir') { k = Math.max(0, Math.min(N - 1, +v)); return re(); }
    if (c === 'hatras') { k = Math.max(0, k - 1); return re(); }
    if (c === 'hsig') {
      const r = rev();
      if (!pagOk(k, r) && k > 0) {
        const e = FM.ESC[k - 1]; const falta = k <= 5 ? (!r.frasesOk[e] ? 'Termina tu frase: mira lo que falta en naranja.' : 'Elige tus estrellas.') : 'Termina tu conclusión: mira lo que falta en naranja.';
        msg = `${ic('circle-x')} ${falta}`; return re();
      }
      k = Math.min(N - 1, k + 1); return re();
    }
    if (c === 'hestr') { const [e, n] = v.split(':'); F.estrellas = { ...(F.estrellas || {}), [e]: Math.max(1, Math.min(5, +n)) }; J.guardar(); return re(); }
    if (c === 'hinforme') {
      const r = rev(); if (!r.ok) { msg = `${ic('info')} Antes termina lo que falta.`; return re(); }
      F.informe = { ms: Date.now(), n: (F.informe?.n || 0) + 1 }; J.guardar();
      const html = documentoInforme(informeCuerpo({ s, C: J.C, n: s.numero || J.P?.alId?.()?.split('_').pop(), fechas: fechas(), abiertas: [...J.abiertas, ...(validada() ? ['H'] : [])], repetir: J.prof_doc?.repetir || {}, noSuperadas: nosup() }), 'Mi historia · Rumbo al empleo');
      J._finUltimoInforme = html; abrirInforme(html); return re();
    }
    if (c === 'hentregar') {
      const a = J.opts.asignacion?.(); if (!a) return;
      const ev = s.evid.E5 || {}; const txt = `${J.resumen()}\n\nMI HISTORIA\n${FM.ESC.map((e) => `- ${FM.TITULOS[e]} (${F.estrellas?.[e] || 0}/5): ${ev[FM.idFrase(e)]?.t || ''}`).join('\n')}\n\nConclusión: ${ev[FM.ID_CONCL]?.t || ''}`;
      try { await J.opts.entregar(a.itemId, txt); msg = `${ic('circle-check')} Entregado.`; } catch (e) { msg = `${ic('circle-x')} No se ha podido entregar. Prueba otra vez.`; }
      return re();
    }
    if (c === 'habrirprof') return validar(Date.now());
    if (c === 'hllamar') {
      const ms = Date.now(); s.llamada = { esc: 'H', ms }; anotarLlamada(s, 'H'); J.guardar(); clearTimeout(J.tGuardar);
      try { await J.fb?.guardar(s); } catch (e) { /* sin red: se guarda en este navegador */ }
      if (J.fb?.hSinReglas) { s.llamada = null; J.guardar(); msg = `${ic('info')} El guardián todavía no puede validar desde la web. Tu historia y tu informe están guardados: enséñaselos al profesor.`; return re(); }
      vigilar(); J.pintarLado?.(); return re();
    }
    if (c === 'hnollamar') { s.llamada = null; J.guardar(); clearInterval(J._finT); return re(); }
    if (c === 'hpin') {
      const pin = J.$('#finPin')?.value || ''; if (!/^[0-9]{4,8}$/.test(pin)) { msg = `${ic('circle-x')} El PIN tiene de 4 a 8 cifras.`; return re(); }
      if (J._finEspera > Date.now()) { msg = `${ic('clock')} Espera ${Math.ceil((J._finEspera - Date.now()) / 1000)} s.`; return re(); }
      const r = await J.fb.abrirConPin('H', pin);
      if (r.ok) return validar(Date.now());
      J._finFallos = (J._finFallos || 0) + 1; if (J._finFallos >= 3) { J._finEspera = Date.now() + 30000; J._finFallos = 0; }
      msg = `${ic('circle-x')} ${r.motivo === 'red' ? 'Sin conexión. Prueba otra vez.' : 'PIN incorrecto.'}`; return re();
    }
  }
  if (s.llamada?.esc === 'H') vigilar();
  re();
}
