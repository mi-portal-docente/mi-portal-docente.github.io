// Modo de prueba del profesor en «Probar el juego»: saltar validaciones e ir a cualquier escena
// para ver las pantallas siguientes. SOLO si la sesión es de profesor de verdad
// (rol interno tras Google + lectura de config/profesores). Un alumno no lo activa
// ni con la URL, ni cambiando flags en la consola, ni inyectando botones.
// No escribe en Firestore (ni escape, ni votos, ni rúbrica, ni avances): solo localStorage
// en una clave propia de la vista previa.
import { ic } from '../ui/iconos.js';
import * as M from './motor.js';
import { fichaE5 } from './final/e5.js';
import { localHTML, fichaHTML, logoHTML, organigramaSVG, esquemaSVG, odsHTML, esc } from './final/dibujos.js';
import { ponerCSSFinal } from './final/estilo.js';
import { abrirHistoria } from './final/historia.js';
import { PASOS_E5 } from './e5/modelo.js';

export const CLAVE = 'escape:profe-prueba';
const VISTA = new WeakMap(); // instancias construidas como vista previa auténtica

// El rol de __portalFirebase es un getter de un cierre: se pone a «profesor» solo después
// de entrar con Google y de que el servidor deje leer config/profesores. PORTAL.esProfesor
// sí se puede cambiar en la consola; este no.
const rolInterno = () => window.__portalFirebase?.rol === 'profesor';

export function marcar(juego) {
  if (juego?.opts?.esProfesor && rolInterno()) VISTA.set(juego, true);
  else VISTA.delete(juego);
  return esVistaPrueba(juego);
}

export function esVistaPrueba(juego) {
  return !!(juego && VISTA.get(juego) && rolInterno());
}

export function ponerCSS() {
  if (document.getElementById('escCSSPrueba')) return;
  const s = document.createElement('style'); s.id = 'escCSSPrueba';
  s.textContent = CSS; document.head.appendChild(s);
}

const CSS = `
.esc-prueba{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 10px;padding:8px 10px;border-radius:18px;
  background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);
  border:1px solid rgba(255,255,255,.75);box-shadow:0 8px 28px rgba(31,41,51,.10),0 1px 0 rgba(255,255,255,.6) inset}
.esc-prueba-eti{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--a);padding:0 6px;white-space:nowrap}
.esc-prueba-eti svg{width:18px;height:18px}
.esc-prueba-b{font:inherit;font-weight:600;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;min-height:40px;
  border-radius:999px;border:2px solid var(--a);background:rgba(255,255,255,.85);color:var(--a);cursor:pointer}
.esc-prueba-b:hover{background:#eef2f6}.esc-prueba-b:focus-visible{outline:3px solid #f0b429;outline-offset:2px}
.esc-prueba-b.pri{background:var(--r);border-color:var(--r);color:#fff}.esc-prueba-b.pri:hover{filter:brightness(.93)}
.esc-prueba-b.on{background:var(--a);border-color:var(--a);color:#fff}
.esc-prueba-ir{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.esc-prueba-ir .esc-prueba-b{padding:6px 12px;min-height:36px;font-size:.92em}
.esc-prueba-sep{width:1px;height:22px;background:rgba(80,108,136,.25);margin:0 2px}
.esc-prueba-mut{color:#6b7785;font-size:.85em;flex:1 1 180px}
.esc-prueba-fija{position:fixed;left:10px;right:10px;bottom:12px;z-index:10180;margin:0;
  box-shadow:0 10px 32px rgba(31,41,51,.18),0 1px 0 rgba(255,255,255,.6) inset}
.esc-pesc{position:fixed;inset:0;z-index:10150;background:rgba(31,41,51,.45);display:flex;flex-direction:column;overflow:auto}
.esc-pesc-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 14px;background:rgba(255,255,255,.86);
  -webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);border-bottom:1px solid rgba(255,255,255,.7)}
.esc-pesc-bar h2{margin:0;font-size:1.1em;color:var(--r);display:flex;align-items:center;gap:8px}
.esc-pesc-c{padding:16px;max-width:1100px;margin:0 auto;width:100%}
@media (max-width:560px){.esc-prueba-eti span.t{display:none}.esc-prueba{gap:6px}}
`;

const DESTINOS = [
  { id: 'E1', t: 'E1' }, { id: 'E2', t: 'E2' }, { id: 'E3', t: 'E3' }, { id: 'E4', t: 'E4' },
  { id: 'E5', t: 'E5' }, { id: 'H', t: 'Mi historia' }, { id: 'G', t: 'Escaparate' },
];

export function htmlBarra(juego, id = 'escPrueba') {
  if (!esVistaPrueba(juego) || juego.vista !== 'juego') return '';
  const act = juego.s?.escena || 'E1';
  const enH = !!(juego.$?.('#escModal .fin-h'));
  const enG = !!document.getElementById('escPesc');
  const cls = id === 'escPruebaFija' ? 'esc-prueba esc-prueba-fija' : 'esc-prueba';
  return `<div class="${cls}" id="${id}" role="region" aria-label="Controles de la vista de prueba del profesor">
    <span class="esc-prueba-eti">${ic('flask-conical')}<span class="t">Modo prueba</span></span>
    <button type="button" class="esc-prueba-b pri" data-e="prueba:saltar">${ic('step-forward')} Saltar paso</button>
    <span class="esc-prueba-sep" aria-hidden="true"></span>
    <span class="esc-prueba-eti">${ic('map')}<span class="t">Ir a escena</span></span>
    <div class="esc-prueba-ir">${DESTINOS.map((d) => {
      const on = (d.id === 'H' && enH) || (d.id === 'G' && enG) || (d.id === act && !enH && !enG);
      return `<button type="button" class="esc-prueba-b${on ? ' on' : ''}" data-e="prueba:ir:${d.id}" ${on ? 'aria-current="page"' : ''}>${esc(d.t)}</button>`;
    }).join('')}</div>
    <button type="button" class="esc-prueba-b" data-e="prueba:reiniciar" title="Borra solo esta vista previa">${ic('rotate-ccw')} Reiniciar</button>
    <span class="esc-prueba-mut">No se guarda en el portal ni en las fichas de los alumnos. Datos de ejemplo para ver las pantallas.</span>
  </div>`;
}

// Barra fija por encima del modal y del escaparate, para poder saltar sin cerrar la pantalla.
let _juego = null;
export function elevarBarra(juego) {
  _juego = juego || _juego;
  const j = _juego;
  const modal = j?.$?.('#escModal');
  const hayCapa = !!(modal && !modal.hidden) || !!document.getElementById('escPesc');
  const mostrar = !!(j && esVistaPrueba(j) && j.vista === 'juego' && hayCapa);
  let fija = document.getElementById('escPruebaFija');
  if (!mostrar) { fija?.remove(); return; }
  const html = htmlBarra(j, 'escPruebaFija');
  if (!html) { fija?.remove(); return; }
  if (!fija) {
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    fija = wrap.firstElementChild;
    (document.body || j.host).appendChild(fija);
    fija.addEventListener('click', (e) => {
      const b = e.target.closest('[data-e]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const [k, ...r] = b.dataset.e.split(':');
      clic(_juego, k, r.join(':'));
    });
  } else {
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const nuevo = wrap.firstElementChild;
    fija.className = nuevo.className;
    fija.innerHTML = nuevo.innerHTML;
  }
}

export function clic(juego, k, v) {
  if (!esVistaPrueba(juego)) return false;
  if (k !== 'prueba') return false;
  const [acc, dest] = String(v || '').split(':');
  if (acc === 'saltar') saltarPaso(juego);
  else if (acc === 'ir') irA(juego, dest);
  else if (acc === 'reiniciar') reiniciar(juego);
  else if (acc === 'cerrarEsc') cerrarEscaparate();
  return true;
}

// --------------------------------------------------------------------------- saltar / ir
export function saltarPaso(juego) {
  if (!esVistaPrueba(juego)) return;
  cerrarEscaparate();
  const s = juego.s; if (!s) return;
  s.log = s.log || {};
  if (!s.log.intro || juego.$?.('#escModal .esc-tuto, #escModal .esc-intro')) {
    s.log.intro = s.log.intro || Date.now();
    try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ }
    // Si aún no hay nada hecho en E1, rellenamos E1 y pasamos a E2 (avanzar de nivel).
    if (!M.reto(juego.C.escenarios[0], s, {}).listo) {
      rellenarHasta(juego, 'E1'); abrirPuerta(juego, 'E1'); irEscenaPrueba(juego, 'E2'); return;
    }
    juego.cerrarModal(); guardarPrueba(juego); juego.pintarTodo(); return;
  }
  if (juego.$?.('#escModal .fin-h')) { completarHistoria(juego); return; }
  const esc = s.escena || 'E1';
  const i = M.ESCENAS.indexOf(esc);
  rellenarHasta(juego, esc); abrirPuerta(juego, esc);
  if (esc === 'E5') return irA(juego, 'H');
  const sig = M.ESCENAS[i + 1]; if (sig) return irEscenaPrueba(juego, sig);
}

export function irA(juego, dest) {
  if (!esVistaPrueba(juego) || !dest) return;
  cerrarEscaparate();
  const s = juego.s; if (!s) return;
  s.log = s.log || {}; s.log.intro = s.log.intro || Date.now();
  try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ }
  if (dest === 'G') {
    rellenarHasta(juego, 'E5');
    for (const e of M.ESCENAS) abrirPuerta(juego, e);
    s.escena = 'E5'; guardarPrueba(juego); juego.cerrarModal(); juego.pintarTodo();
    return abrirEscaparatePrueba(juego);
  }
  if (dest === 'H') {
    rellenarHasta(juego, 'H');
    for (const e of M.ESCENAS) abrirPuerta(juego, e);
    s.escena = 'E5'; guardarPrueba(juego); juego.cerrarModal();
    juego.pintarTodo();
    return abrirHistoria(juego);
  }
  if (!M.ESCENAS.includes(dest)) return;
  const i = M.ESCENAS.indexOf(dest);
  rellenarHasta(juego, dest);
  if (i > 0) for (const e of M.ESCENAS.slice(0, i)) abrirPuerta(juego, e);
  irEscenaPrueba(juego, dest);
}

function irEscenaPrueba(juego, id) {
  juego.s.escena = id; juego.cerrarModal(); guardarPrueba(juego); juego.marcarURL(); juego.pintarTodo();
}

function abrirPuerta(juego, id) {
  juego.abiertas.add(id);
  juego.s.log = juego.s.log || {};
  if (!juego.s.log.puertas?.[id]) juego.s.log.puertas = { ...(juego.s.log.puertas || {}), [id]: Date.now() };
  try { localStorage.setItem(CLAVE + ':puertas', JSON.stringify([...juego.abiertas])); } catch (e) { /* nada */ }
}

export function reiniciar(juego) {
  if (!esVistaPrueba(juego)) return;
  cerrarEscaparate();
  try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE + ':puertas'); } catch (e) { /* nada */ }
  juego.abiertas = new Set();
  juego.s = M.estadoInicial();
  juego.s.log.intro = Date.now();
  try { localStorage.setItem('escape:tuto', '1'); } catch (e) { /* nada */ }
  guardarPrueba(juego); juego.cerrarModal(); juego.marcarURL(); juego.pintarTodo();
}

export function guardarPrueba(juego) {
  if (!esVistaPrueba(juego) || !juego.s) return false;
  juego.s.log = juego.s.log || {}; juego.s.log.actMs = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(juego.s)); } catch (e) { /* lleno */ }
  try { localStorage.setItem(CLAVE + ':puertas', JSON.stringify([...juego.abiertas])); } catch (e) { /* nada */ }
  return true; // el caller no debe llamar a Firebase
}

// --------------------------------------------------------------------------- datos de ejemplo (alumno ficticio; solo para ver las pantallas)
const T = (o, ev) => { for (const [k, t] of Object.entries(o)) if (!String(ev[k]?.t || '').trim()) ev[k] = { t, r: M.nuevoRegistro() }; };
const inv = (s, k, i, t) => { if (!s.inv.some((x) => x.k === k)) s.inv.push({ k, i, t }); };

export function rellenarHasta(juego, hasta) {
  if (!esVistaPrueba(juego)) return;
  const s = juego.s; const C = juego.C;
  const orden = [...M.ESCENAS, 'H'];
  const tope = Math.max(0, orden.indexOf(hasta));
  s.mini = s.mini || {}; s.evid = s.evid || {}; s.inv = Array.isArray(s.inv) ? s.inv : []; s.log = s.log || {};
  if (tope >= 0) rellenarE1(s);
  if (tope >= 1) rellenarE2(s);
  if (tope >= 2) rellenarE3(s, C);
  if (tope >= 3) rellenarE4(s);
  if (tope >= 4) rellenarE5(s);
  if (tope >= 5) rellenarHistoria(s);
}

function rellenarE1(s) {
  const ev = (s.evid.E1 = s.evid.E1 || {}); const m = (s.mini.E1 = s.mini.E1 || {});
  m.cv = m.cv || {}; if (!m.cv.foto) m.cv.foto = 'carnet';
  T({
    cv_nombre: 'Alex Ficticio Prueba',
    cv_contacto: '600 111 222 · alex.ficticio@correo.es · Algeciras',
    cv_perfil: 'Soy una persona responsable, puntual y con ganas de aprender cada día. Sé montar y reparar ordenadores y me gusta tratar con la gente. Busco mi primer empleo como ayudante técnico en una tienda.',
    cv_formacion: 'Título Profesional Básico en Informática y Comunicaciones, IES Ficticio de Algeciras, cursos 2024 a 2026.',
    cv_experiencia: 'Prácticas del ciclo en un taller de reparación durante tres semanas en 2026. Ayudaba a montar equipos, revisaba cables y atendía a los clientes en el mostrador.',
    cv_tecnicas: 'Montaje y reparación de ordenadores, cableado de redes, instalación de Windows y Linux',
    cv_personales: 'Puntual, trabajo en equipo, trato amable con los clientes',
    cv_idiomas: 'Español: lengua materna. Inglés: nivel básico.',
    cv_informatica: 'Word, Excel, PowerPoint, correo electrónico',
    correo: 'Hola, buenos días:\nMe llamo Alex y acabo de terminar el Grado Básico de Informática.\nQuiero el puesto de ayudante técnico en su empresa porque me gusta reparar equipos.\nAdjunto mi currículum. Gracias por su tiempo y un saludo.',
  }, ev);
  ev._entregado = ev._entregado || Date.now();
  inv(s, 'cv', 'id-card', 'Tu currículum');
}

function rellenarE2(s) {
  const ev = (s.evid.E2 = s.evid.E2 || {}); const m = (s.mini.E2 = s.mini.E2 || {});
  if (!m.entrevista) m.entrevista = 'muestra';
  T({
    emp1_nombre: 'Informática Bahía Algeciras', emp1_lugar: 'Algeciras', emp1_web: 'www.informaticabahia.es',
    emp1_hace: 'Vende ordenadores y repara portátiles y móviles para particulares y pequeñas empresas de la bahía.',
    emp2_nombre: 'Redes del Estrecho Telecom', emp2_lugar: 'San Roque', emp2_web: 'redesdelestrecho.com',
    emp2_hace: 'Instala fibra óptica, wifi y cámaras de seguridad en casas, oficinas y comercios de la zona.',
    emp3_nombre: 'Tecnoservicios Campo Gibraltar', emp3_lugar: 'La Línea', emp3_web: 'https://tecnoserviciosgc.es',
    emp3_hace: 'Da soporte informático a empresas de la zona y mantiene sus servidores y copias de seguridad.',
    eleccion: 'Elijo Redes del Estrecho Telecom porque me gusta instalar redes y cablear. Trabajaría en el departamento técnico de instalaciones, ya que en mis prácticas aprendí a montar cables y quiero seguir en eso.',
    carta: 'Hola, buenos días:\nMe llamo Alex y quiero presentarme al puesto de ayudante de instalador en Redes del Estrecho Telecom. Sé montar equipos, instalar redes y atender a los clientes con educación.\nAdjunto mi currículum. Gracias y un saludo.',
  }, ev);
  ev._entregado = ev._entregado || Date.now();
  inv(s, 'entrevista:muestra', 'briefcase', 'Entrevista de ejemplo');
}

function rellenarE3(s, C) {
  const ev = (s.evid.E3 = s.evid.E3 || {}); const m = (s.mini.E3 = s.mini.E3 || {});
  const P = C?.escenarios?.[2]?.mini?.caza?.peligros || [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }, { id: 'p4' }, { id: 'p5' }, { id: 'p6' }];
  m.hallados = { ...(Object.fromEntries(P.map((p) => [p.id, 1]))), ...(m.hallados || {}) };
  m.prot = m.prot || {};
  const PROT = { p1: { colectiva: 'Diferencial y magnetotérmico en el cuadro eléctrico', epi: 'Guantes aislantes' },
    p2: { colectiva: 'Diferencial y magnetotérmico en el cuadro eléctrico', epi: 'Ninguno: aquí no hace falta EPI' },
    p3: { colectiva: 'Pasillos marcados y sin obstáculos', epi: 'Calzado de seguridad' },
    p4: { colectiva: 'Detector de humo y extintor señalizado', epi: 'Ninguno: aquí no hace falta EPI' },
    p5: { colectiva: 'Mesas, sillas y pantallas bien colocadas', epi: 'Ninguno: aquí no hace falta EPI' },
    p6: { colectiva: 'Mampara o zona de soldadura señalizada', epi: 'Gafas de protección' } };
  for (const p of P) { if (!m.prot[p.id]) m.prot[p.id] = PROT[p.id] || PROT.p1; }
  const PEL = {
    pel_p1: 'Si alguien toca el cable roto puede llevarse una descarga eléctrica o quemarse la mano.',
    pel_p2: 'La regleta encadenada se calienta y puede producir un incendio o un cortocircuito.',
    pel_p3: 'Alguien puede tropezar con la caja y caerse al suelo en el pasillo.',
    pel_p4: 'Si hay un fuego no se puede coger el extintor a tiempo porque está tapado.',
    pel_p5: 'Trabajar con la pantalla baja y la silla mala duele la espalda, el cuello y la vista.',
    pel_p6: 'Al soldar sin gafas pueden saltar partículas a los ojos y producir una quemadura.',
  };
  T(PEL, ev);
  T({
    mejora: 'Pondría canaletas para todos los cables y una regleta nueva de pared. Costaría unos 60 euros en total, porque así nadie tropieza y se evitan incendios.',
    responsable: 'La empresa tiene que dar los EPI gratis y formar, y el trabajador tiene que usarlos y cumplir las normas, porque si no hay accidentes.',
  }, ev);
  if (!m.quien) m.quien = 'ambos';
}

function rellenarE4(s) {
  const ev = (s.evid.E4 = s.evid.E4 || {}); const m = (s.mini.E4 = s.mini.E4 || {});
  m.cuadranteOk = true; m.facturaOk = true; m.facLinea = 1;
  T({
    inf_cuadrante: 'He hecho el cuadrante respetando los descansos y los turnos de las cuatro personas, de modo que nadie trabaja dos noches seguidas y todos cubren la mañana y la tarde.',
    inf_factura: 'La línea que estaba mal era el IVA: estaba calculado sobre un importe distinto. El total correcto es el que sale al aplicar el 21 por ciento al subtotal.',
  }, ev);
  ev._entregado = ev._entregado || Date.now();
  inv(s, 'cuadrante', 'calendar', 'Cuadrante correcto');
}

function rellenarE5(s) {
  const ev = (s.evid.E5 = s.evid.E5 || {});
  const e5 = (s.mini.E5 = s.mini.E5 || {});
  const sp = (e5.spin = e5.spin || { v: 2, pasos: {} });
  sp.v = 2;
  const ids = { F1: 'ref', F2: 'producto', F3: 'spinoff', F4: 'organizacion', F5: 'tecnologia', F6: 'seguridad', F7: 'ods' };
  sp.pasos = sp.pasos || {};
  for (const p of PASOS_E5) sp.pasos[ids[p.id] || p.id] = { ok: true, ms: sp.pasos[ids[p.id]]?.ms || Date.now(), intentos: 1 };
  if (!sp.img) sp.img = {};
  if (!sp.img.logo) sp.img.logo = 'rocket';
  if (!sp.mejoras) sp.mejoras = ['consumo', 'precio'];
  if (!sp.org) sp.org = { tipo: 'lineal', n: 4, pos: { dir: [50, 8], d1: [15, 62], d2: [50, 62], d3: [85, 62], d4: [50, 88] }, fl: [{ de: 'dir', a: 'd1' }, { de: 'dir', a: 'd2' }, { de: 'dir', a: 'd3' }] };
  if (!sp.tec) sp.tec = ['nube', 'ciber'];
  if (!sp.esquema) sp.esquema = { s1: 'cliente', s2: 'internet', s3: 'servidor' };
  if (!sp.segDep) sp.segDep = ['d1', 'd2', 'd3'];
  if (!sp.epi) sp.epi = [{ u: 2, p: 3.5 }, { u: 2, p: 6 }, { u: 1, p: 45.9 }];
  if (!sp.epiN) sp.epiN = 3;
  if (!sp.ods) sp.ods = 12;
  T({
    ref_nombre: 'Lenovo', ref_hace: 'Fabrica y vende ordenadores portátiles, tabletas y servidores para empresas y particulares de todo el mundo.',
    ref_producto: 'El portátil IdeaPad Slim', emp_nombre: 'VerdePad', emp_eslogan: 'Portátiles que duran y no contaminan',
    prod_base: 'El portátil IdeaPad Slim', mej_consumo: 'Gasta menos energía gracias a una pantalla de bajo consumo y un modo ahorro que apaga lo que no se usa.',
    mej_precio: 'Cuesta menos porque usamos piezas recicladas y vendemos directamente por internet sin tiendas caras.',
    prod_nombre: 'VerdePad Eco 14', prod_precio: '449,90',
    spin_que: 'Es una empresa pequeña que sale de una empresa grande para sacar adelante un producto nuevo que la grande no quiere hacer.',
    spin_dif: 'Lenovo vende millones de portátiles nuevos; nosotros somos pocos y solo hacemos portátiles reparables y reciclados.',
    spin_v1: 'La empresa madre ya nos conoce y nos puede pasar clientes.', spin_v2: 'Sabemos cómo funcionan sus portátiles por dentro y sus piezas.',
    spin_i1: 'Al principio tenemos muy poco dinero para comprar material.', spin_i2: 'Si el producto no se vende podemos cerrar en pocos meses.',
    org_porque: 'Elijo lineal porque somos pocos trabajadores y así cada uno sabe a quién tiene que preguntar.',
    org_dir_n: 'Dirección', org_dir_h: 'Decide los planes y coordina a todos',
    org_d1_n: 'Técnico', org_d1_h: 'Repara y monta los portátiles nuevos',
    org_d2_n: 'Ventas', org_d2_h: 'Atiende a los clientes y vende en la web',
    org_d3_n: 'Compras', org_d3_h: 'Busca piezas recicladas a buen precio',
    org_d4_n: 'Administración', org_d4_h: 'Lleva las facturas y paga las nóminas',
    tec_nube: 'La usamos para guardar las copias de seguridad de los clientes y no perder sus datos si se rompe el equipo.',
    tec_ciber: 'La usamos para proteger los datos de los clientes con antivirus y contraseñas seguras en todos los equipos.',
    comp1_nombre: 'HP', comp1_mejor: 'Nuestros portátiles son más baratos y se pueden reparar en casa con piezas fáciles de cambiar.',
    seg_empresa: 'La empresa tiene que evaluar los riesgos, formar a los trabajadores y darles los equipos de protección.',
    seg_trabajador: 'El trabajador tiene que usar los equipos de protección, cumplir las normas y avisar si ve un peligro.',
    seg_1_riesgo: 'Descarga eléctrica al abrir un portátil enchufado', seg_1_colectiva: 'Diferencial y toma de tierra en el banco', seg_1_epi: 'Guantes aislantes',
    seg_2_riesgo: 'Dolor de espalda por estar muchas horas sentado', seg_2_colectiva: 'Sillas ergonómicas y pausas cada hora', seg_2_epi: 'Gafas para la pantalla',
    seg_3_riesgo: 'Caída de cajas pesadas desde la estantería alta', seg_3_colectiva: 'Estanterías fijadas a la pared y orden', seg_3_epi: 'Calzado de seguridad',
    epi_1_n: 'Guantes aislantes', epi_2_n: 'Gafas de protección', epi_3_n: 'Calzado de seguridad',
    seg_mejora: 'Pondremos canaletas para todos los cables del taller y así nadie se tropieza al pasar.',
    ods_porque: 'los portátiles se reparan y se reciclan en vez de tirarlos, y así hay menos basura electrónica.',
    correo_asunto: 'Bienvenida a VerdePad',
    correo_equipo: 'Hola, equipo:\nOs presento VerdePad, nuestra empresa de portátiles reparables.\nVamos a empezar a vender en la web el mes que viene.\nLucía, te encargas de preparar las fotos de los portátiles.\nUn saludo y gracias.',
  }, ev);
}

function rellenarHistoria(s) {
  const ev = (s.evid.E5 = s.evid.E5 || {});
  const F = (s.mini.final = s.mini.final || {});
  F.estrellas = { E1: F.estrellas?.E1 || 4, E2: F.estrellas?.E2 || 3, E3: F.estrellas?.E3 || 5, E4: F.estrellas?.E4 || 4, E5: F.estrellas?.E5 || 5 };
  T({
    fin_E1: 'Tenia que hacer mi curriculum completo con todos los apartados. Lo hice poco a poco y me costo mucho el perfil profesional.',
    fin_E2: 'Tenia que conseguir una entrevista. Hice un curso de PRL y me costo la carta de presentacion.',
    fin_E3: 'Tenia que encontrar seis peligros del taller. Los encontre con la lupa y me costo elegir la senal.',
    fin_E4: 'Tenia que hacer el cuadrante y revisar la factura. Lo hice con calma y me costo el IVA.',
    fin_E5: 'Tenia que crear mi empresa spin-off. La hice paso a paso y me costo mucho el organigrama.',
    fin_concl: 'He aprendido que buscar trabajo exige un CV completo, una carta clara y paciencia con las ofertas. Tambien he aprendido a trabajar seguro: hay que mirar los riesgos, usar el EPI y cuidar la proteccion colectiva. Crear una empresa es dificil, pero se puede hacer paso a paso con un plan y un equipo. La proxima vez empezaria antes el organigrama y el correo al equipo para organizarnos mejor.',
  }, ev);
}

function completarHistoria(juego) {
  rellenarHasta(juego, 'H');
  const F = (juego.s.mini.final = juego.s.mini.final || {});
  F.pag = 7; guardarPrueba(juego);
  juego.cerrarModal();
  abrirHistoria(juego, 7);
}


// Vista previa local del escaparate: la ficha de ESTA prueba, sin votación real ni Firestore.
export function abrirEscaparatePrueba(juego) {
  if (!esVistaPrueba(juego)) return;
  ponerCSSFinal(); cerrarEscaparate();
  const F = fichaE5(juego.s);
  const el = document.createElement('div'); el.className = 'esc-pesc esc-host'; el.id = 'escPesc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Vista previa del escaparate');
  el.innerHTML = `<div class="esc-pesc-bar">
    <h2>${ic('store')} Vista previa del escaparate</h2>
    <span class="esc-prueba-mut">Solo se ve en tu prueba. No hay votación real ni se avisa a la clase.</span>
    <span style="flex:1"></span>
    <button type="button" class="esc-prueba-b" data-e="prueba:cerrarEsc">${ic('x')} Cerrar</button>
  </div>
  <div class="esc-pesc-c">
    ${localHTML(F)}
    <section class="fin-glass" style="background:rgba(255,255,255,.9);border-radius:18px;padding:16px;margin-top:12px">
      <div class="fin-fcab">${logoHTML(F, 96)}<div><h2>${esc(F.nombre || 'Sin nombre')}</h2>${F.eslogan ? `<p class="fin-esl">«${esc(F.eslogan)}»</p>` : ''}${F.ref?.empresa ? `<p class="fin-muted">Spin-off de ${esc(F.ref.empresa)}</p>` : ''}</div></div>
      ${fichaHTML(F)}
      <h3>${ic('network')} Organización</h3>${organigramaSVG(F.org)}
      <h3>${ic('server')} Tecnologías</h3>${esquemaSVG(F.tec)}
      <h3>${ic('sprout')} Su ODS</h3>${odsHTML(F.ods?.n, { grande: true })}${F.ods?.porque ? `<p>${esc(F.ods.porque)}</p>` : ''}
    </section>
  </div>`;
  document.body.appendChild(el);
  document.documentElement.style.overflow = 'hidden';
  el.addEventListener('click', (e) => { if (e.target.closest('[data-e="prueba:cerrarEsc"]')) cerrarEscaparate(); });
  elevarBarra(juego);
}

export function cerrarEscaparate() {
  const el = document.getElementById('escPesc');
  if (el) { el.remove(); document.documentElement.style.overflow = ''; }
  if (_juego) elevarBarra(_juego);
}

// Expuesto solo para pruebas unitarias (no se usa en el juego del alumno).
export const _pruebas = { VISTA, rolInterno, rellenarE1, rellenarE5 };
