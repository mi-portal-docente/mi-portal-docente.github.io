# Importar elementos en JSON · formato `superprofe/elemento@1`

En **Trabajo de clase** (profesor) → botón **📥 Importar JSON**: pega el JSON (o abre un archivo `.json`),
pulsa **Validar y ver** y, si no hay errores, **Guardar como borrador**. Nada se publica solo: el elemento
queda en *Borrador* hasta que lo publiques.

* Se puede pegar **un elemento**, **una lista** `[ {…}, {…} ]` o `{ "elementos": [ … ] }` (máximo 50).
* Los errores salen en castellano con la ruta del fallo (p. ej. `preguntas[2].correcta`).
* **⬇ Exportar JSON** (menú ⋮ de cada elemento o botón «JSON» del editor) da el JSON de cualquier
  elemento: sirve de copia de seguridad y de plantilla. Los exámenes exportados **incluyen las soluciones**.
* Solo los ejemplos de este archivo marcados como `json` se comprueban en las pruebas automáticas
  (`plataforma_test.mjs`): tienen que ser siempre válidos.

## Campos comunes

| Campo | Obligatorio | Qué es |
|---|---|---|
| `formato` | no | `"superprofe/elemento@1"` |
| `tipo` | sí | `tarea`, `examen`, `material`, `pregunta`, `cuestionario` (formulario externo), `actividad`, `practica`, `proyecto` y los tipos de los motores (más abajo) |
| `titulo` | sí | máximo 150 caracteres |
| `instrucciones` | no | texto; `**negrita**`; los enlaces se ven como enlaces; párrafos con línea en blanco (`\n\n`) |
| `enlaces` | no | `[ { "titulo": "…", "url": "https://…" } ]` (también `materiales/…` o `#…` del portal) |
| `puntos` | no | 0–1000. Sin puntos = sin calificar |
| `fechaEntrega` | no | `"2026-11-20T23:59"` (hora de Madrid) |
| `criterio` | no | criterio de evaluación, sin espacios: `"eee_c1_1"` |
| `categoria` | no | categoría del cuaderno: `examenes`, `tareas`, `proyectos`, `practicas` |
| `rubrica` | no | `[ { "criterio": "Contenido", "puntos": 4 } ]` |
| `opciones` | no | solo `pregunta`: opciones de respuesta (sin opciones = respuesta corta) |
| `nota` | no | nota privada para el profesor |

## Tarea

```json
{
  "formato": "superprofe/elemento@1",
  "tipo": "tarea",
  "titulo": "Ejemplo de tarea",
  "instrucciones": "Escribe aquí lo que tienen que hacer.\n\nPuedes usar **negrita**.",
  "enlaces": [ { "titulo": "Documento de apoyo", "url": "https://example.com/apuntes.pdf" } ],
  "puntos": 10,
  "fechaEntrega": "2026-11-20T23:59",
  "criterio": "eee_c1_1",
  "rubrica": [ { "criterio": "Contenido", "puntos": 6 }, { "criterio": "Presentación", "puntos": 4 } ]
}
```

### Rúbrica por niveles y criterios «en clase» (fase 10)

Cada fila de `rubrica` puede llevar `niveles`: los descriptores de los 4 niveles de la vista de corrección
(Insuficiente → Excelente; cada nivel vale `puntos · nivel / 4`). Con `"clase": true` el criterio lo evalúa el
profesor en clase: aparece en la rúbrica pero **no puntúa** en la corrección (no lleva `puntos`).

```json
{ "tipo": "tarea", "titulo": "Informe del proyecto", "puntos": 10,
  "rubrica": [
    { "criterio": "Contenido", "puntos": 6, "niveles": ["Incompleto", "Lo básico", "Completo", "Completo y ampliado"] },
    { "criterio": "Presentación", "puntos": 4 },
    { "criterio": "Exposición oral", "clase": true }
  ] }
```
En el editor, una línea por criterio: `Contenido | 6 | Incompleto; Lo básico; Completo; Completo y ampliado`,
`Presentación | 4` o `Exposición oral | clase`.

## Material y pregunta (varios a la vez)

```json
[
  { "tipo": "material", "titulo": "Ejemplo de material", "enlaces": [ { "titulo": "Vídeo", "url": "https://www.youtube.com/watch?v=xxxxxxxxxxx" } ] },
  { "tipo": "pregunta", "titulo": "Ejemplo de pregunta con opciones", "opciones": ["Opción A", "Opción B"], "puntos": 1 }
]
```

## Examen (tarea de cuestionario autocorregida)

`examen`: `abre` y `cierra` (fecha y hora), `limiteMin` (minutos o `null`), `barajar` (true/false).
Si no pones fechas, se abre mañana durante 24 h (lo cambias al editar). Cada pregunta: `id` (opcional),
`tipo`, `enunciado`, `puntos` (1 por defecto), `criterio` (opcional) y los campos de su tipo:

| `tipo` | Campos | Corrección |
|---|---|---|
| `test` | `opciones` (2–8 textos), `correcta` (nº de la buena, **empezando en 0**) | todo o nada |
| `vf` | `correcta`: `true` / `false` | todo o nada |
| `corta` | `aceptadas`: lista de respuestas válidas (sin tildes ni mayúsculas); vacía = la corriges tú | todo o nada / manual |
| `emparejar` | `pares`: `[["izquierda", "derecha"], …]` (2–12); `distractores` (opcional): opciones de la derecha que no van con ninguna | **parcial**: cada pareja bien hecha |
| `ordenar` | `elementos`: lista **en el orden correcto** (2–12); al alumno le salen desordenados | **parcial**: cada posición correcta |
| `huecos` | `texto` con los huecos entre `[[ ]]`; otras respuestas válidas con `|`: `"La ley de [[Ohm]] relaciona [[intensidad|corriente]]"` | **parcial**: cada hueco |
| `numerica` | `valor`, `tolerancia` (0 por defecto), `modo`: `"abs"` (±) o `"pct"` (en %), `unidad` (opcional) | todo o nada |
| `zonas` | `imagen` (https://…, `materiales/…` o `img/…`), `alt` (descripción), `zonas`: `[{ "x": 10, "y": 20, "w": 15, "h": 10, "nombre": "…", "correcta": true }]` en **% de la imagen** (origen arriba a la izquierda). El alumno pulsa un punto | todo o nada |

Modo examen: `"examen": { …, "pantallaCompleta": true }` → el examen se abre a pantalla completa y se anota
cada salida de la pestaña o de la pantalla completa (hora y duración). Lo ve solo el profesor, en el
cuaderno (casilla del alumno). **Es informativo: no anula ni puntúa nada.**

```json
{
  "formato": "superprofe/elemento@1",
  "tipo": "examen",
  "titulo": "Ejemplo de examen",
  "puntos": 10,
  "examen": { "abre": "2026-11-20T09:00", "cierra": "2026-11-20T10:00", "limiteMin": 30, "barajar": true },
  "preguntas": [
    { "id": "q1", "tipo": "test", "enunciado": "Pregunta de ejemplo con opciones", "opciones": ["Opción A", "Opción B", "Opción C"], "correcta": 1, "criterio": "eee_c1_1" },
    { "id": "q2", "tipo": "vf", "enunciado": "Afirmación de ejemplo", "correcta": true },
    { "id": "q3", "tipo": "corta", "enunciado": "Pregunta de respuesta corta de ejemplo", "aceptadas": ["respuesta"] }
  ]
}
```

### Examen con los tipos nuevos (modo examen)

```json
{
  "formato": "superprofe/elemento@1",
  "tipo": "examen",
  "titulo": "Ejemplo con los tipos nuevos",
  "examen": { "limiteMin": 20, "barajar": true, "pantallaCompleta": true },
  "preguntas": [
    { "tipo": "emparejar", "enunciado": "Une cada magnitud con su unidad", "puntos": 2, "pares": [["Magnitud A", "Unidad A"], ["Magnitud B", "Unidad B"], ["Magnitud C", "Unidad C"]], "distractores": ["Unidad D"], "criterio": "eee_c1_1" },
    { "tipo": "ordenar", "enunciado": "Ordena los pasos", "puntos": 2, "elementos": ["Primer paso", "Segundo paso", "Tercer paso"] },
    { "tipo": "huecos", "enunciado": "Completa la frase", "texto": "Texto con un [[hueco]] y otro [[hueco2|alternativa]].", "puntos": 2 },
    { "tipo": "numerica", "enunciado": "Calcula el valor", "valor": 2.5, "tolerancia": 5, "modo": "pct", "unidad": "A" },
    { "tipo": "zonas", "enunciado": "Pulsa sobre la zona indicada", "imagen": "img/fotos/eee.webp", "alt": "Foto de ejemplo", "zonas": [{ "x": 30, "y": 30, "w": 40, "h": 40, "nombre": "Centro", "correcta": true }] }
  ]
}
```

## Banco de preguntas (por asignatura)

«Trabajo de clase» → **🗄 Banco de preguntas**. Se pegan **preguntas** (no elementos): una lista con el mismo
formato que las `preguntas` de un examen, y **cada una con su `criterio`** (o un criterio por defecto para todas).
También se pueden copiar las preguntas de un examen ya hecho. **Generar examen**: eliges cuántas preguntas al
azar quieres de cada criterio y se crea un examen en borrador. En el editor de exámenes, **🗄 Del banco…** añade
preguntas sueltas. «Exportar el banco» da este mismo formato:

```text
{ "preguntas": [
  { "tipo": "vf", "enunciado": "Afirmación de ejemplo", "correcta": true, "criterio": "eee_c1_1" },
  { "tipo": "test", "enunciado": "Pregunta de ejemplo", "opciones": ["A", "B"], "correcta": 0, "criterio": "eee_c1_2" }
] }
```

**v5 · campos opcionales del banco** (19/11/2026):

| Campo | Qué es |
|---|---|
| `tema` | Tema o SA de la pregunta (texto, 120 letras). Sirve para filtrar y para las plantillas. |
| `dificultad` | 1 (básica), 2 (media) o 3 (avanzada); también vale `"básica"`, `"media"`, `"avanzada"`. Los exámenes de plantilla salen ordenados de menos a más difícil. |
| `apartados` | Solo en `abierta`: `[{ "texto": "Plantea", "puntos": 0.5 }, { "texto": "Resuelve", "puntos": 1 }]`. Es su rúbrica: el profesor puntúa cada apartado con botones de subniveles. Cada apartado puede llevar `"paso": 0.25` (botones 0 · 0,25 · 0,5 … hasta sus puntos); sin paso, 0 y los 4 niveles (¼, ½, ¾, todo). Los puntos de la pregunta son la suma. En el editor: «Criterio \| puntos \| paso» por línea. |
| `paso` | Solo en las de puntuación parcial (emparejar, ordenar, huecos, clasificar, tabla): la nota parcial va por escalones de ese tamaño, p. ej. `0.25`. |

```text
{ "preguntas": [
  { "tipo": "vf", "enunciado": "La corriente se mide en amperios", "correcta": true, "criterio": "eee_c1_1", "tema": "SA1 · Electricidad", "dificultad": 1 },
  { "tipo": "ordenar", "enunciado": "Ordena los pasos para medir tensión", "elementos": ["Elegir V", "Conectar en paralelo", "Leer"], "puntos": 1, "paso": 0.25, "criterio": "eee_c1_2", "tema": "SA3 · Medidas", "dificultad": 2 },
  { "tipo": "abierta", "enunciado": "Calcula la resistencia equivalente", "criterio": "eee_c2_1", "dificultad": 3,
    "apartados": [ { "texto": "Plantea la fórmula", "puntos": 0.5, "paso": 0.25 }, { "texto": "Resultado con unidades", "puntos": 0.5 } ] }
] }
```

**Plantillas de examen** (en el mismo Banco): filas «n preguntas de tal criterio, tema y dificultad». Con una plantilla
se generan a la vez el **examen**, un **test de repaso** y la **recuperación**, como borradores y sin repetir preguntas entre
ellos. Las plantillas se guardan en `plantillas/` (solo el profesor; necesita las reglas v5). Cada alumno recibe las
preguntas y las opciones en otro orden (semilla fija por examen y alumno, así que al revisar se ve lo mismo que vio él).

## Explicación interactiva (`"tipo": "explicacion"`)

Diapositivas que el alumno pasa con «Anterior / Siguiente» (o las flechas del teclado), preguntas de
control con respuesta al momento (no son examen), un laboratorio del portal incrustado y un resumen final.
Al terminar, el alumno pulsa «He terminado: entregar» y se guarda «Aciertos: a/t»; en el cuaderno,
«Poner notas» lo convierte en nota sobre 10 (si quieres que cuente). Todo va en `contenido`:

| Campo | Qué es |
|---|---|
| `diapositivas` | Lista (1–40). Cada una: `titulo` (obligatorio), y al menos uno de `texto`, `imagen`, `lab`, `pregunta`. |
| `texto` | Texto de la diapositiva (`**negrita**` y enlaces). Máx. 5000. |
| `imagen` / `alt` | Ruta del portal (`img/…`, `materiales/…`) o `https://…`, y su texto alternativo. |
| `video` | Enlace de YouTube o Vimeo (se incrusta) o un `.mp4` del portal (`materiales/…`). |
| `lab` | Laboratorio del portal incrustado, p. ej. `"#eee/circuitos"`, `"#eee/vivienda"`. |
| `pregunta` | De control: `{ "tipo": "test", "enunciado", "opciones": [...], "correcta": 0, "explicacion" }` o `{ "tipo": "vf", "enunciado", "correcta": true, "explicacion" }`. |
| `resumen` | Texto del resumen final (si no se pone, se listan los títulos). |

```json
{
  "tipo": "explicacion",
  "titulo": "Ejemplo de explicación",
  "puntos": 10,
  "criterio": "eee_c1_1",
  "contenido": {
    "diapositivas": [
      { "titulo": "Qué vamos a ver", "texto": "Escribe aquí la explicación." },
      { "titulo": "Comprueba", "texto": "Una pregunta de control:",
        "pregunta": { "tipo": "vf", "enunciado": "Escribe aquí una afirmación.", "correcta": true, "explicacion": "Por qué." } },
      { "titulo": "Pruébalo", "texto": "Haz la prueba en el laboratorio.", "lab": "#eee/circuitos" }
    ],
    "resumen": "Ideas clave para recordar."
  }
}
```

## Pregunta en directo

No se importa: se lanza desde «Trabajo de clase» → «Pregunta en directo» (grupo, pregunta y opciones, o
verdadero/falso). Los alumnos conectados de ese grupo la ven al momento en una tarjeta y responden; el
profesor ve el gráfico en pantalla grande. Es anónimo (solo el recuento).

## Laboratorio p5.js (`"tipo": "p5"`, CDPC)

Uno o varios **retos** (1–20). Cada reto: `titulo`, `enunciado`, `codigo` inicial (si falta, un lienzo de
400 × 400), `pistas` (se enseñan de una en una) y `comprobaciones`:

* `{"tipo": "codigo", "contiene": "rect(" }` · también `"noContiene"` o `"regex"` (expresión regular).
* `{"tipo": "variable", "nombre": "vel", "min": 1, "max": 5 }` · o `"igual": 80` (número, texto o true/false).
  La variable tiene que estar declarada fuera de las funciones (`let vel = 3;` arriba del todo).
* `{"tipo": "pixel", "x": 100, "y": 100, "color": "#ff0000", "tolerancia": 40 }` · o `"distinto": "#dcdcdc"`
  (el píxel no es del color del fondo). Se mide medio segundo después de arrancar el programa.

Todas admiten `"mensaje"` (lo que ve el alumno en la lista de comprobaciones). Un reto está superado si el
programa se ejecuta sin errores y cumple todas sus comprobaciones. Al entregar se guarda «Aciertos: a/t»
(retos superados) y el código de cada reto; el cuaderno lo pasa a nota con «Poner notas».

```json
{
  "formato": "superprofe/elemento@1",
  "tipo": "p5",
  "titulo": "Primeros dibujos",
  "puntos": 10,
  "contenido": {
    "retos": [
      {
        "id": "circulo",
        "titulo": "Un círculo",
        "enunciado": "Dibuja un círculo en el centro del lienzo.",
        "codigo": "function setup() {\n  createCanvas(200, 200);\n}\n\nfunction draw() {\n  background(220);\n}\n",
        "pistas": ["circle(x, y, d) dibuja un círculo."],
        "comprobaciones": [
          { "tipo": "codigo", "regex": "circle\\s*\\(|ellipse\\s*\\(", "mensaje": "Usas circle() o ellipse()" },
          { "tipo": "pixel", "x": 100, "y": 100, "distinto": "#dcdcdc", "mensaje": "Hay algo dibujado en el centro" }
        ]
      }
    ]
  }
}
```

Los retos de ejemplo del **Laboratorio p5.js** (CDPC → Laboratorio) también se pueden asignar como tarea
desde su tarjeta («Asignar como tarea»): se crea una tarea de tipo «actividad» con el enlace al reto
(`#cdpc1/p5/<id>`) y el alumno entrega desde el propio laboratorio.

## Editor web en vivo (`"tipo": "web"`, TIC)

Retos de HTML y CSS (1–20). Cada reto: `titulo`, `enunciado`, `html` y `css` iniciales, `pistas` y
`comprobaciones` (al menos una). La vista previa está aislada (no ejecuta scripts).

* `{"tipo": "selector", "selector": "ul li", "min": 3}` · hay al menos `min` elementos (por defecto 1);
  con `"texto": "Mi web"`, alguno contiene ese texto.
* `{"tipo": "estilo", "selector": "h1", "propiedad": "color", "valor": "#ff0000"}` · se compara el estilo
  calculado (vale `"red"`, `"#f00"` o `"rgb(255,0,0)"`; también `"text-align": "center"`, `"font-size": "24px"`…).
* `{"tipo": "codigo", "en": "css", "contiene": "flex"}` · o `"regex"`; `"en"`: `"html"` o `"css"`.

```json
{ "formato": "superprofe/elemento@1", "tipo": "web", "titulo": "Mi primera web", "puntos": 10,
  "contenido": { "retos": [ { "id": "titulo", "titulo": "Un título rojo",
    "enunciado": "Añade un título <h1> con el texto «Mi web» y ponlo de color rojo.",
    "html": "", "css": "", "pistas": ["El título principal se escribe <h1>…</h1>."],
    "comprobaciones": [ { "tipo": "selector", "selector": "h1", "texto": "Mi web" },
                        { "tipo": "estilo", "selector": "h1", "propiedad": "color", "valor": "#ff0000" } ] } ] } }
```

## Representación de la información (`"tipo": "info"`, TIC)

Preguntas (1–40) que se corrigen solas; la solución la calcula el portal:

* `{"tipo": "conversion", "de": "dec", "a": "bin", "valor": "13"}` · sistemas `dec`, `bin`, `hex`, `ascii`
  (en ASCII, los códigos van separados por espacios: «72 105» ↔ «Hi»).
* `{"tipo": "tamano", "archivo": {…}, "unidad": "KB"}` · `archivo`: `{"tipo": "imagen", "ancho", "alto", "bits"}`,
  `{"tipo": "audio", "segundos", "hz", "bits", "canales"}`, `{"tipo": "texto", "caracteres", "bits": 8}` o
  `{"tipo": "video", "ancho", "alto", "bits", "fps", "segundos"}`. Unidades `bit`, `B`, `KB`, `MB`, `GB`;
  `"base": 1000` si se usa 1 K = 1000 (por defecto 1024); `"tolerancia"` en % (por defecto 1).

Opcionales: `enunciado` (si no, se genera) y `explicacion`. En una tarea, cada pregunta se comprueba una vez.

```json
{ "formato": "superprofe/elemento@1", "tipo": "info", "titulo": "Sistemas de numeración", "puntos": 10,
  "contenido": { "preguntas": [
    { "tipo": "conversion", "de": "dec", "a": "bin", "valor": "13" },
    { "tipo": "tamano", "archivo": { "tipo": "imagen", "ancho": 800, "alto": 600, "bits": 24 }, "unidad": "KB" } ] } }
```

## Ciberseguridad (`"tipo": "ciber"`, TIC)

Una o varias partes: `correos` (bandeja: cada correo con `de`, `asunto`, `cuerpo`, `enlace` opcional,
`phishing`: true/false y `explicacion`), `contrasena` (`{"minimo": "fuerte"}`: niveles «muy débil», «débil»,
«aceptable», «fuerte», «muy fuerte»; **la contraseña no se guarda ni se envía**, solo cuenta si se alcanzó el
nivel) y `red` (`nodos` con `id`, `nombre`, `tipo` —router, servidor, pc, portatil, movil, wifi, impresora,
camara, nube, internet, switch—, posición `x` e `y` en % y, en los que tengan riesgo, `riesgo` con `pregunta`,
`opciones`, `correcta` y `explicacion`; `enlaces`: `{"a": id, "b": id, "wifi": true}`). En una tarea cuenta la
primera respuesta de cada correo y de cada riesgo.

```json
{ "formato": "superprofe/elemento@1", "tipo": "ciber", "titulo": "¿Es phishing?", "puntos": 10,
  "contenido": {
    "correos": [ { "de": "soporte@banco-seguro.example", "asunto": "Su cuenta será bloqueada",
      "cuerpo": "Verifique sus datos en las próximas 2 horas.", "enlace": "http://banco-seguro.example.verificar-datos.top/login",
      "phishing": true, "explicacion": "Urgencia, amenaza y un dominio que no es el del banco." } ],
    "contrasena": { "minimo": "fuerte" },
    "red": { "titulo": "Oficina pequeña",
      "nodos": [ { "id": "internet", "nombre": "Internet", "tipo": "internet", "x": 10, "y": 50 },
                 { "id": "router", "nombre": "Router", "tipo": "router", "x": 40, "y": 50,
                   "riesgo": { "pregunta": "El router tiene la contraseña de fábrica. ¿Qué haces?",
                               "opciones": ["Cambiarla por una fuerte y actualizar el firmware", "Nada"], "correcta": 0 } },
                 { "id": "pc", "nombre": "PC de recepción", "tipo": "pc", "x": 75, "y": 50 } ],
      "enlaces": [ { "a": "internet", "b": "router" }, { "a": "router", "b": "pc" } ] } } }
```

## Retos por bloques (`"tipo": "bloques"`, TIC)

Niveles (1–20) con un robot en una cuadrícula. `mapa`: filas de igual largo (máx. 12) con `#` (muro),
`.` (camino), `S` (salida) y `G` (meta); `direccion` inicial `N`, `E` (por defecto), `S` u `O`; `bloques`
disponibles: `avanzar`, `girar`, `repetir`, `mientras` (repetir hasta la meta) y `si` (si hay camino);
`maxBloques` opcional. El nivel se supera si el robot acaba en la meta sin chocar (y sin pasarse de bloques).

```json
{ "formato": "superprofe/elemento@1", "tipo": "bloques", "titulo": "El robot", "puntos": 10,
  "contenido": { "niveles": [
    { "id": "recto", "titulo": "En línea recta", "mapa": ["#####", "#S.G#", "#####"], "bloques": ["avanzar"] },
    { "id": "esquina", "titulo": "Doblar la esquina", "mapa": ["######", "#S...#", "####.#", "####G#", "######"],
      "bloques": ["avanzar", "girar", "repetir"], "maxBloques": 5 } ] } }
```

## Anatomía del PC (TIC I · Actividades de clase)

Es una actividad 3D del motor de «Actividades de clase» (`src/act/registro.js`, piezas en `src/kit3d/pc.js`):
se practica en TIC I → Laboratorio / Actividades de clase y se asigna como tarea desde su tarjeta.

## Encuentra la avería (`"tipo": "averia"`, EEE)

Un montaje del laboratorio de **Circuitos** con una avería escondida. `montaje` es el circuito tal cual lo
exporta Circuitos (botón Exportar; vale el archivo entero `{app, version, model}`, solo `model`, o el mismo
JSON escrito como texto). Se guarda como texto porque Firestore no admite listas dentro de listas.
`averia.elemento` es el id de un componente (`R1`, `L1`…) o de un cable (`w3`); `averia.tipo`:
`abierto` (no deja pasar la corriente), `corto` (une sus patas), `valor` (solo resistencias, con `valor` en Ω)
o `cable` (solo cables, cortado por dentro). `pistas` (hasta 6) se muestran una a una; `explicacion` se ve al
acertar en modo práctica. El alumno abre el circuito, mide con el polímetro (V, A, Ω y continuidad ·))) ),
señala el elemento y el tipo y entrega «Diagnóstico: R1 · … Aciertos: a/2» (1 por elemento, 1 por tipo);
en el laboratorio no ve si ha acertado. Si el montaje no tiene polímetro se añade uno.

```json
{ "formato": "superprofe/elemento@1", "tipo": "averia", "titulo": "El LED no luce", "puntos": 10,
  "contenido": {
    "enunciado": "El LED no se enciende. Inicia la simulación, mide y señala el elemento averiado.",
    "montaje": { "parts": [
        { "id": "B1", "type": "bat9", "pos": [-23, -5], "rot": 0, "props": {}, "state": {} },
        { "id": "R1", "type": "resistor", "at": "b10", "rot": 0, "props": { "r": 470 }, "state": {} },
        { "id": "L1", "type": "led", "at": "e14", "rot": 0, "props": { "color": "rojo" }, "state": {} } ],
      "wires": [ { "id": "w1", "a": "p:B1:+", "b": "h:tp2", "color": "rojo" }, { "id": "w2", "a": "p:B1:-", "b": "h:tn2", "color": "negro" },
                 { "id": "w3", "a": "h:tp9", "b": "h:a10", "color": "rojo" }, { "id": "w4", "a": "h:a15", "b": "h:tn15", "color": "negro" } ] },
    "averia": { "elemento": "R1", "tipo": "abierto" },
    "pistas": ["Mide la tensión en cada componente: el que se queda con toda la tensión de la pila está abierto."],
    "explicacion": "R1 está abierta: entre sus patas hay los 9 V de la pila y no circula corriente." } }
```

## Recuperación (`"tipo": "recuperacion"`)

Una tarea normal (instrucciones, adjuntos, puntos, fecha, rúbrica) que **solo ven algunos nº de lista**.
Los nº no van en el JSON: se escriben al editarla («Solo para los nº de lista», p. ej. `3, 7, 12`) junto con
los grupos. En Firestore se guarda `para` (los nº) y `visibleAl` (`grupo_nº`); `visible` queda vacío, así el
resto del grupo no la recibe ni puede abrirla con el enlace. Entrega y nota como cualquier tarea.

```json
{ "formato": "superprofe/elemento@1", "tipo": "recuperacion", "titulo": "Recuperación: práctica de soldadura",
  "texto": "Repite la práctica y entrega una foto del resultado.", "puntos": 10 }
```

## Proyecto en equipo (`"tipo": "piac"`)

Tablero del equipo (pendiente / en curso / hecho, con responsable por nº de lista y fecha), diario del
equipo y autoevaluación + coevaluación con rúbrica ponderada (escala 1–4 → nota sobre 10).
`criterios` (opcional, 1–8): `{ "id", "c", "peso", "autoria": true }`; uno tiene que ser de autoría. Si no se
pone, se usa la plantilla de 5 criterios (contenido 30 %, proceso 20 %, comunicación 20 %, herramientas y
fuentes 15 %, autoría 15 %). `equipos` (opcional, máx. 30): `{ "id", "nombre", "miembros": [nº…], "grupo"? }`.
Sin `grupo`, al guardar se asignan al grupo del elemento si solo hay uno; si no, el profesor los configura en
la página del elemento («Equipos»: una línea «Nombre: 1, 4, 7» por equipo y grupo). Solo nº de lista, nunca nombres.

```json
{ "formato": "superprofe/elemento@1", "tipo": "piac", "titulo": "Proyecto: estación meteorológica",
  "contenido": { "instrucciones": "Organizad el proyecto en el tablero y escribid el diario cada sesión.",
    "equipos": [ { "id": "e1", "nombre": "Equipo 1", "miembros": [1, 2, 3] },
                 { "id": "e2", "nombre": "Equipo 2", "miembros": [4, 5, 6] } ] } }
```

## Documento (`"tipo": "documento"`)

El alumno escribe un documento con formato en el portal (títulos, negrita, cursiva, listas, tablas, enlaces, hasta
3 imágenes y bloques de código), con guardado automático, contador de palabras, imprimir / PDF y descarga en .docx.
`contenido` es opcional: `plantilla` (HTML sencillo de partida: `<h2>`, `<h3>`, `<p>`, `<ul>`, `<ol>`, `<table>`,
`<pre>`, `<a href="https://…">`…; lo demás se quita), `palabrasMin`, `palabrasMax` (aviso al entregar, no bloquea)
e `imagenes` (`false` para no dejar subir imágenes).

```json
{ "tipo": "documento", "titulo": "Informe: el circuito de mi casa", "puntos": 10,
  "texto": "Describe el circuito eléctrico de una habitación de tu casa.",
  "contenido": { "plantilla": "<h2>Introducción</h2><p></p><h2>Esquema y componentes</h2><table><thead><tr><th>Componente</th><th>Función</th></tr></thead><tbody><tr><td></td><td></td></tr></tbody></table><h2>Conclusión</h2><p></p>",
    "palabrasMin": 150, "palabrasMax": 800 },
  "rubrica": [ { "criterio": "Contenido", "puntos": 6 }, { "criterio": "Presentación", "puntos": 4 } ] }
```

## Preguntas nuevas: clasificar, completar tabla y respuesta abierta (fase 12)

Sirven en el **examen** y en la **actividad interactiva** (la respuesta abierta, solo en el examen):

- `clasificar`: `grupos` = `[{ "nombre": "…", "elementos": ["…"] }]` (2–6 grupos, máx. 24 elementos). El alumno
  arrastra cada elemento a su grupo (o lo elige en el desplegable). Puntuación parcial.
- `tabla`: `columnas` (títulos) y `filas` (listas de celdas). Las celdas que completa el alumno van entre `[[ ]]`, con
  otras respuestas válidas separadas por `|`; los números valen con coma o punto. Puntuación parcial.
- `abierta`: `extension` `"corta"` (unas líneas) o `"larga"` (editor con negrita, cursiva y listas) y `rubrica`
  opcional `[{ "c": "criterio", "p": puntos }]` (los puntos de la pregunta son la suma). La corriges tú en el cuaderno
  (botones 1–4 por criterio = Insuficiente → Excelente).

```json
{ "tipo": "examen", "titulo": "Examen: materiales y magnitudes", "puntos": 10,
  "examen": { "abre": "2026-11-20T09:00", "cierra": "2026-11-20T10:00", "limiteMin": 45 },
  "preguntas": [
    { "id": "cla", "tipo": "clasificar", "enunciado": "Clasifica los materiales", "puntos": 2,
      "grupos": [ { "nombre": "Conductores", "elementos": ["Cobre", "Aluminio"] }, { "nombre": "Aislantes", "elementos": ["Plástico", "Madera"] } ] },
    { "id": "tab", "tipo": "tabla", "enunciado": "Completa la tabla", "puntos": 2,
      "columnas": ["Magnitud", "Unidad", "Símbolo"],
      "filas": [ ["Tensión", "[[voltio]]", "[[V]]"], ["Intensidad", "[[amperio]]", "[[A]]"] ] },
    { "id": "abi", "tipo": "abierta", "enunciado": "Explica por qué se funde un fusible", "extension": "larga",
      "rubrica": [ { "c": "Explica la causa (sobreintensidad)", "p": 2 }, { "c": "Usa el vocabulario técnico", "p": 1 } ] }
  ] }
```

## Actividad interactiva (`"tipo": "interactiva"`)

Preguntas de examen **sin tiempo límite y con varios intentos**: el alumno pulsa «Comprobar», ve qué ha acertado (y
la solución, si `soluciones` no es `false`) y puede volver a intentarlo. Se guarda su **mejor** intento como
«Aciertos: a/t»; en el cuaderno, «Poner notas» lo pasa a nota. `intentos`: `0` = sin límite (máx. 20). Es práctica:
las soluciones viajan con la actividad (para evaluar en serio, usa el examen).

```json
{ "tipo": "interactiva", "titulo": "Repaso: magnitudes eléctricas", "puntos": 10,
  "contenido": { "intentos": 3, "soluciones": true,
    "preguntas": [
      { "id": "q1", "tipo": "test", "enunciado": "¿Qué mide un amperímetro?", "opciones": ["La tensión", "La intensidad", "La resistencia"], "correcta": 1 },
      { "id": "q2", "tipo": "clasificar", "enunciado": "Clasifica los materiales", "puntos": 2,
        "grupos": [ { "nombre": "Conductores", "elementos": ["Cobre", "Aluminio"] }, { "nombre": "Aislantes", "elementos": ["Plástico", "Madera"] } ] },
      { "id": "q3", "tipo": "tabla", "enunciado": "Completa la tabla", "puntos": 2, "columnas": ["Magnitud", "Unidad"],
        "filas": [ ["Tensión", "[[voltio|V]]"], ["Intensidad", "[[amperio|A]]"] ] }
    ] } }
```

## Hoja de cálculo (`"tipo": "hoja"`, fase 13)

El alumno trabaja en una hoja (hasta 100 filas × 26 columnas) y la entrega como un trabajo. Fórmulas en castellano
con `;` entre argumentos y coma decimal: `SUMA`, `PROMEDIO`, `SI`, `CONTAR.SI`, `BUSCARV`, `MIN`, `MAX`, `CONTAR`,
`REDONDEAR`, `Y`, `O`; operadores `+ - * / ^ &`, comparaciones y referencias `$A$1`. También gráfico (barras o
líneas) y tabla dinámica sencilla (agrupar por una columna y SUMA / PROMEDIO / CONTAR de otra).

```json
{ "tipo": "hoja", "titulo": "Presupuesto de la instalación", "puntos": 10,
  "contenido": { "filas": 20, "columnas": 6,
    "celdas": { "A1": "Material", "B1": "Precio", "A2": "Cable", "B2": "12,5", "A3": "Enchufe", "B3": "4" },
    "retos": [ { "texto": "En B4, el total con SUMA", "comprobar": [ { "celda": "B4", "valor": 16.5, "formula": "SUMA" } ] },
               { "texto": "En C2, «Caro» si el precio pasa de 10", "comprobar": [ { "celda": "C2", "valor": "Caro" } ] } ] } }
```

- `celdas`: valores o fórmulas iniciales (`"=SUMA(B2:B3)"`). Opcionales `filas` (≤ 100) y `columnas` (≤ 26).
- `retos[].comprobar`: cada comprobación mira una celda: `valor` (número con margen de 0,01, o texto sin distinguir
  mayúsculas) y, si se pone, `formula` (la celda tiene que usar esa función; no vale escribir el número a mano).
- Al entregar se guarda la hoja (`doc`) y el resumen «Aciertos: a/t» de los retos, que «Poner notas» pasa a nota.

## Despacho virtual (`"tipo": "despacho"`, PIAC SA1 T4 «Jefe por un día»)

Tablero de planificación semanal: el alumno es el jefe de una empresa de servicios y arrastra trabajos al día y la hora,
y encima del bloque las personas y los recursos. Avisos en vivo (no bloquean), centralita con llamadas que lanza el
profesor, incidencias con el tablero antes/después, entrega y nota con la rúbrica del portal. Ejemplo completo:
`despacho_ejemplo.json` (elemento) y `PIAC_SA1_T4_Despacho_datos_ejemplo.json` (solo datos; también se puede pegar tal cual).

```json
{ "tipo": "despacho", "titulo": "Despacho virtual · Jefe por un día", "puntos": 10,
  "contenido": {
    "dias": ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"], "horario": "8:00-22:00", "viaje_min": 30,
    "prioridad": ["Urgencias primero", "Clientes con hora fija"],
    "empresas": [ { "id": "limpieza", "nombre": "Limpiezas Brillo",
      "personal": [ { "codigo": "L1", "rol": "Limpiador/a", "turno": "Mañana" } ],
      "recursos": [ "Furgoneta 1", "Pulidora" ],
      "trabajos": [ { "id": "LT01", "cliente": "Bar La Esquina", "trabajo": "Limpieza de cocina", "perfil": "Limpiador/a",
                      "personas": 1, "horas": 2, "ventana": "8:00-11:00", "dia": "Lunes", "recurso": "Furgoneta 1" } ],
      "llamadas": [ { "cuando": "Lunes 10:30", "texto": "El cliente pide adelantar la limpieza.", "tipo": "Urgencia del cliente" } ] } ] } }
```

- `horas`: duración (1.5 = 1 h 30 min; el bloque ocupa filas de 30 min). `personas`: cuántas hacen falta. `perfil`: tiene que
  coincidir con el `rol` de alguien del personal (sin mayúsculas ni tildes). `recurso`: uno de los `recursos` de la empresa (o null).
- `ventana`: "9:00-13:00", "Mañana" (8-14) o "Tarde" (14-22). `turno` del personal: Mañana (hasta las 14:00), Tarde (desde las 14:00) o Flexible.
- `dia`: el día en que cae el trabajo (se muestra en la etiqueta; el alumno puede moverlo).
- Avisos: rojo (misma persona o recurso en dos bloques a la vez; falta el perfil), naranja (sin los `viaje_min` entre dos
  bloques con la misma persona; fuera del horario o de la ventana; nº de personas distinto; falta el recurso), amarillo (fuera de turno).
- Cada alumno recibe una empresa: la que le asigne el profesor en «Centralita y empresas» (al corregir) o, si no, una al azar
  que siempre es la misma. Sin nombres de alumnos en los datos.
- Lo del alumno se guarda en su trabajo (`doc`): tablero, historial, llamadas atendidas e incidencias. La nota la pone el profesor.

## Modelo 3D en una entrega (fase 13)

En tareas, prácticas, proyectos, actividades y recuperaciones el alumno puede subir **un STL de hasta 600 KB**
(se guarda en el propio trabajo, sin Storage) o poner un enlace a un `.stl` / `.glb`. El profesor lo abre en el visor
3D al corregir. Los adjuntos y enlaces `.stl` / `.glb` / `.gltf` del profesor también se abren en el visor.

## Copia de un curso escolar («Exportar todo», fase 14)

Panel del profesor › Ajustes y limpieza › «Curso escolar: copia y limpieza». Descarga `copia-curso-AAAA-AA-AAAAMMDD.json`:

```text
{ "formato": "portal-docente/copia-curso@1", "fecha": "2027-06-30T10:00:00.000Z",
  "curso": { "id": "…", "nombre": "2026/27", "asignaturas": ["eee"] },
  "grupos": [ { "id": "…", "nombre": "…", "curso": "…" } ],
  "colecciones": { "items": [ { "id": "…", "tipo": "tarea", "…": "…" } ], "temas": [], "anuncios": [], "examenes": [], "claves": [],
                   "directo": [], "trabajos": [], "notas": [], "versiones": [], "registros": [], "incidencias": [], "piac": [],
                   "piacEval": [], "respDirecto": [] },
  "subcolecciones": { "comentarios": [ { "trabajo": "…", "id": "…", "texto": "…" } ], "imagenes": [], "modelos": [] } }
```

- Cada documento lleva su `id`; las fechas van como `{ "__fecha": "ISO" }`. Es una copia para guardar fuera del portal
  (contiene trabajos y notas del alumnado: guárdala en un sitio seguro y bórrala cuando ya no haga falta).
- «Limpiar curso escolar» descarga antes esta copia y pide dos confirmaciones (aceptar y escribir el nombre del curso).
  Borra trabajos (con comentarios, imágenes y modelos 3D), notas, versiones, registros, incidencias, PIAC y respuestas
  en directo del curso. El contenido (elementos, temas, anuncios, exámenes) solo se borra si se marca la casilla.

## v5 · Secciones, PDF oficial, versión interactiva y origen (19/11/2026)

Desde la v5, en las asignaturas con secciones (EEE y Proyecto, y las que se activen en «Gestión»), cada
elemento va en una sección: `teoria`, `clase`, `tareas`, `test`, `examenes` o `laboratorio` («Avisos» es el
tablón). Todos los campos nuevos son **opcionales**: sin ellos, el elemento se importa como siempre.

| Campo | Qué es |
|---|---|
| `seccion` | Sección del elemento. Sin ella, se deduce del tipo: material/explicación → teoria; actividad, p5, web, info, ciber, bloques, interactiva → clase; tarea, pregunta, proyecto, piac, documento, hoja → tareas; examen (cuestionario) y cuestionario → test; examen con PDF o en modo examen y recuperación → examenes; práctica y avería → laboratorio. |
| `tema` | **Nombre** del tema o SA. Si ya existe en el curso, va a ese; si no, se crea al final. Sin él, el tema elegido en la ventana. |
| `pdf` | El documento oficial: `{ "archivo": "archivos/<id>", "nombre": "….pdf", "descarga": false }`. Tiene que ser un archivo **subido al portal** (Adjuntos → subir); nada de enlaces de Drive. Se ve en el visor de solo lectura; `descarga: true` deja descargarlo. Sin `pdf`, vale el primer adjunto PDF. |
| `interactivo` | La versión interactiva: `{ "tipo": "explicacion", "ref": "<id de otro elemento>" }` o `{ "tipo": "laboratorio", "ref": "#eee/circuitos/c3" }`. Tipos: explicacion, interactiva, cuestionario, laboratorio, p5, web, bloques, hoja, otro. |
| `origen` | De qué archivo de Drive sale el PDF: `{ "drive": "<id>", "ruta": "1_PIAC_SA1/T3_Empresa_espejo", "version": "v3" }`. **Solo lo ve el profesor** (se guarda aparte, en `origenes/`), no se abre Drive desde el portal y no se escribe nunca en el repositorio. |

Además, el archivo puede traer las **secciones de la asignatura** (orden, nombre y si se ven), igual que en
«Gestión → Secciones de la asignatura»:

```json
{
  "secciones": [
    { "id": "avisos", "nombre": "Avisos", "orden": 0, "visible": true },
    { "id": "teoria", "nombre": "Teoría", "orden": 1, "visible": true },
    { "id": "clase", "nombre": "Ejercicios en clase", "orden": 2, "visible": true },
    { "id": "tareas", "nombre": "Tareas", "orden": 3, "visible": true },
    { "id": "test", "nombre": "Test", "orden": 4, "visible": true },
    { "id": "examenes", "nombre": "Exámenes", "orden": 5, "visible": true },
    { "id": "laboratorio", "nombre": "Laboratorio", "orden": 6, "visible": false }
  ],
  "elementos": [
    {
      "formato": "superprofe/elemento@1",
      "tipo": "tarea",
      "seccion": "tareas",
      "tema": "SA1 · Empresa espejo",
      "titulo": "T3 · Empresa espejo",
      "instrucciones": "Lee el PDF y entrega tu ficha de empresa.",
      "puntos": 10,
      "criterio": "piac_c2_1",
      "pdf": { "archivo": "archivos/abc123", "nombre": "PIAC_SA1_T3_Alumno_v3.pdf", "descarga": false },
      "interactivo": { "tipo": "explicacion", "ref": "iexplica0001" },
      "origen": { "drive": "<id del archivo en Drive>", "ruta": "1_PIAC_SA1/T3_Empresa_espejo", "version": "v3" }
    },
    { "tipo": "material", "tema": "SA1 · Empresa espejo", "titulo": "Apuntes SA1",
      "pdf": { "archivo": "archivos/def456", "nombre": "PIAC_SA1_Apuntes_v2.pdf" } }
  ]
}
```

- Todo se guarda **como borrador**. Sección, PDF, versión interactiva, origen y secciones necesitan las
  reglas de Firestore v5 pegadas; con las reglas antiguas se importa el resto y se avisa.
- «Exportar JSON» de un elemento devuelve también estos campos (el `origen`, solo en la copia del profesor).
- En «secciones» basta con poner las que cambian (p. ej. `[{ "id": "laboratorio", "visible": false }]`): lo que no venga
  en el archivo (otras secciones, o el nombre u orden que no se indique) se queda como estaba. Importar secciones no activa
  las secciones en una asignatura que aún no las usa (eso se hace en Gestión).
- Sin `seccion`, el elemento va a la sección que toca por su tipo (tabla de arriba); sin `tema`, al tema elegido en la ventana.

## Imágenes en todas las preguntas (24/11/2026)
Todo es **opcional**: las preguntas sin imagen se guardan, se ven y se corrigen exactamente igual que antes.
Rutas válidas (las mismas que en `zonas`): `https://…`, `materiales/…` o `img/…` (sin `..`).

- **`imagen`** (y **`alt`**, texto alternativo) en cualquier tipo: `test`, `vf`, `corta`, `emparejar`, `ordenar`, `huecos`,
  `numerica`, `variables`, `clasificar`, `tabla` y `abierta`. Sale **encima del enunciado**. En `zonas` la imagen ya es
  parte de la pregunta y no cambia.
- **`test`**: cada opción puede ser un texto o `{ "texto": "…", "imagen": "img/…", "alt": "…" }` (el texto puede ir vacío si
  hay imagen). Si alguna opción tiene imagen, las opciones se ven como **tarjetas** (2 columnas en el móvil, 4 en el
  ordenador). Tocar la tarjeta elige la opción; la **lupa** de la esquina la amplía.
- **`emparejar`**: cada lado de una pareja (y cada distractor) puede ser texto u objeto con imagen. Si la derecha tiene
  imágenes, se ven arriba con letras (A, B, C…) y el desplegable dice «A · texto».
- **`clasificar`**: cada elemento de un grupo puede ser texto u objeto con imagen (miniatura en la ficha que se arrastra).
- Al tocar una imagen se abre **ampliada** (zoom con dos dedos, rueda o botones + / −, doble toque). En `zonas` tocar la
  imagen sigue marcando la respuesta: para ampliar está el botón de la **lupa**. Las imágenes de `zonas` se ven a todo el
  ancho disponible, como máximo 800 px.
- «Exportar JSON» devuelve las mismas imágenes. En el editor del portal hay un campo «Imagen encima del enunciado»; las
  parejas y grupos con imagen solo se cambian por JSON (el editor lo avisa y no las toca).

```json
{ "formato": "superprofe/elemento@1", "tipo": "examen", "titulo": "Test visual · componentes",
  "examen": { "abre": "2026-12-01T09:00", "cierra": "2026-12-01T10:00", "limiteMin": 30 },
  "preguntas": [
    { "id": "v1", "tipo": "test", "enunciado": "¿Qué símbolo es el de un condensador?",
      "opciones": [ { "texto": "A", "imagen": "img/eee/test/eee_rep_c1.svg" }, { "texto": "B", "imagen": "img/eee/test/eee_rep_l1.svg" }, "Ninguno" ],
      "correcta": 0 },
    { "id": "v2", "tipo": "vf", "imagen": "img/eee/test/eee_t56_patas.svg", "alt": "LED con sus patas",
      "enunciado": "La pata larga del LED es el ánodo.", "correcta": true },
    { "id": "v3", "tipo": "emparejar", "enunciado": "Une cada resistencia con su valor", "puntos": 2,
      "pares": [ [ { "imagen": "img/eee/test/eee_rep_r1.svg" }, "150 Ω" ], [ { "imagen": "img/eee/test/eee_rep_r2.svg" }, "Otro valor" ] ] },
    { "id": "v4", "tipo": "clasificar", "enunciado": "Clasifica", "grupos": [
      { "nombre": "Resistencias", "elementos": [ { "texto": "R", "imagen": "img/eee/test/eee_rep_r3.svg" } ] },
      { "nombre": "Bobinas", "elementos": [ { "texto": "L", "imagen": "img/eee/test/eee_rep_l2.svg" } ] } ] }
  ] }
```

## Código de colores (24/11/2026)

Resistencias de 4 y 5 bandas, condensadores (5 bandas, con tensión) e inductores (4 bandas). Las tablas están en
`fuente/tools/src/lms/colores.js` y el alumno las ve siempre junto al dibujo: al pasar el dedo o el ratón por una banda
se ilumina su fila y su columna.

Clases: `resistencia4`, `resistencia5`, `condensador`, `inductor`. Colores (con o sin tilde): Negro, Marrón, Rojo,
Naranja, Amarillo, Verde, Azul, Violeta, Gris, Blanco, Oro, Plata. Una resistencia de 4 bandas puede llevar solo 3
(sin banda de tolerancia = ±20 %).

### Como pregunta suelta (en un examen o una interactiva)

```json
{
  "tipo": "examen", "titulo": "Código de colores (examen)",
  "examen": { "limiteMin": 20, "barajar": true },
  "preguntas": [
    { "id": "R1", "tipo": "colores", "enunciado": "¿Qué valor tiene esta resistencia?", "clase": "resistencia4",
      "bandas": ["Marrón", "Verde", "Marrón", "Oro"], "modo": "leer", "puntos": 1 },
    { "id": "L1", "tipo": "colores", "enunciado": "Pinta las bandas de esta bobina", "clase": "inductor",
      "bandas": ["Amarillo", "Violeta", "Rojo", "Plata"], "modo": "pintar", "puntos": 1 }
  ]
}
```

- `"modo": "leer"` (por defecto): se dibuja el componente y el alumno escribe valor + unidad y elige tolerancia (y
  tensión en los condensadores). Nota parcial: cuenta por igual **Cifras**, **Valor y unidad** (4,7 kΩ = 4700 Ω),
  **Tolerancia** y, en condensadores, **Tensión**.
- `"modo": "pintar"`: el alumno ve el valor (p. ej. «4,7 mH ±10 %») y pinta cada banda con la paleta. Cuenta cada
  banda; cualquier combinación que dé el mismo valor, tolerancia y tensión vale entera.
- Las bandas no llegan al alumno en «pintar» (la solución se guarda en las claves, como el resto de tipos).

### Como actividad interactiva (atajo «colores»)

```json
{
  "tipo": "interactiva", "titulo": "Código de colores", "seccion": "clase", "intentos": 3,
  "colores": {
    "modo": "leer",
    "componentes": [
      { "id": "R1", "clase": "resistencia4", "bandas": ["Marrón", "Verde", "Marrón", "Oro"] },
      { "id": "C1", "clase": "condensador", "bandas": ["Amarillo", "Violeta", "Naranja", "Verde", "Amarillo"] }
    ],
    "aleatorio": 2,
    "clases": ["resistencia4", "condensador"]
  }
}
```

- `componentes`: fijos (máximo 40). Cada uno se convierte en una pregunta «colores».
- `aleatorio` (opcional, 1–10): además, **n componentes al azar de cada clase** de `clases` (si no se pone, todas).
  Cambian en cada intento y son los mismos si el alumno recarga la página.
- Hace falta `componentes` o `aleatorio` (o los dos). Los errores salen en castellano con la ruta, p. ej.
  `colores.componentes[0].bandas[0]: Componente R1: el color Oro no tiene valor como 1.ª cifra (banda 1)…`

Ejemplo listo para importar: `colores_repaso_borrador.json` (14 componentes sacados de las bandas de los dibujos del
examen de repaso `img/eee/test/eee_rep_*.svg`). Es un **borrador**: impórtalo sin publicar y revísalo.

### Práctica libre

En Circuitos 3D (`#eee/circuitos/colores`, tarjeta «Código de colores» en «Por tu cuenta») hay una práctica al azar,
sin nota, que no guarda nada.

## Ejercicios de clase de EEE ya preparados (30/11/2026)

`materiales/eee/sa1/EEE_ejercicios_clase_T1_T2_T3_importar.json`: 6 elementos para «Ejercicios en clase» del tema
«SA 1- B1 (Tema 1,2,3,4)…»: explicación de la ley de Ohm con dibujos y ejemplos resueltos, ejercicios de Ohm, serie y
paralelo, preguntas imprescindibles del tema 3 y los test de los temas 1 (herramientas) y 2 (cables). Los dibujos están
en `img/eee/t3/`. Se importa con «Importar JSON» y queda en borrador.
