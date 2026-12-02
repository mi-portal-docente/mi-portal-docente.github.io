// ===================================================================================================
//  CONTENIDO EDITABLE DEL ESCAPE ROOM (lo que NO viene en el JSON de Pablo: contenido.json)
//  Título visible (también en contenido.json «actividad»): «Sobrevive al sistema» (antes «Sobrevive a la vida real»).
//  Revísalo y cámbialo con libertad: son textos cortos para CFGB. Las empresas del mapa son FICTICIAS
//  (inventadas para el juego); las empresas reales las busca el alumno y las escribe en su evidencia.
//  No pongas aquí nombres de alumnos, códigos de grupo, PIN ni datos personales.
// ===================================================================================================

// ---- E1 · Mi habitación: bloques del CV. «ok: false» = trampa (se acepta, pero las empresas lo rechazan).
export const CV_BLOQUES = [
  { id: 'datos', titulo: 'Datos de contacto', icono: 'circle-user', opciones: [
    { id: 'ciudad', texto: 'Nombre, teléfono, correo y ciudad', ok: true },
    { id: 'direccion', texto: 'Nombre, teléfono, correo y dirección completa (calle, número y piso)', ok: false, motivo: 'Has puesto tu dirección completa. Basta con la ciudad.' },
    { id: 'solo_nombre', texto: 'Solo mi nombre', ok: false, motivo: 'No pueden llamarte: faltan el teléfono y el correo.' },
  ] },
  { id: 'correo_dir', titulo: 'Dirección de correo', icono: 'mail', opciones: [
    { id: 'seria', texto: 'nombre.apellido@correo.es', ok: true },
    { id: 'rara', texto: 'elmasguapo_2009@correo.es', ok: false, motivo: 'Tu dirección de correo no es seria. Usa tu nombre y apellido.' },
  ] },
  { id: 'foto', titulo: 'Foto o avatar', icono: 'image', opciones: [
    { id: 'carnet', texto: 'Foto de carnet, fondo claro', ok: true },
    { id: 'avatar', texto: 'Avatar sencillo con mi cara', ok: true },
    { id: 'fiesta', texto: 'Foto de fiesta con gafas de sol', ok: false, motivo: 'La foto no es adecuada para un trabajo.' },
  ] },
  { id: 'estudios', titulo: 'Estudios', icono: 'graduation-cap', opciones: [
    { id: 'cfgb', texto: 'Ciclo Formativo de Grado Básico (mi título)', ok: true },
    { id: 'nada', texto: 'No pongo estudios', ok: false, motivo: 'Falta tu título: es lo primero que miran.' },
  ] },
  { id: 'habilidades', titulo: 'Habilidades', icono: 'star', multiple: true, max: 4, opciones: [
    { id: 'montaje', texto: 'Montaje y reparación de ordenadores', ok: true, tags: ['tecnico'] },
    { id: 'redes', texto: 'Cableado y redes', ok: true, tags: ['tecnico', 'redes'] },
    { id: 'ofimatica', texto: 'Ofimática (Word, Excel)', ok: true, tags: ['oficina'] },
    { id: 'ingles', texto: 'Inglés básico', ok: true, tags: ['idiomas'] },
    { id: 'equipo', texto: 'Trabajo en equipo y trato con clientes', ok: true, tags: ['clientes'] },
    { id: 'todo', texto: 'Soy experto en todo', ok: false, motivo: '«Experto en todo» no se lo cree nadie. Pon habilidades concretas.' },
  ] },
  { id: 'experiencia', titulo: 'Experiencia o prácticas', icono: 'briefcase', opciones: [
    { id: 'practicas', texto: 'Prácticas del ciclo en una empresa', ok: true, tags: ['experiencia'] },
    { id: 'familiar', texto: 'Ayudo en un negocio familiar', ok: true, tags: ['experiencia'] },
    { id: 'inventada', texto: 'Me invento una experiencia que no tengo', ok: false, motivo: 'Te han pillado: la experiencia era inventada. Di solo la verdad.' },
  ] },
];
// Correo de candidatura (pista del cajón: saludo, quién eres, qué puesto, por qué, despedida; máx. 6 líneas)
export const CORREO = {
  maxLineas: 6, maxCaracteres: 700,
  saludo: /\b(hola|buen[oa]s|estimad[oa]s?|querid[oa]s?)\b/i,
  despedida: /\b(saludos?|atentamente|gracias|un abrazo|hasta pronto|cordialmente)\b/i,
  rechazos: {
    corto: 'Tu correo es muy corto. Di quién eres, qué puesto quieres y por qué.',
    largo: 'Tu correo es larguísimo. Máximo 6 líneas.',
    saludo: 'Tu correo no saluda. Empieza con «Hola» o «Buenos días».',
    despedida: 'Tu correo no se despide. Termina con «Un saludo» o «Gracias».',
  },
};

// ---- E2 · La ciudad: empresas FICTICIAS del mapa. «pide»: etiquetas de habilidades/experiencia que necesita.
export const EMPRESAS = [
  { id: 'redsur', nombre: 'RedSur Cableados', lugar: 'Algeciras', icono: 'network', x: 18, y: 22,
    hace: 'Instala redes y wifi en oficinas y comercios.', busca: 'Ayudante de instalación de redes', pide: ['redes'],
    sinPide: 'Buscamos a alguien que sepa de cableado y redes. No lo vemos en tu CV.' },
  { id: 'pcestrecho', nombre: 'PC Estrecho', lugar: 'La Línea', icono: 'wrench', x: 71, y: 19,
    hace: 'Repara ordenadores y móviles.', busca: 'Técnico/a de reparación (prácticas)', pide: ['tecnico', 'experiencia'],
    sinPide: 'Necesitamos montaje o reparación de equipos y algo de experiencia o prácticas.' },
  { id: 'bahia', nombre: 'Bahía Atención Digital', lugar: 'San Roque', icono: 'message-circle', x: 29, y: 67,
    hace: 'Atiende a clientes de una tienda online por teléfono y chat.', busca: 'Atención al cliente', pide: ['clientes', 'idiomas'],
    sinPide: 'Aquí atendemos a clientes, también turistas: pedimos trato con clientes e inglés básico.' },
  { id: 'barriosoft', nombre: 'Los Barrios Oficina', lugar: 'Los Barrios', icono: 'monitor', x: 80, y: 61,
    hace: 'Vende y configura equipos para oficinas.', busca: 'Ayudante de tienda y administración', pide: ['oficina'],
    sinPide: 'Buscamos a alguien con ofimática (Word, Excel).' },
  { id: 'tarifa', nombre: 'Tarifa Ingeniería', lugar: 'Tarifa', icono: 'drafting-compass', x: 61, y: 80, imposible: true,
    hace: 'Diseña parques eólicos.', busca: 'Ingeniero/a con 5 años de experiencia',
    sinPide: 'Esta oferta pide un título de ingeniería y 5 años de experiencia. Busca ofertas para tu nivel.' },
];
export const EMPRESA_OK = '¡Te llaman para una entrevista! Tu CV y tu correo están bien.';

// ---- E3 · Mi primer día: posición de los 6 peligros del JSON en el taller (en %) y objetos que están BIEN (señuelos)
export const PELIGROS_POS = { p1: [11, 63], p2: [31, 79], p3: [50, 52], p4: [85, 28], p5: [66, 74], p6: [36, 27] };
export const PELIGROS_ICONO = { p1: 'cable', p2: 'plug', p3: 'box', p4: 'flame', p5: 'monitor', p6: 'zap' };
export const SENUELOS = [
  { id: 's1', texto: 'Botiquín colgado en la pared, a la vista', x: 8, y: 13, icono: 'life-buoy' },
  { id: 's2', texto: 'Papelera vacía en su sitio', x: 78.5, y: 90, icono: 'trash' },
  { id: 's3', texto: 'Estantería con las herramientas ordenadas', x: 92, y: 62, icono: 'toolbox' },
];
export const SENUELO_MSG = 'Esto está bien. No es un peligro.';
export const PISTAS_PELIGRO = { riesgo: 'Revisa el tipo de riesgo.', senal: 'Mira el cartel de las señales.', medida: 'Piensa qué lo soluciona.' };

// ---- E4 · Jefe de turno
export const JEFE_E4 = 'Antes de irte, el cuadrante tiene que cumplir las 3 reglas y la factura tiene que estar revisada.';
export const FACTURA_MAL = 'Esa línea está bien. Revisa las cuentas otra vez (mira el IVA en el archivador).';

// ---- E5 · Mi empresa: lo que pide el inversor en cada paso (además de los caracteres mínimos del JSON)
export const INVERSOR = {
  nombre_logo: { minNombre: 3, msg: 'Ponle un nombre de al menos 3 letras y elige un logo.' },
  producto: { busca: [/\b(nace|viene|sale|surge|de la empresa|spin)/i], msg: 'Dime qué ofreces y de qué empresa nace (por ejemplo: «nace de PC Estrecho»).' },
  ventajas: { busca: [/ventaja/i, /inconvenient|desventaja|problema/i], msg: 'Escribe 2 ventajas y 2 inconvenientes. Usa las palabras «ventaja» e «inconveniente».' },
  organizacion: { msg: 'Elige lineal o circular y nombra al menos 2 departamentos.', departamentos: /(t[ée]cnic|ventas|administraci|atenci|montaje|marketing|direcci|soporte|compras|almac)/gi },
  tecnologia_ods: { busca: [/\bODS\b|\b(1[0-7]|[1-9])\b|sostenib/i], msg: 'Di qué tecnología usas y con qué ODS ayudas (por ejemplo: «ODS 12»).' },
  corto: (n) => `Me falta información. Escribe al menos ${n} caracteres.`,
  ok: '¡Me convence! Adelante con el siguiente paso.',
};
export const LOGOS = ['cpu', 'rocket', 'wifi', 'sprout', 'zap', 'globe', 'server', 'lightbulb'];

// ---- Retos que cambian respecto al JSON (el CV se hace dentro del juego, sin subir archivos)
export const RETO_JUEGO = {
  E1: ['Monta tu CV eligiendo los bloques en el ordenador.', 'Escribe el correo con el que lo enviarías a una empresa.', 'Entrega el correo en el buzón.'],
  E2: ['Consigue una entrevista en una empresa del mapa (con tu CV y tu correo).'],
};

// ---- Textos generales del juego
export const TEXTOS = {
  guardian: 'Llama al guardián (tu profesor) y enséñale lo que has hecho. Solo él abre la puerta.',
  esperando: 'Esperando al guardián…',
  casa: 'En casa puedes jugar y escribir, pero la puerta solo la abre tu profesor en clase.',
  pegar: 'Aquí no se puede pegar. Escríbelo tú con tus palabras.',
  sospecha: 'Escribe con tus palabras. Tu profesor verá un aviso si el texto parece no escrito aquí.',
  fin: '¡Has sobrevivido al sistema! Enhorabuena.',
};

// ---- Dónde está cada cosa en cada sala (en %, x de izquierda a derecha, y de arriba abajo) e icono.
// «puerta» es la salida de la escena. Los ids de los objetos son los del JSON.
export const SALAS = {
  E1: { suelo: '#eed9b9', pared: '#cfd6df', arte: true, inicio: [50, 74], cosas: {
    ordenador: [13.5, 39, 'laptop', 'Ordenador'], corcho: [24, 12, 'sticky-note', 'Corcho'], movil: [84, 72, 'smartphone', 'Móvil'], cajon: [28, 41, 'archive', 'Cajón'],
    buzon: [66, 14, 'mail', 'Buzón'], puerta: [84, 17, 'door-closed', 'Puerta'] } },
  E2: { suelo: '#dcebd5', pared: '#c4d3bd', arte: true, inicio: [50, 48], cosas: {
    oficina_empleo: [36.5, 31, 'landmark', 'Oficina de empleo'], tablon: [9, 58, 'clipboard-list', 'Tablón'], kiosco: [59, 35, 'newspaper', 'Kiosco'], farola: [57, 60, 'lamp', 'Farola'],
    mesa: [44, 58, 'notebook-pen', 'Mi libreta'], puerta: [93, 48, 'signpost', 'Salida'] } },
  E3: { suelo: '#d7dbe0', pared: '#c9d0d8', arte: true, inicio: [50, 90], cosas: {
    jefe: [10, 85, 'hard-hat', 'Jefe de taller'], cartel: [52, 13, 'triangle-exclamation-point', 'Cartel'], mesa: [92, 86, 'notebook-pen', 'Parte de mejora'], puerta: [92, 12, 'door-closed', 'Puerta'] } },
  E4: { suelo: '#ebe3d6', pared: '#d6cfc4', arte: true, inicio: [50, 82], cosas: {
    pizarra: [20, 12, 'presentation', 'Pizarra'], telefono: [80, 30, 'phone', 'Teléfono'], archivador: [12, 55, 'archive', 'Archivador'],
    cuadrante: [40, 38, 'calendar', 'Cuadrante'], factura: [64, 55, 'receipt', 'Factura'], jefe_turno: [88, 67, 'user-round', 'Jefe de turno'], puerta: [92, 13, 'door-closed', 'Salida'] } },
  E5: { suelo: '#efe9de', pared: '#d8d2c5', arte: true, inicio: [50, 84], cosas: {
    socio: [13.75, 67, 'users', 'Socio'], pizarra: [10.6, 12, 'presentation', 'Pizarra'], planta: [79, 34, 'flower-2', 'Planta'],
    inversor: [86.25, 67, 'briefcase', 'Inversor'], puerta: [92.5, 13, 'door-closed', 'Inauguración'] } },
};
// Muebles que aparecen en el local de E5 cuando el inversor aprueba cada paso (iconos y posición)
export const MUEBLES = { nombre_logo: [30, 10, 'store'], producto: [28, 40, 'package'], ventajas: [72, 40, 'lamp-desk'], organizacion: [30, 59, 'armchair'], tecnologia_ods: [69, 59, 'monitor'] };
