# Fase 2 – Capas 2.5D (banana3-25d-parallax adaptada a OpenRouter)

Modelo: google/gemini-nano-banana-3 vía OpenRouter (scripts/gen_imagenes_C.py). Como OpenRouter no devuelve alfa nativo, las capas de personaje/objeto se piden sobre verde croma #00FF00 y se recortan con scripts/capas_fase2.py (misma clave de croma que scripts/recortar_C.py). Las placas de fondo se piden como edición de la ilustración original sin los sujetos.


## Plano 1 – primer plano cara (tasks/p1)

Cámara: figure8_loop · duración 2.5 s · 30 fps · base_zoom 1.12 · vídeo: tasks/p1/output/p1_figure8_loop.mp4

- **L1.png** (z=2400, blur 1.0)
  > PLACA DE FONDO (sin personajes). Usa la imagen adjunta como original a editar.

Edita la imagen adjunta: ELIMINA POR COMPLETO al chico rubio (su cabeza, pelo, cuello, orejas, camiseta blanca con ribete granate y hombros) de modo que NO quede NINGUNA persona en la imagen. Rellena todo el hueco que ocupaba con lo que hay detrás de él, de forma continua y sin costuras: el cielo naranja de atardecer con nubes (en la zona superior y derecha), las casas del pueblo con tejados de teja y la torre de la iglesia con su cruz a la izquierda, las colinas del fondo y el campo de tierra ocre con sus líneas de cal y la portería a la izquierda. Mismo encuadre, misma composición, misma luz, mismos colores, mismo estilo de novela gráfica (contorno de tinta y pinceladas) que la imagen adjunta. Ilustración completa que llene todo el lienzo vertical 9:16. SIN texto, SIN letras, SIN logos.

- **L2.png** (z=1000)
  > CAPA DE PERSONAJE sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO al chico rubio de 16 años (cabeza, pelo rubio despeinado, cuello, orejas, camiseta blanca con cuello y ribetes granate y hombros), EXACTAMENTE igual que en la imagen: misma cara, misma mirada decidida, mismas gotas de sudor, misma iluminación cálida desde atrás, mismo contorno de tinta y mismas pinceladas. Consérvalo en la MISMA posición y el MISMO tamaño que ocupa en la imagen original dentro del lienzo vertical 9:16. Sustituye TODO el resto (el pueblo, el cielo, el campo, la portería) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin sombras, sin texturas y sin marcos. No recortes ni amplíes al personaje: deja aire verde croma a su alrededor. El borde del personaje debe ser limpio y nítido, sin halo verde dentro de la piel ni de la camiseta. SIN texto.


## Plano 2 – general campo (tasks/p2)

Cámara: push_in · duración 2.6 s · 30 fps · base_zoom 1.12 · vídeo: tasks/p2/output/p2_push_in.mp4

- **L1.png** (z=2400, blur 1.0)
  > PLACA DE FONDO (campo vacío, sin personas). Usa la imagen adjunta como original a editar.

Edita la imagen adjunta: ELIMINA POR COMPLETO a todas las personas de la imagen: (1) los DOS OJEADORES que están de pie junto a la grada de piedra a la izquierda, (2) el chico rubio que corre de espaldas en primer plano y su sombra, y (3) el balón. La grada de piedra y su tejadillo tienen que quedar VACÍOS y completos (rellena con los escalones de piedra, el muro de piedra y el campo de tierra lo que tapaban los ojeadores, sin ningún hueco). Donde estaba el chico y el balón pinta tierra ocre continua con alguna calva de hierba y las líneas de cal desgastadas, como el resto del campo. Conserva todo lo demás idéntico: la portería del fondo a la derecha, el muro de piedra, los chopos, las casas del pueblo, la torre de la iglesia, el sol naranja bajo y el cielo de atardecer. Mismo encuadre, misma composición, misma luz y mismo estilo de novela gráfica que la imagen adjunta. Ilustración completa que llene todo el lienzo vertical 9:16. SIN NINGUNA PERSONA. SIN texto, SIN letras, SIN logos.

- **L2.png** (z=1200)
  > CAPA DE PERSONAJE sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO al chico rubio de 16 años visto de espaldas que corre hacia la portería: pelo rubio, camiseta blanca con ribetes granate, pantalón corto azul marino, medias blancas hasta la rodilla y botas de fútbol oscuras, con los brazos en movimiento y una pierna levantada, EXACTAMENTE igual que en la imagen (misma pose, mismos colores, mismo contorno de tinta y misma iluminación). Consérvalo en la MISMA posición y el MISMO tamaño que ocupa en la imagen original dentro del lienzo vertical 9:16. NO incluyas el balón ni el polvo del suelo. Sustituye TODO el resto (el campo, la grada, los ojeadores, la portería, el pueblo, el cielo, la sombra del suelo) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin sombras, sin texturas. No recortes ni amplíes al personaje: deja aire verde croma a su alrededor. Borde limpio y nítido, sin halo verde dentro del personaje. SIN texto.

- **L3.png** (z=1100)
  > CAPA DE OBJETO sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO el balón de fútbol clásico de pentágonos blancos y negros que está en el suelo a la derecha de los pies del chico, EXACTAMENTE igual que en la imagen: mismo tamaño, mismos pentágonos, mismo contorno de tinta, misma luz cálida y misma sombra de tinta bajo el balón. Consérvalo en la MISMA posición y el MISMO tamaño que ocupa en la imagen original dentro del lienzo vertical 9:16, ocupando una zona pequeña en la parte inferior derecha. Sustituye TODO lo demás (el campo, el chico, la portería, el pueblo, el cielo) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin texturas. No lo amplíes ni lo muevas. Borde limpio y nítido. SIN texto.


## Plano 3 – ojeadores en la grada (tasks/p3)

Cámara: dolly_zoom · duración 2.6 s · 30 fps · base_zoom 1.0 · vídeo: tasks/p3/output/p3_dolly_zoom.mp4

- **L1.png** (z=2400, blur 1.0)
  > PLACA DE FONDO (grada de piedra vacía, sin personas). Usa la imagen adjunta como original a editar.

Edita la imagen adjunta: ELIMINA POR COMPLETO a los dos hombres sentados en la grada de piedra (el del bigote con cazadora verde oliva y el de la gorra plana con abrigo azul) de modo que NO quede NINGUNA persona en la imagen. Rellena todo el hueco que ocupaban con los escalones anchos de piedra gastada, el muro de piedra con hierba en las juntas y la parte de cielo y pueblo que quede detrás, de forma continua y sin costuras. Conserva todo lo demás idéntico: el muro de piedra a la izquierda, el cielo naranja de atardecer, el pueblo con la torre de la iglesia, la portería y el campo de tierra a la derecha. Mismo encuadre, misma composición, misma luz rasante cálida, mismos colores y mismo estilo de novela gráfica (contorno de tinta y pinceladas) que la imagen adjunta. Ilustración completa que llene todo el lienzo vertical 9:16. SIN NINGUNA PERSONA. SIN texto, SIN letras, SIN logos.

- **L2.png** (z=1000)
  > CAPA DE PERSONAJES sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO a los DOS OJEADORES SENTADOS en los escalones de piedra, EXACTAMENTE igual que en la imagen: a la izquierda el ojeador 1 (hombre de unos 55 años, pelo canoso corto, bigote canoso espeso, cazadora verde oliva con bolsillos, pantalón gris oscuro, botas marrones) inclinado escribiendo con el bolígrafo en la libreta que sostiene en la mano; a la derecha el ojeador 2 (hombre de unos 50 años, gorra plana de tweed marrón, abrigo azul marino largo con botones grandes, bufanda crema, pantalón gris, zapatos marrones) sentado con el brazo extendido y el índice señalando hacia la derecha. Mismas poses, mismas caras, mismas manos, mismas ropas, mismo contorno de tinta y misma luz cálida. Consérvalos en la MISMA posición y el MISMO tamaño que ocupan en la imagen original dentro del lienzo vertical 9:16. Sustituye TODO el resto (los escalones, el muro de piedra, el cielo, el pueblo, la portería y el campo) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin sombras, sin texturas. No recortes ni amplíes a los personajes: deja aire verde croma a su alrededor. Bordes limpios y nítidos, sin halo verde dentro de los personajes. SIN texto.


## Plano 4 – chute lateral (tasks/p4)

Cámara: dolly_zoom · duración 2.4 s · 30 fps · base_zoom 1.0 · vídeo: tasks/p4/output/p4_dolly_zoom.mp4

- **L1.png** (z=2400, blur 1.0)
  > PLACA DE FONDO (campo sin jugador ni balón). Usa la imagen adjunta como original a editar.

Edita la imagen adjunta: ELIMINA POR COMPLETO al chico rubio que chuta (cuerpo, piernas, botas), el balón y las líneas de velocidad y el polvo que salen de la bota, así como la sombra del jugador en el suelo. Rellena los huecos con tierra ocre continua del campo con alguna calva de hierba y la línea de cal desgastada del área que pasa por detrás, de forma continua y sin costuras. Conserva todo lo demás idéntico: la portería vieja a la derecha (sus postes y su red), el muro de piedra, las casas del pueblo con tejados de teja, las colinas y el cielo naranja de atardecer. Mismo encuadre, misma composición, misma luz cálida, mismos colores y mismo estilo de novela gráfica (contorno de tinta y pinceladas) que la imagen adjunta. Ilustración completa que llene todo el lienzo vertical 9:16. SIN NINGUNA PERSONA y SIN balón. SIN texto, SIN letras, SIN logos.

- **L2.png** (z=1100)
  > CAPA DE PERSONAJE sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO al chico rubio de 16 años en pleno chute: pelo rubio despeinado, camiseta blanca con ribetes granate, pantalón corto azul marino, medias blancas hasta la rodilla y botas oscuras, con la pierna de golpeo extendida hacia la derecha, la otra pierna atrás y los brazos abiertos, EXACTAMENTE igual que en la imagen (misma pose, mismas proporciones, mismos colores, mismo contorno de tinta y misma luz). Consérvalo en la MISMA posición y el MISMO tamaño que ocupa en la imagen original dentro del lienzo vertical 9:16. NO incluyas el balón, ni las líneas de velocidad, ni el polvo, ni la sombra del suelo. Sustituye TODO el resto (el campo, la portería, las casas, el muro, el cielo) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin sombras, sin texturas. No recortes ni amplíes al personaje: deja aire verde croma a su alrededor. Borde limpio y nítido, sin halo verde dentro del personaje. SIN texto.

- **L3.png** (z=900)
  > CAPA DE OBJETO sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO el balón de fútbol clásico de pentágonos blancos y negros que vuela a la derecha del jugador, EXACTAMENTE igual que en la imagen: mismo tamaño, mismos pentágonos, mismo contorno de tinta y misma luz cálida. Consérvalo en la MISMA posición y el MISMO tamaño que ocupa en la imagen original dentro del lienzo vertical 9:16 (a media altura, en el lado derecho). NO incluyas las líneas de velocidad, ni el polvo, ni la estela. Sustituye TODO lo demás (el campo, el jugador, la portería, las casas, el cielo) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin texturas. No lo amplíes ni lo muevas. Borde limpio y nítido. SIN texto.


## Plano 5 – balón en la red (tasks/p5)

Cámara: push_in · duración 2.6 s · 30 fps · base_zoom 1.1 · vídeo: tasks/p5/output/p5_push_in_balon.mp4

- **L1.png** (z=2400, blur 1.0)
  > PLACA DE FONDO (portería sin balón). Usa la imagen adjunta como original a editar.

Edita la imagen adjunta: ELIMINA SOLO el balón de fútbol que está dentro de la red, en la parte alta derecha de la portería, y la onda/abolladura de la red que forma alrededor. Redibuja en su lugar la red de la portería como una malla CONTINUA, regular, plana y sin abolladura, con los mismos hilos y el mismo dibujo que el resto de la red, y deja ver a través de la malla el sol, el pueblo y la iglesia que había detrás, igual que en el resto de la red. Conserva TODO lo demás EXACTAMENTE igual: los postes y el larguero de la portería, el portero de camiseta amarilla tendido en el suelo dentro de la portería, las líneas de cal, el campo de tierra con hierba, el pueblo, los chopos, la iglesia, el cielo naranja y el sol. Mismo encuadre, misma composición, misma luz y mismo estilo de novela gráfica que la imagen adjunta. Ilustración completa que llene todo el lienzo vertical 9:16. SIN balón. SIN texto, SIN letras, SIN logos.

- **L2.png** (z=900, vuelo)
  > CAPA DE OBJETO sobre fondo verde croma. Usa la imagen adjunta como original.

De la imagen adjunta dibuja SOLO el balón de fútbol clásico de pentágonos blancos y negros que está dentro de la red, en la parte alta derecha de la portería, EXACTAMENTE igual que en la imagen: mismo tamaño, mismos pentágonos, mismo contorno de tinta, misma luz cálida de atardecer. Consérvalo en la MISMA posición y el MISMO tamaño que ocupa en la imagen original dentro del lienzo vertical 9:16. NO incluyas la red, ni los postes, ni el portero, ni el polvo. Sustituye TODO lo demás (la red, la portería, el portero, el campo, el pueblo, el cielo) por un fondo VERDE CROMA puro y uniforme (#00FF00), plano y liso, sin degradados, sin texturas. No lo amplíes ni lo muevas. Borde limpio y nítido. SIN texto.
