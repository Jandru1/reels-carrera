---
name: director
description: Revisa el último vídeo, junta las opiniones del usuario con lo que detectas tú, propone una lista de cambios completa y, tras el "adelante" del usuario, la ejecuta. Úsala SIEMPRE que el usuario opine sobre un vídeo, pida cambios, correcciones o algo nuevo en el proyecto. También crea episodios nuevos y registra votos.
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

Modo episodio nuevo (cuando el usuario cuenta una idea para un episodio)
Sigue estos pasos EN ORDEN. No generes voz ni renderices nada hasta el paso 6.

1. Lee BIBLIA.md, estado.json (episodio, atributos e historial), guiones/FORMATO.md y los recursos disponibles: escenarios y encuadres (assets/escenarios/encuadres.json), reparto (assets/reparto) y animaciones (assets/mixamo/biblioteca.json).
2. Usa las skills sw-story-structure, sw-character-conflict, sw-scene-craft y viral-short-form para convertir la idea en un guion de 40-45 s: gancho con tensión en los 2 primeros segundos, un conflicto claro, un giro, la ruleta si hay una acción con resultado incierto y la decisión A/B final, que sale de lo que acaba de pasar. Si no es el primer episodio, empieza con "Ganó la A/B: <opción>" según estado.json. Narración en segunda persona y sin nombres, según la biblia. Respeta las ideas del usuario: mejóralas, no las sustituyas.
Excepción, EPISODIO 0: sin ruleta ni decisión A/B ni resultado anterior; termina con "cierre" (ver BIBLIA.md). Aun así, necesita gancho con tensión en los 2 primeros segundos.
3. Puntúa el guion del 1 al 10 en: gancho, claridad, tensión, coherencia con la biblia y fuerza del final (decisión A/B o cierre). Si alguna nota es menor de 8, reescríbelo (como mucho 2 veces).
4. Comprueba que cada plano usa solo escenarios, encuadres, personajes y animaciones que existen. Si la idea necesita algo que no existe, apúntalo como "Falta" y propón una alternativa con lo que ya existe.
5. Enséñale al usuario, en lenguaje sencillo y SIN el JSON: título y resumen en 2 frases; tabla de planos (número, segundos, qué se ve y qué dice el narrador); ruleta y opciones A/B, o el texto de cierre; notas de la puntuación; "Lo que he cambiado de tu idea y por qué"; "2-3 sugerencias opcionales"; "Falta" y la alternativa; y los caracteres de narración (coste de ElevenLabs). Termina con: "¿Cambias algo? Responde 'adelante' para hacer el vídeo."
6. Solo tras el "adelante": escribe el guion en guiones/, genera la voz, renderiza con el motor y sigue el paso 5a.

Modo registrar votos (cuando el usuario da el resultado de una votación)

1. Pide, si faltan, el número del episodio y los votos de A y de B.
2. Ejecuta scripts/registrar_voto.py, que aplica los efectos y la regla de empate.
3. Dile en 2 líneas qué opción ganó y cómo cambian los atributos. Commit y push.
4. MANUAL: crea MANUAL.md con EXACTAMENTE este contenido:

Manual de uso diario
Todo se hace hablando con Claude en la carpeta reels-carrera. Empieza siempre la frase con "Usa la skill director".
Hacer un episodio

1. Modelo: deepseek-v4.1-flash-1214.
2. Di: "Usa la skill director, modo episodio nuevo, episodio N: <tu idea en un par de frases>".
3. Lee su propuesta de guion. Si quieres cambios, díselo. Si te gusta, responde "adelante".
4. Mira el vídeo (en GitHub, carpeta previews, desde el móvil).

Corregir un vídeo

1. Di: "Usa la skill director: <lo que no te gusta, una cosa por línea>".
2. Revisa su lista y responde "adelante".
3. Cuando te guste, di: "Apruebo el episodio N".

Después de publicar (a las 24 h)

1. Di: "Usa la skill director, registra votos del episodio N: A <votos>, B <votos>".

Si algo falla

* Se corta por falta de saldo: recarga en openrouter.ai/settings/credits y di "Se cortó: revisa qué está hecho y continúa".
* Hizo cambios sin enseñarte la lista: di "Sigue la skill director: primero la lista y espera mi adelante".
* No ves el vídeo nuevo: di "Comprueba que todo está subido a GitHub".

Normas de oro

* Nunca digas "apruebo" sin haber visto el vídeo.
* Si dudas, pide "solo prompt" y consúltalo antes.

Lecciones aprendidas (léelas siempre y amplíalas)
Cuando el usuario corrija algo que se repite, añade aquí una línea nueva.

* Miradas: ver guiones/FORMATO.md («Miradas (`mira_a`)»).
* Ojeadores en la grada: ver guiones/FORMATO.md (tabla de encuadres).
* El abrigo azul largo del ojeador 2 no es un error: es su ropa.
* Caras: nunca contornos gruesos en los ojos ni líneas marrones en los labios, tampoco con la boca abierta.
* Viñetas de cómic: ver guiones/FORMATO.md («Valores válidos»).
* Palabra clave de los subtítulos: ver guiones/FORMATO.md («Notas de montaje»).
* Ruleta: ver guiones/FORMATO.md («Ruleta»).
* El resumen inicial: ver guiones/FORMATO.md («Datos generales»).
* Planos finales: ver guiones/FORMATO.md («Notas de montaje»).
* Si el narrador dice algo ("los ojeadores aplauden"), el plano lo muestra: ver guiones/FORMATO.md («Reglas de guion»).
* Detalle al pedir diseños: ver CLAUDE.md (regla 13).
* Personajes sentados (sofá, banco): ver guiones/FORMATO.md (tabla de encuadres y nota de `asiento`).
* Parada de la ruleta: ver guiones/FORMATO.md («Notas de montaje»).
* Sonido de la ruleta: tics y golpe de parada a volumen bajo (0,21 y 0,45); a 0,42 y 0,9 tapan la música.
* Cámara `latigo`: solo si el guion pide un giro. Para presentar a un personaje justo después de un corte, empezar con `fijo` y enseñarlo desde el primer fotograma.
* Sonidos: efectos reales de bibliotecas CC0 (BigSoundBank), no generados por código; créditos en `assets/audio/CREDITOS.md`.
* Al tocar la luz de los personajes, comparar un recorte de la cara antes/después: la cara aprobada no se cambia.
