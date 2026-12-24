# Ideas de `thuann-vn/claude-3d-animated-shorts` aplicables a nuestro motor

Lectura hecha sin instalar ni ejecutar nada del repositorio (copia solo en `/tmp`, ya borrada).
Su código es MIT (permiso amplio, con aviso de copyright); los muebles de Kenney y KayKit son CC0.
No se ha copiado código: las ideas habría que reescribirlas con nuestro propio código.
Ordenadas de más a menos útil para nosotros.

1. **Muebles CC0 para escenarios interiores** (Kenney Furniture Kit 2.0 en GLB y KayKit Furniture Bits en glTF, ambos CC0).
   *Qué es*: cargar muebles realistas con materiales PBR (sofá, mesa baja, tele, cuadros, lámpara, nevera, estanterías, cama, taquillas, banco, planta) con una escala fija por kit calibrada contra la altura del muñeco, centrados por caja de límites y sin contorno de tinta (así el mundo se ve como 3D iluminado y solo el personaje es "juguete").
   *Mejora*: `CasaFamiliar` y `Vestuario` dejan de ser cajas vacías; dan profundidad, escala y coherencia con los 5 escenarios del guion.
   *Dificultad*: media. *Externo*: sí (descargar los dos packs CC0).

2. **Cadena de imagen cinematográfica unificada** para `MotorGuion` (efecto de grade propio + bloom + DOF + SMAA + oclusión ambiental).
   *Qué es*: un solo pase de post sobre el render con exposición, contraste, saturación, sombras teñidas en frío, luces en cálido, viñeta, grano y halos suaves; foco y apertura por plano; oclusión de contacto bajo muebles y esquinas.
   *Mejora*: hoy es ACES con exposición 1.12 y un filtro CSS; con un grade medido y constante los 5 escenarios se ven como una sola serie y los planos interiores ganan fondo y volumen.
   *Dificultad*: media-alta (encajar con `@remotion/three`). *Externo*: paquetes npm `postprocessing` y `n8ao` (MIT), o versión propia más simple.

3. **Caras dibujadas por código como textura sobre la cabeza** (decal de canvas por expresión, con temblor de trazo "hecho a mano" y 2-3 variantes que alternan cada pocos fotogramas).
   *Qué es*: cada expresión se dibuja en un canvas 1024² (ojos con párpado, pupilas con dirección de mirada, cejas, boca, mejillas, sudor) y se aplica como textura sobre la cara; el "line boil" da vida sin animar geometría.
   *Mejora*: nuestros 11 estados de ánimo son geometría fija; una capa dibujada encima permitiría parpadeo, mirada que sigue al rival y bocas más expresivas en primeros planos, manteniendo el muñeco V4.
   *Dificultad*: baja-media. *Externo*: no.

4. **Boca de hablar y gestos de escucha con las marcas de palabra**.
   *Qué es*: usar `narrador_timings.json` (ya lo tenemos) para abrir/cerrar la boca en los planos donde el personaje habla, alternando 2-3 formas de boca; para el que escucha, cabeza ladeada, cejas y parpadeo.
   *Mejora*: los planos de diálogo (padre/madre, ojeadores, entrenador) dejan de tener caras inmóviles mientras suena la voz.
   *Dificultad*: media. *Externo*: no.

5. **Detalles de ropa por personaje ajustados a la superficie del cuerpo** (botones, corbata, cuello, capucha, capucha delantera, cinturón, medias, guantes, gorra) con las piezas largas (corbata) inclinándose con la barriga.
   *Qué es*: piezas pequeñas atadas al hueso del torso que se pegan al perfil del cuerpo a su altura, para que no floten de lado.
   *Mejora*: hoy el reparto (hermano, padres, entrenador, ojeadores, rivales, portero) se parece demasiado; con ropa y accesorios distintos se reconocen en un plano lejano y en las viñetas.
   *Dificultad*: media. *Externo*: no.

6. **Luz de personaje: rim cálido + kicker frío + sombreado cel de dos tonos**.
   *Qué es*: borde cálido por el lado de la luz principal, borde frío por el lado opuesto, y en la cabeza un degradado suave con un pequeño resplandor interior; la dirección del rim se ajusta en cada plano para que venga del sol.
   *Mejora*: separa al muñeco del fondo en escenarios claros (campo, grada) y en interiores oscuros, y da acabado de serie en lugar de muñeco plano.
   *Dificultad*: media. *Externo*: no.

7. **Vida en el escenario: haces de sol por ventana, parche de luz en el suelo, motas de polvo, ropa que se mueve, nubes y pájaros**.
   *Qué es*: planos aditivos con degradado para los haces y el parche de luz; puntos flotantes que siguen el foco de cámara; elementos lejanos con movimiento lento (nubes girando, ropa con vaivén, pájaros).
   *Mejora*: `CasaFamiliar`, `Vestuario`, `GradaPueblo` y el campo dejan de estar quietos; las motas y los haces dan profundidad y un toque cinematográfico barato.
   *Dificultad*: media. *Externo*: no.

8. **Lenguaje de cámara por plano**: cada plano se mueve un poco (acercamiento, descenso desde esquina alta, paneo) y se añaden recursos como zoom vertiginoso (la cámara retrocede mientras el campo de visión se cierra), látigo con ligero balanceo entre reacciones, plano por encima del hombro y zoom seco; foco automático por plano.
   *Mejora*: nuestro `camara` es una lista cerrada de 5 movimientos; esto da ritmo a las reacciones, marca los momentos "golpe" (chute, gol, decisión) y evita planos estáticos largos.
   *Dificultad*: media (ampliar `camara` y `FORMATO.md`). *Externo*: no.

9. **Contorno en píxeles de pantalla con temblor de pincel** (grosor constante a cualquier distancia, más grueso bajo la barbilla, color marrón oscuro en vez de negro puro).
   *Mejora*: el contorno del muñeco se lee igual en plano lejano que en primer plano, y el trazo irregular encaja con el estilo de cómic de nuestras viñetas.
   *Dificultad*: media. *Externo*: no.

10. **Verificación automática ampliada** (`scripts/verificar_render.py`): por fotograma medir luminancia media, desviación, saturación y movimiento; detectar saltos de fotograma no previstos (posibles "pops"), tramos congelados (fotogramas casi idénticos), blancos y negros no planificados; estadísticas por plano; sonoridad EBU R128 y silencios largos; hojas de contacto cada 2 s con el número de fotograma impreso.
    *Mejora*: hoy solo detectamos fotogramas casi negros y animaciones sin movimiento; esto caza planos apagados, cortes que saltan y audios bajos antes de enviar al móvil. Además, fijar un objetivo de luminancia media (aprox. 100-130/255) con los muñecos como lo más claro.
    *Dificultad*: baja-media. *Externo*: ffmpeg (ya usado), numpy y Pillow.
