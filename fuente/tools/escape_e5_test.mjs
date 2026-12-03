// Pruebas del E5 nuevo (spin-off, bloque F) y de I2 «Abrir escenario» (lógica pura, sin navegador).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from './src/escape/motor.js';
import * as E from './src/escape/e5/modelo.js';
import { svgOrganigrama, svgEsquema } from './src/escape/e5/svg.js';
import { E5 as T, EPI } from './escape_e5_textos.mjs';

const C = M.importarContenido(JSON.parse(readFileSync(new URL('./src/escape/contenido.json', import.meta.url), 'utf8')));
const nuevo = () => { const s = M.estadoInicial(); s.escena = 'E5'; return s; };
const escribe = (s, o) => { s.evid.E5 = s.evid.E5 || {}; for (const [k, v] of Object.entries(o)) s.evid.E5[k] = { t: v, r: { teclas: v.length } }; };
const IMG = 'data:image/webp;base64,' + 'A'.repeat(400);
function completo() {
  const s = nuevo(); escribe(s, T); const sp = E.spin(s);
  sp.img = { logo: IMG, producto: IMG }; sp.mejoras = ['consumo', 'precio'];
  sp.org = { tipo: 'lineal', pos: { dir: [50, 12], d1: [15, 55], d2: [38, 55], d3: [62, 55], d4: [85, 55] }, fl: [{ de: 'dir', a: 'd1' }, { de: 'dir', a: 'd2' }, { de: 'dir', a: 'd3' }, { de: 'dir', a: 'd4' }] };
  sp.tec = ['nube', 'ciber']; sp.esquema = { s1: 'cliente', s2: 'internet', s3: 'servidor' };
  sp.segDep = ['d1', 'd3', 'd2']; sp.epi = EPI; sp.ods = 12; return s;
}

test('F0: el E5 nuevo tiene 7 pasos F1–F7, sin forma jurídica, trámites, equilibrio, costes, inversión ni financiación', () => {
  assert.deepEqual(E.PASOS_E5.map((p) => p.n), ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']);
  const todo = JSON.stringify(E.PASOS_E5) + JSON.stringify(Object.values(E.CAMPOS).map((c) => c.titulo + (c.pista || '')));
  for (const w of [/jur[ií]dica/i, /tr[aá]mite/i, /equilibrio/i, /costes fijos/i, /variables/i, /inversi[oó]n inicial/i, /financiaci/i]) assert.ok(!w.test(todo), String(w));
  for (const p of E.PASOS_E5) { assert.ok(p.explica.length > 60 && p.explica.length < 230, p.id + ' explicación 2–3 líneas'); assert.ok(p.ejemplo && p.mueble, p.id); }
  assert.equal(new Set(E.PASOS_E5.map((p) => p.mueble)).size, 7);
});
test('F1–F7: todo vacío → el inversor pone pegas en cada paso; completo → aprueba los 7', () => {
  const v = nuevo(); for (const p of E.PASOS_E5) { const r = E.inversorE5(p.id, v); assert.equal(r.ok, false, p.id); assert.ok(r.pegas.length >= 1); }
  const s = completo(); for (const p of E.PASOS_E5) { const r = E.revisarPaso(p.id, s); assert.equal(r.ok, true, p.id + ': ' + r.pegas.join(' | ')); }
});
test('F1: empresa del juego (ficticia) no vale; eslogan de más de 8 palabras no vale; sin logo no vale', () => {
  const s = completo(); escribe(s, { ref_nombre: 'PC Estrecho' }); assert.match(E.revisarPaso('ref', s).pegas.join(), /inventada/);
  const s2 = completo(); escribe(s2, { emp_eslogan: 'uno dos tres cuatro cinco seis siete ocho nueve' }); assert.match(E.revisarPaso('ref', s2).pegas.join(), /8 palabras/);
  const s3 = completo(); delete E.spin(s3).img.logo; assert.match(E.revisarPaso('ref', s3).pegas.join(), /logo/);
});
test('F2: hacen falta 2 mejoras explicadas, imagen y precio en número', () => {
  const s = completo(); E.spin(s).mejoras = ['consumo']; assert.match(E.revisarPaso('producto', s).pegas.join(), /2 mejoras/);
  const s2 = completo(); escribe(s2, { prod_precio: 'barato' }); assert.match(E.revisarPaso('producto', s2).pegas.join(), /precio/i);
});
test('F3: copiar la pista del socio o repetir una ventaja se rechaza', () => {
  const s = completo(); escribe(s, { spin_que: 'Spin-off: empresa nueva que nace de otra empresa (o de una universidad) para explotar una idea o producto nuevo.' });
  assert.match(E.revisarPaso('spinoff', s).pegas.join(), /copiado/);
  const s2 = completo(); escribe(s2, { spin_v2: T.spin_v1 }); assert.match(E.revisarPaso('spinoff', s2).pegas.join(), /igual/);
  const s3 = completo(); escribe(s3, { spin_i1: 'asdf asdf asdf asdf asdf asdf asdf asdf' }); assert.equal(E.revisarPaso('spinoff', s3).ok, false);
});
test('F4: organigrama — mínimo 4 departamentos, fuera de la bandeja, unidos con flechas, lineal arriba / circular en el centro', () => {
  const s = completo(); assert.ok(E.revisarOrganigrama(s).ok);
  const b = completo(); E.spin(b).org.pos = {}; assert.match(E.revisarOrganigrama(b).fallos.join(), /bandeja/);
  const f = completo(); E.spin(f).org.fl = [['dir', 'd1']]; assert.match(E.revisarOrganigrama(f).fallos.join(), /sueltos/);
  const c = completo(); E.spin(c).org.tipo = 'circular'; assert.match(E.revisarOrganigrama(c).fallos.join(), /CENTRO/);
  E.spin(c).org.pos = { dir: [50, 40], d1: [20, 15], d2: [80, 15], d3: [20, 70], d4: [80, 70] }; assert.ok(E.revisarOrganigrama(c).ok, E.revisarOrganigrama(c).fallos.join());
  const l = completo(); E.spin(l).org.fl = [['d1', 'dir'], ['d2', 'dir'], ['d3', 'dir'], ['d4', 'dir']]; assert.match(E.revisarOrganigrama(l).fallos.join(), /salen de la direcci/);
  const t = completo(); escribe(t, { org_d4_n: '', org_d4_h: '' }); assert.match(E.revisarPaso('organizacion', t).pegas.join(), /al menos 4/);
});
test('F5: 2 tecnologías exactas y el esquema cliente → Internet → servidor (con señuelos)', () => {
  const s = completo(); E.spin(s).tec = ['nube']; assert.match(E.revisarPaso('tecnologia', s).pegas.join(), /2 tecnolog/);
  const e = completo(); E.spin(e).esquema = { s1: 'cliente', s2: 'impresora', s3: 'servidor' }; assert.match(E.revisarEsquema(e).msg, /Impresora/);
  E.spin(e).esquema = { s1: 'servidor', s2: 'internet', s3: 'cliente' }; assert.match(E.revisarEsquema(e).msg, /orden/);
  E.spin(e).esquema = { s1: 'cliente', s2: 'internet' }; assert.equal(E.revisarEsquema(e).ok, false);
});
test('F6 / K2: la tabla de EPI la suma el juego (2×3,50 + 2×6 + 1×45,90 = 64,90 €) y pide 3 filas válidas', () => {
  const s = completo(); assert.equal(E.totalEPI(s), 64.9);
  assert.equal(E.sumaEPI([{ n: 'Guantes', u: 3, p: 2.5 }, { n: 'Casco', u: 1, p: 10 }]), 17.5);
  assert.equal(E.sumaEPI([{ n: 'Guantes', u: 0, p: 2.5 }, { n: 'x', u: 1, p: 10 }]), 0);
  E.spin(s).epi = [EPI[0]]; assert.match(E.revisarPaso('seguridad', s).pegas.join(), /al menos 3 filas/);
  const c = completo(); escribe(c, { seg_1_colectiva: 'Guantes y gafas' }); assert.match(E.revisarPaso('seguridad', c).pegas.join(), /Eso es un EPI/);
  const d = completo(); escribe(d, { seg_2_epi: 'Ventilación' }); assert.match(E.revisarPaso('seguridad', d).pegas.join(), /EPI lo lleva/);
  const x = completo(); escribe(x, { epi_3_n: 'Extintor' }); assert.match(E.revisarPaso('seguridad', x).pegas.join(), /solo van EPI/);
});
test('F7: ODS 1–17 y correo al equipo de máx. 6 líneas con nombre de la empresa y una tarea', () => {
  assert.equal(E.ODS.length, 17); assert.deepEqual(E.ODS.map((o) => o.n), Array.from({ length: 17 }, (_, i) => i + 1));
  const s = completo(); delete E.spin(s).ods; assert.match(E.revisarPaso('ods', s).pegas.join(), /17 ODS/);
  const l = completo(); escribe(l, { correo_equipo: T.correo_equipo + '\nuna\ndos\ntres' }); assert.match(E.revisarPaso('ods', l).pegas.join(), /6 l/);
  const n = completo(); escribe(n, { correo_equipo: T.correo_equipo.replace('VerdePad', 'nuestra empresa') }); assert.match(E.revisarPaso('ods', n).pegas.join(), /Presenta tu empresa/);
});
test('E5 en motor: reto/guardián con los 7 pasos, listaTextos y resumen; ficha y SVG para escaparate/PDF', () => {
  const s = completo(); const E5 = C.escenarios[4];
  assert.equal(M.reto(E5, s).listo, false);
  for (const p of E.PASOS_E5) E.spin(s).pasos[p.id] = { ok: true, ms: 1, intentos: 1 };
  assert.equal(M.reto(E5, s).listo, true); assert.equal(M.reto(E5, s).pasos.length, 7);
  const L = M.listaTextos(C, 'E5', s).map((x) => x.id); assert.ok(L.includes('emp_nombre') && L.includes('correo_equipo') && L.includes('org_d1_h'));
  const R = M.resumenTexto(C, s, new Set()); assert.match(R, /VerdePad/); assert.match(R, /64,90 €/); assert.match(R, /ODS n\.º 12/);
  const F = E.fichaE5(s); assert.equal(F.nombre, 'VerdePad'); assert.equal(F.org.nodos.length, 5); assert.equal(F.org.flechas.length, 4); assert.equal(F.seguridad.total, 64.9); assert.equal(F.ods.nombre, 'Producción y consumo responsables');
  assert.match(svgOrganigrama(F), /<svg[\s\S]*marker-end[\s\S]*Técnico/); assert.match(svgEsquema(F), /Ordenador del cliente[\s\S]*Red \/ Internet[\s\S]*Nube \/ servidor/);
  assert.deepEqual(Object.keys(E.CRITERIOS_E5), E.PASOS_E5.map((p) => p.id));
});
test('K2 guardado y recuperación del E5: lo nuevo se recupera y una partida con el E5 antiguo carga sin perder nada', () => {
  const s = completo(); E.spin(s).pasos.ref = { ok: true, ms: 5, intentos: 2 }; s.log.actMs = 10;
  const back = M.restaurar(JSON.parse(JSON.stringify(s)), null);
  assert.equal(back.mini.E5.spin.pasos.ref.intentos, 2); assert.equal(back.evid.E5.emp_nombre.t, 'VerdePad'); assert.equal(E.totalEPI(back), 64.9);
  const viejo = M.estadoInicial(); viejo.escena = 'E5'; viejo.mini.E5 = { pasos: { nombre_logo: { ok: true, logo: 'cpu' }, producto: { ok: true } } }; viejo.evid.E5 = { inv_nombre_logo: { t: 'RedSur Fix' }, inv_producto: { t: 'Texto antiguo del producto que nace de PC Estrecho.' } };
  const v = M.restaurar(viejo, null); assert.equal(v.mini.E5.pasos.nombre_logo.ok, true); assert.equal(E.aprobados(v), 0); assert.equal(E.fichaE5(v).antigua, true);
  const L = M.listaTextos(C, 'E5', v); assert.ok(L.some((x) => x.id === 'inv_producto' && /versión anterior/.test(x.etiqueta)));
  assert.match(M.resumenTexto(C, v, new Set()), /Texto antiguo del producto/);
});
test('I2 / K2 «Abrir escenario»: por alumno y para todo el grupo, saltadas «no superada», sin abrir puertas', () => {
  const ap = ['proy2', `cerradas:eee.p3,${M.claveSalto('E5', 7)},${M.claveSalto('E3')}`];
  assert.deepEqual([...M.saltosDe(ap, 7)].sort(), ['E3', 'E5']); assert.deepEqual([...M.saltosDe(ap, 8)], ['E3']);
  const G = M.saltosGrupo(ap); assert.deepEqual([...G.grupo], ['E3']); assert.deepEqual([...G.alumnos.get(7)], ['E5']);
  assert.deepEqual(M.escenasPermitidas(new Set(), M.saltosDe(ap, 7)), ['E1', 'E3', 'E5']);
  assert.deepEqual(M.escenasPermitidas(new Set(['E3']), M.saltosDe(ap, 8)), ['E1', 'E3', 'E4']);
  assert.deepEqual(M.noSuperadas(new Set(['E1']), M.saltosDe(ap, 7)), ['E2', 'E3', 'E4']);
  // la sesión de E5 está cerrada para la clase, pero el salto del profesor deja entrar al nº 7
  const ses = M.sesionesAbiertas(ap); assert.equal(ses.has('E5'), false);
  assert.equal(M.escenaJugable('E5', new Set(), ses, M.saltosDe(ap, 7)), 'E5');
  assert.equal(M.escenaJugable('E5', new Set(), ses, M.saltosDe(ap, 8)), 'E3');
  // las claves no tocan las demás: el laboratorio eee.p3 sigue cerrado y las sesiones igual
  assert.deepEqual([...M.sesionesAbiertas(ap)].sort(), [...M.sesionesAbiertas(['proy2', 'cerradas:eee.p3'])].sort());
});
test('A8 / K2: sin salto ni puerta no se puede saltar de escena por URL', () => {
  for (const e of ['E2', 'E3', 'E4', 'E5']) assert.equal(M.escenaJugable(e, new Set(), M.sesionesAbiertas([]), new Set()), 'E1', e);
  assert.equal(M.escenaJugable('E4', new Set(['E1', 'E2']), M.sesionesAbiertas([]), new Set()), 'E3');
  assert.equal(M.escenaJugable('E5', new Set(['E1', 'E2', 'E3', 'E4']), M.sesionesAbiertas([]), new Set()), 'E4'); // E5 cerrada en sesión
});

test('K2: el estado del E5 se puede guardar en Firestore (sin listas dentro de listas)', () => {
  const s = completo(); const sp = E.spin(s); E.guardarFlechas(sp, E.flechasDe(sp));
  const anidada = (v) => Array.isArray(v) ? v.some((x) => Array.isArray(x) || anidada(x)) : (v && typeof v === 'object' ? Object.values(v).some(anidada) : false);
  assert.equal(anidada(JSON.parse(JSON.stringify(s))), false);
  assert.deepEqual(E.flechasDe({ org: { fl: [['dir', 'd1'], { de: 'dir', a: 'd2' }] } }), [['dir', 'd1'], ['dir', 'd2']]);
  assert.equal(E.revisarPaso('organizacion', s).ok, true);
});
