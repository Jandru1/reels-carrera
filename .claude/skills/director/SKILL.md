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
   * [ ] El balón: conducción realista con toques (se adelanta por el suelo y el jugador lo alcanza), nunca pegado al pie; sale en el contacto del chute; si está delante de la portería, lo tiene a los pies; nunca hay dos balones.
   * [ ] Ningún encuadre se repite más de 2 veces en el episodio (cuenta los planos por encuadre).
   * [ ] Cada frase tiene una imagen con acción: algo pasa en pantalla mientras se dice (nada de personajes quietos con la misma pose una y otra vez).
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
* El cierre fijo: "No lo marques como aprobado. Actualiza Estado actual, revisa las claves, haz commit y push. Sé conciso."

Prohibido

* Marcar algo como aprobado sin que el usuario lo diga con palabras claras.
* Instalar skills o dependencias sin permiso.
* Gastar caracteres de ElevenLabs en pruebas largas: como mucho 150 caracteres por prueba, salvo permiso.
* Push forzado, borrar historial o borrar archivos que no hayas creado tú.
* Decir que algo funciona sin haberlo visto en la hoja renderizada.

Modo episodio nuevo (cuando el usuario cuenta una idea para un episodio)
Sigue estos pasos EN ORDEN. No generes voz ni renderices nada hasta el paso 6.

1. Lee BIBLIA.md, estado.json (episodio, atributos e historial), guiones/FORMATO.md y los recursos disponibles: escenarios y encuadres (assets/escenarios/encuadres.json), reparto (assets/reparto) y animaciones (assets/mixamo/biblioteca.json).
1b. ANTES del guion, ofrece 3 ganchos y 3 cierres distintos para que el usuario elija (usa viral-short-form). Numera los ganchos 1-3 y los cierres a-c. Cada gancho: qué se ve y qué dice el narrador en los 2 primeros segundos. Cada cierre: la frase final y la decisión A/B que plantea (en el episodio 0, el texto de cierre). Los tres deben ser de tipos distintos entre sí (no la misma idea reescrita) y usar lo que ya existe siempre que se pueda. Indica en una línea cuál recomiendas. Pregunta "¿Qué gancho y qué cierre?" y NO escribas el guion hasta que responda.
2. Usa las skills sw-story-structure, sw-character-conflict, sw-scene-craft y viral-short-form para convertir la idea, con el gancho y el cierre elegidos, en un guion de 40-45 s: gancho con tensión en los 2 primeros segundos, un conflicto claro, un giro, la ruleta si hay una acción con resultado incierto y la decisión A/B final, que sale de lo que acaba de pasar. Si no es el primer episodio, empieza con "Ganó la A/B: <opción>" según estado.json. Narración en segunda persona y sin nombres, según la biblia. Respeta las ideas del usuario: mejóralas, no las sustituyas.
Excepción, EPISODIO 0: sin ruleta ni decisión A/B ni resultado anterior; termina con "cierre" (ver BIBLIA.md). Aun así, necesita gancho con tensión en los 2 primeros segundos.
3. Puntúa el guion del 1 al 10 en: gancho, claridad, tensión, coherencia con la biblia y fuerza del final (decisión A/B o cierre). Si alguna nota es menor de 8, reescríbelo (como mucho 2 veces).
4. Comprueba qué planos usan escenarios, encuadres, personajes, objetos y animaciones que ya existen. Si la historia pide algo que no existe, en una sección "Lo que no tenemos" propón para cada cosa:

* Opción rápida: una alternativa con lo que ya existe (reutilizar o adaptar un escenario, un objeto o un personaje), explicando qué se vería.
* Opción crear: crearlo de cero, con una descripción muy detallada (proporciones, colores, materiales, luz, posición de los personajes) y la dificultad (baja, media o alta).
Pregunta al usuario, para cada cosa, si acepta la opción rápida o prefiere crearla de cero, y no sigas hasta que responda. Si elige crear, puede añadir o cambiar la descripción. Lo nuevo se crea como pieza reutilizable con el mismo estilo que lo existente (muñeco V4 y 3D por código, sin imágenes de IA, sin logos ni escudos reales), se añade a su biblioteca y, antes de usarlo en el episodio, se enseña al usuario una hoja con una imagen de cada pieza para que la apruebe. Las animaciones nuevas no se pueden crear: indica qué buscar en Mixamo, con qué ajustes descargar y con qué nombre en español guardarlo en assets/mixamo/animaciones.
5. Enséñale al usuario, en lenguaje sencillo y SIN el JSON: título y resumen en 2 frases; tabla de planos (número, segundos, qué se ve y qué dice el narrador); ruleta y opciones A/B, o el texto de cierre; notas de la puntuación; "Lo que he cambiado de tu idea y por qué"; "2-3 sugerencias opcionales"; "Lo que no tenemos" con tus respuestas; y los caracteres de narración (coste de ElevenLabs). Termina con: "¿Cambias algo? Responde 'adelante' para hacer el vídeo."
6. Solo tras el "adelante": escribe el guion en guiones/, genera la voz, renderiza con el motor y sigue el paso 5a.

Modo registrar votos (cuando el usuario da el resultado de una votación)

1. Pide, si faltan, el número del episodio y qué opción ha ganado (bastan el nombre o la letra; si no da cifras, pásale al script 1 a la ganadora y 0 al resto). Si hay ruleta, sortéala tú respetando los porcentajes.
2. Ejecuta scripts/registrar_voto.py, que aplica los efectos y la regla de empate.
3. Dile en 2 líneas qué opción ganó y cómo cambian los atributos. Commit y push.

Lecciones aprendidas (léelas siempre y amplíalas)
Cuando el usuario corrija algo que se repite, añade aquí una línea nueva.

* Posturas, campo del club y no reciclar jugadas entre protagonistas: ver guiones/FORMATO.md («Valores válidos»). Un gol de otro jugador necesita su propio encuadre, no el de los tuyos.
* Miradas: ver guiones/FORMATO.md («Miradas (`mira_a`)»).
* Quien habla nunca mira al suelo (personajes nuevos): ver guiones/FORMATO.md (campo `vista`).
* Ojeadores en la grada: ver guiones/FORMATO.md (tabla de encuadres).
* El abrigo azul largo del ojeador 2 no es un error: es su ropa.
* Caras: nunca contornos gruesos en los ojos ni líneas marrones en los labios, tampoco con la boca abierta. (La línea de contorno del estilo cómic, alrededor de la silueta, sí está aprobada.)
* Viñetas de cómic: ver guiones/FORMATO.md («Valores válidos»).
* Palabra clave de los subtítulos: ver guiones/FORMATO.md («Notas de montaje»).
* Ruleta: ver guiones/FORMATO.md («Ruleta»).
* El resumen inicial: ver guiones/FORMATO.md («Datos generales»).
* Planos finales: ver guiones/FORMATO.md («Notas de montaje»).
* Si el narrador dice algo ("los ojeadores aplauden"), el plano lo muestra: ver guiones/FORMATO.md («Reglas de guion»).
* Detalle al pedir diseños: ver CLAUDE.md (regla 13).
* Personajes sentados (sofá, banco): ver guiones/FORMATO.md (tabla de encuadres y nota de `asiento`).
* Parada de la ruleta: ver guiones/FORMATO.md («Notas de montaje»).
* La voz del narrador se tiene que oír siempre: ver guiones/FORMATO.md («El narrador manda»). Comprobar el volumen en las frases suaves y donde haya aplausos o ambiente.
* Sonido de la ruleta: tics y golpe de parada a volumen bajo (0,21 y 0,45); a 0,42 y 0,9 tapan la música.
* Cámara `latigo`: solo si el guion pide un giro. Para presentar a un personaje justo después de un corte, empezar con `fijo` y enseñarlo desde el primer fotograma.
* Sonidos: efectos reales de bibliotecas CC0 (BigSoundBank), no generados por código; créditos en `assets/audio/CREDITOS.md`.
* Al tocar la luz de los personajes, comparar un recorte de la cara antes/después: la cara aprobada no se cambia.
* Ningún encuadre más de 2 veces por episodio y cada frase con imagen en acción: ver guiones/FORMATO.md («Reglas de guion»).
* Expresiones: la cara `alegre` está aprobada y no se toca; para una alegría mayor usar `sonrisa` (ver guiones/FORMATO.md, «Cada plano»).
* Si el narrador habla de ver la tele, la cámara debe enseñar la pantalla (ver encuadre `CasaFamiliar.sofa_mirando_tele_prensa` en la tabla de encuadres).
* Cámara que acerca: revisar el ÚLTIMO fotograma de cada plano (personajes y rótulos de la tele enteros) y el primero en primeros planos (cabeza entera, sin texto encima).
* Animaciones de correr, trotar o desplazarse: el personaje tiene que avanzar de verdad (`hasta` con `lineal`, a la velocidad de sus pasos; trotar ≈ 2,3 m/s). Nunca piernas moviéndose en el sitio ni patinando.
* Peinados: contenidos (sobresalen poco desde cualquier lado) y distintos entre personajes. Los de «tú» y tu hermano, y la cara esbelta del hermano, están aprobados: no se tocan.
* Opciones y actitudes de personajes en pantalla: ver guiones/FORMATO.md («Reglas de guion»).
* Chutes: el balón sale del pie que golpea y en el fotograma del golpeo (campos `pie` y `contacto` del encuadre), con portero delante si es a portería.
* Gancho: antes de la acción decisiva, 2-4 s de espera (personaje, lo que se juega y quién mira); nunca empezar con la acción ya en marcha.
