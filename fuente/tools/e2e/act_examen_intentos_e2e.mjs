// E2E con emuladores (Auth + Firestore) del examen de «Cables» con OPORTUNIDADES (aula real, no simulada):
// el profesor asigna y abre el examen (1 oportunidad por defecto); el alumno lo hace y se registra la entrega con su nota;
// recargar a mitad gasta el intento; el profesor sube las oportunidades (todos / un alumno) y no se pierde nada.
//   bash e2e/run_examen.sh
import { chromium } from 'playwright-core';
const FSP = process.env.E2E_FS_PORT || '8391', AUP = process.env.E2E_AUTH_PORT || '9401';
const BASE = process.env.PORTAL_BASE || 'http://127.0.0.1:8778/index.html'; const PROJ = 'demo-portal'; const OUT = process.env.OUT || '/tmp';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let fallos = 0; const ok = (c, t, i = '') => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); if (!c) fallos++; };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet/i.test(t);
const PROMPT = [];
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
await fetch(`${REST}/config/secciones`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { activas: { arrayValue: { values: [] } } } }) });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('**/js/firebase-config.js*', r => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  const pg = await ctx.newPage(); await pg.addInitScript(() => { window.__dialogosNativos = true; });
  pg.on('console', m => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', e => errores.push(`[${nombre}] pageerror: ${e.message}`));
  pg.on('dialog', d => d.type() === 'prompt' ? d.accept(PROMPT.length ? PROMPT.shift() : d.defaultValue()) : d.accept());
  return { ctx, pg };
}
const gateListo = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 60000 });
async function loginProfe(pg, email) {
  await gateListo(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const existe = pop.locator(`text=${email}`);
  if (await existe.count()) await existe.first().click(); else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) {
  await gateListo(pg); await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go');
}
const campo = (d, k) => { const f = d?.fields?.[k]; return f && (f.stringValue ?? f.integerValue ?? f.doubleValue ?? f.booleanValue ?? f); };
const trabajo = async (item, g, n) => (await fetch(`${REST}/trabajos/${item}_${g}_${n}`, owner)).json();
const intentosDe = (d) => (d?.fields?.datos?.mapValue?.fields?.examen?.mapValue?.fields?.intentos?.arrayValue?.values || []).map((v) => { const f = v.mapValue.fields; return { k: +f.k.integerValue, a: +f.a.integerValue, t: +f.t.integerValue }; });
const empezados = (d) => +(d?.fields?.datos?.mapValue?.fields?.examen?.mapValue?.fields?.empezados?.integerValue || 0);
const lado = (pg) => pg.locator('#acLado').innerText();
// Contesta todo el examen; acierta (bien=true) o deja todo a propósito mal (bien=false). Devuelve nº de preguntas.
async function haceExamen(pg, bien = true, { hasta = 99 } = {}) {
  let n = 0;
  for (let i = 0; i < Math.min(60, hasta); i++) {
    if ((await pg.evaluate(() => window.__act.estado.fase)) !== 'ronda') break;
    const R = await pg.evaluate(() => { const r = window.__act.ronda(); return r && { tipo: r.tipo, ok: r.ok, k: (r.correctas || [r.correcta])[0], n: (r.opciones || []).length, mal: r.ok ? window.__act.def.objetos.map((o) => o.id).find((id) => !r.ok.includes(id)) : null }; });
    if (!R) break;
    if (R.tipo === 'objeto') await pg.click(`#acLado [data-ac="pieza"][data-id="${bien ? R.ok[0] : R.mal}"]`);
    else if (R.tipo === 'colores') { for (const [bb, c] of [['L', bien ? 'marron' : 'azul'], ['N', bien ? 'azul' : 'marron'], ['PE', 'tierra']]) await pg.click(`#acLado [data-ac="col"][data-b="${bb}"][data-c="${c}"]`); await pg.click('#acLado [data-ac="comprobar"]'); }
    else await pg.click(`#acLado [data-ac="op"][data-k="${bien ? R.k : (R.k + 1) % R.n}"]`);
    await pg.waitForTimeout(250); n++;
  }
  return n;
}
try {
  // ---- profesor: curso, grupo, asignar el examen y abrirlo
  const P = await contexto('profesor'); await P.pg.goto(BASE); await loginProfe(P.pg, 'profe@test.es');
  await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 }); await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
  await P.pg.check('#apCursoForm [name=asig][value=eee]'); await P.pg.click('#apCursoForm button[type=submit]');
  await P.pg.waitForSelector('.pn-grupo[data-curso] h3:has-text("2026/27")', { timeout: 15000 });
  await P.pg.goto(BASE + '#panel/grupos'); await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0]?.textContent.includes('2026/27'), null, { timeout: 15000 });
  await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12'); await P.pg.click('#pnGrupoForm button[type=submit]');
  await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
  const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find(x => x.querySelector('h3').textContent === '2º CFGB'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
  await P.pg.goto(BASE + '#asig/eee/actividades'); await P.pg.waitForSelector('[data-asignarex="cables"]', { timeout: 60000 });
  await P.pg.click('[data-asignarex="cables"]'); await P.pg.waitForSelector('#apItemForm'); await P.pg.click('#apItemForm button[type=submit]');
  await P.pg.waitForSelector('[data-exlock]', { timeout: 60000 });
  ok(/Oportunidades: 1/.test(await P.pg.locator('.ac-card[data-act=cables]').innerText()), 'profesor: la tarjeta del examen muestra «Oportunidades: 1» (por defecto una)');
  await P.pg.click('[data-exlock]'); await P.pg.waitForSelector('[data-exlock][aria-pressed="false"]', { timeout: 15000 });
  const items = (await (await fetch(`${REST}/items?pageSize=50`, owner)).json()).documents || [];
  const IT = items.find((d) => /cables-examen/.test(JSON.stringify(d.fields?.enlaces)))?.name.split('/').pop();
  ok(!!IT && campo(items.find((d) => d.name.endsWith(IT)), 'publicado') === true, 'profesor: examen asignado y abierto (candado)', IT);

  // ---- alumno nº 3: un intento por defecto
  const A = await contexto('alumno3'); await A.pg.goto(BASE + '#asig/eee/actividades/cables-examen'); await loginAlumno(A.pg, G.codigo, 3, '555500');
  await A.pg.waitForFunction(() => window.__act && document.querySelector('#acGL canvas') && document.querySelector('[data-ac=empezar]'), null, { timeout: 100000 });
  ok(/Un solo intento/.test(await lado(A.pg)), 'alumno: «Un solo intento» (1 oportunidad por defecto)');
  await A.pg.click('[data-ac=empezar]'); await A.pg.waitForTimeout(1200);
  let t3 = await trabajo(IT, G.id, 3);
  if (campo(t3, 'estado') !== 'borrador') console.log('DEPURA', JSON.stringify(t3).slice(0, 300), (await lado(A.pg)).slice(0, 300), errores.slice(0, 4));
  ok(campo(t3, 'estado') === 'borrador' && empezados(t3) === 1, 'al EMPEZAR queda anotado el intento (estado borrador, empezados = 1), antes de contestar');
  const n = await haceExamen(A.pg, true); await A.pg.waitForSelector('.ax-aviso.ok', { timeout: 60000 });
  t3 = await trabajo(IT, G.id, 3);
  ok(campo(t3, 'estado') === 'entregado' && new RegExp(`Aciertos: ${n}/${n}`).test(campo(t3, 'texto')) && /Nota: 10/.test(campo(t3, 'texto')), 'al entregar: trabajo entregado con «Aciertos» y nota', (campo(t3, 'texto') || '').slice(0, 80));
  ok(intentosDe(t3).length === 1 && intentosDe(t3)[0].a === n, 'la nota queda registrada en datos.examen.intentos');
  ok(await A.pg.locator('[data-ac=exotro]').count() === 0, 'con 1 oportunidad no hay «Hacer otro intento»');
  await A.pg.screenshot({ path: OUT + '/ex_alumno_entregado.png' });
  await A.pg.reload(); await A.pg.waitForFunction(() => window.__act && document.querySelector('#acGL canvas'), null, { timeout: 100000 }); await A.pg.waitForTimeout(1500);
  ok(/Ya has hecho este examen/.test(await lado(A.pg)) && await A.pg.locator('[data-ac=empezar]').count() === 0, 'al recargar: «Ya has hecho este examen», no se puede repetir');

  // ---- alumno nº 4: recarga a mitad
  const B = await contexto('alumno4'); await B.pg.goto(BASE + '#asig/eee/actividades/cables-examen'); await loginAlumno(B.pg, G.codigo, 4, '666600');
  await B.pg.waitForFunction(() => window.__act && document.querySelector('[data-ac=empezar]'), null, { timeout: 100000 });
  await B.pg.click('[data-ac=empezar]'); await B.pg.waitForTimeout(800); await haceExamen(B.pg, true, { hasta: 3 });
  await B.pg.reload(); await B.pg.waitForFunction(() => window.__act && document.querySelector('#acGL canvas'), null, { timeout: 100000 }); await B.pg.waitForTimeout(1500);
  ok(/sin entregar/i.test(await lado(B.pg)) && await B.pg.locator('[data-ac=empezar]').count() === 0, 'recargar a mitad gasta el intento: no empieza de nuevo y avisa «sin entregar»');
  await B.pg.screenshot({ path: OUT + '/ex_alumno_recarga.png' });

  // ---- profesor: ve ambos en el cuaderno
  await P.pg.goto(BASE + '#panel/notas'); await P.pg.waitForSelector('[data-ap-f=gGrupo]', { timeout: 15000 }); await P.pg.selectOption('[data-ap-f=gGrupo]', G.id);
  await P.pg.waitForSelector(`td[data-celda="${IT}"][data-n="3"]`, { timeout: 60000 });
  await P.pg.click(`td[data-celda="${IT}"][data-n="3"]`); await P.pg.waitForSelector('#apDetalle .ap-act', { timeout: 15000 });
  ok(/nota sugerida <b>10/.test(await P.pg.innerHTML('#apDetalle .ap-act')) && /ha usado 1 de 1/.test(await P.pg.textContent('#apDetalle .ap-ex')), 'cuaderno: el profesor ve el resultado, la nota sugerida y «ha usado 1 de 1»');
  await P.pg.screenshot({ path: OUT + '/ex_profe_cuaderno.png' });
  await P.pg.click(`td[data-celda="${IT}"][data-n="4"]`); await P.pg.waitForSelector('#apDetalle .ap-ex');
  ok(/1 sin entregar/.test(await P.pg.textContent('#apDetalle .ap-ex')), 'cuaderno: el nº 4 sale «1 sin entregar» (recargó a mitad)');
  // +1 oportunidad solo para el nº 4
  await P.pg.click('#apDetalle [data-ap=masIntento]'); await P.pg.waitForFunction(() => /ha usado 1 de 2/.test(document.querySelector('#apDetalle .ap-ex')?.textContent || ''), null, { timeout: 15000 });
  ok(true, 'profesor: «+1 oportunidad» para el nº 4 (de 1 a 2)');
  await B.pg.reload(); await B.pg.waitForFunction(() => window.__act && document.querySelector('[data-ac=empezar]'), null, { timeout: 100000 });
  ok(/intento <b>2 de 2<\/b>|intento 2 de 2/.test(await lado(B.pg)) || /2 de 2/.test(await lado(B.pg)), 'el nº 4 puede empezar su 2.º intento (el nº 3 sigue con 1)');
  await B.pg.click('[data-ac=empezar]'); await B.pg.waitForTimeout(800); const nB = await haceExamen(B.pg, true); await B.pg.waitForSelector('.ax-aviso.ok', { timeout: 60000 });
  await B.pg.waitForTimeout(1500); const t4 = await trabajo(IT, G.id, 4);
  ok(campo(t4, 'estado') === 'entregado' && intentosDe(t4).length === 1 && intentosDe(t4)[0].k === 2 && new RegExp(`Aciertos: ${nB}/${nB}`).test(campo(t4, 'texto')), 'el nº 4 entrega su 2.º intento: queda registrado');
  ok(/entregado/.test(await trabajo(IT, G.id, 3).then((d) => campo(d, 'estado'))), 'el nº 3 no cambia');

  // ---- profesor: sube las oportunidades de todos a 2 (con un alumno que ya tiene nota → se le devuelve la entrega, la nota se conserva)
  await P.pg.goto(BASE + '#panel/notas'); await P.pg.waitForSelector('[data-ap-f=gGrupo]', { timeout: 15000 }); await P.pg.selectOption('[data-ap-f=gGrupo]', G.id);
  await P.pg.waitForSelector(`th[data-col="${IT}"] [data-ap=notasActividad]`, { timeout: 60000 }); await P.pg.click(`th[data-col="${IT}"] [data-ap=notasActividad]`); await P.pg.waitForTimeout(1500);
  const nt3 = await (await fetch(`${REST}/notas/${IT}_${G.id}_3`, owner)).json(); ok(Number(campo(nt3, 'nota')) === 10, 'cuaderno: «Poner notas» da el 10 al nº 3 (nota sin publicar)');
  PROMPT.push('2'); await P.pg.goto(BASE + '#asig/eee/actividades'); await P.pg.waitForSelector('[data-exintentos]', { timeout: 60000 }); await P.pg.click('[data-exintentos]');
  await P.pg.waitForFunction(() => /Oportunidades: 2/.test(document.querySelector('.ac-card[data-act=cables]')?.innerText || ''), null, { timeout: 15000 });
  ok(true, 'profesor: «Oportunidades» de todos a 2 desde la tarjeta');
  const t3b = await trabajo(IT, G.id, 3); const nt3b = await (await fetch(`${REST}/notas/${IT}_${G.id}_3`, owner)).json();
  ok(campo(t3b, 'estado') === 'devuelto' && Number(campo(nt3b, 'nota')) === 10 && /Aciertos/.test(campo(t3b, 'texto')), 'el nº 3 (ya con nota) queda «devuelto» para poder repetir; su nota y su resultado se conservan');
  await A.pg.goto(BASE + '#asig/eee/actividades/cables-examen'); await A.pg.reload(); await A.pg.waitForFunction(() => window.__act && document.querySelector('[data-ac=empezar]'), null, { timeout: 100000 });
  await A.pg.click('[data-ac=empezar]'); await A.pg.waitForTimeout(2500); console.log('A2 fase', await A.pg.evaluate(() => window.__act.estado.fase), (await trabajo(IT, G.id, 3)).fields?.estado?.stringValue, empezados(await trabajo(IT, G.id, 3))); const nA2 = await haceExamen(A.pg, false); console.log('A2 respondidas', nA2); await A.pg.waitForSelector('.ax-aviso.ok', { timeout: 60000 });
  await A.pg.waitForTimeout(1500); const t3c = await trabajo(IT, G.id, 3);
  if (intentosDe(t3c).length !== 2) { console.log('DEPURA', campo(t3c, 'estado'), JSON.stringify(t3c.fields?.datos).slice(0, 500), '|LADO|', (await lado(A.pg)).slice(-500), '|ERR|', errores.slice(0, 4), '|nota3|', JSON.stringify(nt3b).slice(0, 200)); await A.pg.screenshot({ path: OUT + '/ex_debug.png' }); }
  ok(intentosDe(t3c).length === 2 && intentosDe(t3c)[0].a === n && /Nota: 10/.test(campo(t3c, 'texto')) && campo(t3c, 'estado') === 'entregado', 'el nº 3 hace el 2.º intento (a propósito peor): se guardan los dos y el texto sigue siendo el del mejor', JSON.stringify(intentosDe(t3c)));
  await A.pg.reload(); await A.pg.waitForFunction(() => window.__act && document.querySelector('#acGL canvas'), null, { timeout: 100000 }); await A.pg.waitForTimeout(1500);
  ok(/Has usado tus 2 oportunidades/.test(await lado(A.pg)) && await A.pg.locator('[data-ac=empezar]').count() === 0, 'agotadas las 2 oportunidades: ya no puede empezar');
  await A.pg.screenshot({ path: OUT + '/ex_alumno_agotado.png' });
  await P.pg.goto(BASE + '#panel/notas'); await P.pg.waitForSelector('[data-ap-f=gGrupo]', { timeout: 15000 }); await P.pg.selectOption('[data-ap-f=gGrupo]', G.id);
  await P.pg.waitForSelector(`td[data-celda="${IT}"][data-n="3"]`, { timeout: 60000 }); await P.pg.click(`td[data-celda="${IT}"][data-n="3"]`); await P.pg.waitForSelector('#apDetalle .ap-ex');
  ok(/Intento 1/.test(await P.pg.textContent('#apDetalle .ap-ex')) && /Intento 2/.test(await P.pg.textContent('#apDetalle .ap-ex')) && /la mejor/.test(await P.pg.textContent('#apDetalle .ap-ex')), 'cuaderno: lista los intentos y marca el mejor');
  await P.pg.screenshot({ path: OUT + '/ex_profe_intentos.png' });
  // editar la tarea del examen no pierde las oportunidades
  await P.pg.goto(BASE + '#asig/eee/trabajo'); await P.pg.waitForSelector(`#asTrabajo .cl-it[data-item="${IT}"]`, { timeout: 60000 });
  const it2 = await (await fetch(`${REST}/items/${IT}`, owner)).json();
  ok(!!it2.fields?.contenido?.mapValue?.fields?.examenAct, 'las oportunidades se guardan en el elemento (contenido.examenAct)');
} catch (e) { console.log('ERROR', e.message); fallos++; }
const reales = errores.filter((e) => !/permission|Missing or insufficient/.test(e)); ok(!reales.length, 'sin errores de página', reales.slice(0, 3).join(' | '));
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTODO OK'); await b.close(); process.exit(fallos ? 1 : 0);
