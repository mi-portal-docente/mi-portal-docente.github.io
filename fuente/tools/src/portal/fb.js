// Inicialización de Firebase (SDK modular empaquetado con la web: sin CDN).
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, setLogLevel } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider } from 'firebase/app-check';
import { configAppCheck } from '../lms/appcheck.js';

export function iniciarFirebase(cfg) {
  const app = initializeApp(cfg);
  // App Check (anti-robots): apagado hasta que el profesor ponga la clave de sitio en js/app-check-config.js. Va antes de
  // Auth y Firestore para que sus peticiones lleven el token. Si falla, la web sigue igual (la decisión la toma la consola).
  const ac = configAppCheck(window.PORTAL_APPCHECK, cfg, window.PORTAL_FIREBASE_EMU);
  if (ac) {
    try { initializeAppCheck(app, { provider: ac.proveedor === 'v3' ? new ReCaptchaV3Provider(ac.clave) : new ReCaptchaEnterpriseProvider(ac.clave), isTokenAutoRefreshEnabled: true }); } catch (e) { /* sigue sin App Check */ }
  }
  const auth = getAuth(app);
  auth.languageCode = 'es';
  const db = initializeFirestore(app, {});
  setLogLevel('silent');
  // Emuladores locales: solo para pruebas y solo con proyectos «demo-…» (nunca en el proyecto real).
  const emu = window.PORTAL_FIREBASE_EMU;
  if (emu && /^demo-/.test(cfg.projectId)) {
    connectAuthEmulator(auth, emu.auth, { disableWarnings: true });
    connectFirestoreEmulator(db, emu.firestoreHost, emu.firestorePort);
  }
  return { app, auth, db };
}
