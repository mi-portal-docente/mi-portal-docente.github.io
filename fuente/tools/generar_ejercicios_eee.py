# Genera los ejercicios de clase de EEE (temas 1, 2 y 3) en formato superprofe/elemento@1 para «Importar JSON».
# Uso: python3 generar_ejercicios_eee.py  (escribe la copia de pruebas y la de materiales/ para descargar)
import json
TEMA = "SA 1- B1 (Tema 1,2,3,4)- Construimos nuestro tablero eléctrico."
I = lambda n: f"img/eee/t3/{n}.svg"
def zonas_selector(ok):
    nombres = ['Tensión continua (V⎓)', 'Tensión alterna (V~)', 'Intensidad (A)', 'Resistencia (Ω)', 'Continuidad']
    return [{"x": round((22 + 112 * i) / 600 * 100, 2), "y": 31.8, "w": 16.67, "h": 54.5, "nombre": n, "correcta": i == ok} for i, n in enumerate(nombres)]

explicacion = {
  "formato": "superprofe/elemento@1", "tipo": "explicacion", "seccion": "clase", "tema": TEMA,
  "titulo": "Tema 3 · La ley de Ohm en dibujos (explicación y ejemplos resueltos)", "puntos": 10,
  "contenido": {"diapositivas": [
    {"titulo": "Un circuito: pila, cables y receptor", "imagen": I("t3_circuito_basico"), "alt": "Circuito con una pila, una resistencia y la corriente",
     "texto": "La **pila** empuja la corriente: eso es la **tensión (V)**.\nLos **cables** la llevan.\nEl **receptor** (bombilla, resistencia) la frena: eso es la **resistencia (R)**.\nLo que circula es la **intensidad (I)**. Solo circula si el circuito está **cerrado**."},
    {"titulo": "Tres magnitudes, tres letras", "imagen": I("t3_magnitudes"), "alt": "Tensión en voltios, intensidad en amperios, resistencia en ohmios",
     "texto": "**V** = tensión, en **voltios (V)**. Se mide con el voltímetro.\n**I** = intensidad, en **amperios (A)**. Se mide con el amperímetro.\n**R** = resistencia, en **ohmios (Ω)**. Se mide con el óhmetro.\nEl **polímetro** hace las tres cosas.",
     "pregunta": {"tipo": "test", "enunciado": "¿En qué unidad se mide la resistencia?", "opciones": ["Voltios (V)", "Amperios (A)", "Ohmios (Ω)"], "correcta": 2, "explicacion": "La resistencia se mide en ohmios (Ω)."}},
    {"titulo": "La ley de Ohm: el triángulo", "imagen": I("t3_triangulo"), "alt": "Triángulo de la ley de Ohm",
     "texto": "**V = I × R**. Con el triángulo no hace falta memorizar más:\nTapa la letra que buscas y mira las otras dos.\nSi están **una al lado de la otra**, se **multiplican**. Si están **una encima de la otra**, se **dividen**."},
    {"titulo": "Ejemplo resuelto 1: busco la intensidad", "imagen": I("t3_ej_i"), "alt": "Pila de 12 V y resistencia de 6 ohmios",
     "texto": "**Datos:** V = 12 V, R = 6 Ω. **Busco:** I.\n**Triángulo:** tapo la I → queda V encima de R → **I = V ÷ R**.\n**Cuenta:** I = 12 ÷ 6 = **2 A**."},
    {"titulo": "Ejemplo resuelto 2: busco la tensión", "imagen": I("t3_ej_v"), "alt": "Corriente de 2 A y resistencia de 10 ohmios",
     "texto": "**Datos:** I = 2 A, R = 10 Ω. **Busco:** V.\n**Triángulo:** tapo la V → quedan I y R juntas → **V = I × R**.\n**Cuenta:** V = 2 × 10 = **20 V**."},
    {"titulo": "Ejemplo resuelto 3: busco la resistencia", "imagen": I("t3_ej_r"), "alt": "Tensión de 230 V y corriente de 2 A",
     "texto": "**Datos:** V = 230 V, I = 2 A. **Busco:** R.\n**Triángulo:** tapo la R → queda V encima de I → **R = V ÷ I**.\n**Cuenta:** R = 230 ÷ 2 = **115 Ω**."},
    {"titulo": "Ahora tú", "imagen": I("t3_ej_i2"), "alt": "Pila de 9 V y resistencia de 3 ohmios", "texto": "Pila de 9 V y resistencia de 3 Ω.",
     "pregunta": {"tipo": "test", "enunciado": "¿Cuánta corriente circula?", "opciones": ["27 A", "3 A", "6 A", "0,3 A"], "correcta": 1, "explicacion": "I = V ÷ R = 9 ÷ 3 = 3 A."}},
    {"titulo": "Más resistencia, menos corriente", "imagen": I("t3_brillo"), "alt": "Dos circuitos con la misma pila y distinta resistencia",
     "texto": "Con la **misma pila**, si la resistencia **sube**, la corriente **baja** y la bombilla luce **menos**.\nCircuito A: 9 ÷ 10 = 0,9 A. Circuito B: 9 ÷ 100 = 0,09 A.",
     "pregunta": {"tipo": "vf", "enunciado": "En el circuito B la bombilla luce menos porque tiene más resistencia.", "correcta": True, "explicacion": "Más resistencia → menos corriente → menos luz."}},
    {"titulo": "La gráfica V–I", "imagen": I("t3_grafica_vi"), "alt": "Gráfica tensión-intensidad de dos resistencias",
     "texto": "Si dibujas la tensión y la corriente de una resistencia sale una **recta**.\nLa recta **más inclinada** (A) deja pasar **más corriente**: tiene **menos resistencia**.\nPunto rojo: 8 V y 2 A → R = 8 ÷ 2 = **4 Ω**. Punto azul: 6 V y 0,5 A → R = 6 ÷ 0,5 = **12 Ω**.",
     "pregunta": {"tipo": "test", "enunciado": "¿Qué recta tiene más resistencia?", "opciones": ["La A (roja)", "La B (azul)", "Las dos igual"], "correcta": 1, "explicacion": "La B deja pasar menos corriente con la misma tensión: tiene más resistencia (12 Ω)."}},
    {"titulo": "Medir con el polímetro", "imagen": I("t3_medir"), "alt": "Amperímetro en serie (A) y en paralelo (B)",
     "texto": "El **amperímetro** se pone **en serie**: hay que abrir el circuito y que la corriente pase por dentro (dibujo A).\nEl **voltímetro** se pone **en paralelo**: las puntas a los dos lados del receptor.\nLa **resistencia** se mide **sin tensión**: con el circuito desconectado.",
     "pregunta": {"tipo": "test", "enunciado": "¿En qué dibujo está bien puesto el amperímetro?", "opciones": ["En el A (en serie)", "En el B (en paralelo)"], "correcta": 0, "explicacion": "El amperímetro va siempre en serie."}},
    {"titulo": "Pruébalo en el laboratorio", "texto": "Monta el circuito en el laboratorio de circuitos: cambia la pila y la resistencia y mira qué le pasa a la corriente.", "lab": "#eee/circuitos"}
  ], "resumen": "V = I × R. Más tensión → más corriente. Más resistencia → menos corriente. Amperímetro en serie, voltímetro en paralelo y la resistencia, sin tensión."}
}

ohm = {
  "formato": "superprofe/elemento@1", "tipo": "interactiva", "seccion": "clase", "tema": TEMA,
  "titulo": "Tema 3 · Ejercicios de la ley de Ohm con dibujos", "puntos": 10,
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "o1", "tipo": "numerica", "imagen": I("t3_ej_i"), "alt": "Pila de 12 V y resistencia de 6 ohmios", "enunciado": "Mira el dibujo. ¿Cuánta corriente (I) circula?", "valor": 2, "tolerancia": 0.01, "unidad": "A"},
    {"id": "o2", "tipo": "numerica", "imagen": I("t3_ej_v2"), "alt": "Corriente de 0,5 A y resistencia de 24 ohmios", "enunciado": "Mira el dibujo. ¿Qué tensión (V) tiene la pila?", "valor": 12, "tolerancia": 0.01, "unidad": "V"},
    {"id": "o3", "tipo": "numerica", "imagen": I("t3_ej_r2"), "alt": "Pila de 12 V y corriente de 3 A", "enunciado": "Mira el dibujo. ¿Cuánto vale la resistencia (R)?", "valor": 4, "tolerancia": 0.01, "unidad": "Ω"},
    {"id": "o4", "tipo": "test", "imagen": I("t3_triangulo"), "alt": "Triángulo de la ley de Ohm", "enunciado": "Quieres calcular la intensidad. Con el triángulo, ¿qué fórmula usas?", "opciones": ["I = V × R", "I = V ÷ R", "I = R ÷ V"], "correcta": 1},
    {"id": "o5", "tipo": "variables", "imagen": I("t3_generico"), "alt": "Circuito con pila V y resistencia R", "enunciado": "Una pila de {V} V y una resistencia de {R} Ω. ¿Cuánta corriente circula? (si sale con decimales, pon 2)", "variables": {"V": {"min": 6, "max": 24, "paso": 6}, "R": {"min": 2, "max": 12, "paso": 2}}, "formula": "V / R", "tolerancia": 3, "modo": "pct", "unidad": "A"},
    {"id": "o6", "tipo": "variables", "imagen": I("t3_generico"), "alt": "Circuito con pila V y resistencia R", "enunciado": "Por una resistencia de {R} Ω pasan {I} A. ¿Qué tensión tiene la pila?", "variables": {"I": {"min": 1, "max": 5, "paso": 1}, "R": {"min": 2, "max": 20, "paso": 2}}, "formula": "I * R", "tolerancia": 1, "modo": "pct", "unidad": "V"},
    {"id": "o7", "tipo": "variables", "imagen": I("t3_generico"), "alt": "Circuito con pila V y resistencia R", "enunciado": "Una pila de {V} V da {I} A. ¿Cuánto vale la resistencia? (si sale con decimales, pon 2)", "variables": {"V": {"min": 12, "max": 24, "paso": 12}, "I": {"min": 1, "max": 4, "paso": 1}}, "formula": "V / I", "tolerancia": 3, "modo": "pct", "unidad": "Ω"},
    {"id": "o8", "tipo": "test", "imagen": I("t3_grafica_vi"), "alt": "Gráfica tensión-intensidad de dos resistencias", "enunciado": "En la gráfica, ¿qué recta tiene MÁS resistencia?", "opciones": ["La A (roja)", "La B (azul)", "Las dos la misma"], "correcta": 1},
    {"id": "o9", "tipo": "numerica", "imagen": I("t3_grafica_vi"), "alt": "Gráfica tensión-intensidad de dos resistencias", "enunciado": "Lee la gráfica: en la recta A, con 8 V, ¿cuántos amperios pasan?", "valor": 2, "tolerancia": 0.05, "unidad": "A"},
    {"id": "o10", "tipo": "numerica", "imagen": I("t3_grafica_vi"), "alt": "Gráfica tensión-intensidad de dos resistencias", "enunciado": "Con ese punto de la recta A (8 V y 2 A), ¿cuánto vale su resistencia?", "valor": 4, "tolerancia": 0.05, "unidad": "Ω"},
    {"id": "o11", "tipo": "test", "imagen": I("t3_brillo"), "alt": "Dos circuitos con la misma pila y distinta resistencia", "enunciado": "Misma pila de 9 V. ¿En qué circuito luce MÁS la bombilla?", "opciones": ["Circuito A (10 Ω)", "Circuito B (100 Ω)", "Igual en los dos"], "correcta": 0},
    {"id": "o12", "tipo": "huecos", "enunciado": "Completa con «sube» o «baja».", "texto": "Si la tensión sube, la corriente [[sube]]. Si la resistencia sube, la corriente [[baja]].", "puntos": 2},
    {"id": "o13", "tipo": "tabla", "enunciado": "Completa la tabla con la ley de Ohm (solo el número).", "puntos": 3, "columnas": ["Tensión V (V)", "Intensidad I (A)", "Resistencia R (Ω)"],
     "filas": [["12", "2", "[[6]]"], ["[[20]]", "4", "5"], ["9", "[[3]]", "3"]]},
    {"id": "o14", "tipo": "test", "imagen": I("t3_medir"), "alt": "Amperímetro en serie (A) y en paralelo (B)", "enunciado": "¿En qué dibujo está bien conectado el AMPERÍMETRO?", "opciones": ["En el A", "En el B"], "correcta": 0},
    {"id": "o15", "tipo": "test", "imagen": I("t3_medir_v"), "alt": "Voltímetro en serie (A) y en paralelo (B)", "enunciado": "¿En qué dibujo está bien conectado el VOLTÍMETRO?", "opciones": ["En el A", "En el B"], "correcta": 1},
    {"id": "o16", "tipo": "zonas", "imagen": I("t3_selector"), "alt": "Selector del polímetro con cinco posiciones", "enunciado": "Vas a medir la tensión de una pila. Pulsa la posición del polímetro que eliges.", "zonas": zonas_selector(0)},
    {"id": "o17", "tipo": "zonas", "imagen": I("t3_selector"), "alt": "Selector del polímetro con cinco posiciones", "enunciado": "Vas a medir cuánto vale una resistencia (sin tensión). Pulsa la posición.", "zonas": zonas_selector(3)}
  ]}
}

serie = {
  "formato": "superprofe/elemento@1", "tipo": "interactiva", "seccion": "clase", "tema": TEMA,
  "titulo": "Tema 3 · Serie y paralelo con dibujos", "puntos": 10,
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "s1", "tipo": "numerica", "imagen": I("t3_serie"), "alt": "Resistencias de 2 y 4 ohmios en serie con 12 V", "enunciado": "En serie las resistencias se SUMAN. ¿Cuánto vale la resistencia total?", "valor": 6, "tolerancia": 0.01, "unidad": "Ω"},
    {"id": "s2", "tipo": "numerica", "imagen": I("t3_serie"), "alt": "Resistencias de 2 y 4 ohmios en serie con 12 V", "enunciado": "Con la resistencia total (6 Ω) y la pila de 12 V, ¿cuánta corriente circula?", "valor": 2, "tolerancia": 0.01, "unidad": "A"},
    {"id": "s3", "tipo": "vf", "imagen": I("t3_serie"), "alt": "Resistencias en serie", "enunciado": "En serie, la corriente es la misma en R1 y en R2.", "correcta": True},
    {"id": "s4", "tipo": "numerica", "imagen": I("t3_serie"), "alt": "Resistencias en serie", "enunciado": "Pasan 2 A por R1 = 2 Ω. ¿Qué tensión tiene R1? (V = I × R)", "valor": 4, "tolerancia": 0.01, "unidad": "V"},
    {"id": "s5", "tipo": "vf", "imagen": I("t3_paralelo"), "alt": "Dos resistencias de 6 ohmios en paralelo con 12 V", "enunciado": "En paralelo, las dos resistencias tienen la misma tensión: 12 V.", "correcta": True},
    {"id": "s6", "tipo": "numerica", "imagen": I("t3_paralelo"), "alt": "Dos resistencias de 6 ohmios en paralelo con 12 V", "enunciado": "¿Cuánta corriente pasa por R1? (12 V y 6 Ω)", "valor": 2, "tolerancia": 0.01, "unidad": "A"},
    {"id": "s7", "tipo": "numerica", "imagen": I("t3_paralelo"), "alt": "Dos resistencias de 6 ohmios en paralelo con 12 V", "enunciado": "La pila da la suma de las dos corrientes. ¿Cuánta corriente total da?", "valor": 4, "tolerancia": 0.01, "unidad": "A"},
    {"id": "s8", "tipo": "numerica", "imagen": I("t3_paralelo"), "alt": "Dos resistencias de 6 ohmios en paralelo", "enunciado": "Dos resistencias IGUALES en paralelo: la total es la mitad de una. ¿Cuánto vale?", "valor": 3, "tolerancia": 0.01, "unidad": "Ω"},
    {"id": "s9", "tipo": "clasificar", "enunciado": "¿Es de serie o de paralelo?", "puntos": 3, "grupos": [
      {"nombre": "Serie", "elementos": ["Un solo camino para la corriente", "Si una bombilla se funde, se apagan todas", "Las resistencias se suman"]},
      {"nombre": "Paralelo", "elementos": ["Varios caminos para la corriente", "Todas tienen la misma tensión", "Así van los enchufes de casa"]}]},
    {"id": "s10", "tipo": "test", "enunciado": "En casa, si desenchufas la tele la nevera sigue funcionando. ¿Cómo están conectados los enchufes?", "opciones": ["En serie", "En paralelo", "Ni en serie ni en paralelo"], "correcta": 1}
  ]}
}

teoria = {
  "formato": "superprofe/elemento@1", "tipo": "interactiva", "seccion": "clase", "tema": TEMA,
  "titulo": "Tema 3 · Preguntas imprescindibles (test de práctica)", "puntos": 10,
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "p1", "tipo": "emparejar", "imagen": I("t3_magnitudes"), "alt": "Magnitudes y unidades", "enunciado": "Une cada magnitud con su unidad.", "puntos": 3, "pares": [["Tensión", "Voltio (V)"], ["Intensidad", "Amperio (A)"], ["Resistencia", "Ohmio (Ω)"]], "distractores": ["Vatio (W)"]},
    {"id": "p2", "tipo": "emparejar", "enunciado": "Une cada magnitud con el aparato que la mide.", "puntos": 3, "pares": [["Tensión", "Voltímetro"], ["Intensidad", "Amperímetro"], ["Resistencia", "Óhmetro"]]},
    {"id": "p3", "tipo": "test", "enunciado": "La tensión es…", "opciones": ["La fuerza que empuja a los electrones por el circuito", "La cantidad de cables del circuito", "Lo que frena la corriente"], "correcta": 0},
    {"id": "p4", "tipo": "test", "enunciado": "La intensidad es…", "opciones": ["La cantidad de corriente que pasa por el circuito", "El color del cable", "La fuerza de la pila"], "correcta": 0},
    {"id": "p5", "tipo": "test", "enunciado": "La resistencia es…", "opciones": ["Lo que se opone al paso de la corriente", "Lo que empuja la corriente", "La cantidad de corriente"], "correcta": 0},
    {"id": "p6", "tipo": "huecos", "enunciado": "Completa la ley de Ohm.", "texto": "V = I × [[R]]. La intensidad es igual a la tensión [[dividida|entre|dividido]] entre la resistencia.", "puntos": 2},
    {"id": "p7", "tipo": "vf", "enunciado": "El circuito tiene que estar cerrado para que circule la corriente.", "correcta": True},
    {"id": "p8", "tipo": "vf", "enunciado": "La resistencia se puede medir con el circuito conectado a la tensión.", "correcta": False},
    {"id": "p9", "tipo": "clasificar", "enunciado": "¿Corriente continua o alterna?", "puntos": 2, "grupos": [
      {"nombre": "Continua (⎓)", "elementos": ["Pila", "Batería del móvil"]},
      {"nombre": "Alterna (~)", "elementos": ["Enchufe de casa (230 V)", "Red eléctrica"]}]},
    {"id": "p10", "tipo": "test", "enunciado": "La potencia eléctrica se calcula con…", "opciones": ["P = V × I", "P = V ÷ I", "P = V + I"], "correcta": 0},
    {"id": "p11", "tipo": "numerica", "enunciado": "Una bombilla a 230 V gasta 0,5 A. ¿Qué potencia tiene? (P = V × I)", "valor": 115, "tolerancia": 0.5, "unidad": "W"},
    {"id": "p12", "tipo": "ordenar", "enunciado": "Ordena los pasos para medir la tensión de una pila con el polímetro.", "puntos": 2, "elementos": ["Poner el selector en V⎓", "Conectar la punta negra en COM y la roja en V", "Tocar el − de la pila con la negra y el + con la roja", "Leer la pantalla"]}
  ]}
}

t1 = {
  "formato": "superprofe/elemento@1", "tipo": "interactiva", "seccion": "clase", "tema": TEMA,
  "titulo": "Tema 1 · Test de herramientas (prepara el maletín 3D)", "puntos": 10,
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "h1", "tipo": "clasificar", "enunciado": "Clasifica cada herramienta en su familia.", "puntos": 4, "grupos": [
      {"nombre": "Sujetar y apretar", "elementos": ["Alicate universal", "Destornillador Pozidriv"]},
      {"nombre": "Cortar y pelar", "elementos": ["Pelacables", "Tijera cortatubos"]},
      {"nombre": "Medir y comprobar", "elementos": ["Polímetro", "Buscapolos"]},
      {"nombre": "Montar", "elementos": ["Guía pasacables", "Crimpadora"]}]},
    {"id": "h2", "tipo": "emparejar", "enunciado": "Une cada punta con su tornillo.", "puntos": 3, "pares": [["Plana", "Tornillo de ranura (una raya)"], ["Pozidriv (PZ)", "Cruz con rayitas a 45°"], ["Torx (T)", "Estrella de 6 puntas"]], "distractores": ["Tornillo con cabeza cuadrada"]},
    {"id": "h3", "tipo": "test", "enunciado": "Borne de un magnetotérmico del cuadro: ¿qué punta usas?", "opciones": ["PZ2", "Torx T10", "Plana de 2 mm"], "correcta": 0},
    {"id": "h4", "tipo": "test", "enunciado": "¿Qué significa el doble triángulo con «1000 V» en el mango?", "opciones": ["Herramienta aislada para trabajar hasta 1000 V", "Que pesa 1000 g", "Que se usa con el taladro"], "correcta": 0},
    {"id": "h5", "tipo": "emparejar", "enunciado": "Une cada broca con el material.", "puntos": 3, "pares": [["Broca de widia", "Pared y hormigón"], ["Broca HSS", "Metal"], ["Broca con punta centradora", "Madera"]], "distractores": ["Tela"]},
    {"id": "h6", "tipo": "vf", "enunciado": "El buscapolos basta para estar seguro de que no hay tensión.", "correcta": False},
    {"id": "h7", "tipo": "ordenar", "enunciado": "Ordena lo que haces antes de tocar los cables de un tablero.", "puntos": 2, "elementos": ["Quitar la tensión (desenchufar)", "Impedir que la vuelvan a conectar", "Comprobar con el polímetro que no hay tensión", "Empezar a trabajar"]},
    {"id": "h8", "tipo": "test", "enunciado": "Vas a cortar cable con el alicate de corte. ¿Qué EPI te pones?", "opciones": ["Gafas de protección", "Casco de moto", "Ninguno"], "correcta": 0},
    {"id": "h9", "tipo": "test", "enunciado": "¿Para qué sirve la guía pasacables?", "opciones": ["Para meter los cables por dentro del tubo", "Para pelar los cables", "Para medir la tensión"], "correcta": 0},
    {"id": "h10", "tipo": "numerica", "enunciado": "Conector de palanca (tipo WAGO 221): ¿cuántos milímetros pelas el cable?", "valor": 11, "tolerancia": 1, "unidad": "mm"}
  ]}
}

t2 = {
  "formato": "superprofe/elemento@1", "tipo": "interactiva", "seccion": "clase", "tema": TEMA,
  "titulo": "Tema 2 · Test de cables (prepara la actividad 3D de cables)", "puntos": 10,
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "c1", "tipo": "clasificar", "enunciado": "¿Para qué es cada color de cable?", "puntos": 3, "grupos": [
      {"nombre": "Fase", "elementos": ["Marrón", "Negro", "Gris"]},
      {"nombre": "Neutro", "elementos": ["Azul"]},
      {"nombre": "Tierra", "elementos": ["Amarillo-verde"]}]},
    {"id": "c2", "tipo": "emparejar", "enunciado": "Une cada circuito de la vivienda con su sección de cable.", "puntos": 4, "pares": [["C1 Alumbrado (10 A)", "1,5 mm²"], ["C2 Enchufes (16 A)", "2,5 mm²"], ["C4 Lavadora y termo (20 A)", "4 mm²"], ["C3 Cocina y horno (25 A)", "6 mm²"]], "distractores": ["10 mm²"]},
    {"id": "c3", "tipo": "clasificar", "enunciado": "¿Conductor o aislante?", "puntos": 2, "grupos": [
      {"nombre": "Conductor", "elementos": ["Cobre", "Aluminio"]},
      {"nombre": "Aislante", "elementos": ["PVC", "Goma"]}]},
    {"id": "c4", "tipo": "huecos", "enunciado": "Completa qué significa H07V-K.", "texto": "H = armonizado. 07 = [[450/750 V|450/750|750 V]]. V = aislamiento de [[PVC]]. K = [[flexible]].", "puntos": 3},
    {"id": "c5", "tipo": "test", "enunciado": "¿Qué cable es rígido (un solo hilo)?", "opciones": ["H07V-U", "H07V-K", "H05VV-F"], "correcta": 0},
    {"id": "c6", "tipo": "vf", "enunciado": "Si el cable es más fino de lo que toca, se calienta y puede quemarse el aislante.", "correcta": True},
    {"id": "c7", "tipo": "vf", "enunciado": "El cable amarillo-verde se puede usar como fase si no queda otro.", "correcta": False},
    {"id": "c8", "tipo": "test", "enunciado": "¿Qué manguera usan los aparatos y los alargadores?", "opciones": ["H05VV-F", "RV-K 0,6/1 kV", "H07V-U"], "correcta": 0},
    {"id": "c9", "tipo": "test", "enunciado": "Los cables de una instalación van…", "opciones": ["Siempre por dentro del tubo o la canaleta", "Por encima de la pared, sujetos con cinta", "Por el suelo"], "correcta": 0},
    {"id": "c10", "tipo": "test", "enunciado": "Cable de 2,5 mm² al borne de un enchufe: ¿cuánto pelas?", "opciones": ["Unos 2 mm", "Entre 9 y 12 mm", "Unos 30 mm"], "correcta": 1}
  ]}
}

doc = {"elementos": [explicacion, ohm, serie, teoria, t1, t2]}
s = json.dumps(doc, ensure_ascii=False, indent=1)
for p in ["/workspace/portal-arreglos/fuente/tools/src/lms/semilla/eee_t3_ejercicios_clase.json", "/workspace/portal-arreglos/materiales/eee/sa1/EEE_ejercicios_clase_T1_T2_T3_importar.json"]:
    open(p, "w").write(s + "\n")
print(len(s))
