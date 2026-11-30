# Genera los ejercicios de clase de EEE (temas 1, 2 y 3) en formato superprofe/elemento@1 para «Importar JSON».
# Uso: python3 generar_ejercicios_eee.py  (escribe la copia de pruebas y la de materiales/ para descargar)
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.normpath(os.path.join(AQUI, "..", ".."))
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


# ---------------------------------------------------------------- Temas 1 y 2 según el libro (redacción propia)
# Libro, unidad 1 «Herramientas del taller de reparación» y unidad 2 «Cableado y conexiones en equipos».
# Misma dinámica que sus actividades: «Evalúo mis conocimientos» (test a–d), «Organizo mis ideas» (clasificar),
# identificar en un dibujo, relacionar, completar, verdadero/falso, ordenar pasos, lectura de calibre y micrómetro
# y vocabulario en inglés. Preguntas y dibujos nuevos: no se copia texto ni figuras del libro.
I1 = lambda n: f"img/eee/t1/{n}.svg"
I2 = lambda n: f"img/eee/t2/{n}.svg"
def zona_rejilla(i, cols, filas):
    c, f = i % cols, i // cols
    return {"x": round(100 / cols * c, 2), "y": round(100 / filas * f, 2), "w": round(100 / cols, 2), "h": round(100 / filas, 2)}
CABEZAS = ["Plano", "Phillips", "Pozidriv", "Torx", "Hexagonal (Allen)", "Tri-Wing", "Spanner", "Torx de seguridad"]
def zonas_cabezas(ok):
    return [{**zona_rejilla(i, 4, 2), "nombre": n, "correcta": i == ok} for i, n in enumerate(CABEZAS)]
TERMINALES = ["Puntera", "Ojal", "Horquilla", "Faston", "Pin"]
def zonas_terminales(ok):
    return [{**zona_rejilla(i, 5, 1), "nombre": n, "correcta": i == ok} for i, n in enumerate(TERMINALES)]
def test(id, enunciado, opciones, correcta=0, **x):
    return {"id": id, "tipo": "test", "enunciado": enunciado, "opciones": opciones, "correcta": correcta, **x}
def base(titulo, instr):
    return {"formato": "superprofe/elemento@1", "tipo": "interactiva", "seccion": "clase", "tema": TEMA, "titulo": titulo, "puntos": 10, "instrucciones": instr}

t1_test = {**base("Tema 1 · Evalúo mis conocimientos: herramientas del taller (test)",
  "Test del tema 1 con la misma dinámica que el «Evalúo mis conocimientos» del libro: en cada pregunta, elige la respuesta buena (a, b, c o d).\nPuedes repetirlo las veces que quieras: cuenta tu mejor intento."),
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    test("a1", "¿Qué tres partes tiene un destornillador manual?", ["Mango, vástago y punta", "Mango, articulación y boca", "Cuerpo, espiga y picado", "Husillo, tambor y nonio"]),
    test("a2", "Un tornillo tiene la cabeza con un hueco en forma de hexágono. ¿Con qué lo aprietas?", ["Con una llave fija", "Con una llave Allen", "Con un destornillador plano", "Con una punta Tri-Wing"], 1),
    test("a3", "¿Cómo reconoces una punta Pozidriv?", ["Es una sola ranura", "Es una estrella de seis puntas", "Es una cruz con rayitas finas entre los brazos", "Tiene dos agujeros"], 2),
    test("a4", "¿Qué pasa si usas un destornillador más pequeño que la cabeza del tornillo?", ["Aprieta más fuerte", "Se estropean la cabeza del tornillo y la punta", "No pasa nada", "El tornillo se imanta"], 1),
    test("a5", "Tienes que apretar una tuerca de 13 mm. ¿Qué llave fija eliges?", ["La de 12", "La de 14", "La de 13", "Cualquiera: se ajusta sola"], 2),
    test("a6", "La llave que abre o cierra su boca girando un tornillo sin fin se llama…", ["Llave inglesa (de boca ajustable)", "Llave de tubo", "Llave de carraca", "Llave Allen"]),
    test("a7", "¿Qué alicate usas para cortar un cable?", ["Alicate de puntas redondas", "Alicate Seeger", "Alicate extensible", "Alicate de corte"], 3),
    test("a8", "¿Para qué sirven los alicates Seeger?", ["Para pelar cables", "Para poner y quitar anillos de retención (circlips)", "Para doblar chapa", "Para apretar tuercas"], 1),
    test("a9", "En una lima, ¿qué es la espiga?", ["La parte rugosa que desgasta", "La punta", "La parte que se mete dentro del mango", "El mango"], 2),
    test("a10", "¿Con qué otro nombre se conoce el calibre?", ["Pie de rey", "Palmer", "Flexómetro", "Escofina"]),
    test("a11", "El micrómetro (palmer) es más preciso que el calibre: puede medir…", ["Solo centímetros", "Centésimas de milímetro", "Metros", "Solo profundidades"], 1),
    test("a12", "Vas a hacer un agujero en una pared de ladrillo. ¿Qué broca usas?", ["Broca de madera", "Broca de metal, sin percutor", "Broca de widia, con el percutor", "Cualquier broca"], 2),
    test("a13", "Siempre que taladras tienes que ponerte…", ["Gafas de protección", "Guantes de lana", "Un casco de moto", "Nada"]),
    test("a14", "Antes de desmontar un aparato para repararlo, lo primero es…", ["Quitar todos los tornillos que veas", "Desconectarlo de la red eléctrica", "Darle la vuelta", "Echarle aceite"], 1),
  ]}}

t1_rel = {**base("Tema 1 · Identifica y relaciona: herramientas del taller",
  "Mira los dibujos y relaciona cada herramienta con su nombre y su uso, como en las actividades del tema 1.\nTe sirve para el maletín 3D del Laboratorio."),
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "b1", "tipo": "zonas", "imagen": I1("t1_cabezas"), "alt": "Ocho cabezas de tornillo numeradas", "enunciado": "Pulsa la cabeza Torx (estrella de seis puntas).", "zonas": zonas_cabezas(3)},
    {"id": "b2", "tipo": "zonas", "imagen": I1("t1_cabezas"), "alt": "Ocho cabezas de tornillo numeradas", "enunciado": "Pulsa la cabeza Pozidriv (cruz con rayitas).", "zonas": zonas_cabezas(2)},
    {"id": "b3", "tipo": "emparejar", "imagen": I1("t1_cabezas"), "alt": "Ocho cabezas de tornillo numeradas", "enunciado": "Mira el dibujo. Une cada número con el nombre de su cabeza.", "puntos": 3,
     "pares": [["1", "Plano (una ranura)"], ["2", "Phillips (cruz)"], ["5", "Hexagonal (Allen)"], ["6", "Tri-Wing (tres alas)"], ["7", "Spanner (dos agujeros)"], ["8", "Torx de seguridad (con un pivote en el centro)"]]},
    {"id": "b4", "tipo": "clasificar", "enunciado": "Clasifica cada herramienta en su familia.", "puntos": 4, "grupos": [
      {"nombre": "Destornilladores", "elementos": ["Destornillador plano", "Destornillador de batería"]},
      {"nombre": "Llaves", "elementos": ["Llave Allen", "Llave fija", "Llave de carraca"]},
      {"nombre": "Alicates", "elementos": ["Alicate universal", "Alicate de corte", "Alicate Seeger"]},
      {"nombre": "Medida", "elementos": ["Flexómetro", "Calibre", "Micrómetro"]}]},
    {"id": "b5", "tipo": "emparejar", "enunciado": "Une cada alicate con lo que hace mejor.", "puntos": 3, "pares": [
      ["Alicate universal", "Agarrar, doblar y cortar"], ["Alicate de puntas redondas", "Sujetar cables y piezas pequeñas"], ["Alicate de punta curvada", "Llegar a sitios difíciles"],
      ["Alicate extensible", "Abrir la boca a varios tamaños"], ["Alicate de corte", "Cortar cables y alambres"], ["Alicate Seeger", "Quitar anillos de retención"]]},
    {"id": "b6", "tipo": "ordenar", "enunciado": "Ordena las partes de una lima, desde donde la coges hasta la punta.", "puntos": 2, "elementos": ["Mango", "Espiga (dentro del mango)", "Cuerpo con el picado", "Punta"]},
    {"id": "b7", "tipo": "huecos", "enunciado": "Completa sobre el calibre y el micrómetro.", "puntos": 3,
     "texto": "El calibre también se llama [[pie de rey]]. Las bocas de abajo miden [[exteriores]], las de arriba miden [[interiores]] y la varilla de atrás mide [[profundidades|profundidad]]. El micrómetro también se llama [[palmer]]."},
    {"id": "b8", "tipo": "ordenar", "enunciado": "Ordena los pasos para abrir un aparato y repararlo.", "puntos": 3, "elementos": [
      "Desconectarlo de la red eléctrica", "Localizar todos los tornillos de la tapa (haz una foto si hace falta)", "Quitar los tornillos y guardarlos ordenados en cajitas",
      "Abrir la tapa con cuidado, sobre un paño", "Antes de soltar un conector, anotar o fotografiar la posición de sus cables"]},
    {"id": "b9", "tipo": "vf", "enunciado": "La broca de widia se distingue porque su cabeza es más ancha que el cuerpo.", "correcta": True},
    {"id": "b10", "tipo": "vf", "enunciado": "El percutor del taladro se usa para taladrar madera.", "correcta": False},
    {"id": "b11", "tipo": "vf", "enunciado": "Las escofinas son limas para madera y no sirven para metal.", "correcta": True},
    {"id": "b12", "tipo": "vf", "enunciado": "Con el magnetizador puedes imantar la punta del destornillador para que no se caigan los tornillos.", "correcta": True},
    {"id": "b13", "tipo": "emparejar", "enunciado": "Vocabulario: une cada herramienta con su nombre en inglés.", "puntos": 3, "pares": [
      ["Destornillador", "screwdriver"], ["Alicates universales", "multipurpose pliers"], ["Taladro eléctrico", "electric drill"], ["Llave inglesa", "adjustable spanner"], ["Cinta métrica", "tape measure"], ["Lima", "file"]],
     "distractores": ["hammer"]},
  ]}}

t1_med = {**base("Tema 1 · Mido con el calibre y el micrómetro (con dibujos)",
  "**Calibre:** cuenta los milímetros de la regla fija que quedan a la izquierda del 0 del nonio. Busca la raya del nonio que coincide con una raya de la regla: ese número son las décimas (× 0,1 mm). Súmalo.\n**Micrómetro:** mira el último número que se ve en el tambor fijo (las rayas de abajo son medios milímetros). Suma la raya del tambor giratorio que está en la línea (× 0,01 mm).\nEscribe el resultado en mm (con coma o punto)."),
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "m1", "tipo": "numerica", "imagen": I1("t1_calibre_a"), "alt": "Calibre con el cero del nonio entre 12 y 13 mm", "enunciado": "Lee el calibre. ¿Cuánto mide la pieza?", "valor": 12.4, "tolerancia": 0.05, "unidad": "mm"},
    {"id": "m2", "tipo": "numerica", "imagen": I1("t1_calibre_b"), "alt": "Calibre con el cero del nonio entre 23 y 24 mm", "enunciado": "Lee el calibre. ¿Cuánto mide la pieza?", "valor": 23.7, "tolerancia": 0.05, "unidad": "mm"},
    {"id": "m3", "tipo": "numerica", "imagen": I1("t1_calibre_c"), "alt": "Calibre con el cero del nonio entre 8 y 9 mm", "enunciado": "Lee el calibre. ¿Cuánto mide la pieza?", "valor": 8.2, "tolerancia": 0.05, "unidad": "mm"},
    test("m4", "El nonio de un calibre tiene 10 divisiones. ¿Qué precisión tiene?", ["1 mm", "0,1 mm", "0,01 mm", "10 mm"], 1),
    {"id": "m5", "tipo": "variables", "enunciado": "El nonio de un calibre tiene {N} divisiones. ¿Qué precisión tiene, en mm? (precisión = 1 ÷ N)", "variables": {"N": {"min": 10, "max": 20, "paso": 10}}, "formula": "1 / N", "tolerancia": 1, "modo": "pct", "unidad": "mm"},
    {"id": "m6", "tipo": "numerica", "imagen": I1("t1_micro_a"), "alt": "Micrómetro: 5,5 mm en el tambor fijo y 28 en el giratorio", "enunciado": "Lee el micrómetro. ¿Cuánto mide?", "valor": 5.78, "tolerancia": 0.005, "unidad": "mm"},
    {"id": "m7", "tipo": "numerica", "imagen": I1("t1_micro_b"), "alt": "Micrómetro: 7 mm en el tambor fijo y 15 en el giratorio", "enunciado": "Lee el micrómetro. ¿Cuánto mide?", "valor": 7.15, "tolerancia": 0.005, "unidad": "mm"},
    {"id": "m8", "tipo": "numerica", "imagen": I1("t1_micro_c"), "alt": "Micrómetro: 3,5 mm en el tambor fijo y 42 en el giratorio", "enunciado": "Lee el micrómetro. ¿Cuánto mide?", "valor": 3.92, "tolerancia": 0.005, "unidad": "mm"},
    {"id": "m9", "tipo": "numerica", "enunciado": "Micrómetro: el tambor fijo marca 4,5 mm y el tambor giratorio, 36. ¿Cuánto mide la pieza?", "valor": 4.86, "tolerancia": 0.005, "unidad": "mm"},
    test("m10", "En un micrómetro de paso 0,5 mm, ¿cuánto avanza al dar una vuelta completa al tambor?", ["0,5 mm", "1 mm", "0,01 mm", "5 mm"]),
    {"id": "m11", "tipo": "huecos", "enunciado": "Completa.", "puntos": 2, "texto": "Cada raya del tambor giratorio vale [[0,01|0.01]] mm. Cada raya de abajo del tambor fijo es medio milímetro: [[0,5|0.5]] mm."},
    test("m12", "Quieres medir el grosor de un hilo de cobre muy fino. ¿Qué es lo más preciso?", ["El flexómetro", "Una regla", "El micrómetro", "A ojo"], 2),
  ]}}

t2_test = {**base("Tema 2 · Evalúo mis conocimientos: cables y conexiones (test)",
  "Test del tema 2 con la misma dinámica que el «Evalúo mis conocimientos» del libro: elige la respuesta buena (a, b, c o d). Fíjate bien en las preguntas que piden la FALSA o la que NO es.\nPuedes repetirlo: cuenta tu mejor intento."),
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    test("e1", "¿Cuál de estos materiales es un buen conductor de la electricidad?", ["El plástico", "El cobre", "La madera", "La cerámica"], 1),
    test("e2", "La sección (el grosor) de un cable se da en…", ["Voltios", "Metros", "mm² (milímetros cuadrados)", "Gramos"], 2),
    test("e3", "¿Cuál NO es una sección comercial de cable?", ["0,75 mm²", "1,5 mm²", "2,5 mm²", "1,2 mm²"], 3),
    test("e4", "Un cable unipolar rígido…", ["Tiene un solo alambre de cobre", "Tiene muchos hilos finos", "Tiene varios cables con una cubierta común", "No lleva aislante"]),
    test("e5", "Un cable flexible está formado por…", ["Un alambre gordo", "Muchos hilos finos unidos", "Hilos de vidrio", "Solo una malla"], 1),
    test("e6", "En un cable apantallado, la malla…", ["Es solo decoración", "Es uno de los polos y se conecta igual que los demás", "No se conecta nunca", "Es el aislante"], 1),
    test("e7", "En un cable plano (de cinta), ¿cómo sabes cuál es el cable n.º 1?", ["Es el del centro", "El orden da igual", "Por el color marrón o una franja roja en un borde", "Por el grosor"], 2),
    test("e8", "Los cables esmaltados se usan en…", ["Las bobinas de motores y transformadores", "Los enchufes de casa", "Las antenas de televisión", "La fibra óptica"]),
    test("e9", "La fibra óptica lleva la información con…", ["Corriente alterna", "Aire", "Luz", "Sonido"], 2),
    test("e10", "Las fundas termorretráctiles se encogen con…", ["Agua", "Calor (pistola de aire caliente)", "Frío", "Presión"], 1),
    test("e11", "Crimpar (engastar) consiste en…", ["Soldar un cable", "Cortar cables gruesos", "Poner terminales o punteras en la punta del cable con una tenaza", "Pelar cables"], 2),
    test("e12", "¿Qué frase es FALSA sobre los terminales y las punteras?", ["Una vez crimpados no se pueden reutilizar", "Pueden ser aislados o no", "Hay de muchas formas y tamaños", "Siempre hay que soldar el cable al terminal"], 3),
    test("e13", "Los conectores cable-cable sirven para…", ["Soldarse a una placa", "Unir dos grupos de cables", "Unir dos placas", "Medir la tensión"], 1),
    test("e14", "El decapante (resina de soldar) sirve para…", ["Aislar los cables", "Limpiar el óxido para que el estaño agarre", "Lubricar", "Pintar las placas de verde"], 1),
    test("e15", "La esponja del soporte del soldador tiene que estar…", ["Seca", "Húmeda, con agua", "Con aceite", "No hace falta esponja"], 1),
    test("e16", "Para soldar componentes electrónicos se usa un soldador de…", ["2 W", "15 a 30 W", "500 W", "1000 W"], 1),
  ]}}

t2_ideas = {**base("Tema 2 · Organizo mis ideas: cables, terminales y soldadura",
  "Como el «Organizo mis ideas» del tema 2: coloca cada cosa en su sitio, reconoce los terminales en el dibujo y repasa la soldadura blanda.\nTe sirve para la actividad 3D de cables del Laboratorio."),
  "contenido": {"intentos": 0, "soluciones": True, "preguntas": [
    {"id": "f1", "tipo": "clasificar", "enunciado": "Organiza las ideas del tema: ¿en qué apartado va cada cosa?", "puntos": 5, "grupos": [
      {"nombre": "Tipos de cable", "elementos": ["Unipolar", "Multipolar (manguera)", "Esmaltado", "Fibra óptica"]},
      {"nombre": "Herramientas de pelado", "elementos": ["Pelacables", "Pelamangueras", "Pinza pelacables"]},
      {"nombre": "Guiado y fijación", "elementos": ["Bridas", "Cinta helicoidal", "Funda termorretráctil", "Malla de poliéster"]},
      {"nombre": "Terminaciones", "elementos": ["Terminal de ojal", "Puntera", "Regleta (clema)"]},
      {"nombre": "Soldadura", "elementos": ["Estaño", "Decapante", "Desoldador"]}]},
    {"id": "f2", "tipo": "zonas", "imagen": I2("t2_terminales"), "alt": "Cinco terminales numerados", "enunciado": "Pulsa el terminal de ojal (el que se atornilla rodeando el tornillo).", "zonas": zonas_terminales(1)},
    {"id": "f3", "tipo": "emparejar", "imagen": I2("t2_terminales"), "alt": "Cinco terminales numerados", "enunciado": "Mira el dibujo. Une cada número con su terminal.", "puntos": 3,
     "pares": [["1", "Puntera"], ["2", "Ojal"], ["3", "Horquilla"], ["4", "Faston (enchufable)"], ["5", "Pin"]], "distractores": ["Regleta"]},
    {"id": "f4", "tipo": "emparejar", "enunciado": "Une cada herramienta con el cable para el que es mejor.", "puntos": 3, "pares": [
      ["Pelacables", "Pelar cables normales de varias secciones"], ["Pelamangueras", "Quitar la cubierta de mangueras y cables gruesos"],
      ["Pinza pelacables", "Quitar el esmalte de hilos muy finos"], ["Peladora eléctrica", "Pelar muchos hilos esmaltados de bobinados"]]},
    {"id": "f5", "tipo": "ordenar", "enunciado": "Ordena los pasos de una soldadura blanda bien hecha.", "puntos": 3, "elementos": [
      "Apoyar la punta del soldador y calentar la zona", "Acercar el estaño sin mover el soldador", "Dejar que el estaño corra por toda la superficie",
      "Retirar el estaño y después el soldador", "Dejar enfriar sin mover las piezas"]},
    {"id": "f6", "tipo": "huecos", "enunciado": "Completa.", "puntos": 3,
     "texto": "El hilo de estaño lleva dentro un alma de [[resina|decapante]]. En electrónica se usa mucho el de [[0,8|0.8]] mm de diámetro. Una funda termorretráctil se encoge con el [[calor]]."},
    test("f7", "Vas a soldar cables de 1,5 mm². ¿Qué soldador usas?", ["Uno de 5 W", "Uno de 15 W", "Uno de más de 30 W", "Da igual"], 2),
    {"id": "f8", "tipo": "vf", "enunciado": "Una brida de nailon ya cerrada normalmente hay que cortarla para quitarla.", "correcta": True},
    {"id": "f9", "tipo": "vf", "enunciado": "Para identificar un cable se pone el mismo número en sus dos extremos, y ese número no se repite en otro cable.", "correcta": True},
    {"id": "f10", "tipo": "vf", "enunciado": "En un terminal se pueden meter dos cables aunque no esté pensado para eso.", "correcta": False},
    {"id": "f11", "tipo": "vf", "enunciado": "La cinta helicoidal se puede poner sin desconectar los cables de sus bornes.", "correcta": True},
    {"id": "f12", "tipo": "emparejar", "enunciado": "Une cada tipo de conector con lo que une.", "puntos": 3, "pares": [
      ["Cable-cable", "Dos grupos de cables entre sí"], ["Cable-placa", "Un cable con una placa (pines, USB…)"], ["Placa-placa", "Una tarjeta con otra placa"]], "distractores": ["Un cable con la pared"]},
    {"id": "f13", "tipo": "emparejar", "enunciado": "Vocabulario: une cada palabra con su nombre en inglés.", "puntos": 3, "pares": [
      ["Brida", "cable tie"], ["Pelacables", "wire stripper"], ["Soldador", "soldering iron"], ["Crimpadora", "crimper"], ["Estaño para soldar", "solder"], ["Funda termorretráctil", "heat shrink tube"]]},
  ]}}

# Las de antes (vivienda), para preparar las actividades 3D: se quedan igual.
ELEMENTOS = [
  ("t1test", t1_test), ("t1rel", t1_rel), ("t1med", t1_med), ("t1maletin", t1),
  ("t2test", t2_test), ("t2ideas", t2_ideas), ("t2cables3d", t2),
  ("t3expl", explicacion), ("t3ohm", ohm), ("t3serie", serie), ("t3imp", teoria),
]
semilla = {"version": 2, "elementos": [{**e, "clave": k} for k, e in ELEMENTOS]}
importar = {"elementos": [e for _, e in ELEMENTOS]}
open(os.path.join(AQUI, "src/lms/semilla/eee_ejercicios_clase.json"), "w").write(json.dumps(semilla, ensure_ascii=False, indent=1) + "\n")
open(os.path.join(RAIZ, "materiales/eee/sa1/EEE_ejercicios_clase_T1_T2_T3_importar.json"), "w").write(json.dumps(importar, ensure_ascii=False, indent=1) + "\n")
print(len(ELEMENTOS), "elementos")
