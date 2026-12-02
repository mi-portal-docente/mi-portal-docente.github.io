// Pruebas del escape room (src/escape/motor.js): importador, puertas/URL, guardado, minijuegos, anti-pegar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from './src/escape/motor.js';
import { CV_BLOQUES } from './src/escape/extra.js';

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
const cvBueno = { datos: 'ciudad', correo_dir: 'seria', foto: 'carnet', estudios: 'cfgb', habilidades: ['montaje', 'redes', 'ingles', 'equipo'], experiencia: 'practicas' };
const correoBueno = 'Hola, buenos días:\nMe llamo Alex y acabo de terminar el Grado Básico de Informática.\nQuiero trabajar de ayudante técnico en su empresa porque me gusta reparar equipos.\nAdjunto mi CV.\nUn saludo.';
test('E1/E2: CV con trampas y correo malo son rechazados con su motivo; bien hecho, entrevista', () => {
  assert.equal(M.evaluarCV(cvBueno).completo, true);
  assert.match(M.postular({ ...cvBueno, datos: 'direccion' }, correoBueno, 'redsur').motivo, /dirección completa/);
  assert.match(M.postular({ ...cvBueno, foto: 'fiesta' }, correoBueno, 'redsur').motivo, /foto/);
  assert.match(M.postular({ ...cvBueno, experiencia: undefined }, correoBueno, 'redsur').motivo, /incompleto/);
  assert.match(M.postular(cvBueno, 'Hola. Un saludo.', 'redsur').motivo, /corto/);
  assert.match(M.postular(cvBueno, (correoBueno + '\n').repeat(3), 'redsur').motivo, /larguísimo/);
  assert.equal(M.postular(cvBueno, correoBueno, 'redsur').ok, true);
  assert.equal(M.postular(cvBueno, correoBueno, 'tarifa').ok, false);
  assert.match(M.postular({ ...cvBueno, habilidades: ['montaje'] }, correoBueno, 'bahia').motivo, /inglés/);
  assert.ok(CV_BLOQUES.every((b) => b.opciones.some((o) => o.ok)));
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
  assert.equal(M.inversor(P.producto, { texto: 'Reparamos móviles y portátiles a domicilio en Algeciras. Mi empresa nace de PC Estrecho, donde trabajaba.' }).ok, true);
  assert.equal(M.inversor(P.organizacion, { eleccion: 'Lineal', texto: 'Tendrá un jefe arriba y debajo los departamentos.' }).ok, false);
  assert.equal(M.inversor(P.organizacion, { eleccion: 'Circular', texto: 'La dirección en el centro y alrededor técnico, ventas y administración.' }).ok, true);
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
test('reto: E1 listo solo con CV completo, correo y entrega', () => {
  const e1 = C.escenarios[0]; const s = M.estadoInicial();
  assert.equal(M.reto(e1, s).listo, false);
  s.mini.E1 = { cv: cvBueno }; s.evid.E1 = { correo: { t: correoBueno }, _entregado: true };
  assert.equal(M.reto(e1, s).listo, true);
});

test('cuadrante: las 4 personas tienen que trabajar (el reto dice «coloca a las 4 personas»)', () => {
  const def = C.escenarios[3].mini.cuadrante; const A = {};
  const sin = ['Luis', 'Marta', 'Youssef']; let k = 0;
  for (const d of def.dias) { A[`${d}|Mañana`] = [sin[k++ % 3]]; A[`${d}|Tarde`] = [sin[k++ % 3], sin[k++ % 3]]; }
  const r = M.cuadranteComprobar(def, A);
  assert.equal(r.ok, false); assert.ok(r.avisos.some((a) => a.regla === 'todas' && a.persona === 'Ana'), JSON.stringify(r.avisos));
});
