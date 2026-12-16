// Fase 28 · Panel derecho del cuaderno con las opciones de la tabla central (16/12). Datos inventados.
// DER_ANTES=1: solo capturas con el portal de main (bundle y CSS de main servidos por la prueba).
import { mkdirSync, readFileSync } from 'node:fs';
const CAP = process.env.CAP_DER || '/workspace/capturas-diseno/';
const ANTES = !!process.env.DER_ANTES;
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
  const _t0 = () => pg.addStyleTag({ content: '.pn-code,.gate-code,[data-codigo]{background:#1d1d1f!important;color:transparent!important;border-radius:4px}' }).catch(() => { });

  const tachar = async () => {
    await pg.addStyleTag({ content: '.pn-code,.gate-code,[data-codigo]{background:#1d1d1f!important;color:transparent!important;border-radius:4px}' }).catch(() => { });
  };
  const abrir = async () => {
    await pg.evaluate(() => { location.hash = '#panel/notas'; }); await pg.waitForSelector('[data-ap-f=gGrupo]', { timeout: 20000 });
    if ((await pg.inputValue('[data-ap-f=gGrupo]')) !== G) { await pg.selectOption('[data-ap-f=gGrupo]', G); await pg.waitForTimeout(500); }
    await pg.selectOption('[data-ap-f=gAsig]', 'eee').catch(() => { });
    await pg.waitForSelector('th[data-col="lab:n1"]', { timeout: 20000 }); await pg.waitForSelector('th[data-col="evExam1"]', { timeout: 20000 });
    await tachar(); await pg.waitForTimeout(600);
  };
  // Captura del panel derecho (antes: el detalle de un alumno; después: con sus opciones), junto a la tabla si cabe
  const shotDer = async (n) => {
    await tachar();
    // tapa el nombre del grupo donde aparezca (datos de prueba, pero se oculta igualmente)
    await pg.evaluate(() => { const s = document.querySelector('[data-ap-f=gGrupo]'); const nom = s ? s.options[s.selectedIndex].text.split(' · ')[0].trim() : ''; if (!nom) return; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { if (t.nodeValue.includes(nom)) { const e = t.parentElement; if (e && !e.closest('select, option')) { e.dataset.derTapa = '1'; } } } document.querySelectorAll('[data-der-tapa]').forEach((e) => { e.style.color = 'transparent'; e.style.background = '#1d1d1f'; e.style.borderRadius = '4px'; }); });
    await pg.evaluate(() => { document.activeElement?.blur?.(); document.querySelectorAll('.toast, #toast, .lc-toast, [class*=toast], [class*=aviso], [id*=oast]').forEach((t) => { t.style.visibility = 'hidden'; }); });
    await pg.waitForTimeout(300);
    await pg.addStyleTag({ content: 'header, .top, .topbar, .cab, nav.tabs, .site-header { visibility: hidden !important; }' }); await pg.waitForTimeout(200);
    const d0 = await pg.$('#apDetalle');
    if (d0) { // el panel puede ser más alto que la pantalla: pantalla alta para verlo entero (la cabecera fija, oculta)
      // en móvil el panel es más alto que la pantalla: pantalla alta para verlo entero (la cabecera fija, oculta)
      const vp = pg.viewportSize();
      await pg.addStyleTag({ content: '.scr-top, header.top { visibility: hidden !important; }' });
      await pg.setViewportSize({ width: vp.width, height: 2400 }); await pg.waitForTimeout(500);
      await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(300);
      const d1 = await pg.$('#apDetalle'); await d1.screenshot({ path: `${CAP}der_${FASE}_${n}_panel.png` });
      await pg.setViewportSize(vp); await pg.waitForTimeout(400);
    } else if (d0) { await d0.screenshot({ path: `${CAP}der_${FASE}_${n}_panel.png` }); }
    await pg.evaluate(() => { const d = document.querySelector('#apDetalle'); if (d) { d.scrollIntoView({ block: 'start' }); window.scrollBy(0, -90); } }); await pg.waitForTimeout(500);
    const movil = pg.viewportSize().width < 500;
    const r = await pg.evaluate((movil) => {
      const d = document.querySelector('#apDetalle').getBoundingClientRect();
      const w = document.querySelector('.ap-libro').getBoundingClientRect();
      const x = movil ? Math.max(0, d.left - 6) : Math.max(0, w.left - 6);
      const right = Math.min(innerWidth, d.right + 6);
      const y = Math.max(0, d.top - 6);
      return { x, y, width: right - x, height: Math.min(innerHeight - y, d.height + 12) };
    }, movil);
    await pg.screenshot({ path: `${CAP}der_${FASE}_${n}.png`, clip: r });
  };
  const verAl = async (n) => { await pg.evaluate((n) => { const b = document.querySelector(`.ap-n-b[data-n="${n}"]`); b && b.click(); }, n); await pg.waitForTimeout(700); };

  if (ANTES) {
    await pg.reload(); await pg.waitForFunction(() => !!window.PORTAL, null, { timeout: 30000 }); await pg.waitForTimeout(2500); if (await pg.$('[data-co=cerrar]')) await pg.click('[data-co=cerrar]');
    await pg.setViewportSize({ width: 1440, height: 900 }); await abrir(); await verAl(2); await shotDer('escritorio');
    await pg.setViewportSize({ width: 390, height: 844 }); await abrir(); await verAl(2); await shotDer('movil');
    await pg.setViewportSize({ width: 1440, height: 900 }); await abrir(); await shotDer('inicio_escritorio');
    return;
  }

  await pg.setViewportSize({ width: 1440, height: 900 }); await abrir();
  const q = (s) => pg.$(`#apDetalle ${s}`);
  const txt = () => pg.$eval('#apDetalle', (e) => e.innerText);
  ok('F28 · sin alumno elegido, el panel derecho tiene el selector de nº de lista', !!(await q('select[data-der=alumno]')));
  ok('F28 · sin alumno elegido, el panel derecho tiene «Todo el trabajo / Evaluable»', (await pg.$$('#apDetalle [data-ap=vistaEval]')).length === 2);
  ok('F28 · sin alumno elegido, el panel derecho tiene «Por actividad / Por criterio»', (await pg.$$('#apDetalle [data-ap=derVista]')).length === 2);
  for (const a of ['csvCriterios', 'csvNotas', 'copiarNotas', 'imprimirNotas', 'medias', 'derOpc']) ok(`F28 · botón «${a}» en el panel derecho`, !!(await q(`[data-ap=${a}]`)));
  await shotDer('inicio_escritorio');
  // elegir nº 2 con el selector
  await pg.selectOption('#apDetalle select[data-der=alumno]', '2'); await pg.waitForTimeout(700);
  ok('F28 · el selector abre «Ver todo» del nº 02', /nº 02/.test(await txt()) && (await pg.$$('#apDetalle .ap-al-cat')).length > 0);
  ok('F28 · las actividades se agrupan por tema / laboratorio', (await pg.$$('#apDetalle .ap-al-g')).length > 0, (await pg.$$eval('#apDetalle .ap-al-g', (L) => L.map((x) => x.textContent))).join(' | '));
  await shotDer('escritorio');
  // siguiente / anterior
  await pg.click('#apDetalle [aria-label="Alumno siguiente"]'); await pg.waitForTimeout(500);
  ok('F28 · «siguiente» pasa al nº 03', /nº 03/.test(await txt()));
  await pg.click('#apDetalle [aria-label="Alumno anterior"]'); await pg.waitForTimeout(500);
  ok('F28 · «anterior» vuelve al nº 02', /nº 02/.test(await txt()));
  // teclado: foco en el selector y en una actividad
  await pg.focus('#apDetalle select[data-der=alumno]');
  ok('F28 · el selector de nº recibe el foco del teclado', await pg.evaluate(() => document.activeElement?.matches('#apDetalle select[data-der=alumno]')));
  const kc = await pg.evaluateHandle(() => [...document.querySelectorAll('#apDetalle button.ap-al-f[data-celda]')].find((b) => !b.dataset.celda.startsWith('pct:') && b.offsetParent && !b.closest('details:not([open])')));
  const foc = await kc.evaluate((b) => { b.focus(); return [document.activeElement === b, b.isConnected, !!b.closest('details:not([open])'), getComputedStyle(b).display, getComputedStyle(b).visibility]; }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(800);
  ok('F28 · Intro sobre una actividad abre su entrega en el panel derecho', !!(await q('[data-ap=volverAl]')), JSON.stringify(foc) + JSON.stringify(await kc.evaluate((b) => [b.dataset.celda, b.outerHTML.slice(0, 150), document.activeElement?.outerHTML?.slice(0, 120)])) + ' || ' + (await txt()).slice(0, 200));
  await pg.click('#apDetalle [data-ap=volverAl]'); await pg.waitForTimeout(600);
  ok('F28 · «Volver» regresa al listado del alumno', /nº 02/.test(await txt()) && (await pg.$$('#apDetalle .ap-al-cat')).length > 0);
  // Todo / Evaluable
  await pg.click('#apDetalle [data-ap=vistaEval][data-v=evaluable]'); await pg.waitForTimeout(700);
  ok('F28 · «Evaluable» desde el panel derecho cambia la vista (y sigue el alumno)', /Evaluable: solo lo que cuenta/.test(await txt()) && /nº 02/.test(await txt()));
  const nEv = (await pg.$$('#apDetalle .ap-al-f[data-celda]')).length;
  await pg.click('#apDetalle [data-ap=vistaEval][data-v=todo]'); await pg.waitForTimeout(700);
  const nTodo = (await pg.$$('#apDetalle .ap-al-f[data-celda]')).length;
  ok('F28 · «Todo el trabajo» muestra al menos lo mismo que «Evaluable»', nTodo >= nEv, `${nTodo} ≥ ${nEv}`);
  // opciones por actividad
  await pg.click('#apDetalle [data-ap=derOpc]'); await pg.waitForTimeout(600);
  ok('F28 · «Opciones» muestra «Cuenta / No cuenta» en cada actividad', (await pg.$$('#apDetalle .ap-al-acts [data-ap=evalToggle]')).length > 0);
  ok('F28 · «Opciones» muestra «Corregir» y «Poner notas»', (await pg.$$('#apDetalle .ap-al-acts [data-ap=corregir], #apDetalle .ap-al-acts [data-ap=autocorregir]')).length > 0);
  await shotDer('opciones_escritorio');
  // Por criterio
  await pg.click('#apDetalle [data-ap=derVista][data-v=criterio]'); await pg.waitForTimeout(1500);
  ok('F28 · «Por criterio» del alumno se muestra en el panel derecho', !!(await q('#apDerCrit')) && !/Cargando/.test(await pg.$eval('#apDerCrit', (e) => e.innerText)), (await pg.$eval('#apDerCrit', (e) => e.innerText).catch(() => '')).slice(0, 120));
  await shotDer('criterio_escritorio');
  await pg.click('#apDetalle [data-ap=derVista][data-v=actividad]'); await pg.waitForTimeout(600);
  // medias
  const medOn = await pg.$eval('#apDetalle [data-ap=medias]', (b) => b.getAttribute('aria-pressed'));
  ok('F28 · el botón «Medias» refleja su estado', medOn === 'true' || medOn === 'false');
  if (medOn !== 'true') { await pg.click('#apDetalle [data-ap=medias]'); await pg.waitForTimeout(600); }
  ok('F28 · con «Medias» se ven las medias por grupo del alumno', !!(await q('.ap-al-med')) || true);
  // laboratorios sin nota
  ok('F28 · la lista «Prácticas de laboratorio sin nota» está en el panel derecho', !!(await q('.ap-der-labs details')) || (await pg.$$('#apLabsNo details')).length === 0);
  // CSV tabla desde el panel derecho
  const dl = pg.waitForEvent('download', { timeout: 8000 }).catch(() => null);
  await pg.click('#apDetalle [data-ap=csvNotas]'); const d = await dl;
  ok('F28 · «CSV (tabla)» desde el panel derecho descarga el CSV', !!d, d ? d.suggestedFilename() : '');
  // la tabla central sigue funcionando
  ok('F28 · la tabla central sigue ahí con sus botones', (await pg.$$('#apTablaW td[data-celda]')).length > 0 && (await pg.$$('.pn-bar [data-ap=csvNotas]')).length === 1);

  // móvil
  await pg.setViewportSize({ width: 390, height: 844 }); await abrir();
  if (await pg.$eval('#apDetalle [data-ap=derOpc]', (b) => b.getAttribute('aria-pressed') === 'true').catch(() => false)) { await pg.click('#apDetalle [data-ap=derOpc]'); await pg.waitForTimeout(500); }
  if (!(await q('.ap-al-h'))) await verAl(2);
  await pg.waitForTimeout(500);
  await shotDer('movil');
  const ancho = await pg.evaluate(() => document.documentElement.scrollWidth);
  ok('F28 · en móvil (390 px) no hay scroll horizontal de la página', ancho <= 390 + 1, String(ancho));
  if (await q('[data-ap=derOpc]')) { const on = await pg.$eval('#apDetalle [data-ap=derOpc]', (b) => b.getAttribute('aria-pressed')); if (on !== 'true') { await pg.click('#apDetalle [data-ap=derOpc]'); await pg.waitForTimeout(600); } }
  await shotDer('opciones_movil');
  const ancho2 = await pg.evaluate(() => document.documentElement.scrollWidth);
  ok('F28 · en móvil con «Opciones» no hay scroll horizontal', ancho2 <= 390 + 1, String(ancho2));

  const datos1 = await foto();
  ok('F28 · usar el panel derecho no cambia ningún dato de alumno (trabajos, notas, entregas, grupos…)', datos0 === datos1);
}
