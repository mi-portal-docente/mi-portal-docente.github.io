// Genera e5/iconos.js: iconos de Lucide (licencia ISC, como el resto del portal) que usa el E5 y no están en ui/iconos-datos.js.
// Así no se toca el archivo generado compartido. Uso: npm pack lucide-static@1.72.0 && tar xzf … && LUCIDE=./package node iconos-gen-e5.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ICONOS } from '../../ui/iconos-datos.js';
const dir = process.env.LUCIDE || '/tmp/luce5/package';
const nodes = JSON.parse(readFileSync(join(dir, 'icon-nodes.json'), 'utf8'));
const ver = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
const QUIERO = ['hand-coins', 'wheat', 'heart-pulse', 'equal', 'droplets', 'scale', 'thermometer-sun', 'handshake', 'package-search', 'git-fork', 'thumbs-up', 'thumbs-down', 'swords',
  'gauge', 'battery-charging', 'mouse-pointer-click', 'printer', 'gamepad-2', 'image-plus', 'upload', 'trash', 'move', 'spline', 'unlink', 'plus', 'minus', 'arrow-right', 'arrow-down', 'cloud', 'network', 'bot', 'shield-check', 'globe', 'server', 'laptop', 'sprout', 'store', 'package', 'tag', 'hard-hat', 'mail', 'send', 'trophy', 'building', 'user-round', 'info', 'megaphone', 'rocket', 'message-circle', 'lightbulb', 'sofa', 'armchair', 'briefcase', 'check', 'circle-check', 'circle-x', 'lock', 'lock-open', 'pencil', 'arrow-left', 'eye', 'calculator', 'fire-extinguisher', 'cross', 'presentation', 'list-checks', 'triangle-exclamation-point', 'image', 'x', 'grip-vertical', 'circle', 'factory', 'graduation-cap', 'sun', 'recycle', 'fish', 'trees', 'landmark', 'arrow-left-right', 'circle-dashed', 'hand', 'door-open'];
const falta = QUIERO.filter((n) => !nodes[n]); if (falta.length) throw new Error('No existen en Lucide: ' + falta.join(', '));
const nuevos = QUIERO.filter((n) => !ICONOS[n]);
const svg = (n) => nodes[n].map(([tag, at]) => `<${tag} ${Object.entries(at).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
writeFileSync(new URL('./iconos.js', import.meta.url), `// Generado por iconos-gen-e5.mjs — no editar a mano.
// Iconos de Lucide ${ver} (https://lucide.dev) · Licencia ISC (vendor/LICENCIAS-iconos.txt). Solo los que no están en ui/iconos-datos.js.
import { ic } from '../../ui/iconos.js';
const E5I = ${JSON.stringify(Object.fromEntries(nuevos.map((n) => [n, svg(n)])), null, 0).replace(/","/g, '",\n"')};
const ATR = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
export const ic5 = (n, cls = '') => ic(n, cls) || (E5I[n] ? \`<svg class="ic\${cls ? ' ' + cls : ''}" \${ATR}>\${E5I[n]}</svg>\` : '');
`);
console.log(nuevos.length + ' iconos nuevos: ' + nuevos.join(' '));
