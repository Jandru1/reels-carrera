
# BIBLIA DEL PROYECTO – "Tu carrera"

Fuente de verdad del proyecto. Todo episodio debe respetar este documento.

## 1. El producto

"Tú decides tu carrera." Tienes 16 años y vives a la sombra de tu hermano, la nueva estrella del fútbol.
Cada Reel, una decisión. Los comentarios deciden tu destino.

Excepción, episodio 0: el episodio 0 es una presentación sin votación: presenta al protagonista, su
entorno, su familia y a su hermano, explica que desde el episodio 1 el público decide en los comentarios
y termina con un cierre. Se prepara ahora y se publica el día del lanzamiento, junto al episodio 1, y se
fija en el perfil.

## 2. Narración y punto de vista

- Siempre en SEGUNDA PERSONA: el protagonista es "tú". NUNCA tiene nombre.
- El hermano es siempre "tu hermano". NUNCA tiene nombre.
- La familia: "tu madre", "tu padre". El resto del mundo te llama "el hermano de...", "el pequeño".
- Voz del narrador: hombre adulto, grave, pausado, con tensión (estilo narrador de historias).
- Frases cortas e imperativas en el gancho ("Mira bien a esos dos hombres de la grada.").

## 3. Personajes

- TÚ: 16 años al empezar. Juegas en el equipo de tu pueblo. Nadie te ha visto todavía.
- TU HERMANO: 21 años. Acaba de fichar por el Real Madrid. Todo el pueblo le conoce y le admira.
Él también crece durante la historia: siempre un paso por delante de ti (posible Balón de Oro).
El arco completo del hermano se irá decidiendo; la regla fija es que alcanzarle debe sentirse casi imposible.
- TUS PADRES: orgullosos del hermano; contigo, más dudas que certezas.
- Personajes que irán apareciendo: ojeadores, entrenadores, compañeros, rivales, agentes, prensa.

## 4. Mundo

- Tu pueblo: sin nombre, pequeño, campo de tierra, todos se conocen.
- Club del hermano: Real Madrid (decisión del autor; riesgo de marca si la cuenta crece: valorar cambiarlo a un club ficticio).
- Resto de clubes: ficticios, salvo que se decida otra cosa.

## 5. Sistema de juego

Atributos principales (1-99): Ritmo, Tiro, Pase, Físico, Regate, Defensa. Media global calculada según la posición.
Atributos secundarios (0-100):

- Moral: sube con victorias y buenas decisiones; baja con banquillos y polémicas. Afecta al rendimiento.
- Fama: seguidores, interés de clubes y patrocinadores.
- Forma física: si es baja, aumenta el riesgo de lesión.
Posición: se elige al principio entre Extremo, Delantero centro y Mediapunta. Define qué atributos pesan más en la media.
Valores iniciales orientativos: atributos entre 40 y 60, con uno o dos destacados según la posición.
Todo el estado se guarda en estado.json (edad, fecha, temporada, club, posición, atributos, secundarios,
lesiones, historial de decisiones, situación del hermano). Claude lo lee antes y lo actualiza después de cada episodio.

## 6. Decisiones

Reglas:

- Una decisión por Reel. Normalmente dos opciones (A/B). Excepcionalmente tres (por ejemplo, la posición).
- Ninguna opción debe ser obviamente mejor: siempre hay un riesgo o un precio.
- Si hay azar, se muestran los porcentajes y una ruleta en pantalla. El resultado se calcula con un script y se registra.
- Las consecuencias deben verse: cambios de atributos, de club, de relaciones.
- La carrera puede ir mal. Los errores y las lesiones forman parte de la historia.
Tipos:
- Carrera: elegir club, aceptar una cesión, renovar o escuchar ofertas, contratar un agente o seguir con tu padre.
- Partido: pasar o chutar, lado del penalti, responder a una provocación, jugar lesionado.
- Apuestas con porcentaje: cambio de dieta (60 % mejora / 40 % empeora), entrenamiento intensivo (70 % crecer / 30 % lesión),
volver antes de una lesión, cambiar de posición.
- Vida personal: fiesta antes del partido, vídeo polémico, patrocinio dudoso, seguir estudiando o dejarlo.
- Tu hermano: pedirle consejo o demostrar que no lo necesitas, defenderle, ir a verle jugar, fichar por su club.

## 7. Tiempo

- 1 Reel = 1 decisión. El tiempo entre Reels es variable.
- Momentos clave a cámara lenta (un partido puede ocupar un Reel entero).
- Épocas tranquilas en montaje rápido ("Seis meses después...").
- Siempre visible en pantalla: tu edad, la fecha y la temporada.
- Una temporada son unos 8-10 Reels.

## 8. Estructura de cada Reel (30-45 s)

1. Gancho (0-2 s): imagen o frase impactante.
2. Resultado de la votación anterior ("Elegisteis B...") y ruleta si había porcentaje.
3. Consecuencias: escena 3D y cambios de atributos.
4. Nueva situación: el problema o la oportunidad.
5. Decisión A/B con el riesgo insinuado.
6. Cierre: "Comenta A o B". Votación de 24-48 h por mayoría; en caso de empate, decide una ruleta en pantalla.

## 9. Estilo audiovisual

- Escenas 3D tipo videojuego indie, iluminación cinematográfica, planos cortos de 1-2 segundos.
- Subtítulos palabra a palabra en la parte superior.
- Música de tensión de fondo; efectos en los momentos clave.
- Gráficos de juego encima de la escena: tarjeta del jugador, barras de atributos, ruleta, opciones A/B.
- Formato vertical 1080x1920 a 30 fps.

## 10. Escenarios reutilizables

Casa familiar, habitación, campo de tierra del pueblo, grada del pueblo, ciudad deportiva, vestuario,
estadio de noche, despacho del director deportivo, coche y carretera, televisión (para ver jugar a tu hermano).

## 11. Primeros episodios previstos

- Ep. 1: Tu hermano se despide del pueblo para fichar por el Real Madrid. En tu partido del domingo hay dos ojeadores
de dos clubes distintos en la grada. Decisión: con qué club te vas (A o B).
- Ep. 2: Llegada a la cantera. El entrenador te pregunta dónde juegas. Decisión: Extremo, Delantero centro o Mediapunta.
- Ep. 3 en adelante: según el estado y las votaciones.

## 12. Reglas de coherencia

- No contradecir nunca lo ya publicado. Guardar un resumen de cada episodio publicado en historial.md.
- Antes de escribir un episodio, leer BIBLIA.md, estado.json e historial.md.

## 13. Estilo de personajes

Los personajes de todos los vídeos salen del módulo `src/videos/pruebaC/toonV2.ts` (hoja de referencia:
`out/hoja_personajes.png`). Usar SIEMPRE este estilo, no los personajes antiguos de toon.ts (v1).

- **Base:** cartoon 2D plano tipo tarjeta con contorno grueso de tinta ciruela (`#241726`, más grueso en el lado
  en sombra), cabezas de caricatura grandes (~4,5 cabezas de alto), colores planos con sombreado a dos tonos.
- **Cuerpo masculino realista y estilizado:** hombros redondeados (nunca cuadrados), deltoides más anchos que el
  pecho, tronco que se estrecha hacia la cintura, cadera más estrecha que los hombros. Brazos largos: la mano llega
  a medio muslo. Extremidades con volumen anatómico (deltoides → bíceps → codo → antebrazo → muñeca) y manos
  simples tipo manopla con pulgar (no bolas ni dedos sueltos). Mandíbula cuadrada.
- **Ropa de calle, no deportiva (de momento):** tú llevas sudadera verde con cremallera, capucha, cordones y
  bolsillo, pantalón gris azulado y zapatillas blancas. Tu hermano: chupa azul con franja dorada curvada y bajo
  acanalado, vaqueros. Ojeador 1: cazadora oliva, libreta rectangular clara en una mano y bolígrafo en la otra
  (mano levantada). Ojeador 2: abrigo azul, bufanda de rayas granate y crema cruzada al cuello con nudo y extremo
  colgante, gorra plana de tweed, señala con el brazo (hombro de ese lado algo elevado).
- **Caras:** ojos con forma (esclerótica blanca, iris de color, pupila, brillo, línea de párpado gruesa, sin
  rabillo de pestañas ni arcos marcados), cejas bajas, rectas y gruesas del color del pelo oscurecido, nariz de
  trazo simple, boca según expresión (tú y tu hermano: medio sonrisa `confident`).
- **Tú (16 años):** pelo rubio corto tipo crop (laterales degradados, flequillo corto y desfilado, orejas a la
  vista), ojos azules `#4f74c4`, piel `#f8d5b0`.
- **Tu hermano (21 años):** un poco más alto y de hombros más anchos que tú, pelo castaño oscuro despeinado,
  mandíbula más marcada, barba de pocos días (sombra + puntitos), MISMO color de ojos azul y misma nariz que tú
  para que se note que sois hermanos.
- **Ojeadores:** adultos (uno más alto y delgado, otro más corpulento), pelo canoso, bigote; ropa de invierno.
- **Reglas de dibujo:** las mangas van debajo del tronco para que el hombro redondeado del torso tape la costura;
  los contornos cerrados (tronco) deben tener coordenadas Y monótonas a lo largo del lado para que Catmull-Rom no
  forme bucles en las esquinas. Revisar siempre con Gemini (nota mínima 7/10) antes de aprobar cambios.
- Pendiente: la copia animada de `src/videos/simFinal/toonV2.ts` todavía tiene la versión anterior; al hacer el
  próximo vídeo hay que portar estas reglas a los personajes animados.
