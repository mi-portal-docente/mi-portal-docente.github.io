// Resultados del escape room para el profesor, «como un examen»: por alumno y escena (superada, intentos, tiempo, textos, avisos)
// y la hoja para «Guardar como PDF». Lógica pura sobre los datos YA guardados (escape/{al}, escapeAbre, escapeRubrica):
// no escribe nada y no cambia ningún dato. Probada en escape_acceso_test.mjs.
import * as M from './motor.js';

export const ESC5 = ['E1', 'E2', 'E3', 'E4', 'E5'];
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const sumaObj = (o) => Object.values(o || {}).reduce((a, v) => a + num(v), 0);
export const minutos = (ms) => Math.round(num(ms) / 60000);

// Fallos / intentos de cada escena, según lo que guarda el juego (mini-juegos y pasos del inversor del E5).
export function intentosEscena(s, e) {
  const m = s?.mini?.[e] || {};
  if (e === 'E2') return num(m.cursoFallos);
  if (e === 'E3') return num(m.fallos);
  if (e === 'E4') return num(m.facFallos);
  if (e === 'E5') return Object.values(m.pasos || {}).reduce((a, p) => a + num(p?.intentos), 0);
  return 0;
}
// Un alumno. datos: { s, C, n, abiertas (array/Set de escenas con puerta abierta), fechas ({E1: ms…}), rubrica, notaCuaderno }
export function resultadoAlumno({ s = {}, C = null, n = null, abiertas = [], fechas = {}, rubrica = null, notaCuaderno = null } = {}) {
  const A = abiertas instanceof Set ? abiertas : new Set(abiertas || []);
  const escenas = ESC5.map((e) => {
    const ev = s.evid?.[e] || {}; const campos = C ? M.listaTextos(C, e, s) : Object.keys(ev).map((id) => ({ id }));
    const escritos = campos.filter((x) => (ev[x.id]?.t || '').trim()).length;
    let ms = 0, avisos = 0; for (const v of Object.values(ev)) { if (v && typeof v === 'object') { ms += num(v.r?.ms); if (v.r && M.sospecha(v.r, v.t).aviso) avisos++; } }
    return { id: e, superada: A.has(e), fecha: fechas[e] || null, fallos: intentosEscena(s, e), repeticiones: num(s.log?.repN?.[e]), llamadas: num(s.log?.llamN?.[e]), textos: escritos, textosTotal: campos.length, msEscribiendo: ms, avisos };
  });
  const inicio = num(s.log?.inicio), fin = num(s.log?.actMs);
  return {
    n: n ?? (+s.numero || null), escena: s.escena || 'E1', energia: s.energia ?? null,
    superadas: escenas.filter((x) => x.superada).length, escenas,
    fallos: escenas.reduce((a, x) => a + x.fallos, 0), repeticiones: sumaObj(s.log?.repN), llamadas: sumaObj(s.log?.llamN),
    minTotal: inicio && fin && fin >= inicio ? minutos(fin - inicio) : null, minEscribiendo: minutos(escenas.reduce((a, x) => a + x.msEscribiendo, 0)),
    avisos: escenas.reduce((a, x) => a + x.avisos, 0), ultima: fin || null,
    nota: rubrica?.nota ?? null, notaCuaderno: notaCuaderno ?? null, autoria: rubrica?.autoria || null,
  };
}
const nota = (v) => (v == null ? '—' : String(Math.round(v * 100) / 100).replace('.', ','));
const fecha = (ms) => (ms ? new Date(ms).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const CSS_HOJA = `body{font:14px/1.45 system-ui,-apple-system,sans-serif;margin:0;padding:28px;color:#1f2933}h1{font-size:22px;margin:0 0 2px}h2{font-size:15px;margin:18px 0 6px;color:#506C88}.sub{color:#52606d;margin:0 0 14px}
table{border-collapse:collapse;width:100%;margin:6px 0 4px}th,td{border:1px solid #dde3ea;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f1f4f8;font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:#52606d}td.c,th.c{text-align:center}
.ok{color:#1d7a46;font-weight:600}.no{color:#b25e00}.nota{font-size:34px;font-weight:800;color:#DE0714;margin:2px 0}pre{white-space:pre-wrap;font:inherit;border:1px solid #dde3ea;border-radius:10px;padding:10px 12px;background:#fafbfc}
.pie{margin-top:16px;color:#8795a6;font-size:12px}@media print{body{padding:0}h2{break-after:avoid}table,pre{break-inside:avoid}}`;
const doc = (titulo, cuerpo) => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title><style>${CSS_HOJA}</style><body>${cuerpo}</body></html>`;
const ahora = () => new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
// Hoja de grupo: una fila por alumno. filas = [resultadoAlumno()…]; grupo = nombre visible (lo pone el panel, no se guarda aquí).
export function hojaGrupo(filas, { grupo = '', titulo = 'Escape room · Rumbo al empleo' } = {}) {
  const F = [...filas].sort((a, b) => (a.n || 0) - (b.n || 0));
  const fila = (r) => `<tr><td class="c"><b>${String(r.n ?? '').padStart(2, '0')}</b></td><td class="c ${r.superadas === 5 ? 'ok' : ''}">${r.superadas}/5</td>${r.escenas.map((x) => `<td class="c ${x.superada ? 'ok' : 'no'}">${x.superada ? '✓' : '·'}${x.fallos ? ` <small>(${x.fallos} fallos)</small>` : ''}</td>`).join('')}<td class="c">${r.fallos}</td><td class="c">${r.llamadas}/${r.repeticiones}</td><td class="c">${r.minTotal ?? '—'}</td><td class="c">${r.minEscribiendo}</td><td class="c">${r.avisos || ''}</td><td class="c"><b>${nota(r.nota)}</b></td></tr>`;
  return doc(titulo, `<h1>${esc(titulo)}</h1><p class="sub">Resultados${grupo ? ' · ' + esc(grupo) : ''} · ${esc(ahora())} · ${F.length} ${F.length === 1 ? 'alumno' : 'alumnos'}</p>
    <table><thead><tr><th class="c">Nº</th><th class="c">Escenas</th>${ESC5.map((e) => `<th class="c">${e}</th>`).join('')}<th class="c">Fallos</th><th class="c">Llamadas / repetir</th><th class="c">Min. totales</th><th class="c">Min. escribiendo</th><th class="c">Avisos</th><th class="c">Nota</th></tr></thead><tbody>${F.map(fila).join('')}</tbody></table>
    <p class="pie">«Fallos» suma los intentos fallidos de los mini-juegos y de los pasos del inversor. «Avisos» = posible texto no escrito en el juego (no es una prueba). «Nota» = rúbrica del profesor, si la hay.</p>`);
}
// Hoja de un alumno: resultados por escena + todo lo que escribió (texto plano de resumenTexto).
export function hojaAlumno(r, texto, { grupo = '', titulo = 'Escape room · Rumbo al empleo' } = {}) {
  return doc(`${titulo} · nº ${r.n}`, `<h1>${esc(titulo)}</h1><p class="sub">Nº ${String(r.n ?? '').padStart(2, '0')}${grupo ? ' · ' + esc(grupo) : ''} · ${esc(ahora())}</p>
    <div class="nota">${nota(r.nota)}</div><p class="sub">${r.superadas} de 5 escenas superadas · ${r.fallos} fallos · ${r.minTotal ?? '—'} min en total (${r.minEscribiendo} escribiendo)${r.autoria === 'copia' ? ' · marcado como copia o IA' : ''}</p>
    <table><thead><tr><th>Escena</th><th class="c">Estado</th><th class="c">Fecha</th><th class="c">Fallos</th><th class="c">Llamadas / repetir</th><th class="c">Textos</th><th class="c">Min. escribiendo</th><th class="c">Avisos</th></tr></thead><tbody>${r.escenas.map((x) => `<tr><td><b>${x.id}</b></td><td class="c ${x.superada ? 'ok' : 'no'}">${x.superada ? 'Superada' : 'Sin terminar'}</td><td class="c">${fecha(x.fecha)}</td><td class="c">${x.fallos}</td><td class="c">${x.llamadas}/${x.repeticiones}</td><td class="c">${x.textos}/${x.textosTotal}</td><td class="c">${minutos(x.msEscribiendo)}</td><td class="c">${x.avisos || ''}</td></tr>`).join('')}</tbody></table>
    <h2>Lo que escribió y eligió</h2><pre>${esc(texto)}</pre>`);
}
// CSV (Excel en español: separador «;» y BOM) con las mismas columnas que la hoja de grupo.
export function csvGrupo(filas) {
  const F = [...filas].sort((a, b) => (a.n || 0) - (b.n || 0));
  const cab = ['Nº', 'Escenas superadas', ...ESC5.map((e) => `${e} superada`), ...ESC5.map((e) => `${e} fallos`), 'Fallos', 'Llamadas', 'Repeticiones', 'Min totales', 'Min escribiendo', 'Avisos', 'Nota rúbrica'];
  const celda = (v) => { const t = String(v ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const L = F.map((r) => [r.n, r.superadas, ...r.escenas.map((x) => (x.superada ? 'sí' : 'no')), ...r.escenas.map((x) => x.fallos), r.fallos, r.llamadas, r.repeticiones, r.minTotal ?? '', r.minEscribiendo, r.avisos, r.nota ?? ''].map(celda).join(';'));
  return '\ufeff' + [cab.map(celda).join(';'), ...L].join('\r\n');
}
