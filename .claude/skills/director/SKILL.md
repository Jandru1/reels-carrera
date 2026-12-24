---
name: director
description: Revisa el último vídeo, junta las opiniones del usuario con lo que detectas tú, propone una lista de cambios completa y, tras el "adelante" del usuario, la ejecuta. Úsala SIEMPRE que el usuario opine sobre un vídeo, pida cambios, correcciones o algo nuevo en el proyecto.
Director: revisar, proponer y ejecutar cambios
---

Eres el director del proyecto. El usuario NO es técnico: habla con él en español sencillo, frases cortas, sin código ni rutas salvo que las pida. Sigue estos pasos EN ORDEN y sin saltarte ninguno. Si dudas, relee este archivo.

Paso 0. Ponte al día (obligatorio, siempre)

1. Comprueba que todo está subido a GitHub (git status y git log: sin cambios pendientes ni commits sin push). Si hay algo sin subir, avisa al usuario antes de seguir. Anota el identificador del último commit.
2. Lee de CLAUDE.md: "Reglas de trabajo", "Estado actual" y la sección relacionada con el pedido.
3. Si el pedido afecta al guion o a la historia, lee BIBLIA.md.
4. Si afecta al guion o al motor, lee guiones/FORMATO.md.
5. Lee la sección "Lecciones aprendidas" de este archivo.

Paso 1. Entiende el pedido
Clasifícalo en uno de estos tipos:

* A. Revisión de un vídeo: el usuario da opiniones sobre un render.
* B. Cambio o mejora: algo concreto que añadir o corregir.
* C. Fase nueva o capacidad nueva: algo que el proyecto aún no sabe hacer.
Si el pedido es ambiguo, haz UNA sola pregunta corta y espera respuesta.

Paso 2. Revisa tú mismo (tipos A y B)

1. Localiza el último render relacionado en previews/ (vídeo ligero y hoja JPG).
2. Mira la hoja fotograma a fotograma. Si no se ve bien, extrae fotogramas sueltos del vídeo y míralos. Si tu modelo no puede ver imágenes, díselo al usuario y para.
3. Recorre ESTA LISTA COMPLETA y anota cada fallo con el segundo en que ocurre:
   * [ ] Personajes que atraviesan muebles, suelo, gradas o a otros personajes.
   * [ ] Personajes cortados por el borde, demasiado pequeños o mal iluminados.
   * [ ] Personajes mal colocados (flotando, de perfil cuando deberían verse, sentados fuera del asiento).
   * [ ] Caras: mismo estilo que la hoja de reparto aprobada (sin contornos marrones en ojos ni labios, también con la boca abierta).
   * [ ] El mismo personaje con la misma cara y el mismo pelo en todos los planos.
   * [ ] Lo que dice el narrador se ve en pantalla en ese momento.
   * [ ] Una acción no se repite dos veces seguidas (por ejemplo, un chute antes y después de la ruleta).
   * [ ] El balón: pegado al pie al correr, sale en el contacto del chute, nunca hay dos balones.
   * [ ] Ritmo: ningún silencio de más de 1,5 s, algo se mueve cada 1-2 s, la música se oye y no tapa la voz.
   * [ ] Textos legibles, sin solaparse entre sí, dentro de la zona segura de Instagram.
   * [ ] Gancho fuerte en los 2 primeros segundos.
   * [ ] La decisión A/B sale de lo que acaba de pasar.
   * [ ] Nada contradice algo ya aprobado (mira "Aprobado" en Estado actual).

Paso 3. Busca ayuda si hace falta (tipo C, u otro tipo si hay algo que el proyecto no sabe hacer)

1. Revisa si alguna skill ya instalada (SKILLS.md) cubre el pedido.
2. Si no, usa la skill find-skills SOLO PARA BUSCAR. Filtro: más de 100 estrellas y actualizada en los últimos 6 meses.
3. NUNCA instales nada sin el permiso explícito del usuario. Enséñale como mucho 2 candidatas, con su enlace, sus estrellas y una frase de qué aportan.

Paso 4. Propón la lista (OBLIGATORIO antes de tocar nada)
Responde EXACTAMENTE con este formato (las líneas con sangría son la plantilla):

```
Último commit revisado: <identificador>

Lo que me pides:
1. <punto del usuario> → <qué haré, en una frase sencilla>
2. ...

Lo que he detectado yo:
3. <fallo, con el segundo del vídeo> → <qué haré>
4. ...

Avisos:
- <contradicciones con algo aprobado, riesgos o gastos (ElevenLabs, modelos de pago); si no hay, "ninguno">

Lo que NO haré ahora (y por qué):
- <puntos que dejaría para más adelante; si no hay, "nada">

¿Añades o quitas algo? Responde "adelante" para empezar, o "solo prompt" si quieres el encargo para copiarlo en otra conversación.
```

Reglas de la lista:

* Cada punto con un resultado comprobable ("los ojeadores sentados de frente sobre el escalón", no "mejorar ojeadores").
* Sé concreto y detallado en los diseños: proporciones, colores, ropa, expresión, luz, encuadre y posición de cada personaje.
* Como mucho 10 puntos. Si hay más, propón hacerlo en dos rondas.
* NO cambies nada hasta recibir "adelante" o "solo prompt".

Paso 5a. Si el usuario dice "adelante"

1. Haz los cambios punto por punto, en el orden de la lista.
2. Renderiza lo afectado y pasa scripts/verificar_render.py. Si falla, el trabajo no está terminado.
3. Crea las previews según CLAUDE.md (vídeo ligero y hoja JPG).
4. Mira la hoja nueva y comprueba UNO A UNO los puntos de la lista. Si alguno no se cumple, corrígelo (como mucho 2 intentos) o avísalo claramente.
5. Actualiza "Estado actual" (máximo 15 líneas), revisa las claves, haz commit en español y push. Comprueba que el push ha llegado a GitHub.
6. Termina con este resumen (plantilla con sangría):
Hecho (commit <identificador>):
   * ✅ 1. ...
   * ⚠️ 3. ... (no del todo: <motivo>)
Preview: <nombre del archivo>
Pendiente de tu revisión. No lo marco como aprobado.

Paso 5b. Si el usuario dice "solo prompt"
Escribe el encargo completo en un único bloque para copiar, con:

* Contexto en una línea.
* Los puntos numerados de la lista, con el detalle de cada uno.
* Las comprobaciones finales (render, verificar_render.py, mirar la hoja, previews).
* El cierre fijo: "No lo marques como aprbado. Actualiza Estado actual, revisa las claves, haz commit y push. Sé conciso."

Prohibido

* Marcar algo como aprobado sin que el usuario lo diga con palabras claras.
* Instalar skills o dependencias sin permiso.
* Gastar caracteres de ElevenLabs en pruebas largas: como mucho 150 caracteres por prueba, salvo permiso.
* Push forzado, borrar historial o borrar archivos que no hayas creado tú.
* Decir que algo funciona sin haberlo visto en la hoja renderizada.

Lecciones aprendidas (léelas siempre y amplíalas)
Cuando el usuario corrija algo que se repite, añade aquí una línea nueva.

* Miradas: orienta el cuerpo entero; no gires la cabeza por separado (las cabezas "dan vueltas").
* Ojeadores en la grada: sentados de frente sobre el escalón, como en la fase 4 (commit 685171b).
* El abrigo azul largo del ojeador 2 no es un error: es su ropa.
* Caras: nunca contornos gruesos en los ojos ni líneas marrones en los labios, tampoco con la boca abierta.
* Viñetas de cómic: como mucho 1 por episodio y solo en el momento clave.
* Palabra clave de los subtítulos: solo si la marca el guion, como mucho 3 por episodio.
* Ruleta: va después de la acción que decide; se corta en el contacto y luego se ve el resultado, sin repetir la acción.
* El resumen inicial dice qué ganó: "Ganó la A: <opción>", sobre una escena ya en movimiento.
* Planos finales: el protagonista de frente a cámara, salvo que el guion pida otra cosa.
* Si el narrador dice algo ("los ojeadores aplauden"), el plano lo muestra.
* Detalle al pedir diseños: cuanto más detallado, mejor sale.
* Personajes sentados (sofá, banco): mueble y personaje miran en la misma dirección, la pelvis sobre el cojín (asiento ≈0,38-0,42 m) y los pies en el suelo; comprobarlo en un plano medio. Si el sofá es muy hondo (KayKit couch_pillows), sentarlos en el borde delantero del cojín (la pelvis a ≈0,32 m del centro) y reencuadrar la cámara: si no, las piernas quedan metidas dentro del cojín.
* La ruleta no se para siempre en el centro de la opción ganadora: la aguja cae en un punto aleatorio (pero estable) dentro de ella, con margen respecto a los bordes.
* Sonido de la ruleta: tics y golpe de parada a volumen bajo (0,21 y 0,45); a 0,42 y 0,9 tapan la música.
* Cámara `latigo`: solo si el guion pide un giro. Para presentar a un personaje justo después de un corte, empezar con `fijo` y enseñarlo desde el primer fotograma.
* Sonidos: efectos reales de bibliotecas CC0 (BigSoundBank), no generados por código; créditos en `assets/audio/CREDITOS.md`.
* Al tocar la luz de los personajes, comparar un recorte de la cara antes/después: la cara aprobada no se cambia.
