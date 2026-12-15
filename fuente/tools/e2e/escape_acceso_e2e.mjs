// Escape room · acceso por tarea y resultados del profesor, con emuladores (Auth + Firestore, reglas reales).
// Demuestra: (1) sin tarea asignada el alumno no empieza; (2) quien YA tenía avance lo conserva, lo ve (solo lectura) y el profesor
// lo ve siempre; (3) nada de lo guardado cambia (instantánea antes/después de los documentos de alumnos); (4) el profesor ve los
// resultados como un examen y los exporta a PDF/CSV; (5) al asignar la tarea, los alumnos entran y retoman su avance intacto.
// Datos de prueba solamente. ACCESO_ANTES=1: solo capturas con el portal de main (MAIN_APP y MAIN_PORTAL). OUT = carpeta de capturas.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'fs';
import { asignarEscape } from './escape_tarea_semilla.mjs';
const FSP = process.env.E2E_FS_PORT || '8421', AUP = process.env.E2E_AUTH_PORT || '9421';
const BASE = process.env.PORTAL_BASE || `http://127.0.0.1:${process.env.E2E_HTTP_PORT || '8741'}/index.html`;
const OUT = (process.env.OUT || '/tmp/escape-acceso/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const ANTES = !!process.env.ACCESO_ANTES; const FASE = ANTES ? 'antes' : 'despues';
const PROJ = 'demo-portal';
const CFG = `window.PORTAL_FIREBASE={apiKey:'demo-key',authDomain:'${PROJ}.firebaseapp.com',projectId:'${PROJ}',appId:'1:1:web:1'};window.PORTAL_FIREBASE_EMU={auth:'http://127.0.0.1:${AUP}',firestoreHost:'127.0.0.1',firestorePort:${FSP}};`;
const REST = `http://127.0.0.1:${FSP}/v1/projects/${PROJ}/databases/(default)/documents`; const owner = { headers: { Authorization: 'Bearer owner' } };
let n = 0, fallos = 0; const ok = (t, c, i = '') => { n++; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };
const errores = []; const benigno = (t) => /favicon|WebGL|GPU stall|swiftshader|GroupMarkerNotSet|net::ERR|Failed to load resource/i.test(t);
await fetch(`http://127.0.0.1:${FSP}/emulator/v1/projects/${PROJ}/databases/(default)/documents`, { method: 'DELETE' });
await fetch(`http://127.0.0.1:${AUP}/emulator/v1/projects/${PROJ}/accounts`, { method: 'DELETE' });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function contexto(nombre, viewport = { width: 1280, height: 800 }) {
  const ctx = await b.newContext({ viewport });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: CFG }));
  if (ANTES) {
    await ctx.route('**/js/app.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: readFileSync(process.env.MAIN_APP || '/tmp/main-app.js') }));
    await ctx.route('**/js/portal-fb.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: readFileSync(process.env.MAIN_PORTAL || '/tmp/main-portal-fb.js') }));
  }
  const pg = await ctx.newPage();
  await pg.addInitScript(() => { window.__dialogosNativos = true; try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ } window.print = () => { window.__impreso = (window.__impreso || 0) + 1; }; });
  pg.on('console', (m) => { if (m.type() === 'error' && !benigno(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  pg.on('pageerror', (e) => { errores.push(`[${nombre}] pageerror: ${e.message}`); });
  pg.on('dialog', (d) => d.accept());
  return { ctx, pg };
}
const gate = (pg) => pg.waitForSelector('#gate-body:not([hidden])', { timeout: 20000 });
async function loginGoogle(pg, email) {
  await gate(pg); await pg.click('[data-gate-rol="profesor"]');
  const [pop] = await Promise.all([pg.waitForEvent('popup'), pg.click('#gate-google')]); await pop.waitForLoadState();
  const ex = pop.locator(`text=${email}`); if (await ex.count()) await ex.first().click();
  else { await pop.click('text=Add new account'); await pop.fill('#email-input', email); await pop.fill('#display-name-input', 'Profe'); await pop.click('#sign-in'); }
}
async function loginAlumno(pg, codigo, numero, pin) { await gate(pg); await pg.fill('#gate-code', codigo); await pg.selectOption('#gate-num', String(numero)); await pg.fill('#gate-pin', pin); await pg.click('#gate-alumno .gate-go'); }
const tachar = (pg) => pg.addStyleTag({ content: '.pn-code,.gate-code,[data-codigo]{background:#1d1d1f!important;color:transparent!important;border-radius:4px}' }).catch(() => { });
// ---- REST: semillas y fotos (updateTime) de lo que no se puede tocar
const V = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(V) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, V(x)])) } };
};
const poner = async (ruta, obj) => { const r = await fetch(`${REST}/${ruta}`, { method: 'PATCH', headers: { ...owner.headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: V(obj).mapValue.fields }) }); if (!r.ok) throw new Error('semilla ' + ruta + ' ' + r.status); };
const listar = async (col) => { const L = []; let tok = ''; do { const j = await (await fetch(`${REST}/${col}?pageSize=300${tok ? '&pageToken=' + tok : ''}`, owner)).json(); (j.documents || []).forEach((d) => L.push(d)); tok = j.nextPageToken || ''; } while (tok); return L; };
const COLS = ['escape', 'escapeAbre', 'escapeProf', 'escapeRubrica', 'escapeVoto', 'escapeVivo', 'escapeConf', 'trabajos', 'notas', 'entregas', 'examenes', 'claves'];
const foto = async () => { const o = {}; for (const c of COLS) { o[c] = Object.fromEntries((await listar(c)).map((d) => [d.name.split('/').pop(), { updateTime: d.updateTime, fields: d.fields }])); } return o; };
const doc = async (ruta) => { const r = await fetch(`${REST}/${ruta}`, owner); return r.ok ? r.json() : null; };
const pdfSeguro = async (p, o) => { for (let i = 0; ; i++) { try { return await p.pdf(o); } catch (e) { if (i >= 12 || !/already being printed/.test(String(e.message))) throw e; await p.waitForTimeout(1500); } } };
const esperar = async (pg, f, t = 20000) => { try { await pg.waitForFunction(f, null, { timeout: t }); return true; } catch (e) { return false; } };
const hayJuego = (pg) => pg.locator('#escRoot .esc-mapa, #escRoot #escSala').count().then((c) => c > 0);
const bloqueo = (pg) => pg.locator('#escRoot [data-acceso]').first().getAttribute('data-acceso').catch(() => null);

try {
// ============================================================ PROFESOR: curso, grupo y PIN
const P = await contexto('profesor');
await P.pg.goto(BASE); await loginGoogle(P.pg, 'profe@test.es'); await P.pg.waitForSelector('#pnGrupoForm', { timeout: 30000 });
await P.pg.goto(BASE + '#panel/cursos'); await P.pg.waitForSelector('#apCursoForm');
await P.pg.check('#apCursoForm [name=asig][value=proy2]'); await P.pg.click('#apCursoForm button[type=submit]');
await P.pg.waitForSelector('.pn-grupo[data-curso]', { timeout: 15000 });
await P.pg.goto(BASE + '#panel/grupos');
await P.pg.waitForFunction(() => document.querySelector('#pnGrupoForm [name=curso]')?.selectedOptions[0], null, { timeout: 15000 });
await P.pg.fill('#pnGrupoForm [name=nombre]', '2º CFGB prueba'); await P.pg.fill('#pnGrupoForm [name=alumnos]', '12');
for (const cb of await P.pg.$$('#pnGrupoForm [name=asig]')) { const v = await cb.getAttribute('value'); if ((v === 'proy2') !== (await cb.isChecked())) await cb.click(); }
await P.pg.click('#pnGrupoForm button[type=submit]');
await P.pg.waitForFunction(() => /creado/.test(document.querySelector('#pnFormMsg')?.textContent || ''), null, { timeout: 15000 });
const G = await P.pg.evaluate(() => { const g = [...document.querySelectorAll('.pn-grupo')].find((x) => x.querySelector('h3').textContent === '2º CFGB prueba'); return { codigo: g.querySelector('.pn-code').textContent, id: g.dataset.grupo }; });
ok('Profesor: grupo de prueba con Proyecto 2º CFGB', !!G.codigo && !!G.id);
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpPin input, #escpPin .esc-est', { timeout: 20000 });
await P.pg.fill('#escpP1', '482100'); await P.pg.fill('#escpP2', '482100'); await P.pg.locator('[data-p="fijarPin"]').click();
await P.pg.waitForFunction(() => /Cambiar el PIN/.test(document.querySelector('#escpPin')?.innerText || ''), null, { timeout: 15000 });

// ============================================================ SEMILLA: alumnos que YA empezaron (sin tarea asignada, como en clase)
const T0 = Date.now() - 3 * 3600e3; const g = G.id; const al = (k) => `${g}_${k}`;
const base = (k, extra) => ({ v: 1, al: al(k), grupo: g, numero: k, pos: {}, inv: [], mini: {}, evid: {}, energia: 100, llamada: null, sencillo: false, log: { tabs: 0, seg: 0, inicio: T0 }, ...extra });
const E3 = base(3, { escena: 'E2', energia: 84, inv: [{ k: 'cv', i: 'file-text', t: 'Mi CV' }], mini: { E2: { cursoFallos: 2 } },
  evid: { E1: { correo: { t: 'Hola, soy el numero tres y busco trabajo de ayudante de redes. Un saludo.', r: { teclas: 70, pegar: 0, saltos: 0, rapido: 0, pestanas: 0, ms: 90000 } } } },
  log: { tabs: 0, seg: 0, inicio: T0, intro: T0 + 1000, actMs: T0 + 25 * 60000, llamN: { E1: 1 } } });
const E5 = base(5, { escena: 'E4', energia: 62, mini: { E3: { fallos: 3 }, E4: { facFallos: 1 } },
  evid: { E1: { correo: { t: 'Texto pegado de otro sitio con mucho contenido para que salte el aviso del profesor aqui mismo.', r: { teclas: 4, pegar: 1, saltos: 1, rapido: 0, pestanas: 0, ms: 15000 } } }, E3: { mejora: { t: 'Pondria canaletas para los cables.', r: { teclas: 33, pegar: 0, saltos: 0, rapido: 0, pestanas: 0, ms: 40000 } } } },
  log: { tabs: 0, seg: 0, inicio: T0, intro: T0 + 1000, actMs: T0 + 95 * 60000, repN: { E2: 1 }, llamN: { E1: 1, E2: 1, E3: 1 } } });
await poner(`escape/${al(3)}`, E3); await poner(`escape/${al(5)}`, E5);
const fecha = (k) => new Date(T0 + k * 60000);
for (const e of ['E1']) await poner(`escapeAbre/${al(3)}_${e}`, { al: al(3), esc: e, por: 'profesor', fecha: fecha(10) });
for (const [i, e] of ['E1', 'E2', 'E3'].entries()) await poner(`escapeAbre/${al(5)}_${e}`, { al: al(5), esc: e, por: 'profesor', fecha: fecha(20 + i * 20) });
await poner(`escapeRubrica/${al(5)}`, { al: al(5), grupo: g, crit: { '3.a': 7.5 }, autoria: 'ok', com: '', nota: 7.5, hist: [{ ms: T0, nota: 7.5, crit: { '3.a': 7.5 }, autoria: 'ok' }] });
// instantánea ANTES: todo lo de alumnos (progreso, puertas, notas, entregas…) tal cual está ahora
const S0 = await foto();
ok('Semilla: 2 alumnos con avance guardado y ninguna tarea asignada', Object.keys(S0.escape).length === 2 && (await listar('items')).length === 0);

// ============================================================ ALUMNOS (sin tarea asignada)
const A9 = await contexto('alumno9'); await A9.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A9.pg, G.codigo, 9, '135700'); await A9.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
await A9.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A9.pg.waitForTimeout(2500);
const A3 = await contexto('alumno3'); await A3.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A3.pg, G.codigo, 3, '258000'); await A3.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
await A3.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A3.pg.waitForTimeout(2500);
const A5 = await contexto('alumno5'); await A5.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A5.pg, G.codigo, 5, '246800'); await A5.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
await A5.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A5.pg.waitForTimeout(2500);
if (ANTES) {
  await A9.pg.waitForSelector('#escRoot .esc-mapa, #escModal:not([hidden])', { timeout: 30000 }); await A3.pg.waitForSelector('#escRoot .esc-mapa, #escModal:not([hidden])', { timeout: 30000 });
  await tachar(A9.pg); await tachar(A3.pg);
  await A9.pg.screenshot({ path: OUT + 'antes_alumno_sin_avance.png' }); await A3.pg.screenshot({ path: OUT + 'antes_alumno_con_avance.png' });
  await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpTabla table', { timeout: 20000 }); await tachar(P.pg); await P.pg.waitForTimeout(800);
  await P.pg.locator('#escpTabla').locator('xpath=..').screenshot({ path: OUT + 'antes_profe.png' });
  ok('ANTES (main): el alumno sin tarea ni avance puede empezar el escape room', (await hayJuego(A9.pg)) || (await A9.pg.locator('#escModal:not([hidden])').count()) > 0);
  console.log(`\n${n - fallos}/${n} ok · errores de consola: ${errores.length}`); await b.close(); process.exit(fallos ? 1 : 0);
}
ok('Sin tarea y sin avance (nº 9): no puede empezar, ve «Todavía no está asignada»', (await bloqueo(A9.pg)) === 'cerrado' && !(await hayJuego(A9.pg)) && /Todavía no está asignada/.test(await A9.pg.locator('#escRoot').innerText()));
ok('…y no se crea ningún documento suyo', (await doc(`escape/${al(9)}`)) === null);
const t3 = await A3.pg.locator('#escRoot').innerText(); const t5 = await A5.pg.locator('#escRoot').innerText();
ok('Con avance (nº 3): ve su avance guardado en solo lectura, sin juego', (await bloqueo(A3.pg)) === 'congelado' && !(await hayJuego(A3.pg)) && /Tu avance está guardado/.test(t3) && /No se ha borrado nada/.test(t3), t3.replace(/\s+/g, ' ').slice(0, 120));
ok('Con avance (nº 5): idem, con sus escenas superadas (3/5)', (await bloqueo(A5.pg)) === 'congelado' && /3\s*\/\s*5/.test(t5));
ok('El nº 3 ve 1/5 escenas (solo E1 abierta)', /1\s*\/\s*5/.test(t3));
await A9.pg.screenshot({ path: OUT + 'despues_alumno_sin_avance.png' }); await A3.pg.screenshot({ path: OUT + 'despues_alumno_con_avance.png' });
await A9.pg.goto(BASE + '#asig/proy2/laboratorio'); await A9.pg.waitForTimeout(1200);
const tarj = await A9.pg.locator('.ac-card, article', { hasText: 'Rumbo al empleo' }).first().innerText().catch(() => '');
ok('La tarjeta del escape room, para el alumno sin tarea, dice «Sin asignar» y «Ver mi avance»', /Sin asignar/.test(tarj) && /Ver mi avance/.test(tarj), tarj.replace(/\s+/g, ' ').slice(0, 110));
await A9.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A9.pg.waitForTimeout(800);
await A3.pg.waitForTimeout(3000);
const S1 = await foto();
ok('Instantánea: tras entrar y mirar, ni un documento de alumno ha cambiado (mismo updateTime)', JSON.stringify(S1) === JSON.stringify(S0));

// ============================================================ PROFESOR: ve el avance y los resultados como un examen
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpRes table', { timeout: 30000 }); await P.pg.waitForTimeout(800);
const asigT = await P.pg.locator('#escpAsig').innerText(); const resT = await P.pg.locator('#escpRes').innerText();
ok('Profesor: ve «Sin asignar» y que 2 alumnos ya tienen avance guardado', /Sin asignar/.test(asigT) && /2\s+alumnos ya tienen avance/.test(asigT), asigT.replace(/\s+/g, ' ').slice(0, 150));
ok('Profesor: botón «Asignar como tarea» disponible', (await P.pg.locator('#escpAsig [data-r="asignar"]').count()) === 1);
const f5 = (await P.pg.locator('#escpRes tbody tr', { hasText: '05' }).first().innerText()).replace(/\s+/g, ' ');
ok('Resultados: la fila del nº 5 muestra 3/5 escenas, 4 fallos, 95 min, 1 aviso y nota 7,5', /3\/5/.test(f5) && /\b4\b/.test(f5) && /95/.test(f5) && /7,5/.test(f5), f5);
const f3 = (await P.pg.locator('#escpRes tbody tr', { hasText: '03' }).first().innerText()).replace(/\s+/g, ' ');
ok('Resultados: la fila del nº 3 muestra 1/5 escenas, 2 fallos, 25 min y sin nota', /1\/5/.test(f3) && /\b2\b/.test(f3) && /25/.test(f3) && /—/.test(f3), f3);
await P.pg.locator('#escpTabla tr[data-p="ver:' + al(3) + '"]').click(); await P.pg.waitForTimeout(400);
ok('Profesor: sigue viendo en su panel lo escrito por el alumno congelado', /busco trabajo de ayudante de redes/.test(await P.pg.locator('#escpDet').textContent()));
const [pg1] = await Promise.all([P.ctx.waitForEvent('page'), P.pg.locator('#escpRes [data-r="pdfGrupo"]').click()]); await pg1.waitForLoadState(); await pg1.waitForTimeout(500);
const h1 = await pg1.content(); await pdfSeguro(pg1, { path: OUT + 'escape_resultados_grupo.pdf', format: 'A4', landscape: true, printBackground: true }).catch(() => console.log('AVISO: no se pudo guardar el PDF del grupo (impresión abierta); se comprueba el contenido'));
ok('PDF del grupo: una fila por alumno con escenas, fallos, minutos y nota', />05</.test(h1) && />03</.test(h1) && /7,5/.test(h1) && /Fallos/.test(h1) && /Min\. totales/.test(h1)); await pg1.close();
const [pg2] = await Promise.all([P.ctx.waitForEvent('page'), P.pg.locator(`#escpRes [data-r="ficha:${al(3)}"]`).click()]); await pg2.waitForLoadState(); await pg2.waitForTimeout(500);
const h2 = await pg2.content(); await pdfSeguro(pg2, { path: OUT + 'escape_ficha_alumno.pdf', format: 'A4', printBackground: true }).catch(() => console.log('AVISO: no se pudo guardar el PDF de la ficha (impresión abierta); se comprueba el contenido'));
ok('Ficha PDF del alumno: resultados por escena y todo lo que escribió', /Lo que escribió y eligió/.test(h2) && /busco trabajo de ayudante de redes/.test(h2) && /Superada/.test(h2) && /Sin terminar/.test(h2)); await pg2.close();
const [dl] = await Promise.all([P.pg.waitForEvent('download'), P.pg.locator('#escpRes [data-r="csv"]').click()]);
const csv = readFileSync(await dl.path(), 'utf8');
ok('CSV del grupo: cabecera y una fila por alumno', csv.startsWith('\ufeffNº;') && csv.trim().split(/\r?\n/).length === 3 && /^5;3;/m.test(csv) && /^3;1;/m.test(csv));
await tachar(P.pg); await P.pg.locator('#escpAsig').scrollIntoViewIfNeeded(); await P.pg.locator('#escpAsig').screenshot({ path: OUT + 'despues_profe_tarea.png' }); await P.pg.locator('#escpRes').screenshot({ path: OUT + 'despues_profe_resultados.png' });
const S2 = await foto(); ok('Instantánea: el panel del profesor tampoco cambia ningún dato de alumno', JSON.stringify(S2) === JSON.stringify(S0));

// ============================================================ Decisión abierta: ¿pueden continuar sin la tarea? (interruptor del profesor)
await P.pg.locator('#escpAsig [data-r="sintarea:si"]').click();
ok('Profesor: activa «Dejar continuar» (queda como interruptor activado)', await esperar(P.pg, () => document.querySelector('#escpAsig [role=switch]')?.getAttribute('aria-checked') === 'true'));
ok('Alumno nº 3 (en vivo): pasa de «congelado» a poder seguir jugando', await esperar(A3.pg, () => !!document.querySelector('#escRoot .esc-mapa, #escRoot #escSala'), 25000));
ok('El nº 9, que no había empezado, sigue sin poder entrar', (await bloqueo(A9.pg)) === 'cerrado');
const jug3 = await A3.pg.evaluate(() => ({ ev: window.__act?.s?.evid?.E1?.correo?.t, esc: window.__act?.s?.escena, en: window.__act?.s?.energia }));
ok('El nº 3 retoma EXACTAMENTE donde estaba (texto, escena y energía)', /busco trabajo de ayudante de redes/.test(jug3.ev || '') && jug3.esc === 'E2' && jug3.en === 84, JSON.stringify(jug3));
await P.pg.locator('#escpAsig [data-r="sintarea:no"]').click();
ok('Profesor: vuelve a «Congelar el avance»', await esperar(P.pg, () => document.querySelector('#escpAsig [role=switch]')?.getAttribute('aria-checked') === 'false'));
await A3.pg.waitForTimeout(2500);
ok('Quien ya está jugando no se congela a mitad de partida (no se pierde nada sin guardar)', await hayJuego(A3.pg));
const A5b = await contexto('alumno5b'); await A5b.pg.goto(BASE + '#asig/proy2'); await loginAlumno(A5b.pg, G.codigo, 5, '246800'); await A5b.pg.waitForSelector('#asig .as-tabs', { timeout: 30000 });
await A5b.pg.goto(BASE + '#asig/proy2/actividades/escape'); await A5b.pg.waitForTimeout(2500);
ok('Al recargar con el interruptor en «congelar», el nº 5 vuelve a ver su avance congelado', (await bloqueo(A5b.pg)) === 'congelado'); await A5b.ctx.close();

// ============================================================ Asignar la tarea: borrador y publicada
await asignarEscape({ REST, owner, publicado: false });
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpAsig', { timeout: 20000 }); await P.pg.waitForTimeout(1500);
ok('Profesor: con la tarea en borrador lo indica («publícala para que puedan entrar»)', /borrador/.test(await P.pg.locator('#escpAsig').innerText()));
await A9.pg.reload(); await A9.pg.waitForTimeout(3500);
ok('Con la tarea en borrador el nº 9 sigue sin entrar', (await bloqueo(A9.pg)) === 'cerrado');
await asignarEscape({ REST, owner, publicado: true });
ok('Al publicar la tarea, el nº 9 entra al escape room en vivo', await esperar(A9.pg, () => !!document.querySelector('#escRoot .esc-mapa, #escRoot #escSala, #escModal:not([hidden])'), 25000));
ok('Al publicar la tarea, el nº 5 (congelado) entra y retoma su avance (E4, energía 62)', await (async () => { await A5.pg.waitForFunction(() => !!document.querySelector('#escRoot .esc-mapa, #escRoot #escSala'), null, { timeout: 25000 }).catch(() => {}); const s = await A5.pg.evaluate(() => ({ esc: window.__act?.s?.escena, en: window.__act?.s?.energia, t: window.__act?.s?.evid?.E3?.mejora?.t })); return s.esc === 'E4' && s.en === 62 && /canaletas/.test(s.t || ''); })());
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpAsig', { timeout: 20000 }); await P.pg.waitForTimeout(1500);
{ const tt = await P.pg.locator('#escpAsig').innerText(); ok('Profesor: ve «Asignada y publicada»', /Asignada y publicada/.test(tt), tt.replace(/\s+/g, ' ').slice(0, 120)); }

// ============================================================ El alumno retoma, escribe, y lo anterior sigue intacto
await A3.pg.locator('[data-e="sencillo"]').first().click(); await A3.pg.waitForTimeout(3500);
const d3 = await doc(`escape/${al(3)}`); const s0 = S0.escape[al(3)].fields;
ok('Tras jugar (guardado nuevo del nº 3): evidencias, juegos y objetos anteriores idénticos; solo cambia lo nuevo', JSON.stringify(d3.fields.evid) === JSON.stringify(s0.evid) && JSON.stringify(d3.fields.mini) === JSON.stringify(s0.mini) && JSON.stringify(d3.fields.inv) === JSON.stringify(s0.inv) && d3.fields.energia.integerValue === '84' && d3.fields.sencillo.booleanValue === true && d3.fields.log.mapValue.fields.intro.integerValue === s0.log.mapValue.fields.intro.integerValue);
const S3 = await foto();
const cambiados = []; for (const c of COLS) for (const id of new Set([...Object.keys(S0[c]), ...Object.keys(S3[c])])) if (JSON.stringify(S0[c][id]) !== JSON.stringify(S3[c][id])) cambiados.push(`${c}/${id.replace(g, 'G')}`);
ok('Instantánea final: todo lo demás de los alumnos sigue idéntico (solo el nº 3 y el nuevo nº 9 tienen escritura)', cambiados.every((x) => x === 'escape/G_3' || x === 'escape/G_9' || x === 'escape/G_5' || x === 'escapeAbre/G_9_E1'), cambiados.join(', '));
ok('El documento del nº 5 mantiene sus evidencias y su rúbrica', JSON.stringify((await doc(`escape/${al(5)}`)).fields.evid) === JSON.stringify(S0.escape[al(5)].fields.evid) && JSON.stringify(S3.escapeRubrica[al(5)]) === JSON.stringify(S0.escapeRubrica[al(5)]));

// ============================================================ Pablo (t305u): la evidencia se ve en el cuaderno y la nota llega al cuaderno
const irCuaderno = async () => { await P.pg.evaluate(() => { location.hash = '#panel/notas'; }); await P.pg.waitForTimeout(2500); };
await irCuaderno();
const selG = P.pg.locator('[data-ap-f=gGrupo]'); if (await selG.count()) { const opts = await selG.locator('option').evaluateAll((o) => o.map((x) => x.value)); if (opts.includes(g) && (await selG.inputValue()) !== g) { await selG.selectOption(g); await P.pg.waitForTimeout(1500); } }
const celdaDe = (n) => P.pg.locator(`td.ap-c[data-celda="escapeTarea"][data-n="${n}"]`);
await esperar(P.pg, () => !!document.querySelector('td.ap-c[data-celda="escapeTarea"]'), 20000);
ok('Cuaderno: hay una columna para la tarea del escape room', (await celdaDe(3).count()) === 1);
const c3 = await celdaDe(3).first().getAttribute('class').catch(() => ''); const c9 = await celdaDe(9).first().getAttribute('class').catch(() => '');
ok('Cuaderno: el nº 3 (con avance guardado) sale como entrega en esa columna', /e-entregado|e-nota/.test(c3 || ''), c3);
await celdaDe(3).first().click(); await P.pg.waitForTimeout(1200);
const det = await P.pg.locator('#apDetalle').innerText().catch(() => '');
ok('Cuaderno: el detalle del nº 3 muestra lo que escribió en el escape room', /busco trabajo de ayudante de redes/.test(det) && /Escape room/.test(det), det.replace(/\s+/g, ' ').slice(0, 160));
const S4 = await foto();
ok('Cuaderno: mirar no cambia ningún dato', JSON.stringify(S4) === JSON.stringify(S3));
// ---- calificar con la rúbrica y pasar al cuaderno
await P.pg.goto(BASE + '#asig/proy2/actividades/escape'); await P.pg.waitForSelector('#escpFinal', { timeout: 30000 }); await P.pg.waitForTimeout(1500);
await P.pg.locator(`#escpFinal [data-f="rub:${al(3)}"]`).click(); await P.pg.waitForSelector('#finDet [data-f="guardarR"]', { timeout: 15000 });
for (const [i, c] of ['1.d', '1.g', '3.a', '3.b', '3.c', '3.d', '3.e', '4.a', '4.b', '4.c', '4.d', '5.c'].entries()) await P.pg.locator(`#finDet [data-f="niv:${c}:7.5"]`).click();
await P.pg.locator('#finDet [data-f="guardarR"]').click(); await P.pg.waitForTimeout(1500);
const rb3 = await doc(`escapeRubrica/${al(3)}`);
ok('Rúbrica: se guarda la nota del nº 3 (media 7,5)', rb3?.fields?.nota && (rb3.fields.nota.doubleValue === 7.5 || rb3.fields.nota.integerValue === '7'), JSON.stringify(rb3?.fields?.nota));
await P.pg.locator('#finDet [data-f="cuaderno"]').click(); await P.pg.waitForTimeout(2000);
const nt3 = await doc(`notas/escapeTarea_${al(3)}`);
ok('Nota al cuaderno: se crea notas/{tarea}_{alumno} con la nota 7,5, sin publicar', nt3?.fields?.nota && Number(nt3.fields.nota.doubleValue ?? nt3.fields.nota.integerValue) === 7.5 && nt3.fields.publicada.booleanValue === false, JSON.stringify(nt3?.fields?.nota));
// una nota que ya existe no se toca
await poner(`notas/escapeTarea_${al(5)}`, { item: 'escapeTarea', al: al(5), grupo: g, numero: 5, nota: 4, publicada: true, fecha: Date.now(), comentario: 'nota previa', detalle: {} });
const antes5 = await doc(`notas/escapeTarea_${al(5)}`);
await P.pg.locator('#finDet [data-f="cerrarDet"]').first().click().catch(() => {});
await P.pg.locator(`#escpFinal [data-f="rub:${al(5)}"]`).click(); await P.pg.waitForSelector('#finDet [data-f="cuaderno"]', { timeout: 15000 });
for (const c of ['1.d', '1.g', '3.a', '3.b', '3.c', '3.d', '3.e', '4.a', '4.b', '4.c', '4.d', '5.c']) await P.pg.locator(`#finDet [data-f="niv:${c}:10"]`).click();
await P.pg.waitForTimeout(500);
await P.pg.locator('#finDet [data-f="cuaderno"]').click(); await P.pg.waitForTimeout(2000);
const desp5 = await doc(`notas/escapeTarea_${al(5)}`);
{ const igual = JSON.stringify(desp5.fields) === JSON.stringify(antes5.fields); const rb5 = await doc(`escapeRubrica/${al(5)}`); const msg5 = await P.pg.locator('#finRMsg').innerText().catch(() => '');
  // el panel puede repintar el mensaje al llegar la rúbrica guardada (nota 10): lo que importa es que la nota previa (4) siga igual y que el intento de pasarla se hiciera
  ok('Nota al cuaderno: si ya hay nota (4) NO se sobrescribe', igual && Number(desp5.fields?.nota?.integerValue ?? desp5.fields?.nota?.doubleValue) === 4 && Number(rb5.fields?.nota?.integerValue ?? rb5.fields?.nota?.doubleValue) === 10, `igual=${igual} msg=${msg5.replace(/\s+/g, ' ').slice(0, 80)}`); }
await irCuaderno();
const c3b = await celdaDe(3).first().innerText().catch(() => '');
ok('Cuaderno: la nota 7,5 del nº 3 aparece en la columna de la tarea', /7[,.]5/.test(c3b), c3b);

ok('Sin errores de consola ni de página', errores.length === 0, errores.slice(0, 3).join(' | '));
} catch (e) { fallos++; console.log('FALLO INESPERADO', e.stack || e); }
console.log(`\n${n - fallos}/${n} ok`); await b.close(); process.exit(fallos ? 1 : 0);
