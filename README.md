# Modo Carrera · Reels de Instagram animados en 3D

Serie de Reels verticales (1080x1920, 30 fps, 30-45 s) sobre la carrera de un futbolista ficticio de 17 años
(delantero del CD Atlético Riberas, Tercera División). Cada episodio termina con una decisión A/B que vota el público.
Clubes y jugadores son siempre ficticios. El protagonista no tiene nombre: es siempre "tú".

## Documentación

- `BIBLIA.md` — historia, personajes, reglas del juego y estilo visual (leer antes de escribir guiones o episodios).
- `CLAUDE.md` — reglas de trabajo y **Estado actual** (qué se ha hecho, resultados, notas y pendientes).
- `CAPACIDADES.md` — inventario de herramientas y capacidades.

## Estructura

- `src/` — composiciones Remotion (TSX + three.js dentro de `@remotion/three`).
  - `src/videos/variantes/` — muñeco del protagonista por código: `rig.ts`, V1–V5 (`v4RealIntermedia.ts` con
    expresiones faciales `buildV4(expr)`), hojas `VariantesMuneco.tsx` y `ExpresionesV4.tsx`.
  - `src/videos/pruebaB3D/` — escena 3D del campo al atardecer y versiones B1 (animación por código) y B2 (mocap Mixamo).
  - `src/videos/pruebaC/`, `src/videos/simFinal/`, `src/videos/motionComic/`, `src/components/` — resto de pruebas de estilo.
- `scripts/` — scripts de Blender (MPFB, escenas), generación de imágenes/prompts y utilidades de audio/recorte.
- `assets/` — personajes (`.blend`/`.json` de MPFB) y animaciones de Mixamo (`assets/mixamo/animaciones/*.fbx`).
- `public/` — recursos estáticos que sirve Remotion (copias de los FBX, ilustraciones y capas usadas por las composiciones).
- `out/` — renders, imágenes de prueba y hojas de aprobación.
- `referencias/` — vídeo de referencia.

## Uso

```bash
npm install                                                   # dependencias (Remotion, three, etc.)
npx remotion compositions                                     # lista de composiciones
npx remotion render <Composición> out/salida.mp4 --gl=angle   # render de un vídeo
npx remotion still <Composición> out/salida.png --frame=0 --gl=angle
```

Las composiciones más recientes: `VariantesMunecoPlus`, `ExpresionesV4`, `PruebaB1`, `PruebaB2`, `SimFinal`,
`MotionComic`, `PruebaC`, etc. (ver `src/Root.tsx`).

Temporales de Remotion: exportar `TEMP`, `TMP` y `REMOTION_TMP` a `tmp_remotion/` y vaciarlo al terminar.

## Notas para el repositorio

`.gitignore` excluye `node_modules/`, `.venv-img/`, `tmp_remotion/` y las secuencias de fotogramas intermedios pesadas
(regenerables). Los vídeos finales y hojas de aprobación de `out/` sí se incluyen. Los FBX de Mixamo pesan ~52 MB cada
uno (por debajo del límite de 100 MB por archivo de GitHub) y están tanto en `assets/mixamo/animaciones/` como en
`public/mixamo/` (copia que sirve Remotion).
