// Hoja para imprimir o «Guardar como PDF» desde el diálogo de imprimir del navegador (sin librerías).
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function imprimirTexto(texto, titulo = 'Escape room · Sobrevive a la vida real') {
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(titulo)}</title><style>body{font:15px/1.5 system-ui,sans-serif;margin:24px;color:#1f2933}pre{white-space:pre-wrap;font:inherit}h1{font-size:20px;color:#DE0714}</style><h1>${esc(titulo)}</h1><pre>${esc(texto)}</pre>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
