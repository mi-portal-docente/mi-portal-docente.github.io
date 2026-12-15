# Propuestas de seguridad (grok-mejoras-dic · fase 4) — NADA de esto está activado

Son propuestas para que el profesor decida. No se ha activado App Check, ni Cloud Functions, ni se ha cambiado
el plan de Firebase. Precios comprobados en la documentación de Firebase/Google Cloud el 16/12/2026; revisarlos antes de activar.

## 1. Limitar en el servidor los intentos de PIN (alumno y guardián)

**Hoy**: el PIN se comprueba en las reglas comparando huellas (SHA-256). Las reglas no pueden contar fallos:
un intento fallido no deja rastro en la base de datos, así que solo el navegador frena los intentos.
Con 4 cifras hay 10 000 combinaciones; con 6, un millón (por eso los PIN **nuevos** ya piden 6–8 cifras en esta rama;
los de 4 que ya existen siguen valiendo hasta que el profesor los reinicie).

### Opción A · App Check con reCAPTCHA Enterprise (barata, no cuenta intentos)
- Qué hace: Firestore solo acepta peticiones que vengan del portal publicado (no de un script). Invisible para el alumno.
- Qué NO hace: no limita cuántos PIN prueba alguien desde el propio portal. Sube mucho el coste de un ataque automático.
- Coste: reCAPTCHA Enterprise gratis hasta **10 000 evaluaciones al mes** por organización. El token se renueva
  2 veces por hora por navegador abierto: unos 30 alumnos × 2 h/día × 2 × 20 días ≈ 2 400/mes (dentro de lo gratis).
  Por encima: 8 $ fijos al mes hasta 100 000. Sin cuenta de facturación, al pasar de 10 000 deja de funcionar
  hasta el mes siguiente (peligro: el portal dejaría de abrir si se exige App Check) → poner TTL del token largo.
- Pasos: 1) Consola Google Cloud → reCAPTCHA → crear clave de sitio web (puntuación) para el dominio del portal.
  2) Firebase → App Check → registrar la app web con esa clave. 3) Añadir `initializeAppCheck(app, { provider:
  new ReCaptchaEnterpriseProvider(clave), isTokenAutoRefreshEnabled: true })` en `src/portal/fb.js` (la clave de sitio
  es pública). 4) Publicar y dejar App Check en modo «supervisar» 1–2 semanas mirando las métricas.
  5) Solo entonces «Aplicar» en Firestore. Los emuladores usan el token de depuración.

### Opción B · Comprobar el PIN en una Cloud Function con contador (cuenta intentos de verdad)
- Qué hace: el navegador manda grupo, nº y PIN a una función; la función guarda los fallos en `intentosPin/{grupo_nº}`
  (solo ella escribe) y bloquea 15 min tras 5 fallos; si acierta, crea la sesión con el SDK de administración.
  Igual para el PIN del guardián (`intentosGuardian/{alumno}`).
- Coste: requiere el plan **Blaze** (de pago por uso, con tarjeta). Cloud Functions incluye 2 millones de llamadas
  gratis al mes; un centro usa unos cientos al día → 0 € previsto. Recomendable poner una alerta de presupuesto de 1 €.
- Pasos: 1) Pasar el proyecto a Blaze y crear alerta de presupuesto. 2) Escribir `functions/entrarAlumno` y
  `functions/abrirPuerta` (Node, con pruebas en el emulador). 3) Cambiar las reglas: `sesiones` y `escapeAbre` por PIN
  solo las crea la función. 4) Cambiar `entrarComoAlumno()` y el PIN del guardián para llamar a la función.
  5) Probar con los emuladores (functions + firestore + auth) y publicar en una hora sin clase.
- Trabajo estimado: 1–2 días con pruebas. Es un cambio de cómo se entra: necesita revisión antes de publicar.

**Recomendación**: A primero (barata y reversible); B si el profesor ve intentos raros o quiere bloqueo real.

## 2. Altas nuevas: que el profesor vea y confirme los números de lista sin PIN

**Hoy**: un nº de lista que aún no tiene PIN se lo queda el primero que entra con el código del grupo.
**Propuesta** (no implementada; cambia cómo entra el alumnado la primera vez):
1. El primer acceso de un nº sin PIN crea `pines/{grupo_nº}` con `pendiente: true` (las reglas ya permiten el resto).
2. Mientras esté pendiente, el alumno ve «Esperando a que el profesor confirme tu número» y no ve tareas ni entrega nada
   (reglas: `alumnoOk()` exige que el PIN no esté pendiente).
3. En el panel «Usuarios» aparece «Altas por confirmar» con nº, hora y dispositivo (sin nombres) y dos botones:
   **Confirmar** (quita `pendiente`) o **Rechazar** (borra el PIN y cierra esa sesión; el nº queda libre).
4. Opción por grupo «Confirmar altas automáticamente» (como hoy) para no frenar la primera clase.
- Ventaja: nadie se queda el número de otro sin que el profesor lo vea. Inconveniente: la primera clase hay que
  confirmar a todos (un botón «Confirmar todas» lo resuelve).
- Necesita reglas nuevas (pines.pendiente, alumnoOk) con pruebas del emulador: decisión del profesor.
