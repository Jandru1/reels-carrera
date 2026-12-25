# Manual de uso diario

Todo se hace hablando con Claude en la carpeta reels-carrera. Empieza siempre la frase con "Usa la skill director".

## Qué modelo usar

Usas Claude Pro. Elige el modelo en el selector de la app.

* Sonnet: el día a día (correcciones, votos, dudas).
* Opus: solo para crear episodios o arreglar lo que Sonnet no consiga.

## Si te quedas sin límite

Vuelve a Free Claude Code (solo como respaldo):

1. En una terminal, escribe `fcc-server` y déjala abierta.
2. En otra terminal, dentro de la carpeta reels-carrera, escribe `fcc-claude`.
3. Escribe `/model` y elige deepseek-v4.1-flash-1214.
4. Di: "Se cortó: revisa qué está hecho y continúa".

## Hacer un episodio

1. Modelo: Opus.
2. Di: "Usa la skill director, modo episodio nuevo, episodio N: <tu idea en un par de frases>".
3. Te ofrecerá 3 ganchos (el arranque) y 3 cierres. Elige uno de cada, por ejemplo: "gancho 2, cierre a".
4. Lee su propuesta de guion. Si quieres cambios, díselo. Si te gusta, responde "adelante".
5. Mira el vídeo (en GitHub, carpeta previews, desde el móvil).

## Corregir un vídeo

Modelo: Sonnet. Si no lo consigue, cambia a Opus.

1. Di: "Usa la skill director: <lo que no te gusta, una cosa por línea>".
2. Revisa su lista y responde "adelante".
3. Cuando te guste, di: "Apruebo el episodio N".

## Después de publicar (a las 24 h)

1. Di: "Usa la skill director, registra votos del episodio N: A <votos>, B <votos>".

## Si algo falla

* Free Claude Code se corta por falta de saldo: recarga en openrouter.ai/settings/credits y di "Se cortó: revisa qué está hecho y continúa".
* Hizo cambios sin enseñarte la lista: di "Sigue la skill director: primero la lista y espera mi adelante".
* No ves el vídeo nuevo: di "Comprueba que todo está subido a GitHub".

## Normas de oro

* Nunca digas "apruebo" sin haber visto el vídeo.
* Si dudas, pide "solo prompt" y consúltalo antes.
