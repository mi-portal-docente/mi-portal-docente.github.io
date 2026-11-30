// EEE · Laboratorio: repaso de las ideas clave del libro (temas 1 y 2) junto a las actividades 3D.
// Texto propio, resumido y redactado para FP Básica a partir de las unidades 1 («Herramientas del taller de reparación»)
// y 2 («Cableado y conexiones en equipos») del libro de clase: no copia su texto ni sus figuras.
import { ic } from '../ui/iconos.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const neg = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export const REPASO_LIBRO = {
  eee: [
    {
      id: 't1', tema: 'Tema 1', titulo: 'Herramientas del taller de reparación', icono: 'toolbox', actividad: 'maletin',
      fichas: [
        { t: 'Destornilladores', icono: 'screw', puntos: [
          'Tienen **mango** (donde lo coges), **vástago** (la varilla de acero, fija o intercambiable) y **punta**.',
          'Cabezas más comunes: **plana** (una ranura), **Phillips** (cruz), **Pozidriv** (cruz con rayitas), **Torx** (estrella de 6 puntas), **hexagonal o Allen**, **Tri-Wing** (tres alas), **Spanner** (dos agujeros) y **Torx de seguridad** (con pivote).',
          'La punta tiene que ser **del mismo tipo y tamaño** que el tornillo: si no, se estropean el tornillo y la herramienta.',
          'El **destornillador eléctrico** (de batería o de red) lleva puntas intercambiables y un conmutador para **apretar o aflojar**.',
          'El **magnetizador** imanta la punta (para que no se caiga el tornillo) o le quita el imán.'] },
        { t: 'Llaves', icono: 'wrench', puntos: [
          '**Allen** (hexágono) y **Torx**: en forma de L, para tornillos de difícil acceso.',
          '**Llave fija:** la medida de la boca va en **milímetros** y tiene que ser la misma que la tuerca. Hay juegos del 4-5 al 16-17.',
          '**Llave combinada:** boca abierta en un lado y cerrada (estrella) de la misma medida en el otro.',
          '**Llave inglesa:** boca ajustable con un tornillo sin fin.',
          '**Llave de tubo** y **de pipa** (curvada): para tuercas metidas en un hueco. **Carraca:** aprieta o afloja sin sacar la llave de la tuerca.'] },
        { t: 'Alicates, pinzas, tijeras y limas', icono: 'scissors', puntos: [
          'Un alicate tiene **mango**, **articulación** y **boca**.',
          '**Universal:** agarrar, doblar y cortar. **Puntas planas o redondas:** sujetar cables y piezas pequeñas. **Punta curvada:** sitios difíciles. **Extensible:** abre a varios tamaños. **De corte:** cortar cables. **Seeger:** anillos de retención (circlips), de interiores o exteriores.',
          '**Pinzas:** coger piezas pequeñas (componentes electrónicos).',
          '**Tijera de electricista:** mango aislado y una muesca de media luna para pelar.',
          '**Lima:** mango, espiga, cuerpo con picado y punta. Picado fino para acabar, basto para desgastar rápido. La **escofina** es para madera.'] },
        { t: 'Medir: flexómetro, calibre y micrómetro', icono: 'ruler', puntos: [
          '**Flexómetro** (cinta métrica): medidas largas, en cm y mm.',
          '**Calibre o pie de rey:** mide **exteriores** (bocas de abajo), **interiores** (bocas de arriba) y **profundidades** (varilla).',
          'Lectura del calibre: los **mm** de la regla fija a la izquierda del 0 del nonio + la raya del nonio que **coincide** × 0,1 mm (nonio de 10 divisiones).',
          '**Micrómetro o palmer:** mide **centésimas** de mm. Con paso de 0,5 mm: lo que se ve en el tambor fijo + la raya del tambor giratorio × 0,01 mm.',
          'Ejemplo: tambor fijo 6,5 mm y tambor giratorio 24 → **6,74 mm**.'] },
        { t: 'Taladro y brocas', icono: 'drafting-compass', puntos: [
          'Taladro **de columna** (fijo en el banco) o **de mano** (de batería o de cable). El **percutor** es solo para paredes.',
          'Brocas para **madera**, **metal** o **pared**. La de pared es de **widia**: su cabeza es más ancha que el cuerpo. Cada broca, solo para su material.',
          'La broca se nombra por su **diámetro en mm**: una broca de 8 hace un agujero de 8 mm.',
          'Taladra **perpendicular** y sin vaivén. Para agujeros grandes o materiales duros, primero una broca **pequeña** y en varias pasadas.',
          'Siempre **gafas de protección**: saltan virutas.'] },
        { t: 'Desmontar y montar un aparato', icono: 'hard-hat', puntos: [
          '**Nunca** lo abras enchufado: primero desconéctalo de la red.',
          'Banco **despejado**, herramientas adecuadas y un paño si la carcasa es delicada.',
          'Localiza todos los tornillos (haz una **foto**) y guárdalos **ordenados** en cajitas o en un recipiente imantado.',
          'Antes de soltar un conector, apunta o fotografía la **posición y los colores** de sus cables.',
          'Al terminar, el aparato tiene que quedar **igual que estaba**, sin marcas ni rozaduras.'] },
        { t: 'Para el maletín 3D: herramientas del electricista', icono: 'shield-check', puntos: [
          'Herramienta **aislada hasta 1000 V**: doble triángulo en el mango.',
          'Bornes de magnetotérmicos: punta **PZ2**. Mecanismos: **PZ1** o plana.',
          'Antes de tocar: **quitar la tensión, impedir que la vuelvan a dar y comprobar con el polímetro** que no hay tensión.',
          'El **buscapolos solo orienta**: para estar seguro, el polímetro.'] },
      ],
    },
    {
      id: 't2', tema: 'Tema 2', titulo: 'Cableado y conexiones en equipos', icono: 'cable', actividad: 'cables',
      fichas: [
        { t: 'Conductores, aislantes y secciones', icono: 'zap', puntos: [
          '**Conductor:** deja pasar la corriente con facilidad (cobre, aluminio, oro). **Aislante:** no la deja pasar (plástico, cerámica, madera).',
          'Un cable tiene una parte **conductora** (casi siempre cobre) y un **aislante** que la cubre entera.',
          'La sección se da en **mm²**. Secciones comerciales: 0,5 · 0,75 · 1 · 1,5 · 2,5 mm²…',
          'En aparatos de EE. UU. verás el sistema **AWG**: un número (12, 14, 16, 18…) en lugar de los mm².'] },
        { t: 'Tipos de cable', icono: 'layers', puntos: [
          '**Unipolar rígido** (un alambre, «hilo»): si lo marcas al pelarlo, se puede romper al doblarlo. **Unipolar flexible:** muchos hilos finos.',
          '**Multipolar o manguera:** varios cables bajo una cubierta común (2, 3 o 4 para alimentar aparatos).',
          '**Apantallado:** uno de los conductores es una **malla** que rodea a los demás; la malla es un polo más. Para audio y telecomunicaciones.',
          '**Cable plano (de cinta):** el n.º 1 es el **marrón** o el que lleva una **franja roja**.',
          '**Esmaltado:** hilo con barniz, para bobinas, motores y transformadores. Se mide por su **diámetro** y hay que quitarle el esmalte para conectarlo.',
          '**Fibra óptica:** hilos de vidrio que llevan los datos con **luz** (núcleo + revestimiento). **Circuito impreso (PCB):** pistas de cobre sobre una placa aislante.'] },
        { t: 'Herramientas para pelar', icono: 'scissors', puntos: [
          '**Pelacables:** ajustable, pela rápido y limpio cables de varias secciones.',
          '**Pelamangueras:** cuchilla giratoria para quitar la cubierta de mangueras y cables gruesos.',
          '**Pinza pelacables:** quita el esmalte de hilos muy finos (hasta 1 mm).',
          '**Peladora eléctrica:** para muchos hilos esmaltados de bobinados.',
          'La fibra óptica necesita herramientas especiales.'] },
        { t: 'Guiado, fijación e identificación', icono: 'link', puntos: [
          '**Macarrones** (tubos de fibra de vidrio) y **malla de poliéster** (si la cortas con tijera, quema un poco el borde para que no se deshilache).',
          '**Termorretráctil:** se encoge con calor (pistola de aire caliente, moviéndola). Aísla empalmes y terminales.',
          '**Bridas:** cabeza con trinquete; cerradas, normalmente hay que cortarlas. Se fijan a la pared con **bases** o **tacos**.',
          '**Cinta helicoidal:** se enrolla sin desconectar los cables.',
          '**Identificación:** el mismo código en los **dos extremos** del cable y sin repetirlo en otro (anillos, manguitos o etiquetas).'] },
        { t: 'Terminales, bornes y conectores', icono: 'plug', puntos: [
          '**Crimpar (engastar):** poner un terminal o puntera con la **tenaza de crimpar**. Lo crimpado no se reutiliza.',
          'Terminales de **puntera**, **ojal**, **horquilla**, **Faston** (enchufable) y **pin**. Cada uno, para **su sección** y para **un solo cable** (salvo que sea doble).',
          '**Bornes o regletas (clemas):** de tornillo o de conexión rápida. Las **cerámicas** aguantan el calor de las resistencias.',
          'Conectores **cable-cable**, **cable-placa** (pines, jumpers, USB) y **placa-placa** (tarjetas).'] },
        { t: 'Soldadura blanda', icono: 'flame', puntos: [
          '**Estaño** en hilo (en electrónica, 0,8 mm) con alma de **resina**. El estaño se puede reciclar.',
          '**Decapante:** quita el óxido para que el estaño agarre; después hay que limpiarlo.',
          '**Soldador:** 15–30 W para electrónica; más de 30 W para cables de 1,5 mm² o más. Apóyalo siempre en su **soporte** (con la esponja **húmeda**).',
          '**Desoldador** (de pera o bomba de vacío): aspira el estaño fundido.',
          'Cómo se hace: calienta la pieza, acerca el estaño **sin mover el soldador**, deja que corra, retira el estaño y luego el soldador. Debe quedar **liso y brillante**.',
          '**No toques la punta:** quema.'] },
        { t: 'Para la actividad 3D: cables de la vivienda', icono: 'palette', puntos: [
          'Colores: **fase** marrón, negro o gris; **neutro** azul; **tierra** amarillo-verde (solo para eso).',
          'Secciones: **C1** alumbrado 1,5 mm² · **C2** enchufes 2,5 mm² · **C3** cocina y horno 6 mm² · **C4** lavadora, lavavajillas y termo 4 mm² · **C5** baño y cocina 2,5 mm².',
          '**H07V-K:** 450/750 V, aislamiento de PVC, flexible. **H07V-U:** rígido. **H05VV-F:** manguera de aparatos.',
          'Pela a la medida del borne y, en cable flexible, pon **puntera**. Los cables, siempre por dentro del tubo o la canaleta.'] },
      ],
    },
  ],
};

export const repasoDe = (asig) => REPASO_LIBRO[asig] || [];

// Bloque HTML para la pestaña Laboratorio (vacío si la asignatura no tiene repaso).
export function repasoLibroHTML(asig, { enlace = (id) => `#asig/${asig}/actividades/${id}` } = {}) {
  const T = repasoDe(asig); if (!T.length) return '';
  return `<p class="muted as-intro">Lo más importante del libro de los temas 1 y 2, en fichas cortas. Repásalo antes de hacer la actividad 3D o el examen. Los ejercicios de cada tema están en «Ejercicios en clase».</p>
  <div class="rl-grid">${T.map((t) => `<article class="rl-tema" data-repaso="${esc(t.id)}"><header class="rl-h"><span class="rl-ic">${ic(t.icono)}</span><div><small>${esc(t.tema)}</small><h3>${esc(t.titulo)}</h3></div></header>
    ${t.fichas.map((f, i) => `<details class="rl-ficha"${i === 0 ? ' open' : ''}><summary>${ic(f.icono)} ${esc(f.t)}${ic('chevron-down', 'rl-flecha')}</summary><ul>${f.puntos.map((p) => `<li>${neg(p)}</li>`).join('')}</ul></details>`).join('')}
    ${t.actividad ? `<a class="btn rl-go" href="${enlace(t.actividad)}">${ic('play')} Practicar en 3D</a>` : ''}</article>`).join('')}</div>`;
}
