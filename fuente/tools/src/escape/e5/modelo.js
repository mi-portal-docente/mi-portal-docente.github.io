// ===================================================================================================
//  E5 · «Mi propia empresa» (versión spin-off, checklist de Pablo t266u, bloque F). Lógica pura: sin DOM ni Firebase.
//  7 pasos (F1–F7). Cada paso: explicación corta, ejemplo, mueble del local y lo que pide el inversor.
//  Textos escritos → s.evid.E5[id] = { t, r } (anti-pegar como el resto del juego). Lo demás → s.mini.E5.spin.
//  Lo antiguo (s.mini.E5.pasos, s.evid.E5.inv_*) no se toca nunca (compatibilidad). Modelo: escape-spec/E5-MODEL.md
//  Las expresiones de «pide» se comparan en minúsculas y SIN tildes. Cambia textos y números con libertad.
// ===================================================================================================
import { revisarTexto, norm, largo, numero } from '../motor.js';
import { EMPRESAS } from '../extra.js';

const PORQUE = /\b(porque|ya que|puesto que|asi|por eso|para que|gracias a|debido a|pues)\b/;
const SALUDO = /\b(hola|buen[oa]s|estimad[oa]s?|querid[oa]s?|equipo)\b/;
const DESPEDIDA = /\b(saludos?|atentamente|gracias|un abrazo|hasta pronto|cordialmente|nos vemos|animo)\b/;
const COMO = /\b(porque|gracias a|usando|usa|con un|con una|con el|con la|al tener|ya que|mediante|incorpora|lleva|tiene|tendra|cambiando|cambiamos|poniendo|ponemos|anadiendo|anadimos|quitando)\b/;
const EPI_RE = /(guante|gafa|casco|bota|calzado|zapato|mascarill|tapon|auricular|orejera|chaleco|arnes|pulsera|muñequera|munequera|antiestatic|protector|bata|ropa|mandil|delantal|pantalla facial|careta|rodiller)/;
const COLECTIVA_RE = /(extintor|ventila|senal|cartel|barandilla|canalet|ilumina|luz|orden|limpi|aire|diferencial|toma de tierra|tierra|ergonom|mesa|silla|reposa|salida|aislamient|mampara|resguardo|alarma|botiquin|detector|regleta|rejilla|alfombr|suelo|cable|enchufe|protec|armario|estanter|sai|aspira|filtro|cortina|pausa|descanso|formaci|revisi|mantenim|cierre|valla|cinta|barrera)/;
export const nombreDe = (s, id) => String(s?.evid?.E5?.[id]?.t || '').trim();
const cuentaPalabras = (t) => String(t || '').trim().split(/\s+/).filter((w) => /[a-zñáéíóúü0-9]/i.test(w)).length;
const igual = (a, b) => { const x = norm(a).replace(/\W+/g, ''), y = norm(b).replace(/\W+/g, ''); return !!x && x === y; };
const ficticias = () => EMPRESAS.map((e) => norm(e.nombre));

// ---------------------------------------------------------------- catálogos
export const MEJORAS = [
  { id: 'rendimiento', icono: 'gauge', titulo: 'Rendimiento', sub: 'más rápido o más potente' },
  { id: 'consumo', icono: 'battery-charging', titulo: 'Consumo', sub: 'gasta menos energía' },
  { id: 'precio', icono: 'tag', titulo: 'Precio', sub: 'más barato' },
  { id: 'facilidad', icono: 'mouse-pointer-click', titulo: 'Facilidad de uso', sub: 'más fácil de usar' },
];
export const TECNOLOGIAS = [
  { id: 'redes', icono: 'network', titulo: 'Redes', sub: 'conectar equipos y oficinas' },
  { id: 'nube', icono: 'cloud', titulo: 'Servicios en la nube', sub: 'guardar y usar datos en internet' },
  { id: 'ia', icono: 'bot', titulo: 'Inteligencia artificial', sub: 'programas que aprenden y ayudan' },
  { id: 'ciber', icono: 'shield-check', titulo: 'Ciberseguridad', sub: 'proteger datos y equipos' },
];
// Piezas del esquema «del ordenador del cliente al servidor» (3 correctas + 2 señuelos). Orden correcto: CAMINO.
export const PIEZAS = [
  { id: 'cliente', icono: 'laptop', titulo: 'Ordenador del cliente' },
  { id: 'servidor', icono: 'server', titulo: 'Nube / servidor' },
  { id: 'impresora', icono: 'printer', titulo: 'Impresora' },
  { id: 'internet', icono: 'globe', titulo: 'Red / Internet' },
  { id: 'mando', icono: 'gamepad-2', titulo: 'Mando de consola' },
];
export const CAMINO = ['cliente', 'internet', 'servidor'];
// Los 17 ODS de la ONU (nombre corto, color oficial e icono de línea propio; sin logotipos oficiales).
export const ODS = [
  [1, 'Fin de la pobreza', '#E5243B', 'hand-coins'], [2, 'Hambre cero', '#DDA63A', 'wheat'], [3, 'Salud y bienestar', '#4C9F38', 'heart-pulse'],
  [4, 'Educación de calidad', '#C5192D', 'graduation-cap'], [5, 'Igualdad de género', '#FF3A21', 'equal'], [6, 'Agua limpia y saneamiento', '#26BDE2', 'droplets'],
  [7, 'Energía asequible y no contaminante', '#FCC30B', 'sun'], [8, 'Trabajo decente y crecimiento económico', '#A21942', 'briefcase'],
  [9, 'Industria, innovación e infraestructura', '#FD6925', 'factory'], [10, 'Reducción de las desigualdades', '#DD1367', 'scale'],
  [11, 'Ciudades y comunidades sostenibles', '#FD9D24', 'building'] , [12, 'Producción y consumo responsables', '#BF8B2E', 'recycle'],
  [13, 'Acción por el clima', '#3F7E44', 'thermometer-sun'], [14, 'Vida submarina', '#0A97D9', 'fish'], [15, 'Vida de ecosistemas terrestres', '#56C02B', 'trees'],
  [16, 'Paz, justicia e instituciones sólidas', '#00689D', 'landmark'], [17, 'Alianzas para lograr los objetivos', '#19486A', 'handshake'],
].map(([n, nombre, color, icono]) => ({ n, nombre, color, icono }));
// Nodos del organigrama: dirección + hasta 6 departamentos (mínimo 4)
export const NODOS = ['dir', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'];
export const MIN_DEP = 4;
// Posición inicial: todas las cajas en la «bandeja» de abajo, para que el alumno las coloque él (arrastrando).
export const POS_INICIAL = { dir: [12, 84], d1: [37, 84], d2: [62, 84], d3: [87, 84], d4: [25, 94], d5: [50, 94], d6: [75, 94] };
export const BANDEJA_Y = 78; // por debajo de esta altura (en %) la caja sigue en la bandeja
export const EPI_FILAS = 6; export const EPI_MIN = 3;
// Criterios de la actividad A6 que evidencia cada paso (para la rúbrica del profesor, bloque I5).
export const CRITERIOS_E5 = { ref: ['3.e'], producto: ['3.e'], spinoff: ['3.a'], organizacion: ['3.c'], tecnologia: ['3.d'], seguridad: ['4.a', '4.b', '4.c', '4.d'], ods: ['1.d', '5.c'] }; // códigos corregidos (dic. 2026): igual que la evidencia de CRITERIOS en final/modelo.js

// ---------------------------------------------------------------- los 7 pasos
// mueble: lo que aparece en el local al aprobarlo. arte: pieza del dibujo de arte.js que se enciende (o nueva en e5/arte.js).
export const PASOS_E5 = [
  { id: 'ref', n: 'F1', titulo: 'Tu empresa de referencia y tu marca', icono: 'store', mueble: 'Cartel de la fachada con tu logo', arte: 'nombre_logo',
    explica: 'Tu empresa nace de una empresa REAL de informática. Búscala en internet: qué hace y un producto suyo. Después ponle a la tuya nombre, eslogan y logo.',
    ejemplo: 'Referencia: Lenovo, fabrica ordenadores; un producto: el portátil IdeaPad. Mi empresa: EcoPad. Eslogan: «Tu portátil, más verde».' },
  { id: 'producto', n: 'F2', titulo: 'Tu producto innovador', icono: 'package', mueble: 'Mostrador con tu producto', arte: 'producto',
    explica: 'Elige un producto de tu empresa de referencia y mejóralo. Marca al menos 2 mejoras y explica cómo lo consigues. Ponle nombre, imagen y precio. Ojo: aquí va el nombre del PRODUCTO, no el de tu empresa (ese ya lo pusiste en F1).',
    ejemplo: 'Mejoro el portátil IdeaPad. Consumo: la batería dura 15 horas gracias a un procesador que gasta menos.' },
  { id: 'spinoff', n: 'F3', titulo: '¿Por qué es una spin-off?', icono: 'git-fork', mueble: 'Mesa de reuniones', arte: 'ventajas',
    explica: 'Una spin-off es una empresa nueva que nace de otra (o de una universidad) para sacar adelante una idea. Explícalo con tus palabras: qué ganas y qué arriesgas.',
    ejemplo: 'Ventaja: la empresa madre ya me conoce y me puede pasar clientes. Inconveniente: al principio tengo poco dinero.' },
  { id: 'organizacion', n: 'F4', titulo: 'La organización de tu empresa', icono: 'network', mueble: 'Puestos de trabajo', arte: 'organizacion',
    explica: 'Lineal (jerárquica): la dirección arriba y los departamentos debajo. Circular: la dirección en el centro y los departamentos alrededor. Elige una y monta tu organigrama.',
    ejemplo: 'Lineal, porque somos pocos y así cada uno sabe a quién preguntar. Técnico: repara y monta los equipos.' },
  { id: 'tecnologia', n: 'F5', titulo: 'Tecnologías para competir', icono: 'cloud', mueble: 'Servidor y router', arte: 'tecnologia_ods',
    explica: 'Para competir, las empresas usan la tecnología. Elige 2 y di para qué las usas. Monta el camino de los datos y compárate con un competidor real.',
    ejemplo: 'Nube: guardamos las copias de seguridad de los clientes en un servidor, así no pierden nada si se rompe su portátil.' },
  { id: 'seguridad', n: 'F6', titulo: 'Empresa segura', icono: 'hard-hat', mueble: 'Extintor y botiquín', arte: 'seguridad',
    explica: 'La empresa evalúa los riesgos, forma e informa y da los EPI. El trabajador los usa y cumple las normas. Colectiva: protege a todos. EPI: lo lleva una persona.',
    ejemplo: 'Técnico: descarga eléctrica al abrir un equipo. Colectiva: diferencial y toma de tierra. EPI: guantes aislantes.' },
  { id: 'ods', n: 'F7', titulo: 'ODS y mensaje a tu equipo', icono: 'sprout', mueble: 'Planta y tablón del ODS', arte: 'ods',
    explica: 'Los ODS son los 17 objetivos de la ONU para un mundo mejor. Elige 1 con el que ayude tu producto. Después escribe a tu equipo: presenta la empresa y reparte una tarea.',
    ejemplo: 'Mi producto ayuda al ODS n.º 12 porque los portátiles se reparan en vez de tirarlos a la basura.' },
];
export const pasoE5 = (id) => PASOS_E5.find((p) => p.id === id);

// ---------------------------------------------------------------- reglas de los textos (mínimos y lo que tienen que decir)
const L1 = (o) => ({ linea: true, ...o });
const SOCIO = 'Spin-off: empresa nueva que nace de otra empresa (o de una universidad) para explotar una idea o producto nuevo.';
export const CAMPOS = {
  ref_nombre: L1({ titulo: 'Empresa real de referencia', icono: 'building', min: 2, pista: 'Una empresa de informática que exista: HP, Lenovo, Samsung, Telefónica, Indra, Logitech…',
    pide: [{ chip: 'Empresa real', msg: 'Esa empresa es inventada (es del juego). Busca una empresa real en internet.', fn: (t) => !ficticias().some((x) => x === t || (t.length >= 5 && x.includes(t))) }] }),
  ref_hace: { titulo: '¿Qué hace esa empresa?', icono: 'info', filas: 2, min: 60, palabras: 10, pista: 'A qué se dedica y a quién vende.',
    pide: [{ chip: 'A qué se dedica', msg: 'Explica a qué se dedica (fabrica, vende, desarrolla, instala…).', re: /(fabric|vend|desarroll|crea|ofrece|hace|disen|repar|instal|program|servicio|produce|comercializ|monta|distribu|da |presta|gestion)/ }] },
  ref_producto: L1({ titulo: 'Un producto suyo', icono: 'package', min: 3, pista: 'Un producto o servicio concreto de esa empresa.' }),
  emp_nombre: L1({ titulo: 'Nombre de tu empresa', icono: 'rocket', min: 3, max: 30, pista: 'Corto y fácil de recordar.',
    pide: [{ chip: 'Distinto de la de referencia', msg: 'Tu empresa necesita un nombre propio, distinto de la de referencia.', fn: (t, c) => !c.ref || norm(c.ref).replace(/\W+/g, '') !== t.replace(/\W+/g, '') },
      { chip: 'Máx. 30 letras', msg: 'El nombre es muy largo: máximo 30 letras.', fn: (t) => t.length <= 30 }] }),
  emp_eslogan: L1({ titulo: 'Eslogan (máximo 8 palabras)', icono: 'megaphone', min: 8, palabras: 2, pista: 'Una frase corta que diga qué os hace especiales.',
    pide: [{ chip: 'Máx. 8 palabras', msg: 'El eslogan tiene que tener como mucho 8 palabras.', fn: (t) => cuentaPalabras(t) <= 8 }] }),
  prod_base: L1({ titulo: '¿Qué producto de tu empresa de referencia mejoras?', icono: 'package-search', min: 3 }),
  ...Object.fromEntries(MEJORAS.map((m) => [`mej_${m.id}`, { titulo: `${m.titulo}: ¿cómo lo mejoras?`, icono: m.icono, filas: 2, min: 50, palabras: 9, pista: `Explica qué cambias para que sea ${m.sub} y cómo lo consigues.`,
    pide: [{ chip: 'Cómo lo consigues', msg: 'Explica cómo lo consigues («gracias a…», «porque…», «usando…»).', re: COMO }] }])),
  prod_nombre: L1({ titulo: 'Nombre de tu producto', icono: 'tag', min: 3, pista: 'El nombre de lo que vendes, no el de tu empresa. Ejemplo: empresa EcoPad → producto EcoPad Air 14.' }),
  prod_precio: L1({ titulo: 'Precio (€)', icono: 'tag', min: 1, sinCalidad: true, pista: 'Lo que pagaría el cliente. Solo el número, por ejemplo 349,90.',
    pide: [{ chip: 'Precio en €', msg: 'Escribe el precio con números, por ejemplo 349,90.', fn: (t) => { const n = numero(t); return n > 0 && n <= 100000; } }] }),
  spin_que: { titulo: '¿Qué es una spin-off? (con tus palabras)', icono: 'git-fork', filas: 3, min: 80, palabras: 14, ejemplo: SOCIO, noCopiar: true,
    pide: [{ chip: 'De dónde nace', msg: 'Explica de dónde nace una spin-off (de otra empresa o de una universidad).', re: /(nace|sale|surge|viene|parte|separa|crea)/ }] },
  spin_dif: { titulo: '¿En qué se diferencia tu empresa de la de referencia?', icono: 'arrow-left-right', filas: 3, min: 60, palabras: 10,
    pide: [{ chip: 'Nombra la de referencia', msg: 'Nombra tu empresa de referencia y di en qué os diferenciáis.', fn: (t, c) => !c.ref || t.includes(norm(c.ref)) || norm(c.ref).split(/\s+/).some((w) => w.length >= 3 && t.includes(w)) }] },
  ...Object.fromEntries([['spin_v1', 'Ventaja 1', 'thumbs-up'], ['spin_v2', 'Ventaja 2', 'thumbs-up'], ['spin_i1', 'Inconveniente 1', 'thumbs-down'], ['spin_i2', 'Inconveniente 2', 'thumbs-down']]
    .map(([id, t, i]) => [id, { titulo: t, icono: i, filas: 2, min: 30, palabras: 6 }])),
  org_porque: { titulo: '¿Por qué eliges esa organización?', icono: 'message-circle', filas: 2, min: 60, palabras: 10,
    pide: [{ chip: 'Por qué', msg: 'Explica por qué («porque…», «así…»).', re: PORQUE }] },
  ...Object.fromEntries(NODOS.flatMap((d) => [[`org_${d}_n`, L1({ titulo: d === 'dir' ? 'Dirección' : 'Departamento', min: 3, max: 24, sinCalidad: true, pide: [{ chip: 'Máx. 24 letras', msg: 'Nombre muy largo: máximo 24 letras.', fn: (t) => t.length <= 24 }] })],
    [`org_${d}_h`, L1({ titulo: 'Qué hace (1 línea)', min: 20, palabras: 4 })]])),
  ...Object.fromEntries(TECNOLOGIAS.map((x) => [`tec_${x.id}`, { titulo: `${x.titulo}: ¿para qué la usa tu empresa?`, icono: x.icono, filas: 2, min: 50, palabras: 9,
    pide: [{ chip: 'Para qué', msg: 'Di para qué la usa tu empresa («la usamos para…»).', re: /\b(para|usamos|usaremos|sirve|permite|gracias|ayuda|podemos|podran|asi)\b/ }] }])),
  comp1_nombre: L1({ titulo: 'Competidor real 1', icono: 'swords', min: 2, pide: [{ chip: 'Otra empresa', msg: 'El competidor tiene que ser otra empresa, no la tuya.', fn: (t, c) => !c.emp || norm(c.emp) !== t }] }),
  comp1_mejor: { titulo: '¿En qué es mejor tu empresa?', icono: 'trophy', filas: 2, min: 50, palabras: 9,
    pide: [{ chip: 'Compara', msg: 'Compara: di en qué sois mejores («más barato», «más rápido»…).', re: /(mejor|mas |menos|barat|rapid|facil|ademas|en cambio|nosotros|nuestr|que ell)/ }] },
  comp2_nombre: L1({ titulo: 'Competidor real 2 (opcional)', icono: 'swords', min: 0 }),
  comp2_mejor: { titulo: '¿En qué es mejor tu empresa? (competidor 2)', icono: 'trophy', filas: 2, min: 50, palabras: 9,
    pide: [{ chip: 'Compara', msg: 'Compara: di en qué sois mejores.', re: /(mejor|mas |menos|barat|rapid|facil|ademas|en cambio|nosotros|nuestr|que ell)/ }] },
  seg_empresa: { titulo: '¿Qué debe hacer la empresa?', icono: 'building', filas: 2, min: 60, palabras: 10,
    pide: [{ chip: 'Deberes de la empresa', msg: 'Di qué hace la empresa: evaluar riesgos, formar, informar, dar los EPI…', re: /(form|inform|evalu|epi|proteccion|revis|senal|plan|prevenc|proteg|mantenim|equipos)/ }] },
  seg_trabajador: { titulo: '¿Qué debe hacer el trabajador?', icono: 'user-round', filas: 2, min: 60, palabras: 10,
    pide: [{ chip: 'Deberes del trabajador', msg: 'Di qué hace el trabajador: usar los EPI, cumplir las normas, avisar…', re: /(usar|utiliz|cumpl|avis|segui|respet|cuid|llev|poner|inform|comunic)/ }] },
  ...Object.fromEntries([1, 2, 3].flatMap((k) => [
    [`seg_${k}_riesgo`, L1({ titulo: 'Riesgo', min: 25, palabras: 5, pista: '¿Qué le puede pasar a alguien de ese departamento mientras trabaja? Por ejemplo: descarga eléctrica al abrir un equipo, corte con una chapa, caída desde una escalera, dolor de espalda o vista cansada ante la pantalla. No vale un riesgo del negocio («que no vendamos»).' })],
    [`seg_${k}_colectiva`, L1({ titulo: 'Protección general (colectiva)', min: 12, palabras: 2, pista: 'Protege a todos: extintor, ventilación, señales, canaletas…',
      pide: [{ chip: 'No es un EPI', msg: 'Eso es un EPI (lo lleva una persona). La colectiva protege a todos.', fn: (t) => !EPI_RE.test(t) || COLECTIVA_RE.test(t.replace(new RegExp(EPI_RE.source, 'g'), '')) },
        { chip: 'Colectiva', msg: 'Pon una protección para todos (extintor, ventilación, señales, canaletas, diferencial…).', re: COLECTIVA_RE }] })],
    [`seg_${k}_epi`, L1({ titulo: 'EPI (individual)', min: 6, palabras: 1, sinCalidad: true, pista: 'Lo lleva puesto una persona: guantes aislantes, gafas de protección, calzado de seguridad, tapones…',
      pide: [{ chip: 'Es un EPI', msg: 'Un EPI lo lleva puesto una persona: guantes, gafas, casco, calzado de seguridad, tapones…', re: EPI_RE }] })]])),
  ...Object.fromEntries(Array.from({ length: EPI_FILAS }, (_, i) => [`epi_${i + 1}_n`, L1({ titulo: 'EPI', min: 0, sinCalidad: true })])),
  seg_mejora: { titulo: 'Una mejora de seguridad para tu local', icono: 'lightbulb', filas: 2, min: 50, palabras: 9 },
  ods_porque: { titulo: '…porque', icono: 'sprout', filas: 2, min: 70, palabras: 12, maxLineas: 3, maxCaracteres: 320 },
  correo_asunto: L1({ titulo: 'Asunto', icono: 'mail', min: 5, palabras: 1 }),
  correo_equipo: { titulo: 'Tu correo al equipo (máximo 6 líneas)', icono: 'mail', filas: 6, min: 150, palabras: 25, maxLineas: 6, maxCaracteres: 700,
    pide: [{ chip: 'Saludo', msg: 'Empieza saludando al equipo («Hola, equipo»).', re: SALUDO },
      { chip: 'Presenta la empresa', msg: 'Presenta tu empresa: escribe su nombre y qué hace.', fn: (t, c) => !c.emp || t.includes(norm(c.emp)) },
      { chip: 'Reparte una tarea', msg: 'Reparte una tarea: di quién hace qué («Ana, te encargas de…»).', re: /(tarea|encarg|te toca|os toca|ocupa|tienes que|teneis que|necesito que|vas a|haras|hareis|prepara|revisa|llama|se ocupa|sera responsable)/ },
      { chip: 'Despedida', msg: 'Termina despidiéndote («Un saludo», «Gracias»).', re: DESPEDIDA }] },
};
export const ODS_PREFIJO = (n) => `Mi producto ayuda al ODS n.º ${n || 'X'} porque…`;

// ---------------------------------------------------------------- datos del alumno
export function spin(s) { const m = (s.mini = s.mini || {}); const e = (m.E5 = m.E5 || {}); return (e.spin = e.spin || { v: 2, pasos: {} }); }
export const leerSpin = (s) => s?.mini?.E5?.spin || { v: 2, pasos: {} };
export const txt = (s, id) => String(s?.evid?.E5?.[id]?.t || '');
export function ctxE5(s) { return { ref: nombreDe(s, 'ref_nombre'), emp: nombreDe(s, 'emp_nombre') }; }
export function regla(id) { const c = CAMPOS[id] || {}; return { ...c, noCopiar: c.noCopiar }; }
export const revisarCampo = (s, id) => revisarTexto(regla(id), txt(s, id), ctxE5(s));
// Nodos del organigrama que el alumno ha rellenado (o empezado a rellenar), con su posición.
export function nodosOrg(s) {
  const sp = leerSpin(s); const n = Math.max(MIN_DEP, Math.min(6, sp.org?.n || MIN_DEP)); const ids = ['dir', ...NODOS.slice(1, n + 1)];
  return ids.map((id) => ({ id, nombre: nombreDe(s, `org_${id}_n`) || (id === 'dir' ? '' : ''), hace: nombreDe(s, `org_${id}_h`), x: (sp.org?.pos?.[id] || POS_INICIAL[id])[0], y: (sp.org?.pos?.[id] || POS_INICIAL[id])[1] }));
}
export const sumaEPI = (filas = []) => Math.round(filas.reduce((n, f) => n + (filaEPIok(f) ? f.u * f.p : 0), 0) * 100) / 100;
export function filaEPIok(f) { return !!f && String(f.n || '').replace(/[^a-zñáéíóú]/gi, '').length >= 3 && Number.isInteger(+f.u) && +f.u >= 1 && +f.u <= 99 && +f.p > 0 && +f.p <= 1000; }
// Filas de la tabla de EPI: nombre escrito (evid epi_i_n) + unidades y precio (mini.spin.epi[i]).
export function filasEPI(s) { const sp = leerSpin(s); const L = Array.isArray(sp.epi) ? sp.epi : []; const n = Math.max(EPI_MIN, Math.min(EPI_FILAS, sp.epiN || EPI_MIN));
  return Array.from({ length: n }, (_, i) => { const r = L[i] || {}; const u = r.u === '' || r.u == null ? NaN : Number(r.u); const p = typeof r.p === 'number' ? r.p : numero(r.p); return { i: i + 1, n: txt(s, `epi_${i + 1}_n`).trim(), u, p, sub: Number.isFinite(u * p) ? Math.round(u * p * 100) / 100 : 0 }; }); }
export const totalEPI = (s) => sumaEPI(filasEPI(s));

// ---------------------------------------------------------------- comprobaciones del organigrama y del esquema
// Firestore no admite listas dentro de listas: las flechas se guardan como [{de, a}] y aquí se leen como [[de, a]].
export const flechasDe = (sp) => (Array.isArray(sp?.org?.fl) ? sp.org.fl : []).map((f) => (Array.isArray(f) ? f : [f?.de, f?.a])).filter(([a, b]) => a && b);
export const guardarFlechas = (sp, L) => { sp.org = { ...(sp.org || {}), fl: L.map(([de, a]) => ({ de, a })) }; };
export function revisarOrganigrama(s) {
  const sp = leerSpin(s); const tipo = sp.org?.tipo; const fallos = [];
  const N = nodosOrg(s); const dir = N[0]; const deps = N.slice(1).filter((x) => x.nombre || x.hace);
  const usados = [dir, ...deps]; const ids = new Set(usados.map((x) => x.id));
  const fl = flechasDe(sp).filter(([a, b]) => ids.has(a) && ids.has(b) && a !== b);
  if (deps.length < MIN_DEP) fallos.push(`Pon al menos ${MIN_DEP} departamentos con su nombre y qué hacen (llevas ${deps.length}).`);
  const enBandeja = usados.filter((x) => x.y > BANDEJA_Y);
  if (enBandeja.length) fallos.push('Arrastra todas las cajas fuera de la bandeja de abajo y colócalas en el organigrama.');
  // unión: todos unidos con flechas (como grafo sin dirección) y cada departamento con al menos una flecha
  const vec = new Map(usados.map((x) => [x.id, new Set()])); for (const [a, b] of fl) { vec.get(a).add(b); vec.get(b).add(a); }
  const sueltos = usados.filter((x) => !vec.get(x.id).size);
  const vistos = new Set(['dir']); const cola = ['dir']; while (cola.length) { const a = cola.shift(); for (const b of vec.get(a) || []) if (!vistos.has(b)) { vistos.add(b); cola.push(b); } }
  if (sueltos.length) fallos.push('Une cada caja con una flecha: hay departamentos sueltos.');
  else if (vistos.size < usados.length) fallos.push('Todas las cajas tienen que estar unidas con la dirección (directamente o a través de otro departamento).');
  if (!tipo) fallos.push('Elige si tu organización es lineal o circular.');
  else if (!enBandeja.length && deps.length >= MIN_DEP) {
    if (tipo === 'lineal') {
      if (deps.some((d) => d.y < dir.y + 8)) fallos.push('En una organización lineal la dirección va ARRIBA y los departamentos debajo.');
      const sale = new Map(usados.map((x) => [x.id, []])); for (const [a, b] of fl) sale.get(a).push(b);
      const baja = new Set(['dir']); const q = ['dir']; while (q.length) { const a = q.shift(); for (const b of sale.get(a)) if (!baja.has(b)) { baja.add(b); q.push(b); } }
      if (!sueltos.length && baja.size < usados.length) fallos.push('En una organización lineal las flechas salen de la dirección hacia abajo, hacia los departamentos.');
    } else {
      const xs = deps.map((d) => d.x), ys = deps.map((d) => d.y);
      const dentro = dir.x > Math.min(...xs) && dir.x < Math.max(...xs) && dir.y > Math.min(...ys) && dir.y < Math.max(...ys);
      if (!dentro) fallos.push('En una organización circular la dirección va en el CENTRO y los departamentos alrededor.');
      if (deps.some((d) => !vec.get('dir').has(d.id)) && !sueltos.length) fallos.push('En una organización circular la dirección se une con flecha a cada departamento.');
    }
  }
  // cajas encima de otras
  for (let i = 0; i < usados.length; i++) for (let j = i + 1; j < usados.length; j++) { const a = usados[i], b = usados[j]; if (a.y <= BANDEJA_Y && b.y <= BANDEJA_Y && Math.abs(a.x - b.x) < 13 && Math.abs(a.y - b.y) < 10) { fallos.push('Hay cajas encima de otras: sepáralas un poco.'); i = usados.length; break; } }
  return { ok: !fallos.length, fallos, nodos: usados, flechas: fl };
}
export function revisarEsquema(s) {
  const e = leerSpin(s).esquema || {}; const puesto = ['s1', 's2', 's3'].map((k) => e[k] || null);
  if (puesto.some((x) => !x)) return { ok: false, msg: 'Coloca una pieza en cada uno de los 3 huecos del camino.' };
  const malo = puesto.find((x) => !CAMINO.includes(x)); if (malo) return { ok: false, msg: `La pieza «${PIEZAS.find((p) => p.id === malo)?.titulo}» no forma parte del camino de los datos hasta el servidor.` };
  if (puesto.join() !== CAMINO.join()) return { ok: false, msg: 'El orden no es correcto. Piensa por dónde viajan los datos desde que el cliente pulsa «Enviar».' };
  return { ok: true, msg: '' };
}

// ---------------------------------------------------------------- revisión de cada paso (lo que comprueba el inversor)
// Devuelve { ok, campos: {id: revisarTexto}, extras: [{ok, msg}], pegas: [primeros fallos], ids: [campos del paso] }
export function camposDe(pid, s) {
  const sp = leerSpin(s);
  if (pid === 'ref') return ['ref_nombre', 'ref_hace', 'ref_producto', 'emp_nombre', 'emp_eslogan'];
  if (pid === 'producto') return ['prod_base', ...MEJORAS.filter((m) => (sp.mejoras || []).includes(m.id)).map((m) => `mej_${m.id}`), 'prod_nombre', 'prod_precio'];
  if (pid === 'spinoff') return ['spin_que', 'spin_dif', 'spin_v1', 'spin_v2', 'spin_i1', 'spin_i2'];
  if (pid === 'organizacion') return ['org_porque', ...nodosOrg(s).filter((x) => x.id === 'dir' || x.nombre || x.hace).flatMap((x) => [`org_${x.id}_n`, `org_${x.id}_h`])];
  if (pid === 'tecnologia') return [...TECNOLOGIAS.filter((t) => (sp.tec || []).includes(t.id)).map((t) => `tec_${t.id}`), 'comp1_nombre', 'comp1_mejor', ...(nombreDe(s, 'comp2_nombre') ? ['comp2_nombre', 'comp2_mejor'] : [])];
  if (pid === 'seguridad') return ['seg_empresa', 'seg_trabajador', ...[1, 2, 3].flatMap((k) => [`seg_${k}_riesgo`, `seg_${k}_colectiva`, `seg_${k}_epi`]), 'seg_mejora'];
  if (pid === 'ods') return ['ods_porque', 'correo_asunto', 'correo_equipo'];
  return [];
}
export function revisarPaso(pid, s) {
  const sp = leerSpin(s); const ids = camposDe(pid, s); const campos = {}; const extras = [];
  for (const id of ids) campos[id] = revisarCampo(s, id);
  const ex = (ok, msg) => extras.push({ ok: !!ok, msg });
  const distintos = (L) => { const v = new Map(); for (const id of L) { const k = norm(txt(s, id)).replace(/\W+/g, ''); if (k.length > 5 && v.has(k)) { campos[id].ok = false; campos[id].fallos.push(`Es igual que «${CAMPOS[v.get(k)].titulo}». Escribe algo distinto.`); } v.set(k, id); } };
  if (pid === 'ref') ex(!!sp.img?.logo, 'Sube el logo de tu empresa (una imagen).');
  if (pid === 'producto') { ex((sp.mejoras || []).length >= 2, 'Marca al menos 2 mejoras y explica cada una.'); ex(!!sp.img?.producto, 'Sube una imagen o dibujo de tu producto.'); }
  if (pid === 'spinoff') distintos(['spin_v1', 'spin_v2', 'spin_i1', 'spin_i2']);
  if (pid === 'organizacion') { const o = revisarOrganigrama(s); for (const f of o.fallos) ex(false, f); distintos(nodosOrg(s).filter((x) => x.nombre).map((x) => `org_${x.id}_n`)); }
  if (pid === 'tecnologia') { ex((sp.tec || []).length === 2, (sp.tec || []).length > 2 ? 'Elige solo 2 tecnologías.' : 'Elige 2 tecnologías y di para qué las usas.'); const e = revisarEsquema(s); ex(e.ok, e.msg); }
  if (pid === 'seguridad') {
    const nom = new Set(nodosOrg(s).filter((x) => x.id !== 'dir' && x.nombre).map((x) => x.id)); const D = (sp.segDep || []).slice(0, 3);
    ex(D.length === 3 && D.every((d) => nom.has(d)) && new Set(D).size === 3, 'Elige 3 departamentos distintos de tu organigrama.');
    for (const k of [1, 2, 3]) if (igual(txt(s, `seg_${k}_colectiva`), txt(s, `seg_${k}_epi`))) { campos[`seg_${k}_epi`].ok = false; campos[`seg_${k}_epi`].fallos.push('La protección colectiva y el EPI no pueden ser lo mismo.'); }
    const F = filasEPI(s); const buenas = F.filter(filaEPIok);
    ex(buenas.length >= EPI_MIN, `Completa al menos ${EPI_MIN} filas de la tabla de EPI: nombre, unidades (1 a 99) y precio.`);
    const malas = F.filter((f) => (f.n || Number.isFinite(f.u) || f.p) && !filaEPIok(f)); ex(!malas.length || buenas.length < EPI_MIN, `Revisa la fila ${malas[0]?.i} de la tabla: nombre, unidades enteras y precio en €.`);
    ex(buenas.every((f) => EPI_RE.test(norm(f.n))), 'En la tabla solo van EPI (guantes, gafas, casco, calzado…).');
  }
  if (pid === 'ods') ex(sp.ods >= 1 && sp.ods <= 17, 'Elige 1 de los 17 ODS.');
  const pegas = [...ids.filter((id) => !campos[id].ok).map((id) => `${CAMPOS[id].titulo}: ${campos[id].fallos[0] || 'falta'}`), ...extras.filter((x) => !x.ok).map((x) => x.msg)];
  return { ok: !pegas.length, campos, extras, pegas, ids };
}
// El inversor: devuelve sus pegas (las 3 primeras) o su aprobación. «intentos» se cuenta en la UI al presentar.
export const PEGA_INTRO = ['Hmm, esto todavía no me convence.', 'Así no invierto ni un euro.', 'Le falta trabajo.', 'Casi, pero no.'];
export const APRUEBA = ['¡Me convence! Adelante.', '¡Esto ya es otra cosa! Aprobado.', '¡Buen trabajo! Sigue así.'];
export function inversorE5(pid, s, intento = 0) {
  const r = revisarPaso(pid, s);
  return r.ok ? { ok: true, titulo: APRUEBA[intento % APRUEBA.length], pegas: [] } : { ok: false, titulo: PEGA_INTRO[intento % PEGA_INTRO.length], pegas: r.pegas.slice(0, 3), total: r.pegas.length };
}
// Paso actual: el primero sin aprobar (los pasos van en orden).
export function pasoActual(s) { const P = leerSpin(s).pasos || {}; return PASOS_E5.findIndex((p) => !P[p.id]?.ok); }
export const aprobados = (s) => PASOS_E5.filter((p) => leerSpin(s).pasos?.[p.id]?.ok).length;
export const listoE5 = (s) => aprobados(s) === PASOS_E5.length;

// ---------------------------------------------------------------- ficha completa (para el panel, escaparate, Mi historia y PDF)
export function fichaE5(s) {
  const sp = leerSpin(s); const t = (id) => txt(s, id).trim(); const o = revisarOrganigrama(s); const odsN = sp.ods || null; const O = ODS.find((x) => x.n === odsN);
  return {
    nombre: t('emp_nombre'), eslogan: t('emp_eslogan'), logo: sp.img?.logo || '',
    ref: { nombre: t('ref_nombre'), hace: t('ref_hace'), producto: t('ref_producto') },
    producto: { base: t('prod_base'), nombre: t('prod_nombre'), precio: t('prod_precio'), img: sp.img?.producto || '', mejoras: MEJORAS.filter((m) => (sp.mejoras || []).includes(m.id)).map((m) => ({ id: m.id, titulo: m.titulo, t: t(`mej_${m.id}`) })) },
    spinoff: { que: t('spin_que'), dif: t('spin_dif'), ventajas: [t('spin_v1'), t('spin_v2')], inconvenientes: [t('spin_i1'), t('spin_i2')] },
    org: { tipo: sp.org?.tipo || '', porque: t('org_porque'), nodos: nodosOrg(s).filter((x) => x.id === 'dir' || x.nombre || x.hace).map((x) => ({ ...x, nombre: x.nombre || (x.id === 'dir' ? 'Dirección' : '') })), flechas: o.flechas },
    tec: TECNOLOGIAS.filter((x) => (sp.tec || []).includes(x.id)).map((x) => ({ id: x.id, titulo: x.titulo, t: t(`tec_${x.id}`) })),
    esquema: { ...(sp.esquema || {}), ok: revisarEsquema(s).ok },
    competidores: [1, 2].map((k) => ({ nombre: t(`comp${k}_nombre`), mejor: t(`comp${k}_mejor`) })).filter((c) => c.nombre),
    seguridad: { empresa: t('seg_empresa'), trabajador: t('seg_trabajador'), deps: [1, 2, 3].map((k) => ({ dep: nombreDe(s, `org_${(sp.segDep || [])[k - 1]}_n`), riesgo: t(`seg_${k}_riesgo`), colectiva: t(`seg_${k}_colectiva`), epi: t(`seg_${k}_epi`) })),
      epi: filasEPI(s).filter((f) => f.n || f.sub), total: totalEPI(s), mejora: t('seg_mejora') },
    ods: { n: odsN, nombre: O?.nombre || '', color: O?.color || '', porque: t('ods_porque') },
    correo: { asunto: t('correo_asunto'), t: t('correo_equipo') },
    pasos: Object.fromEntries(PASOS_E5.map((p) => [p.id, { ok: !!sp.pasos?.[p.id]?.ok, ms: sp.pasos?.[p.id]?.ms || null, intentos: sp.pasos?.[p.id]?.intentos || 0 }])),
    antigua: !!(s?.mini?.E5?.pasos && Object.keys(s.mini.E5.pasos).length),
  };
}
// Lista de textos del E5 nuevo para el panel y el resumen (id + etiqueta), en el orden de los pasos.
export function textosE5(s) {
  const L = []; for (const p of PASOS_E5) for (const id of camposDe(p.id, s)) L.push({ id, etiqueta: `${p.n} · ${CAMPOS[id].titulo}${/^org_d\d_|^org_dir_/.test(id) ? ' (' + (nombreDe(s, id.replace(/_h$/, '_n')) || id.split('_')[1]) + ')' : ''}`, paso: p.id });
  return L;
}
// Resumen en texto plano (imprimir / entregar al cuaderno)
export function resumenE5(s) {
  const f = fichaE5(s); const L = [`- Pasos aprobados por el inversor: ${aprobados(s)} de ${PASOS_E5.length}`];
  L.push(`- Empresa: ${f.nombre || '(sin nombre)'} · «${f.eslogan}» · nace de ${f.ref.nombre || '?'}${f.logo ? ' · logo subido' : ''}`);
  L.push(`- Producto: ${f.producto.nombre} (${f.producto.precio} €), mejora de ${f.producto.base}${f.producto.img ? ' · imagen subida' : ''}`);
  if (f.org.tipo) L.push(`- Organización ${f.org.tipo}: ${f.org.nodos.map((x) => x.nombre).join(', ')} · flechas: ${f.org.flechas.map(([a, b]) => `${f.org.nodos.find((x) => x.id === a)?.nombre || a} → ${f.org.nodos.find((x) => x.id === b)?.nombre || b}`).join('; ')}`);
  L.push(`- Tecnologías: ${f.tec.map((x) => x.titulo).join(', ') || '-'} · Esquema cliente → Internet → servidor: ${f.esquema.ok ? 'correcto' : 'sin terminar'}`);
  if (f.seguridad.epi.length) L.push(`- Tabla de EPI: ${f.seguridad.epi.map((x) => `${x.n} ${Number.isFinite(x.u) ? x.u : '?'} × ${Number.isFinite(x.p) ? x.p : '?'} €`).join('; ')} · Total ${String(f.seguridad.total.toFixed(2)).replace('.', ',')} €`);
  if (f.ods.n) L.push(`- ODS n.º ${f.ods.n} ${f.ods.nombre}`);
  return L;
}
