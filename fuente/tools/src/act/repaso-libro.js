// EEE · Laboratorio: repaso de las ideas clave del libro (temas 1 y 2) junto a las actividades 3D.
// Texto propio, resumido y redactado para 1.º/2.º de FP Básica (no es copia del libro).
import { ic } from '../ui/iconos.js';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const neg = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export const REPASO_LIBRO = {
  eee: [
    {
      id: 't1', tema: 'Tema 1', titulo: 'Herramientas y seguridad en el taller', icono: 'toolbox', actividad: 'maletin',
      fichas: [
        { t: 'Familias de herramientas', icono: 'wrench', puntos: [
          '**Sujetar y apretar:** alicate universal, alicate de puntas y destornilladores.',
          '**Cortar y pelar:** alicate de corte, pelacables, cúter de electricista y tijera cortatubos.',
          '**Medir y comprobar:** polímetro, buscapolos, flexómetro y nivel.',
          '**Montar:** taladro-atornillador, guía pasacables y crimpadora (punteras y terminales).'] },
        { t: 'Puntas de destornillador', icono: 'screw', puntos: [
          '**Plana (de ranura):** regletas y bornes de ranura.',
          '**Phillips (PH):** cruz sencilla.',
          '**Pozidriv (PZ):** cruz con rayitas a 45°. Es la de mecanismos (PZ1) y magnetotérmicos (PZ2).',
          '**Torx (T):** estrella de 6 lóbulos, en tapas y envolventes.',
          'La punta tiene que **encajar sin holgura**: si no, se estropea la cabeza del tornillo.'] },
        { t: 'Brocas: cuál para cada material', icono: 'drafting-compass', puntos: [
          '**Madera:** punta centradora fina en el centro.',
          '**Metal (HSS):** punta cónica, color gris o dorado.',
          '**Pared y hormigón:** plaquita de widia y taladro con percutor.',
          '**Azulejo y cristal:** punta de lanza, sin percutor y despacio.'] },
        { t: 'Seguridad y EPI', icono: 'hard-hat', puntos: [
          'Herramienta **aislada hasta 1000 V**: doble triángulo en el mango (norma EN 60900).',
          '**EPI:** gafas al cortar o taladrar, guantes aislantes cerca de tensión y calzado de seguridad.',
          'Antes de tocar: **quitar la tensión, impedir que la vuelvan a dar, comprobar con el polímetro que no hay tensión**, y señalizar.',
          'El **buscapolos solo orienta**: para estar seguro, el polímetro.',
          'Banco **ordenado y limpio**: cada herramienta vuelve a su sitio del maletín.'] },
      ],
    },
    {
      id: 't2', tema: 'Tema 2', titulo: 'Conductores y cables', icono: 'cable', actividad: 'cables',
      fichas: [
        { t: 'Conductores y aislantes', icono: 'zap', puntos: [
          '**Conductor:** deja pasar la corriente con facilidad (cobre, aluminio).',
          '**Aislante:** casi no la deja pasar (PVC, goma, plástico, madera seca).',
          'Un cable tiene **conductor** (el cobre), **aislamiento** (el plástico de cada hilo) y, en las mangueras, **cubierta** exterior.'] },
        { t: 'Colores de los conductores', icono: 'palette', puntos: [
          '**Fase:** marrón, negro o gris.',
          '**Neutro:** azul claro.',
          '**Protección (tierra):** amarillo-verde, y solo para eso.'] },
        { t: 'Sección de cada circuito de la vivienda', icono: 'ruler', puntos: [
          '**C1 Alumbrado** (10 A): 1,5 mm².',
          '**C2 Enchufes de uso general** (16 A): 2,5 mm².',
          '**C3 Cocina y horno** (25 A): 6 mm².',
          '**C4 Lavadora, lavavajillas y termo** (20 A): 4 mm².',
          '**C5 Enchufes de baño y cocina** (16 A): 2,5 mm².',
          'Más corriente → **cable más grueso**. Si el cable es fino, **se calienta** y puede quemarse el aislante.'] },
        { t: 'Qué dice el nombre del cable', icono: 'tag', puntos: [
          '**H07V-K:** H = armonizado, 07 = 450/750 V, V = aislamiento de PVC, K = flexible (muchos hilos finos).',
          '**H07V-U:** igual, pero **rígido** (un solo hilo).',
          '**H05VV-F:** manguera flexible de 300/500 V para aparatos y alargadores.',
          '**RV-K 0,6/1 kV:** manguera con cubierta para instalaciones fijas y derivaciones.'] },
        { t: 'Pelar y canalizar', icono: 'scissors', puntos: [
          'Pela **a la medida** que marca el borne: mecanismos 9–12 mm, conector de palanca 11 mm, magnetotérmico 12–16 mm.',
          'En cable flexible, **puntera** engastada para que no se abran los hilos.',
          'Los cables van **siempre por dentro** del tubo corrugado o la canaleta, nunca por encima.',
          'Tubo en superficie: **grapas cada 50 cm** como máximo.'] },
      ],
    },
  ],
};

export const repasoDe = (asig) => REPASO_LIBRO[asig] || [];

// Bloque HTML para la pestaña Laboratorio (vacío si la asignatura no tiene repaso).
export function repasoLibroHTML(asig, { enlace = (id) => `#asig/${asig}/actividades/${id}` } = {}) {
  const T = repasoDe(asig); if (!T.length) return '';
  return `<p class="muted as-intro">Lo más importante del libro de los temas 1 y 2, en fichas cortas. Repásalo antes de hacer la actividad 3D o el examen.</p>
  <div class="rl-grid">${T.map((t) => `<article class="rl-tema" data-repaso="${esc(t.id)}"><header class="rl-h"><span class="rl-ic">${ic(t.icono)}</span><div><small>${esc(t.tema)}</small><h3>${esc(t.titulo)}</h3></div></header>
    ${t.fichas.map((f, i) => `<details class="rl-ficha"${i === 0 ? ' open' : ''}><summary>${ic(f.icono)} ${esc(f.t)}${ic('chevron-down', 'rl-flecha')}</summary><ul>${f.puntos.map((p) => `<li>${neg(p)}</li>`).join('')}</ul></details>`).join('')}
    ${t.actividad ? `<a class="btn rl-go" href="${enlace(t.actividad)}">${ic('play')} Practicar en 3D</a>` : ''}</article>`).join('')}</div>`;
}
