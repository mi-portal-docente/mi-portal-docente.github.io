// Pantalla de «esto aún no está asignado» del escape room (solo lectura: no escribe nada). Estilo cristal, un número grande.
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const CSS_ACCESO = `
.esc-bloq{display:grid;place-items:center;min-height:56vh;padding:20px 12px}
.esc-bloq-c{width:min(520px,100%);box-sizing:border-box;text-align:center;padding:32px 28px;border-radius:32px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 14px 44px rgba(31,41,51,.12),0 1px 0 rgba(255,255,255,.7) inset;border:1px solid rgba(255,255,255,.75)}
.esc-bloq-ic{width:56px;height:56px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:rgba(222,7,20,.10);color:var(--r)}.esc-bloq-ic svg{width:26px;height:26px}
.esc-bloq-c h2{margin:0 0 6px;font-size:1.25em}.esc-bloq-c p{margin:6px 0;color:#52606d;font-size:.95em;line-height:1.45}
.esc-bloq-n{font-size:4em;font-weight:800;line-height:1;color:var(--r);margin:10px 0 0;letter-spacing:-.03em}.esc-bloq-n small{font-size:.35em;color:#8795a6;font-weight:600;letter-spacing:0}
.esc-bloq-e{color:#8795a6;font-size:.85em;margin:2px 0 12px}
.esc-bloq-ok{display:inline-flex;gap:6px;align-items:center;padding:6px 12px;border-radius:999px;background:rgba(29,122,70,.10);color:var(--ok);font-weight:600;font-size:.85em;margin:8px 0 4px}
.esc-bloq-v{display:inline-flex;margin-top:14px;padding:10px 18px;border-radius:999px;background:var(--a);color:#fff;text-decoration:none;font-weight:600}
`;
const fecha = (ms) => new Date(ms).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export function pintarBloqueo(R, { tipo, resumen, volver, cab }) {
  const ic = cab || (() => '');
  let cuerpo;
  if (tipo === 'cargando') cuerpo = `<div class="esc-bloq-ic">${ic('clock')}</div><h2>Comprobando tu tarea…</h2><p>Un momento.</p>`;
  else if (tipo === 'congelado') cuerpo = `<div class="esc-bloq-ic">${ic('lock')}</div><h2>Tu avance está guardado</h2>
    <div class="esc-bloq-n" aria-label="${resumen.superadas} de 5 escenas superadas">${resumen.superadas}<small> / 5</small></div><div class="esc-bloq-e">escenas superadas${resumen.ult ? ' · última vez ' + esc(fecha(resumen.ult)) : ''}</div>
    <span class="esc-bloq-ok">${ic('circle-check')} No se ha borrado nada</span>
    <p>Tu profesor todavía no ha asignado esta tarea. Cuando la asigne, seguirás justo donde lo dejaste.</p>`;
  else cuerpo = `<div class="esc-bloq-ic">${ic('lock')}</div><h2>Todavía no está asignada</h2><p>Tu profesor la abrirá cuando toque en clase.</p>`;
  R.innerHTML = `<div class="esc-bloq" data-acceso="${esc(tipo)}"><div class="esc-bloq-c" role="status">${cuerpo}${volver ? `<br><a class="esc-bloq-v" href="${esc(volver)}">Volver</a>` : ''}</div></div>`;
}
