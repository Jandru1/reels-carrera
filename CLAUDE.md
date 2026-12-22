
# Proyecto: "Modo Carrera" – Reels de Instagram animados en 3D

## Qué es

Serie de Reels (vertical 1080x1920, 30 fps, 30-45 s) sobre la carrera de un futbolista ficticio, Leo Marín
(17 años, delantero del CD Atlético Riberas, Tercera División). Cada episodio termina con una decisión A/B
que vota el público ("Comenta A o B"). Clubes y jugadores SIEMPRE ficticios.
Estilo de referencia: escenas 3D tipo videojuego indie, iluminación nocturna azulada, cortes cada 1-2 s,
cámara cinematográfica, narrador con voz grave, subtítulos palabra a palabra arriba, gancho en el segundo 0.

## Herramientas y comandos

- Blender 5.3.1 en segundo plano: /Applications/Blender.app/Contents/MacOS/Blender -b -P <script.py>
Usar motor EEVEE (no Cycles). Extensión MPFB 2.0.18 instalada (generador de personajes) con system assets.
Docs de la API de MPFB: clonar https://github.com/makehumancommunity/mpfb2 en /tmp/mpfb2 y leer docs/services.
- Revisión de imágenes/vídeos con Gemini (los vídeos hay que subirlos antes):
FILE_URI=$(gemini-api files upload <archivo> --wait --output-format json --jq '.name')
gemini-api analyze -m gemini-flash-lite-latest --input "$FILE_URI" "<pregunta>"
Las imágenes PNG se pueden pasar directamente con --input <imagen>.
- Remotion + skills de motion graphics y GSAP instaladas, para el montaje final.

## Estructura

- assets/personajes/ -> leo.json (parámetros editables) y leo.blend
- assets/mixamo/ -> animaciones descargadas de Mixamo (FBX)
- scripts/ -> scripts de Blender y de montaje
- guiones/ -> guiones de cada episodio
- out/ -> renders e imágenes de prueba

## Reglas de trabajo (obligatorias)

1. Lee la sección "Estado actual" al empezar y ACTUALÍZALA al terminar cada tarea. **Estado actual nunca debe superar 15 líneas** (solo fase actual, qué está aprobado, qué es lo siguiente; detalle técnico en HISTORIAL_TECNICO.md).
2. Toda revisión con Gemini debe ser exigente: comparar con lo pedido, decirle qué es intencionado,
pedir lista de fallos y nota del 1 al 10. Rehacer si la nota es menor que 7 (máximo 2-3 rondas).
3. Nunca digas que algo funciona sin comprobarlo en las imágenes o el vídeo renderizado.
4. No construyas personajes ni objetos orgánicos con cubos o primitivas: usa MPFB, Mixamo o assets ya hechos.
5. El sujeto principal siempre bien iluminado y ocupando buena parte del encuadre. Nada de pantallas casi negras.
6. Trabaja de forma concisa: no muestres salidas largas de comandos. Las conversaciones largas fallan
con los modelos gratuitos.
7. Si algo falla por "servicio ocupado" o límites del proveedor, no reintentes en bucle: guarda el progreso
en "Estado actual" y avisa.
8. No me hagas preguntas salvo que sea imprescindible: decide tú los detalles razonables.
9. **Previews obligatorios**: tras renderizar cualquier vídeo, crea en `previews/` una versión ligera (misma duración, 540x960, <5 MB) y una hoja de fotogramas PNG (1 frame cada 0.5 s). Súbelas al repo y di el nombre del archivo. Excepción en `.gitignore` para `previews/*.mp4`.

## Repositorio

- Al terminar cada tarea, revisa las claves como en el punto 1 de los requisitos de GitHub (busca `sk-or-`, `nvapi-`, `AIza`, `sk_`, `ELEVENLABS_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY` en los archivos que se van a subir). Si aparece alguna clave real, NO subas nada y avisa.
- Nunca uses push forzado ni borres el historial.
- Haz commit con un mensaje en español que explique qué se hizo, y push.

## Hoja de ruta

- [x]  Fase 0: herramientas instaladas (FCC, skills, gemini-api, Node, Blender, MPFB).
- [x]  Fase 1b: crear a Leo con MPFB por script (leo.json + scripts/crear_leo.py -> leo.blend),
en T-pose (necesaria para Mixamo, NO cambiarla), renders frente/perfil/tres cuartos, revisión Gemini completada.
- [ ]  Fase 1c: subir a Leo a Mixamo (MPFB "Mixamo reduced doll") y descargar ~20 animaciones aplicadas a él.
- [ ]  Fase 2: estadio de noche por script (césped, porterías, gradas, focos, afición) + revisión.
- [ ]  Fase 3: primera jugada de 5 s (Leo chuta y marca, cámara detrás) + revisión.
- [ ]  Fase 4: kit de planos reutilizables (primer plano, detrás, balón en la red, grada, cámara lenta).
- [ ]  Fase 5: sonido (voz de narrador, música, efectos).
- [ ]  Fase 6: montaje en Remotion (clips 3D + subtítulos + carta del jugador, ruleta, decisión A/B + audio).
- [ ]  Fase 7: episodio 1 completo + descripción de Instagram.
- [ ]  Fase 8: automatización total (un mensaje = un episodio).

## Estado actual

- **Fase**: 1b completada (Leo en T-pose, listo para Mixamo). Pruebas A/B/C y simFinal renderizadas.
- **Aprobado**: hoja personajes v4 (`out/hoja_personajes.png`), sim_cast.png. Pendiente: expresiones V4, variantes V4/V5, prueba B, fase2_25d, storyboard v2.
- **Siguiente**: Fase 1c (subir Leo a Mixamo y descargar ~20 animaciones).
- **Repo**: https://github.com/Jandru1/reels-carrera (público, 317 archivos, ~186 MB). Detalle técnico en HISTORIAL_TECNICO.md.

## Biblia del proyecto

Antes de escribir guiones o episodios, lee SIEMPRE BIBLIA.md (historia, personajes, reglas del juego y estilo).
Importante: el protagonista no tiene nombre (siempre "tú") y el hermano tampoco (siempre "tu hermano").
