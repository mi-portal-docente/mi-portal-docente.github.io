// Pruebas del escape room (src/escape/motor.js): importador, puertas/URL, guardado, minijuegos, anti-pegar.
import * as PRUEBA_X from './src/escape/extra.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from './src/escape/motor.js';
import * as X from './src/escape/extra.js';
import * as T from './escape_textos_prueba.mjs';

const json = JSON.parse(readFileSync(new URL('./src/escape/contenido.json', import.meta.url), 'utf8'));
const C = M.importarContenido(json);

test('importador: el JSON de Pablo se carga tal cual (5 escenarios, objetos y minijuegos)', () => {
  assert.equal(C.escenarios.length, 5);
  assert.deepEqual(C.escenarios.map((e) => e.id), M.ESCENAS);
  assert.equal(C.escenarios[0].objetos.find((o) => o.id === 'movil').texto, 'Pista: no pongas tu dirección completa. Basta con la ciudad.');
  assert.ok(C.escenarios[2].mini.caza && C.escenarios[3].mini.cuadrante && C.escenarios[3].mini.factura && C.escenarios[4].mini.empresa);
  assert.equal(C.escenarios[2].mini.caza.peligros.length, 6);
});
test('importador: el repositorio no lleva el PIN y un PIN en el JSON se ignora', () => {
  assert.equal('pin_inicial' in json, false);
  const c2 = M.importarContenido({ ...json, pin_inicial: '1234' });
  assert.equal(c2.pinIgnorado, true); assert.equal(JSON.stringify(c2).includes('1234'), false);
});
test('importador: un JSON roto da errores claros', () => {
  assert.throws(() => M.importarContenido({ escenarios: [] }), /5 escenarios/);
  const roto = JSON.parse(JSON.stringify(json)); roto.escenarios[3].minijuego[1].linea_erronea = 'xx';
  assert.throws(() => M.importarContenido(roto), /línea errónea/);
});
test('puertas: sin abrir E1 no se entra a E2; saltar escenas por URL o por el estado guardado no vale', () => {
  assert.deepEqual(M.escenasPermitidas([]), ['E1']);
  assert.equal(M.escenaPermitida('E3', []), 'E1');
  assert.equal(M.escenaPermitida('E3', ['E1']), 'E2');
  assert.equal(M.escenaPermitida('E3', ['E1', 'E2']), 'E3');
  assert.equal(M.escenaPermitida('E5', ['E1', 'E3', 'E4']), 'E2'); // tienen que ir en orden
  assert.equal(M.escenaPermitida('ZZ', ['E1']), 'E2');
  assert.equal(M.terminado(['E1', 'E2', 'E3', 'E4', 'E5']), true);
});
test('guardado y recuperación: gana lo más reciente y no se pierden campos', () => {
  const s = M.estadoInicial(); s.evid.E1 = { correo: { t: 'Hola' } }; s.log.actMs = 100;
  const l = M.estadoInicial(); l.evid.E1 = { correo: { t: 'Hola, soy yo' } }; l.log.actMs = 200; l.escena = 'E9';
  const r = M.restaurar(s, l);
  assert.equal(r.evid.E1.correo.t, 'Hola, soy yo'); assert.equal(r.escena, 'E1'); assert.equal(r.energia, 100);
  assert.equal(M.restaurar(null, null).escena, 'E1');
  assert.equal(M.restaurar(JSON.parse(JSON.stringify(s)), null).evid.E1.correo.t, 'Hola');
});
const ev = (o) => Object.fromEntries(Object.entries(o).map(([k, t]) => [k, { t }]));
const cvBien = ev(T.CV);
test('E1: un CV incompleto no deja avanzar y dice qué falta; el completo pasa', () => {
  assert.equal(M.revisarCV({}, undefined).completo, false);
  const sinIdiomas = { ...cvBien }; delete sinIdiomas.cv_idiomas;
  const r = M.revisarCV(sinIdiomas, 'carnet'); assert.equal(r.completo, false); assert.deepEqual(r.faltan, ['Idiomas']);
  assert.equal(M.revisarCV(cvBien, undefined).completo, false); // falta la foto
  assert.match(M.revisarCV(cvBien, 'fiesta').trampas[0].motivo, /foto/);
  const ok = M.revisarCV(cvBien, 'carnet'); assert.equal(ok.completo, true, JSON.stringify(Object.entries(ok.campos).filter(([, v]) => !v.ok).map(([k, v]) => [k, v.fallos])));
  assert.equal(ok.hechos, ok.total);
  const st = M.estadoInicial(); st.evid.E1 = { ...cvBien }; st.mini.E1 = { cv: { foto: 'carnet' } };
  assert.equal(M.reto(C.escenarios[0], st, X.RETO_JUEGO).pasos[0].ok, true);
  assert.equal(M.reto(C.escenarios[0], st, X.RETO_JUEGO).listo, false); // falta el correo enviado
  st.evid.E1.correo = { t: T.CORREO }; st.evid.E1._entregado = 1; assert.equal(M.reto(C.escenarios[0], st, X.RETO_JUEGO).listo, true);
});
test('E1: el relleno no vale (teclear al azar, repetir, copiar el ejemplo, dirección completa)', () => {
  const campo = (id) => X.CV_CAMPOS.find((c) => c.id === id);
  assert.equal(M.revisarTexto(campo('cv_perfil'), 'asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf').ok, false);
  assert.equal(M.revisarTexto(campo('cv_perfil'), 'trabajo '.repeat(30)).ok, false);
  assert.match(M.calidad('hola hola hola hola hola hola hola hola hola'), /repetid|Repites|azar/);
  assert.equal(M.revisarTexto(campo('cv_perfil'), campo('cv_perfil').ejemplo).ok, false);
  assert.ok(M.revisarTexto(campo('cv_perfil'), campo('cv_perfil').ejemplo).fallos.some((f) => /copiado el ejemplo/.test(f)));
  assert.ok(M.revisarTexto(campo('cv_contacto'), '600 111 222 · alex@correo.es · Calle Real 5, 2º piso, Algeciras').fallos.some((f) => /dirección completa/.test(f)));
  assert.ok(M.revisarTexto(campo('cv_contacto'), '600 111 222 · elmasguapo@correo.es · Algeciras').fallos.some((f) => /serio/.test(f)));
  assert.equal(M.revisarTexto(campo('cv_tecnicas'), 'Montaje de ordenadores').ok, false); // solo 1 cosa
  const dup = { ...cvBien, cv_personales: { t: T.CV.cv_tecnicas } }; assert.equal(M.revisarCV(dup, 'carnet').completo, false);
  // el correo: saludo, quién, puesto, por qué y despedida; máximo 6 líneas
  assert.equal(M.revisarCorreo(T.CORREO).ok, true, M.revisarCorreo(T.CORREO).fallos.join(' | '));
  assert.ok(M.revisarCorreo('Hola. Un saludo.').fallos.some((f) => /mínimo/.test(f)));
  assert.ok(M.revisarCorreo((T.CORREO + '\n').repeat(3)).fallos.some((f) => /larguísimo/.test(f)));
});
test('guardados antiguos: cargan sin perder nada y sus textos se ven', () => {
  const viejo = { v: 1, escena: 'E2', pos: {}, inv: [], energia: 80, mini: { E1: { cv: { datos: 'ciudad', correo_dir: 'seria', foto: 'carnet', estudios: 'cfgb', habilidades: ['montaje'], experiencia: 'practicas' } }, E2: { entrevista: 'redsur', env: { redsur: { ok: true } } } }, evid: { E1: { correo: { t: 'Hola…' }, _entregado: 5 }, E2: { empresas: { t: 'Mis tres empresas de antes' } } }, log: { actMs: 5 } };
  const s = M.restaurar(viejo, null);
  assert.equal(s.mini.E1.cv.estudios, 'cfgb'); assert.equal(s.evid.E2.empresas.t, 'Mis tres empresas de antes'); assert.equal(s.mini.E2.entrevista, 'redsur'); assert.equal(s.escena, 'E2');
  assert.ok(M.listaTextos(C, 'E2', s).some((x) => x.id === 'empresas'));
  assert.match(M.resumenTexto(C, s, ['E1']), /Mis tres empresas de antes/);
  assert.equal(s.log.intro, undefined); // la introducción se ve una vez también en los guardados antiguos
});
test('sesiones: por defecto E1–E4; E5 solo si el profesor la abre (aunque la puerta anterior esté abierta)', () => {
  assert.deepEqual([...M.sesionesAbiertas([])], ['E1', 'E2', 'E3', 'E4']);
  assert.deepEqual([...M.sesionesAbiertas(['cerradas:' + M.claveSesion('E5')])], ['E1', 'E2', 'E3', 'E4', 'E5']);
  assert.deepEqual([...M.sesionesAbiertas(['cerradas:' + M.claveSesion('E2')])], ['E1', 'E3', 'E4']);
  assert.deepEqual([...M.sesionesAbiertas(['cerradas:' + M.claveSesion('E1')])], ['E1', 'E2', 'E3', 'E4'], 'E1 nunca se cierra');
  assert.deepEqual(M.escenasJugables(['E1', 'E2', 'E3', 'E4'], M.sesionesAbiertas([])), ['E1', 'E2', 'E3', 'E4']);
  assert.equal(M.escenaJugable('E5', ['E1', 'E2', 'E3', 'E4'], M.sesionesAbiertas([])), 'E4');
  assert.equal(M.escenaJugable('E3', ['E1', 'E2'], M.sesionesAbiertas(['cerradas:' + M.claveSesion('E2')])), 'E1');
});
test('E3: cada peligro pide una explicación escrita y la mejora necesita coste y motivo', () => {
  assert.equal(M.revisarPeligroTexto('p1', 'Mal.').ok, false);
  assert.equal(M.revisarPeligroTexto('p1', 'Alguien puede tocar el cable roto y llevarse una descarga eléctrica muy fuerte.').ok, true);
  assert.equal(M.revisarPeligroTexto('p3', 'Alguien puede tocar el cable roto y llevarse una descarga eléctrica muy fuerte.').ok, false); // no habla de caídas
  assert.ok(M.revisarMejora('Pondría canaletas para los cables y una regleta nueva para el taller.').fallos.some((f) => /€|euros|coste|cuánto/i.test(f)));
  assert.equal(M.revisarMejora('Pondría canaletas en el suelo para recoger los cables y cambiaría la regleta por una nueva con interruptor. Costaría unos 60 € y así nadie se tropieza ni se lleva una descarga.').ok, true);
  const st = M.estadoInicial(); st.mini.E3 = { hallados: { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, p6: 1 } }; st.evid.E3 = { mejora: { t: 'Poner canaletas.' }, _entregado: 1 };
  assert.equal(M.reto(C.escenarios[2], st, X.RETO_JUEGO).listo, false);
});
test('E2: ofertas con requisitos reales; rechazos por formación, CV, carta y competencia', () => {
  const d = (o = {}) => ({ cv: cvBien, foto: 'carnet', carta: '', cursos: {}, ...o });
  const E = Object.fromEntries(X.EMPRESAS.map((e) => [e.id, e]));
  assert.ok(X.EMPRESAS.every((e) => e.sueldo && e.candidatos > 0 && e.contrato && e.obligatorio.length));
  assert.match(M.postular(d({ carta: 'Hola' }), 'pcestrecho').motivo, /carta/);
  const carta = (id) => T.CARTA(E[id].nombre, E[id].busca);
  assert.equal(M.postular(d({ carta: carta('pcestrecho') }), 'pcestrecho').ok, true, M.postular(d({ carta: carta('pcestrecho') }), 'pcestrecho').motivo);
  const r = M.postular(d({ carta: carta('redsur') }), 'redsur'); assert.equal(r.ok, false); assert.equal(r.tipo, 'formacion'); assert.match(r.motivo, /PRL/);
  assert.equal(M.postular(d({ carta: carta('redsur'), cursos: { prl: 1, redes: 1 } }), 'redsur').ok, true);
  const cvSinPublico = { ...cvBien, cv_experiencia: { t: 'Prácticas del ciclo en un taller de reparación durante tres semanas en 2026. Ayudaba a montar equipos y revisaba los cables de red del taller.' } };
  const b = M.postular(d({ cv: cvSinPublico, carta: carta('bahia'), cursos: { ingles: 1 } }), 'bahia'); assert.equal(b.tipo, 'competencia'); assert.match(b.motivo, /96 candidatos/);
  assert.equal(M.postular(d({ cv: cvSinPublico, carta: carta('bahia'), cursos: { ingles: 1, atencion: 1 } }), 'bahia').ok, true);
  assert.match(M.postular(d({ carta: carta('redsur').replace(/RedSur Cableados/g, 'su empresa') }), 'redsur').motivo, /Nombra a la empresa/);
  assert.equal(M.postular(d({ carta: carta('tarifa') }), 'tarifa').tipo, 'nivel');
  const sinOfi = { ...cvBien, cv_informatica: { t: 'Windows, Linux, correo electrónico y navegador Chrome' } };
  assert.match(M.postular(d({ cv: sinOfi, carta: carta('barriosoft') }), 'barriosoft').motivo, /ofimática/);
  // cursos: hay que acertar las 3 preguntas y escribir el texto
  const prl = X.CURSOS.find((c) => c.id === 'prl');
  assert.deepEqual(M.revisarCurso(prl, [1, 0, 0], 'He aprendido que la empresa me tiene que dar los EPI gratis y a desconectar antes de tocar.').mal, [0]);
  assert.equal(M.revisarCurso(prl, [0, 0, 0], 'He aprendido que la empresa me tiene que dar los EPI gratis y a desconectar antes de tocar.').ok, true);
  // libreta: 3 empresas reales distintas
  const L = M.revisarLibreta(ev(T.LIBRETA)); assert.equal(L.ok && L.eleccion.ok, true, JSON.stringify(L.fichas.map((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.fallos])))) + L.eleccion.fallos);
  assert.equal(M.revisarLibreta(ev({ ...T.LIBRETA, emp2_nombre: 'PC Estrecho' })).ok, false);
  assert.equal(M.revisarLibreta(ev({ ...T.LIBRETA, emp3_web: 'no tiene' })).ok, false);
});
test('E3: caza de peligros con los datos del JSON', () => {
  const p = C.escenarios[2].mini.caza.peligros[0];
  assert.equal(M.cazaComprobar(p, { riesgo: p.riesgo, senal: p.senal, medida: p.medida }).ok, true);
  assert.deepEqual(M.cazaComprobar(p, { riesgo: 'Incendio', senal: p.senal, medida: p.medida }).mal, ['riesgo']);
});
test('E4: cuadrante con las 3 reglas y factura con trampa', () => {
  const def = C.escenarios[3].mini.cuadrante; const A = {};
  const turnos = { Lunes: [['Ana'], ['Luis', 'Marta']], Martes: [['Youssef'], ['Ana', 'Luis']], 'Miércoles': [['Marta'], ['Luis', 'Youssef']], Jueves: [['Ana'], ['Marta', 'Youssef']], Viernes: [['Luis'], ['Ana', 'Marta']] };
  for (const [d, [m, t]] of Object.entries(turnos)) { A[`${d}|Mañana`] = m; A[`${d}|Tarde`] = t; }
  assert.equal(M.cuadranteComprobar(def, A).ok, true, JSON.stringify(M.cuadranteComprobar(def, A).avisos));
  const B = { ...A, 'Miércoles|Mañana': ['Ana'] }; assert.ok(M.cuadranteComprobar(def, B).avisos.some((a) => a.regla === 'r3'));
  const D = { ...A, 'Lunes|Tarde': ['Luis'] }; assert.ok(M.cuadranteComprobar(def, D).avisos.some((a) => a.regla === 'r2'));
  const E = {}; for (const d of def.dias) { E[`${d}|Mañana`] = ['Luis']; E[`${d}|Tarde`] = ['Luis', 'Marta']; } assert.ok(M.cuadranteComprobar(def, E).avisos.some((a) => a.regla === 'r1'));
  const f = C.escenarios[3].mini.factura;
  assert.equal(M.facturaLineaOk(f, 'iva'), true); assert.equal(M.facturaLineaOk(f, 'l1'), false);
  assert.equal(M.facturaTotalOk(f, '279,51'), true); assert.equal(M.facturaTotalOk(f, '279.51 €'), true); assert.equal(M.facturaTotalOk(f, '277,20'), false);
});
test('E5: el inversor rechaza respuestas flojas y acepta las completas', () => {
  const P = Object.fromEntries(C.escenarios[4].mini.empresa.pasos.map((p) => [p.id, p]));
  assert.equal(M.inversor(P.nombre_logo, { texto: 'Re', logo: 'cpu' }).ok, false);
  assert.equal(M.inversor(P.nombre_logo, { texto: 'RepaFix', logo: 'cpu' }).ok, true);
  assert.equal(M.inversor(P.producto, { texto: 'Arreglo móviles.' }).ok, false);
  assert.equal(M.inversor(P.producto, { texto: 'Reparamos móviles y portátiles a domicilio en Algeciras para familias y pequeñas tiendas. Mi empresa nace de PC Estrecho, donde trabajaba de técnico.' }).ok, true);
  assert.equal(M.inversor(P.organizacion, { eleccion: 'Lineal', texto: 'Tendrá un jefe arriba y debajo los departamentos.' }).ok, false);
  assert.equal(M.inversor(P.organizacion, { eleccion: 'Circular', texto: 'La dirección estará en el centro de la empresa y alrededor, todos conectados, los departamentos técnico, ventas y administración, que hablan entre ellos cada día.' }).ok, true);
});
test('anti-pegar: pegar, texto de golpe y escritura demasiado rápida dejan aviso; escribir normal, no', () => {
  const r = M.nuevoRegistro(); let t = 1000; let n = 0;
  for (let i = 0; i < 80; i++) { M.registrarEntrada(r, { antes: n, despues: n + 1, t }); n++; t += 220; }
  assert.equal(M.sospecha(r, 'x'.repeat(80)).aviso, false);
  const p = M.nuevoRegistro(); assert.equal(M.registrarEntrada(p, { tipo: 'insertFromPaste' }), 'pegar'); assert.equal(M.sospecha(p, '').aviso, true);
  const s = M.nuevoRegistro(); assert.equal(M.registrarEntrada(s, { antes: 0, despues: 300, t: 1 }), 'salto'); assert.equal(M.sospecha(s, 'y'.repeat(300)).fuerte, true);
  const q = M.nuevoRegistro(); let k = 0; let sen = null; for (let i = 0; i < 60; i++) { sen = M.registrarEntrada(q, { antes: k, despues: k + 2, t: 1000 + i * 40 }) || sen; k += 2; }
  assert.equal(sen, 'rapido'); assert.ok(M.sospecha(q, 'z'.repeat(120)).motivos.some((x) => /rápida/.test(x)));
});

test('cuadrante: las 4 personas tienen que trabajar (el reto dice «coloca a las 4 personas»)', () => {
  const def = C.escenarios[3].mini.cuadrante; const A = {};
  const sin = ['Luis', 'Marta', 'Youssef']; let k = 0;
  for (const d of def.dias) { A[`${d}|Mañana`] = [sin[k++ % 3]]; A[`${d}|Tarde`] = [sin[k++ % 3], sin[k++ % 3]]; }
  const r = M.cuadranteComprobar(def, A);
  assert.equal(r.ok, false); assert.ok(r.avisos.some((a) => a.regla === 'todas' && a.persona === 'Ana'), JSON.stringify(r.avisos));
});

test('A7: el PIN del guardián solo vale en horario de clase (hora de Madrid); el horario del grupo manda', () => {
  const t = (iso) => Date.parse(iso);
  assert.equal(M.puertaEnClase(t('2026-12-03T09:30:00+01:00')), true, 'jueves 9:30 en clase');
  assert.equal(M.puertaEnClase(t('2026-12-03T18:00:00+01:00')), false, 'jueves 18:00 en casa');
  assert.equal(M.puertaEnClase(t('2026-12-05T10:00:00+01:00')), false, 'sábado');
  assert.equal(M.puertaEnClase(t('2026-12-03T07:59:00+01:00')), false);
  const h = { dias: [4], desde: 16 * 60, hasta: 19 * 60, offset: 60 };
  assert.equal(M.puertaEnClase(t('2026-12-03T18:00:00+01:00'), h), true, 'grupo de tarde');
  assert.equal(M.puertaEnClase(t('2026-12-03T09:30:00+01:00'), h), false);
});

test('D2/D3: protección colectiva y EPI por peligro; quién es responsable y por qué', () => {
  const X = PRUEBA_X;
  assert.equal(M.protComprobar('p6', { colectiva: X.PROTECCION.colectiva[4], epi: X.PROTECCION.epi[1] }).ok, true);
  assert.deepEqual(M.protComprobar('p6', { colectiva: X.PROTECCION.colectiva[4], epi: X.PROTECCION.epi[3] }).mal, ['epi']);
  assert.deepEqual(M.protComprobar('p2', { colectiva: X.PROTECCION.colectiva[1], epi: X.PROTECCION.epi[3] }).mal, ['colectiva']);
  assert.equal(M.revisarResponsable('empresa', 'La empresa tiene que dar los EPI y formar, y el trabajador tiene que usarlos porque si no hay accidentes.').ok, false);
  assert.equal(M.revisarResponsable('ambos', 'Los dos.').ok, false);
  assert.equal(M.revisarResponsable('ambos', 'La empresa tiene que dar los EPI y formar, y el trabajador tiene que usarlos porque si no hay accidentes.').ok, true);
});
