# Proyecto: "Modo Carrera" – Reels de Instagram animados en 3D

## Qué es

Serie de Reels (vertical 1080x1920, 30 fps, 30-45 s) sobre la carrera de un futbolista ficticio de 16 años
(tú). Vives a la sombra de tu hermano (21 años), que acaba de fichar por el Real Madrid. Cada episodio
termina con una decisión A/B que vota el público ("Comenta A o B"). El protagonista no tiene nombre
(siempre "tú"); el hermano tampoco (siempre "tu hermano"). Clubes y jugadores ficticios, salvo el Real
Madrid del hermano.

Estilo: muñecos 3D sencillos tipo juguete hechos por código (muñeco V4 en `src/videos/variantes/`) dentro
de escenarios 3D (three.js + Remotion), con viñetas de cómic estáticas en momentos clave. Animaciones:
Mixamo (FBX vía FBXLoader) para fútbol complejo; animación por código para lo simple.

## Herramientas y comandos

- Remotion + three.js (`@remotion/three`, `@react-three/fiber`) para montaje y render.
- `gemini-api` CLI para revisión de imágenes/vídeos y generación de assets estáticos.
- Skills instaladas (ver `SKILLS.md`): animation-principles, banana3-25d-parallax, cartoon-3d-short,
  find-skills, gemini-api-cli, motion-art-direction, remotion-video.

## Estructura

- `src/` — composiciones Remotion (TSX + three.js).
- `scripts/` — scripts de generación (imágenes, audio, recorte, utilidades).
- `assets/` — personajes propios (`.blend`/`.json`), animaciones Mixamo en `assets/mixamo/animaciones/`.
- `public/` — recursos estáticos servidos por Remotion (FBX, imágenes, capas).
- `out/` — renders finales e imágenes de aprobación.
- `previews/` — vídeos ligeros (540x960, <5 MB) y hojas JPG (1 frame/0.5 s, ≤2 MB).
- `guiones/` — guiones de episodios.
- `referencias/` — vídeo de referencia.

## Reglas de trabajo (obligatorias)

1. Lee "Estado actual" al empezar y ACTUALÍZALA al terminar. **Máximo 15 líneas** (fase, aprobados,
   siguiente; detalle en HISTORIAL_TECNICO.md).
2. Revisión Gemini exigente: comparar con lo pedido, señalar intencionado, lista de fallos, nota 1-10.
   Rehacer si <7 (máx 2-3 rondas).
3. Nunca digas que funciona sin comprobar en imagen/vídeo renderizado.
4. **Los personajes son el muñeco V4 hecho por código; no uses imágenes de IA para personajes animados.**
5. Sujeto principal bien iluminado y ocupando buen encuadre. Nada de pantallas casi negras.
6. Trabaja conciso: no salidas largas de comandos.
7. Si "servicio ocupado" o límites, no reintentes en bucle: guarda en "Estado actual" y avisa.
8. No preguntes salvo imprescindible: decide detalles razonables.
9. **Previews obligatorios**: tras renderizar vídeo, crea en `previews/` versión ligera (misma duración,
   540x960, <5 MB) y hoja JPG (1 frame cada 0.5 s, ≤2 MB). Sube y di el nombre. Excepción en
   `.gitignore` para `previews/*.mp4` y `previews/*.jpg`.
10. **Tras cada render, ejecuta `scripts/verificar_render.py`; si falla, el vídeo no está listo.**
11. **No uses gemini-flash-lite para verificar: mira tú mismo la hoja de fotogramas con un modelo que vea imágenes.**
12. Un error nunca genera vídeo: si un FBX o asset no carga, el render se aborta con error claro (nada de texto de error sobre fondo negro).

## Repositorio

- Al terminar, revisa claves (`sk-or-`, `nvapi-`, `AIza`, `sk_`, `ELEVENLABS_API_KEY`,
  `OPENROUTER_API_KEY`, `GEMINI_API_KEY`). Si hay clave real, NO subas y avisa.
- Nunca push forzado ni borrar historial.
- Commit en español explicando qué se hizo, y push.

## Hoja de ruta

1. **Imagen**: muñeco V4, biblioteca de 70 animaciones Mixamo, viñetas de cómic desde el propio 3D, previews (hecho; retoques menores pendientes: balón y viñeta de la prueba B2, animación sentado).
2. **Sonido**: narrador con ElevenLabs y marcas de tiempo por palabra, subtítulos palabra a palabra, música que baja cuando habla el narrador y efectos.
3. **Kit de reparto y escenarios**: tu hermano, los dos ojeadores, tus padres, un entrenador, rivales y portero genéricos como muñecos V4 configurables; escenarios reutilizables (campo del pueblo, grada, casa familiar, vestuario y estadio grande).
4. **Formato de guion**: plantilla fija que se convierte en vídeo sin intervención, validada con un guion de prueba.
5. **Decisión final**: pantalla A/B, ruleta para decisiones con porcentaje, archivo estado.json con atributos y decisiones, regla de empate y plazo de votación.
6. **Control desde el móvil**: integración de Telegram de FCC; antes de publicar, el vídeo SIEMPRE se envía al móvil para el OK del usuario, que puede pedir correcciones.
7. **Marca y cuenta de Instagram**: nombre, perfil, biografía, portada y frecuencia (en paralelo).
8. **Publicación automática en Instagram** y lectura de los votos A/B en los comentarios, siempre tras el OK del usuario.
9. **Automatización completa**: un mensaje = un episodio. No se lanza hasta que el ciclo completo funcione y estén hechos el episodio 1 y las dos versiones del episodio 2.
10. Transversal: presupuesto mensual con tope, uso comercial de ElevenLabs (plan de pago al monetizar), riesgo de marca del Real Madrid, música solo generada o libre de derechos y etiqueta de contenido IA en Instagram.

## Estado actual

- **Fase**: 2 (sonido) — corregido el 404 del minicatálogo: `NOTA_REGATES` (archivo vacío) hacía fallar la carga de toda la biblioteca; `mixamoLib` ahora solo carga `animEntries` (tipo≠nota y con archivo) y renombrados los FBX en `public/mixamo/` y `assets/mixamo/animaciones/` a `toques_balon_1-4`/`espejo`, `regate_ruleta`, `recibir_entrada` (biblioteca.json sin archivos inexistentes).
- Error de carga ahora aborta el render con `cancelRender` (nunca vídeo negro con texto). Nuevo `scripts/verificar_render.py`: detecta frames casi negros y segmentos sin movimiento; reglas nuevas en CLAUDE.md (ejecutarlo tras cada render; no usar gemini-flash-lite; mirar la hoja uno mismo).
- `out/catalogo_revisado.mp4` re-renderizado (26 s, 4,4 MB): verificación OK (13/13 segmentos con movimiento, sin frames negros). Previews: `previews/catalogo_revisado_preview.mp4` (604 KB) y `previews/catalogo_revisado_sheet.jpg` (364 KB). Hoja revisada a ojo: el muñeco se mueve en las 13 animaciones; `sentado` sigue saliendo de pie (marcada `no_usar`). **Listo para revisar (no aprobado)**.
- **Aprobado**: `out/hoja_personajes.png` (estilo personajes v4), `out/sim_cast.png`.
- **Siguiente**: fase 2 — sonido (narrador ElevenLabs, subtítulos palabra a palabra, música dinámica, efectos).
- **Repo**: https://github.com/Jandru1/reels-carrera (público). Detalle técnico en HISTORIAL_TECNICO.md.

## Biblia del proyecto

Lee SIEMPRE BIBLIA.md antes de escribir guiones o episodios. Protagonista = "tú" (16 años), hermano =
"tu hermano" (21 años, Real Madrid), sin nombres.