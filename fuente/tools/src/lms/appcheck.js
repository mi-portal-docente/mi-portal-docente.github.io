// grok-mejoras-dic · segunda vuelta: App Check (anti-robots) con reCAPTCHA. Función pura: decide si se activa.
// Solo con una clave de sitio puesta en js/app-check-config.js (window.PORTAL_APPCHECK) y nunca con los emuladores ni con
// proyectos «demo-…» (pruebas). Si falta algo o no es válido, devuelve null y la web funciona como siempre.
export const PROVEEDORES_APPCHECK = ['enterprise', 'v3'];
export function configAppCheck(ac, cfg, emu) {
  if (!ac || typeof ac !== 'object') return null;
  const clave = typeof ac.claveSitio === 'string' ? ac.claveSitio.trim() : '';
  if (!/^[\w-]{20,100}$/.test(clave)) return null;
  if (!cfg?.projectId || /^demo-/.test(cfg.projectId) || emu) return null;
  const proveedor = PROVEEDORES_APPCHECK.includes(ac.proveedor) ? ac.proveedor : 'enterprise';
  return { proveedor, clave };
}
