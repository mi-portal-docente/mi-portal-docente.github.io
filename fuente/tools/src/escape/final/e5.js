// Adaptador ÚNICO entre el E5 (spin-off, worker E5) y lo final (escaparate, «Mi historia», rúbrica, PDF).
// Todo lo final lee el E5 con fichaE5(s). Si el modelo del E5 cambia, se ajusta SOLO este archivo.
// Admite: (0) el modelo definitivo del E5 (s.mini.E5.spin v:2 + evid.E5[campo], E5-MODEL.md);
//         (1) una ficha provisional en s.mini.E5.ficha (claves F1..F7);
//         (2) el E5 antiguo (pasos nombre_logo, producto, ventajas, organizacion, tecnologia_ods en evid.E5.inv_*).
import * as M from '../motor.js';
const T = (s, id) => String(s?.evid?.E5?.[id]?.t || '').trim();
const arr = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : []);
const txt = (x) => (x && typeof x === 'object' && 't' in x ? String(x.t || '') : String(x ?? '')).trim();
const num = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

// Los 7 pasos del E5 nuevo (F1–F7), con el mueble del local que se ve en el escaparate.
export const PASOS_E5 = [
  { id: 'F1', titulo: 'Empresa de referencia y nombre', mueble: 'Cartel de la fachada', icono: 'store' },
  { id: 'F2', titulo: 'Producto innovador', mueble: 'Mostrador con el producto', icono: 'package' },
  { id: 'F3', titulo: '¿Por qué es una spin-off?', mueble: 'Mesa de reuniones', icono: 'users' },
  { id: 'F4', titulo: 'Organización', mueble: 'Puestos de trabajo', icono: 'network' },
  { id: 'F5', titulo: 'Tecnologías para competir', mueble: 'Armario de servidores', icono: 'server' },
  { id: 'F6', titulo: 'Empresa segura', mueble: 'Botiquín y extintor', icono: 'hard-hat' },
  { id: 'F7', titulo: 'ODS y mensaje al equipo', mueble: 'Planta y tablón', icono: 'sprout' },
];

export function fichaE5(s = {}) {
  const m = s?.mini?.E5 || {};
  if (m.spin && (m.spin.v === 2 || m.spin.pasos)) return desdeSpinV2(m.spin, s); // modelo definitivo (E5-MODEL.md)
  const N = m.ficha || null;
  return N ? desdeNuevo(N, s) : desdeAntiguo(s);
}

function desdeNuevo(N, s) {
  const g = (k) => N[k] || {};
  const f1 = g('F1'), f2 = g('F2'), f3 = g('F3'), f4 = g('F4'), f5 = g('F5'), f6 = g('F6'), f7 = g('F7');
  const pick = (o, ...k) => { for (const x of k) { const v = o?.[x] ?? N?.[x]; if (v != null && v !== '') return v; } return ''; };
  const epis = arr(pick(f6, 'epis', 'tabla')).map((e) => ({ nombre: txt(e.nombre || e.concepto), cant: num(e.cant ?? e.cantidad ?? 1), precio: num(e.precio) }));
  const ficha = {
    nuevo: true,
    ref: { empresa: txt(pick(f1, 'empresaRef', 'refEmpresa', 'referencia')), hace: txt(pick(f1, 'refHace', 'hace')), producto: txt(pick(f1, 'refProducto')) },
    nombre: txt(pick(f1, 'nombre')), eslogan: txt(pick(f1, 'eslogan')), logo: logoDe(pick(f1, 'logo')),
    producto: { nombre: txt(pick(f2, 'nombre', 'producto')), imagen: imgDe(pick(f2, 'imagen', 'img')), precio: txt(pick(f2, 'precio')), mejoras: arr(pick(f2, 'mejoras')).map((x) => (typeof x === 'object' ? [txt(x.tipo), txt(x.texto || x.t)].filter(Boolean).join(': ') : txt(x))).filter(Boolean), texto: txt(pick(f2, 'texto', 'mejora')) },
    spinoff: { que: txt(pick(f3, 'que')), diferencia: txt(pick(f3, 'diferencia')), ventajas: arr(pick(f3, 'ventajas')).map(txt).filter(Boolean), inconvenientes: arr(pick(f3, 'inconvenientes')).map(txt).filter(Boolean) },
    org: { tipo: String(pick(f4, 'tipo') || '').toLowerCase(), porque: txt(pick(f4, 'porque')), deps: arr(pick(f4, 'deps', 'departamentos')).map((d, i) => ({ id: d.id || 'd' + i, nombre: txt(d.nombre), hace: txt(d.hace), x: +d.x || 0, y: +d.y || 0 })), flechas: arr(pick(f4, 'flechas', 'enlaces')).map((f) => (Array.isArray(f) ? f : [f.de, f.a])) },
    tec: { elegidas: arr(pick(f5, 'elegidas', 'tecnologias')).map((t) => (typeof t === 'object' ? { id: t.id, nombre: txt(t.nombre || t.id), para: txt(t.para) } : { id: t, nombre: t, para: '' })), esquema: pick(f5, 'esquema') || null, competidores: arr(pick(f5, 'competidores')).map((c) => ({ nombre: txt(c.nombre), mejor: txt(c.mejor) })) },
    seguridad: { empresa: txt(pick(f6, 'empresa')), trabajador: txt(pick(f6, 'trabajador')), deps: arr(pick(f6, 'deps', 'departamentos')).map((d) => ({ dep: txt(d.dep || d.nombre), riesgo: txt(d.riesgo), colectiva: txt(d.colectiva), epi: txt(d.epi) })), epis, total: epis.reduce((a, e) => a + e.cant * e.precio, 0), mejora: txt(pick(f6, 'mejora')) },
    ods: { n: +pick(f7, 'ods', 'n') || 0, porque: txt(pick(f7, 'porque', 'odsPorque')) },
    correo: { texto: txt(pick(f7, 'correo')) },
    pasos: {},
  };
  const ok = s?.mini?.E5?.pasos || {};
  for (const p of PASOS_E5) ficha.pasos[p.id] = !!(ok[p.id]?.ok ?? N[p.id]?.ok);
  return ficha;
}

// Modelo definitivo del worker E5 (E5-MODEL.md, rama grok-escape-e5): textos en evid.E5[campo].t y el resto en mini.E5.spin.
const MEJ = { rendimiento: 'Rendimiento', consumo: 'Consumo', precio: 'Precio', facilidad: 'Facilidad de uso' };
const TEC = { redes: 'Redes', nube: 'Servicios en la nube', ia: 'Inteligencia artificial', ciber: 'Ciberseguridad' };
const PIEZA = { cliente: 'Ordenador del cliente', internet: 'Red / Internet', servidor: 'Nube / servidor', impresora: 'Impresora', mando: 'Mando de consola' };
const PASO_ID = { F1: 'ref', F2: 'producto', F3: 'spinoff', F4: 'organizacion', F5: 'tecnologia', F6: 'seguridad', F7: 'ods' };
function desdeSpinV2(sp, s) {
  const t = (id) => T(s, id); const img = sp.img || {};
  const nDep = Math.max(4, Math.min(6, +sp.org?.n || 4)); const ids = ['dir', ...['d1', 'd2', 'd3', 'd4', 'd5', 'd6'].slice(0, nDep)];
  const deps = ids.map((id) => { const p = sp.org?.pos?.[id]; return { id, nombre: t(`org_${id}_n`) || (id === 'dir' ? 'Dirección' : ''), hace: t(`org_${id}_h`), x: Array.isArray(p) ? +p[0] || 0 : 0, y: Array.isArray(p) ? +p[1] || 0 : 0 }; })
    .filter((d) => d.id === 'dir' || d.nombre || d.hace);
  // Si alguna caja sigue en la bandeja (sin posición), se dibuja con el esquema automático.
  if (!deps.every((d) => d.x || d.y)) deps.forEach((d) => { d.x = 0; d.y = 0; });
  const epis = arr(sp.epi).map((e, i) => ({ nombre: t(`epi_${i + 1}_n`) || txt(e?.n), cant: num(e?.u), precio: num(e?.p) })).filter((e) => e.nombre || e.cant * e.precio);
  const e = sp.esquema || {}; const piezas = [e.s1, e.s2, e.s3].filter(Boolean);
  const asunto = t('correo_asunto'), cuerpo = t('correo_equipo');
  const ficha = {
    nuevo: true,
    ref: { empresa: t('ref_nombre'), hace: t('ref_hace'), producto: t('ref_producto') },
    nombre: t('emp_nombre'), eslogan: t('emp_eslogan'), logo: logoDe(img.logo),
    producto: { nombre: t('prod_nombre'), imagen: imgDe(img.producto), precio: t('prod_precio'), mejoras: arr(sp.mejoras).filter((m) => MEJ[m]).map((m) => [MEJ[m], t(`mej_${m}`)].filter(Boolean).join(': ')), texto: t('prod_base') ? `Mejora de: ${t('prod_base')}` : '' },
    spinoff: { que: t('spin_que'), diferencia: t('spin_dif'), ventajas: [t('spin_v1'), t('spin_v2')].filter(Boolean), inconvenientes: [t('spin_i1'), t('spin_i2')].filter(Boolean) },
    org: { tipo: String(sp.org?.tipo || '').toLowerCase(), porque: t('org_porque'), deps, flechas: arr(sp.org?.fl).map((f) => (Array.isArray(f) ? f : [f?.de, f?.a])).filter(([a, b]) => a && b) },
    tec: { elegidas: arr(sp.tec).filter((x) => TEC[x]).map((x) => ({ id: x, nombre: TEC[x], para: t(`tec_${x}`) })),
      esquema: piezas.length === 3 ? { nodos: piezas.map((id) => ({ id, nombre: PIEZA[id] || id })) } : null,
      competidores: [1, 2].map((k) => ({ nombre: t(`comp${k}_nombre`), mejor: t(`comp${k}_mejor`) })).filter((c) => c.nombre) },
    seguridad: { empresa: t('seg_empresa'), trabajador: t('seg_trabajador'),
      deps: [1, 2, 3].map((k) => { const d = arr(sp.segDep)[k - 1]; return { dep: d ? t(`org_${d}_n`) || d : '', riesgo: t(`seg_${k}_riesgo`), colectiva: t(`seg_${k}_colectiva`), epi: t(`seg_${k}_epi`) }; }).filter((d) => d.dep || d.riesgo),
      epis, total: Math.round(epis.reduce((a, x) => a + x.cant * x.precio, 0) * 100) / 100, mejora: t('seg_mejora') },
    ods: { n: +sp.ods >= 1 && +sp.ods <= 17 ? +sp.ods : 0, porque: t('ods_porque') },
    correo: { texto: [asunto && `Asunto: ${asunto}`, cuerpo].filter(Boolean).join('\n') },
    pasos: {},
  };
  for (const p of PASOS_E5) ficha.pasos[p.id] = !!sp.pasos?.[PASO_ID[p.id]]?.ok;
  return ficha;
}

// E5 antiguo (5 pasos de texto libre): se reparte lo que hay para que el escaparate y el PDF no salgan vacíos.
function desdeAntiguo(s) {
  const P = s?.mini?.E5?.pasos || {}; const nl = T(s, 'inv_nombre_logo');
  const tec = T(s, 'inv_tecnologia_ods'); const odsN = +((/ods\s*(?:n[º.o]*\s*)?(\d{1,2})/i.exec(tec) || [])[1] || 0);
  return {
    nuevo: false,
    ref: { empresa: '', hace: '', producto: '' },
    nombre: nl, eslogan: '', logo: logoDe(P.nombre_logo?.logo),
    producto: { nombre: '', imagen: null, precio: '', mejoras: [], texto: T(s, 'inv_producto') },
    spinoff: { que: '', diferencia: '', ventajas: [], inconvenientes: [], texto: T(s, 'inv_ventajas') },
    org: { tipo: String(P.organizacion?.eleccion || '').toLowerCase(), porque: T(s, 'inv_organizacion'), deps: [], flechas: [] },
    tec: { elegidas: [], esquema: null, competidores: [], texto: tec },
    seguridad: { empresa: '', trabajador: '', deps: [], epis: [], total: 0, mejora: '' },
    ods: { n: odsN >= 1 && odsN <= 17 ? odsN : 0, porque: '' },
    correo: { texto: '' },
    pasos: { F1: !!P.nombre_logo?.ok, F2: !!P.producto?.ok, F3: !!P.ventajas?.ok, F4: !!P.organizacion?.ok, F5: !!P.tecnologia_ods?.ok, F6: false, F7: false },
  };
}
function imgDe(v) { const u = typeof v === 'object' && v ? v.src || v.url || v.data : v; return typeof u === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(u) ? u : null; }
function logoDe(v) { const img = imgDe(v); if (img) return { img }; const i = typeof v === 'object' && v ? v.icono : v; return typeof i === 'string' && /^[a-z0-9-]{2,30}$/.test(i) ? { icono: i } : null; }

// I2 «Abrir escenario» (E5 spin-off): el profesor deja pasar a una escena sin superar las anteriores con claves
// «proy2.escsalto-En» (todo el grupo) o «proy2.escsalto-En-n7» (solo el nº 7) en el token «cerradas:» de «apartados».
// Las escenas anteriores sin puerta abierta salen como «no superada» (no se borra nada). Se usa la misma lógica del juego (motor.js).
// abiertas: escenas con puerta abierta · apartados: lista del grupo · numero: nº del alumno.
export function noSuperadas(abiertas, apartados, numero) {
  return M.noSuperadas(abiertas instanceof Set ? abiertas : new Set(abiertas || []), M.saltosDe(apartados, numero));
}
