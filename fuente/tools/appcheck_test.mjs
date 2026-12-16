// App Check apagado por defecto: node --test appcheck_test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { configAppCheck } from './src/lms/appcheck.js';
const CFG = { projectId: 'portal-real' }; const CLAVE = '6Lc_ejemploDeClaveDeSitio_123456';
test('apagado si no hay clave, si está vacía o no es válida', () => {
  for (const ac of [undefined, null, {}, { claveSitio: '' }, { claveSitio: '   ' }, { claveSitio: 'corta' }, { claveSitio: '<script>' + 'x'.repeat(30) }]) assert.equal(configAppCheck(ac, CFG), null);
});
test('nunca con emuladores ni proyectos demo-', () => {
  assert.equal(configAppCheck({ claveSitio: CLAVE }, { projectId: 'demo-portal' }), null);
  assert.equal(configAppCheck({ claveSitio: CLAVE }, CFG, { auth: 'http://127.0.0.1:9099' }), null);
  assert.equal(configAppCheck({ claveSitio: CLAVE }, {}), null);
});
test('con clave: enterprise por defecto, o v3 si se pide', () => {
  assert.deepEqual(configAppCheck({ claveSitio: CLAVE }, CFG), { proveedor: 'enterprise', clave: CLAVE });
  assert.deepEqual(configAppCheck({ claveSitio: CLAVE, proveedor: 'v3' }, CFG), { proveedor: 'v3', clave: CLAVE });
  assert.equal(configAppCheck({ claveSitio: CLAVE, proveedor: 'raro' }, CFG).proveedor, 'enterprise');
});
test('el archivo del repositorio viene apagado y la clave no está en firebase-config.js', () => {
  const w = {}; new Function('window', readFileSync('../../js/app-check-config.js', 'utf8'))(w);
  assert.equal(w.PORTAL_APPCHECK.claveSitio, ''); assert.equal(configAppCheck(w.PORTAL_APPCHECK, CFG), null);
  assert.ok(!/APPCHECK|claveSitio/.test(readFileSync('../../js/firebase-config.js', 'utf8')));
  assert.ok(readFileSync('../../index.html', 'utf8').includes('js/app-check-config.js'));
});
