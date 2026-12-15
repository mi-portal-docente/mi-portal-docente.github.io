
## Fase 6 — Limpieza (hecho)
- `acceso_test.mjs`: ahora cuenta `PRACTICES.length + 3` tarjetas (modo libre, Código de colores, Encuentra la avería). 28 OK.
- `viv_conectar_e2e.mjs` y `act_examen_e2e.mjs`: el fallo era del entorno (sin servidor en 8777). Nuevo `servidor_pruebas.mjs` arranca un servidor estático propio si no hay `PORTAL_BASE`. Pasan solos.
- `npm test` (`pruebas_unitarias.mjs`): todas las pruebas unitarias (285 node:test + 14 scripts Node). Las de navegador y las de reglas (emulador) siguen aparte.
- 390 px y teclado: modo `MOVIL=1` en `e2e/revision_lab_e2e.mjs` y `e2e/escape_rubrica_e2e.mjs` (viewport 390×844, sin desbordamiento horizontal, foco + Enter). Todas las pantallas cambiadas: 390/390.
- Arreglo: en móvil la rúbrica del escape apilaba los niveles en columna; ahora cada criterio ocupa una fila y los niveles van debajo en línea (solo CSS, <700 px). Captura `comparar_grok_f6_rubrica_movil.png`; resto en `capturas-diseno/grok_f6_movil/`.
