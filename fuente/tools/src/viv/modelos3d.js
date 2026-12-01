// Modelos 3D procedurales (genéricos, sin logos) del laboratorio «Instalación de vivienda». Unidades: cm.
// Convenio: el objeto se apoya en z = 0 y su frente mira a +z; x → derecha, y ↑ arriba.
// Las medidas siguen productos reales (ver catalogo.js) redondeadas para que se vean bien.
import * as THREE from 'three';
import { FICHAS, CAJAS, MARCAS, marcasReales } from './catalogo.js';
import { pbr, MATS, bloqueRedondo, rectRedondo } from '../kit3d/base.js';
import { herramienta as kitHerr, punta as puntaKit } from '../kit3d/herramientas.js';
import { grapa as grapaKit } from '../kit3d/cables.js';

// ---------------------------------------------------------------- materiales y geometrías compartidas
const mc = new Map();
export function mat(color, o = {}) { const k = color + JSON.stringify(o); if (!mc.has(k)) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...o }); m.userData.compartido = true; mc.set(k, m); } return mc.get(k); }
export const MAT = {
  blanco: () => mat(0xf6f6f3, { roughness: 0.35 }), crema: () => mat(0xeceae4, { roughness: 0.45 }), gris: () => mat(0x8d949a, { roughness: 0.6 }), grisOsc: () => mat(0x3b4045, { roughness: 0.6 }),
  negro: () => mat(0x1b1d1f, { roughness: 0.5 }), laton: () => mat(0xc9a45a, { metalness: 0.85, roughness: 0.3 }), cobre: () => mat(0xc8743c, { metalness: 0.85, roughness: 0.3 }),
  acero: () => mat(0xc4c8ce, { metalness: 0.9, roughness: 0.28 }), zamak: () => mat(0x9aa0a6, { metalness: 0.7, roughness: 0.35 }),
  naranja: () => mat(0xff7a00, { roughness: 0.4 }), transp: () => mat(0xdfe8ee, { roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false }),
  rojo: () => mat(0xc81e1e, { roughness: 0.45 }), amarillo: () => mat(0xf5c518, { roughness: 0.45 }), azul: () => mat(0x1f5fd6, { roughness: 0.45 }), verde: () => mat(0x2f9e44, { roughness: 0.45 }),
  madera: () => mat(0xc79a62, { roughness: 0.8 }), gomaNegra: () => mat(0x222222, { roughness: 0.85 }), hueco: () => mat(0x111111, { roughness: 0.9 }),
};
const gc = new Map();
const geo = (k, f) => { if (!gc.has(k)) { const g = f(); g.userData.compartida = true; gc.set(k, g); } return gc.get(k); };
export const gBox = (w, h, d) => geo(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
export const gCyl = (r, h, s = 20, r2) => geo(`c${r}|${h}|${s}|${r2}`, () => new THREE.CylinderGeometry(r2 ?? r, r, h, s));
export function caja(w, h, d, m, x, y, z, par) { const o = new THREE.Mesh(gBox(w, h, d), m); o.position.set(x, y, z + d / 2); o.castShadow = true; o.receiveShadow = true; par?.add(o); return o; }
// cilindro con el eje en z (se apoya en z)
export function cil(r, d, m, x, y, z, par, s = 20, r2) { const o = new THREE.Mesh(gCyl(r, d, s, r2), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z + d / 2); o.castShadow = true; par?.add(o); return o; }
// cilindro con el eje en y
export function cilY(r, h, m, x, y, z, par, s = 16, r2) { const o = new THREE.Mesh(gCyl(r, h, s, r2), m); o.position.set(x, y + h / 2, z); o.castShadow = true; par?.add(o); return o; }
const tc = new Map();
// Símbolos impresos dibujados con trazos (nada de emoji): campana (pulsador), flechas (conmutador), cruce, reloj, tierra
export function simboloTex(tipo, color = '#9aa1a6') {
  const k = 'sim|' + tipo + '|' + color; if (tc.has(k)) return tc.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  if (tipo === 'campana') { g.beginPath(); g.moveTo(30, 92); g.quadraticCurveTo(38, 84, 38, 62); g.quadraticCurveTo(40, 30, 64, 28); g.quadraticCurveTo(88, 30, 90, 62); g.quadraticCurveTo(90, 84, 98, 92); g.closePath(); g.stroke(); g.beginPath(); g.arc(64, 102, 8, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(64, 28); g.lineTo(64, 18); g.stroke(); }
  else if (tipo === 'flechas') { for (const [x, d] of [[44, -1], [84, 1]]) { g.beginPath(); g.moveTo(x, 64 - d * 38); g.lineTo(x, 64 + d * 38); g.moveTo(x - 16, 64 + d * 22); g.lineTo(x, 64 + d * 38); g.lineTo(x + 16, 64 + d * 22); g.stroke(); } }
  else if (tipo === 'cruce') { g.beginPath(); g.moveTo(30, 30); g.lineTo(98, 98); g.moveTo(98, 30); g.lineTo(30, 98); g.stroke(); }
  else if (tipo === 'reloj') { g.beginPath(); g.arc(64, 66, 40, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(64, 66); g.lineTo(64, 40); g.moveTo(64, 66); g.lineTo(84, 76); g.stroke(); }
  else if (tipo === 'tierra') { g.beginPath(); g.moveTo(64, 14); g.lineTo(64, 60); g.moveTo(28, 60); g.lineTo(100, 60); g.moveTo(40, 80); g.lineTo(88, 80); g.moveTo(52, 100); g.lineTo(76, 100); g.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tc.set(k, tx); return tx;
}
// Esquema serigrafiado por detrás del mecanismo (como en Schneider New Unica / Elda): símbolo, bornes y datos
export function esquemaTex(tipo) {
  const k = 'esq|' + tipo; if (tc.has(k)) return tc.get(k);
  const W = 320, H = 150; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#ecebe6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3c4248'; g.fillStyle = '#3c4248'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
  const T = (t, x, y, s = 26, col = '#3c4248') => { g.fillStyle = col; g.font = `bold ${s}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.fillStyle = '#3c4248'; };
  const P = (x, y) => { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); };
  const L = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const pie = tipo === 'enchufe' || tipo === 'enchufe2' ? '16 A 250 V~  2P+T' : tipo === 'pulsador' ? '10 A 250 V~' : tipo === 'bombilla' ? 'E27  máx. 60 W  250 V~' : '10 AX 250 V~';
  if (tipo === 'interruptor' || tipo === 'pulsador') {
    T('L', 40, 52, 30, '#c81e1e'); T('1', 280, 52, 30); L([[60, 70], [120, 70]]); P(120, 70); L([[200, 70], [260, 70]]); P(200, 70);
    if (tipo === 'pulsador') { L([[118, 52], [202, 52]]); L([[160, 52], [160, 30]]); L([[146, 30], [174, 30]]); } else L([[122, 68], [196, 40]]);
  } else if (tipo === 'conmutador') {
    T('L', 40, 70, 30, '#c81e1e'); T('1', 282, 34, 28); T('2', 282, 104, 28); L([[60, 70], [120, 70]]); P(120, 70);
    L([[200, 40], [262, 40]]); L([[200, 100], [262, 100]]); P(200, 40); P(200, 100); L([[122, 70], [196, 46]]);
  } else if (tipo === 'cruzamiento') {
    T('E1', 36, 36, 24, '#c81e1e'); T('E2', 36, 104, 24, '#c81e1e'); T('S1', 284, 36, 24); T('S2', 284, 104, 24);
    L([[62, 36], [120, 36]]); L([[62, 104], [120, 104]]); L([[200, 36], [258, 36]]); L([[200, 104], [258, 104]]); [[120, 36], [120, 104], [200, 36], [200, 104]].forEach(([x, y]) => P(x, y));
    L([[124, 36], [196, 36]]); L([[124, 104], [196, 104]]); g.setLineDash([9, 8]); L([[124, 40], [196, 100]]); L([[124, 100], [196, 40]]); g.setLineDash([]);
  } else if (tipo === 'enchufe' || tipo === 'enchufe2') {
    T('L', 70, 50, 30, '#7a4a22'); T('N', 250, 50, 30, '#1f5fd6'); g.strokeStyle = '#2f9e44'; L([[160, 30], [160, 64]]); L([[136, 64], [184, 64]]); L([[144, 76], [176, 76]]); L([[152, 88], [168, 88]]); g.strokeStyle = '#3c4248';
    g.beginPath(); g.arc(160, 60, 52, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  } else if (tipo === 'bombilla') { T('L', 60, 50, 30, '#7a4a22'); T('N', 260, 50, 30, '#1f5fd6'); g.beginPath(); g.arc(160, 56, 26, 0, Math.PI * 2); g.stroke(); L([[142, 38], [178, 74]]); L([[178, 38], [142, 74]]); T('L = contacto central · N = rosca', 160, 102, 17); }
  else { T(tipo, 160, 60, 24); }
  T(pie, 160, 132, 20, '#596067');
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tc.set(k, tx); return tx;
}
function simbolo(tipo, w, x, y, z, par, color) { const m = new THREE.Mesh(geo(`p${w}|${w}`, () => new THREE.PlaneGeometry(w, w)), (() => { const kk = 'simM|' + tipo + color; if (!mc.has(kk)) { const mm = new THREE.MeshBasicMaterial({ map: simboloTex(tipo, color), transparent: true, depthWrite: false }); mm.userData.compartido = true; mc.set(kk, mm); } return mc.get(kk); })()); m.position.set(x, y, z); par?.add(m); return m; }
export function texto(t, { color = '#1d2329', bg = null, w = 128, h = 64, font = 'bold 40px system-ui, sans-serif' } = {}) {
  const k = [t, color, bg, w, h, font].join('|'); if (tc.has(k)) return tc.get(k);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = String(t).split('\n'); L.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * (parseInt(font.match(/(\d+)px/)?.[1] || 40) * 1.05)));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tc.set(k, tx); return tx;
}
// placa con texto (mira a +z; atras = true → mira a −z)
export function rotulo(t, w, h, x, y, z, par, o = {}) {
  const m = mat(0xffffff); const k = 'rot' + t + JSON.stringify(o); if (!mc.has(k)) { const mm = new THREE.MeshBasicMaterial({ map: texto(t, o), transparent: !o.bg, depthWrite: !!o.bg }); mm.userData.compartido = true; mc.set(k, mm); }
  void m; const p = new THREE.Mesh(geo(`p${w}|${h}`, () => new THREE.PlaneGeometry(w, h)), mc.get(k)); p.position.set(x, y, z); if (o.atras) p.rotation.y = Math.PI; par?.add(p); return p;
}
function marcoHueco(W, H, d, hw, hh, m, z, par) { // marco rectangular con hueco central
  const g = new THREE.Group(); const bw = (W - hw) / 2, bh = (H - hh) / 2;
  caja(W, bh, d, m, 0, H / 2 - bh / 2, z, g); caja(W, bh, d, m, 0, -H / 2 + bh / 2, z, g); caja(bw, hh, d, m, -W / 2 + bw / 2, 0, z, g); caja(bw, hh, d, m, W / 2 - bw / 2, 0, z, g);
  par?.add(g); return g;
}
function tornillo(x, y, z, par, r = 0.32, ranura = 'pz', atras = false) {
  const g = new THREE.Group(); cil(r, 0.25, MAT.acero(), 0, 0, 0, g, 14);
  const s = atras ? -1 : 1; caja(r * 1.6, 0.07, 0.06, MAT.grisOsc(), 0, 0, 0.25, g); if (ranura !== 'plano') caja(0.07, r * 1.6, 0.06, MAT.grisOsc(), 0, 0, 0.25, g);
  if (ranura === 'pz') for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const t = caja(r * 0.3, 0.025, 0.02, MAT.grisOsc(), Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0.25, g); t.rotation.z = a; } // marcas Pozidriv a 45° en la cabeza
  g.position.set(x, y, z); if (atras) g.rotation.y = Math.PI; void s; par?.add(g); return g;
}

// ---------------------------------------------------------------- mecanismos (interruptor, conmutador, cruzamiento, pulsador, enchufe)
// Como los de las fotos de referencia: cuerpo de 45×45 mm con bastidor metálico y garras; por detrás, cada borne lleva
// su tornillo, dos agujeros de conexión rápida y el marcado moldeado (L, ↓, 1, 2…); el enchufe lleva bornes de latón,
// las garras de tierra arriba y abajo y el tornillo central.
// Bornes por detrás del mecanismo (posición en el mecanismo, cm)
export const BORNES_MEC = {
  interruptor: { 1: [0.9, 1.35], 2: [0.9, -1.35] }, pulsador: { 1: [0.9, 1.35], 2: [0.9, -1.35] },
  conmutador: { C: [0.9, -1.35], 1: [0.9, 1.35], 2: [-0.9, 1.35] }, cruzamiento: { 1: [0.9, 1.35], 2: [-0.9, 1.35], 3: [0.9, -1.35], 4: [-0.9, -1.35] },
  enchufe: { L: [-1.0, 1.25], N: [1.0, 1.25], PE: [0, -1.35] }, enchufe2: { L: [-1.0, 1.25], N: [1.0, 1.25], PE: [0, -1.35] }, bombilla: { L: [-1.4, 0], N: [1.4, 0] },
  minutero: { L: [-1.3, 1.1], N: [1.3, 1.1], 3: [-1.3, -1.1], 4: [1.3, -1.1] },
};
const PLAST = () => pbr(0xf8f8f5, { roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.35 });
const PLAST_MATE = () => pbr(0xedebe5, { roughness: 0.6 });
const ZAMAK = () => pbr(0xaeb4ba, { metalness: 0.85, roughness: 0.38 });
const LATON = () => pbr(0xd4ab55, { metalness: 1, roughness: 0.28 });
const HUECO = () => pbr(0x15171a, { roughness: 0.9 });
// placa con hueco (rectangular o redondo) y cantos redondeados; frente a +z, apoyada en z
export function placaHueco(W, H, d, hueco, r, m, z, par) {
  const s = rectRedondo(W, H, r); const h = new THREE.Path();
  if (hueco.r) h.absarc(hueco.x || 0, hueco.y || 0, hueco.r, 0, Math.PI * 2, true); else { const q = rectRedondo(hueco.w, hueco.h, hueco.rr ?? 0.3); h.curves = q.curves; }
  s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3, curveSegments: 20 });
  const o = new THREE.Mesh(g, m); o.position.z = z; o.castShadow = true; o.receiveShadow = true; par?.add(o); return o;
}
function tornilloFrente(x, y, z, par, r = 0.24) { const g = new THREE.Group(); const c = new THREE.Mesh(gCyl(r, 0.14, 16, r * 0.92), LATON()); c.rotation.x = Math.PI / 2; c.position.z = 0.07; g.add(c); caja(r * 1.5, 0.06, 0.05, HUECO(), 0, 0, 0.13, g); caja(0.06, r * 1.5, 0.05, HUECO(), 0, 0, 0.13, g); g.position.set(x, y, z); par?.add(g); return g; }
function schukoTex() {
  if (tc.has('schuko')) return tc.get('schuko');
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ecebe6'; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
  const sh = g.createRadialGradient(128, 128, 80, 128, 128, 128); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 256);
  for (const x of [128 - 62, 128 + 62]) {
    g.fillStyle = '#dcdad3'; g.beginPath(); g.arc(x, 128, 27, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#121315'; g.beginPath(); g.arc(x, 128, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(x, 128, 13, 0, Math.PI * 2); g.fill(); // obturador
    g.fillStyle = '#5e646a'; g.fillRect(x - 11, 126, 22, 4);
  }
  g.fillStyle = '#9b9a94'; g.font = 'bold 17px Arial'; g.textAlign = 'center'; g.fillText('16 A  250 V~', 128, 196);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tc.set('schuko', t); return t;
}
// Tecla basculante: arista suave en el centro (el lado pulsado queda hundido)
function teclaBasculante(w, h, par) {
  const t = bloqueRedondo(w, h, 0.45, 0.45, PLAST(), par, 0.12); const P = t.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i); const f = Math.max(0, Math.min(1, (z + 0.35) / 0.7)); P.setZ(i, z + f * 0.16 * (1 - Math.min(1, Math.abs(y) / (h / 2)) ** 1.6)); }
  t.geometry.computeVertexNormals(); return t;
}
// Cara frontal del mecanismo (lo que se ve al quitar la tecla y el marco), como en un New Unica o un Simon 270:
// cuerpo con nervios, eje de basculación con sus dos cojinetes, pestañas de enganche de la tecla, ventana del puente de
// contactos (latón), resorte y marcado moldeado; en la base schuko, los dos alvéolos de latón con sus pinzas y las
// láminas de tierra que salen a los laterales del pozo.
const PLAST_GRIS = () => pbr(0xd9d7d0, { roughness: 0.55 });
function frenteMecanismo(tipo, cx, par) {
  const z = 3.45; const esE = tipo === 'enchufe' || tipo === 'enchufe2';
  for (const sx of [-1.75, 1.75]) caja(0.12, 3.9, 0.18, PLAST_GRIS(), cx + sx, 0, z - 0.05, par); // nervios del cuerpo
  rotulo(esE ? '16 A 250 V~' : tipo === 'minutero' ? '230 V~' : '10 AX 250 V~', 2.6, 0.4, cx, -2.0, z + 0.06, par, { color: '#8a9096', w: 256, h: 40, font: 'bold 26px system-ui, sans-serif' });
  rotulo('CE  IEC 60669', 2.2, 0.3, cx, 2.0, z + 0.06, par, { color: '#9aa0a6', w: 256, h: 36, font: 'bold 22px system-ui, sans-serif' });
  if (esE) {
    const pozo = cil(1.75, 0.35, PLAST_GRIS(), cx, 0, z - 0.1, par, 36); void pozo; // base del pozo
    for (const sx of [-0.95, 0.95]) { // alvéolos de latón partidos (pinzas) de 4,8 mm
      const tubo = new THREE.Mesh(gCyl(0.34, 0.6, 18), LATON()); tubo.rotation.x = Math.PI / 2; tubo.position.set(cx + sx, 0, z + 0.3); par.add(tubo);
      cil(0.24, 0.05, HUECO(), cx + sx, 0, z + 0.58, par, 16); caja(0.06, 0.7, 0.62, HUECO(), cx + sx, 0, z + 0.02, par); // ranura de la pinza
    }
    for (const sy of [-1, 1]) { // láminas de tierra (acero) hacia los laterales del pozo
      const l = caja(1.0, 0.12, 0.55, MATS.acero(), cx, sy * 1.62, z + 0.05, par); l.rotation.x = sy * 0.35;
      caja(0.5, 0.25, 0.12, MATS.acero(), cx, sy * 1.45, z + 0.5, par);
    }
    tornilloFrente(cx, 0, z + 0.33, par, 0.2); // tornillo central de la tapa
    return;
  }
  if (tipo === 'minutero') { cil(1.1, 0.5, PLAST_GRIS(), cx, 0, z, par, 28); caja(0.2, 0.9, 0.1, HUECO(), cx, 0.5, z + 0.5, par); return; }
  // eje de basculación (de lado a lado) con sus cojinetes
  const eje = new THREE.Mesh(gCyl(0.16, 3.2, 14), PLAST_GRIS()); eje.rotation.z = Math.PI / 2; eje.position.set(cx, 0, z + 0.25); par.add(eje);
  for (const sx of [-1.55, 1.55]) caja(0.35, 0.7, 0.55, PLAST_MATE(), cx + sx, 0, z, par);
  caja(0.7, 0.45, 0.35, PLAST_MATE(), cx, 0, z + 0.2, par); // leva del basculante
  for (const sy of [-1.55, 1.55]) { caja(1.5, 0.28, 0.42, PLAST_MATE(), cx, sy, z, par); caja(1.3, 0.1, 0.1, HUECO(), cx, sy + Math.sign(sy) * 0.12, z + 0.38, par); } // pestañas de la tecla
  // ventana del puente de contactos (se ve el latón y la pastilla de plata) y el resorte
  caja(2.2, 0.55, 0.05, HUECO(), cx, -0.95, z + 0.02, par);
  caja(1.7, 0.3, 0.06, LATON(), cx, -0.95, z + 0.05, par);
  for (const sx of [-0.7, 0.7]) cil(0.11, 0.06, pbr(0xe8e8ea, { metalness: 1, roughness: 0.2 }), cx + sx, -0.95, z + 0.07, par, 10);
  for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14), MATS.acero()); r.position.set(cx, 0.95, z + 0.05 + k * 0.07); par.add(r); }
  if (tipo === 'conmutador' || tipo === 'cruzamiento') caja(1.7, 0.3, 0.06, LATON(), cx, 0.55, z + 0.05, par); // segundo contacto
  if (tipo === 'pulsador') cil(0.25, 0.3, pbr(0x6fb6ff, { roughness: 0.3, transparent: true, opacity: 0.7 }), cx, 1.5, z, par, 12);
}
// ---------------------------------------------------------------- trasera del mecanismo (v5-20261130c)
// Listón: un mecanismo de catálogo visto por detrás (foto de Pip) y la trasera del Simon 27. Cada borne tiene DOS bocas
// (entrada y salida, para puentear al mecanismo siguiente) en la regleta del borde, su tornillo hundido y su pestaña de
// liberación; bastidor de acero galvanizado estampado; cuerpo inyectado con cintura, garras laterales en su alojamiento y
// collarín translúcido. El esquema y el marcado son texturas propias dibujadas aquí (UNE-EN 60669-1 / UNE 20315).
const ACERO_GALV = () => pbr(0xa9b8c8, { metalness: 0.72, roughness: 0.3 });
const ROJO_LIB = () => pbr(0xe0261c, { roughness: 0.38, clearcoat: 0.4 });
const PLAST_INY = () => pbr(0xf3f3f0, { roughness: 0.46, clearcoat: 0.25, clearcoatRoughness: 0.5 });
const COLLAR = () => pbr(0xc4d8ee, { roughness: 0.12, transparent: true, opacity: 0.6, clearcoat: 1 });
function ranuraArco(R, a0, a1, w) {
  const p = new THREE.Path(); p.absarc(0, 0, R + w / 2, a0, a1, false); p.absarc(R * Math.cos(a1), R * Math.sin(a1), w / 2, a1, a1 + Math.PI, false);
  p.absarc(0, 0, R - w / 2, a1, a0, true); p.absarc(R * Math.cos(a0), R * Math.sin(a0), w / 2, a0 + Math.PI, a0 + 2 * Math.PI, false); return p;
}
function agujero(x, y, r) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; }
// bastidor de 71 mm: hueco redondeado, agujeros en las esquinas y arriba, ranuras anchas en arco a 60 mm (tornillos de la
// caja universal), recortes finos en arco junto a los costados y abajo, como en la foto
const bastidorGeo = () => geo('bastidorAcero3', () => {
  const s = rectRedondo(7.1, 7.1, 0.55); const c = rectRedondo(4.6, 4.6, 0.9); const h = new THREE.Path(); h.curves = c.curves; s.holes.push(h);
  for (const [x, y] of [[-2.95, -2.95], [2.95, -2.95], [2.95, 2.95], [-2.95, 2.95]]) s.holes.push(agujero(x, y, 0.27));
  s.holes.push(agujero(0, 2.98, 0.3));
  s.holes.push(ranuraArco(2.9, -0.36, 0.36, 0.46)); s.holes.push(ranuraArco(2.9, Math.PI - 0.36, Math.PI + 0.36, 0.46));
  s.holes.push(ranuraArco(3.38, -0.78, -0.45, 0.09)); s.holes.push(ranuraArco(3.38, 0.45, 0.78, 0.09)); s.holes.push(ranuraArco(3.38, Math.PI - 0.78, Math.PI - 0.45, 0.09)); s.holes.push(ranuraArco(3.38, Math.PI + 0.45, Math.PI + 0.78, 0.09));
  s.holes.push(ranuraArco(3.2, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42, 0.09));
  return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2, curveSegments: 32 });
});
function bastidorAcero(cx, z, par) {
  const M = ACERO_GALV(); const b = new THREE.Mesh(bastidorGeo(), M); b.position.set(cx, 0, z); b.castShadow = b.receiveShadow = true; par.add(b);
  // reborde estampado alrededor del hueco y escalón de refuerzo en los cuatro lados
  const rb = new THREE.Mesh(geo('rebordeBast3', () => { const s = rectRedondo(5.15, 5.15, 1.1); const c = rectRedondo(4.62, 4.62, 0.9); const h = new THREE.Path(); h.curves = c.curves; s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.05, bevelSegments: 2, curveSegments: 20 }); }), M);
  rb.position.set(cx, 0, z - 0.06); par.add(rb);
}
// cuerpo trasero inyectado: cuadrado muy redondeado de 43 mm con cintura en los costados (allí van las garras)
const cuerpoTraseroGeo = (esE) => geo('cuerpoTras3' + (esE ? 'E' : ''), () => {
  const w = 4.2, h = 3.9, r = 0.75, a = 1.15, k = esE ? 0.18 : 0.3; const x = w / 2, y = h / 2; const s = new THREE.Shape();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, -a); s.quadraticCurveTo(x - k * 2, 0, x, a);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, a); s.quadraticCurveTo(-x + k * 2, 0, -x, -a);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.24, bevelSize: 0.2, bevelSegments: 5, curveSegments: 16 });
});
// regleta de bornes del borde (arriba o abajo): banda redondeada que sobresale por detrás y lleva las bocas
const regletaGeo = () => geo('regleta3', () => new THREE.ExtrudeGeometry(rectRedondo(4.0, 0.72, 0.3), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 10 }));
const bocaGeo = () => geo('boca3', () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.29, 0, Math.PI * 2, false); s.holes.push(agujero(0, 0, 0.16)); return new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3, curveSegments: 20 }); });
const discoAtras = (r, m, x, y, z, par, seg = 18) => { const d = new THREE.Mesh(geo(`disco${r}|${seg}`, () => new THREE.CircleGeometry(r, seg)), m); d.position.set(x, y, z); d.rotation.y = Math.PI; par.add(d); return d; };
const anilloAtras = (r0, r1, m, x, y, z, par) => { const d = new THREE.Mesh(geo(`anillo${r0}|${r1}`, () => new THREE.RingGeometry(r0, r1, 24)), m); d.position.set(x, y, z); d.rotation.y = Math.PI; par.add(d); return d; };
const pozoGeo = () => geo('pozoTorn3', () => new THREE.CylinderGeometry(0.31, 0.31, 0.26, 24, 1, true));
// Esquema y marcado impresos en la trasera (tinta gris oscura sobre el blanco), con los números de borne junto a cada
// cajeado, flechas hacia el borne y el símbolo correcto de cada función (interruptor, conmutador, cruzamiento, pulsador, base).
export function traseraTex(tipo, marcas, bornes) {
  const k = 'tras|' + tipo + '|' + JSON.stringify(marcas); if (tc.has(k)) return tc.get(k);
  const N = 1024, S = 4.3; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  const X = (x) => ((S / 2 - x) / S) * N, Y = (y) => ((S / 2 - y) / S) * N; // vista por detrás: x del mundo invertida
  const ink = '#2b3036'; g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
  const T = (t, x, y, px = 64, rot = 0, peso = 'bold') => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.font = `${peso} ${px}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
  const L = (...pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
  const P = (x, y, r = 12, lleno = false) => { g.beginPath(); g.arc(X(x), Y(y), r, 0, Math.PI * 2); lleno ? g.fill() : (g.fillStyle = '#f4f3ef', g.fill(), g.fillStyle = ink, g.stroke()); };
  const flecha = (x, y, dir) => { const s = 0.11; g.beginPath(); g.moveTo(X(x), Y(y + dir * s * 1.4)); g.lineTo(X(x - s), Y(y)); g.lineTo(X(x + s), Y(y)); g.closePath(); g.stroke(); }; // ▲ hueca, como en el catálogo
  const recuadro = (x, y, w, h) => g.strokeRect(X(x + w / 2), Y(y + h / 2), (w / S) * N, (h / S) * N);
  const lbl = {}; // etiqueta de cada borne, en el lado interior de su cajeado, con su flecha hacia él
  for (const [t, [bx, by]] of Object.entries(bornes)) { const sg = by >= 0 ? 1 : -1; const mk = marcas[t] || t; const ly = by - sg * 0.86;
    if (t === 'PE') { g.save(); g.lineWidth = 8; L([bx, ly + 0.2], [bx, ly - 0.02]); L([bx - 0.2, ly - 0.02], [bx + 0.2, ly - 0.02]); L([bx - 0.13, ly - 0.1], [bx + 0.13, ly - 0.1]); L([bx - 0.06, ly - 0.18], [bx + 0.06, ly - 0.18]); g.restore(); }
    else T(mk, bx - 0.24, ly, mk.length > 1 ? 74 : 92); if (t !== 'PE') flecha(bx + 0.2, ly + sg * 0.02, sg);
    lbl[t] = [bx + 0.2, ly - sg * 0.12]; }
  const pie = (x, y, rot = 0, s = 1, enchufe = false) => { // marcado: CE, intensidad y tensión, norma, longitud de pelado y sección
    T('CE', x, y + 0.42 * s, 78 * s, rot); T(enchufe ? '16 A 250 V~' : tipo === 'pulsador' ? '10 A 250 V~' : '10 AX 250 V~', x, y + 0.12 * s, 40 * s, rot);
    T(enchufe ? 'UNE 20315-1-2' : 'UNE-EN 60669-1', x, y - 0.1 * s, 32 * s, rot, '600'); T(enchufe ? '1,5–2,5 mm²' : '1,5–2,5 mm²', x, y - 0.3 * s, 32 * s, rot, '600');
    if (!rot) { g.save(); g.lineWidth = 4; L([x - 0.4 * s, y - 0.52 * s], [x + 0.4 * s, y - 0.52 * s]); L([x - 0.4 * s, y - 0.45 * s], [x - 0.4 * s, y - 0.59 * s]); L([x + 0.4 * s, y - 0.45 * s], [x + 0.4 * s, y - 0.59 * s]); g.restore(); T('10 mm', x, y - 0.66 * s, 28 * s, 0, '600'); } // regla de pelado
  };
  g.save(); g.lineWidth = 9;
  if (tipo === 'interruptor' || tipo === 'pulsador') { const [x1, y1] = lbl[1], [x2, y2] = lbl[2];
    L([x1, y1], [x1, 0.22]); P(x1, 0.22); L([x2, y2], [x2, -0.22]); L([x2 - 0.12, -0.22], [x2 + 0.02, -0.22]);
    if (tipo === 'pulsador') { L([x1 - 0.18, 0.1], [x1 - 0.18, -0.16]); L([x1 - 0.34, 0.04], [x1 - 0.02, 0.04]); L([x1 - 0.34, 0.04], [x1 - 0.34, 0.12]); } // contacto de cierre con retorno (pulsador)
    else L([x1, 0.22], [x1 - 0.26, -0.18]);
    pie(-0.85, 0.25, 0, 1);
  } else if (tipo === 'conmutador') { const [xc, yc] = lbl.C, [x1, y1] = lbl[1], [x2, y2] = lbl[2];
    L([xc, yc], [xc, -0.2]); P(xc, -0.2); L([x1, y1], [x1, 0.18]); L([x1 - 0.12, 0.18], [x1 + 0.04, 0.18]); L([x2, y2], [x2, 0.18]); L([x2 - 0.04, 0.18], [x2 + 0.12, 0.18]);
    L([xc, -0.2], [x1 - 0.06, 0.12]); // la palanca toca el 1; en la otra posición, el 2
    g.setLineDash([12, 12]); L([xc, -0.2], [x2 + 0.1, 0.12]); g.setLineDash([]);
    pie(-0.85, -0.62, 0, 0.7);
  } else if (tipo === 'cruzamiento') { const [a1, b1] = lbl[1], [a2, b2] = lbl[2], [a3, b3] = lbl[3], [a4, b4] = lbl[4];
    L([a1, b1], [a1, 0.2]); L([a2, b2], [a2, 0.2]); L([a3, b3], [a3, -0.2]); L([a4, b4], [a4, -0.2]); [[a1, 0.2], [a2, 0.2], [a3, -0.2], [a4, -0.2]].forEach(([x, y]) => P(x, y, 10));
    L([a1, 0.2], [a3, -0.2]); L([a2, 0.2], [a4, -0.2]); g.setLineDash([12, 12]); L([a1, 0.2], [a4, -0.2]); L([a2, 0.2], [a3, -0.2]); g.setLineDash([]);
    T('CE  10 AX 250 V~', 1.82, 0, 34, -Math.PI / 2); T('UNE-EN 60669-1', -1.82, 0, 30, Math.PI / 2, '600');
  } else if (tipo === 'enchufe' || tipo === 'enchufe2') {
    g.beginPath(); g.arc(X(0), Y(0.15), 0.38 / S * N, Math.PI * 0.1, Math.PI * 0.9, true); g.stroke(); P(-0.17, 0.2, 9, true); P(0.17, 0.2, 9, true); L([0, 0.53], [0, 0.66]); // base con toma de tierra
    T('16 A 250 V~  2P+T', 1.84, -0.2, 34, -Math.PI / 2); T('CE  UNE 20315-1-2', -1.84, -0.2, 30, Math.PI / 2, '600');
  } else if (tipo === 'minutero') { T('230 V~  1–7 min', 0, 0, 40); }
  g.restore();
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tc.set(k, tx); return tx;
}
// Trasera completa de un mecanismo (cuerpo, bastidor, garras, regletas con dos bocas por borne, tornillos hundidos,
// liberación y esquema). Devuelve los bornes con la boca de entrada (pos) y la de salida (pos2).
function traseraMecanismo(tipo, cx, mc2, marcas, esEnch) {
  const P = PLAST_INY(), PM = PLAST_MATE(); const bornes = BORNES_MEC[tipo] || {}; const out = {};
  const YR = 1.72, YT = 1.0; // fila de bocas (regleta) y fila de tornillos
  const tornillos = Object.values(bornes).map(([bx, by]) => [bx, by >= 0 ? YT : -YT]);
  const cuG = geo('cuerpoTras3|' + tipo, () => {
    const w = 4.2, h = 3.9, r = 0.75, a = 1.15, k = esEnch ? 0.18 : 0.3; const x = w / 2, y = h / 2; const s = new THREE.Shape();
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, -a); s.quadraticCurveTo(x - k * 2, 0, x, a);
    s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, a); s.quadraticCurveTo(-x + k * 2, 0, -x, -a);
    s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    for (const [tx, ty] of tornillos) s.holes.push(agujero(tx, ty, 0.31));
    return new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.24, bevelSize: 0.2, bevelSegments: 5, curveSegments: 16 });
  });
  const cu = new THREE.Mesh(cuG, P); cu.position.set(cx, 0, 1.03); cu.castShadow = cu.receiveShadow = true; mc2.add(cu); // cuerpo de 0,79 a 2,67
  { const cl = new THREE.Mesh(geo('collar3', () => new THREE.CylinderGeometry(2.45, 2.45, 0.6, 48, 1, true)), Object.assign(COLLAR().clone(), { side: THREE.DoubleSide })); cl.rotation.x = Math.PI / 2; cl.position.set(cx, 0, 2.95); mc2.add(cl); } // collarín translúcido
  const tapa = bloqueRedondo(4.25, 4.25, 0.2, 0.5, PM, mc2, 0.05); tapa.position.set(cx, 0, 3.27);
  bastidorAcero(cx, 3.3, mc2);
  for (const sx of [-1, 1]) { // garras: alojamiento con su tornillo y ranuras, y uñas de acero dentadas arriba y abajo
    const al = bloqueRedondo(0.62, 2.2, 1.6, 0.22, P, mc2, 0.07); al.position.set(cx + sx * 2.2, 0, 1.72);
    anilloAtras(0.13, 0.2, HUECO(), cx + sx * 2.2, 0, 0.84, mc2); discoAtras(0.13, MATS.acero(), cx + sx * 2.2, 0, 0.845, mc2, 16); caja(0.2, 0.04, 0.02, MAT.grisOsc(), cx + sx * 2.2, 0, 0.82, mc2);
    for (const gy of [-0.6, -0.45, 0.45, 0.6]) caja(0.5, 0.04, 0.02, HUECO(), cx + sx * 2.2, gy, 0.845, mc2);
    for (const gy of [-1.22, 1.22]) { caja(0.5, 0.09, 1.5, ACERO_GALV(), cx + sx * 2.3, gy, 1.05, mc2); for (let t = 0; t < 4; t++) { const d = caja(0.16, 0.09, 0.14, ACERO_GALV(), cx + sx * 2.6, gy, 1.15 + t * 0.34, mc2); d.rotation.y = sx * 0.5; } }
    tornilloFrente(cx + sx * 2.45, 0, 3.42, mc2, 0.2);
  }
  // regletas de bornes arriba y abajo, con tabiques entre bornes
  for (const sg of [-1, 1]) {
    if (!Object.values(bornes).some(([, by]) => (by >= 0 ? 1 : -1) === sg)) continue;
    const rg = new THREE.Mesh(regletaGeo(), P); rg.position.set(cx, sg * YR, 0.53); rg.castShadow = rg.receiveShadow = true; mc2.add(rg);
    for (const xw of [-1.62, 0, 1.62]) caja(0.07, 0.86, 0.6, P, cx + xw, sg * YR, 0.33, mc2);
  }
  for (const [t, [bx0, by]] of Object.entries(bornes)) {
    const bx = bx0 + cx; const sg = by >= 0 ? 1 : -1; const mk = marcas[t] || t;
    for (const s of [-0.32, 0.32]) { // dos bocas: entrada y salida (puente al mecanismo siguiente)
      const bo = new THREE.Mesh(bocaGeo(), P); bo.position.set(bx + s, sg * YR, 0.4); bo.castShadow = true; mc2.add(bo);
      anilloAtras(0.09, 0.16, LATON(), bx + s, sg * YR, 0.447, mc2); discoAtras(0.09, HUECO(), bx + s, sg * YR, 0.446, mc2, 14);
    }
    // tornillo de apriete hundido en su pozo
    const pz = new THREE.Mesh(pozoGeo(), Object.assign(pbr(0xcfcfca, { roughness: 0.7 }).clone(), { side: THREE.DoubleSide })); pz.rotation.x = Math.PI / 2; pz.position.set(bx, sg * YT, 0.92); mc2.add(pz);
    discoAtras(0.31, HUECO(), bx, sg * YT, 1.06, mc2, 20); tornillo(bx, sg * YT, 1.26, mc2, 0.25, 'pz', true);
    if (esEnch) caja(0.72, 0.5, 0.05, LATON(), bx, sg * YT, 1.04, mc2); // pletina de latón del borne de la base, al fondo del pozo
    if (!esEnch) caja(0.6, 0.3, 0.75, /^(L|E\d?)$/.test(mk) ? ROJO_LIB() : P, bx, sg * 2.27, 0.5, mc2); // pestaña de liberación (roja en la fase)
    out[t] = { grupo: 'mecanismo', pos: new THREE.Vector3(bx - 0.32, sg * YR, 0.34), pos2: new THREE.Vector3(bx + 0.32, sg * YR, 0.34) };
  }
  const es = new THREE.Mesh(geo('pTras', () => new THREE.PlaneGeometry(4.3, 4.3)), (() => { const kk = 'trasM3|' + tipo + JSON.stringify(marcas); if (!mc.has(kk)) { const mm = new THREE.MeshBasicMaterial({ map: traseraTex(tipo, marcas, bornes), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); mm.userData.compartido = true; mc.set(kk, mm); } return mc.get(kk); })());
  es.position.set(cx, 0, 0.785); es.rotation.y = Math.PI; es.name = 'esquema'; es.castShadow = false; mc2.add(es);
  return out;
}
export function mecanismo3D(tipo, o = {}) {
  const G = new THREE.Group(); G.userData.partes = {}; G.userData.bornes = {};
  const part = (n) => { const g = new THREE.Group(); g.name = n; G.add(g); G.userData.partes[n] = g; return g; };
  const doble = tipo === 'enchufe2'; const esEnch = tipo === 'enchufe' || doble; const dx = doble ? 7.1 : 0; // el doble: dos módulos a 71 mm
  // caja de superficie (vacía) con entrada troquelada arriba; o de empotrar (universal, redonda, solo se ve el borde)
  const cj = part('caja'); const S = 8.4, D = 4.2, e = 0.3;
  if (o.empotrar) { const m = pbr(0x3d6fb6, { roughness: 0.6 }); for (let i = 0; i < (doble ? 2 : 1); i++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, D, 28, 1, true), Object.assign(m.clone(), { side: THREE.DoubleSide })); ring.rotation.x = Math.PI / 2; ring.position.set(-dx / 2 + i * dx, 0, D / 2); cj.add(ring); cil(3.4, 0.2, m, -dx / 2 + i * dx, 0, 0, cj, 28); } }
  else {
    const s2 = o.tablero ? S - 0.6 : S; const W = s2 + dx; const PM = o.tablero ? pbr(0xdedcd5, { roughness: 0.7 }) : PLAST_MATE();
    { const fondo = new THREE.Mesh(geo(`fondoCaja${W}|${s2}`, () => new THREE.ExtrudeGeometry(rectRedondo(W - 0.1, s2 - 0.1, 0.65), { depth: e - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 12 })), PM); fondo.position.z = 0.05; fondo.receiveShadow = true; cj.add(fondo);
      const pared = placaHueco(W - 0.2, s2 - 0.2, D - 0.2, { w: W - 2 * e - 0.2, h: s2 - 2 * e - 0.2, rr: 0.4 }, 0.7, PM, 0, cj); void pared; // paredes con las esquinas redondeadas y el canto biselado, como una caja inyectada
      if (!o.tablero || o.detalle) caja(W - 1.4, 0.1, 0.12, PM, 0, -s2 / 2 + 0.02, D - 1.3, cj); } // junta de la tapa
    if (!o.tablero) { const k = cil(0.85, 0.05, MAT.gris(), 0, S / 2 + 0.01, 2.1, cj, 18); k.rotation.x = 0; }
    if (o.tablero && o.detalle) { // en el tablero, con detalle: troqueles para el tubo, tornillos de fijación en las esquinas y canto de la tapa
      for (const [x, y, rx] of [[0, -s2 / 2 + 0.02, 0], [-W / 2 + 0.02, 0, 1], [W / 2 - 0.02, 0, 1]]) { const k = new THREE.Mesh(gCyl(0.8, 0.04, 20), pbr(0xcfccc4, { roughness: 0.7 })); k.rotation.set(0, 0, rx ? Math.PI / 2 : 0); k.position.set(x, y, 2.1); cj.add(k); }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const cx = sx * (W / 2 - 0.85), cy = sy * (s2 / 2 - 0.85); cil(0.42, D - 0.6, PM, cx, cy, e, cj, 14); tornilloFrente(cx, cy, D - 0.55, cj, 0.2); } // torretas de las esquinas con su tornillo
      caja(W - 0.3, 0.06, 0.06, pbr(0xc9c6bd, { roughness: 0.6 }), 0, s2 / 2 - 0.2, D - 0.04, cj); // arista superior
    }
    if (!o.tablero) { // detalle de la caja de superficie real: torretas de los tornillos a 60 mm, troqueles, agujeros de fijación y nervios
      for (let i = 0; i < (doble ? 2 : 1); i++) { const cx = -dx / 2 + i * dx;
        for (const sx of [-3.0, 3.0]) { cil(0.42, D - 0.5, PM, cx + sx, 0, e, cj, 16); cil(0.16, 0.05, HUECO(), cx + sx, 0, D - 0.48, cj, 10); } // torretas M3,5
        for (const sy of [-1, 1]) { const f = new THREE.Mesh(gCyl(0.32, 0.06, 4), HUECO()); f.rotation.x = Math.PI / 2; f.rotation.y = Math.PI / 4; f.position.set(cx, sy * 2.2, e + 0.01); cj.add(f); } // colisos de fijación a la pared
        for (const sx of [-2, 0, 2]) caja(0.08, s2 - 1.2, 0.25, PM, cx + sx * 0.9, 0, e, cj); }
      for (const [x, y, rx] of [[0, -s2 / 2 + 0.02, 0], [-W / 2 + 0.02, 0, 1], [W / 2 - 0.02, 0, 1]]) { const k = new THREE.Mesh(gCyl(0.8, 0.04, 20), pbr(0xcfccc4, { roughness: 0.7 })); k.rotation.set(rx ? 0 : 0, 0, rx ? Math.PI / 2 : 0); k.position.set(x, y, 2.1); cj.add(k); } // troqueles para el tubo
    }
  }
  const marcas = MARCAS[tipo] || MARCAS[esEnch ? 'enchufe' : tipo] || {}; const real = marcasReales();
  // mecanismo: cuerpo, bastidor de 60 mm entre ejes con garras, y bornes marcados por detrás
  if (!o.tablero) {
    const mc2 = part('mecanismo');
    for (let i = 0; i < (doble ? 2 : 1); i++) {
      const cx = -dx / 2 + i * dx;
      const bs = traseraMecanismo(tipo, cx, mc2, marcas, esEnch); if (i === 0) Object.assign(G.userData.bornes, bs);
      frenteMecanismo(tipo, cx, mc2);
      if (esEnch) for (const sy of [-1, 1]) { caja(0.9, 0.18, 2.3, MATS.acero(), cx, sy * 1.95, 1.0, mc2); caja(0.9, 0.5, 0.18, MATS.acero(), cx, sy * 1.75, 3.15, mc2); caja(1.0, 0.1, 1.9, MATS.acero(), cx, sy * 2.3, 0.85, mc2); } // garras de tierra: lámina de acero que sale por arriba y por abajo hacia el pozo
    }
  }
  // En el tablero, «abierto» (sin marco ni tecla) para cablear: se ve el mecanismo empotrable dentro de su caja, con el
  // bastidor metálico, las garras y los bornes de tornillo (el laboratorio dibuja encima los bornes y su marcado).
  if (o.tablero && o.abierto) {
    const mc2 = part('mecanismo');
    for (let i = 0; i < (doble ? 2 : 1); i++) {
      const cx = -dx / 2 + i * dx;
      const cu = bloqueRedondo(5.0, 5.0, 1.9, 0.35, PLAST_MATE(), mc2, 0.1); cu.position.set(cx, 0, 0.3); // cuerpo del mecanismo
      const bast = placaHueco(7.1, 7.1, 0.12, { w: 5.1, h: 5.1, rr: 0.4 }, 0.35, ZAMAK(), 1.95, mc2); bast.position.x = cx; // bastidor de 71 mm
      for (const [sx, sy] of [[0, -3.0], [0, 3.0]]) { const r = bloqueRedondo(1.0, 0.35, 0.05, 0.17, HUECO(), mc2, 0.01); r.position.set(cx + sx, sy, 2.08); } // colisos de los tornillos de la placa
      for (const sx of [-3.05, 3.05]) { caja(0.55, 1.6, 1.5, ZAMAK(), cx + sx, 0, 0.5, mc2); tornilloFrente(cx + sx, 0, 2.02, mc2, 0.2); } // garras con su tornillo
      if (esEnch) { // bornes de latón y puente de tierra hacia los contactos (garras de tierra arriba y abajo)
        caja(0.3, 4.4, 0.08, MATS.acero(), cx, 0, 2.2, mc2);
        for (const sy of [-1, 1]) caja(1.4, 0.25, 0.5, MATS.acero(), cx, sy * 2.3, 1.95, mc2);
        for (const sx of [-1.7, 1.7]) caja(1.2, 1.1, 0.25, LATON(), cx + sx, 0.5, 2.2, mc2);
        caja(1.2, 1.0, 0.25, LATON(), cx, -1.6, 2.2, mc2);
      } else if (tipo !== 'minutero') { // eje de la tecla y bloque de contactos
        caja(3.6, 0.5, 0.2, HUECO(), cx, 0, 2.2, mc2); caja(3.9, 0.22, 0.22, MATS.acero(), cx, 0, 2.3, mc2);
        for (const sx of [-1.5, 1.5]) for (const sy of [1.3, -1.3]) if (BORNES_MEC[tipo] && Object.keys(BORNES_MEC[tipo]).length > 2 || sy > 0) caja(1.1, 1.0, 0.18, LATON(), cx + sx, sy, 2.2, mc2);
      } else { cil(1.0, 0.4, PLAST_MATE(), cx, 0, 2.2, mc2, 24); }
      const r = rotulo(esEnch ? '16 A 250 V~ 2P+T' : tipo === 'minutero' ? '230 V~ 1–7 min' : '10 AX 250 V~', 3.6, 0.5, cx, -2.15, 2.24, mc2, { color: '#6b7278', w: 256, h: 36, font: 'bold 26px system-ui, sans-serif' }); void r;
    }
    if (o.empotrar) G.userData.partes.caja.visible = false;
    return G;
  }
  // marco y tecla / tapa
  const z0 = o.tablero ? D : 3.6;
  const mr = part('marco'); placaHueco(8.4 + dx, 8.4, 0.55, { w: 4.7 + dx, h: 4.7, rr: 0.35 }, 0.7, PLAST(), z0, mr);
  if (!o.tablero) for (const [x, y, w, h] of [[0, 2.55, 2.2, 0.25], [0, -2.55, 2.2, 0.25], [-2.55 - dx / 2, 0, 0.25, 1.6], [2.55 + dx / 2, 0, 0.25, 1.6]]) { caja(w, h, 0.45, PLAST_MATE(), x, y, z0 - 0.42, mr); caja(w, h * 0.6, 0.12, PLAST_MATE(), x + (w < 1 ? -Math.sign(x) * 0.12 : 0), y + (w > 1 ? -Math.sign(y) * 0.12 : 0), z0 - 0.45, mr); } // pestañas de enganche del marco al bastidor
  if (o.tablero && o.detalle) { caja(8.0 + dx, 0.05, 0.08, pbr(0xe4e2dc, { roughness: 0.45 }), 0, -4.12, z0 + 0.5, mr); caja(8.0 + dx, 0.05, 0.08, pbr(0xffffff, { roughness: 0.2 }), 0, 4.12, z0 + 0.5, mr); } // brillo y sombra del canto del marco
  if (o.tablero && !esEnch && tipo !== 'minutero') { const fondo = caja(4.7 + dx, 4.7, 0.1, HUECO(), 0, 0, z0, mr); void fondo; } // holgura oscura entre el marco y la tecla
  if (doble) caja(2.5, 4.6, 0.8, PLAST(), 0, 0, z0, mr);
  const tc2 = part('tecla');
  if (esEnch) {
    G.userData.agujeros = {};
    for (let i = 0; i < (doble ? 2 : 1); i++) { const cx = -dx / 2 + i * dx;
      placaHueco(4.4, 4.4, 0.42, { r: 1.95 }, 0.45, PLAST(), z0 + 0.1, tc2).position.x = cx; // tapa con el pozo Schuko
      const pozo = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.55, 40, 1, true), Object.assign(PLAST_MATE().clone(), { side: THREE.DoubleSide })); pozo.rotation.x = Math.PI / 2; pozo.position.set(cx, 0, z0 + 0.25); tc2.add(pozo);
      cil(1.95, 0.05, PLAST_MATE(), cx, 0, z0, tc2, 40);
      // fondo del pozo: dos alvéolos de 4,8 mm con obturadores (protección infantil) y rótulo 16 A 250 V~
      const fondo = new THREE.Mesh(geo('schFondo', () => new THREE.CircleGeometry(1.94, 48)), (() => { const kk = 'schFondoM'; if (!mc.has(kk)) { const mm = new THREE.MeshStandardMaterial({ map: schukoTex(), roughness: 0.55 }); mm.userData.compartido = true; mc.set(kk, mm); } return mc.get(kk); })());
      fondo.position.set(cx, 0, z0 + 0.06); tc2.add(fondo);
      for (const sx of [-0.95, 0.95]) cil(0.42, 0.1, PLAST_MATE(), cx + sx, 0, z0 - 0.04, tc2, 20); // resaltes de los alvéolos (dentro del dibujo)
      // muescas laterales con los contactos de tierra (lámina de acero curvada que sobresale hacia el centro)
      for (const sy of [-1, 1]) {
        caja(1.15, 0.32, 0.52, HUECO(), cx, sy * 1.78, z0 + 0.02, tc2);
        const clip = new THREE.Mesh(geo('schClip', () => new THREE.TorusGeometry(0.32, 0.07, 6, 14, Math.PI)), MATS.acero()); clip.position.set(cx, sy * 1.84, z0 + 0.3); clip.rotation.set(0, Math.PI / 2, sy > 0 ? Math.PI / 2 : -Math.PI / 2); clip.scale.set(1, 1, 1.6); tc2.add(clip);
      }
      tornilloFrente(cx, 0, z0 + 0.02, tc2, 0.2);
      if (i === 0) G.userData.agujeros = { L: new THREE.Vector3(cx - 0.95, 0, z0 + 0.6), N: new THREE.Vector3(cx + 0.95, 0, z0 + 0.6), PE: new THREE.Vector3(cx, 1.8, z0 + 0.6) };
    }
  } else if (tipo === 'minutero') {
    const t = bloqueRedondo(4.1, 4.1, 0.45, 0.4, PLAST(), tc2, 0.1); t.position.z = z0 + 0.3;
    const pomo = cil(1.0, 0.5, PLAST_MATE(), 0, 0.4, z0 + 0.5, tc2, 28); void pomo; caja(0.2, 0.8, 0.1, MAT.grisOsc(), 0, 0.75, z0 + 1.0, tc2);
    simbolo('reloj', 0.75, -1.25, -1.4, z0 + 0.57, tc2, '#6b7278'); rotulo('1–7 min', 2.6, 0.8, 0.45, -1.4, z0 + 0.56, tc2, { color: '#6b7278', w: 192, h: 56, font: 'bold 36px system-ui, sans-serif' });
  } else {
    const on = tipo === 'interruptor' || tipo === 'pulsador' ? !!o.on : !!o.pos;
    const t = teclaBasculante(4.3, 4.3, tc2); t.position.z = z0 + (o.tablero ? 0.55 : 0.35); t.rotation.x = on ? -0.12 : 0.12;
    if (!o.tablero) { for (const sx of [-1.55, 1.55]) caja(0.3, 0.8, 0.5, PLAST_MATE(), sx, 0, z0 - 0.15, tc2); for (const sy of [-1.55, 1.55]) caja(1.2, 0.22, 0.35, PLAST_MATE(), 0, sy, z0 - 0.05, tc2); caja(0.5, 0.4, 0.4, PLAST_MATE(), 0, 0, z0 - 0.2, tc2); } // por detrás de la tecla: orejetas del eje, clips y empujador
    if (o.tablero) { caja(4.3, 0.04, 0.05, pbr(0xd9d6cc, { roughness: 0.5 }), 0, 0, z0 + 1.08, tc2); caja(1.0, 0.28, 0.06, pbr(0xbfc4c8, { roughness: 0.3, transparent: true, opacity: 0.8 }), 0, -1.65, z0 + 1.0, tc2); } // arista de la tecla y visor del piloto
    for (const sx of [-2.08, 2.08]) caja(0.06, 3.9, 0.3, HUECO(), sx, 0, z0 + 0.12, tc2); // holgura entre tecla y marco
    const sim = { conmutador: 'flechas', cruzamiento: 'cruce', pulsador: 'campana', interruptor: '' }[tipo];
    if (sim) simbolo(sim, 0.9, 1.3, -1.3, z0 + 0.62, tc2, '#a3aaaf');
    caja(2.6, 0.1, 0.04, MAT.gris(), 0, on ? -1.5 : 1.5, z0 + 0.66, tc2);
    if (tipo === 'pulsador') { const led = cil(0.18, 0.05, pbr(0x6fb6ff, { emissive: 0x2a7fff, emissiveIntensity: 0.6 }), 0, 1.5, z0 + 0.6, tc2, 12); void led; }
  }
  if (o.tablero && o.empotrar) G.userData.partes.caja.visible = false;
  return G;
}
export function bombilla3D(luz = 0, o = {}) {
  const G = new THREE.Group(); G.userData.partes = {}; G.userData.bornes = {};
  const base = new THREE.Group(); base.name = 'portalamparas'; G.add(base); G.userData.partes.portalamparas = base;
  cil(3.9, 1.6, MAT.blanco(), 0, 0, 0, base, 32); cil(2.4, 2.2, MAT.crema(), 0, 0, 1.6, base, 28);
  if (!o.tablero) { // casquillo E27: rosca (neutro) y contacto central (fase), como el portalámparas real
    const rosca = new THREE.Group(); rosca.name = 'rosca';
    for (let k = 0; k < 6; k++) cil(1.42, 0.22, LATON(), 0, 0, 3.8 + k * 0.38, rosca, 28);
    cil(1.33, 2.3, LATON(), 0, 0, 3.8, rosca, 28); base.add(rosca);
    cil(0.42, 0.25, LATON(), 0, 0, 3.6, base, 16); // contacto central
    rotulo('rosca = N', 2.6, 0.55, 3.2, 3.2, 1.62, base, { color: '#1f5fd6', w: 200, h: 44, font: 'bold 32px system-ui, sans-serif' });
    rotulo('centro = L', 2.6, 0.55, -3.2, 3.2, 1.62, base, { color: '#7a4a22', w: 200, h: 44, font: 'bold 32px system-ui, sans-serif' });
  }
  if (!o.tablero) for (const [t, [bx, by]] of Object.entries(BORNES_MEC.bombilla)) { tornillo(bx, by, 1.6, base, 0.3, 'plano'); rotulo(t, 0.8, 0.6, bx, by - 0.9, 1.62, base, { color: t === 'N' ? '#1f5fd6' : '#7a4a22' }); G.userData.bornes[t] = { grupo: 'portalamparas', pos: new THREE.Vector3(bx, by, 1.9) }; }
  if (o.tablero && o.detalle) { // casquillo E27 a la vista entre el portalámparas y la ampolla
    for (let k = 0; k < 4; k++) cil(1.42, 0.24, LATON(), 0, 0, 3.8 + k * 0.36, base, 28);
    cil(1.33, 1.5, LATON(), 0, 0, 3.8, base, 28); cil(1.5, 0.12, MAT.grisOsc(), 0, 0, 3.72, base, 28);
    rotulo('E27', 1.4, 0.55, 0, -2.95, 1.62, base, { color: '#6b7278', w: 128, h: 44, font: 'bold 30px system-ui, sans-serif' });
  }
  const bm = new THREE.MeshStandardMaterial({ color: luz > 0.05 ? 0xfff1a8 : 0xf2efe6, emissive: 0xffd34d, emissiveIntensity: luz * 1.6, roughness: 0.25, transparent: true, opacity: 0.93 });
  const pera = o.tablero && o.detalle; // ampolla A60 (globo y cuello) apoyada en el casquillo
  const b = new THREE.Mesh(pera ? geo('bulboPera', () => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const a = -Math.PI / 2 + t * Math.PI; pts.push(new THREE.Vector2(Math.max(0.01, 2.9 * Math.cos(a)), 2.9 * Math.sin(a))); } const cuello = [new THREE.Vector2(1.38, -4.6), new THREE.Vector2(1.5, -4.1), new THREE.Vector2(2.1, -3.2)]; const g = new THREE.LatheGeometry([...cuello, ...pts.filter((v) => v.y > -2.6)], 32); g.rotateX(Math.PI / 2); return g; }) : geo('bulbo', () => new THREE.SphereGeometry(3.1, 24, 16)), bm); b.position.set(0, 0, pera ? 9.21 : o.tablero ? 6.3 : 10.5); if (pera) b.scale.setScalar(0.85); b.castShadow = true; b.name = 'bombilla'; G.add(b); G.userData.partes.bombilla = b;
  return G;
}

// ---------------------------------------------------------------- fichas de empalme
export function ficha3D(tipo) {
  const f = FICHAS[tipo]; const G = new THREE.Group(); if (!f) return G;
  const w = f.ancho, n = f.vias; const pv = w / n;
  if (f.kind === 'palanca') { // tipo 221: cuerpo transparente, pinza de acero con barra de cobre estañado, palancas naranjas con estrías y ranura de prueba
    const cu = bloqueRedondo(w, 1.86, 0.82, 0.12, pbr(0xe6eef2, { roughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1 }), G, 0.04); cu.position.z = 0.41;
    caja(w - 0.12, 1.1, 0.12, MAT.cobre(), 0, -0.25, 0.12, G); // barra de corriente
    for (let i = 0; i < n; i++) { const x = -w / 2 + pv * (i + 0.5);
      // palanca con su perfil real: bisagra atrás, lomo inclinado y pestaña de empuje con estrías
      const lev = new THREE.Group(); lev.position.set(x, 0, 0); G.add(lev);
      const lg = geo('wagoLev|' + pv, () => { const sh = new THREE.Shape(); [[0.9, 0.7], [0.9, 0.9], [0.3, 0.98], [-0.32, 1.12], [-0.55, 1.08], [-0.6, 0.92], [-0.42, 0.84], [0.6, 0.75]].forEach(([y, z], k) => (k ? sh.lineTo(y, z) : sh.moveTo(y, z)));
        const e = new THREE.ExtrudeGeometry(sh, { depth: pv - 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); e.translate(0, 0, -(pv - 0.12) / 2);
        e.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); return e; });
      const lm = new THREE.Mesh(lg, pbr(0xff7a12, { roughness: 0.36, clearcoat: 0.35 })); lm.castShadow = true; lev.add(lm);
      for (let k = 0; k < 3; k++) caja(pv - 0.18, 0.05, 0.04, pbr(0xd8620a, { roughness: 0.5 }), 0, -0.48 + k * 0.1, 1.11 - k * 0.035, lev);
      cil(0.08, pv - 0.1, MATS.acero(), 0, 0.82, 0.76, G).rotation.set(0, Math.PI / 2, 0); // eje de la bisagra
      caja(pv - 0.22, 0.12, 0.42, MATS.acero(), x, -0.55, 0.22, G); // pinza (resorte)
      cil(0.15, 0.06, MAT.hueco(), x, -0.93, 0.3, G, 10).rotation.x = 0; // boca del cable
      caja(0.1, 0.22, 0.03, MAT.hueco(), x, -0.78, 0.86, G); } // ranura de prueba (delante de la palanca)
  } else if (f.kind === 'insercion') { // tipo 2273 (tapa: 2 vías blanca, 3 naranja, 4 roja, 5 amarilla, 8 gris; wago.com/es) y entradas redondas
    const cu = bloqueRedondo(w, 1.3, 0.75, 0.1, pbr(0xe6eef2, { roughness: 0.08, transparent: true, opacity: 0.45, depthWrite: false, clearcoat: 1 }), G, 0.03); cu.position.z = 0.375;
    const tp = bloqueRedondo(w + 0.02, 0.5, 0.78, 0.1, pbr(n >= 8 ? 0x5a5e62 : n >= 5 ? 0xf2c200 : n === 4 ? 0xd0282e : n === 3 ? 0xff7a12 : 0xf4f4f2, { roughness: 0.4 }), G, 0.03); tp.position.set(0, 0.42, 0.39);
    caja(w - 0.12, 0.7, 0.1, MAT.cobre(), 0, -0.15, 0.1, G);
    for (let i = 0; i < n; i++) { const x = -w / 2 + pv * (i + 0.5); cil(0.13, 0.05, MAT.hueco(), x, -0.62, 0.3, G, 10); caja(pv - 0.12, 0.08, 0.36, MATS.acero(), x, -0.38, 0.2, G); }
  } else { // regleta (clema) de polietileno: casquillo de latón pasante y dos tornillos, uno por lado
    const cu = bloqueRedondo(w, 1.6, 0.9, 0.12, pbr(0xf2f1ec, { roughness: 0.45, clearcoat: 0.2 }), G, 0.05); cu.position.z = 0.45;
    for (const sx of [-1, 1]) caja(0.08, 1.62, 0.95, pbr(0xe4e2da, { roughness: 0.5 }), sx * (w / 2 - 0.04), 0, 0, G); // tabiques
    cil(0.34, 0.04, MAT.hueco(), 0, 0.4, 0.88, G, 14); cil(0.34, 0.04, MAT.hueco(), 0, -0.4, 0.88, G, 14);
    tornillo(0, 0.4, 0.72, G, 0.28, 'plano'); tornillo(0, -0.4, 0.72, G, 0.28, 'plano');
    const cs = new THREE.Mesh(gCyl(0.3, 1.7, 16), MAT.laton()); cs.position.set(0, 0, 0.42); G.add(cs); // casquillo
    for (const sy of [-0.86, 0.86]) { const b = new THREE.Mesh(gCyl(0.2, 0.02, 12), MAT.hueco()); b.position.set(0, sy, 0.42); G.add(b); }
  }
  return G;
}

// ---------------------------------------------------------------- caja de empalme (vacía, con conos)
export function cajaEmpalme3D(tam, fichas = {}, posiciones = [], o = {}) {
  const C = CAJAS[tam] || CAJAS[100]; const W = C.w, D = C.d, e = 0.35;
  const G = new THREE.Group(); const gris = mat(0xb9bec3, { roughness: 0.6 });
  caja(W, W, e, gris, 0, 0, 0, G);
  caja(W, e, D, gris, 0, W / 2 - e / 2, 0, G); caja(W, e, D, gris, 0, -W / 2 + e / 2, 0, G); caja(e, W, D, gris, -W / 2 + e / 2, 0, 0, G); caja(e, W, D, gris, W / 2 - e / 2, 0, 0, G);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cil(0.55, D - 0.6, gris, sx * (W / 2 - 0.9), sy * (W / 2 - 0.9), 0, G, 12); cil(0.18, 0.05, MAT.hueco(), sx * (W / 2 - 0.9), sy * (W / 2 - 0.9), D - 0.58, G, 8); }
  // conos de entrada (troquelados) en las paredes
  const cono = mat(0x8e959b, { roughness: 0.7 });
  const conos = [[0, W / 2], [0, -W / 2], [-W / 2, 0], [W / 2, 0]];
  for (const [cx, cy] of conos) { const r = new THREE.Mesh(gCyl(0.9, 0.5, 18, 1.1), cono); r.position.set(cx, cy, D / 2); if (cx === 0) r.rotation.set(0, 0, cy > 0 ? 0 : Math.PI); else r.rotation.set(0, 0, cx > 0 ? -Math.PI / 2 : Math.PI / 2); G.add(r); }
  for (const s2 of [-1, 1]) for (const k of [-0.25, 0.25]) { caja(0.12, 0.5, D - 0.8, gris, k * W, s2 * (W / 2 - e - 0.25), 0.2, G); caja(0.5, 0.12, D - 0.8, gris, s2 * (W / 2 - e - 0.25), k * W, 0.2, G); } // nervios interiores
  if (o.tapa) { const t = caja(W + 0.2, W + 0.2, 0.4, mat(0xc9ced2, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 0, D, G); t.name = 'tapa';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tornillo(sx * (W / 2 - 0.9), sy * (W / 2 - 0.9), D + 0.4, t.parent, 0.3, 'pz'); }
  posiciones.forEach(([px, py], i) => { const t = 'B' + (i + 1); const tp = fichas[t]; if (!tp) return; const f = ficha3D(tp); f.position.set(px, py, e); if (py < 0) f.rotation.z = Math.PI; G.add(f); }); // las de abajo, giradas: todas las bocas miran al canal central
  G.userData.D = D; return G;
}

// ---------------------------------------------------------------- aparamenta modular (IGA, ID, magnetotérmico)
const perfilDIN = new Map();
function cuerpoDIN(W) { // perfil lateral (y, z) de un aparato modular: base, hombros de los bornes y frente de 45 mm
  if (perfilDIN.has(W)) return perfilDIN.get(W);
  const P = [[-4.25, 0], [4.25, 0], [4.25, 3.0], [4.02, 3.25], [3.98, 4.2], [3.78, 4.4], [2.3, 4.45], [2.25, 6.2], [2.05, 6.4], [-2.05, 6.4], [-2.25, 6.2], [-2.3, 4.45], [-3.78, 4.4], [-3.98, 4.2], [-4.02, 3.25], [-4.25, 3.0]];
  const s = new THREE.Shape(); P.forEach(([y, z], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0, bevelOffset: 0, bevelSegments: 1 });
  g.rotateY(-Math.PI / 2); g.translate((W - 0.08) / 2, 0, 0); g.userData.compartida = true; perfilDIN.set(W, g); return g;
}
// Interior de la aparamenta modular (referencia: corte de un magnetotérmico Hager C10 y de un diferencial abierto):
// bornes de caja de latón con su tornillo arriba y abajo, cámara de extinción con sus placas de acero, bobina del disparo
// magnético (cobre), bimetal del disparo térmico, contacto fijo y móvil con su trenza de cobre, mecanismo de la maneta y
// muelle del clip del carril DIN. El diferencial lleva el toroidal (núcleo con su bobinado) por el que pasan fase y neutro,
// el relé de disparo y la resistencia del botón T; el neutro de un PIA 1P+N es una pletina de cobre de arriba abajo.
const COBRE = () => pbr(0xc8743c, { metalness: 0.95, roughness: 0.3 });
function interiorModulo(tipo, mods, W, polos, on) {
  const I = new THREE.Group(); const AC = MATS.acero(), CU = COBRE(), LT = LATON(); const pw = mods === 2 ? 1.4 : 0.7;
  const bornecaja = (px, y) => { const s = y > 0 ? 1 : -1; caja(pw * 0.9, 0.9, 0.9, LT, px, y + s * 0.55, 2.7, I); caja(pw * 0.7, 0.55, 0.12, HUECO(), px, y + s * 0.55, 3.62, I); // jaula (boca del cable)
    const t = new THREE.Mesh(gCyl(0.16, 1.4, 12), AC); t.position.set(px, y + s * 0.55, 3.9); t.rotation.x = Math.PI / 2; I.add(t); }; // tornillo de apriete
  const PLATA = pbr(0xe8e8ea, { metalness: 1, roughness: 0.2 });
  const contactos = (px, y, cerr) => { caja(pw * 0.6, 0.25, 0.3, CU, px, y, 2.4, I); cil(0.12, 0.06, PLATA, px, y, 2.7, I, 10); const mv = caja(pw * 0.6, 0.9, 0.12, CU, px, cerr ? y - 0.25 : y - 0.6, 2.75, I); mv.rotation.x = cerr ? 0 : 0.35; cil(0.11, 0.05, PLATA, px, cerr ? y : y - 0.3, 2.72, I, 10); };
  polos.forEach((px, i) => {
    bornecaja(px, 3.4); bornecaja(px, -3.4);
    const neutroPaso = tipo !== 'iga' && tipo !== 'id' && i === 1; // PIA 1P+N: el neutro se abre a la vez que la fase, pero no lleva disparo (ni bobina ni bimetal)
    if (neutroPaso) { caja(0.2, 2.4, 0.12, CU, px, 1.75, 1.6, I); caja(0.2, 2.6, 0.12, CU, px, -1.6, 1.6, I); contactos(px, 0.45, on); return; }
    if (tipo === 'id') { // cada polo: contacto fijo y móvil con su pequeña cámara, y paso por el toroidal hacia el borne de salida
      caja(0.18, 1.2, 0.12, CU, px, 2.25, 2.2, I); contactos(px, 1.35, on); for (let k = 0; k < 5; k++) caja(pw * 0.7, 0.06, 1.1, AC, px, 1.75 + k * 0.16, 3.2, I);
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(px, 1.0, 2.6), new THREE.Vector3(px * 0.6, 0.4, 2.6), new THREE.Vector3(px * 0.45, -0.3, 2.6), new THREE.Vector3(px * 0.6, -1.2, 2.6), new THREE.Vector3(px, -2.5, 2.4)]), 20, 0.09, 6), CU); I.add(t);
      return; }
    // cámara de extinción: placas de acero con su soporte de fibra
    for (let k = 0; k < 9; k++) caja(pw * 0.95, 0.07, 2.0, AC, px, 0.75 + k * 0.2, 1.4, I);
    caja(pw, 1.95, 0.08, pbr(0x9a9a8a, { roughness: 0.8 }), px, 1.55, 3.45, I);
    // bobina del disparo magnético con su núcleo (arrollamiento de cobre)
    const nucleo = new THREE.Mesh(gCyl(0.18, 1.4, 14), AC); nucleo.position.set(px, -0.4, 4.5); I.add(nucleo);
    for (let k = 0; k < 9; k++) { const sp = new THREE.Mesh(new THREE.TorusGeometry(Math.min(0.42, pw * 0.45), 0.05, 6, 18), CU); sp.rotation.x = Math.PI / 2; sp.position.set(px, -1.05 + k * 0.15, 4.5); I.add(sp); }
    // bimetal (térmico) y trenza de cobre hasta el contacto móvil
    caja(0.12, 1.6, 0.1, pbr(0xb9a27a, { metalness: 0.8, roughness: 0.35 }), px, -2.1, 1.7, I);
    const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(px, -2.8, 1.8), new THREE.Vector3(px, -1.8, 1.1), new THREE.Vector3(px, -0.6, 1.6), new THREE.Vector3(px, 0.3, 2.3)]), 16, 0.08, 6), CU); I.add(tr);
    contactos(px, 0.45, on); // contactos: fijo (pastilla de plata) y móvil, abiertos o cerrados según la maneta
    // mecanismo de la maneta (placas de cobre troqueladas con su eje)
    caja(pw * 0.8, 1.0, 0.12, CU, px, 0.3, 5.2, I); const e = new THREE.Mesh(gCyl(0.1, pw, 10), AC); e.rotation.z = Math.PI / 2; e.position.set(px, 0.3, 5.5); I.add(e);
  });
  if (tipo === 'id') { // toroidal, relé y resistencia de prueba
    const tor = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.32, 12, 32), pbr(0x3b3f44, { roughness: 0.6 })); tor.position.set(0, -0.3, 2.6); I.add(tor);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 4, 10), CU); w.position.set(Math.cos(a) * 1.0, -0.3 + Math.sin(a) * 1.0, 2.6); w.rotation.set(0, Math.PI / 2, a); I.add(w); }
    for (const px of polos) { const c = new THREE.Mesh(gCyl(0.1, 2.0, 8), CU); c.rotation.x = Math.PI / 2; c.position.set(px * 0.45, -0.3, 2.6); I.add(c); } // fase y neutro atraviesan el toroidal
    // relé de disparo (bobina sobre carrete azul, culata de acero y empujador que suelta el mecanismo)
    { const rx = -0.9, ry = 0.9, rz = 4.3; caja(1.0, 1.1, 0.9, AC, rx, ry, rz - 0.45, I); const bob = new THREE.Mesh(gCyl(0.36, 0.8, 18), pbr(0x2c6fd6, { roughness: 0.45 })); bob.position.set(rx, ry, rz + 0.5); bob.rotation.x = Math.PI / 2; I.add(bob);
      for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 5, 18), CU); sp.position.set(rx, ry, rz + 0.2 + k * 0.12); I.add(sp); }
      const em = new THREE.Mesh(gCyl(0.08, 1.0, 8), AC); em.position.set(rx, ry + 0.9, rz + 0.5); I.add(em);
      // hilo del bobinado secundario del toroidal al relé
      const h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.7, -0.1, 2.9), new THREE.Vector3(-1.2, 0.2, 3.4), new THREE.Vector3(-1.1, 0.6, 3.9), new THREE.Vector3(rx, ry - 0.3, rz)]), 16, 0.035, 5), pbr(0xb0482a, { roughness: 0.5 })); I.add(h); }
    // circuito de prueba: resistencia (de la salida de fase a la entrada de neutro, sin pasar por el toroidal) y lámina del botón T
    { const rx = W / 2 - 0.55; const res = new THREE.Mesh(gCyl(0.12, 0.6, 10), pbr(0x6e4c2a, { roughness: 0.5 })); res.rotation.z = Math.PI / 2; res.position.set(rx - 0.2, 0.0, 4.6); I.add(res);
      const ln = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(rx + 0.15, 0, 4.6), new THREE.Vector3(rx + 0.2, 0.4, 5.3), new THREE.Vector3(rx, 0.55, 5.9)]), 10, 0.03, 5), AC); I.add(ln);
      const ln2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(rx - 0.55, 0, 4.6), new THREE.Vector3(polos[0] * 0.9, -1.6, 3.6), new THREE.Vector3(polos[0], -2.4, 2.6)]), 12, 0.03, 5), CU); I.add(ln2);
      caja(0.5, 0.08, 0.5, AC, rx, 0.55, 5.85, I); } // lámina de contacto bajo el botón
  }
  const clip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), AC); clip.position.set(-W / 2 + 0.35, -3.9, 0.6); I.add(clip); // muelle del clip DIN
  return I;
}
// Marcado impreso del frente de la aparamenta (textura propia, sin marcas comerciales)
function frenteDINTex(tipo, mods, W, o) {
  const k = `fDIN|${tipo}|${o.In}|${o.curva}|${o.circ}|${mods}`; if (tc.has(k)) return tc.get(k);
  const Wp = W - 0.1, Hp = 4.0, cw = Math.round(Wp * 150), ch = 600; const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d');
  const X = (x) => ((x + Wp / 2) / Wp) * cw, Y = (y) => ((Hp / 2 - y) / Hp) * ch; const ink = '#2f353b';
  const T = (t, x, y, px, col = ink, peso = 'bold') => { g.fillStyle = col; g.font = `${peso} ${px}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X(x), Y(y)); };
  const R = (x, y, w, h) => { g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(X(x - w / 2), Y(y + h / 2), (w / Wp) * cw, (h / Hp) * ch); };
  g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(X(-Wp / 2 + 0.06), Y(-0.55), cw - X(-Wp / 2 + 0.06) * 2, Y(-1.95) - Y(-0.55)); // zona del marcado (ligeramente mate)
  T('I-ON', 0, 1.72, 30, '#c81e1e'); T('O-OFF', 0, -0.55, 28, '#2f9e44');
  const In = o.In || (tipo === 'id' ? 40 : tipo === 'iga' ? 25 : 16);
  if (tipo === 'id') {
    T(`${In} A`, -0.55, -0.92, 46); T('IΔn 0,03 A', 0.55, -0.92, 30); R(-0.85, -1.33, 0.75, 0.3); T('AC', -0.85, -1.33, 26);
    g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const xx = -0.3 + i * 0.03, yy = -1.33 + Math.sin(i / 20 * Math.PI * 2) * 0.09; i ? g.lineTo(X(xx), Y(yy)) : g.moveTo(X(xx), Y(yy)); } g.stroke(); // tipo AC (alterna)
    T('230 V~  50 Hz', 0.75, -1.33, 22, ink, '600'); T('UNE-EN 61008-1', 0, -1.62, 22, ink, '600'); T('Pulse T cada mes', 0, -1.85, 20, '#596067', '600');
  } else {
    const cal = `${tipo === 'iga' ? 'C' : (o.curva || 'C')}${In}`; T(cal, 0, -0.95, mods === 2 ? 56 : 48);
    if (mods === 2) { R(-0.9, -1.36, 0.85, 0.3); T('6000', -0.9, -1.36, 24); R(0.05, -1.36, 0.3, 0.3); T('3', 0.05, -1.36, 22); T('230/400 V~', 0.95, -1.36, 22, ink, '600'); }
    else { R(-0.3, -1.33, 0.8, 0.28); T('6000', -0.3, -1.33, 22); R(0.45, -1.33, 0.3, 0.28); T('3', 0.45, -1.33, 20); }
    T(mods === 2 ? 'UNE-EN 60898-1' : '230 V~', 0, -1.6, 21, ink, '600'); T(o.circ ? o.circ : mods === 2 ? 'IGA' : 'UNE-EN 60898', 0, -1.84, o.circ ? 26 : 18, o.circ ? '#1f5fd6' : ink, o.circ ? 'bold' : '600');
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tc.set(k, tx); return tx;
}
export function modulo3D(tipo, o = {}) {
  // Perfil DIN real (como Hager, Schneider iC60 o Legrand DX³): cuerpo de 85 mm con escalón frontal de 45 mm, bornes de
  // caja arriba (ENTRADA 1 · N) y abajo (SALIDA 2 · N) con su tornillo PZ2 hundido y la boca del cable, palanca con
  // estrías e I-ON / O-OFF, calibre y curva impresos bajo una ventana, y la pestaña de enganche al carril; el
  // diferencial lleva además el botón T de prueba.
  const mods = tipo === 'iga' || tipo === 'id' ? 2 : 1; const W = mods * 1.8 - 0.06; const G = new THREE.Group();
  const B = pbr(0xf1f1ed, { roughness: 0.42, clearcoat: 0.15 });
  const cu = new THREE.Mesh(cuerpoDIN(W), B); cu.castShadow = true; cu.receiveShadow = true; G.add(cu);
  for (let i = 1; i < mods; i++) { const J = pbr(0xd9d9d3, { roughness: 0.6 }); const jx = -W / 2 + i * 1.8 - 0.03; caja(0.04, 8.4, 4.4, J, jx, 0, 0.02, G); caja(0.04, 4.4, 1.98, J, jx, 0, 4.4, G); } // junta entre módulos (sigue el perfil)
  const on = o.on !== false;
  // frente de 45 mm (y de −2,05 a 2,05, z = 6,4), como un Resi9 / Acti9 / Hager: hueco de la palanca arriba, palanca
  // corta con estrías, I-ON / O-OFF, ventanilla del indicador y, debajo, el marcado impreso (calibre y curva, poder de
  // corte en su recuadro, clase de limitación, tensión, norma y símbolo); el diferencial, IΔn, tipo AC y botón T.
  const lw = Math.min(1.2, W - 0.45); const YP = 0.55;
  const hueco = new THREE.Mesh(geo(`huecoPal${lw}`, () => new THREE.ExtrudeGeometry(rectRedondo(lw + 0.2, 1.75, 0.2), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 })), MAT.hueco()); hueco.position.set(0, YP, 6.36); G.add(hueco);
  const colP = tipo === 'id' ? 0x1f5fd6 : tipo === 'iga' ? 0xb3121f : 0x2e3135;
  const lev = new THREE.Group(); lev.name = 'palanca'; lev.position.set(0, YP, 6.2); lev.rotation.x = on ? -0.42 : 0.42; G.add(lev);
  const MP = pbr(colP, { roughness: 0.35, clearcoat: 0.35 });
  const eje = new THREE.Mesh(gCyl(0.32, lw, 16), MP); eje.rotation.z = Math.PI / 2; lev.add(eje); // tambor de la palanca
  const lb = bloqueRedondo(lw, 0.55, 0.55, 0.2, MP, lev, 0.06); lb.position.set(0, 0, 0.62); // mango
  const pu = bloqueRedondo(lw, 0.7, 0.18, 0.25, MP, lev, 0.06); pu.position.set(0, 0.06, 0.98); // cabeza más ancha para el dedo
  for (let k = 0; k < 4; k++) caja(lw - 0.18, 0.05, 0.05, pbr(colP, { roughness: 0.7 }), 0, -0.18 + k * 0.12, 1.08, lev); // estrías
  { const kk = `frenteDIN|${tipo}|${o.In}|${o.curva}|${o.circ}|${mods}`; if (!mc.has(kk)) { const mm = new THREE.MeshBasicMaterial({ map: frenteDINTex(tipo, mods, W, o), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); mm.userData.compartido = true; mc.set(kk, mm); }
    const fr = new THREE.Mesh(geo(`pDIN${W}`, () => new THREE.PlaneGeometry(W - 0.1, 4.0)), mc.get(kk)); fr.position.set(0, 0, 6.405); G.add(fr); }
  if (tipo === 'id') { const bt = cil(0.3, 0.2, MAT.amarillo(), W / 2 - 0.42, YP, 6.4, G, 20); void bt; rotulo('T', 0.42, 0.42, W / 2 - 0.42, YP, 6.61, G, { color: '#1d2329', w: 48, h: 48, font: 'bold 40px Arial, sans-serif' }); cil(0.36, 0.03, MAT.hueco(), W / 2 - 0.42, YP, 6.39, G, 20); }
  if (o.disparado) caja(0.3, 0.22, 0.05, mat(0xe02020, { emissive: 0xff0000, emissiveIntensity: 0.8 }), W / 2 - 0.3, 1.78, 6.4, G);
  // pestaña de enganche al carril (abajo) con su ranura para el destornillador
  caja(Math.min(1.0, W - 0.5), 0.5, 0.9, pbr(0x8d949a, { roughness: 0.55 }), 0, -4.45, 0.15, G); caja(0.5, 0.08, 0.05, MAT.hueco(), 0, -4.6, 1.06, G);
  // indicador de contactos en su ventanilla (rojo = cerrado I-ON, verde = abierto O-OFF)
  caja(0.36, 0.2, 0.04, mat(on ? 0xd61f1f : 0x2f9e44, { roughness: 0.4 }), -W / 2 + 0.33, 1.78, 6.38, G);
  caja(0.44, 0.28, 0.03, pbr(0xeef4f8, { roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }), -W / 2 + 0.33, 1.78, 6.41, G);
  for (const sy of [-1, 1]) for (let k = 0; k < 4; k++) caja(W - 0.25, 0.05, 0.03, pbr(0xdcdcd6, { roughness: 0.6 }), 0, sy * (3.65 + k * 0.15), 4.42, G);
  caja(W - 0.1, 0.05, 0.6, pbr(0xd0d0ca, { roughness: 0.5 }), 0, 4.22, 3.6, G); caja(W - 0.1, 0.05, 0.6, pbr(0xd0d0ca, { roughness: 0.5 }), 0, -4.22, 3.6, G); // ranuras de la peineta (arriba y abajo)
  const polos = mods === 2 ? [-0.9, 0.9] : [-0.45, 0.45];
  polos.forEach((px, i) => {
    const n = i === 1; const col = n ? '#1f5fd6' : '#7a4a22';
    for (const [y, mk] of [[3.4, n ? 'N' : '1'], [-3.4, n ? 'N' : '2']]) {
      cil(0.36, 0.04, MAT.hueco(), px, y, 4.38, G, 16); // pozo del tornillo
      tornillo(px, y, 4.3, G, 0.26, 'pz'); cil(0.36, 0.03, MATS.acero(), px, y, 4.27, G, 18); // tornillo imperdible con su arandela
      caja(0.62, 0.42, 0.6, MAT.hueco(), px, y + (y > 0 ? 0.62 : -0.62), 3.3, G); // boca del borne de caja
      caja(0.46, 0.06, 0.4, MATS.acero(), px, y + (y > 0 ? 0.62 : -0.62), 3.42, G); // jaula del borne
      rotulo(mk, 0.5, 0.42, px, y > 0 ? 2.6 : -2.6, 4.46, G, { color: col, w: 64, h: 52, font: 'bold 44px Arial, sans-serif' });
    }
  });
  if (o.interior) { // por dentro (despiece): la carcasa se vuelve translúcida y se ve el mecanismo, como en la foto de un PIA abierto
    const carcasa = new THREE.Group(); carcasa.name = 'carcasa'; while (G.children.length) carcasa.add(G.children[0]); G.add(carcasa);
    const interior = interiorModulo(tipo, mods, W, polos, on); interior.name = 'interior'; G.add(interior); G.userData.partes = { carcasa, interior };
  }
  return G;
}
// Cuadro de superficie de 12 módulos: fondo, paredes, carril DIN y barra de tierra (sin aparamenta)
export function cuadro3D(w = 30, h = 24) {
  const G = new THREE.Group(); const B = MAT.blanco();
  caja(w, h, 1.2, B, 0, 0, 0, G); caja(w, 1.2, 8, B, 0, h / 2 - 0.6, 0, G); caja(w, 1.2, 8, B, 0, -h / 2 + 0.6, 0, G); caja(1.2, h, 8, B, -w / 2 + 0.6, 0, 0, G); caja(1.2, h, 8, B, w / 2 - 0.6, 0, 0, G);
  { // carril DIN 35 × 7,5 mm (perfil de sombrero) con ranuras alargadas
    const sh = new THREE.Shape(); const P = [[-1.75, 0], [-1.75, 0.1], [-1.25, 0.1], [-1.25, 0.75], [1.25, 0.75], [1.25, 0.1], [1.75, 0.1], [1.75, 0], [1.15, 0], [1.15, 0.65], [-1.15, 0.65], [-1.15, 0]];
    P.forEach(([y, z], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 23, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(11.5, 1, 1.2);
    const rail = new THREE.Mesh(g, pbr(0xc9ced3, { metalness: 0.9, roughness: 0.32 })); rail.castShadow = true; rail.receiveShadow = true; G.add(rail);
    for (let i = 0; i < 9; i++) caja(1.5, 0.5, 0.03, MAT.hueco(), -10 + i * 2.5, 1, 1.95, G);
  }
  caja(6, 1.2, 1, MAT.laton(), 12, 8.6, 1.2, G); for (let i = 0; i < 4; i++) tornillo(9.8 + i * 1.5, 8.6, 2.2, G, 0.22, 'plano');
  for (const sx of [9.5, 14.5]) caja(0.6, 1.6, 1.2, pbr(0x2f9e44, { roughness: 0.5 }), sx, 8.6, 0.6, G); // soportes aislantes de la barra de tierra
  simbolo('tierra', 1.1, 8.2, 8.6, 1.26, G, '#2f9e44');
  return G;
}

// ---------------------------------------------------------------- herramientas (punta en el origen, cuerpo hacia +z)
// Las herramientas son las del kit 3D compartido (kit3d/herramientas.js): mismos modelos realistas que en «Actividades».
const MANGO = () => mat(0xd6261c, { roughness: 0.55 });
const KIT_ID = { alicate: 'alicate_universal', corte: 'alicate_corte', punta: 'alicate_punta' };
export function idKit(id, punta = 'PZ1') { if (id !== 'destornillador') return KIT_ID[id] || id; return punta.startsWith('plano') ? 'destornillador_plano' : punta.startsWith('PH') ? 'destornillador_ph' : punta.startsWith('PZ') ? 'destornillador_pz' : 'destornillador_torx'; }
export function punta3D(tipo, par, z = 0) { // punta suelta (muestrario): la misma geometría que la del destornillador del kit
  const g = puntaKit(tipo); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); g.position.z = z; par?.add(g); return g;
}
export function herramienta3D(id, o = {}) {
  const k = kitHerr(idKit(id, o.punta || 'PZ1'), { punta: o.punta || 'PZ1' });
  if (k) { k.userData.id = id; k.traverse((m) => { if (m.isMesh) m.castShadow = true; }); return k; }
  const G = new THREE.Group();
  if (id === 'epi') { const gl = pbr(0xbfe3ff, { transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1 }); bloqueRedondo(14, 4.5, 0.3, 1.8, gl, G, 0.1); caja(0.6, 1, 12, MAT.grisOsc(), -7, 0.8, -12, G); caja(0.6, 1, 12, MAT.grisOsc(), 7, 0.8, -12, G); const gu = bloqueRedondo(8, 11, 2.2, 2.5, pbr(0xffd21e, { roughness: 0.8, sheen: 1, sheenColor: 0xffffff }), G, 0.4); gu.position.set(0, -12, 0); }
  else if (id === 'grapa') { G.add(grapaKit(16)); }
  else { cil(1.2, 10, MANGO(), 0, 0, 0, G, 12); }
  G.userData.id = id; return G;
}
