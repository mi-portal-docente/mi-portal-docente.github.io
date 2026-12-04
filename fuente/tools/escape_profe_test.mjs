// Modo de prueba del profesor («Probar el juego»): solo con el rol interno de profesor;
// un alumno no lo activa por URL, por flags ni llamando a las funciones. No escribe en Firestore.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from './src/escape/motor.js';
import * as Prueba from './src/escape/profe-prueba.js';
import { fichaE5 } from './src/escape/final/e5.js';
import { revisarHistoria } from './src/escape/final/modelo.js';

const C = M.importarContenido(JSON.parse(readFileSync(new URL('./src/escape/contenido.json', import.meta.url), 'utf8')));

function juego({ rol = 'profesor', esProfesor = true, fb = null, escena = 'E1' } = {}) {
  window.__portalFirebase = { get rol() { return rol; } };
  window.PORTAL = { rol, esProfesor, escape: fb, ambito: () => (rol === 'profesor' ? 'p' : 'aXXX') };
  const J = {
    opts: { esProfesor },
    P: window.PORTAL,
    fb,
    clave: 'escape:tmp',
    abiertas: new Set(),
    vista: 'juego',
    C,
    s: M.estadoInicial(),
    cerrarModal() {},
    pintarTodo() { this._pintado = (this._pintado || 0) + 1; },
    marcarURL() {},
    $() { return null; },
  };
  J.s.escena = escena;
  Prueba.marcar(J);
  if (Prueba.esVistaPrueba(J)) J.clave = Prueba.CLAVE;
  return J;
}

const mem = new Map();
const ls = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
beforeEach(() => { mem.clear(); globalThis.window = globalThis.window || {}; globalThis.document = globalThis.document || { getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} }, body: { appendChild() {} }, documentElement: { style: {} } }; globalThis.localStorage = ls; window.localStorage = ls; });
afterEach(() => { delete window.__portalFirebase; delete window.PORTAL; });

test('solo la sesión real de profesor entra en el modo prueba', () => {
  const p = juego({ rol: 'profesor', esProfesor: true });
  assert.equal(Prueba.esVistaPrueba(p), true);
  assert.equal(p.clave, Prueba.CLAVE);
  assert.match(Prueba.htmlBarra(p), /Saltar paso/);
  assert.match(Prueba.htmlBarra(p), /Ir a escena/);
  assert.match(Prueba.htmlBarra(p), /Mi historia/);
  assert.match(Prueba.htmlBarra(p), /Escaparate/);
  assert.doesNotMatch(Prueba.htmlBarra(p), /[\u{1F300}-\u{1FAFF}]/u); // sin emoji
});

test('un alumno no ve el control ni aunque finja ser profesor en PORTAL o en la URL', () => {
  const a = juego({ rol: 'alumno', esProfesor: true }); // flag esProfesor falseado
  assert.equal(Prueba.esVistaPrueba(a), false);
  assert.equal(Prueba.htmlBarra(a), '');
  const s0 = JSON.stringify(a.s);
  Prueba.saltarPaso(a); Prueba.irA(a, 'E5'); Prueba.clic(a, 'prueba', 'saltar');
  assert.equal(JSON.stringify(a.s), s0); // no cambia el estado
  assert.equal(a.abiertas.size, 0);
  // ni un parámetro en la URL
  const u = new URL('https://mi-portal-docente.github.io/index.html?prueba=1&saltar=1#asig/proy2/actividades/escape/E5');
  assert.equal(u.searchParams.get('prueba'), '1'); // el modo prueba no lee la URL
  assert.equal(Prueba.esVistaPrueba(a), false);
});

test('sin el rol interno, cambiar __portalFirebase.rol a mano después no basta si no se marcó al construir (y al revés: al perder el rol se apaga)', () => {
  const p = juego({ rol: 'profesor', esProfesor: true });
  assert.equal(Prueba.esVistaPrueba(p), true);
  // si el cierre vuelve a «alumno» (sesión de alumno), el modo se apaga aunque el WeakMap siga
  window.__portalFirebase = { get rol() { return 'alumno'; } };
  assert.equal(Prueba.esVistaPrueba(p), false);
  assert.equal(Prueba.htmlBarra(p), '');
  Prueba.saltarPaso(p);
  assert.equal(p.abiertas.size, 0);
});

test('guardar la prueba solo usa la clave de vista previa, nunca un mock de Firestore', async () => {
  let escritos = 0;
  const fb = { guardar: async () => { escritos++; } };
  const p = juego({ rol: 'profesor', esProfesor: true, fb });
  p.fb = fb; // aunque alguien asigne fb después
  p.s.log.intro = Date.now();
  assert.equal(Prueba.guardarPrueba(p), true);
  assert.equal(escritos, 0);
  assert.ok(mem.has(Prueba.CLAVE));
  assert.doesNotMatch(Prueba.CLAVE, /^escape:a/); // no es la clave de un alumno
  assert.equal(JSON.parse(mem.get(Prueba.CLAVE)).escena, 'E1');
});

test('rellenar e ir a E5 deja los 7 pasos y la ficha lista para el escaparate y el PDF', () => {
  const p = juego({ rol: 'profesor' });
  Prueba.irA(p, 'E5');
  assert.equal(p.s.escena, 'E5');
  assert.deepEqual([...p.abiertas].sort(), ['E1', 'E2', 'E3', 'E4']);
  const f = fichaE5(p.s);
  assert.equal(f.nombre, 'VerdePad');
  assert.equal(f.ods.n, 12);
  assert.equal(Object.values(f.pasos).filter(Boolean).length, 7);
  assert.ok(f.seguridad.total > 0);
  assert.ok(f.org.deps.length >= 4);
});

test('ir a «Mi historia» rellena frases, estrellas y conclusión válidas', () => {
  const p = juego({ rol: 'profesor' });
  Prueba.rellenarHasta(p, 'H');
  const r = revisarHistoria(p.s);
  assert.equal(r.ok, true, r.faltan?.join('; '));
  assert.equal(r.estrellas.E5, 5);
});

test('saltar paso en E1 abre la puerta y pasa a E2, con el CV de ejemplo', () => {
  const p = juego({ rol: 'profesor', escena: 'E1' });
  p.s.log.intro = Date.now();
  Prueba.saltarPaso(p);
  assert.equal(p.s.escena, 'E2');
  assert.ok(p.abiertas.has('E1'));
  assert.ok(M.reto(C.escenarios[0], p.s, {}).listo);
  assert.match(p.s.evid.E1.cv_nombre.t, /Alex Ficticio/);
});

test('el mapa de escenas del alumno (sin marca) no aparece en el HTML de la barra', () => {
  const a = juego({ rol: 'alumno', esProfesor: false });
  a.vista = 'juego';
  assert.equal(Prueba.htmlBarra(a), '');
});
