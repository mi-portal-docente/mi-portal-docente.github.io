// E2E del escape room (alumno y guardián) con un Firestore de mentira en localStorage. Capturas en OUT.
//   PORTAL_BASE=http://127.0.0.1:8777/index.html OUT=/workspace/capturas-escape node escape_e2e.mjs
// El PIN 4821 es solo de esta prueba (el real lo pone el profesor en su panel y no se guarda en ningún sitio).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { hashCodigo, leerConfig } from './set-codigo.mjs';
import { SHOTS, SITE_URL, codigoClase } from './rutas.mjs';

const base = process.env.PORTAL_BASE || SITE_URL + 'index.html';
const OUT = (process.env.OUT || SHOTS).replace(/\/?$/, '/'); const V2 = OUT + 'v2/'; const V3 = OUT + 'v3/';
mkdirSync(V2, { recursive: true }); mkdirSync(V3, { recursive: true });
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fallos = 0, n = 0; const ok = (t, c, i = '') => { n++; if (!c) fallos++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + t + (i ? ' · ' + i : '')); };

async function pagina(viewport) {
  const ctx = await b.newContext({ viewport, hasTouch: viewport.width < 600, isMobile: viewport.width < 600 });
  await ctx.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: "window.PORTAL_FIREBASE={apiKey:'',projectId:''};" }));
  const c = leerConfig(); await ctx.addInitScript(([k, v]) => localStorage.setItem(k, v), ['portal.acceso', JSON.stringify({ version: c.version, hash: hashCodigo(codigoClase(), c.salt) })]);
  const pg = await ctx.newPage(); const errs = [];
  pg.on('dialog', (d) => d.accept()); pg.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERR ' + e.message); }); pg.on('console', (m) => { if (m.type() === 'error' && !/firebase|Firestore|net::|favicon|404/i.test(m.text())) errs.push(m.text()); });
  return { ctx, pg, errs };
}
// Firestore de mentira (mismas funciones que src/portal/escape-fb.js), guardado en localStorage «fake:escape»
const instalar = (pg, rol) => pg.evaluate((rol) => {
  const L = () => JSON.parse(localStorage.getItem('fake:escape') || '{"estado":null,"puertas":[],"prof":{},"log":[]}');
  const W = (f) => { const d = L(); f(d); localStorage.setItem('fake:escape', JSON.stringify(d)); };
  window.PORTAL.rol = rol; window.PORTAL.esProfesor = rol === 'profesor'; window.PORTAL.ambito = () => (rol === 'profesor' ? 'p' : 'aDEMO');
  const cbs = [];
  window.PORTAL.escape = {
    disponible: () => true, yo: () => 'gDemo_7',
    cargar: async () => ({ estado: L().estado, sinReglas: false }),
    guardar: async (s) => W((d) => { d.estado = JSON.parse(JSON.stringify({ ...s, al: 'gDemo_7', grupo: 'gDemo', numero: 7 })); }),
    puertas: async () => ({ abiertas: new Set(L().puertas), sinReglas: false }),
    abrirConPin: async (e, pin) => { W((d) => d.log.push('pin:' + e)); if (pin !== '4821') return { ok: false, motivo: 'pin' }; W((d) => { if (!d.puertas.includes(e)) d.puertas.push(e); }); return { ok: true }; },
    escucharProf: (cb) => { cb(L().prof || {}); window.__profCb = cb; return () => {}; },
    hayPin: async () => !!L().pinPuesto, fijarPin: async () => W((d) => { d.pinPuesto = true; d.log.push('fijarPin'); }),
    escucharGrupo: (g, cb) => { const emit = () => { const d = L(); const est = new Map(); if (d.estado) est.set('gDemo_7', d.estado); est.set('gDemo_3', { numero: 3, escena: 'E2', log: { inicio: Date.now() - 20 * 60000 }, evid: { E1: { correo: { t: 'Hola, soy el número 3. Quiero trabajar de técnico porque me gusta reparar. Un saludo y gracias por leerme, espero su respuesta pronto.', r: { teclas: 3, pegar: 2, saltos: 1 } } } } });
        const abre = new Map(d.puertas.map((e) => ['gDemo_7_' + e, { al: 'gDemo_7', esc: e }])); abre.set('gDemo_3_E1', { al: 'gDemo_3', esc: 'E1' }); cb({ estados: est, abre, prof: new Map(Object.entries({ gDemo_7: d.prof })) }); }; cbs.push(emit); emit(); window.__emit = emit; return () => {}; },
    abrirPuerta: async (al, e) => { W((d) => { d.log.push('abrir:' + al + ':' + e); if (al === 'gDemo_7' && !d.puertas.includes(e)) d.puertas.push(e); }); cbs.forEach((f) => f()); },
    cerrarPuerta: async (al, e) => { W((d) => { d.puertas = d.puertas.filter((x) => x !== e); }); cbs.forEach((f) => f()); },
    repetir: async (al, e, txt) => { W((d) => { d.log.push('repetir:' + al + ':' + e); d.prof = { repetir: { [e]: { txt, ms: Date.now() } } }; }); cbs.forEach((f) => f()); },
  };
  window.PORTAL.circ = { ...(window.PORTAL.circ || {}), grupos: () => [{ id: 'gDemo', nombre: 'Grupo de prueba', apartados: [] }] };
}, rol);
const ir = async (pg, h, ms = 1200) => { await pg.evaluate((h) => { location.hash = h; }, h); await pg.waitForTimeout(ms); };
const cerrarIntro = async (pg, foto) => { const bt = pg.locator('#escModal [data-e="tutofin"]').first(); if (await bt.count()) { if (foto) await pg.screenshot({ path: foto }); await bt.click(); } await pg.waitForTimeout(250); };
const fake = (pg) => pg.evaluate(async () => { const g = window.__act; if (g?.s && g.fb) { clearTimeout(g.tGuardar); await g.fb.guardar(g.s); } return JSON.parse(localStorage.getItem('fake:escape') || 'null'); });
const usar = async (pg, id) => { await pg.locator(`[data-e="ir:obj:${id}"],[data-e="usar:${id}"]`).first().click(); await pg.waitForTimeout(1600); };

// =================================================================== ALUMNO (ordenador)
{
  const { ctx, pg, errs } = await pagina({ width: 1366, height: 860 });
  await pg.goto(base + '#inicio'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { localStorage.removeItem('fake:escape'); Object.keys(localStorage).filter((k) => k.startsWith('escape:')).forEach((k) => localStorage.removeItem(k)); });
  await instalar(pg, 'alumno');
  await ir(pg, '#asig/proy2/actividades/escape/E3', 1800);
  ok('Saltar a E3 por la URL sin puertas abiertas lleva a E1', /\/escape\/E1$/.test(await pg.evaluate(() => location.hash)) && /Mi habitación/.test(await pg.locator('.esc-mapa li.act').innerText()), await pg.evaluate(() => location.hash));
  await cerrarIntro(pg, V2 + 'escritorio_tutorial.png');
  await pg.waitForTimeout(1200); await pg.screenshot({ path: V2 + 'escritorio_E1_inicio.png' });
  ok('Banda de objetivo: paso 1 de 3, el ordenador brilla', /Paso\s*1\s*de 3/i.test(await pg.locator('#escObjetivo').innerText()) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:ordenador"]').count()) === 1);
  // la puerta sin el reto hecho
  await usar(pg, 'puerta');
  ok('La puerta cerrada dice qué falta antes de llamar al guardián', /te falta/i.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  // moverse con el teclado
  const antes = await pg.evaluate(() => document.querySelector('#escAv').style.left);
  await pg.locator('#escPlano').focus(); await pg.keyboard.down('ArrowLeft'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowLeft');
  ok('El avatar se mueve con las flechas', antes !== (await pg.evaluate(() => document.querySelector('#escAv').style.left)));
  // pista del móvil (texto del JSON tal cual) y CV con trampa
  await usar(pg, 'movil');
  ok('El móvil muestra la pista del JSON tal cual', (await pg.locator('#escModal').innerText()).includes('Pista: no pongas tu dirección completa. Basta con la ciudad.'));
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  await usar(pg, 'ordenador'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: V2 + 'escritorio_E1_cv_paso1.png' });
  for (const op of ['datos:direccion', 'correo_dir:seria', 'foto:carnet', 'estudios:cfgb', 'habilidades:redes', 'habilidades:montaje', 'NEXT', 'experiencia:practicas']) { if (op === 'NEXT') await pg.locator('#escModal [data-e="cvir:5"]').last().click(); else await pg.locator(`#escModal [data-e="cvop:${op}"]`).click(); await pg.waitForTimeout(120); }
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V2 + 'escritorio_E1_cv_resumen.png' });
  ok('CV paso a paso completo (aunque con una trampa)', /CV listo/.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal [data-e="cvfin"]').click(); await pg.waitForTimeout(300);
  ok('Tras el CV, el objetivo pasa al buzón', /Paso\s*2\s*de 3/i.test(await pg.locator('#escObjetivo').innerText()) && (await pg.locator('.esc-hs.objetivo[data-e="ir:obj:buzon"]').count()) === 1);
  // buzón: no se puede pegar; escribir sí
  await usar(pg, 'buzon');
  const ta = pg.locator('#escC_correo');
  await ta.focus();
  await pg.evaluate(() => { const t = document.querySelector('#escC_correo'); const dt = new DataTransfer(); dt.setData('text/plain', 'Texto copiado de internet '.repeat(10)); t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  await pg.waitForTimeout(200);
  ok('Pegar está bloqueado y sale el aviso', (await ta.inputValue()) === '' && (await pg.locator('[data-aviso="correo"]').isVisible()) && /no se puede pegar/i.test(await pg.locator('[data-aviso="correo"]').innerText()));
  const correo = 'Hola, buenos dias:\nSoy Alex, acabo de terminar el Grado Basico.\nQuiero el puesto de ayudante de redes porque me gusta montar equipos.\nAdjunto mi CV.\nUn saludo.';
  await ta.pressSequentially(correo, { delay: 95 });
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V2 + 'escritorio_E1_buzon.png' });
  ok('Buzón: marcas de saludo y despedida en verde', (await pg.locator('#escChks .esc-chk.ok').count()) >= 3);
  await pg.locator('#escModal [data-e="entregar"]').click(); await pg.waitForTimeout(400);
  const st1 = await fake(pg);
  ok('Correo escrito y entregado; se guarda (evidencia y registro de escritura)', st1?.estado?.evid?.E1?.correo?.t === correo && !!st1.estado.evid.E1._entregado && st1.estado.evid.E1.correo.r.pegar === 1, JSON.stringify(st1?.estado?.evid?.E1?.correo?.r));
  // guardián: llamar, PIN malo, PIN bueno
  ok('Paso 3: llamar al guardián', /Llama al guardián/.test(await pg.locator('#escObjetivo').innerText()));
  await pg.locator('#escObjetivo [data-e="objetivo"]').click(); await pg.waitForTimeout(200);
  await pg.locator('#escModal [data-e="llamar"]').click(); await pg.waitForTimeout(300);
  ok('Llamar al guardián deja al alumno en la cola', (await fake(pg)).estado.llamada?.esc === 'E1');
  await pg.locator('#escModal').screenshot({ path: OUT + 'escritorio_E1_guardian_pin.png' });
  await pg.fill('#escPin', '1111'); await pg.locator('#escModal [data-e="pin"]').click(); await pg.waitForTimeout(400);
  ok('Con un PIN malo la puerta no se abre', /PIN incorrecto/.test(await pg.locator('#escModal').innerText()) && !(await fake(pg)).puertas.includes('E1'));
  await pg.fill('#escPin', '4821'); await pg.locator('#escModal [data-e="pin"]').click(); await pg.waitForTimeout(500);
  ok('Con el PIN del guardián se abre la puerta', /Puerta abierta/.test(await pg.locator('#escModal').innerText()) && (await fake(pg)).puertas.includes('E1'));
  await pg.locator('#escModal [data-e="usar:puerta"]').click(); await pg.waitForTimeout(800);
  ok('Se pasa a E2 (la ciudad)', /\/escape\/E2$/.test(await pg.evaluate(() => location.hash)));
  // empresa con CV con trampa → rechazo con motivo; arreglar el CV → entrevista
  await usar(pg, 'emp:redsur'); await pg.locator('#escModal [data-e="enviar"]').click(); await pg.waitForTimeout(300);
  ok('Una empresa rechaza el CV con la trampa y dice por qué', /dirección completa/.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V2 + 'escritorio_E2_rechazo.png' });
  await pg.locator('#escModal [data-e="cv"]').click(); await pg.locator('#escModal [data-e="cvir:0"]').first().click(); await pg.locator('#escModal [data-e="cvop:datos:ciudad"]').click(); await pg.locator('#escModal [data-e="cvfin"]').click(); await pg.waitForTimeout(300);
  await pg.locator('#escModal [data-e="enviar"]').click(); await pg.waitForTimeout(300);
  ok('Con el CV arreglado, entrevista', /entrevista/i.test(await pg.locator('#escModal').innerText()) && (await fake(pg)).estado.mini.E2.entrevista === 'redsur');
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  // texto que aparece de golpe → aviso al profesor
  await pg.locator('[data-e="evid"]').click(); await pg.waitForTimeout(200);
  await pg.evaluate(() => { const t = document.querySelector('#escC_empresas'); t.focus(); t.value = 'Empresa uno de Algeciras que repara ordenadores y su web es tal. '.repeat(4); t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' })); });
  await pg.waitForTimeout(300);
  const fe = (await fake(pg)).estado.evid.E2.empresas;
  ok('Texto que aparece de golpe: aviso al alumno y marca para el profesor', (await pg.locator('[data-aviso="empresas"]').isVisible()) && fe.r.saltos >= 1, JSON.stringify(fe.r));
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  await pg.waitForTimeout(600); await pg.screenshot({ path: V2 + 'escritorio_E2_ciudad.png' });
  // recargar: se recupera todo
  await pg.goto(base + '#inicio'); await pg.waitForTimeout(1200); await instalar(pg, 'alumno');
  await ir(pg, '#asig/proy2/actividades/escape/E5', 1800);
  const rec = await pg.evaluate(() => ({ h: location.hash, tit: document.querySelector('.esc-mapa li.act')?.innerText, inv: document.querySelectorAll('.esc-inv li').length }));
  ok('Al volver se recupera la partida (E2, inventario) y E5 por URL no se abre', /\/E2$/.test(rec.h) && /La ciudad/.test(rec.tit) && rec.inv >= 3, JSON.stringify(rec));
  await pg.locator('[data-e="sencillo"]').click(); await pg.waitForTimeout(300);
  ok('Modo sencillo: botones grandes en vez de sala', (await pg.locator('.esc-gb').count()) >= 8);
  await pg.screenshot({ path: OUT + 'escritorio_E2_modo_sencillo.png' });
  await pg.locator('[data-e="sencillo"]').click();
  // repetir del profesor
  await pg.locator('[data-e="evid"]').click(); await pg.waitForTimeout(150);
  await pg.locator('#escC_empresas').pressSequentially(' Mas datos.', { delay: 90 });
  await pg.locator('#escC_eleccion').pressSequentially('Elijo RedSur, departamento tecnico, porque me gusta instalar redes y quiero aprender mucho alli.', { delay: 60 });
  await pg.locator('#escModal [data-e="entregar"]').click(); await pg.waitForTimeout(300);
  await pg.locator('#escLado [data-e="guardian"]').click(); await pg.locator('#escModal [data-e="llamar"]').click(); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('fake:escape')); d.prof = { repetir: { E2: { txt: 'Falta la web de las empresas', ms: Date.now() } } }; localStorage.setItem('fake:escape', JSON.stringify(d)); window.__profCb(d.prof); });
  await pg.waitForTimeout(400);
  ok('«Repetir» del guardián cuelga la llamada y muestra el comentario', (await fake(pg)).estado.llamada === null && /Falta la web/.test(await pg.locator('#escLado').innerText()));
  ok('Sin errores en la consola (alumno)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
}
// =================================================================== ALUMNO (móvil)
{
  const { ctx, pg, errs } = await pagina({ width: 390, height: 844 });
  await pg.goto(base + '#inicio'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { localStorage.setItem('fake:escape', JSON.stringify({ estado: null, puertas: [], prof: {}, log: [] })); });
  await instalar(pg, 'alumno'); await ir(pg, '#asig/proy2/actividades/escape', 1800); await cerrarIntro(pg, V3 + 'movil_tutorial.png');
  await pg.waitForTimeout(1000); await pg.screenshot({ path: V2 + 'movil_E1_inicio.png' });
  const box = await pg.locator('#escPlano').boundingBox(); const a0 = await pg.evaluate(() => document.querySelector('#escAv').style.top);
  await pg.mouse.click(box.x + box.width * 0.62, box.y + box.height * 0.6); await pg.waitForTimeout(900);
  ok('Móvil: tocar el suelo mueve el avatar', a0 !== (await pg.evaluate(() => document.querySelector('#escAv').style.top)));
  await usar(pg, 'cajon'); await pg.screenshot({ path: V2 + 'movil_E1_pista.png' });
  await pg.evaluate(() => { localStorage.setItem('fake:escape', JSON.stringify({ estado: null, puertas: ['E1'], prof: {}, log: [] })); Object.keys(localStorage).filter((k) => k.startsWith('escape:a')).forEach((k) => localStorage.removeItem(k)); });
  await pg.goto(base + '#inicio'); await pg.waitForTimeout(1000); await instalar(pg, 'alumno'); await ir(pg, '#asig/proy2/actividades/escape/E2', 1800); await cerrarIntro(pg);
  await pg.waitForTimeout(800); await pg.screenshot({ path: V3 + 'movil_E2_ciudad.png' });
  for (const [e, ant] of [['E3', ['E1', 'E2']], ['E4', ['E1', 'E2', 'E3']], ['E5', ['E1', 'E2', 'E3', 'E4']]]) {
    await pg.evaluate(([e, ant]) => { const g = window.__act; ant.forEach((x) => g.abiertas.add(x)); g.irEscena(e); }, [e, ant]); await pg.waitForTimeout(700);
    await pg.screenshot({ path: V3 + `movil_${e}.png` });
  }
  await pg.locator('[data-e="ir:obj:pel:p3"]').count();
  ok('Sin errores en la consola (móvil)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
}
// =================================================================== PROFESOR: panel y prueba de E3–E5
{
  const { ctx, pg, errs } = await pagina({ width: 1366, height: 860 });
  await pg.goto(base + '#inicio'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const est = { v: 1, escena: 'E2', al: 'gDemo_7', grupo: 'gDemo', numero: 7, llamada: { esc: 'E2', ms: Date.now() - 3 * 60000 }, log: { inicio: Date.now() - 40 * 60000 }, mini: { E2: { entrevista: 'redsur' } }, evid: { E2: { empresas: { t: 'Tres empresas de la zona con su web.', r: { teclas: 30 } }, eleccion: { t: 'Departamento técnico.', r: { teclas: 20 } } } } };
    localStorage.setItem('fake:escape', JSON.stringify({ estado: est, puertas: ['E1'], prof: {}, log: [] })); Object.keys(localStorage).filter((k) => k.startsWith('escape:')).forEach((k) => localStorage.removeItem(k)); });
  await instalar(pg, 'profesor'); await ir(pg, '#asig/proy2/actividades/escape', 1800);
  const pin = await pg.locator('#escpPin').innerText();
  ok('Panel: pide poner el PIN la primera vez', /Pon tu PIN/.test(pin));
  await pg.fill('#escpP1', '4821'); await pg.fill('#escpP2', '4821'); await pg.locator('[data-p="fijarPin"]').click(); await pg.waitForTimeout(300);
  ok('Panel: PIN guardado (solo su huella) y se puede cambiar', /Cambiar el PIN/.test(await pg.locator('#escpPin').innerText()));
  const tabla = await pg.locator('#escpTabla').innerText();
  ok('Panel: la cola muestra al nº 07 llamando en E2 y el aviso del nº 03', /Llama \(E2\)/.test(tabla) && /07/.test(tabla) && (await pg.locator('.escp-flag').count()) >= 1, tabla.replace(/\s+/g, ' ').slice(0, 200));
  await pg.locator('tr[data-p="ver:gDemo_3"]').click(); await pg.waitForTimeout(200);
  ok('Detalle: pregunta del guardián y «posible texto no escrito aquí»', /Pregunta del guardián/.test(await pg.locator('#escpDet').innerText()) && /posible texto no escrito aquí/.test(await pg.locator('#escpDet').innerText()));
  await pg.locator('tr[data-p="ver:gDemo_7"]').click(); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + 'escritorio_profesor_panel.png', fullPage: true });
  await pg.fill('#escpRep', 'Revisa la web'); await pg.locator('[data-p="repetir:gDemo_7:E2"]').click(); await pg.waitForTimeout(200);
  await pg.locator('#escpDet [data-p="abrir:gDemo_7:E2"]').click(); await pg.waitForTimeout(300);
  const lg = (await fake(pg)).log;
  ok('Panel: «Repetir» y «Abrir puerta» llegan a los datos', lg.includes('repetir:gDemo_7:E2') && lg.includes('abrir:gDemo_7:E2') && (await fake(pg)).puertas.includes('E2'), lg.join(','));
  await pg.locator('[data-p="ranking"]').click(); await pg.waitForTimeout(200);
  ok('Clasificación por números de lista', /Nº 07/.test(await pg.locator('#escpDet').innerText()));
  // probar el juego como profesor: E3, E4, E5
  await pg.locator('[data-e="vista:juego"]').click(); await pg.waitForTimeout(600); await cerrarIntro(pg);
  await pg.evaluate(() => { const g = window.__act; ['E1', 'E2'].forEach((e) => g.abiertas.add(e)); g.irEscena('E3'); });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: V3 + 'escritorio_E3_taller.png' });
  ok('E3: 9 sospechosos en el taller', (await pg.locator('.esc-hs.oculto').count()) === 9);
  await pg.locator('[data-e="ir:obj:pel:p1"]').click(); await pg.waitForTimeout(1500);
  ok('E3: el peligro se responde paso a paso (empieza por el riesgo)', /qué riesgo hay/i.test(await pg.locator('#escModal').innerText()) && (await pg.locator('#escModal [data-e^="pel:senal"]').count()) === 0);
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E3_peligro_paso1.png' });
  await pg.locator('#escModal [data-e="pel:riesgo:1"]').click(); await pg.locator('#escModal [data-e="pel:senal:0"]').click();
  const en0 = await pg.evaluate(() => window.__act.s.energia);
  await pg.locator('#escModal [data-e="pel:medida:0"]').click(); await pg.waitForTimeout(200);
  ok('E3: un fallo resta energía, da pista y vuelve al paso mal', /casi/i.test(await pg.locator('#escModal').innerText()) && (await pg.locator('#escModal [data-e^="pel:riesgo"]').count()) > 0 && (await pg.evaluate(() => window.__act.s.energia)) < en0);
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E3_peligro_fallo.png' });
  await pg.locator('#escModal [data-e="pel:riesgo:0"]').click(); await pg.waitForTimeout(300);
  ok('E3: con riesgo, señal y medida correctos se marca el peligro', await pg.evaluate(() => !!window.__act.s.mini.E3.hallados.p1) && /peligro resuelto/i.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E3_peligro_ok.png' });
  await pg.locator('#escModal button[data-e="cerrar"]').first().click(); await pg.waitForTimeout(200);
  await pg.locator('[data-e="ir:obj:sen:s1"]').click(); await pg.waitForTimeout(1500);
  ok('E3: un señuelo dice que está bien', /está bien/i.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal button[data-e="cerrar"]').first().click(); await pg.waitForTimeout(200);
  await pg.screenshot({ path: V3 + 'escritorio_E3_progreso.png' });
  await pg.locator('#escLado [data-e="guardian"]').click({ force: true }); await pg.waitForTimeout(200);
  ok('E3: no se puede salir sin los 6 peligros', /te falta/i.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  await pg.evaluate(() => { const g = window.__act; g.abiertas.add('E3'); g.irEscena('E4'); });
  await pg.waitForTimeout(500); await pg.screenshot({ path: V3 + 'escritorio_E4_oficina.png' });
  await usar(pg, 'factura');
  await pg.locator('#escModal [data-e="fl:l1"]').click(); await pg.waitForTimeout(150);
  ok('E4: tocar una línea buena no vale', /Esa línea está bien/.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal [data-e="fl:iva"]').click(); await pg.waitForTimeout(150);
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E4_factura_paso2.png' });
  await pg.fill('#escTot', '279,51'); await pg.locator('#escModal [data-e="ftot"]').click(); await pg.waitForTimeout(200);
  ok('E4: factura resuelta con 279,51', await pg.evaluate(() => !!window.__act.s.mini.E4.facturaOk));
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E4_factura_ok.png' });
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  await usar(pg, 'cuadrante');
  await pg.locator('#escModal [data-e="cpers:Ana"]').click(); await pg.locator('#escModal [data-e="ccel:Miércoles|Mañana"]').click(); await pg.waitForTimeout(150);
  await pg.locator('#escModal [data-e="ccomp"]').click(); await pg.waitForTimeout(200);
  ok('E4: el cuadrante marca en rojo las reglas que no se cumplen', (await pg.locator('#escModal .esc-celda.mal').count()) > 0 && /no puede trabajar el miércoles/.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E4_cuadrante.png' });
  await pg.locator('#escModal button[data-e="cerrar"]').first().click();
  await pg.evaluate(() => { const g = window.__act; g.abiertas.add('E4'); g.irEscena('E5'); });
  await pg.waitForTimeout(500); await pg.screenshot({ path: V3 + 'escritorio_E5_local_vacio.png' });
  await usar(pg, 'inversor');
  await pg.fill('#escC_inv_nombre_logo', 'Re'); await pg.locator('#escModal [data-e="invok"]').click(); await pg.waitForTimeout(150);
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E5_rechazo.png' });
  ok('E5: el inversor rechaza un paso flojo', /inversor dice/i.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escC_inv_nombre_logo').pressSequentially('pifix', { delay: 120 }); await pg.locator('#escModal [data-e="logo:rocket"]').click(); await pg.waitForTimeout(100);
  await pg.locator('#escModal [data-e="invok"]').click(); await pg.waitForTimeout(300);
  ok('E5: con nombre y logo, el inversor lo aprueba y aparece el mueble', await pg.evaluate(() => !!window.__act.s.mini.E5.pasos.nombre_logo.ok) && (await pg.locator('.esc-rotulo').count()) === 1 && /aprobado/i.test(await pg.locator('#escModal').innerText()));
  await pg.locator('#escModal .esc-mcaja').screenshot({ path: V3 + 'escritorio_E5_aprobado.png' });
  await pg.locator('#escModal button[data-e="cerrar"]').first().click(); await pg.waitForTimeout(200);
  await pg.screenshot({ path: V3 + 'escritorio_E5_un_mueble.png' });
  await pg.evaluate(() => { const g = window.__act; for (const p of g.E.mini.empresa.pasos) g.s.mini.E5.pasos[p.id] = { ...(g.s.mini.E5.pasos[p.id] || {}), ok: true }; g.pintarSala(); g.pintarLado(); });
  await pg.waitForTimeout(300); await pg.screenshot({ path: V3 + 'escritorio_E5_amueblado.png' });
  ok('Sin errores en la consola (profesor)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
}
await b.close();
console.log(`\n${n - fallos}/${n} correctas`); process.exit(fallos ? 1 : 0);
