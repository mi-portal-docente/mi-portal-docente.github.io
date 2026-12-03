// Textos de prueba del escape room (alumno ficticio, datos inventados). Los usan escape_test.mjs y el e2e.
export const CV = {
  cv_nombre: 'Alex Ficticio Prueba',
  cv_contacto: '600 111 222 · alex.ficticio@correo.es · Algeciras',
  cv_perfil: 'Soy un chico responsable, puntual y con ganas de aprender cada día. Sé montar y reparar ordenadores y me gusta tratar con la gente. Busco mi primer empleo como ayudante técnico en una tienda.',
  cv_formacion: 'Título Profesional Básico en Informática y Comunicaciones, IES Ficticio de Algeciras, cursos 2024 a 2026.',
  cv_experiencia: 'Prácticas del ciclo en un taller de reparación durante tres semanas en 2026. Ayudaba a montar equipos, revisaba cables y atendía a los clientes en el mostrador.',
  cv_tecnicas: 'Montaje y reparación de ordenadores, cableado de redes, instalación de Windows y Linux',
  cv_personales: 'Puntual, trabajo en equipo, trato amable con los clientes',
  cv_idiomas: 'Español: lengua materna. Inglés: nivel básico.',
  cv_informatica: 'Word, Excel, PowerPoint, correo electrónico',
};
export const CORREO = 'Hola, buenos días:\nMe llamo Alex y acabo de terminar el Grado Básico de Informática.\nQuiero el puesto de ayudante técnico en su empresa porque me gusta reparar equipos.\nAdjunto mi CV para que lo revisen con calma.\nUn saludo y muchas gracias.';
export const CARTA = (empresa, puesto) => `Hola, buenos días:\nMe llamo Alex y quiero presentarme al puesto de ${puesto} en ${empresa}. Sé montar equipos, instalar redes y atender a los clientes con paciencia porque lo hice en mis prácticas. Me gustaría trabajar con ustedes porque son una empresa de mi zona y puedo aprender mucho.\nUn saludo y gracias por su tiempo.`;
export const LIBRETA = {
  emp1_nombre: 'Informática Uno Algeciras', emp1_lugar: 'Algeciras', emp1_web: 'www.informaticauno.es', emp1_hace: 'Vende ordenadores y repara portátiles y móviles para particulares y pequeñas empresas.',
  emp2_nombre: 'Redes del Sur Telecom', emp2_lugar: 'San Roque', emp2_web: 'redesdelsur.com', emp2_hace: 'Instala fibra óptica, wifi y cámaras de seguridad en casas, oficinas y comercios.',
  emp3_nombre: 'Tecnoservicios La Línea', emp3_lugar: 'La Línea', emp3_web: 'https://tecnoservicios.es', emp3_hace: 'Da soporte informático a empresas de la zona y mantiene sus servidores y copias.',
  eleccion: 'Elijo Redes del Sur Telecom porque me gusta instalar redes y cablear. Trabajaría en el departamento técnico de instalaciones, ya que en mis prácticas aprendí a montar cables y quiero seguir aprendiendo con ellos.',
};
