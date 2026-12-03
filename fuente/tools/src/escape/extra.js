// ===================================================================================================
//  CONTENIDO EDITABLE DEL ESCAPE ROOM (lo que NO viene en el JSON de Pablo: contenido.json)
//  Título visible (también en contenido.json «actividad»): «Rumbo al empleo» (antes «Sobrevive al sistema» y «Sobrevive a la vida real»).
//  Las rutas, ids, colecciones y claves de guardado NO cambian con el título.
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

// ---- E2 · La ciudad: ofertas de empresas FICTICIAS del mapa (ampliado el 03/12 a petición de Pablo: sueldos,
//  candidatos, contrato, requisitos reales y formación para optar a las mejores). Sueldos aproximados de 2026 para
//  un perfil de Grado Básico de Informática y Comunicaciones (SMI ≈ 16.600 € brutos/año a jornada completa).
//  Requisitos: «cv» = lo busca en tu CV escrito (apartados «donde»); «curso» = certificado del Centro de formación.
//  «obligatorio» se tiene que cumplir todo; «valora» = lo que tienen los otros candidatos. Si hay muchos candidatos
//  («competencia»), necesitas al menos ese número de «valora» para ganarles.
const TITULO_INF = /(informatica|comunicaciones|microinformatic|sistemas|redes)/;
export const EMPRESAS = [
  { id: 'pcestrecho', nombre: 'PC Estrecho', lugar: 'La Línea', icono: 'wrench', x: 71, y: 19, nivel: 'Fácil · poco sueldo',
    hace: 'Repara ordenadores y móviles.', busca: 'Técnico/a de reparación en prácticas', sueldo: 'Beca de 450 €/mes', sueldoMes: 450,
    contrato: 'Prácticas no laborales · 4 meses · 25 h/semana', candidatos: 12, clave: /estrecho/, clavePuesto: /(tecnic|reparacion|practicas)/,
    obligatorio: [
      { t: 'Título Básico de Informática y Comunicaciones', tipo: 'cv', donde: ['cv_formacion'], re: TITULO_INF, motivo: 'Tu formación no dice de qué es tu título. Escribe «Informática y Comunicaciones» en Formación.' },
      { t: 'Montar o reparar equipos', tipo: 'cv', donde: ['cv_tecnicas', 'cv_informatica', 'cv_perfil', 'cv_experiencia'], re: /(mont|repar|ordenador|equipo|hardware|component|movil|portatil)/, motivo: 'Necesitamos montaje o reparación de equipos y no lo vemos en tus Competencias técnicas.' }],
    valora: [{ t: 'Curso de PRL', tipo: 'curso', id: 'prl' }] },
  { id: 'barriosoft', nombre: 'Los Barrios Oficina', lugar: 'Los Barrios', icono: 'monitor', x: 80, y: 61, nivel: 'Fácil · media jornada',
    hace: 'Vende y configura equipos para oficinas.', busca: 'Dependiente/a de tienda de informática', sueldo: '8.400 € brutos/año (600 €/mes)', sueldoMes: 600,
    contrato: 'Temporal 6 meses · media jornada (20 h, tardes)', candidatos: 23, clave: /barrios/, clavePuesto: /(tienda|dependient|ayudante|vendedor)/,
    obligatorio: [
      { t: 'Ofimática (Word, Excel)', tipo: 'cv', donde: ['cv_informatica', 'cv_tecnicas'], re: /(word|excel|ofimatica|office|hoja(s)? de calculo|\bcalc\b|writer|libreoffice|google docs|documentos)/, motivo: 'Buscamos a alguien con ofimática (Word, Excel) y no aparece en tu apartado de Informática.' },
      { t: 'Trato con clientes', tipo: 'cv', donde: ['cv_personales', 'cv_perfil', 'cv_experiencia'], re: /(client|atencion|atender|trato|amable|comunica|simpat|public)/, motivo: 'En una tienda se atiende al público: no vemos trato con clientes en tus Competencias personales.' }],
    valora: [{ t: 'Inglés B1', tipo: 'curso', id: 'ingles' }] },
  { id: 'cafe', nombre: 'Café Puerto Europa', lugar: 'Algeciras', icono: 'coffee', x: 43, y: 89, nivel: 'Rápido · no es de lo tuyo',
    hace: 'Cafetería del puerto, abierta de 6:00 a 22:00.', busca: 'Camarero/a de barra', sueldo: '16.600 € brutos/año (convenio de hostelería)', sueldoMes: 1185,
    contrato: 'Temporal 3 meses · 40 h · turnos y fines de semana', candidatos: 58, competencia: 1, clave: /(cafe|puerto europa)/, clavePuesto: /(camarer|barra|cafeteria|hosteleria)/,
    obligatorio: [{ t: 'Carnet de manipulador de alimentos', tipo: 'curso', id: 'manipulador' },
      { t: 'Trato con clientes', tipo: 'cv', donde: ['cv_personales', 'cv_perfil', 'cv_experiencia'], re: /(client|atencion|atender|trato|amable|comunica|simpat|public)/, motivo: 'Aquí todo el día se atiende a clientes y no lo vemos en tu CV.' }],
    valora: [{ t: 'Inglés B1 (turistas)', tipo: 'curso', id: 'ingles' }, { t: 'Atención al cliente', tipo: 'curso', id: 'atencion' }] },
  { id: 'redsur', nombre: 'RedSur Cableados', lugar: 'Algeciras', icono: 'network', x: 18, y: 22, nivel: 'Buen sueldo · pide formación',
    hace: 'Instala redes y wifi en oficinas y comercios.', busca: 'Ayudante de instalador/a de redes', sueldo: '18.200 € brutos/año (1.300 €/mes × 14)', sueldoMes: 1300,
    contrato: 'Temporal 1 año, posible indefinido · 40 h', candidatos: 37, clave: /red ?sur/, clavePuesto: /(instalacion|instalador|redes|ayudante)/,
    obligatorio: [{ t: 'Curso de PRL (20 h)', tipo: 'curso', id: 'prl', motivo: 'Para subir a techos y tocar instalaciones es obligatorio el curso de PRL de 20 h. Sácalo en el Centro de formación.' },
      { t: 'Curso de cableado y redes', tipo: 'curso', id: 'redes' },
      { t: 'Cableado y redes en tu CV', tipo: 'cv', donde: ['cv_tecnicas', 'cv_informatica', 'cv_perfil', 'cv_experiencia'], re: /(\bred(es)?\b|cable|wifi|router|switch|fibra|rj ?45)/, motivo: 'Buscamos a alguien que sepa de cableado y redes. No lo vemos en tus Competencias técnicas.' }],
    valora: [{ t: 'Carnet de conducir B', tipo: 'cv', donde: ['cv_contacto', 'cv_perfil', 'cv_tecnicas', 'cv_personales', 'cv_formacion'], re: /(carnet|permiso) (de conducir|b\b)|carnet b/ }] },
  { id: 'bahia', nombre: 'Bahía Atención Digital', lugar: 'San Roque', icono: 'message-circle', x: 29, y: 67, nivel: 'Indefinido · mucha competencia',
    hace: 'Atiende a clientes de una tienda online por teléfono y chat.', busca: 'Agente de atención al cliente', sueldo: '17.400 € brutos/año', sueldoMes: 1243,
    contrato: 'Indefinido · 40 h · turnos rotativos', candidatos: 96, competencia: 1, clave: /bahia/, clavePuesto: /(atencion|cliente|agente)/,
    obligatorio: [{ t: 'Inglés B1 (certificado)', tipo: 'curso', id: 'ingles', motivo: 'Atendemos a turistas: pedimos inglés B1 con certificado. En tu CV no está. Puedes sacarlo en el Centro de formación.' },
      { t: 'Trato con clientes', tipo: 'cv', donde: ['cv_personales', 'cv_perfil', 'cv_experiencia'], re: /(client|atencion|atender|trato|amable|comunica|escuch|pacien|empat|simpat)/, motivo: 'Aquí atendemos a clientes: no vemos trato con clientes en tus Competencias personales.' }],
    valora: [{ t: 'Curso de atención al cliente', tipo: 'curso', id: 'atencion' }, { t: 'Experiencia atendiendo al público', tipo: 'cv', donde: ['cv_experiencia'], re: /(atend|client|public|tienda|venta|bar\b|camarer)/ }] },
  { id: 'algetel', nombre: 'Algeciras Telecom', lugar: 'Algeciras', icono: 'server', x: 88, y: 84, nivel: 'Mejor futuro · sigues estudiando',
    hace: 'Mantiene los ordenadores y la red de empresas del puerto.', busca: 'Técnico/a de soporte con contrato de formación', sueldo: '14.200 € brutos/año (65 % de jornada) mientras estudias', sueldoMes: 1014,
    contrato: 'Formación en alternancia · 2 años · 26 h', candidatos: 44, clave: /(algeciras telecom|telecom)/, clavePuesto: /(soporte|tecnic|formacion)/,
    obligatorio: [{ t: 'Estar matriculado/a en Grado Medio (SMR)', tipo: 'curso', id: 'gm', motivo: 'Es un contrato de formación: tienes que estar estudiando un Grado Medio. Infórmate del acceso en el Centro de formación.' },
      { t: 'Curso de PRL (20 h)', tipo: 'curso', id: 'prl' }],
    valora: [{ t: 'Inglés B1', tipo: 'curso', id: 'ingles' }, { t: 'Curso de cableado y redes', tipo: 'curso', id: 'redes' }] },
  { id: 'tarifa', nombre: 'Tarifa Ingeniería', lugar: 'Tarifa', icono: 'drafting-compass', x: 61, y: 80, imposible: true, nivel: 'Muy bien pagado · fuera de tu nivel',
    hace: 'Diseña parques eólicos.', busca: 'Ingeniero/a con 5 años de experiencia', sueldo: '36.000 € brutos/año', sueldoMes: 2570,
    contrato: 'Indefinido · 40 h', candidatos: 210, clave: /tarifa/, clavePuesto: /(ingenier)/,
    obligatorio: [{ t: 'Grado universitario en Ingeniería', tipo: 'imposible' }, { t: '5 años de experiencia', tipo: 'imposible' }, { t: 'Inglés C1', tipo: 'imposible' }], valora: [],
    sinPide: 'Esta oferta pide un título de ingeniería, 5 años de experiencia e inglés C1. Hoy no llegas: busca ofertas para tu nivel o sigue formándote.' },
];
export const EMPRESA_OK = '¡Te llaman para una entrevista! Tu CV y tu carta encajan con lo que buscamos.';
export const COMPETENCIA = (e, faltan) => `Cumples lo mínimo, pero hay ${e.candidatos} candidatos y los que pasan tenían además: ${faltan.join(' o ')}. Fórmate y vuelve a intentarlo.`;

// ---- E2 · Centro de formación (SEPE): cursos cortos. Cada uno: preguntas tipo test (hay que acertarlas todas)
//  y un texto corto escrito por el alumno. Al terminar, se añade a su CV y abre mejores ofertas.
export const CURSOS = [
  { id: 'prl', titulo: 'Prevención de Riesgos Laborales (PRL)', horas: '20 h · gratis (SEPE)', icono: 'shield-check', cv: 'Curso de Prevención de Riesgos Laborales (20 h)',
    preguntas: [{ p: '¿Quién tiene que darte los EPI (gafas, guantes…)?', o: ['La empresa, gratis', 'Tú, con tu dinero', 'Nadie, son opcionales'], ok: 0 },
      { p: 'Una señal redonda y azul es de…', o: ['Obligación', 'Prohibición', 'Advertencia'], ok: 0 },
      { p: 'Antes de abrir un equipo eléctrico…', o: ['Lo desconecto de la corriente', 'Lo toco con cuidado', 'Lo abro enchufado para probarlo'], ok: 0 }],
    texto: { titulo: '¿Qué es lo más importante que has aprendido?', min: 60, palabras: 10 } },
  { id: 'redes', titulo: 'Cableado estructurado y redes', horas: '30 h · 90 €', icono: 'network', cv: 'Curso de cableado estructurado y redes (30 h)',
    preguntas: [{ p: 'El conector del cable de red se llama…', o: ['RJ45', 'USB-C', 'HDMI'], ok: 0 },
      { p: '¿Qué aparato reparte la red entre los ordenadores de una oficina?', o: ['Un switch', 'Una impresora', 'Un monitor'], ok: 0 },
      { p: '¿Qué cable es mejor para una red rápida?', o: ['Categoría 6', 'Cable de teléfono', 'Un alargador'], ok: 0 }],
    texto: { titulo: 'Explica con tus palabras para qué sirve un switch o un router.', min: 60, palabras: 10, pide: [{ chip: 'Switch o router', msg: 'Habla del switch o del router.', re: /(switch|router)/ }] } },
  { id: 'ingles', titulo: 'Inglés B1 (examen oficial)', horas: '60 h · examen 120 €', icono: 'message-circle', cv: 'Inglés B1 (certificado)',
    preguntas: [{ p: '«I ___ in a computer shop.»', o: ['work', 'works', 'working'], ok: 0 },
      { p: '«Can I help you?» significa…', o: ['¿Puedo ayudarle?', '¿Me ayuda?', '¿Quién es usted?'], ok: 0 },
      { p: '«I have worked here ___ two years.»', o: ['for', 'since', 'during'], ok: 0 }],
    texto: { titulo: 'Write 2 sentences in English about you and the job you want.', min: 60, palabras: 12, pide: [{ chip: 'En inglés', msg: 'Write it in English (I am…, I like…, I want…).', re: /\b(i am|i'm|my name|i like|i want|i study|i work|i have|i can)\b/ }] } },
  { id: 'atencion', titulo: 'Atención al cliente', horas: '20 h · gratis (SEPE)', icono: 'users', cv: 'Curso de atención al cliente (20 h)',
    preguntas: [{ p: 'Un cliente llama enfadado. ¿Qué haces?', o: ['Escucho, me disculpo y busco una solución', 'Le cuelgo', 'Le digo que no es mi culpa'], ok: 0 },
      { p: 'Al coger el teléfono en el trabajo dices…', o: ['Saludo, el nombre de la empresa y mi nombre', '¿Sí?', '¿Qué quiere?'], ok: 0 },
      { p: 'Si no sabes la respuesta…', o: ['Lo consulto y le llamo después', 'Me lo invento', 'Le digo que no se puede'], ok: 0 }],
    texto: { titulo: 'Escribe cómo atenderías a un cliente que llama con un problema.', min: 70, palabras: 12 } },
  { id: 'manipulador', titulo: 'Carnet de manipulador de alimentos', horas: '10 h · 25 €', icono: 'coffee', cv: 'Carnet de manipulador de alimentos',
    preguntas: [{ p: 'Antes de tocar comida…', o: ['Me lavo las manos', 'Me pongo perfume', 'Nada, si tengo prisa'], ok: 0 },
      { p: '¿Dónde se guarda la carne cruda?', o: ['En la nevera, tapada y abajo', 'Encima de la barra', 'Junto a la comida ya hecha'], ok: 0 },
      { p: 'Si estás malo del estómago…', o: ['Aviso y no toco comida', 'Trabajo igual', 'Me lavo las manos y ya está'], ok: 0 }],
    texto: { titulo: '¿Por qué es importante la higiene cuando trabajas con comida?', min: 60, palabras: 10 } },
  { id: 'gm', titulo: 'Acceso a FP de Grado Medio (Sistemas Microinformáticos y Redes)', horas: '2 cursos · gratis (pública)', icono: 'graduation-cap', cv: 'Matriculado/a en FP de Grado Medio: Sistemas Microinformáticos y Redes',
    preguntas: [{ p: 'Con el Título Profesional Básico puedes…', o: ['Entrar directamente en un Grado Medio', 'Ir solo a la universidad', 'No puedes seguir estudiando'], ok: 0 },
      { p: '¿Cuántos cursos dura un Grado Medio?', o: ['2 cursos', '5 cursos', '1 mes'], ok: 0 },
      { p: '¿Qué Grado Medio sigue a tu ciclo de informática?', o: ['Sistemas Microinformáticos y Redes', 'Enfermería', 'Peluquería'], ok: 0 }],
    texto: { titulo: '¿Por qué quieres seguir estudiando y en qué te gustaría trabajar después?', min: 80, palabras: 14, pide: [{ chip: 'Por qué', msg: 'Explica por qué («porque…»).', re: /(porque|ya que|me gustaria|quiero|para)/ }] } },
];
export const CENTRO = { nombre: 'Centro de formación', sub: 'SEPE · cursos y certificados', intro: 'Sácate cursos y certificados para optar a ofertas mejor pagadas o con muchos candidatos. Cada curso: 3 preguntas y un texto corto.' };

// ---- E3 · Mi primer día: posición de los 6 peligros del JSON en el taller (en %) y objetos que están BIEN (señuelos)
export const PELIGROS_POS = { p1: [11, 63], p2: [31, 79], p3: [50, 52], p4: [85, 28], p5: [66, 74], p6: [36, 27] };
export const PELIGROS_ICONO = { p1: 'cable', p2: 'plug', p3: 'box', p4: 'flame', p5: 'monitor', p6: 'zap' };
export const SENUELOS = [
  { id: 's1', texto: 'Botiquín colgado en la pared, a la vista', x: 8, y: 13, icono: 'life-buoy' },
  { id: 's2', texto: 'Papelera vacía en su sitio', x: 78.5, y: 90, icono: 'trash' },
  { id: 's3', texto: 'Estantería con las herramientas ordenadas', x: 92, y: 62, icono: 'toolbox' },
];
export const SENUELO_MSG = 'Esto está bien. No es un peligro.';
export const PISTAS_PELIGRO = { riesgo: 'Revisa el tipo de riesgo.', senal: 'Mira el cartel de las señales.', medida: 'Piensa qué lo soluciona.', colectiva: 'La protección colectiva protege a TODOS a la vez y la pone la empresa (en la instalación o el local).', epi: 'El EPI lo lleva puesto UNA persona. Si el peligro no se toca con el cuerpo, puede que no haga falta EPI.' };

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
  E1: ['Escribe tu CV completo en el ordenador (todos los apartados).', 'Escribe el correo con el que lo enviarías a una empresa.', 'Envía el CV y el correo desde el buzón.'],
  E2: ['Consigue una entrevista: elige una oferta, escribe tu carta y, si te piden más, fórmate.', 'Apunta en tu libreta 3 empresas reales: qué hacen, dónde están y su web.', 'Elige una y explica en qué departamento trabajarías y por qué.'],
  E3: [null, 'De cada uno elige el riesgo, la señal y la medida, y explica qué puede pasar.'],
  E4: [null, null, 'Escribe tu informe al jefe de turno (cuadrante y factura).'],
};

// ---- Textos generales del juego
export const TEXTOS = {
  guardian: 'Llama al guardián (tu profesor) y enséñale lo que has hecho. Solo él abre la puerta.',
  esperando: 'Esperando al guardián…',
  casa: 'En casa puedes jugar y escribir, pero la puerta solo la abre tu profesor en clase.',
  enCasa: 'Ahora no es hora de clase: en casa no se abre ninguna puerta. Tu avance está guardado: sigue mejorando tus textos y llama al guardián en clase.',
  pegar: 'Aquí no se puede pegar. Escríbelo tú con tus palabras.',
  sospecha: 'Escribe con tus palabras. Tu profesor verá un aviso si el texto parece no escrito aquí.',
  fin: '¡Has llegado a tu meta: tienes tu propia empresa! Enhorabuena.',
};

// ---- Dónde está cada cosa en cada sala (en %, x de izquierda a derecha, y de arriba abajo) e icono.
// «puerta» es la salida de la escena. Los ids de los objetos son los del JSON.
export const SALAS = {
  E1: { suelo: '#eed9b9', pared: '#cfd6df', arte: true, inicio: [50, 74], cosas: {
    ordenador: [13.5, 39, 'laptop', 'Ordenador'], corcho: [24, 12, 'sticky-note', 'Corcho'], movil: [84, 72, 'smartphone', 'Móvil'], cajon: [28, 41, 'archive', 'Cajón'],
    buzon: [66, 14, 'mail', 'Buzón'], puerta: [84, 17, 'door-closed', 'Puerta'] } },
  E2: { suelo: '#dcebd5', pared: '#c4d3bd', arte: true, inicio: [50, 48], cosas: {
    oficina_empleo: [36.5, 31, 'landmark', 'Oficina de empleo'], tablon: [9, 58, 'clipboard-list', 'Tablón'], kiosco: [59, 35, 'newspaper', 'Kiosco'], farola: [57, 60, 'lamp', 'Farola'],
    mesa: [44, 58, 'notebook-pen', 'Mi libreta'], academia: [12, 86, 'graduation-cap', 'Centro de formación'], puerta: [93, 48, 'signpost', 'Salida'] } },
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

// ===================================================================================================
//  TRABAJO ESCRITO OBLIGATORIO (añadido el 03/12 a petición de Pablo: «el CV tendrán que completarlo
//  entero si quieren avanzar y así con todo»). Cada texto tiene mínimos de letras y palabras, cosas que
//  tiene que decir («pide») y un control de calidad (nada de teclear al azar, repetir o copiar el ejemplo).
//  Las expresiones se comparan en minúsculas y SIN tildes. Cambia los números o los textos con libertad.
// ===================================================================================================
const SALUDO = /\b(hola|buen[oa]s|estimad[oa]s?|querid[oa]s?)\b/;
const DESPEDIDA = /\b(saludos?|atentamente|gracias|un abrazo|hasta pronto|cordialmente|un cordial)\b/;
const PORQUE = /\b(porque|ya que|me gustaria|me interesa|me encanta|me gusta|motiv|creo que|puesto que|pues)\b/;
// Cuenta elementos de una lista escrita con comas, puntos y coma, saltos de línea o «y».
export const contarItems = (t) => String(t || '').split(/[,;\n•·]|\s+y\s+|\s+e\s+|\s+-\s+/).map((x) => x.trim()).filter((x) => x.replace(/[^a-zA-ZñÑáéíóúÁÉÍÓÚüÜ]/g, '').length >= 3).length;

// ---- E1 · El CV completo, escrito por el alumno (datos inventados: nunca los suyos de verdad)
// «pagina»: en qué pantalla del editor sale. «linea»: campo de una línea.
export const CV_AVISO = 'Inventa el teléfono y el correo: no pongas los tuyos de verdad. Tu nombre sí puedes ponerlo.';
export const CV_CAMPOS = [
  { id: 'cv_nombre', pagina: 0, titulo: 'Nombre y apellidos', icono: 'user-round', linea: true, min: 6, palabras: 2, pista: 'Nombre y dos apellidos.', ejemplo: 'Lucía Romero Gil' },
  { id: 'cv_contacto', pagina: 0, titulo: 'Contacto: teléfono, correo y ciudad', icono: 'phone', filas: 2, min: 25, palabras: 3, pista: 'Inventados. De dirección, solo la ciudad.', ejemplo: '600 123 456 · lucia.romero@correo.es · Algeciras',
    pide: [
      { chip: 'Teléfono', msg: 'Falta un teléfono (9 cifras, inventado).', fn: (t) => t.replace(/\D/g, '').length >= 9 },
      { chip: 'Correo', msg: 'Falta un correo (nombre@correo.es, inventado).', re: /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/ },
      { chip: 'Correo serio', msg: 'Tu correo no parece serio. Usa tu nombre y apellido.', no: /(guap|crack|loc[oa]|sexy|kiss|xx|69|420|lol|chul|malot|princes|bebe|pibon|fiest|killer|gamer|king|queen)[^@\s]*@/ },
      { chip: 'Ciudad', msg: 'Falta la ciudad.', fn: (t) => /[a-zñ]{4,}/.test(t.replace(/[a-z0-9._-]+@[a-z0-9.-]+/g, '').replace(/telefono|correo|movil|email|ciudad/g, '')) },
      { chip: 'Sin dirección', msg: 'No pongas tu dirección completa (calle, número, piso). Basta con la ciudad.', no: /\b(calle|c\/|avda|avenida|plaza|piso|portal|bloque|escalera|urbanizacion|barriada|n[ºo°]\.?\s*\d+)\b/ },
    ] },
  { id: 'cv_perfil', noCopiar: true, pagina: 1, titulo: 'Perfil profesional', icono: 'circle-user', min: 120, palabras: 20, pista: '2 o 3 frases: cómo eres, qué sabes hacer y qué trabajo buscas.',
    ejemplo: 'Soy una persona responsable y con ganas de aprender. Sé montar y reparar ordenadores. Busco mi primer empleo como ayudante técnico.',
    pide: [{ chip: 'Qué trabajo buscas', msg: 'Di qué trabajo buscas (por ejemplo: «busco trabajo de…»).', re: /\b(busco|quiero|me gustaria|me interesa|objetivo|trabajar|trabajo de|empleo|puesto)\b/ },
      { chip: 'Qué sabes hacer', msg: 'Di qué sabes hacer.', re: /\b(se |sabes|domino|manejo|puedo|tengo experiencia|conocimientos|capaz|aprend|formad)/ }] },
  { id: 'cv_formacion', pagina: 2, titulo: 'Formación', icono: 'graduation-cap', min: 60, palabras: 10, pista: 'Tu título, el centro y los años.', ejemplo: 'Título Profesional Básico en Informática y Comunicaciones. IES de mi ciudad. 2024 - 2026.',
    pide: [{ chip: 'Título', msg: 'Pon tu título (por ejemplo: Título Profesional Básico…).', re: /(grado basico|profesional basico|cfgb|formacion profesional|\bfp\b|ciclo|\beso\b|bachiller|titulo|graduado)/ },
      { chip: 'Centro', msg: 'Pon el centro donde estudias (IES, colegio…).', re: /\b(ies|instituto|colegio|centro|escuela|academia|cep)/ },
      { chip: 'Años', msg: 'Pon los años (por ejemplo: 2024 - 2026).', re: /\b(19|20)\d{2}\b/ }] },
  { id: 'cv_experiencia', noCopiar: true, pagina: 3, titulo: 'Experiencia o prácticas', icono: 'briefcase', min: 80, palabras: 14, pista: 'Prácticas, voluntariado o ayuda en un negocio familiar. Dónde, cuándo y qué hacías. Solo la verdad.',
    ejemplo: 'Prácticas en una tienda de informática (2026, 3 semanas). Ayudaba a montar equipos y a atender a los clientes.',
    pide: [{ chip: 'Dónde', msg: 'Di dónde fue (empresa, tienda, taller, club, familia…).', re: /(practicas|empresa|tienda|taller|negocio|voluntari|club|asociacion|familia|bar\b|oficina|instituto|clase|casa)/ },
      { chip: 'Cuándo', msg: 'Di cuándo o cuánto tiempo (año, meses, semanas, verano…).', re: /(\b(19|20)\d{2}\b|\bmes|semana|\bhoras?\b|verano|curso|\bano|navidad|fines de semana)/ },
      { chip: 'Qué hacías', msg: 'Di qué tareas hacías (ayudaba, reparaba, atendía…).', re: /(ayud|repar|mont|atend|instal|organiz|limpi|vend|configur|revis|cuid|entren|prepar|repon|ordena|gestion|hice|hacia|realic|aprend|cobr|coloc|carg|arregl)/ }] },
  { id: 'cv_tecnicas', pagina: 4, titulo: 'Competencias técnicas', icono: 'wrench', min: 50, palabras: 7, items: 3, pista: 'Lo que sabes hacer de tu oficio. Al menos 3, separadas por comas.', ejemplo: 'Montaje de equipos, cableado de redes, instalación de sistemas operativos' },
  { id: 'cv_personales', pagina: 4, titulo: 'Competencias personales', icono: 'users', min: 35, palabras: 5, items: 3, pista: 'Cómo eres trabajando. Al menos 3, separadas por comas.', ejemplo: 'Puntual, trabajo en equipo, trato amable con los clientes',
    pide: [{ chip: 'Sin exagerar', msg: '«Experto en todo» no se lo cree nadie. Pon cosas concretas.', no: /experto en todo|lo se todo|el mejor/ }] },
  { id: 'cv_idiomas', pagina: 5, titulo: 'Idiomas', icono: 'message-circle', min: 20, palabras: 4, pista: 'Cada idioma con su nivel.', ejemplo: 'Español: lengua materna. Inglés: nivel básico (A2).',
    pide: [{ chip: 'Idioma', msg: 'Escribe qué idiomas hablas.', re: /(espanol|castellano|ingles|frances|arabe|aleman|portugues|italiano|chino|rumano|darija|amazigh|ucraniano|ruso)/ },
      { chip: 'Nivel', msg: 'Pon el nivel de cada idioma (básico, intermedio, nativo, A2…).', re: /(basico|intermedio|avanzado|\balto\b|\bmedio\b|nativo|materna|bilingue|\b[abc][12]\b)/ }] },
  { id: 'cv_informatica', pagina: 5, titulo: 'Informática', icono: 'monitor', min: 30, palabras: 5, items: 3, pista: 'Programas y herramientas que sabes usar. Al menos 3.', ejemplo: 'Word, Excel, correo electrónico, Windows' },
];
export const CV_FOTO = { id: 'foto', pagina: 0, titulo: 'Foto o avatar', opciones: CV_BLOQUES.find((b) => b.id === 'foto').opciones };
export const CV_PAGINAS = ['Datos', 'Perfil', 'Formación', 'Experiencia', 'Competencias', 'Idiomas e informática'];

// ---- E1 · El correo de candidatura (el del JSON, ahora revisado de verdad)
export const REGLA_CORREO = { titulo: 'Correo de candidatura', min: 150, palabras: 25, maxLineas: 6, maxCaracteres: 700,
  pide: [{ chip: 'Saludo', msg: 'Empieza saludando («Hola», «Buenos días»).', re: SALUDO },
    { chip: 'Quién eres', msg: 'Di quién eres («Me llamo…», «Soy…»).', re: /\b(soy|me llamo|mi nombre)\b/ },
    { chip: 'Qué puesto', msg: 'Di qué puesto quieres («el puesto de…», «la oferta de…»).', re: /\b(puesto|oferta|vacante|empleo|trabajo de|trabajar como|plaza)\b/ },
    { chip: 'Por qué', msg: 'Di por qué te interesa («porque…», «me gustaría…»).', re: PORQUE },
    { chip: 'Despedida', msg: 'Termina despidiéndote («Un saludo», «Gracias»).', re: DESPEDIDA }] };

// ---- E2 · Carta de presentación para la empresa elegida del mapa (nueva: se escribe al enviar el CV)
export const REGLA_CARTA = { titulo: 'Carta de presentación', min: 220, palabras: 40,
  pide: [{ chip: 'Saludo', msg: 'Empieza saludando.', re: SALUDO },
    { chip: 'Nombra la empresa', msg: 'Nombra a la empresa a la que escribes (su nombre).', fn: (t, c) => !c?.empresa || c.empresa.clave.test(t) },
    { chip: 'El puesto', msg: 'Di a qué puesto te presentas.', fn: (t, c) => /\b(puesto|oferta|vacante|plaza)\b/.test(t) || (!!c?.empresa && c.empresa.clavePuesto.test(t)) },
    { chip: 'Qué sabes hacer', msg: 'Di qué sabes hacer que les sirva (mira lo que piden).', re: /\b(se |sabes|domino|manejo|puedo|tengo|he hecho|he trabajado|conocimientos|capaz|aprend|practicas)/ },
    { chip: 'Por qué tú', msg: 'Di por qué quieres trabajar allí.', re: PORQUE },
    { chip: 'Despedida', msg: 'Termina despidiéndote.', re: DESPEDIDA }] };

// ---- E2 · Libreta: 3 empresas REALES en fichas (nombre, dónde, web, qué hace) + la elegida
export const LIBRETA = {
  nombre: { titulo: 'Nombre', linea: true, min: 3, palabras: 1, sinCalidad: true },
  lugar: { titulo: 'Dónde está', linea: true, min: 4, palabras: 1, sinCalidad: true, pista: 'Pueblo o ciudad' },
  web: { titulo: 'Web', linea: true, min: 6, palabras: 1, sinCalidad: true, pista: 'www…',
    pide: [{ chip: 'Web', msg: 'Escribe su web (por ejemplo: www.empresa.es).', re: /^\s*(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?\s*$/ }] },
  hace: { titulo: 'Qué hace (productos o servicios)', min: 50, palabras: 8, filas: 2 },
};
export const REGLA_ELECCION = { titulo: 'Empresa elegida, departamento y por qué', min: 120, palabras: 20,
  pide: [{ chip: 'Una de tus 3', msg: 'Escribe el nombre de una de tus 3 empresas.', fn: (t, c) => (c?.nombres || []).some((n) => n.length >= 3 && t.includes(n)) },
    { chip: 'Departamento', msg: 'Di en qué departamento trabajarías (técnico, montaje, atención al cliente, ventas, administración…).', re: /(tecnic|montaje|atencion|cliente|ventas|administracion|soporte|reparacion|almacen|redes|marketing|mantenimiento|instalacion|comercial)/ },
    { chip: 'Por qué', msg: 'Explica por qué («porque…»).', re: PORQUE }] };

// ---- E3 · Cada peligro: escribe qué le puede pasar a alguien
export const PELIGRO_TEXTO = { min: 40, palabras: 8, preg: '¿Qué le puede pasar a alguien? Escríbelo con tus palabras.',
  re: { p1: /(calambre|descarga|electrocut|electric|quema|muer|corriente)/, p2: /(incendio|fuego|quema|calient|cortocircuit|humo|chispa|explot)/, p3: /(caer|caida|cae\b|tropez|golpe|resbal|herid|torc|romp|hueso)/,
    p4: /(incendio|fuego|apagar|tarde|tiempo|no se puede|no llega|encontrar|coger|alcanzar|quema)/, p5: /(espalda|cuello|dolor|postura|vista|ojos|lesion|cansancio|fatiga|columna)/, p6: /(\bojo|vista|quema|chispa|particula|ceguera|cieg|herid|lesion|salta)/ },
  msg: 'Di qué daño puede hacer (por ejemplo: un calambre, una caída, una quemadura…).' };
// ---- E3 · D2: protección COLECTIVA (para todos, la pone la empresa) y EPI (individual, lo lleva el trabajador) en cada peligro.
export const PROTECCION = {
  colectiva: ['Diferencial y magnetotérmico en el cuadro eléctrico', 'Detector de humo y extintor señalizado', 'Pasillos marcados y sin obstáculos', 'Mesas, sillas y pantallas regulables para todos', 'Mampara de soldadura y extracción de humos'],
  epi: ['Guantes aislantes', 'Gafas de protección', 'Calzado de seguridad', 'Ninguno: aquí no hace falta EPI'],
  p1: { colectiva: 0, epi: 0 }, p2: { colectiva: 0, epi: 3 }, p3: { colectiva: 2, epi: 2 }, p4: { colectiva: 1, epi: 3 }, p5: { colectiva: 3, epi: 3 }, p6: { colectiva: 4, epi: 1 },
  pistas: { colectiva: 'La protección colectiva protege a TODOS a la vez y la pone la empresa (en la instalación o el local).', epi: 'El EPI lo lleva puesto UNA persona. Si el peligro no se toca con el cuerpo, puede que no haga falta EPI.' },
};
// ---- E3 · D3: ¿quién es responsable de evitar el peligro? (obligatorio en el parte)
export const RESPONSABLE = {
  preg: '¿Quién es responsable de evitar los peligros del taller?',
  opciones: [['empresa', 'Solo la empresa'], ['trabajador', 'Solo el trabajador'], ['ambos', 'Los dos: la empresa y el trabajador']], ok: 'ambos',
  mal: { empresa: 'La empresa tiene que dar protección y formación, pero el trabajador también tiene que cumplir las normas y usar los EPI.', trabajador: 'El trabajador cumple las normas, pero la empresa está obligada por ley a evaluar los riesgos, dar los EPI gratis y formar.' },
  regla: { titulo: '¿Por qué? Explica qué le toca a cada uno', min: 70, palabras: 14,
    pide: [{ chip: 'La empresa', msg: 'Di qué tiene que hacer la empresa (dar EPI, formar, arreglar…).', re: /(empresa|jefe|empresario)/ },
      { chip: 'El trabajador', msg: 'Di qué tiene que hacer el trabajador (usar los EPI, cumplir las normas, avisar…).', re: /(trabajador|empleado|yo |nosotros|cada uno|tecnico)/ },
      { chip: 'Por qué', msg: 'Explica el motivo («porque…», «para que…»).', re: /(porque|para que|para no|ya que|asi |si no)/ }] },
};
export const REGLA_MEJORA = { titulo: 'Tu mejora y su coste aproximado', min: 120, palabras: 20,
  pide: [{ chip: 'Qué mejorarías', msg: 'Di qué cosa del taller mejorarías.', re: /(cable|regleta|extintor|pasillo|caja|silla|pantalla|gafas|epi|senal|enchufe|sold|luz|orden|formacion|botiquin|guantes|alfombr|estanter|cartel|mesa)/ },
    { chip: 'Coste en €', msg: 'Pon cuánto costaría, con número y euros (por ejemplo: 40 €).', re: /\d+([.,]\d+)?\s*(€|euros?)/ },
    { chip: 'Por qué ayuda', msg: 'Explica por qué hace el taller más seguro («así…», «porque…», «evita…»).', re: /(porque|para que|para no|asi |evita|ya que|reduce|protege|seguro)/ }] };

// ---- E4 · Informe al jefe de turno (nuevo: explica tu cuadrante y la factura)
export const REGLA_INF_CUADRANTE = { titulo: 'Cómo has hecho el cuadrante', min: 90, palabras: 16,
  pide: [{ chip: 'Ana y el miércoles', msg: 'Explica qué has hecho con Ana el miércoles.', fn: (t) => /\bana\b/.test(t) && /miercoles/.test(t) },
    { chip: 'Las tardes', msg: 'Explica cuántas personas pones por la tarde.', re: /(tarde)/ },
    { chip: 'Máximo de turnos', msg: 'Explica cómo has repartido los turnos (nadie más de 5).', re: /(turno|5|cinco|maximo|reparti)/ }] };
export const REGLA_INF_FACTURA = { titulo: 'Qué estaba mal en la factura', min: 70, palabras: 12,
  pide: [{ chip: 'Qué línea', msg: 'Di qué línea estaba mal.', re: /\biva\b/ },
    { chip: 'Cómo se calcula', msg: 'Explica la cuenta (21 % de la base imponible).', re: /(21|base|porcentaje|por ciento|%)/ },
    { chip: 'Total correcto', msg: 'Escribe el total correcto con sus céntimos.', re: /279[,.]51/ }] };

// ---- E5 · Lo que pide el inversor, además de lo de arriba (INVERSOR): mínimos y apartados
export const INV_REGLAS = {
  producto: { min: 100, palabras: 18, pide: [{ chip: 'Qué ofreces', msg: 'Di qué producto o servicio ofreces.', re: /(ofrece|vend|repar|instal|servicio|producto|app|aplicacion|tienda|hacemos|creamos|disen)/ },
    { chip: 'De qué empresa nace', msg: 'Dime de qué empresa nace (por ejemplo: «nace de PC Estrecho»).', re: /(nace|viene|sale|surge|de la empresa|spin)/ }] },
  ventajas: { min: 140, palabras: 24, plantilla: 'Ventaja 1: \nVentaja 2: \nInconveniente 1: \nInconveniente 2: ',
    pide: ['ventaja 1', 'ventaja 2', 'inconveniente 1', 'inconveniente 2'].map((k) => ({ chip: k[0].toUpperCase() + k.slice(1), msg: `Completa «${k[0].toUpperCase() + k.slice(1)}» con al menos 4 palabras.`, re: new RegExp(k.replace(' ', '\\s*') + '\\s*:?\\s*[a-zñ]+\\S*(\\s+\\S+){3,}') })) },
  organizacion: { min: 100, palabras: 16, pide: [{ chip: '3 departamentos', msg: 'Nombra al menos 3 departamentos.', fn: (t) => new Set(t.match(/(tecnic|ventas|administraci|atenci|montaje|marketing|direcci|soporte|compras|almac|reparaci|recursos humanos|contabil|diseno|instalaci)/g) || []).size >= 3 },
    { chip: 'Cómo se organiza', msg: 'Explica quién está arriba o en el centro y cómo se conectan.', re: /(arriba|debajo|centro|alrededor|jefe|direccion|director|conectad|manda)/ }] },
  tecnologia_ods: { min: 110, palabras: 18, pide: [{ chip: 'Tecnología', msg: 'Di qué tecnología usas (nube, app, web, sensores, impresión 3D, IA…).', re: /(nube|app|aplicacion|web|internet|sensor|impresi|3d|inteligencia|robot|software|plataforma|digital|solar|reciclaj|programa|ordenador|wifi|redes|datos|online)/ },
    { chip: 'ODS', msg: 'Di con qué ODS ayudas, con su número (por ejemplo: «ODS 12»).', re: /\bods\b|\b(1[0-7]|[1-9])\b|sostenib/ },
    { chip: 'Por qué', msg: 'Explica por qué ayuda o te hace más competitiva.', re: PORQUE } ] },
};

// ---- Introducción (2–3 pantallas antes del tutorial; se ve una vez por alumno)
export const INTRO = {
  titulo: 'Rumbo al empleo',
  historia: 'Acabas de terminar tus estudios. Tu misión: conseguir trabajo y, al final, crear tu propia empresa.',
  escenas: [['bed-double', 'Tu CV', 'jueves 3'], ['map', 'Busca empleo', 'jueves 3'], ['hard-hat', 'Primer día', 'jueves 3'], ['calendar', 'Tu equipo', 'jueves 3'], ['rocket', 'Tu empresa', 'viernes 4 y jueves 10'], ['presentation', 'Escaparate', 'viernes 11']],
  sesiones: 'Jueves 3: intro y escenas 1 a 4 · Viernes 4: tu empresa · Jueves 10: terminar la empresa y «Mi historia» · Viernes 11: escaparate y votación. Se guarda solo.',
  produces: [['id-card', 'Tu CV completo y tu correo'], ['mail', 'Una carta de presentación y 3 empresas reales'], ['hard-hat', 'Un informe de seguridad del taller'], ['calendar', 'Un cuadrante de turnos y una factura revisada'], ['rocket', 'Tu propia empresa (spin-off): producto, equipo, tecnología, seguridad y ODS'], ['presentation', '«Mi historia» con tu informe en PDF y tu empresa en el escaparate']],
  reglas: [['pen-line', 'Todo lo escribes tú. No se puede pegar.'], ['list-checks', 'La lista te dice qué falta. Sin terminarlo, no avanzas.'], ['shield-check', 'Cada puerta la abre el guardián (tu profesor) en clase.'], ['trophy', 'Se evalúa: tu primer día (E3), tu empresa (E5), «Mi historia» y el escaparate.']],
};

// ===================================================================================================
//  E5 · PLAN DE EMPRESA COMPLETO (ampliado el 03/12 a petición de Pablo: «esfuérzate en la última parte»).
//  Los 5 pasos del JSON (nombre_logo, producto, ventajas, organizacion, tecnologia_ods) siguen igual y se
//  mezclan con estos pasos nuevos. «tipo»: texto | json (paso del JSON) | competencia | tabla | eleccion |
//  tramites | costes | financiacion. El inversor pone pegas concretas («objecion») y hay que mejorarlas.
// ===================================================================================================
export const FORMAS = [
  { id: 'Autónomo/a', clave: /autonom/, pros: 'Trámites rápidos y baratos. Decides tú solo.', contras: 'Respondes con TODO tu dinero y tus cosas si hay deudas. Cuota mensual a la Seguridad Social (unos 80 € el primer año con tarifa plana).' },
  { id: 'Sociedad Limitada (SL)', clave: /(\bsl\b|limitada|sociedad)/, pros: 'Solo arriesgas lo que pones en la empresa. Da más confianza a bancos y clientes.', contras: 'Más trámites y gastos (notario, registro, gestoría). Hay que llevar más papeles.' },
  { id: 'Cooperativa', clave: /cooperativ/, pros: 'Los socios trabajadores deciden juntos (1 persona, 1 voto). Hay ayudas especiales.', contras: 'Hacen falta al menos 2 socios y ponerse de acuerdo. Más reuniones y normas.' },
  { id: 'Comunidad de bienes', clave: /comunidad de bienes|\bcb\b/, pros: 'Fácil para 2 o más personas: un contrato entre socios.', contras: 'Los socios responden con su dinero personal. Cada uno paga su cuota de autónomo.' },
];
const TODAS = FORMAS.map((f) => f.id);
export const TRAMITES = [
  { id: 'censal', t: 'Alta censal en Hacienda (modelo 036 o 037)', formas: TODAS, pista: '¿Dónde avisas a Hacienda de que empiezas una actividad?' },
  { id: 'ss', t: 'Alta en la Seguridad Social (RETA, autónomos)', formas: TODAS, pista: '¿Quién te cubre si te pones enfermo? Tienes que darte de alta.' },
  { id: 'licencia', t: 'Licencia de apertura o declaración responsable en el Ayuntamiento', formas: TODAS, pista: '¿Quién te deja abrir un local en tu pueblo?' },
  { id: 'nombre', t: 'Certificado de que el nombre está libre (Registro Mercantil Central)', formas: ['Sociedad Limitada (SL)'], pista: 'Una SL no puede llamarse igual que otra.' },
  { id: 'notario', t: 'Escritura de constitución ante notario', formas: ['Sociedad Limitada (SL)', 'Cooperativa'], pista: 'Las sociedades se crean ante un notario.' },
  { id: 'regmer', t: 'Inscripción en el Registro Mercantil', formas: ['Sociedad Limitada (SL)'], pista: 'Las SL se inscriben en un registro.' },
  { id: 'regcoop', t: 'Inscripción en el Registro de Cooperativas (Junta de Andalucía)', formas: ['Cooperativa'], pista: 'Las cooperativas tienen su propio registro.' },
  { id: 'contrato', t: 'Contrato privado entre los socios', formas: ['Comunidad de bienes'], pista: 'Los comuneros firman un contrato entre ellos.' },
  { id: 'nif', t: 'NIF de la empresa', formas: ['Sociedad Limitada (SL)', 'Cooperativa', 'Comunidad de bienes'], pista: 'La empresa necesita su propio número fiscal.' },
  { id: 'x1', t: 'Pedir permiso al instituto', formas: [] },
  { id: 'x2', t: 'Registrar el logo en la ONU', formas: [] },
  { id: 'x3', t: 'Sacarte el carnet de camión', formas: [] },
  { id: 'x4', t: 'Pagar una fianza a la Policía', formas: [] },
];
export const FUENTES = [
  { id: 'ahorro', t: 'Ahorros propios', info: 'No pagas intereses, pero arriesgas tu dinero.', max: 15000, maxMsg: '¿De verdad tienes más de 15.000 € ahorrados a tu edad? Sé realista.' },
  { id: 'familia', t: 'Familia y amigos', info: 'Sin banco, pero hay que devolverlo y puede traer problemas.', max: 20000, maxMsg: 'Es mucho dinero para pedir a la familia. Sé realista.' },
  { id: 'micro', t: 'Microcrédito (por ejemplo MicroBank)', info: 'Préstamos pequeños (hasta unos 25.000 €) para emprender sin avales.', max: 25000, maxMsg: 'Un microcrédito no pasa de unos 25.000 €.' },
  { id: 'enisa', t: 'Préstamo ENISA Jóvenes Emprendedores', info: 'Préstamo público para jóvenes. Solo a sociedades (SL), no a autónomos.', soloSL: true, max: 75000, maxMsg: 'ENISA para jóvenes llega a unos 75.000 €.' },
  { id: 'subv', t: 'Subvención de la Junta para nuevos autónomos', info: 'No se devuelve, pero tarda meses en llegar y hay que cumplir requisitos.', max: 10000, maxMsg: 'Las ayudas al alta de autónomo son de unos pocos miles de euros.' },
  { id: 'socio', t: 'Un socio que pone dinero', info: 'Trae dinero, pero también decide y se queda parte de la empresa.' },
  { id: 'banco', t: 'Préstamo del banco', info: 'Hay que devolverlo con intereses y suelen pedir avales.' },
  { id: 'crowd', t: 'Crowdfunding (micromecenazgo)', info: 'Mucha gente pone poco dinero por internet a cambio de recompensas.', max: 20000, maxMsg: 'Es difícil conseguir tanto por crowdfunding empezando.' },
];
const PORQ = /\b(porque|ya que|asi|para|puesto que|como)\b/;
export const PLAN_E5 = [
  { id: 'idea', tipo: 'texto', etiqueta: 'Idea y problema que resuelve', icono: 'lightbulb', mueble: 'Pizarra con la idea', pista: '¿Qué problema tienen las personas o empresas? ¿Cómo lo resuelves tú?',
    regla: { min: 150, palabras: 25, pide: [{ chip: 'El problema', msg: 'Explica qué problema hay (qué les cuesta, qué les falta).', re: /(problema|necesidad|dificultad|falta|cuesta|no hay|no encuentran|necesitan|tardan|caro)/ },
      { chip: 'Cómo lo resuelves', msg: 'Explica cómo lo resuelve tu empresa.', re: /(solucion|resolver|resuelve|ayud|ofrec|facilit|arregl|evita|hacemos|vamos a)/ },
      { chip: 'A quién le pasa', msg: 'Di a quién le pasa ese problema.', re: /(personas|clientes|empresas|gente|mayores|jovenes|estudiantes|tiendas|familias|negocios|vecinos|autonomos)/ }] } },
  { id: 'cliente', tipo: 'texto', etiqueta: 'Cliente objetivo', icono: 'users', mueble: 'Sofá para clientes', pista: 'Describe a tu cliente: quién es, dónde está, qué necesita y cuánto puede pagar.',
    regla: { min: 130, palabras: 22, pide: [{ chip: 'Quién es', msg: 'Di quién es tu cliente (edad, si es empresa o particular…).', re: /(edad|anos|jovenes|mayores|empresas|autonomos|familias|estudiantes|tiendas|negocios|pymes|particulares|personas)/ },
      { chip: 'Dónde está', msg: 'Di dónde está tu cliente (ciudad, zona, por internet…).', re: /(algeciras|linea|san roque|barrios|tarifa|campo de gibraltar|zona|ciudad|barrio|provincia|cadiz|online|internet|pueblo|comarca)/ },
      { chip: 'Qué necesita', msg: 'Di qué necesita o qué valora tu cliente.', re: /(necesita|quiere|busca|preocupa|valora|prefiere|importa|le gusta)/ },
      { chip: 'Cuánto puede pagar', msg: 'Di cuánto puede o suele pagar (con €).', re: /(\d+\s*(€|euros?)|precio|pagar|gast|presupuesto|dinero)/ }] } },
  { id: 'producto', tipo: 'json' },
  { id: 'competencia', tipo: 'competencia', etiqueta: 'Competencia (al menos 2)', icono: 'search', mueble: 'Estantería de muestras', pista: 'Busca 2 empresas que ya hacen algo parecido (de verdad o en internet).',
    comp: { nombre: { min: 3, palabras: 1, sinCalidad: true }, texto: { min: 60, palabras: 10, pide: [{ chip: 'Qué hacen', msg: 'Di qué hacen o venden.', re: /(vend|hace|ofrec|repar|arregl|instal|tiene|cobra|servicio|producto|tienda|web)/ }] } },
    regla: { min: 110, palabras: 18, pide: [{ chip: 'Tu diferencia', msg: 'Explica en qué eres mejor o distinto que ellos.', re: /(mejor|diferen|mas barato|mas rapido|ventaja|a domicilio|calidad|precio|atencion|nosotros|en cambio|sin embargo|mientras)/ }] } },
  { id: 'precios', tipo: 'tabla', etiqueta: 'Productos o servicios y precios', icono: 'tag', mueble: 'Mostrador con precios', pista: 'Al menos 3 productos o servicios, cada uno con su precio en €.',
    tabla: { min: 3, cols: ['Producto o servicio', 'Precio (€)'], maxImporte: 5000, minImporte: 0.5, objMax: '¿Seguro? Ese precio no es realista para tu cliente.', objMin: 'Un precio tan bajo no te da para vivir.' },
    regla: { min: 90, palabras: 15, pide: [{ chip: 'Cómo has puesto los precios', msg: 'Explica cómo has decidido los precios (competencia, costes, lo que paga el cliente…).', re: /(competencia|barato|caro|coste|margen|ganar|cobrar|mercado|igual que|parecido|cliente|calcul)/ }] }, textoTitulo: '¿Cómo has decidido los precios?' },
  { id: 'nombre_logo', tipo: 'json', eslogan: { min: 12, palabras: 3, titulo: 'Eslogan (una frase corta)' } },
  { id: 'forma', tipo: 'eleccion', etiqueta: 'Forma jurídica', icono: 'scale', mueble: 'Archivador con papeles', opciones: FORMAS.map((f) => f.id), pista: 'Elige la forma de tu empresa y explica por qué, con sus ventajas e inconvenientes.',
    regla: { min: 160, palabras: 26, pide: [{ chip: 'Nombra la forma', msg: 'Nombra la forma jurídica que eliges.', fn: (t, c) => !c?.forma || c.forma.clave.test(t) },
      { chip: 'Responsabilidad', msg: 'Explica qué pasa con tu dinero si hay deudas (responsabilidad).', re: /(responsab|deuda|arriesg|patrimonio|mis cosas|mi dinero)/ },
      { chip: 'Dinero y cuotas', msg: 'Habla del dinero: cuota, capital, impuestos o gastos.', re: /(capital|cuota|impuesto|irpf|sociedades|gasto|coste|notari|\d+\s*(€|euros?))/ },
      { chip: 'Pros y contras', msg: 'Di al menos una ventaja y un inconveniente.', fn: (t) => /(ventaja|bueno|mejor|facil)/.test(t) && /(inconveniente|desventaja|malo|peor|pero|dificil)/.test(t) },
      { chip: 'Socios', msg: 'Una cooperativa o comunidad de bienes necesita socios: di quiénes serían.', fn: (t, c) => !c?.forma || !/cooperativ|comunidad/.test(c.forma.id.toLowerCase()) || /socio/.test(t) }] } },
  { id: 'tramites', tipo: 'tramites', etiqueta: 'Trámites para abrir', icono: 'clipboard-list', mueble: 'Licencia colgada en la pared', pista: 'Marca SOLO los trámites que necesita tu forma jurídica y explica en qué orden los harías.',
    regla: { min: 110, palabras: 18, pide: [{ chip: 'En qué orden', msg: 'Explica en qué orden los harías (primero, después, por último…).', re: /(primero|despues|luego|antes|al final|por ultimo|segundo|tercero)/ },
      { chip: 'Dónde se hace', msg: 'Di dónde se hace cada trámite (Hacienda, Seguridad Social, Ayuntamiento…).', fn: (t) => ['hacienda', 'seguridad social', 'ayuntamiento', 'notari', 'registro'].filter((k) => t.includes(k)).length >= 2 }] } },
  { id: 'inversion', tipo: 'tabla', etiqueta: 'Inversión inicial', icono: 'box', mueble: 'Equipos y herramientas', pista: 'Lo que tienes que comprar o pagar para empezar: al menos 5 cosas con su importe.',
    tabla: { min: 5, cols: ['Qué compras o pagas', 'Importe (€)'], maxImporte: 60000, minImporte: 1, objMax: 'Esa compra es carísima. ¿Seguro que la necesitas al empezar?', objMin: 'Pon un importe real.', totalMin: 500, totalMinMsg: 'Con menos de 500 € no arrancas: ¿has pensado en ordenador, web, licencia, fianza del local, material?', totalMax: 150000, totalMaxMsg: 'Es muchísimo para empezar. Empieza más pequeño.' },
    regla: { min: 70, palabras: 12, pide: [{ chip: 'Por qué', msg: 'Explica por qué esa compra es la más importante («porque…»).', re: PORQ }] }, textoTitulo: '¿Cuál es la compra más importante y por qué?' },
  { id: 'costes', tipo: 'costes', etiqueta: 'Costes mensuales y punto de equilibrio', icono: 'calendar', mueble: 'Calculadora y agenda', pista: 'Costes fijos (se pagan cada mes aunque no vendas) y lo que te cuesta cada venta. Luego calcula cuántas ventas necesitas al mes para no perder dinero.',
    tabla: { min: 3, cols: ['Coste fijo al mes', 'Importe (€)'], maxImporte: 10000, minImporte: 1, objMax: 'Ese coste mensual es muy alto. Revísalo.', objMin: 'Pon un importe real.', totalMin: 150, totalMinMsg: '¿Y la cuota de autónomos, el alquiler, la luz, internet, el teléfono? Tus costes fijos son muy bajos.' },
    formula: 'Ventas al mes = costes fijos ÷ (precio de venta − coste de cada venta)',
    regla: { min: 90, palabras: 15, pide: [{ chip: 'Tu número', msg: 'Escribe el número de ventas que te sale.', re: /\d/ }, { chip: 'Qué significa', msg: 'Explica qué significa (cuántas ventas o clientes necesitas al mes).', re: /(vender|venta|clientes|servicios|al mes|cada mes|perder|ganar)/ }] }, textoTitulo: 'Explica tu resultado: ¿es posible vender eso cada mes?' },
  { id: 'financiacion', tipo: 'financiacion', etiqueta: 'Financiación', icono: 'landmark', mueble: 'Caja fuerte', pista: 'Elige de dónde sale el dinero de tu inversión: al menos 2 fuentes que sumen lo que necesitas.',
    regla: { min: 100, palabras: 16, pide: [{ chip: 'Por qué esas fuentes', msg: 'Explica por qué eliges esas fuentes (intereses, devolver, riesgo…).', re: /(porque|ya que|devolver|interes|plazo|sin pagar|no se devuelve|riesgo|avales|ayuda)/ }] } },
  { id: 'organizacion', tipo: 'json' },
  { id: 'ventajas', tipo: 'json' },
  { id: 'marketing', tipo: 'texto', etiqueta: 'Plan de marketing', icono: 'megaphone', mueble: 'Cartel publicitario', pista: 'Dónde te anuncias, con qué mensaje, qué promoción haces al abrir y cuánto te gastas.',
    regla: { min: 170, palabras: 28, pide: [{ chip: 'Dónde te anuncias', msg: 'Di dónde te anuncias (Instagram, TikTok, web, Google, folletos…).', re: /(instagram|tiktok|redes|facebook|web|google|folleto|cartel|radio|whatsapp|boca a boca|youtube|periodico|buzon)/ },
      { chip: 'Tu mensaje', msg: 'Escribe el mensaje o eslogan de tu anuncio.', re: /(eslogan|mensaje|lema|frase|"|«|')/ },
      { chip: 'Promoción', msg: 'Di qué promoción haces al abrir (descuento, oferta, sorteo…).', re: /(descuento|oferta|gratis|promocion|sorteo|2x1|regalo|inauguracion|rebaja|%)/ },
      { chip: 'Presupuesto en €', msg: 'Di cuánto te gastas en publicidad (con €).', re: /\d+\s*(€|euros?)/ }] } },
  { id: 'tecnologia_ods', tipo: 'json' },
];
// Muebles nuevos del local (los 5 del JSON los dibuja arte.js). [x, y, icono] en %.
export const MUEBLES_NUEVOS = { idea: [44, 12, 'presentation'], cliente: [46, 82, 'sofa'], competencia: [62, 14, 'library-big'], precios: [52, 40, 'tag'], forma: [22, 40, 'archive'],
  tramites: [72, 12, 'clipboard-list'], inversion: [56, 62, 'box'], costes: [40, 62, 'calendar'], financiacion: [76, 82, 'landmark'], marketing: [36, 26, 'megaphone'] };

// ---- Entrega final: presentación de todo el proceso (después de E5)
export const FINAL = {
  titulo: 'Entrega final: tu presentación',
  intro: 'Cuenta en una presentación todo tu camino: desde tu CV hasta tu propia empresa. La presentarás en clase.',
  diapositivas: [
    ['circle-user', 'Portada: tu nombre, el título «Rumbo al empleo» y el nombre de tu empresa.'],
    ['id-card', 'Mi CV: cómo lo hiciste y qué mejoraste tras los rechazos.'],
    ['map', 'Buscando trabajo: las ofertas, los sueldos, la competencia y los cursos que hiciste.'],
    ['hard-hat', 'Mi primer día: los peligros del taller y tu mejora.'],
    ['calendar', 'Jefe de turno: tu cuadrante y el error de la factura.'],
    ['rocket', 'Mi empresa (3 o 4 diapositivas): idea, cliente, competencia, precios, forma jurídica, trámites, inversión, costes, financiación y marketing.'],
    ['lightbulb', 'Qué he aprendido y qué haría distinto.'],
  ],
  minDiapos: 10,
  enlaces: [[/(^|\.)canva\.(com|link)$/, 'Canva'], [/^docs\.google\.com$/, 'Google Presentaciones', /\/presentation\//], [/^drive\.google\.com$/, 'Google Drive'], [/(^|\.)(onedrive\.live\.com|1drv\.ms|sharepoint\.com)$/, 'OneDrive']],
  archivo: 'Si la tienes en un archivo (PDF o PowerPoint), súbelo a Google Drive o OneDrive, compártelo «con cualquiera que tenga el enlace» y pega aquí el enlace.',
  reflexion: { titulo: '¿Qué has aprendido en todo el proceso?', min: 150, palabras: 25, pide: [{ chip: 'Algo que aprendiste', msg: 'Di algo concreto que has aprendido.', re: /(aprendi|he aprendido|ahora se|descubri|me he dado cuenta|entendi)/ }, { chip: 'Algo que mejorarías', msg: 'Di qué harías distinto o mejorarías.', re: /(mejorar|distinto|cambiaria|la proxima|otra vez|me costo|dificil)/ }] },
};
