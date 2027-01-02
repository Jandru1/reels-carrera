# Proyecto: "Modo Carrera" – Reels de Instagram animados en 3D

## Qué es

Serie de Reels (vertical 1080x1920, 30 fps, 30-45 s) sobre la carrera de un futbolista ficticio de 16 años
(tú). Vives a la sombra de tu hermano (21 años), que acaba de fichar por el Real Madrid. Cada episodio
termina con una decisión A/B que vota el público ("Comenta A o B"). El protagonista no tiene nombre
(siempre "tú"); el hermano tampoco (siempre "tu hermano"). Jugadores ficticios; los clubes pueden llevar su
nombre real (`BIBLIA.md` §4).

Excepción, episodio 0: el episodio 0 es una presentación sin votación: presenta al protagonista, su
entorno, su familia y a su hermano, explica que desde el episodio 1 el público decide en los comentarios
y termina con un cierre. Se prepara ahora y se publica el día del lanzamiento, junto al episodio 1, y se
fija en el perfil.

Estilo: muñecos 3D sencillos tipo juguete hechos por código (muñeco V4 en `src/videos/variantes/`) dentro
de escenarios 3D (three.js + Remotion), con viñetas de cómic estáticas en momentos clave. Aspecto de cómic
(contorno negro, colores planos y vivos; `src/videos/motor/EstiloComic.tsx`), con el campo de tierra. Animaciones:
Mixamo (FBX vía FBXLoader) para fútbol complejo; animación por código para lo simple.

## Herramientas y comandos

- Remotion + three.js (`@remotion/three`, `@react-three/fiber`) para montaje y render.
- Motor de guiones (fase 4): `python3 scripts/motor_guion.py guiones/<guion>.json out/<video>.mp4`
  (valida el guion, genera la voz con `generar_voz.py`, renderiza `MotorGuion`, pasa `verificar_render.py`
  y crea las previews). Formato y valores válidos en `guiones/FORMATO.md`; plantilla en `guiones/plantilla.json`.
- `gemini-api` CLI para revisión de imágenes/vídeos y generación de assets estáticos.
- Skills instaladas (ver `SKILLS.md`): animation-principles, banana3-25d-parallax, cartoon-3d-short,
  find-skills, gemini-api-cli, motion-art-direction, remotion-video, sw-story-structure, sw-scene-craft,
  sw-character-conflict, viral-short-form.

## Estructura

- `src/` — composiciones Remotion (TSX + three.js).
- `scripts/` — scripts de generación (imágenes, audio, recorte, utilidades).
- `assets/` — personajes propios (`.blend`/`.json`), animaciones Mixamo en `assets/mixamo/animaciones/`.
- `public/` — recursos estáticos servidos por Remotion (FBX, imágenes, capas).
- `out/` — renders finales e imágenes de aprobación.
- `previews/` — vídeos ligeros (540x960, <5 MB) y hojas JPG (1 frame/0.5 s, ≤2 MB).
- `guiones/` — guiones de episodios.
- `MANUAL.md` — manual de uso diario del usuario (lo mantiene la skill director).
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
13. Al pedir o crear cualquier diseño (personajes, escenarios, planos, viñetas), describe con mucho detalle cada elemento: proporciones, colores, ropa, expresión, iluminación, encuadre y posición de cada personaje. Cuanto más detalle, mejor resultado.
14. Para opiniones, revisiones o cambios del usuario, usa SIEMPRE la skill director.
15. Cada norma vive en un solo sitio: las del guion y el vídeo en `guiones/FORMATO.md`, las de cómo trabajar en la skill director y las generales aquí. En los demás sitios, solo una referencia. Antes de añadir una norma, busca si ya existe o si contradice otra; si choca, avisa al usuario.
16. `MANUAL.md` es el manual del usuario: actualízalo, corto y sencillo, cada vez que cambie la forma de trabajar.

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
6. **Control desde el móvil**: por decidir cómo (Free Claude Code, que tenía Telegram, ya es solo el respaldo; ver `MANUAL.md`); antes de publicar, el vídeo SIEMPRE se envía al móvil para el OK del usuario, que puede pedir correcciones.
7. **Marca y cuenta de Instagram**: nombre, perfil, biografía, portada y frecuencia (en paralelo).
8. **Publicación automática en Instagram** y lectura de los votos A/B en los comentarios, siempre tras el OK del usuario.
9. **Automatización completa**: un mensaje = un episodio. No se lanza hasta que el ciclo completo funcione y estén hechos el episodio 1 y las dos versiones del episodio 2.
10. Transversal: presupuesto mensual con tope, uso comercial de ElevenLabs (plan de pago al monetizar), riesgo de marca del Real Madrid, música solo generada o libre de derechos y etiqueta de contenido IA en Instagram. **edge-tts descartada**: no permite uso comercial sin Azure.

## Sonido

- **Voz del narrador**: definida en `config/voz.json`. Cambiar de voz = editar solo ese archivo. Actual: **Luca** (`tPj27q4aRdkqwcZ2tKGY`, modelo `eleven_v4`, plan Starter de ElevenLabs con uso comercial). La emoción va en el campo `locucion` del guion (ver `guiones/FORMATO.md`).
- **Narrador con marcas de palabra**: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128`, parámetros desde `config/voz.json`. Respuesta JSON: `audio_base64` → `assets/audio/narrador.mp3`; `alignment` → `assets/audio/narrador_alignment.json`. Consumo = caracteres del texto (86 en la prueba).
- **Script de voz reutilizable**: `python3 scripts/generar_voz.py "texto" nombre_salida` lee la voz y ajustes de `config/voz.json` y `ELEVENLABS_API_KEY` de `.env`, llama a ElevenLabs con timestamps y guarda `assets/audio/<nombre>.mp3` y `assets/audio/<nombre>_words.json` (`word`, `start`, `end`). Probado con "Tu hermano ya juega en el Real Madrid." (`prueba_voz_script`, 38 caracteres).
- **Marcas de palabra**: `python3 scripts/gen_audio_prueba_sonido.py` convierte `narrador_alignment.json` en `src/videos/pruebaB3D/narrador_timings.json` (`word`, `start`, `end`, `sentence`).
- **Música y efectos**: mismo script, síntesis determinista con Python estándar (sin IA ni derechos): `assets/audio/musica_tension.wav` (drone menor D + pulso cardíaco, 8 s), `sfx_chute.wav` (frame `KICK_F`=134), `sfx_red.wav` (`ENTRY_F`=167), `sfx_destello.wav` (`PANEL_FLASH[0]`=134). Copiar a `public/audio/` para `staticFile`.
- **Montaje**: composición `PruebaSonido` (`src/videos/pruebaB3D/PruebaSonido.tsx`): subtítulos arriba (frase actual; palabra activa blanca/negrita, anteriores grises, siguientes tenues) y `musicVolume` que baja a 0.16 mientras habla el narrador y sube a 0.38 con rampa al acabar. Volumen de SFX 0.55/0.35/0.8 para no saturar (chute y destello coinciden en 134).

## Estado actual

- **Fase**: 6 siguiente (control desde el móvil, por decidir). **Episodio 0** (`guiones/episodio_0.json` → `out/episodio_0.mp4`, 39,1 s) **con los personajes nuevos, aprobado el 30-12-2026** (anterior: `episodio_0_clasico`); se publica el día del lanzamiento junto al episodio 1. **Ep. 2 en 3 versiones, aprobado el 01-01-2027** (con postura `de_pie`, campo `CampoClub`, gol nuevo y corte del entrenador); mapa de temporadas 1-2 y pendientes en `MAPA.md` (`guiones/episodio_2_{robledal,miraflor_titular,miraflor_suplente}.json`; decisión A/B/C de posición). **Instagram `mi.carrera` conectado a Metricool (26-12-2026, plan gratis, marca `optimal.grow`)**; falta probar un borrador (aún no se ha subido nada). Hoja de ruta en `BIBLIA.md` §14; perfil de Instagram con foto y biografía puestas; **ep. 1 oficial = versión con personajes nuevos (30-12-2026, `guiones/episodio_1.json` → `out/episodio_1.mp4`, 44,1 s), elegida «de momento»** (anterior: `episodio_1_anterior`) (borrador de prueba en Metricool con la versión anterior); ficha, reglas y temporadas 1-2 en `BIBLIA.md`; `estado.json` adaptado (ruletas y balance de temporada, a mano).
- Piezas del episodio 0 reutilizables: `SalaPrensa`, `hermano_prensa`, `camiseta16`, tele con la presentación, cara `sonrisa`, `diaPartido`, `exposicion` por plano, vecinos V4 (`assets/escenarios/vecinos.json`, campo `vecinos`), `GradaPueblo.hueco_familia` (**sin carteles**), `lineal`/`desfase` en encuadres.
- **Aprobado**: episodio 0 completo (25-12-2026), fase 5 (24-12-2026), fase 4, fase 3, hojas de reparto y personajes, ojeadores y escena de la tele. Sonido (fase 2) sin aprobar (`out/prueba_sonido.mp4`); catálogo sentado pendiente de revisar.
- Pruebas: `guiones/prueba_formato.json` → `out/prueba_formato.mp4`; `guiones/prueba_ruleta.json` → `out/prueba_ruleta.mp4`. Estado de carrera: `estado.json` y `scripts/registrar_voto.py <guion> --votos-a N --votos-b N`.
- **Efectos elegidos (02-01-2027)**: `desenfoque`, `polvo` y `sombra_pies` (ver `guiones/FORMATO.md`). **Ep. 0, 1 y 2 (3 versiones) rehechos con ellos y aprobados el 02-01-2027** (anteriores: `out/*_sin_efectos.mp4`). Franja blanca del vestuario (tubo del techo) corregida y ep. 2 repetido (aprobados antes: `out/*_con_franja.mp4`).
- **Prueba de ritmo pendiente de revisar (02-01-2027)**: `out/episodio_1_rapido.mp4` (ep. 1 acelerado ×1,15 y a -14 LUFS, 38,4 s; el oficial no se ha tocado).
- **Prueba realista cerrada (02-01-2027)**: se sigue con el muñeco; queda en `scripts/prueba_realista.py` y `previews/prueba_realista_*` (unas 6 h de cálculo por episodio).
- **Pruebas sin aprobar (30-12-2026)**: imagen (`mejoras` en el guion; el campo quedó con demasiado detalle) y personajes nuevos, **reparto entero adaptado; hijo y padre aprobados por el usuario** (`nuevo` en el muñeco, `PruebaCaras`, hojas `previews/personajes_*`); ya usados en el episodio 1 oficial y en el episodio 0; sombras solo en el campo, sin brillo. El hermano lleva el 16 (el 9, mucho más adelante).
- **Aspecto oficial (aprobado 26-12-2026)**: muñeco mejorado + estilo cómic sobre campo de tierra. `out/episodio_0.mp4` es esa versión, aprobada (anteriores: `episodio_0_sin_comic.mp4`, `episodio_0_anterior.mp4`).
- **Voz oficial (26-12-2026)**: Luca v4 con emociones. `out/episodio_0.mp4` rehecho con ella (39,1 s) y **aprobado el 26-12-2026** (anterior: `episodio_0_george.mp4`). Siguiente: episodio 1.
- **Repo**: https://github.com/Jandru1/reels-carrera (público). Push normal falla 401 en el POST; subir con cabecera `http.extraheader` Basic del token de `gh auth token`.

## Biblia del proyecto

Lee SIEMPRE BIBLIA.md antes de escribir guiones o episodios. Protagonista = "tú" (16 años), hermano =
"tu hermano" (21 años, Real Madrid), sin nombres.