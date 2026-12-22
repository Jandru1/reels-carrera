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

## Repositorio

- Al terminar, revisa claves (`sk-or-`, `nvapi-`, `AIza`, `sk_`, `ELEVENLABS_API_KEY`,
  `OPENROUTER_API_KEY`, `GEMINI_API_KEY`). Si hay clave real, NO subas y avisa.
- Nunca push forzado ni borrar historial.
- Commit en español explicando qué se hizo, y push.

## Hoja de ruta

- [x] **Fase 1**: Estilo y muñeco definidos (V4 en `src/videos/variantes/`, hoja aprobada `out/hoja_personajes.png`).
- [ ] **Fase 2**: Biblioteca animaciones Mixamo (correr, chutar, regatear, pasar, celebrar, caer,
  lamentarse, andar, quieto) aplicadas al muñeco V4.
- [ ] **Fase 3**: Correcciones — carrera natural, balón pegado al pie, ojos de perfil, viñetas en
  estilo muñeco.
- [ ] **Fase 4**: Voz narrador, música tensión, efectos (chute, red, quienos, golpes).
- [ ] **Fase 5**: Episodio 1 completo + descripción Instagram.
- [ ] **Fase 6**: Automatización total (un mensaje = un episodio).

## Estado actual

- **Fase**: 3 en revisión — catálogo Mixamo actualizado: `out/catalogo_animaciones.mp4` (70 animaciones × 2 s = 140 s;
  fuera `Ch38_nonPBR`, añadidas `quieto_2` (idle 6,2 s), `pase_1` y `pase_1_espejo` (mirror 1,6 s c/u).
  FBX copiados a `public/mixamo/`; `biblioteca.json` sí se versiona.
  `mixamoLib` normaliza prefijos `mixamorig5`→`mixamorig`, centra el root motion y pone el muñeco de cara a cámara.
  Previews: `previews/catalogo_animaciones_preview.mp4` (2,6 MB) y `previews/catalogo_animaciones_sheet.jpg` (2700×3360, 0,83 MB).
  Verificado: 70/70 con movimiento, sin errores ni frames negros. **Listo para revisar (no aprobado)**.
- **Aprobado**: `out/hoja_personajes.png` (estilo personajes v4), `out/sim_cast.png`, `out/prueba_B2_v3.mp4`.
- **Siguiente**: revisar catálogo; después Fase 4 — voz narrador, música tensión, efectos (chute, red, quienos, golpes).
- **Repo**: https://github.com/Jandru1/reels-carrera (público). Detalle técnico en HISTORIAL_TECNICO.md.
- **Push pendiente**: commit local hecho; `git push` a origin/main devuelve HTTP 401 (autenticación). Falta renovar credenciales.

## Biblia del proyecto

Lee SIEMPRE BIBLIA.md antes de escribir guiones o episodios. Protagonista = "tú" (16 años), hermano =
"tu hermano" (21 años, Real Madrid), sin nombres.