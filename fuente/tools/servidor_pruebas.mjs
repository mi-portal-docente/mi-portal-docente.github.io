// grok-mejoras-dic · fase 6: si no se da PORTAL_BASE, las pruebas levantan su propio servidor de la web (puerto libre)
// en vez de suponer que hay uno en el 8777 (por eso fallaban viv_conectar_e2e y act_examen_e2e).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { SITE } from './rutas.mjs';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.ino': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg' };
/** Devuelve { base, cerrar }: PORTAL_BASE si está definida; si no, un servidor estático de SITE en 127.0.0.1. */
export async function webDePruebas() {
  if (process.env.PORTAL_BASE) return { base: process.env.PORTAL_BASE, cerrar: () => {} };
  const srv = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
      const f = normalize(join(SITE, p)); if (!f.startsWith(normalize(SITE))) { res.writeHead(403); return res.end(); }
      const d = await readFile(f); res.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream' }); res.end(d);
    } catch (e) { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${srv.address().port}/index.html`, cerrar: () => srv.close() };
}
