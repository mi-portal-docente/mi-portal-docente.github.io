// Fase 27 · «Cuenta para la evaluación» (piloto EEE): interruptor «Cuenta / No cuenta» por columna, vistas
// «Trabajo de clase» (todo) y «Evaluable» (solo lo que cuenta), y «Ver todo» de un alumno apilado por categoría.
// Demuestra que marcar «No cuenta» NO altera ningún dato de alumno (mismos documentos y mismo updateTime).
// EVAL_ANTES=1: solo capturas con el portal de main (bundle y CSS de main servidos por la prueba).
import { mkdirSync, readFileSync } from 'node:fs';
const CAP = process.env.CAP_EVAL || '/workspace/capturas-diseno/';
const ANTES = !!process.env.EVAL_ANTES;
const FASE = ANTES ? 'antes' : 'despues';
export default async function ({ T, BASE, ok, docREST, REST, owner }) {
  try { mkdirSync(CAP, { recursive: true }); } catch (e) { /* ya existe */ }
  const pg = T.P.pg; const ctx = T.P.ctx; const G = T.GE.id;
  if (ANTES) {
    const js = readFileSync(process.env.MAIN_BUNDLE || '/tmp/main-portal-fb.js'); const css = readFileSync(process.env.MAIN_AULA_CSS || '/tmp/main-aula.css');
    await ctx.route('**/js/portal-fb.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: js }));
    await ctx.route('**/css/aula.css*', (r) => r.fulfill({ contentType: 'text/css', body: css }));
  }
  const H = { ...owner.headers, 'Content-Type': 'application/json' };
  const V = (v) => {
    if (v === null || v === undefined) return { nullValue: null };
    if (v instanceof Date) return { timestampValue: v.toISOString() };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'string') return { stringValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(V) } };
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
  };
  const poner = async (ruta, obj) => { const r = await fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }); if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); };
  const listar = async (col) => { const L = []; let tok = ''; do { const j = await (await fetch(`${REST}/${col}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); (j.documents || []).forEach((d) => L.push(d)); tok = j.nextPageToken || ''; } while (tok); return L; };

  // ---- semilla (datos inventados): curso activo, 3 elementos de EEE, entregas, notas y prácticas del laboratorio
  const curso = (await listar('cursos'))[0]?.name.split('/').pop();
  const base = { curso, asig: 'eee', tema: null, enlaces: [], grupos: [G], visible: [G], publicado: true, pub: null, actualizado: 1, texto: '' };
  const IT = [
    { id: 'evTest1', tipo: 'examen', seccion: 'test', titulo: 'Test tema 1 · Magnitudes', orden: 1 },
    { id: 'evTarea1', tipo: 'tarea', seccion: 'tareas', titulo: 'Tarea tema 1 · Ley de Ohm', orden: 2 },
    { id: 'evExam1', tipo: 'examen', seccion: 'examenes', titulo: 'Examen tema 1', orden: 3 },
  ];
  for (const it of IT) await poner('items/' + it.id, { ...base, ...it, categoria: it.seccion });
  const notaDe = (i, n) => Math.round(((3 + ((n * 7 + i * 3) % 7)) + (n % 2) * 0.5) * 100) / 100;
  for (let n = 1; n <= 8; n++) {
    for (let i = 0; i < IT.length; i++) {
      const it = IT[i]; if ((n + i) % 5 === 0) continue;
      const id = `${it.id}_${G}_${n}`;
      await poner('trabajos/' + id, { item: it.id, curso, asig: 'eee', al: `${G}_${n}`, grupo: G, numero: n, uid: 'u' + n, tipo: it.tipo === 'examen' ? 'examen' : 'tarea', texto: it.tipo === 'tarea' ? 'Respuesta de ejemplo' : '', respuestas: {}, estado: 'entregado', fecha: new Date(Date.now() - 86400e3 * (3 - i)), inicio: new Date(Date.now() - 86400e3 * (3 - i) - 600e3) });
      if (n % 3 !== 0) await poner('notas/' + id, { item: it.id, curso, asig: 'eee', al: `${G}_${n}`, grupo: G, numero: n, nota: notaDe(i, n), publicada: n % 2 === 0, fecha: Date.now() - 3600e3 });
    }
    for (const [j, p] of ['c13', 'a2', 'n1'].entries()) {
      if ((n + j) % 4 === 0) continue;
      await poner(`entregas/${G}_${n}_${p}`, { uid: 'u' + n, codigo: T.GE.codigo, grupo: G, numero: n, al: `${G}_${n}`, practica: p, tipo: 'circuitos', titulo: p, fecha: new Date(Date.now() - 3600e3 * (j + 1)), datos: { aciertos: 3, total: 4 }, nota: p === 'a2' && n % 2 ? null : notaDe(j + 3, n), comentario: '' });
    }
  }
  const COLS = ['trabajos', 'notas', 'entregas', 'items', 'examenes', 'claves', 'registros', 'versiones', 'grupos', 'codigos'];
  const foto = async () => { const o = {}; for (const c of COLS) { o[c] = (await listar(c)).map((d) => ({ name: d.name, updateTime: d.updateTime, fields: d.fields })).sort((a, b) => a.name.localeCompare(b.name)); } return JSON.stringify(o); };
  const datos0 = await foto();

  // ---- cuaderno de EEE del grupo
  const tachar = () => pg.addStyleTag({ content: '.pn-code,.gate-code,[data-codigo]{background:#1d1d1f!important;color:transparent!important;border-radius:4px}' }).catch(() => { });
  const abrir = async () => {
    await pg.evaluate(() => { location.hash = '#panel/notas'; }); await pg.waitForSelector('[data-ap-f=gGrupo]', { timeout: 20000 });
    if ((await pg.inputValue('[data-ap-f=gGrupo]')) !== G) { await pg.selectOption('[data-ap-f=gGrupo]', G); await pg.waitForTimeout(500); }
    await pg.selectOption('[data-ap-f=gAsig]', 'eee').catch(() => { });
    await pg.waitForSelector('th[data-col="lab:n1"]', { timeout: 20000 }); await pg.waitForSelector('th[data-col="evExam1"]', { timeout: 20000 });
    await tachar(); await pg.waitForTimeout(600);
  };
  const shot = (n) => pg.screenshot({ path: `${CAP}evaluable_${FASE}_${n}.png` });
  // Cabecera del cuaderno (donde está el interruptor), con las columnas del laboratorio a la vista. Mismo recorte antes y después.
  const shotCabecera = async (n) => {
    await pg.evaluate(() => { const w = document.querySelector('#apTablaW'); w.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); w.scrollLeft = w.scrollWidth; }); await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => { const w = document.querySelector('#apTablaW').getBoundingClientRect(); const h = document.querySelector('#apTablaW thead').getBoundingClientRect(); const y = Math.max(0, w.top); return { x: Math.max(0, w.left), y, width: Math.round(Math.min(w.width, innerWidth)), height: Math.round(Math.min(h.height + 130, innerHeight - y)) }; });
    await pg.screenshot({ path: `${CAP}evaluable_${FASE}_${n}.png`, clip: r });
  };
  if (ANTES) { await pg.reload(); await pg.waitForFunction(() => !!window.PORTAL, null, { timeout: 30000 }); await pg.waitForTimeout(2500); if (await pg.$('[data-co=cerrar]')) await pg.click('[data-co=cerrar]'); }
  await pg.setViewportSize({ width: 1440, height: 900 }); await abrir();
  await shot('vista_escritorio'); await shotCabecera('selector_escritorio');
  if (ANTES) {
    await pg.click(`td[data-celda="evExam1"][data-n="2"]`).catch(() => { }); await pg.waitForTimeout(800); await shot('alumno_escritorio');
    await pg.setViewportSize({ width: 390, height: 844 }); await abrir();
    await shot('vista_movil'); await shotCabecera('selector_movil');
    await pg.evaluate(() => { const w = document.querySelector('#apTablaW'); if (w) { w.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); w.scrollLeft = 400; } }); await pg.waitForTimeout(400); await shot('alumno_movil');
    await pg.setViewportSize({ width: 1440, height: 900 });
    ok('F27 antes · capturas de main hechas', true);
    return;
  }

  // ---- por defecto: todo cuenta y la vista «Trabajo de clase» es la de siempre
  const estado = (k) => pg.getAttribute(`th[data-col="${k}"] [data-ap=evalToggle]`, 'aria-pressed');
  ok('F27 · por defecto todas las columnas «Cuenta» (nada cambia hasta marcar)', (await pg.$$eval('[data-ap=evalToggle]', (L) => L.every((b) => b.getAttribute('aria-pressed') === 'true'))) && (await pg.$$('[data-ap=evalToggle]')).length >= 6);
  ok('F27 · vista «Trabajo de clase» activa por defecto', /on/.test(await pg.getAttribute('[data-ap=vistaEval][data-v=todo]', 'class')));

  // ---- marcar «No cuenta» en las prácticas guiada (c13) y autónoma (a2); el examen 3D (n1) sigue contando
  for (const k of ['lab:c13', 'lab:a2']) {
    await pg.click(`th[data-col="${k}"] [data-ap=evalToggle]`);
    await pg.waitForFunction((k) => document.querySelector(`th[data-col="${k}"] [data-ap=evalToggle]`)?.getAttribute('aria-pressed') === 'false', k, { timeout: 15000 });
  }
  await tachar(); await pg.waitForTimeout(400);
  const conf = await docREST('config/secciones');
  const lista = (conf.fields?.asig?.mapValue?.fields?.['noeval:eee']?.arrayValue?.values || []).map((v) => v.stringValue);
  ok('F27 · la marca se guarda en config/secciones · asig["noeval:eee"]', JSON.stringify(lista) === JSON.stringify(['lab:a2', 'lab:c13']), JSON.stringify(lista));
  ok('F27 · el examen de circuitos 3D (n1) sigue contando', (await estado('lab:n1')) === 'true');
  ok('F27 · en «Trabajo de clase» se siguen viendo las columnas que no cuentan (tachadas)', !!(await pg.$('th.ap-noeval[data-col="lab:c13"]')) && !!(await pg.$('td[data-celda="lab:c13"][data-n="1"]')));
  await shotCabecera('selector_escritorio'); await shot('marcas_escritorio');

  // ---- «Evaluable»: solo lo que cuenta
  await pg.click('[data-ap=vistaEval][data-v=evaluable]'); await pg.waitForSelector('.ap-eval-info', { timeout: 10000 }); await tachar(); await pg.waitForTimeout(400);
  const colsEv = await pg.$$eval('#apTablaW th[data-col]', (L) => L.map((x) => x.dataset.col));
  ok('F27 · «Evaluable» oculta las prácticas guiada y autónoma y deja tests, tareas, exámenes y el examen 3D', !colsEv.includes('lab:c13') && !colsEv.includes('lab:a2') && ['evTest1', 'evTarea1', 'evExam1', 'lab:n1'].every((k) => colsEv.includes(k)), colsEv.join(','));
  await shot('vista_escritorio');

  // ---- «Ver todo» de un alumno: listado apilado por categoría
  await pg.click('#apTablaW [data-ap=verAlumno][data-n="2"]'); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 }); await pg.waitForTimeout(300);
  const cats = await pg.$$eval('#apDetalle .ap-al-cat summary span', (L) => L.map((x) => x.textContent));
  ok('F27 · «Ver todo» del nº 02 apila por categoría en «Evaluable» (Tareas, Test, Exámenes con el examen 3D; sin Laboratorio)', ['Tareas', 'Test', 'Exámenes'].every((x) => cats.includes(x)) && !cats.includes('Laboratorio') && !!(await pg.$('#apDetalle .ap-al-f[data-celda="lab:n1"]')), JSON.stringify(cats));
  await shot('alumno_escritorio');
  await pg.click('[data-ap=vistaEval][data-v=todo]'); await pg.waitForTimeout(500);
  await pg.click('#apTablaW [data-ap=verAlumno][data-n="2"]'); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 });
  const catsTodo = await pg.$$eval('#apDetalle .ap-al-cat summary span', (L) => L.map((x) => x.textContent));
  const noCuentaTxt = await pg.$$eval('#apDetalle .ap-al-no', (L) => L.length);
  ok('F27 · en «Trabajo de clase» el listado incluye Laboratorio y marca lo que no cuenta', catsTodo.includes('Laboratorio') && noCuentaTxt >= 1, JSON.stringify(catsTodo) + ' · ' + noCuentaTxt);
  await pg.click('#apDetalle .ap-al-cat summary:has-text("Laboratorio")'); await pg.waitForTimeout(200);
  ok('F27 · las categorías se pliegan', !(await pg.$eval('#apDetalle .ap-al-cat:has(summary:has-text("Laboratorio"))', (d) => d.open)));
  await pg.click('#apDetalle .ap-al-cat summary:has-text("Laboratorio")');
  await pg.click('#apDetalle .ap-al-f[data-celda="evExam1"]'); await pg.waitForTimeout(500);
  ok('F27 · desde el listado se abre la casilla para calificar como siempre', /Examen tema 1/.test(await pg.textContent('#apDetalle')));

  // ---- móvil
  await pg.click('[data-ap=vistaEval][data-v=evaluable]'); await pg.waitForTimeout(400);
  await pg.setViewportSize({ width: 390, height: 844 }); await abrir();
  await shot('vista_movil'); await shotCabecera('selector_movil');
  await pg.click('#apTablaW [data-ap=verAlumno][data-n="2"]'); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 });
  await pg.evaluate(() => document.querySelector('#apDetalle')?.scrollIntoView({ block: 'start' })); await pg.waitForTimeout(500);
  const desb = await pg.evaluate(() => Math.max(0, document.querySelector('#apDetalle').scrollWidth - document.querySelector('#apDetalle').clientWidth));
  ok('F27 · móvil: el listado del alumno no necesita scroll lateral', desb <= 2, String(desb));
  await shot('alumno_movil');
  await pg.setViewportSize({ width: 1440, height: 900 });

  // ---- volver a marcar «Cuenta» una columna y comprobar que NINGÚN dato de alumno ha cambiado
  await abrir(); await pg.click('[data-ap=vistaEval][data-v=todo]'); await pg.waitForSelector('th[data-col="lab:a2"]');
  await pg.click('th[data-col="lab:a2"] [data-ap=evalToggle]');
  await pg.waitForFunction(() => document.querySelector('th[data-col="lab:a2"] [data-ap=evalToggle]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 15000 });
  await pg.waitForTimeout(800);
  const datos1 = await foto();
  ok('F27 · marcar y desmarcar «No cuenta» no cambia ningún dato de alumno (trabajos, notas, entregas, intentos… mismos campos y mismo updateTime)', datos1 === datos0, datos1 === datos0 ? `${JSON.parse(datos0).trabajos.length} trabajos · ${JSON.parse(datos0).notas.length} notas · ${JSON.parse(datos0).entregas.length} entregas` : 'CAMBIOS');
  const conf2 = await docREST('config/secciones');
  const claves = Object.keys(conf2.fields?.asig?.mapValue?.fields || {});
  ok('F27 · config/secciones solo gana la clave noeval:eee (las secciones de la asignatura no se tocan)', JSON.stringify(claves) === JSON.stringify(['noeval:eee']), claves.join(','));
  await pg.reload(); await pg.waitForSelector('[data-ap-f=gGrupo], [data-co=cerrar]', { timeout: 30000 }); if (await pg.$('[data-co=cerrar]')) await pg.click('[data-co=cerrar]');
  await abrir();
  ok('F27 · tras recargar se conserva la marca (c13 no cuenta, a2 y n1 sí)', (await estado('lab:c13')) === 'false' && (await estado('lab:a2')) === 'true' && (await estado('lab:n1')) === 'true');

  // ---- el alumno abre su aula igual (la marca no le cambia nada)
  const A = await T.alumno(T.GE, 2, '4321', { width: 1280, height: 900 });
  await A.pg.goto(BASE + '#trabajo/evExam1');
  const vio = await A.pg.waitForFunction(() => { const s = document.body.innerText || ''; return /Examen tema 1/.test(s) && /entregado|Aprobado|Suspenso/i.test(s) && !document.querySelector('#aula [data-au=empezar], .au-page [data-au=empezar]'); }, null, { timeout: 20000 }).then(() => true, () => false);
  ok('F27 · el alumno sigue abriendo su examen entregado como siempre', vio, vio ? '' : (await A.pg.evaluate(() => [...document.querySelectorAll('[data-au=empezar]')].length + ' empezar · ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 200))));
  await A.ctx.close();
}
