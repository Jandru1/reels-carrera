# Capacidades del proyecto "Modo Carrera" (20-12-2026)

Inventario comprobado en este Mac. Nada instalado en esta revisión.

## 1. Skills cargadas

### Animación y vídeo
- **animated-infographic** – infografías animadas con revelado secuencial de iconos y cifras.
- **animation-principles** – criterio de timing, easing y ritmo para que la animación no parezca robótica.
- **chart-animation** – vídeos a partir de datos (bar chart race, contadores, gráficos animados).
- **explainer-video** – flujo completo de explicador de 30–90 s: guion, storyboard, narración, subtítulos.
- **javascript-animation** – animaciones dibujadas en canvas JS, deterministas, exportables a MP4.
- **lower-thirds** – rótulos y overlays con transparencia (WebM alfa / ProRes 4444).
- **motion-art-direction** – dirección de arte y lenguaje de movimiento (tono, ritmo, qué animar).
- **remotion-video** – vídeos programáticos en React: composiciones, `useCurrentFrame`, render por CLI.
- **repo-launch-video** – vídeo de lanzamiento de un repo (poco aplicable aquí).
- **talking-head-b-roll** – b-roll y gráficos sobre vídeo de alguien hablando a cámara.
- **gsap-core / gsap-timeline / gsap-plugins / gsap-utils / gsap-performance / gsap-scrolltrigger / gsap-react / gsap-frameworks** – familia GSAP para animación web (el paquete `gsap` NO está instalado en el proyecto).

### Utilidades
- **dataviz** – diseño de gráficos y paletas accesibles (tarjetas de atributos, ruleta).
- **find-skills** – buscar e instalar skills nuevas.
- **gemini-api-cli** – usar `gemini-api` desde shell (imagen, vídeo, música, TTS, análisis, transcripción).
- **update-config / keybindings-help / fewer-permission-prompts / run / init / security-review / loop / claude-api / simplify / code-review / workflow-authoring / plugin-authoring** – configuración y mantenimiento de Claude Code (no producen contenido).
- **anthropic-skills:** consolidate-memory, explain-usage, setup-claude, frontend-design; docx, pdf, pdf-reading, pptx, xlsx (documentos, no aplican al vídeo).

## 2. Herramientas instaladas (verificadas)

| Herramienta | Versión | Comprobación |
|---|---|---|
| Blender | 5.3.1 (build 2026-12-08) | `Blender --version` |
| MPFB (extensión Blender) | 2.0.18, carga en segundo plano | `import bpy` → `bl_ext.blender_org.mpfb` habilitado |
| Node | v26.15.0 | `node --version` |
| npm | 11.21.3 | `npm --version` |
| Remotion (`remotion`, `@remotion/cli`, `renderer`, `three`, `player`) | 4.0.550 | `node_modules/.bin/remotion` presente |
| React / three / react-three-fiber | 19.3.1 / 0.187 / 9.8.2 | `package.json` |
| Python | 3.15.2 (`/opt/homebrew/bin/python3`) | `python3 --version` |
| ffmpeg / ffprobe | 9.0.2 (libx264, VP9, ProRes) | `ffmpeg -version` |
| gemini-api | 0.7.0 (generate, image, video, music, tts, analyze, transcribe, files) | `gemini-api --version` |
| say (macOS) | incluido, voces es_ES (Eddy, Flo, Grandpa…) | `say -v '?'` |

No instalados: `gsap` en el proyecto, `sox`, `whisper`.
Assets ya en disco: `assets/personajes/leo.blend` y `leo.json` (Leo en T-pose), `assets/mixamo/` vacío de animaciones.

## 3. Evaluación de cada fase según BIBLIA.md

| Parte | Estado | Notas | Qué falta |
|---|---|---|---|
| Guion | ✅ Bien | Segunda persona, gancho, decisión A/B, estado en `estado.json`: todo es texto y reglas. | Nada técnico. |
| Escenas 3D | ⚠️ Parcial | Blender 5.3 + MPFB 2.0.18 + Leo creado; EEVEE funciona. Falta el estadio, escenarios reutilizables y sacar a Leo de la T-pose. | Fase 1c (Mixamo: subida manual en navegador) y Fase 2 (scripts de escenarios). |
| Ilustración (img fija) | ✅ Bien | `gemini-api image` (nano-banana-3) para cartas, fondos, referencias. | Nada. Cuidado: solo como apoyo, no para sustituir escenas 3D. |
| Animación | ⚠️ Parcial | Remotion 4.0.550 + React + three funcionan (hay pruebas en `out/prueba*.mp4`). Animación de Leo requiere clips de Mixamo. | FBX de Mixamo (descarga manual), `gsap` si se quiere en el montaje. |
| Voz (narrador) | ⚠️ Parcial | `gemini-api tts` (gemini-3.8-flash-tts) y `say` es-ES disponibles. No comprobado aún que haya una voz grave de narrador de calidad. | Probar `tts`, derivar timbre/velocidad; si no convence, ElevenLabs (no instalado). |
| Música | ⚠️ Parcial | `gemini-api music` (Lyria) disponible; sin probar. | Generar 2–3 pistas de tensión y efectos y validar licencia/calidad. |
| Subtítulos | ✅ Bien | `gemini-api transcribe` da timestamps; se dibujan palabra a palabra en Remotion. | Nada; probar sincronía real con la voz. |
| Montaje | ✅ Bien | Remotion + ffmpeg + Remotion CLI; formato 1080x1920 a 30 fps es directo. | Nada técnico. |
| Revisión (Gemini) | ✅ Bien | `gemini-api files upload` + `analyze` ya usado en Fase 1b. | Subir vídeos antes de analizar (retención 48 h). |

### Resumen
- **Puedo hacer ya de punta a punta:** guion, subtítulos, montaje y revisión.
- **Bloqueado por trabajo manual:** animar a Leo (subida a Mixamo, Fase 1c) y los escenarios 3D (Fase 2, solo falta ejecutarla).
- **Por validar:** voz grave de narrador (`tts`), música de tensión (`music`) y efectos de sonido.
- **Falta opcional:** `gsap` como dependencia `npm` y `whisper` local (no imprescindibles: hay alternativas).
