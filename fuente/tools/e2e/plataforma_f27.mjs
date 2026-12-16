// Fase 27 · «Cuenta para la evaluación» (piloto EEE): interruptor «Cuenta / No cuenta» por columna, vistas
// «Todo el trabajo» (todo) y «Evaluable» (solo lo que cuenta), y «Ver todo» de un alumno apilado por categoría.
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
      await poner(`entregas/${G}_${n}_${p}`, { uid: 'u' + n, codigo: T.GE.codigo, grupo: G, numero: n, al: `${G}_${n}`, practica: p, tipo: 'circuitos', titulo: p, fecha: new Date(Date.now() - 3600e3 * (j + 1)), datos: { aciertos: 3, total: 4, comprobacion: { ok: true } }, nota: p === 'a2' && n % 2 ? null : notaDe(j + 3, n), comentario: '' });
    }
    // registro de vivienda (v6): el nº 1 y el 2 han hecho prácticas guiadas y autónomas; la v7 (evaluación) con nota
    if (n <= 2) {
      await poner(`entregas/${G}_${n}_v6`, { uid: 'u' + n, codigo: T.GE.codigo, grupo: G, numero: n, al: `${G}_${n}`, practica: 'v6', tipo: 'vivienda', titulo: 'Registro de vivienda', fecha: new Date(Date.now() - 7200e3), datos: { montaje: JSON.stringify({ practicas: { vp1: { guiada: true, autonoma: true }, vp2: { guiada: true } } }) }, nota: null, comentario: '' });
      await poner(`entregas/${G}_${n}_v7`, { uid: 'u' + n, codigo: T.GE.codigo, grupo: G, numero: n, al: `${G}_${n}`, practica: 'v7', tipo: 'vivienda', titulo: 'Evaluación vivienda 1', fecha: new Date(Date.now() - 3600e3), datos: { aciertos: 2, total: 2 }, nota: 7.5, comentario: '' });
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
  // Cuaderno COMPLETO (todas las columnas a la vez): ventana muy ancha y tabla sin scroll interno
  const shotFull = async (n) => {
    // copia de la tabla en una capa libre (sin el recorte del contenedor) para verla entera de una vez
    await pg.setViewportSize({ width: 4800, height: 1100 }); await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => {
      const w = document.querySelector('#apTablaW'); const c = w.cloneNode(true); c.id = 'apTablaClon';
      c.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;background:#fff;width:max-content;max-width:none;overflow:visible;padding:8px';
      const cont = document.createElement('div'); cont.id = 'apClonCont'; cont.className = w.parentElement.className; cont.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;background:#fff;width:max-content;max-width:none;overflow:visible';
      cont.appendChild(c); document.body.appendChild(cont); window.scrollTo(0, 0);
      const b = c.querySelector('table').getBoundingClientRect(); return { x: 0, y: 0, width: Math.ceil(b.width + 20), height: Math.ceil(b.height + 20) };
    });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: `${CAP}evaluable_${FASE}_${n}.png`, clip: r });
    await pg.evaluate(() => document.querySelector('#apClonCont')?.remove());
    await pg.setViewportSize({ width: 1440, height: 900 }); await pg.waitForTimeout(300);
  };
  const shotLab = async (n) => {
    if (!ANTES) await pg.waitForFunction(() => !document.querySelector('#lcToast.on'), null, { timeout: 9000 }).catch(() => { });
    const box = await pg.evaluate(() => { const e = document.querySelector('.cx-cards, .cards'); if (!e) return null; e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); const r = e.getBoundingClientRect(); const y = Math.max(0, r.top - 30); return { x: 0, y, width: innerWidth, height: Math.max(100, Math.min(innerHeight - y, r.height + 40)) }; });
    await pg.waitForTimeout(500);
    if (pg.viewportSize().width < 500) await pg.screenshot({ path: `${CAP}evaluable_${FASE}_${n}.png`, fullPage: true }); else await shot(n);
    await pg.evaluate(() => window.scrollTo(0, 0));
  };
  const irLab = async (ruta, sel) => { await pg.evaluate((r) => { location.hash = r; }, ruta); await pg.waitForSelector(sel, { timeout: 60000 }); await pg.waitForTimeout(500); };
  await shotFull('cuaderno_completo');
  if (!ANTES) { await pg.setViewportSize({ width: 390, height: 844 }); await abrir(); await shot('vista_movil_base'); await shotCabecera('selector_movil_base'); await pg.setViewportSize({ width: 1440, height: 900 }); await abrir(); }
  if (ANTES) {
    await irLab('#eee/circuitos', '.cx-card'); await shotLab('lab_circuitos');
    await irLab('#eee/esp32', '.cards .card'); await shotLab('lab_esp32');
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(400); await shotLab('lab_esp32_movil');
    await irLab('#eee/circuitos', '.cx-card'); await shotLab('lab_circuitos_movil');
    await pg.setViewportSize({ width: 1440, height: 900 }); await abrir();
  }
  if (ANTES) {
    await pg.click(`td[data-celda="evExam1"][data-n="2"]`).catch(() => { }); await pg.waitForTimeout(800); await shot('alumno_escritorio');
    await pg.setViewportSize({ width: 390, height: 844 }); await abrir();
    await shot('vista_movil'); await shotCabecera('selector_movil'); await shot('vista_movil_base'); await shotCabecera('selector_movil_base');
    await pg.evaluate(() => { const w = document.querySelector('#apTablaW'); if (w) { w.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); w.scrollLeft = 400; } }); await pg.waitForTimeout(400); await shot('alumno_movil');
    await pg.setViewportSize({ width: 1440, height: 900 });
    ok('F27 antes · capturas de main hechas', true);
    return;
  }

  // ---- por defecto: en el aula todo cuenta; en el laboratorio SOLO la práctica evaluable (n1 y v7). Guiadas y autónomas: % realizadas
  const colsT = () => pg.$$eval('#apTablaW th[data-col]', (L) => L.map((x) => x.dataset.col));
  const estado = (k) => pg.getAttribute(`th[data-col="${k}"] [data-ap=evalToggle]`, 'aria-pressed');
  const textoCelda = (k, n) => pg.$eval(k.startsWith('pct:') ? `td[data-pct="${k.slice(4)}"][data-n="${n}"]` : `td[data-celda="${k}"][data-n="${n}"]`, (e) => e.textContent.replace(/\s+/g, ' ').trim());
  const listaCfg = async () => ((await docREST('config/secciones')).fields?.asig?.mapValue?.fields?.['noeval:eee']?.arrayValue?.values || []).map((v) => v.stringValue);
  const esperarCols = (fn, arg) => pg.waitForFunction(fn, arg, { timeout: 15000 });
  const C0 = await colsT();
  ok('F27 · por defecto las columnas del aula «Cuentan» y se ven tests, tareas, exámenes y la evaluación (n1, v7)', ['evTest1', 'evTarea1', 'evExam1', 'lab:n1', 'lab:v7'].every((k) => C0.includes(k)) && (await pg.$$eval('#apTablaW [data-ap=evalToggle]', (L) => L.every((b) => b.getAttribute('aria-pressed') === 'true'))), C0.join(','));
  ok('F27 · por defecto NO hay columna de nota de las prácticas guiadas ni autónomas (c13, a2, registro v6)', !C0.includes('lab:c13') && !C0.includes('lab:a2') && !C0.includes('lab:v6'), C0.join(','));
  ok('F27 · en su lugar, un «% de prácticas realizadas» por laboratorio (circuitos y vivienda)', C0.includes('pct:circ') && C0.includes('pct:viv'), C0.join(','));
  // % esperado de circuitos: c13 hecha = 1; a2 hecha = guiada c2 + autónoma = 2; total = 2 × nº de prácticas (11)
  let pctOk = true, detPct = [];
  for (let n = 1; n <= 8; n++) {
    const h = ((n % 4 !== 0) ? 1 : 0) + (((n + 1) % 4 !== 0) ? 2 : 0); const esp = Math.round(100 * h / 58);
    const t = await textoCelda('pct:circ', n); if (!new RegExp('^' + esp + ' ?%').test(t)) { pctOk = false; detPct.push(`${n}:${t}≠${esp}`); }
  }
  ok('F27 · el % de circuitos de cada nº = (guiadas + autónomas hechas) / (2 × prácticas)', pctOk, detPct.join(' '));
  const tv1 = await textoCelda('pct:viv', 1), tv3 = await textoCelda('pct:viv', 3);
  ok('F27 · el % de vivienda sale del registro (nº 1: 3 de 22 → 14 %) y es 0 % sin registro', /^14 ?%/.test(tv1) && /^0 ?%/.test(tv3), tv1 + ' · ' + tv3);
  ok('F27 · la evaluación v7 conserva su nota', /7,5/.test(await textoCelda('lab:v7', 1)), await textoCelda('lab:v7', 1));
  const sinNota = await pg.$$eval('.ap-labs-no-l li[data-col]', (L) => L.map((x) => x.dataset.col).sort());
  ok('F27 · bajo la tabla, la lista «Prácticas de laboratorio sin nota» lista las que no se evalúan', ['lab:a2', 'lab:c13', 'lab:v6'].every((k) => sinNota.includes(k)), sinNota.join(','));
  ok('F27 · vista «Todo el trabajo» activa por defecto', /on/.test(await pg.getAttribute('[data-ap=vistaEval][data-v=todo]', 'class')));
  await shotCabecera('selector_escritorio'); await shot('vista_escritorio');

  // ---- nombres claros, grupos por tema/laboratorio, medias y exportación de lo que se ve
  const cab = await pg.$$eval('#apTablaW th.ap-col', (L) => L.map((x) => ({ k: x.dataset.col, tipo: x.querySelector('.ap-ctipo')?.textContent || '', corto: x.querySelector('.ap-cth')?.textContent || '', tip: x.dataset.nombre })));
  ok('F27 · cada columna lleva tipo + nombre corto y su nombre completo en el tooltip (sin ids internos)', cab.every((c) => c.tipo && (c.corto || /^med:/.test(c.k)) && c.tip && !/^(lab:|pct:)/.test(c.corto) && !/^[cavnp]\d+$/i.test(c.corto) && !/\blab:/.test(c.tip)), JSON.stringify(cab.slice(0, 3)));
  const cTest = cab.find((c) => c.k === 'evTest1');
  ok('F27 · «Test tema 1 · Magnitudes» se muestra como Test + «Magnitudes», con el tooltip «Tema 1 · Test · Magnitudes»', cTest?.tipo === 'Test' && cTest?.corto === 'Magnitudes' && cTest?.tip === 'Tema 1 · Test · Magnitudes', JSON.stringify(cTest));
  const cN1 = cab.find((c) => c.k === 'lab:n1'), cV7 = cab.find((c) => c.k === 'lab:v7'), cPc = cab.find((c) => c.k === 'pct:circ');
  ok('F27 · laboratorio: «Evaluación · Nivel 1: …» y «% realizado» con nombre claro y laboratorio en el tooltip', cN1?.tipo === 'Evaluación' && /^Nivel 1: /.test(cN1.corto) && /^Circuitos · laboratorio · Evaluación · Nivel 1/.test(cN1.tip) && cV7?.tipo === 'Evaluación' && /^Vivienda · laboratorio/.test(cV7.tip) && cPc?.tipo === '% realizado' && /^Circuitos · laboratorio/.test(cPc.tip), JSON.stringify([cN1, cV7, cPc]));
  const grupos0 = await pg.$$eval('#apTablaW th.ap-g', (L) => L.map((x) => x.textContent.trim()));
  const dbgHead = grupos0.length ? '' : await pg.$eval('#apTablaW thead', (h) => h.innerHTML.slice(0, 400)).catch((e) => String(e));
  ok('F27 · las columnas van agrupadas: Tema 1, Tema 2, Tema 3… y después un grupo por laboratorio (Circuitos, Vivienda)', ['Tema 1', 'Tema 2', 'Tema 3'].every((t) => grupos0.includes(t)) && grupos0.indexOf('Circuitos · laboratorio') > grupos0.indexOf('Tema 3') && grupos0.indexOf('Vivienda · laboratorio') > grupos0.indexOf('Circuitos · laboratorio'), JSON.stringify(grupos0) + dbgHead);
  const mediaOk = await pg.evaluate(() => {
    const ths = [...document.querySelectorAll('#apTablaW th.ap-col')]; const i = ths.findIndex((t) => t.dataset.col === 'med:tema-1'); if (i < 0) return 'sin columna de media del tema 1';
    const fuentes = ths.slice(0, i).map((t) => t.dataset.col); let malos = [];
    for (let n = 1; n <= 8; n++) {
      const v = fuentes.map((k) => document.querySelector(`td[data-celda="${k}"][data-n="${n}"]`)?.textContent.trim()).filter((x) => /^\d+([.,]\d+)?$/.test(x || '')).map((x) => parseFloat(x.replace(',', '.')));
      const m = document.querySelector(`td[data-media="tema-1"][data-n="${n}"]`)?.textContent.trim();
      const esp = v.length ? Math.round(100 * v.reduce((a, b) => a + b, 0) / v.length) / 100 : null;
      if ((esp === null) !== (!/\d/.test(m || ''))) malos.push(n + ':' + m + '≠' + esp); else if (esp !== null && Math.abs(parseFloat(m.replace(',', '.')) - esp) > 0.006) malos.push(n + ':' + m + '≠' + esp);
    }
    return malos.length ? malos.join(' ') : 'ok';
  });
  ok('F27 · la columna «Media» del tema 1 es la media de las notas de sus actividades que cuentan (por nº de lista)', mediaOk === 'ok', mediaOk);
  // exportación: el CSV tiene EXACTAMENTE las columnas que se ven, en el mismo orden y con los mismos nombres
  const leerCsv = (t) => { const R = []; let f = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === ';') { f.push(c); c = ''; } else if (ch === '\n') { f.push(c.replace(/\r$/, '')); R.push(f); f = []; c = ''; } else c += ch; } if (c || f.length) { f.push(c); R.push(f); } return R; };
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }), pg.locator('[data-ap=csvNotas]:visible').first().click()]);
  const csvTxt = (await import('node:fs')).readFileSync(await dl.path(), 'utf8').replace(/^\ufeff/, '');
  const R = leerCsv(csvTxt); const tips = await pg.$$eval('#apTablaW th.ap-col', (L) => L.map((x) => x.dataset.nombre));
  ok('F27 · el CSV de la tabla repite las columnas visibles, en el mismo orden y con el mismo nombre completo', R[0][0] === 'Nº' && JSON.stringify(R[0].slice(1)) === JSON.stringify(tips) && R.length >= 9 && R.every((f) => f.length === R[0].length), `filas con otra anchura: ${R.map((f, i) => (f.length === R[0].length ? '' : i + ':' + f.length)).filter(Boolean).join(',')} · ${R[0].length} cols · ${R.length} filas · ${R[0].slice(1).map((x, i) => (x === tips[i] ? '' : i + ':' + x + '≠' + tips[i])).filter(Boolean).slice(0, 2).join(' ')}`);
  const iN1 = R[0].findIndex((x) => /Evaluación · Nivel 1/.test(x)); const iP = R[0].findIndex((x) => /^Circuitos · laboratorio · % realizado/.test(x));
  ok('F27 · el CSV lleva el % realizado con «%» y las notas con coma decimal (sin ids internos en la cabecera)', iP > 0 && /^\d+ %$/.test(R[1][iP]) && iN1 > 0 && !R[0].some((x) => /(^|\W)(lab:|pct:|med:)/.test(x)), R[0].join(' | ').slice(0, 300));
  ok('F27 · botones «Copiar», «Imprimir» y «Medias» junto a la exportación', !!(await pg.$('[data-ap=copiarNotas]')) && !!(await pg.$('[data-ap=imprimirNotas]')) && !!(await pg.$('[data-ap=medias]')));
  await pg.locator('[data-ap=medias]:visible').first().click(); await pg.waitForFunction(() => !document.querySelector('#apTablaW th[data-col^="med:"]'), null, { timeout: 8000 });
  ok('F27 · «Medias» apagado quita las columnas de media (solo presentación)', true);
  await pg.locator('[data-ap=medias]:visible').first().click(); await pg.waitForSelector('#apTablaW th[data-col^="med:"]', { timeout: 8000, state: 'attached' });
  await pg.waitForTimeout(300);

  // ---- «Se evalúa» desde el cuaderno (lista «sin nota»): la columna vuelve con la MISMA nota
  await pg.evaluate(() => { document.querySelectorAll('.ap-labs-no').forEach((d) => d.setAttribute('open', '')); });
  await pg.$$eval('.ap-labs-no-l li[data-col=\"lab:c13\"] [data-ap=evalToggle]', (L) => (L.find((b) => b.getClientRects().length && b.offsetParent !== null) || L[0]).click());
  await esperarCols(() => !!document.querySelector('th[data-col="lab:c13"]'));
  const lista1 = await listaCfg();
  ok('F27 · «Se evalúa» se guarda como «+lab:c13» en config/secciones · asig["noeval:eee"]', JSON.stringify(lista1) === JSON.stringify(['+lab:c13']), JSON.stringify(lista1));
  ok('F27 · al evaluar c13 vuelve su columna de nota (con «Cuenta» activo)', (await estado('lab:c13')) === 'true');
  const notasC13 = []; for (let n = 1; n <= 8; n++) notasC13.push(await textoCelda('lab:c13', n));
  ok('F27 · las notas de c13 son las de las entregas (no vacías donde había nota)', notasC13.filter((t) => /\d/.test(t)).length >= 5, notasC13.join('|'));
  await pg.$eval('th[data-col="lab:c13"] [data-ap=evalToggle]', (b) => b.click());
  await esperarCols(() => !document.querySelector('th[data-col="lab:c13"]'));
  ok('F27 · «No se evalúa» de nuevo: la columna sale otra vez de la tabla y la marca vuelve a ser la de por defecto', JSON.stringify(await listaCfg()) === JSON.stringify([]) );
  await pg.evaluate(() => { document.querySelectorAll('.ap-labs-no').forEach((d) => d.setAttribute('open', '')); });
  await pg.$$eval('.ap-labs-no-l li[data-col=\"lab:c13\"] [data-ap=evalToggle]', (L) => (L.find((b) => b.getClientRects().length && b.offsetParent !== null) || L[0]).click());
  await esperarCols(() => !!document.querySelector('th[data-col="lab:c13"]'));
  const notasC13b = []; for (let n = 1; n <= 8; n++) notasC13b.push(await textoCelda('lab:c13', n));
  ok('F27 · al volver a evaluarla reaparece la columna con exactamente las mismas notas', JSON.stringify(notasC13) === JSON.stringify(notasC13b));

  // ---- marca explícita «No cuenta» del profesor (la de siempre) sobre una práctica evaluable: se respeta y se puede deshacer
  await pg.$eval('th[data-col="lab:n1"] [data-ap=evalToggle]', (b) => b.click());
  await esperarCols(() => !document.querySelector('th[data-col="lab:n1"]'));
  const lista2 = await listaCfg();
  ok('F27 · «No cuenta» sobre la evaluación n1 se guarda como «lab:n1» (y c13 sigue como «+lab:c13»)', JSON.stringify(lista2) === JSON.stringify(['+lab:c13', 'lab:n1']), JSON.stringify(lista2));
  await pg.evaluate(() => { document.querySelectorAll('.ap-labs-no').forEach((d) => d.setAttribute('open', '')); });
  await pg.$$eval('.ap-labs-no-l li[data-col=\"lab:n1\"] [data-ap=evalToggle]', (L) => (L.find((b) => b.getClientRects().length && b.offsetParent !== null) || L[0]).click());
  await esperarCols(() => !!document.querySelector('th[data-col="lab:n1"]'));
  ok('F27 · y n1 vuelve con «Se evalúa» (la marca explícita se limpia)', JSON.stringify(await listaCfg()) === JSON.stringify(['+lab:c13']));
  for (const k of ['lab:c13']) { await pg.$eval(`th[data-col="${k}"] [data-ap=evalToggle]`, (b) => b.click()); await esperarCols(() => !document.querySelector('th[data-col="lab:c13"]')); }

  // ---- una marca antigua «No cuenta» sobre un examen del aula se sigue respetando
  await pg.$eval('th[data-col="evTarea1"] [data-ap=evalToggle]', (b) => b.click());
  await esperarCols(() => document.querySelector('th[data-col="evTarea1"] [data-ap=evalToggle]')?.getAttribute('aria-pressed') === 'false');
  ok('F27 · en el aula «No cuenta» sigue guardándose igual (clave sin prefijo)', JSON.stringify(await listaCfg()) === JSON.stringify(['evTarea1']), JSON.stringify(await listaCfg()));
  ok('F27 · en «Todo el trabajo» se siguen viendo las columnas del aula que no cuentan (tachadas)', !!(await pg.$('th.ap-noeval[data-col="evTarea1"]')));
  await shot('marcas_escritorio');

  // ---- «Evaluable»: solo lo que cuenta
  await pg.locator('[data-ap=vistaEval][data-v=evaluable]:visible').first().click(); await pg.waitForSelector('.ap-eval-info', { timeout: 10000 }); await tachar(); await pg.waitForTimeout(400);
  const colsEv = await colsT();
  ok('F27 · «Evaluable» deja exámenes, test y la evaluación 3D (n1, v7) y sus % de laboratorio; sin la tarea que no cuenta ni c13/a2/v6', !colsEv.includes('evTarea1') && !colsEv.includes('lab:c13') && !colsEv.includes('lab:a2') && ['evTest1', 'evExam1', 'lab:n1', 'pct:circ'].every((k) => colsEv.includes(k)), colsEv.join(','));
  await shot('vista_escritorio');

  // ---- «Ver todo» de un alumno: listado apilado por categoría
  await pg.$eval('#apTablaW [data-ap=verAlumno][data-n="2"]', (b) => b.click()); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 }); await pg.waitForTimeout(300);
  const cats = await pg.$$eval('#apDetalle .ap-al-cat summary span', (L) => L.map((x) => x.textContent));
  ok('F27 · «Ver todo» del nº 02 en «Evaluable»: Test, Exámenes (con la evaluación 3D) y el % de laboratorio', ['Test', 'Exámenes'].every((x) => cats.includes(x)) && !!(await pg.$('#apDetalle .ap-al-f[data-celda="lab:n1"]')) && !!(await pg.$('#apDetalle .ap-al-f[data-celda="pct:circ"]')), JSON.stringify(cats));
  await shot('alumno_escritorio');
  await pg.locator('[data-ap=vistaEval][data-v=todo]:visible').first().click(); await pg.waitForTimeout(500);
  await pg.$eval('#apTablaW [data-ap=verAlumno][data-n="2"]', (b) => b.click()); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 });
  const catsTodo = await pg.$$eval('#apDetalle .ap-al-cat summary span', (L) => L.map((x) => x.textContent));
  const noCuentaTxt = await pg.$$eval('#apDetalle .ap-al-no', (L) => L.map((x) => x.textContent));
  ok('F27 · en «Todo el trabajo» el listado incluye Laboratorio con las prácticas que no se evalúan (c13, a2, v6) marcadas «No se evalúa»', catsTodo.includes('Laboratorio') && noCuentaTxt.filter((t) => /No se evalúa/.test(t)).length >= 3 && !!(await pg.$('#apDetalle .ap-al-f[data-celda="lab:c13"]')), JSON.stringify(catsTodo) + ' · ' + noCuentaTxt.join(','));
  await pg.click('#apDetalle .ap-al-cat summary:has-text("Laboratorio")'); await pg.waitForTimeout(200);
  ok('F27 · las categorías se pliegan', !(await pg.$eval('#apDetalle .ap-al-cat:has(summary:has-text("Laboratorio"))', (d) => d.open)));
  await pg.click('#apDetalle .ap-al-cat summary:has-text("Laboratorio")');
  await pg.click('#apDetalle .ap-al-f[data-celda="evExam1"]'); await pg.waitForTimeout(500);
  ok('F27 · desde el listado se abre la casilla para calificar como siempre', /Examen tema 1/.test(await pg.textContent('#apDetalle')));
  // la entrega de una práctica sin nota sigue abriéndose desde el listado (nada se pierde)
  await pg.$eval('#apTablaW [data-ap=verAlumno][data-n="2"]', (b) => b.click()); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 });
  await pg.click('#apDetalle .ap-al-f[data-celda="lab:c13"]'); await pg.waitForTimeout(600);
  { const tx = await pg.textContent('#apDetalle'); ok('F27 · la entrega de c13 (que no se evalúa) sigue pudiéndose abrir y ver', /LED protegido/.test(tx), tx.replace(/\s+/g, ' ').slice(0, 200)); }

  // ---- móvil
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ap=vistaEval][data-v=evaluable]')].find((x) => x.getClientRects().length) || document.querySelector('#apDetalle [data-ap=volverAl]'); b?.click(); }); await pg.waitForTimeout(400);
  await pg.locator('[data-ap=vistaEval][data-v=evaluable]:visible').first().click(); await pg.waitForTimeout(400);
  await pg.setViewportSize({ width: 390, height: 844 }); await abrir();
  await shot('vista_movil'); await shotCabecera('selector_movil');
  await pg.$eval('#apTablaW [data-ap=verAlumno][data-n="2"]', (b) => b.click()); await pg.waitForSelector('#apDetalle .ap-al-cat', { timeout: 10000 });
  await pg.evaluate(() => document.querySelector('#apDetalle')?.scrollIntoView({ block: 'start' })); await pg.waitForTimeout(500);
  const desb = await pg.evaluate(() => Math.max(0, document.querySelector('#apDetalle').scrollWidth - document.querySelector('#apDetalle').clientWidth));
  ok('F27 · móvil: el listado del alumno no necesita scroll lateral', desb <= 2, String(desb));
  await shot('alumno_movil');
  await pg.setViewportSize({ width: 1440, height: 900 });

  // ---- el icono «Se evalúa / No se evalúa» junto al candado en cada laboratorio (vista del profesor)
  await irLab('#eee/circuitos', '[data-lceval]');
  const ev = (k) => `[data-lceval="${k}"]`;
  const pr = (sel) => pg.getAttribute(sel, 'aria-pressed');
  ok('F27 · circuitos (guiadas): junto a cada candado hay un icono «Se evalúa» y por defecto está en «No se evalúa»', (await pg.$$('.cx-card-h .cx-cand[data-lock] + .lc-eval')).length >= 10 && (await pr(ev('lab:c13,lab:a13'))) === 'false');
  await pg.click('.cx-htabs a[href="#eee/circuitos/evaluacion"]'); await pg.waitForSelector(ev('lab:n1'), { timeout: 20000 });
  ok('F27 · circuitos (evaluación): el nivel evaluable viene en «Se evalúa» por defecto', (await pr(ev('lab:n1'))) === 'true' && (await pg.$$('.cx-card-h .cx-cand[data-lock] + .lc-eval')).length === (await pg.$$('.cx-evcard')).length, String((await pg.$$('.cx-card-h .cx-cand[data-lock] + .lc-eval')).length) + ' / ' + (await pr(ev('lab:n1'))));
  const aria = await pg.getAttribute(ev('lab:n1'), 'aria-label');
  ok('F27 · el icono lleva texto accesible (aria-label y title)', /se evalúa/i.test(aria) && !!(await pg.getAttribute(ev('lab:n1'), 'title')));
  await pg.click(ev('lab:n1')); await pg.waitForSelector(ev('lab:n1') + '[aria-pressed="false"]', { timeout: 15000 });
  ok('F27 · apagar la evaluación n1 desde el laboratorio guarda «lab:n1» en la lista de la asignatura', (await listaCfg()).includes('lab:n1'), JSON.stringify(await listaCfg()));
  await pg.click(ev('lab:n1')); await pg.waitForSelector(ev('lab:n1') + '[aria-pressed="true"]', { timeout: 15000 });
  await pg.click('.cx-htabs a[href="#eee/circuitos"]'); await pg.waitForSelector(ev('lab:c13,lab:a13'), { timeout: 20000 });
  await pg.click(ev('lab:c13,lab:a13')); await pg.waitForSelector(ev('lab:c13,lab:a13') + '[aria-pressed="true"]', { timeout: 15000 });
  const lista3 = await listaCfg();
  ok('F27 · evaluar una práctica guiada desde el laboratorio marca su guiada y su autónoma (+lab:c13 y +lab:a13)', lista3.includes('+lab:c13') && lista3.includes('+lab:a13'), JSON.stringify(lista3));
  await irLab('#eee/vivienda', '[data-lceval="lab:v6"]');
  ok('F27 · vivienda (prácticas): icono junto al candado, por defecto «No se evalúa» (comparten el registro v6)', (await pg.$$('.cx-card-h .cx-cand[data-prlock] + .lc-eval')).length >= 7 && (await pr('[data-lceval="lab:v6"]')) === 'false');
  await pg.evaluate(() => { location.hash = '#eee/vivienda/evaluacion'; }); await pg.waitForSelector('[data-lceval="lab:v7"]', { timeout: 30000 }).catch(() => { });
  ok('F27 · vivienda (evaluación): los tres niveles vienen en «Se evalúa»', (await pg.$$('[data-lceval^="lab:v"][aria-pressed="true"]')).length >= 3);
  await irLab('#eee/esp32', '.cards .card');
  ok('F27 · ESP32: cada proyecto lleva su icono «Se evalúa» junto al candado, por defecto «No se evalúa»', (await pg.$$('.card .lc-eval')).length >= 3 && (await pg.$$eval('.card .lc-eval', (L) => L.every((b) => b.getAttribute('aria-pressed') === 'false'))));
  await shotLab('lab_esp32');
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(400); await shotLab('lab_esp32_movil'); await pg.setViewportSize({ width: 1440, height: 900 });
  await irLab('#eee/circuitos', '[data-lceval]'); await shotLab('lab_circuitos');
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(400); await shotLab('lab_circuitos_movil'); await pg.setViewportSize({ width: 1440, height: 900 });
  // dejar la lista como al empezar las comprobaciones finales: quitar +lab:c13/a13 y la marca del aula
  await abrir();
  const lst = await listaCfg(); ok('F27 · el cuaderno recoge la marca hecha desde el laboratorio (c13 y a13 vuelven a tener columna)', (await colsT()).includes('lab:c13'), JSON.stringify(lst));

  // ---- volver a la situación inicial y comprobar que NINGÚN dato de alumno ha cambiado
  await pg.locator('[data-ap=vistaEval][data-v=todo]:visible').first().click().catch(() => { });
  const datos1 = await foto();
  ok('F27 · evaluar / no evaluar prácticas no cambia ningún dato de alumno (trabajos, notas, entregas, intentos… mismos campos y mismo updateTime)', datos1 === datos0, datos1 === datos0 ? `${JSON.parse(datos0).trabajos.length} trabajos · ${JSON.parse(datos0).notas.length} notas · ${JSON.parse(datos0).entregas.length} entregas` : 'CAMBIOS');
  const conf2 = await docREST('config/secciones');
  const claves = Object.keys(conf2.fields?.asig?.mapValue?.fields || {});
  ok('F27 · config/secciones solo gana la clave noeval:eee (las secciones de la asignatura no se tocan)', JSON.stringify(claves) === JSON.stringify(['noeval:eee']), claves.join(','));
  await pg.reload(); await pg.waitForSelector('[data-ap-f=gGrupo], [data-co=cerrar]', { timeout: 30000 }); if (await pg.$('[data-co=cerrar]')) await pg.click('[data-co=cerrar]');
  await abrir();
  ok('F27 · tras recargar se conservan las marcas (c13 se evalúa por la marca, la tarea del aula no cuenta, n1 sí)', (await estado('lab:c13')) === 'true' && (await estado('evTarea1')) === 'false' && (await estado('lab:n1')) === 'true');

  // ---- el alumno abre su aula igual (la marca no le cambia nada)
  const A = await T.alumno(T.GE, 2, '432100', { width: 1280, height: 900 });
  await A.pg.goto(BASE + '#trabajo/evExam1');
  const vio = await A.pg.waitForFunction(() => { const s = document.body.innerText || ''; return /Examen tema 1/.test(s) && /entregado|Aprobado|Suspenso/i.test(s) && !document.querySelector('#aula [data-au=empezar], .au-page [data-au=empezar]'); }, null, { timeout: 20000 }).then(() => true, () => false);
  ok('F27 · el alumno sigue abriendo su examen entregado como siempre', vio, vio ? '' : (await A.pg.evaluate(() => [...document.querySelectorAll('[data-au=empezar]')].length + ' empezar · ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 200))));
  await A.ctx.close();
}
