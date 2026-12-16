/* App Check (anti-robots) del portal, con reCAPTCHA. APAGADO mientras «claveSitio» esté vacía: la web funciona como siempre.
   La clave de sitio de reCAPTCHA NO es secreta (va en la web), pero la pones tú: no se guarda en firebase-config.js.
   Cómo activarlo, paso a paso: LEEME.txt, apartado «APP CHECK (ANTI-ROBOTS)».
     proveedor: 'enterprise' (reCAPTCHA Enterprise, el que recomienda Firebase) o 'v3' (reCAPTCHA v3). */
window.PORTAL_APPCHECK = {
  proveedor: 'enterprise',
  claveSitio: ''
};
