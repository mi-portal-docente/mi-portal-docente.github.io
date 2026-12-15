// Pruebas de lo final del escape room (src/escape/final): rúbrica por criterios, votos del escaparate,
// «Mi historia» (textos, estrellas, línea del tiempo), adaptador del E5 y la hoja del informe/PDF.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from './src/escape/motor.js';
import * as FM from './src/escape/final/modelo.js';
import * as E5M from './src/escape/e5/modelo.js';
import { fichaE5, noSuperadas } from './src/escape/final/e5.js';
import { informeCuerpo, documentoInforme } from './src/escape/final/informe.js';
import { organigramaSVG, esquemaSVG } from './src/escape/final/dibujos.js';

const C = M.importarContenido(JSON.parse(readFileSync(new URL('./src/escape/contenido.json', import.meta.url), 'utf8')));
const FRASE = 'Tenia que hacer mi curriculum completo con todos los apartados. Lo hice poco a poco y me costo mucho el perfil profesional.';
const CONCL = 'He aprendido que buscar trabajo cuesta y que el CV tiene que estar completo y sin faltas. Tambien he aprendido a trabajar seguro: cada riesgo necesita su EPI y la proteccion colectiva va primero. Crear una empresa spin-off exige conocer el producto y a los competidores. Me ha gustado mucho el escaparate final con mis companeros.';
const NUEVO = { F1: { empresaRef: 'Nvidia', refHace: 'Chips gráficos', refProducto: 'Jetson Nano', nombre: 'ChipVerde', eslogan: 'IA que gasta poco', logo: 'data:image/png;base64,AAAA' },
  F2: { nombre: 'Verde Nano', precio: '89', mejoras: [{ tipo: 'consumo', texto: 'gasta la mitad' }, { tipo: 'precio', texto: 'más barato' }], imagen: 'data:image/jpeg;base64,BBBB' },
  F3: { que: 'Una empresa que nace de otra', diferencia: 'Somos pequeños', ventajas: ['Apoyo', 'Clientes'], inconvenientes: ['Riesgo', 'Poco dinero'] },
  F4: { tipo: 'Lineal', porque: 'Hay un jefe', deps: [{ id: 'a', nombre: 'Dirección', hace: 'Decide' }, { id: 'b', nombre: 'Técnico', hace: 'Diseña' }, { id: 'c', nombre: 'Ventas', hace: 'Vende' }, { id: 'd', nombre: 'Soporte', hace: 'Ayuda' }], flechas: [{ de: 'a', a: 'b' }, { de: 'a', a: 'c' }, { de: 'a', a: 'd' }] },
  F5: { elegidas: [{ id: 'nube', nombre: 'Nube', para: 'guardar datos' }, { id: 'ia', nombre: 'IA', para: 'ahorrar' }], competidores: [{ nombre: 'Intel', mejor: 'gasta menos' }] },
  F6: { empresa: 'Formar', trabajador: 'Usar EPI', deps: [{ dep: 'Técnico', riesgo: 'Eléctrico', colectiva: 'Diferencial', epi: 'Guantes' }], epis: [{ nombre: 'Guantes', cant: 4, precio: 2.5 }, { nombre: 'Gafas', cant: 2, precio: 6 }], mejora: 'Señalizar' },
  F7: { ods: 7, porque: 'Gasta menos energía', correo: 'Hola equipo: …' } };
const estadoNuevo = () => ({ numero: 7, log: { inicio: 1, puertas: { E1: 1000 }, repN: { E2: 2 } }, mini: { E3: { hallados: { a: 1, b: 1 }, fallos: 3 }, E4: { cuadranteOk: true, facturaOk: true }, E5: { ficha: NUEVO, pasos: { F1: { ok: true }, F4: { ok: true } } } }, evid: { E5: {} } });

test('rúbrica: 12 criterios de A6, cada uno con evidencia; ni CV, ni carta, ni ofertas, ni factura, ni cuadrante', () => {
  assert.deepEqual(FM.CRITERIOS.map((c) => c.id), ['1.d', '1.g', '3.a', '3.b', '3.c', '3.d', '3.e', '4.a', '4.b', '4.c', '4.d', '5.c']);
  for (const c of FM.CRITERIOS) { assert.ok(c.ev.length >= 1, c.id); for (const e of c.ev) assert.ok(['E5', 'E3', 'voto', 'escaparate'].includes(e.t)); }
  const txt = JSON.stringify(FM.CRITERIOS.map((c) => [c.que, c.ev.map(FM.etiquetaEvidencia)])).toLowerCase();
  for (const no of ['cv', 'curr', 'carta', 'oferta', 'factura', 'cuadrante']) assert.equal(new RegExp('\\b' + no).test(txt), false, no);
  // D (E3) → 4.a 4.b 4.d · G (escaparate/voto) → 1.g 3.b
  assert.deepEqual(FM.CRITERIOS.filter((c) => c.ev.some((e) => e.t === 'E3')).map((c) => c.id), ['4.a', '4.b', '4.d']);
  for (const id of ['1.g', '3.b']) assert.ok(FM.CRITERIOS.find((c) => c.id === id).ev.some((e) => e.t === 'escaparate'));
});
test('rúbrica: nota = media de los puntuados (los que están en blanco no cuentan y se dice cuáles faltan); copia o IA = 0', () => {
  const crit = Object.fromEntries(FM.CRITERIOS.map((c) => [c.id, 5])); crit['1.d'] = 10; crit._v = 2;
  assert.equal(FM.notaRubrica({ crit }).nota, Math.round(((5 * 11 + 10) / 12) * 100) / 100);
  const { ['3.a']: _, ...falta } = crit; const r = FM.notaRubrica({ crit: falta }); assert.equal(r.nota, Math.round(((5 * 10 + 10) / 11) * 100) / 100); assert.equal(r.faltan, 1); assert.deepEqual(r.faltanIds, ['3.a']);
  assert.equal(FM.notaRubrica({ crit, autoria: 'copia' }).nota, 0);
  assert.equal(FM.notaRubrica({}).nota, null);
});
test('votos: 1 ODS de 17 y comentario corto; nunca a sí mismo; sin escaparate no se vota; recuento', () => {
  assert.equal(FM.ODS.length, 17); assert.deepEqual(FM.ODS.map((o) => o.n), Array.from({ length: 17 }, (_, i) => i + 1));
  const ctx = { yo: 'g_8', presentado: 'g_7' };
  assert.equal(FM.votoValido({ ods: 9, com: 'Muy buena idea' }, ctx), '');
  assert.match(FM.votoValido({ ods: 9, com: 'Muy buena idea' }, { yo: 'g_7', presentado: 'g_7' }), /ti mismo/);
  assert.match(FM.votoValido({ ods: 9, com: 'Muy buena idea' }, { yo: 'g_8', presentado: null }), /escaparate/);
  assert.match(FM.votoValido({ ods: 0, com: 'Muy buena idea' }, ctx), /ODS/); assert.match(FM.votoValido({ ods: 18, com: 'Muy buena idea' }, ctx), /ODS/);
  assert.match(FM.votoValido({ ods: 3, com: 'bien' }, ctx), /comentario/); assert.match(FM.votoValido({ ods: 3, com: 'x'.repeat(141) }, ctx), /140/);
  const R = FM.recuento([{ ods: 7, com: 'a' }, { ods: 7, com: 'b' }, { ods: 12, com: '' }, { ods: 40 }]);
  assert.equal(R.total, 4); assert.equal(R.top.n, 7); assert.equal(R.cuenta[7], 2); assert.deepEqual(R.comentarios, ['a', 'b']);
});
test('Mi historia: hace falta 1 frase y estrellas por escena y la conclusión (4 frases con trabajo, seguridad y empresa)', () => {
  const s = estadoNuevo(); let r = FM.revisarHistoria(s); assert.equal(r.ok, false); assert.equal(r.faltan.length, 11);
  for (const e of FM.ESC) s.evid.E5[FM.idFrase(e)] = { t: FRASE };
  s.mini.final = { estrellas: { E1: 5, E2: 4, E3: 3, E4: 2, E5: 6 } }; r = FM.revisarHistoria(s);
  assert.deepEqual(r.faltan, ['Ponte estrellas en Mi propia empresa', 'Termina tu conclusión']); // 6 estrellas no vale
  s.mini.final.estrellas.E5 = 5; s.evid.E5[FM.ID_CONCL] = { t: 'He aprendido mucho sobre buscar trabajo y la empresa.' }; assert.equal(FM.revisarHistoria(s).ok, false);
  s.evid.E5[FM.ID_CONCL] = { t: CONCL }; r = FM.revisarHistoria(s); assert.equal(r.ok, true, JSON.stringify(r.concl.fallos));
  s.evid.E5[FM.ID_CONCL] = { t: CONCL.replace(/segur|riesgo|EPI|proteccion/gi, 'cosa') }; assert.equal(FM.revisarHistoria(s).concl.ok, false);
  s.evid.E5[FM.idFrase('E3')] = { t: 'asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf asdf.' }; assert.equal(FM.revisarHistoria(s).frasesOk.E3, false); // relleno
});
test('línea del tiempo: fechas del servidor (o del navegador), veces que repitió, E3/E4 y «no superada»', () => {
  const s = estadoNuevo();
  const L = FM.lineaTiempo(s, { fechas: { E2: 2000, E3: 3000 }, abiertas: ['E1', 'E2', 'E3'], repetir: { E3: { txt: 'x' } }, noSuperadas: ['E3'], C });
  const g = (id) => L.find((x) => x.id === id);
  assert.equal(L.length, 7); assert.equal(g('E1').fecha, 1000); assert.equal(g('E2').fecha, 2000); assert.equal(g('E2').repite, 2); assert.equal(g('E3').repite, 1);
  assert.equal(g('E3').estado, 'nosup'); assert.equal(g('E4').estado, 'pendiente'); assert.equal(g('H').estado, 'pendiente');
  assert.match(g('E3').detalle, /2\/6 peligros/); assert.match(g('E4').detalle, /Cuadrante correcto · factura correcta/); assert.match(g('E5').detalle, /2\/7 pasos/);
});
test('adaptador E5: ficha nueva (7 pasos) y E5 antiguo sin perder nada; «no superada» de I2', () => {
  const f = fichaE5(estadoNuevo());
  assert.equal(f.nombre, 'ChipVerde'); assert.equal(f.ref.empresa, 'Nvidia'); assert.equal(f.logo.img, 'data:image/png;base64,AAAA'); assert.equal(f.org.tipo, 'lineal'); assert.equal(f.org.deps.length, 4);
  assert.equal(f.seguridad.total, 22); assert.equal(f.ods.n, 7); assert.deepEqual(f.producto.mejoras, ['consumo: gasta la mitad', 'precio: más barato']); assert.equal(f.pasos.F1, true); assert.equal(f.pasos.F2, false);
  const viejo = { mini: { E5: { pasos: { nombre_logo: { ok: true, logo: 'rocket' }, tecnologia_ods: { ok: true } } } }, evid: { E5: { inv_nombre_logo: { t: 'ReparaYa' }, inv_tecnologia_ods: { t: 'Usamos la nube. Ayudamos al ODS 12.' } } } };
  const g = fichaE5(viejo); assert.equal(g.nombre, 'ReparaYa'); assert.equal(g.logo.icono, 'rocket'); assert.equal(g.ods.n, 12); assert.equal(g.pasos.F1, true);
  assert.equal(fichaE5({}).nombre, ''); // sin E5: no falla
  assert.equal(fichaE5({ mini: { E5: { ficha: { F1: { logo: 'javascript:alert(1)' } } } } }).logo, null); // solo imágenes data: o iconos
  // I2 (E5 spin-off): «Abrir escenario» deja claves en «apartados»; las escenas anteriores sin puerta abierta salen «no superada»
  const ap = ['cerradas:proy2.escsalto-E5-n7,proy2.escsalto-E3'];
  assert.deepEqual(noSuperadas(new Set(['E1', 'E2']), ap, 7), ['E3', 'E4']); // nº 7 salta a E5 (y E3 por grupo): E3 y E4 sin superar
  assert.deepEqual(noSuperadas(new Set(['E1', 'E2']), ap, 8), []); // nº 8: solo el salto de grupo a E3 y tiene E1 y E2 abiertas
  assert.deepEqual(noSuperadas(['E1', 'E2', 'E3', 'E4'], ap, 7), []); // todo superado: nada «no superada»
  assert.deepEqual(noSuperadas(new Set(['E1']), [], 7), []); // sin saltos, nada
  const linea = FM.lineaTiempo(estadoNuevo(), { abiertas: ['E1', 'E2'], noSuperadas: noSuperadas(new Set(['E1', 'E2']), ap, 7), C });
  assert.equal(linea.find((x) => x.id === 'E3').estado, 'nosup'); assert.equal(linea.find((x) => x.id === 'E4').estado, 'nosup'); assert.equal(linea.find((x) => x.id === 'E2').estado, 'hecho');
});
test('dibujos: organigrama con 4 departamentos y flechas; esquema cliente → red → nube', () => {
  const o = organigramaSVG(fichaE5(estadoNuevo()).org); assert.equal((o.match(/<rect/g) || []).length, 4); assert.equal((o.match(/<line/g) || []).length, 3); assert.match(o, /Dirección/);
  const e = esquemaSVG({}); assert.match(e, /Ordenador del cliente/); assert.match(e, /Red \/ Internet/); assert.match(e, /Nube \/ servidor/); assert.equal((e.match(/<line/g) || []).length, 2);
  assert.doesNotMatch(organigramaSVG({ deps: [{ id: 'x', nombre: '<script>' }] }), /<script>/);
});
test('informe (PDF): portada con nombre y logo, línea del tiempo, resumen por escena, ficha del E5 (7 pasos) y conclusión', () => {
  const s = estadoNuevo(); for (const e of FM.ESC) s.evid.E5[FM.idFrase(e)] = { t: FRASE + ' ' + e }; s.evid.E5[FM.ID_CONCL] = { t: CONCL }; s.mini.final = { estrellas: { E1: 5 }, informe: { ms: Date.UTC(2026, 11, 10) } };
  const h = informeCuerpo({ s, C, n: 7, fechas: { E1: 1000 }, abiertas: ['E1'] });
  assert.match(h, /inf-portada[\s\S]*ChipVerde[\s\S]*data:image\/png;base64,AAAA/); assert.match(h, /Nº de lista 07/);
  assert.match(h, /Línea del tiempo/); for (const e of FM.ESC) assert.ok(h.includes(FRASE + ' ' + e)); assert.ok(h.includes(CONCL.slice(0, 60)));
  for (const p of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']) assert.ok(h.includes(`data-paso="${p}"`), p);
  assert.match(h, /Organigrama/); assert.match(h, /Esquema del cliente al servidor/); assert.match(h, /22\.00 €/);
  assert.doesNotMatch(h, /Rúbrica por criterios/); // la rúbrica solo sale en el PDF del profesor
  const doc = documentoInforme(h, 'x'); assert.match(doc, /^<!doctype html>/); assert.match(doc, /@page\{size:A4/);
  // profesor (I6): todos los textos, votos y rúbrica
  const hp = informeCuerpo({ s, C, n: 7, completo: true, votos: [{ ods: 7, com: 'Me gusta' }], rubrica: { crit: { '1.d': 8 }, autoria: 'ok' } });
  assert.match(hp, /Todos sus textos/); assert.match(hp, /Rúbrica por criterios/); assert.match(hp, /Me gusta/); assert.doesNotMatch(hp, /<script/);
});

test('adaptador E5: modelo definitivo (mini.E5.spin v2 + evid.E5[campo]) de E5-MODEL.md', () => {
  const T = (o) => Object.fromEntries(Object.entries(o).map(([k, t]) => [k, { t }]));
  const s = { mini: { E5: { spin: { v: 2, pasos: { ref: { ok: true }, organizacion: { ok: true } }, img: { logo: 'data:image/webp;base64,AAAA', producto: 'data:image/jpeg;base64,BBBB' }, mejoras: ['consumo', 'precio'],
    org: { tipo: 'circular', n: 4, pos: { dir: [50, 50] }, fl: [{ de: 'dir', a: 'd1' }, ['dir', 'd2']] }, tec: ['nube', 'ia'], esquema: { s1: 'cliente', s2: 'internet', s3: 'servidor' }, segDep: ['d1'], epi: [{ u: 2, p: 3.5 }, { u: '', p: '' }], ods: 7 } } },
    evid: { E5: T({ ref_nombre: 'Nvidia', emp_nombre: 'ChipVerde', emp_eslogan: 'IA que gasta poco', prod_nombre: 'Verde Nano', mej_consumo: 'gasta menos', org_dir_n: 'Gerencia', org_d1_n: 'Técnico', org_d2_n: 'Ventas', tec_nube: 'datos', seg_1_riesgo: 'Eléctrico', epi_1_n: 'Guantes', ods_porque: 'Ahorra energía', correo_asunto: 'Hola', correo_equipo: 'Equipo: vamos' }) } };
  const f = fichaE5(s);
  assert.equal(f.nombre, 'ChipVerde'); assert.equal(f.ref.empresa, 'Nvidia'); assert.equal(f.logo.img, 'data:image/webp;base64,AAAA'); assert.equal(f.producto.imagen, 'data:image/jpeg;base64,BBBB');
  assert.deepEqual(f.producto.mejoras, ['Consumo: gasta menos', 'Precio']);
  assert.deepEqual(f.org.deps.map((d) => d.nombre), ['Gerencia', 'Técnico', 'Ventas']); assert.ok(f.org.deps.every((d) => !d.x && !d.y)); // cajas en la bandeja: esquema automático
  assert.deepEqual(f.org.flechas, [['dir', 'd1'], ['dir', 'd2']]);
  assert.deepEqual(f.tec.elegidas.map((x) => x.nombre), ['Servicios en la nube', 'Inteligencia artificial']); assert.equal(f.tec.esquema.nodos[1].nombre, 'Red / Internet');
  assert.equal(f.seguridad.deps[0].dep, 'Técnico'); assert.equal(f.seguridad.total, 7); assert.equal(f.seguridad.epis.length, 1);
  assert.equal(f.ods.n, 7); assert.match(f.correo.texto, /Asunto: Hola/); assert.equal(f.pasos.F1, true); assert.equal(f.pasos.F4, true); assert.equal(f.pasos.F2, false);
  assert.match(organigramaSVG(f.org), /Gerencia/); assert.match(esquemaSVG(f.tec), /Red \/ Internet/);
});

test('escaparate y «Mi historia» leen el E5 real: la ficha del adaptador coincide con la del propio E5 (mini.E5.spin + evid.E5)', () => {
  const T = (o) => Object.fromEntries(Object.entries(o).map(([k, t]) => [k, { t, r: {} }]));
  const s = { mini: { E5: { spin: { v: 2, pasos: { ref: { ok: true }, producto: { ok: true }, spinoff: { ok: true }, organizacion: { ok: true }, tecnologia: { ok: true }, seguridad: { ok: true }, ods: { ok: true } },
    img: { logo: 'data:image/webp;base64,AAAA' }, mejoras: ['consumo'], org: { tipo: 'lineal', n: 4, pos: { dir: [50, 10], d1: [20, 40], d2: [50, 40], d3: [80, 40], d4: [50, 70] }, fl: [{ de: 'dir', a: 'd1' }, { de: 'dir', a: 'd2' }] },
    tec: ['nube'], esquema: { s1: 'cliente', s2: 'internet', s3: 'servidor' }, segDep: ['d1'], epi: [{ u: 2, p: 3.5 }, { u: 1, p: 10 }, { u: 4, p: 2.25 }], epiN: 3, ods: 12 } } },
    evid: { E5: T({ ref_nombre: 'Nvidia', emp_nombre: 'ChipVerde', org_dir_n: 'Gerencia', org_d1_n: 'Técnico', org_d2_n: 'Ventas', org_d3_n: 'Compras', org_d4_n: 'Soporte', epi_1_n: 'Guantes', epi_2_n: 'Casco', epi_3_n: 'Gafas', ods_porque: 'Gastamos menos' }) } };
  const a = fichaE5(s); const b = E5M.fichaE5(s);
  assert.equal(a.nombre, b.nombre); assert.equal(a.nombre, 'ChipVerde'); assert.equal(a.ods.n, 12);
  assert.equal(a.seguridad.total, E5M.totalEPI(s)); assert.equal(a.seguridad.total, 7 + 10 + 9);
  assert.equal(a.org.deps.length, 5); assert.equal(a.org.flechas.length, 2);
  assert.equal(Object.values(a.pasos).filter(Boolean).length, 7);
  assert.equal(FM.lineaTiempo(s, { C, abiertas: ['E5'] }).find((x) => x.id === 'E5').detalle.startsWith('7/7'), true);
});

// ---- Fase 3 (grok-mejoras-dic): códigos corregidos, conversión de rúbricas antiguas, niveles, avisos y evidencias
test('códigos corregidos de la rúbrica', () => {
  const que = Object.fromEntries(FM.CRITERIOS.map((c) => [c.id, c.que]));
  assert.deepEqual(Object.keys(que), ['1.d', '1.g', '3.a', '3.b', '3.c', '3.d', '3.e', '4.a', '4.b', '4.c', '4.d', '5.c']);
  assert.match(que['1.d'], /ODS/); assert.match(que['3.a'], /spin-off/); assert.match(que['3.c'], /Organizaci/); assert.match(que['3.d'], /Tecnolog/);
  assert.match(que['3.e'], /innovador/); assert.match(que['4.a'], /empresa y de los trabajadores.*seguro/); assert.match(que['5.c'], /equipo/);
});
test('rúbrica antigua → códigos nuevos una sola vez, sin cambiar la nota; 4.a con aviso «revisar»', () => {
  const vieja = { crit: { '1.d': 10, '1.g': 7.5, '3.a': 5, '3.b': 3, '3.c': 2, '3.d': 9, '3.e': 1, '4.a': 6, '4.b': 4, '4.c': 8, '4.d': 0, '5.c': 7 }, autoria: 'ok', nota: null };
  const antes = Math.round((Object.values(vieja.crit).reduce((a, b) => a + b, 0) / 12) * 100) / 100; vieja.nota = antes;
  const R = FM.migrarRubrica(vieja);
  assert.deepEqual(R.crit, { '5.c': 10, '1.g': 7.5, '3.e': 5, '3.b': 3, '3.a': 2, '3.c': 9, '3.d': 1, '4.a': 6, '4.b': 4, '4.c': 8, '4.d': 0, '1.d': 7, _v: 2 });
  assert.equal(R.convertida, true); assert.deepEqual(R.revisar, ['4.a']); assert.equal(R.nota, antes); assert.equal(FM.notaRubrica(R).nota, antes);
  assert.equal(vieja.crit['1.d'], 10, 'no toca el objeto leído');
  const otra = FM.migrarRubrica({ ...R, _migrada: false }); assert.deepEqual(otra.crit, R.crit, 'con la marca _v no se vuelve a convertir'); assert.equal(otra.convertida, false);
  assert.equal(FM.notaRubrica({ crit: vieja.crit }).nota, antes, 'notaRubrica convierte sola si le llega una antigua');
});
test('rúbrica nueva (con _v) no se convierte', () => {
  const nueva = { crit: { '1.d': 4, '3.a': 6, _v: 2 } }; const R = FM.migrarRubrica(nueva);
  assert.deepEqual(R.crit, nueva.crit); assert.equal(R.convertida, false); assert.equal(FM.notaRubrica(R).nota, 5);
});
test('niveles 0 / 2,5 / 5 / 7,5 / 10; un 3 guardado se queda como está', () => {
  assert.deepEqual(FM.NIVELES.map(([n]) => n), [0, 2.5, 5, 7.5, 10]);
  const R = FM.migrarRubrica({ crit: { '4.b': 3 } }); assert.equal(R.crit['4.b'], 3); assert.equal(FM.notaRubrica(R).nota, 3);
});
test('CRITERIOS_E5 de cada paso coincide con la evidencia de la rúbrica', async () => {
  const { CRITERIOS_E5, PASOS_E5 } = await import('./src/escape/e5/modelo.js');
  for (const p of PASOS_E5) { const deRub = FM.CRITERIOS.filter((c) => c.ev.some((e) => e.t === 'E5' && e.paso === p.n)).map((c) => c.id).sort(); assert.deepEqual([...CRITERIOS_E5[p.id]].sort(), deRub, p.id); }
});
test('avisos de texto no escrito: escena, campo y si puntúa', () => {
  const s = { evid: { E1: { correo: { t: 'hola', r: { pegar: 1 } } }, E5: { prod_nombre: { t: 'EcoPad Air', r: { saltos: 2 } }, fin_E2: { t: 'frase', r: { rapido: 1 } } } } };
  const A = FM.avisosTexto(s);
  const de = (id) => A.find((x) => x.id === id);
  assert.equal(de('correo').escena, 'E1'); assert.equal(de('correo').puntua, false);
  assert.equal(de('prod_nombre').paso, 'F2'); assert.equal(de('prod_nombre').puntua, true); assert.deepEqual(de('prod_nombre').criterios, ['3.e']); assert.match(de('prod_nombre').campo, /F2/);
  assert.match(de('fin_E2').campo, /Mi historia/); assert.equal(de('fin_E2').puntua, false);
});
test('todas las evidencias con % hecho y «Sin hacer»', () => {
  const v = FM.evidenciasAlumno({ evid: {} }); assert.ok(v.total > 10); assert.equal(v.pct, 0); assert.ok(v.campos.every((x) => x.vacio));
  const u = FM.evidenciasAlumno({ evid: { E5: { emp_nombre: { t: 'EcoPad' } } } }); assert.equal(u.hechos, 1); assert.ok(u.campos.find((x) => x.id === 'emp_nombre' && !x.vacio));
});
test('cola del guardián: qué espera el alumno y qué hace el profesor', () => {
  assert.match(FM.explicaEstado({ llama: { esc: 'E2' } }).espera, /espera/); assert.match(FM.explicaEstado({ llama: { esc: 'E2' } }).haz, /Abrir puerta/);
  assert.match(FM.explicaEstado({ repite: true }).haz, /volverá a llamar/); assert.match(FM.explicaEstado({}).haz, /Nada/);
});
