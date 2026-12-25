# Proyecto: "Modo Carrera" – Reels de Instagram animados en 3D

## Qué es

Serie de Reels (vertical 1080x1920, 30 fps, 30-45 s) sobre la carrera de un futbolista ficticio de 16 años
(tú). Vives a la sombra de tu hermano (21 años), que acaba de fichar por el Real Madrid. Cada episodio
termina con una decisión A/B que vota el público ("Comenta A o B"). El protagonista no tiene nombre
(siempre "tú"); el hermano tampoco (siempre "tu hermano"). Clubes y jugadores ficticios, salvo el Real
Madrid del hermano.

Excepción, episodio 0: el episodio 0 es una presentación sin votación: presenta al protagonista, su
entorno, su familia y a su hermano, explica que desde el episodio 1 el público decide en los comentarios
y termina con un cierre. Se prepara ahora y se publica el día del lanzamiento, junto al episodio 1, y se
fija en el perfil.

Estilo: muñecos 3D sencillos tipo juguete hechos por código (muñeco V4 en `src/videos/variantes/`) dentro
de escenarios 3D (three.js + Remotion), con viñetas de cómic estáticas en momentos clave. Animaciones:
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

- **Voz del narrador**: definida en `config/voz.json` (ID, modelo, voice_settings, output_format). Cambiar de voz = editar solo ese archivo. Actual: **George** (`JBFqnCBsd6RMkjVDRZzb`, premade ElevenLabs, gratis). **George deja de funcionar el 31-12-2026**: hay que sustituirla antes del lanzamiento (opción prevista: plan Starter y la voz Luca `tPj27q4aRdkqwcZ2tKGY` u otra voz Infinity).
- **Narrador con marcas de palabra**: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128`, parámetros desde `config/voz.json`. Respuesta JSON: `audio_base64` → `assets/audio/narrador.mp3`; `alignment` → `assets/audio/narrador_alignment.json`. Consumo = caracteres del texto (86 en la prueba).
- **Script de voz reutilizable**: `python3 scripts/generar_voz.py "texto" nombre_salida` lee la voz y ajustes de `config/voz.json` y `ELEVENLABS_API_KEY` de `.env`, llama a ElevenLabs con timestamps y guarda `assets/audio/<nombre>.mp3` y `assets/audio/<nombre>_words.json` (`word`, `start`, `end`). Probado con "Tu hermano ya juega en el Real Madrid." (`prueba_voz_script`, 38 caracteres).
- **Marcas de palabra**: `python3 scripts/gen_audio_prueba_sonido.py` convierte `narrador_alignment.json` en `src/videos/pruebaB3D/narrador_timings.json` (`word`, `start`, `end`, `sentence`).
- **Música y efectos**: mismo script, síntesis determinista con Python estándar (sin IA ni derechos): `assets/audio/musica_tension.wav` (drone menor D + pulso cardíaco, 8 s), `sfx_chute.wav` (frame `KICK_F`=134), `sfx_red.wav` (`ENTRY_F`=167), `sfx_destello.wav` (`PANEL_FLASH[0]`=134). Copiar a `public/audio/` para `staticFile`.
- **Montaje**: composición `PruebaSonido` (`src/videos/pruebaB3D/PruebaSonido.tsx`): subtítulos arriba (frase actual; palabra activa blanca/negrita, anteriores grises, siguientes tenues) y `musicVolume` que baja a 0.16 mientras habla el narrador y sube a 0.38 con rampa al acabar. Volumen de SFX 0.55/0.35/0.8 para no saturar (chute y destello coinciden en 134).

## Estado actual

- **Fase**: 6 siguiente (control desde el móvil, por decidir). Episodio 0 **re-renderizado (ronda 2) y pendiente de revisión del usuario**: `guiones/episodio_0.json` (12 planos + cierre, 45,2 s, 551 caracteres de voz) → `out/episodio_0.mp4`; previews `previews/episodio_0_preview.mp4` y `previews/episodio_0_sheet.jpg`; `verificar_render.py` OK (planos 103–126, cierre 55).
- Episodio 0: piezas nuevas (aprobadas el 24-12-2026, hoja `out/hoja_episodio0_piezas.png`): escenario `SalaPrensa` (`plano_medio` y `primer_plano`), reparto `hermano_prensa` (dorsal 16), campo `sostiene: "camiseta16"`, `CasaFamiliar` con `tele: "prensa"` (`sofa_mirando_tele_prensa`, `tele_prensa`) y textura `public/motor/tele_prensa.png` (`TelePrensa`).
- Retoques del episodio 0 aprobados por el usuario el 25-12-2026 (misma hoja): camiseta con cuello, mangas y 16 centrado; cara `sonrisa` (sonrisa enorme, ojos cerrados en arco de felicidad, mejillas alzadas; `alegre` intacta); conducción con toques; balón a los pies en la portería (`balon` modo `ambos`); escenario con `diaPartido` (banquillo, petos, botellas, conos) y reparto `companero1`/`companero2`; encuadres nuevos `CampoPueblo.calentamiento` y `GradaPueblo.tu_mira_grada`; `sofa_mirando_tele_prensa` en ángulo de tres cuartos; `GradaPueblo.tu_final` solo 2 veces y cada frase con acción; tele más luminosa (se levantan los tonos oscuros) y `tele_prensa.png` rehecha con la cara nueva.
- Ronda 2 del episodio 0 (aprobada el 25-12-2026, hoja `out/hoja_episodio0_ronda2.png`): plano 2 `CampoPueblo.tu_balon` (tú solo conduciendo el balón, `seguimiento`); plano 3 «Veintiún años. El más talentoso de la familia.»; plano 4 `GradaPueblo.tu_final` (tú solo en la grada); plano 5 primer plano `GradaPueblo.tu_primer_plano` (acercamiento zoom 1.4, `hablar_1`, cara `enfado` retocada: cejas más fruncidas, ojos estrechos inclinados, arruga del ceño, labios apretados). Campo opcional por plano `exposicion` (0.5–1.6; plano 5 a 0.6). Plano 8 pasa a travelling lateral (−0.6 m) y el cierre se aclara (brillo 0.66) porque verificar daba fallo (sin movimiento / casi negro).
- Reglas nuevas (en `guiones/FORMATO.md` «Reglas de guion» y checklist de la skill director): ningún encuadre más de 2 veces por episodio (el validador da error) y cada frase con imagen en acción.
- Arreglo en `mixamoLib.ts`: el FBX trae huesos duplicados anidados; el mapa `bones` se queda con el primero visitado (el que anima Mixamo) y `aimBone` ya mueve el brazo.
- **Aprobado**: piezas nuevas del episodio 0 (24-12-2026) y sus retoques (25-12-2026), fase 5 (24-12-2026), fase 4, fase 3, hojas de reparto y personajes, ojeadores y escena de la tele. El episodio 0 re-renderizado no está aprobado aún. Sonido (fase 2) sin aprobar (`out/prueba_sonido.mp4`); catálogo sentado pendiente de revisar.
- Pruebas: `guiones/prueba_formato.json` → `out/prueba_formato.mp4`; `guiones/prueba_ruleta.json` → `out/prueba_ruleta.mp4`. Estado de carrera: `estado.json` y `scripts/registrar_voto.py <guion> --votos-a N --votos-b N`.
- **Repo**: https://github.com/Jandru1/reels-carrera (público). Push normal falla 401 en el POST; subir con cabecera `http.extraheader` Basic del token de `gh auth token`.

## Biblia del proyecto

Lee SIEMPRE BIBLIA.md antes de escribir guiones o episodios. Protagonista = "tú" (16 años), hermano =
"tu hermano" (21 años, Real Madrid), sin nombres.