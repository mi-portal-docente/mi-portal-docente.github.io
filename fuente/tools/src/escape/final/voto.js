// Voto del escaparate (G3) en el dispositivo del alumno: cuando el profesor abre la votación de un compañero,
// sale un botón «Votar». Elige 1 ODS de 17 y escribe un comentario corto (sin pegar). Nunca a sí mismo.
import { ic } from '../../ui/iconos.js';
import * as FM from './modelo.js';
import { ponerCSSFinal } from './estilo.js';
import { esc } from './dibujos.js';

export function iniciarVoto(J) {
  const FB = J.fb ? J.P?.escapeFinal : null; if (!FB?.escucharVivo || !FB.disponible?.()) return;
  ponerCSSFinal();
  const yo = FB.yo(); let vivo = null; let btn = null;
  const quitar = () => { btn?.remove(); btn = null; };
  const pintar = () => {
    const puede = vivo?.abierta && vivo.al && vivo.al !== yo;
    if (!puede) { quitar(); if (J._finVotoAbierto) { J._finVotoAbierto = false; if (J.$('#finVoto')) J.cerrarModal(); J.toast(`${ic('lock')} Votación cerrada.`); } return; }
    if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fin-vbtn'; btn.id = 'finVBtn'; btn.addEventListener('click', () => abrir()); J.host.appendChild(btn); }
    btn.innerHTML = `${ic('star')} Votar a nº ${String(vivo.n || '').padStart(2, '0')}`;
  };
  const abrir = async (msg = '') => {
    if (!vivo?.abierta) return; const a = vivo.al; J._finVotoAbierto = true;
    const prev = J._finVoto?.a === a ? J._finVoto : (await FB.miVoto(a)) || {}; J._finVoto = { a, ods: prev.ods || 0, com: prev.com || '', enviado: !!prev.ods };
    pinta(msg);
  };
  const pinta = (msg = '') => {
    const V = J._finVoto;
    J.modal(`<div id="finVoto"><h2>${ic('star')} Votación del escaparate</h2>
      <p class="esc-big">En el escaparate: <b>nº ${String(vivo.n || '').padStart(2, '0')}</b>${vivo.nombre ? ` · ${esc(vivo.nombre)}` : ''}${vivo.producto ? ` · ${esc(vivo.producto)}` : ''}</p>
      <div class="esc-lab"><b>1</b> ¿Con qué ODS se relaciona su producto?</div>
      <div class="fin-odsg" role="radiogroup">${FM.ODS.map((o) => `<button type="button" role="radio" aria-checked="${o.n === V.ods}" class="${o.n === V.ods ? 'on' : ''}" style="--c:${o.color}" data-e="vods:${o.n}"><b>${o.n}</b>${ic(o.icono)}<span>${esc(o.nombre)}</span></button>`).join('')}</div>
      <label class="esc-lab" for="finCom"><b>2</b> Tu comentario (corto)</label><input id="finCom" maxlength="${FM.MAX_COMENTARIO}" autocomplete="off" value="${esc(V.com)}" placeholder="Me gusta porque…" data-e="nada">
      <p class="esc-muted">${ic('pen-line')} Escríbelo tú: aquí no se puede pegar.</p>
      <p class="esc-msg" id="finVMsg">${msg}</p>
      <div class="esc-acts"><button class="esc-b" data-e="cerrar">Luego</button><button class="esc-b pri" data-e="venviar">${ic('send')} ${V.enviado ? 'Cambiar mi voto' : 'Enviar voto'}</button></div></div>`, async (k, v) => {
      const inp = J.$('#finCom'); if (inp) V.com = inp.value;
      if (k === 'vods') { V.ods = +v; return pinta(); }
      if (k === 'venviar') {
        const er = FM.votoValido(V, { yo, presentado: vivo?.abierta ? vivo.al : null }); if (er) return pinta(`${ic('circle-x')} ${esc(er)}`);
        try { await FB.votar(V.a, V.ods, V.com); V.enviado = true; J.toast(`${ic('circle-check')} ¡Voto enviado! Puedes cambiarlo mientras siga en el escaparate.`, 4000); J.cerrarModal(); }
        catch (e) { pinta(`${ic('circle-x')} No se ha podido enviar (¿se ha cerrado la votación?). Prueba otra vez.`); }
      }
    }, { ancho: true });
    const inp = J.$('#finCom'); if (inp) { const no = (e) => { e.preventDefault(); const m = J.$('#finVMsg'); if (m) m.innerHTML = `${ic('triangle-exclamation-point')} Aquí no se puede pegar. Escríbelo tú.`; }; inp.addEventListener('paste', no); inp.addEventListener('drop', no); inp.addEventListener('beforeinput', (e) => { if (/^insertFrom(Paste|Drop)/.test(e.inputType)) no(e); }); inp.addEventListener('input', () => { J._finVoto.com = inp.value; }); }
  };
  const u = FB.escucharVivo((d) => { const antes = vivo?.al; vivo = d; if (antes && antes !== d?.al) J._finVoto = null; pintar(); });
  J.U.push(() => { u?.(); quitar(); });
}
