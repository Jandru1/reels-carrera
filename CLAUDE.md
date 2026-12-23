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

## Sonido

- **Voz del narrador (ID fijo)**: "Luca - Surprising Facts" → `tPj27q4aRdkqwcZ2tKGY`. Ojo: es voz de biblioteca; en plan gratuito la API responde 402 `paid_plan_required`. Mientras tanto usar la premade `JBFqnCBsd6RMkjVDRZzb` (George, narración masculina). Clave en `.env` (`ELEVENLABS_API_KEY`).
- **Narrador con marcas de palabra**: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128`, `model_id: eleven_multilingual_v2`, `voice_settings: {stability: 0.55, similarity_boost: 0.8, style: 0.4, speed: 0.85, use_speaker_boost: true}`. Respuesta JSON: `audio_base64` → `assets/audio/narrador.mp3`; `alignment` → `assets/audio/narrador_alignment.json`. Consumo = caracteres del texto (86 en la prueba).
- **Marcas de palabra**: `python3 scripts/gen_audio_prueba_sonido.py` convierte `narrador_alignment.json` en `src/videos/pruebaB3D/narrador_timings.json` (`word`, `start`, `end`, `sentence`).
- **Música y efectos**: mismo script, síntesis determinista con Python estándar (sin IA ni derechos): `assets/audio/musica_tension.wav` (drone menor D + pulso cardíaco, 8 s), `sfx_chute.wav` (frame `KICK_F`=134), `sfx_red.wav` (`ENTRY_F`=167), `sfx_destello.wav` (`PANEL_FLASH[0]`=134). Copiar a `public/audio/` para `staticFile`.
- **Montaje**: composición `PruebaSonido` (`src/videos/pruebaB3D/PruebaSonido.tsx`): subtítulos arriba (frase actual; palabra activa blanca/negrita, anteriores grises, siguientes tenues) y `musicVolume` que baja a 0.16 mientras habla el narrador y sube a 0.38 con rampa al acabar. Volumen de SFX 0.55/0.35/0.8 para no saturar (chute y destello coinciden en 134).

## Estado actual

- **Fase**: 2 (sonido) — prueba de fábrica `out/prueba_sonido.mp4` sobre `prueba_B2_v3` (8 s, 1080x1920, 30 fps): narrador ElevenLabs con timestamps, subtítulos palabra a palabra arriba, música de tensión con ducking y 3 efectos (chute 134, red 167, destello 134). Texto de 86 caracteres = **86 caracteres ElevenLabs gastados** (1 petición).
- **Voz Luca bloqueada**: `tPj27q4aRdkqwcZ2tKGY` devuelve 402 `paid_plan_required` (voz de biblioteca en plan gratuito); ID guardado en sección Sonido. La prueba se generó con la premade George (`JBFqnCBsd6RMkjVDRZzb`); al pasar a plan de pago basta cambiar el ID.
- Verificación `verificar_render.py` OK (sin frames negros, 4/4 segmentos con movimiento), audio sin clipping (pico -2 dB). Previews: `previews/prueba_sonido_preview.mp4` (849 KB) y `previews/prueba_sonido_sheet.jpg` (724 KB). Hoja revisada a ojo: subtítulos legibles y sincronizados. **Listo para revisar (no aprobado)**.
- **Prueba comparativa voces gratuitas** (frase: "Tienes dieciséis años. Todo el pueblo habla de tu hermano. Nadie habla de ti. Todavía."):
  1. **edge-tts** (es-ES-AlvaroNeural, rate -20%): 10.6 s, 3.1 s gen, **sí word-timestamps** (sentence boundaries), licencia Microsoft (gratis no comercial, comercial requiere Azure).
  2. **Chatterbox** (multilingual V3, es, CPU): 4.9 s, ~21 s total (8.7 s carga + 12 s gen), **no word-timestamps**, licencia MIT.
  3. **Kokoro** (lang_code=e, voz em_alex, CPU): 5.2 s, ~2.1 s total (1.4 s carga + 0.7 s gen), **sí word-timestamps** (vía fonemas), licencia Apache 2.0.
- **Aprobado**: `out/hoja_personajes.png` (estilo personajes v4), `out/sim_cast.png`.
- **Siguiente**: validar la prueba de sonido; luego integrar sonido en el formato de guion (fase 4) y resto de fase 2 (voz definitiva, subtítulos y SFX reutilizables).
- **Repo**: https://github.com/Jandru1/reels-carrera (público). Detalle técnico en HISTORIAL_TECNICO.md. Push falla con 401 (credencial https); commit 6923142 hecho en local, pendiente de subir.

## Biblia del proyecto

Lee SIEMPRE BIBLIA.md antes de escribir guiones o episodios. Protagonista = "tú" (16 años), hermano =
"tu hermano" (21 años, Real Madrid), sin nombres.