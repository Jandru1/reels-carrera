# Historial Técnico Detallado – Modo Carrera

> Movido desde `CLAUDE.md > Estado actual` para reducir tokens. Consultar solo cuando se necesite detalle técnico completo.

---

## 2026-12-22 – Catálogo Mixamo corregido (listo para revisar, no aprobado)

- **Causa del 404**: `Ch38_nonPBR.fbx` era un personaje (duración 0,033 s), no una animación, y no estaba en `public/mixamo/`. Se eliminó de `biblioteca.json` (68→67). Revisados los 67 FBX con `FBXLoader`: todos tienen 1 clip real >0,3 s y sus duraciones coinciden con la biblioteca. Todos copiados a `public/mixamo/` (ignorado en git). `.gitignore`: `assets/mixamo/*` + `!assets/mixamo/biblioteca.json` (FBX siguen excluidos).
- **Animación que no se aplicaba**: 64 FBX usan prefijo de huesos `mixamorig5` y 3 usan `mixamorig` (incluido el esqueleto de referencia `correr_1.fbx`). `mixamoLib` ahora normaliza los nombres de pista al prefijo del esqueleto de referencia (y `clean()` admite dígitos), el catálogo usa el tiempo local (`localFrame`), `center:true` cancela el desplazamiento horizontal del root motion, rotación π para ver el muñeco de cara, cámara apuntando a y=0,85 y etiqueta arriba centrada.
- **Render**: `out/catalogo_animaciones.mp4` (1080×1920, 30 fps, 4020 f = 134 s). Preview `previews/catalogo_animaciones_preview.mp4` (540×960, 2,48 MB) y hoja `previews/catalogo_animaciones_sheet.jpg` (2700×3360, 1 f/0,5 s, 0,80 MB; 268 muestras, relleno azul #1a1a2e). Muestreo desfasado 7 f (0,23 s) para captar el pico de clips cortos (p. ej. `pateo_lugar_2`, `portero_desplazamiento_izquierda`).
- **Verificación**: 6 hojas de diagnóstico revisadas visualmente: 67/67 con cambio de pose visible, sin texto de error ni frames negros; diff medio de movimiento entre muestras mín 1,5 / mediana 14,5. Incluye en el commit la viñeta corregida de B2 v3 (`public/prueba_B3D/05_vineta_chute_comic.png`) y sus previews pendientes. Claves revisadas: solo patrones/referencias a `~/.fcc/.env`, sin claves reales. **Push fallido:** `git push` devuelve HTTP 401 (credenciales); commit local creado, pendiente de subir.

---

## 2026-12-22 – Catálogo Mixamo actualizado (70 animaciones, listo para revisar)

- **Nuevas 3 animaciones**: analizadas con FBXLoader, renombradas y añadidas a `biblioteca.json`:
  - `quieto_2` (Soccer Idle.fbx, 6,200 s, bucle) — idle/respiración.
  - `pase_1` (Soccer Pass.fbx, 1,600 s, acción única) — pase pie derecho.
  - `pase_1_espejo` (Soccer Pass (1).fbx, 1,600 s, acción única) — **mirror** del anterior (huesos Spine/LeftArm invertidos), NO borrado.
  Total: 67→70 entradas. Ch38_nonPBR sigue fuera.
- **Sentado**: revisado — el clip tiene 19 keys de cadera en 0,767 s y **cambio de pose real** (diff máx 8,5 en los 16 primeros frames): el personaje respira/gira ligeramente sentado; no es estático roto. `enBucle: true` correcto.
- **FBX**: copiados a `public/mixamo/` (ignorado). `.gitignore` mantiene excepción para `biblioteca.json`.
- **Render**: `out/catalogo_animaciones.mp4` (1080×1920, 30 fps, 4200 f = 140 s). Preview 2,6 MB, hoja 0,83 MB (2700×3360). Muestreo desfasado 7 f.
- **Verificación**: 70/70 con movimiento, sin errores ni frames negros; diff mediano 14,5. `sentado` y `quieto_2` tienen micro-movimiento (respiración), `pase_1` y espejo gran movimiento (acción única).
- **Push**: commit local creado; pendiente `git push` (HTTP 401 — credenciales).

---

## 2026-12-22 – Fase 3: correcciones prueba B2 → `out/prueba_B2_v3.mp4` + Catálogo Mixamo

- **Biblioteca Mixamo** (`assets/mixamo/biblioteca.json`, 68 entradas): nombre, archivo, duración, `enBucle` (correr, trotar, quieto, sentado, aplaudir, hablar, regatear, portero_quieto), `tipo`, descripción, desplazamiento.
- **Función reutilizable** (`src/videos/mixamoLib.ts`): `loadMixamoLibrary()` carga todos los FBX una vez, crea `MixamoActor` con holders por hueso (mismo método V4 que B2), `actor.apply(frame, clipName, opts)` con bucle continuo (`time % dur`) para clips `enBucle` y velocidad de desplazamiento ajustada a la zancada.
- **Catálogo** (`src/videos/CatalogoAnimaciones.tsx`): 68 animaciones × 2s (60 f) = 4080 f (136 s). Muestra nombre + tipo + duración + barra de progreso. Render: `out/catalogo_animaciones.mp4`, previews en `previews/`.
- **Prueba B2 v3** (`out/prueba_B2_v3.mp4`, 240 f = 8s):
  - *Balón continuo*: en carrera y plano frontal nunca desaparece; tras KICK_F (134) eleva Y mínimo 0.15m hasta PANEL (134) para que se vea en cámara 3/4.
  - *Viñeta*: **frame 134 = impacto real** (pie toca balón en clip chutar frame 14). Generada con `scripts/vineta_comic.py` desde still f134.
  - *Transición perfil→frontal*: interpolación lineal 10 frames (f 90-100) entre cámara lateral y 3/4 frontal, se entiende misma jugada.
  - *Timeline corregido*: SHOT.PANEL=134 (= KICK_F), SHOT.GOAL=164, SHOT.CELEB=183, ENTRY_F=167. Destellos: [134,135,162,163] sincronizados; piernas cambian cada frame (diff min 7.4); YAVG mín 102.4; balón visible f120-150 (YAVG 175).
- **Gemini**: catálogo — no puede ver vídeo en tiempo real; hoja prueba_B2_v3 — **4/4 OK** (piernas fluidas, balón continuo, viñeta en impacto exacto, transición entendible). Nota final: cumple.

---

## 2026-12-22 – Fase 3: correcciones prueba B2 → `out/prueba_B2_v2.mp4`

- **Carrera en bucle** (`animB2.ts`): `setClip` envuelve `a.time` módulo la duración del clip cuando es `LoopRepeat` (correr.fbx dura 0,6333 s = 19 f; antes se quedaba clavado en `dur-1e-4` hacia los 0,63 s). Velocidad `RUN_V = 5,0 m/s` medida del apoyo real en correr.fbx (punta V4 retrocede ~5,0 m/s en apoyo: f6-10 pie izq, f15-18 pie der); `RUN_X0 = P0.x - RUN_V*4`.
- **Balón conducido** (`timeline.ts`): ciclo de zancada 19 f; toque del pie izquierdo en fase f=4 (punta V4 a +0,462 m del cuerpo); distancia por delante del cuerpo `DRIB_MIN 0,50 + DRIB_AMP 0,06·sin(πp)` → 0,50→0,56→0,50 m (toques f=4,23,42,61,80, cada dos zancadas); tras el toque el balón gana velocidad (~5,3 m/s) y frena (~4,7 m/s) hasta el siguiente: media = RUN_V; elevación 0,04·(1-p)²·|sin(2πp)|, lateral ±0,02 m y giro acumulado `-dist/BALL_R`.
- **Ojos V4** (`v4RealIntermedia.ts`): `buildV4(expr, gaze={x,y})`; ojos en un grupo girado a la normal del elipsoide de la cabeza en cada ojo: esclerótica casi a ras (0,026×0,029×0,008 a -4 mm), párpados de piel arriba/abajo (apertura 0,014·op / -0,017), iris 0,0135 y pupila 0,0072 (más pequeñas), brillos menores; B2 usa gaze {0, -0,003} (mira algo abajo, hacia el balón). De perfil solo se ve el ojo cercano integrado en la cara; de frente mirada más suave.
- **Viñeta cómic** (`scripts/vineta_comic.py` → `public/prueba_B3D/05_vineta_chute_comic.png`, 1080×1920): generada desde el still f133 del render 3D (impacto del chute): saturación ×1,5, V^0,72×1,18, posterizado 7 niveles, trama Ben-Day girada 24° (periodo 11 px, solo sombras), contorno de tinta Canny 80/170 + dilatado 3×3, 54 líneas de velocidad radiales en el cielo desde el foco (520,1430) excluyendo elipse del muñeco y círculo del balón, 20 chispas de impacto, marco crema (34/58 px) + borde negro. `Panel` de `PruebaB3D.tsx` usa la nueva imagen; destellos blancos 2 f en 150-151 y 178-179 conservados (único YAVG>245 [150,151,178,179]).
- **Render**: `out/prueba_B2_v2.mp4` (1080×1920, 30 fps, 240 f, 8 s, h264 crf 16 yuv420p, 6,4 MB); `previews/prueba_B2_v2_preview.mp4` (540×960, 0,74 MB), `previews/prueba_B2_v2_sheet.jpg` (2700×3840, 0,73 MB, 1 f/0,5 s). Comprobado: piernas cambian cada fotograma (diff mín 8,5 en f0-85), balón 0,50-0,56 m delante, viñeta con el mismo muñeco, YAVG mín 103,1. Claves revisadas: solo referencias a `~/.fcc/.env` en scripts; sin claves reales.

---

## 2026-12-22 – Preparación repositorio público

- `.gitignore` completado: claves (`.env*`, secretos), pesados (`*.mp4`, `*.mov`, `*.wav`, `*.blend1`, `assets/mixamo/`, `assets/pelo/`, FBX ~52 MB, PNGs >20 MB, vídeos >20 MB), `node_modules/`, `.venv*/`, `tmp_remotion/`, fotogramas intermedios (`out/frames_A/`, `out/sim_test/`, `out/prueba_C_mc_stills/`, `out/prueba_B_stills/`, `out/fase2_25d/raw/`, archivos sueltos grandes en `out/`).
- Verificación claves: solo referencias a `~/.fcc/.env` en `scripts/gen_imagenes_B.py` y `scripts/gen_imagenes_C.py` (lean, no contienen).
- Creados: `SKILLS.md` (7 skills + fuentes), `README.md` actualizado, sección "Repositorio" en CLAUDE.md.
- **Repo GitHub CREADO Y PUSHEADO**: https://github.com/Jandru1/reels-carrera (público, 317 archivos, ~186 MB trackeados).

---

## 2026-12-22 – Expresiones faciales V4

- `out/v4_expresiones.png` (1080x1920, composición `ExpresionesV4`, `src/videos/variantes/ExpresionesV4.tsx`): 4 bustos frente (TRISTE, CONCENTRADO, ALEGRE, CELEBRACIÓN) + fila 3/4.
- API: `buildV4(expr)` en `v4RealIntermedia.ts` con `Expr = "triste" | "concentrado" | "alegre" | "celebracion"` (`EXPRS`, `BROWS`); default `"alegre"` reproduce V4 anterior byte a byte (verificado still f40 PruebaB1 md5 idéntico).
- Cambios solo ojos/párpados, cejas (tabla `BROWS`: 3 puntos + radio, espejo lado izq), nariz igual, boca; resto cuerpo/pelo/ropa intacto.
- **TRISTE**: cejas interior alzado/exterior caído, párpado 0.86 (mirada baja gy −0.007), lágrima azul `#bfe3f7` con brillo pico exterior-inferior ojo, boca cerrada comisuras caídas (tubo ∩) + labio inferior puchero pegado cara.
- **CONCENTRADO**: cejas bajas fruncidas hacia dentro + 2 arrugas `#d39d7c` entre ellas, párpado 0.52, boca apretada recta labio fino.
- **ALEGRE**: V4 aprobado (ojos abiertos brillos, cejas arqueadas asimétricas, sonrisa abierta con dientes).
- **CELEBRACIÓN**: párpado piel casi plano + arco pestañas ∩ `#2b1d22` (ojos cerrados), cejas muy alzadas, boca grande abierta: hueco `#4a1f20`, lengua `#c9585c`, dientes arriba/abajo, labios estirados.
- En expresiones abiertas globo ocular se achica desde arriba (`op`: párpado baja desde arriba, iris/pupila/brillos escalan k = 0.55 + 0.45·op).
- Coste: $0 (código puro). Gemini r1 7.5/10 → fixes → r2 9/10 "ningún fallo grave". Pendiente aprobación usuario.

---

## 2026-12-22 – Prueba Opción B (B1 vs B2) COMPLETADA

- Vídeos 1080x1920, 30 fps, 240 f (8 s), h264 yuv420p CRF 16: `out/prueba_B1.mp4` (6.0 MB), `out/prueba_B2.mp4` (5.4 MB), `out/comparativa_B1_B2.mp4` (3.5 MB; lado a lado 522x928 c/u, panel oscuro, rótulos PIL).
- Código: `src/videos/pruebaB3D/` (`timeline.ts`, `scene.ts`, `animB1.ts`, `animB2.ts`, `PruebaB3D.tsx`). Copias Remotion: `public/mixamo/` (FBX de `assets/mixamo/animaciones/`), `public/prueba_B3D/04_chute_lateral.png`.
- **Guion idéntico**: 0-3 s (f 0-89) carrera perfil cámara lateral; 3-5 s (f 90-149) chute 3/4 (impacto f=133); 5-6 s (f 150-179) viñeta estática `04_chute_lateral.png` con destello blanco 2 f entrada (150-151) y salida (178-179) — verificado píxeles: únicos YAVG>245 [150,151,178,179] en ambos; 6-8 s balón red f=183 (cámara portería, sin muñeco f 180-198) + celebración f 199-239.
- **Balón idéntico**: bota delante al correr (x = corredor + 0.64), parado hasta f=133, parábola red (20.02, 1.88, 1.5), rebote/rodadura.
- **B1** (`animB1.ts`, 20 canales grados, tablas hermite): ciclo carrera 19 fases (contacto/impulso/vuelo, φ=0 contacto izq, pelvis doble rebote, tronco inclinado), chute tablas alrededor contacto (prep x=−7…−2, golpeo x=−1…0, seguimiento hasta x=16), celebración brazos V + balanceo; auto-apoyo suelo suela mínima.
- **B2** (`animB2.ts`, FBXLoader + AnimationMixer): 3 FBX (54 MB c/u) `fetch` + `delayRender`; 6 SkinnedMeshes ocultas; `run.scale = K_SCALE*0.01` (FBXLoader cm); captura matriz mundo reposo (T-pose) 65 huesos; cada pieza V4 cuelga con `holder.matrix = (parte 3x3 matriz mundo reposo hueso)⁻¹ · T(c) · R(W)` `matrixAutoUpdate=false` → pieza pivota en origen hueso (clave: usar posición pieza como traslación dejaba palanca ~0.2 m hombros, ~0.5 m codos); W = identidad tronco/cabeza, `basisLimb` extremidades (−Y pieza → hueso hijo), `basisFoot` pies; c=(0,−0.03,0) spine para torso solape pantalón; YOFF −0.040 suelas tocan suelo; clips: correr bucle t=f/30 contenedor avanza 5 m/s, chutar root motion (contenedor fijo P0), celebrar t=(f−199+10)/30.
- **Cámara**: plano 1 [a.x+0.85, 1.12, a.z−4.3] fov 42; plano 2 [a.x+4.4, 1.36, a.z−3.0]; plano 3 [15.9, 1.52, −3.05] look [20.75, 1.32, 1.3]; plano 4 [11.95, 1.26, −3.5]→[11.65, 1.41, −3.2] (t en s).
- **Gemini**: B1 r1 7.5/10 (cumple 4 planos, fases claras, red creíble; chute brusco, viñeta brusca intencionada, sliding leve pie apoyo). B2 r1 6.5/10 (penalizó corte perfil→3/4 intencionado y fin 8 s) → r2 explicando intencionado: 8.5/10 (pie atraviesa leve balón impacto, sliding leve; sin piezas despegadas ni frames negros). YAVG mín 104.7 (B1), 103.8 (B2). Comparativa 9/10. Coste $0. Pendiente aprobación.

---

## 2026-12-22 – Variantes V4/V5 muñeco 3D

- `out/variantes_muneco_plus.png` (1080x1920, `VariantesMunecoPlus`, `VariantesMuneco.tsx` parametrizado `Sheet`/`SHEET_3`/`SHEET_PLUS`): 2 filas frente+perfil: V4 `v4RealIntermedia.ts` (base V2, ~4.6 cabezas) y V5 `v5RealIndie.ts` (base V3, ~6.8 cabezas).
- Cambios vs V2/V3: articulaciones integradas (sin bolas: muslo/espinilla y brazo/antebrazo solapan; manga nace tronco), pelo rubio `hairShell` (casquete recortado línea pelo proyectada, sin sierra) + volumen peinado lado + flequillo barrido + patillas, cara más expresiva (ojos 2 brillos, cejas arqueadas asimétricas, sonrisa abierta con dientes/labios, nariz con punta), pantalón corto hasta casi rodilla, banda media tipo vuelta. Perfil: tobillos pierden giro fuera (pies paralelos, una zapatilla oculta).
- Geometría: V4 19 ms (incluye calentamiento), V5 9.0 ms; `render still` ~2.2 s bundle caché.
- Gemini r1 6.5/10 (zapatillas cruzadas perfil V5, pestañas, cuello, flequillo flotante) → corregido; r2 8.5/10. Coste $0 (5 variantes V1–V5 código puro). Pendiente aprobación.

---

## 2026-12-22 – Variantes muñeco hoja APROBABLE

- `out/variantes_muneco.png` (1080x1920, `VariantesMuneco`, `src/videos/variantes/`): 3 filas frente+perfil: V1 JUGUETE (~2.8 cabezas, plástico satinado, bolas hombros/codos/rodillas); V2 INTERMEDIA (~4.4 cabezas, torso forma, cejas/nariz/orejas, codo/rodilla bola); V3 ESTILIZADA·INDIE (~6.8 cabezas, hombros/cintura/piernas forma, pelo flequillo+nuca).
- Jerarquía joints: pelvis→cadera→rodilla→tobillo; pelvis→columna→hombro→codo→muñeca; columna→cuello→cabeza.
- Geometría: 9.3/9.4/10 ms por variante; `render still` ~2.2 s. `loftY` normaliza secciones y creciente (si no, caras invertidas y ropa atraviesa piel).
- Gemini hoja 7.5/10 (fallos estilo/rigidez diseño y T-pose; nada geometría rota). Pendiente aprobación.

---

## 2026-12-21 – Escena ojeadores FASE 2 (capas 2.5D) COMPLETADA

- `out/fase2_capas.mp4` (12.7 s, 381 f, 1080x1920, 30 fps, h264, 9.95 MB): 5 clips (p1 2.5s figure8_loop; p2 2.6s push_in; p3 2.6s dolly_zoom; p4 2.4s dolly_zoom; p5 2.6s push_in balón red) cortes secos f 75,153,231,303.
- Capas `out/fase2_25d/tasks/pX/layers/` (L1 fondo opaco + L2/L3 RGBA), configs `scene_config.json`, QA `qa_recomp.jpg` y `qa_video_keyframes.png`, prompts `out/fase2_25d/prompts.md` y `scripts/prompts_fase2/`.
- Método (skill banana3-25d-parallax adaptada OpenRouter): sin alfa → personajes/balón sobre verde croma, recorte `scripts/capas_fase2.py` (clave croma `recortar_C.py` + alineado bordes original; 7 recortes escala 1.0, desplazamiento 0); fondos placas editadas original. 12 llamadas imagen (máx 14), coste real $0.6685 (`out/fase2_25d/log.json`).
- Capas: p1 fondo+chico; p2 fondo (grada VACÍA)+jugador+balón; p3 fondo+2 ojeadores; p4 fondo+jugador+balón; p5 fondo (red continua sin balón)+balón (motion.flight: empieza 2.3x primer plano (0.40, 0.82) → red (0.691, 0.4735)).
- Render `render_25d_parallax.py` skill (OpenCV `.venv-img` uv). r1: pan_drift p3/p4 cortaban dedo ojeador 2 y balón borde → p3/p4 a dolly_zoom bloqueando sujeto (base_zoom 1.008). r2: p1 figure8_loop, dolly zoom más suaves, balón inicial 2.3x más centrado.
- Gemini r1 4/10 (penalizaba intencionado); r2 explicando: 7.5/10. Verificado píxeles 381 frames: 0 px borde casi negros, 0 px verdosos. FASE 3 (ciclo carrera 6 poses/3 f) NO empezada.

---

## 2026-12-21 – Escena ojeadores FASE 1 (storyboard v2)

- 5 ilustraciones 1530x2720 (9:16) `out/storyboard_v2/` (prompts `scripts/prompts_storyboard_v2/`, log `out/storyboard_v2/log.json`): `01_closeup_determinacion.png`, `02_general_corriendo.png`, `03_ojeadores_grada.png`, `04_chute_lateral.png`, `05_balon_en_red.png`. Modelo `google/gemini-nano-banana-3`, ref `out/hoja_novela_grafica.png`. Coste $0.2865 total (~$0.057/img); cap 5 imágenes agotado.
- Gemini: p1 8/10; p2,p3 6/10; p4,p5 6/10. Fallos reales: p2 dos ojeadores DE PIE en grada (deberían sentados/no salir), balón despegado pie; p3 dedos mano bolígrafo/índice rígidos; p4 vista 3/4 más que perfil, hueco bota-balón (ya golpeado con estela); p5 guante portero raro, trazos confusos primer plano. No r2 por límite 5 imágenes. FASE 2 y 3 NO empezadas.

---

## 2026-12-21 – Prueba estilo C "motion comic 2.5D" COMPLETADA

- `out/prueba_C_motioncomic.mp4` (15 s, 450 f, 1080x1920, 30 fps, h264 CRF 16 + AAC estéreo, 29.1 MB).
- 12 imágenes OpenRouter `google/gemini-nano-banana-3` ($0.6748 total, ~$0.056/img; log `out/prueba_C_img/log.json`, script `scripts/gen_imagenes_C.py`, prompts `scripts/prompts_C/`): hoja personajes `out/hoja_novela_grafica.png` (TÚ rubio 16 años camiseta blanca ribetes granate + pantalón azul + medias blancas; ojeador 1 canoso bigote cazadora oliva libreta bolígrafo; ojeador 2 gorra plana tweed abrigo azul botones bufanda clara) ref en todas; fondos vacíos `02_fondo_campo`, `03b_fondo_grada` (1er intento `03_fondo_grada` salió con personajes → rehecho sin ref); poses croma `04_pose_corriendo`, `05_pose_chutando`, `06_pose_ojeador1`, `07_pose_ojeador2_senala`, `08_pose_ojeador2_neutro`; viñetas `09_vineta_regate`, `10_vineta_chute`; `11_closeup_cara`. Recorte croma PNG transparentes `scripts/recortar_C.py` (`.venv-img` pillow+numpy) → `public/prueba_C/`; balón (`balon.png`) extraído componente conexo `05_pose_chutando`.
- Montaje: `MotionComic` (`src/videos/motionComic/MotionComic.tsx` + `timeline.ts`), three.js Remotion capas planas distintas profundidades (parallax real: travelling lateral campo, dolly-in grada), polvo dorado 3 profundidades (THREE.Points), sombras contacto ojeadores, fuga luz, viñeta, grano. Secuencia: gancho 0-2s (primer plano acercamiento), campo 2-6.5s, grada 6.5-9.5s (ojeador 2 neutro→señala f=237 pop), viñetas 9.5-11.6s zoom lento, líneas velocidad hierven cada 2f, trama Ben-Day, destellos blancos EXACTAMENTE 2f (285-286, 315-316, 347-348; mismo destella cierra viñeta 1 y abre 2; verificado píxeles MP4), gol 11.6-13.3s (figura chutando + balón parábola detrás/delante cabeza hasta red f=383 con ondas), corte grada 13.3-15s (ojeador 1 escribiendo temblor mano + manecillas tinta).
- Sonido `scripts/sfx_C.py` → `public/prueba_C/sfx.wav` (3 golpes destellos, chute 357, red 383, golpe suave 237, whooshes viento).
- Texturas deben cargarse decodificadas (`<img>` precargadas `AssetGate` + `new THREE.Texture(img)`); TextureLoader asíncrono → planos blancos stills.
- Gemini vídeo r1 6/10 (destello 4f entre viñetas, recortes estáticos sin sombra, escritura rígida, artefacto IA pierna defensa viñeta); r2 tras destellos 2f, sombras contacto, microanimación escritura+manecillas: 8.2/10 (fallos menores: destellos bruscos intencionados, escritura algo rígida, artefacto defensa en imagen IA). `tmp_remotion/` vacío. 12 imágenes agotadas.

---

## 2026-12-21 – Simulación "final Champions" VERSIÓN CORREGIDA

- `out/sim_final.mp4` (15 s, 450 f, 1080x1920, 30 fps, h264 CRF 16, 18.2 MB, YAVG mín 88 media 99), composición `SimFinal` (`src/videos/simFinal/`, motor cartoon-3d-short).
- **5 cambios usuario aplicados**:
  1) Proporciones atléticas `simFinal/toonV2.ts`: `BUILDS` (BuildB: hw/tot/sh/chest/waist/hip; teen 132/790, athletic 138/812/130/122/84/90, adult 136/800, stout 142/785), tronco V, pantalón corto ajustado (`legW=41`, `sHemY=crotchY+0.115*legH`), brazos largos (muñeca shoulderY+30+armLen ≈ medio muslo), piernas largas muslo/gemelo, cabeza menor, hombros redondeados, manos manopla. Hoja aprobación `out/sim_cast.png` (`SimCast`).
  2) 6 planos (`story.ts`): S1 0-66 GANCHO primer plano cara hermano mirándote (cámara 1.5m, fov 30→27, DOF cInf 13, ceja/pupila centro; rig `look:0`); S2 66-126 aéreo grúa círculo central; S3 126-234 DUELO LATERAL banda (cámara z≈8.3, dos frente escalonados x: tú izq, él der; él entra balón, amaga der (tilt +14), tú picas desequilibras der (tilt 62°, pivotX 22), él toca balón izq arranca izq pasando detrás (z=-0.65), cámara panea izq siguiéndole balón; `broX3`, `youX3`, `broTilt3`, `broPhase3`, `ball3`); S4 234-274 cámara retrocede delante él, planta chuta (kickF 249, strikeF 256) balón pasa junto cámara ~f271; S5 274-352 cámara LADO PORTERÍA desde césped (pos 42.8→43.1 / 1.5→1.44 / -5.0→-4.3; look 50.05,1.42,1.3; fov 44→41): red solo detrás línea gol, balón entra escuadra lejana f=290 (`ballNet`), portero (rig adult, amarillo) se lanza; S6 352-450 celebración puño alto + TÚ visible detrás levantándote césped (P6.youX 44.9, z 3.9; tablas tilt/lift/stepX/brazos 58°→4°, expr dazed→stern).
  3) Publicidad LED (`adTex` `build.ts`, 2048x128, 2 paneles lógicos 420x100): "MODO CARRERA" (azul/oro), "COPA DE EUROPA" (grana), legibles plano gol.
- Fix rig: `eyeV2` y barba pintaban `g.arc`/gradientes/`clip` sin `Pen.rot` → con tilt/headTilt/bob iris se desplazaban (ojos blancos primer plano); añadido `applyRot(p)` tras `clip`.
- Ajustes: `tierK` máx 3.2 (tarjetas 4480x3200 primer plano), `broPhase3` fase negativa (corre izq), polvo solo pisadas carrera. Kits genéricos sin escudos: `KIT_BARCA` (azul/rayas grana), `KIT_MADRID` (blanco/oro), `KIT_GK` (amarillo).
- Gemini vídeo final r1 7/10: P2 gancho CUMPLE, P3 regate CUMPLE, P5 visible tras caer CUMPLE; P4 PARCIAL (red detrás balón entrada 00:09); P1 NO CUMPLE según Gemini (cabezas cartoon grandes "chibi") aunque hoja aprobada usuario y en acción figura ~5 cabezas con pelo. No r2 (nota ≥7). `tmp_remotion` limpio.
- Nota: `simFinal/toonV2.ts` parte v3 + proporciones atléticas + fix ojos; hoja v4 `pruebaC/toonV2.ts` (cuello/bufanda/ojeadores) no portada.

---

## 2026-12-21 – Estilo personajes v4 – HOJA APROBADA

- `out/hoja_personajes.png` (1080x1920, `HojaPersonajes`, `src/videos/pruebaC/toonV2.ts`). Reglas en BIBLIA.md §13 "Estilo de personajes" (usar SIEMPRE).
- Cambios v4 vs v3: **hombros redondeados** (puntos tronco: cuello → trapecio pendiente → deltoides redondeado máx shoulderY+62 → axila → cintura; mangas chupa/sudadera dibujadas ANTES tronco para que hombro las tape sin costura, tope empieza bajo e interior hombro sin bulto), **tronco V** (teen 134/128/94/102, athletic 166/154/104/108 con torso 200 y pierna 1.06: hermano más alto y hombros más anchos), **brazos hasta medio muslo** (codo shoulderY+42+136*arm, muñeca +42+272*arm), **manos manopla simple con pulgar** (`hand` reescrita), **mandíbula hermano más marcada** (`jaw: 3.0`), **barba pocos días** (sombra + puntitos), **mismos ojos azules** (`EYE_BLUE #4f74c4`) y **misma nariz/sonrisa**; franja dorada chupa curvada; **ojeador 1** libreta rectangular esquinas redondeadas mano der + bolígrafo curvado mano izq levantada (`notebook: true` dobla codo izq), piernas algo más largas (adult leg 1.035) y zapatos mayores; **ojeador 2** bufanda rayas granate/crema cruzada X cuello, nudo + extremo colgante flecos (`scarf`, `scarfStripe`), hombro brazo que señala algo elevado.
- Gemini hoja r1 7.5/10 (hombros cuadrados hermano [grave], nariz distinta, bufanda poco clara, libreta angulosa, manos planas); r2 tras redondear hombros, cruzar bufanda, redondear libreta, abultar manoplas: 7.5/10 (pendientes menores corregidos sin nueva r: franja curvada, piernas/pies ojeador 1, hombro inclinado ojeador 2).
- **Pendiente**: `src/videos/simFinal/toonV2.ts` copia animada versión anterior; portar v4 al portar personajes animados. `pruebaC/toon.ts` (v1) sigue siendo PruebaC.

---

## 2026-12-21 – Prueba estilo C COMPLETADA

- `out/prueba_C.mp4` (15 s, 1080x1920, 30 fps, 450 frames, h264 CRF 16), skill cartoon-3d-short (personajes 2D planos contorno tinta mundo 3D pintado, three.js + Remotion, cadena post tinta→DOF→bloom→tone map→grade).
- Código `src/videos/pruebaC/` (`PruebaC` en `Root.tsx`): `story.ts` (4 planos: travelling lateral chico corriendo 0-4s, plano bajo balón 4-8s, disolvencia dolly-in grada ojeadores 8-12s, primer plano corriendo 12-15s), `world.ts` (campo tierra líneas tiza pintadas, gradas hormigón, pueblo casas/iglesia/árboles, colinas, torre focos, balón), `cast.ts` + `toon.ts` (chico 16 años kit blanco pantalón azul, ciclo carrera nuevo, 2 ojeadores sentados: uno libreta bolígrafo escribe, otro señala habla; polvo pisadas), `build.ts` (texturas pintadas). Módulos ink/lensblur/grade/shade/lights/cardshade de plantilla skill; instalados `postprocessing` y `@react-three/postprocessing`.
- Gemini vídeo r1 7.5/10; r2 tras añadir disolvencia grada, balón menos flotante, zancada variable: 7.5/10. Fallos: rebotes raros balón plano bajo, disolvencia grada brusca, sombras muy azuladas, reacciones ojeadores robóticas. TEMP/TMP/REMOTION_TMP en `tmp_remotion/` (vacío). Sin sonido/subtítulos. Stills `out/prueba_C_test/`.

---

## 2026-12-20 – Fase 1b completada (rehecha look deportivo-juvenil)

- Leo recreado T-pose (`leo.blend`) nuevos assets: pelo `short02` castaño, camiseta azul emblema + vaqueros `male_casualsuit04`, zapatillas `shoes05` blancas; edad macro 0.47, piel GAMEENGINE tinte cálido, ojos textura `materials/brown.mhmat` (material procedural ojos falla Blender 5.3). Render AgX, luces suaves, cámara apuntando vacío 0.92 m (encuadre cuerpo entero).
- Probadas camisetas `shirts01` (`elvs_crude_t-shirt_male`, `toigo_basic_tucked_t-shirt`): quedan cortas/borde dentado sobre pantalón → usa camiseta `male_casualsuit04`.
- Gemini: 6/10 frente, 5/10 3/4 (6.5/10 con polo). Fallos restantes (rigidez T-pose, manos mecánicas, ropa plástica, rostro joven) son propios assets MPFB y T-pose obligatoria Mixamo.
- Paquetes MPFB: 10 principales + hair01 + system_hair_materials01 (faltan opcionales pants03, shoes02, shirts03). Listo Fase 1c (Mixamo).
- Inventario capacidades/herramientas en CAPACIDADES.md.

---

## 2026-12-21 – Prueba estilo A COMPLETADA

- `out/prueba_A.mp4` (10 s, 1080x1920, 30 fps, EEVEE).
- Personajes: `scripts/crear_ojeadores.py` → `assets/personajes/ojeador1.blend` (chaqueta `male_casualsuit05` + `shoes05`, pelo `short04`, libreta bolígrafo) y `ojeador2.blend` (traje `male_elegantsuit01` + `shoes04`, pelo `short01`). Rigs MPFB en A-pose (brazos ~50° bajo horizontal), no T-pose.
- Escena: `scripts/escena_prueba_a.py` (campo tierra líneas cal desgastadas, círculo central, grada 4 filas murete torres focos, pueblo/iglesia/árboles/colinas fondo, cielo atardecer procedural halo+disco solar). 3 planos: general Leo+balón (20mm), 2 ojeadores grada contraluz (85mm), primer plano Leo (85mm, DoF f/2.2). Poses/animación sutil rotación huesos Mixamo script (sin clips Mixamo). Modos: `-- stills [pct] [samples]` y `-- anim [samples] [start end]`; frames PNG `out/frames_A`, montaje ffmpeg CRF 17.
- Gemini r1 7.5/10 (pies ojeador traje atravesaban banco); corregido subiendo asiento re-render: r2 8.5/10. Fallos menores: gesto señalar cíclico, salto luz corte primer plano, artefactos sombreado cuello/hombros MPFB. Render ~2s/frame 20 muestras.

---

## 2026-12-20 – Prueba estilo B COMPLETADA

- Versión 2D ilustrada IA + Remotion, campo tierra atardecer.
- 4 imágenes OpenRouter `google/gemini-nano-banana-3` ($0.2238 total, ~$0.056/img, 1680 tokens img a $0.00003): hoja personaje `out/prueba_B_img/01_hoja_personaje.png` ref en 3 planos (`02_plano_general`, `03_ojeadores`, `04_primer_plano`; 1530x2720, 9:16). Script `scripts/gen_imagenes_B.py` (prompts `scripts/prompts_B/`, log `out/prueba_B_img/log.json`).
- Personaje: chico español 16 años, pelo castaño despeinado, camiseta blanca ribetes granate, pantalón azul marino.
- Montaje: composición `PruebaB` (`src/components/PruebaB.tsx`, imágenes `public/prueba_B/`) zoom/pan lento, transiciones empuje blur, polvo dorado 2 capas parallax, fuga luz, viñeta, grano → `out/prueba_B.mp4` (10 s, 1080x1920, 30 fps, 300 frames, h264).
- Gemini vídeo 7.5/10 (1ª revisión con hoja contacto descartada: modelo leyó mal frames). Fallos: piernas delgadas/bota izq rara plano general, ojeadores más realistas que resto, mano bolígrafo rígida, transición primer plano brusca, ligeras variaciones rasgos entre planos. Quedan 4 de 8 imágenes sin usar.

---

## 2026-12-23 – Prueba comparativa voces gratuitas (movida desde Estado actual)

- **Contexto**: comparativa para elegir voz del narrador en fase 2 (sonido). Frase de prueba: "Tienes dieciséis años. Todo el pueblo habla de tu hermano. Nadie habla de ti. Todavía." (86 caracteres).
- **1. edge-tts** (es-ES-AlvaroNeural, rate -20%): 10.6 s audio, 3.1 s generación, **sí word-timestamps** (sentence boundaries), licencia Microsoft (gratis no comercial, **comercial requiere Azure**). **DESCARTADA** por no permitir uso comercial sin Azure.
- **2. Chatterbox** (multilingual V3, es, CPU): 4.9 s audio, ~21 s total (8.7 s carga + 12 s gen), **no word-timestamps**, licencia MIT.
- **3. Kokoro** (lang_code=e, voz em_alex, CPU): 5.2 s audio, ~2.1 s total (1.4 s carga + 0.7 s gen), **sí word-timestamps** (vía fonemas), licencia Apache 2.0.
- **Eleccion**: George (ElevenLabs premade `JBFqnCBsd6RMkjVDRZzb`) como voz PROVISIONAL. Configurada en `config/voz.json`. Voz Luca (`tPj27q4aRdkqwcZ2tKGY`) bloqueada 402 `paid_plan_required` (voz biblioteca, plan gratis). Al pasar a plan Starter, cambiar `voice_id` en `config/voz.json`.

---

## 2026-12-23 – Animaciones Mixamo de estar sentado + minicatálogo con banco

- **Nuevas FBX** en `assets/mixamo/animaciones` (renombradas) y copiadas a `public/mixamo/`: `Sitting Idle`→`sentado` (6,4 s, bucle, sustituye la `sentado` rota; borrada de public y quitado `no_usar`), `Stand To Sit`→`sentarse` (2,233 s, única), `Sit To Stand`→`levantarse_silla` (2,267 s, única), `Sitting Clap`→`sentado_aplaudir` (3,333 s, bucle), `Sitting Talking`→`sentado_hablar` (44,967 s, bucle), `Sitting Talking (1)`→`sentado_hablar_2` (44,067 s, bucle), `Cheering While Sitting`→`sentado_celebrar` (2,2 s, bucle), `Sitting Yell`→`sentado_gritar` (3,767 s, bucle). `Sitting Talking (2)` es espejo izquierda-derecha exacto de `(1)` (duración 44,067 s y dif por hueso idéntica en L/R): no es un repetido, se conserva como variante `sentado_hablar_2_espejo`. Su FBX original se borró por error y no estaba en disco; se reconstruye en tiempo de carga como espejo L/R exacto de `sentado_hablar_2` (`"espejoDe": "sentado_hablar_2"` en biblioteca + `mirrorClip()` en `mixamoLib.ts`: intercambia nombres Left↔Right, quaternion y,z negados, posición x negada; verificado con la pose del fotograma 0 guardada antes del borrado). `Ch38_nonPBR.fbx` es personaje, no animación (intacto). `Sitting Talking` y `(1)` son tomas distintas (dura 44,97 vs 44,07 s; pelvis y 56,8 vs 51,9 cm).
- `assets/mixamo/biblioteca.json` actualizado (79 entradas); `mixamoLib.loadMixamoLibrary(onlyNames?)` permite cargar solo un subconjunto (+ `correr_1.fbx` como esqueleto) y deriva los clips espejo; caché por subconjunto. Error claro si falta el clip fuente de un espejo.
- `CatalogoSentado` (`src/videos/CatalogoSentado.tsx`, registrada en `Root.tsx`): 9 animaciones × 2,4 s (648 f, 21,6 s), muñeco V4 sobre banco de madera sin respaldo (`SEAT_H` 0,40 m) en vista 3/4; cámara cercana en bucles sentado y más lejos en transiciones; en `sentarse`/`levantarse_silla` se ancla la pelvis al banco al estar sentado (offset z por root motion); desfase de inicio en bucles largos.
- `out/catalogo_sentado.mp4` + `previews/catalogo_sentado_preview.mp4` (540x960, 21,6 s) y `previews/catalogo_sentado_sheet.jpg`. Revisión visual de la hoja: sentado/transiciones con cadera sobre el banco (sentarse/levantarse tocan el banco al sentarse y quedan de pie 42 cm delante), aplaudir junta las manos delante, hablar gesticula, espejo gesticula con la pose invertida, celebrar/gritar levantan brazos.
- `scripts/verificar_render.py`: sin fotogramas negros; con `--segmento 2.4 --fps 2.5` OK (9 segmentos con movimiento). Con fps 5 (defecto) solo falla el máximo del segmento `sentado` (0,97 < 1,2; media 0,63 ≥ 0,35): es una idle de respiración sutil. **Pendiente de revisar, no aprobado.**

---

## 2026-12-23 – Escenarios reutilizables (fase 3, parte 2) + hoja de escenarios

- Nuevo módulo `src/videos/escenarios/`: `comun.ts` (texturas canvas, cielo por hora, público barato), `personajes.tsx` (`MunecoDePie` con `buildMuneco`; `PersonajeSentado` con Mixamo de la biblioteca, `YOFF=-0.04`, `SEAT_REF=0.40`, desfases de inicio de `CatalogoSentado`), y 5 componentes parametrizados `{hora: "atardecer"|"noche", publico: boolean}`: `CampoPueblo` (envuelve `Field`, que ahora acepta `{hora}` en `pruebaB3D/scene.ts` con cielo/luna/estrellas/luces nocturnas y expone `fogColor/fogNear/fogFar`; `publico` añade espectadores en la banda), `GradaPueblo` (3 escalones de piedra procedural en z=14,9..17,75 con `asientoGrada(fila,x)`), `CasaFamiliar` (sofá girado 0,52 rad, mesa, TV con retransmisión procedural, ventana con `ventanaCanvas(hora)`, lámpara; sofá exporta `SOFA.asientos/yaw/seatTop`), `Vestuario` (6 taquillas —una abierta—, perchas con camisetas, banco, fluorescentes), `EstadioGrande` (césped con líneas, gradas de 3 lados con público instanciado, torres de focos con paneles y glow, vallas sin marcas).
- `mixamoLib.ts`: `loadMixamoLibrary(onlyNames?, look?: {cfg, expr, gaze})` construye el rig con `buildMuneco(look.cfg)` (caché por subconjunto + cfg.nombre + expr); `apply({center:true})` centra la pelvis en espacio del padre (permite colocar al actor dentro de un grupo trasladado/girado).
- Composición `HojaEscenarios` (1 frame, 1080x1920, registrada en `Root.tsx`): 5 celdas ThreeCanvas (513x560 x4 + 1040x560), con ojeador1 (`sentado_hablar_2`) y ojeador2 (`sentado`) en la grada, padre (`sentado`) y madre (`sentado_aplaudir`) en el sofá, tú de pie en el vestuario, hermano del Madrid + balón en el estadio. Render `out/hoja_escenarios.png`, `previews/hoja_escenarios.jpg`. Revisión visual propia: los 5 se reconocen, personajes iluminados, escala correcta y sentados apoyados en asiento/escalón del sofá/graderío. **Pendiente de aprobar.**

---

## 2026-12-23 – Fase 4: formato de guion y motor

- Fase 3 (reparto y escenarios) dada por aprobada por el usuario. Pendientes menores anotados en CLAUDE.md: público del estadio menos mosaico, camisetas colgadas en el vestuario, melena de la madre desde todos los ángulos.
- `guiones/FORMATO.md` + `guiones/plantilla.json`: guion JSON con datos generales (título, duración objetivo, voz `config/voz.json`, gancho), planos (duración, escenario con hora/público, personajes del reparto con posición/yaw/animación/expresión/asiento/hasta, cámara cerrada y parámetros, encuadre opcional, narrador, sfx, viñeta o null, balón opcional), música y decisión A/B (solo se guarda).
- `scripts/motor_guion.py`: valida contra recursos reales (5 escenarios, 10 personajes de `assets/reparto`, animaciones con archivo de `biblioteca.json`, cámaras, `musica_tension`, SFX chute/red/destello, viñetas en `public/`); si falla, `GUION NO VÁLIDO`, exit 1 y no genera nada. Luego voz por plano con `scripts/generar_voz.py` (caché por sha1 de texto+config en `assets/audio/motor_*.mp3`, copia a `public/audio/motor/`), comprueba que cada locución cabe en su plano, renderiza `MotorGuion` con `--props`, ejecuta `verificar_render.py` y crea preview 540x960 y hoja 4 columnas a 2 fps (1 f/0,5 s).
- `src/videos/motor/MotorGuion.tsx` (registrada en `Root.tsx` con `calculateMetadata`): secuencia por planos; cada plano monta su `ThreeCanvas` con escenario + personajes (`PersonajeSentado` o `PersonajeAnimado`, nuevo en `escenarios/personajes.tsx`) + rig de cámara (fijo, travelling lateral, acercamiento, seguimiento del primer personaje, giro alrededor); viñeta estática con zoom lento y destellos de 2 f; subtítulos globales palabra a palabra (68 px, 0,25 s de permanencia tras la última palabra); música en bucle con ducking 0.16/0.38 y rampa 0,25 s; SFX por plano.
- `guiones/prueba_formato.json`: 15 s, 5 planos (grada ojeadores, tú corriendo con balón en el campo, viñeta del chute, padres en el sofá, hermano en el estadio), 150 caracteres de narración. `out/prueba_formato.mp4` + `previews/prueba_formato_preview.mp4` (0,83 MB) + `previews/prueba_formato_sheet.jpg` (1,86 MB). `verificar_render.py` OK; hoja revisada a ojo. **Pendiente de aprobar.**

---

## 2026-12-24 – Ronda final de la fase 4 (asientos, mirada, música, ritmo y viñetas)

- **Asientos sin choques** (`assets/escenarios/encuadres.json`): `asiento` = altura de la superficie superior real (losa grada fila 0: 0,48 m; fila 1: 0,90 m; cojín del sofá: 0,52 m; banco: 0,42 m) y posición del personaje cerca del borde delantero para que cadera y muslos apoyen sobre el asiento y rodillas/pies queden por delante del mueble. Grada: ojeador1 `[-0.85,0,15.01]` (borde de losa 14,89), ojeador2 `[0.55,0,15.96]` (borde 15,84; pies sobre el escalón inferior). Sofá: padre `[-0.67,0,1.464]`, madre `[0.302,0,0.908]` (desplazados 0,27 m hacia delante a lo largo del sofá, yaw 0,29/0,44 rad girados a la tele; pies fuera del sofá y mesa). Banco: `tu [0.35,0,0.99]`, `entrenador [-0.55,0,0.99]`. Pose Mixamo sentado medida con FBXLoader: cadera a 0,528 m, rodilla 0,34 m y tobillo 0,38 m por delante, planta ~0,44 m por debajo del asiento.
- **Mirada `mira_a`**: `resolverPersonajes` de `MotorGuion.tsx` y la validación de `motor_guion.py` aceptan claves de `miradas` del encuadre (`campo`, `tele`, `grada`, `porteria`), `"camara"` (hacia la posición de la cámara) y el nombre de otro personaje del mismo plano. Encuadre `CampoPueblo.tu_mirando_grada` sustituido por `GradaPueblo.tu_mirando_grada` (el escenario `CampoPueblo` no tiene grada): tu en `[-2,0,6.5]→[-2,0,8.5]` mirando a `grada [3.5,1.4,15.2]`, cámara `[-3.5,1.55,3.0]` → `[0,1.2,11.5]`, fov 50; la grada ocupa el fondo.
- **Música** (`scripts/gen_audio_prueba_sonido.py`, regenerar y copiar a `public/audio/`): `musica_tension.wav` 8 s a 90 BPM (12 pulsos exactos) con bombo suave (pulsos 1 y 3 + fantasma), caja/rim (2 y 4), charles en corcheas, bajo pluck en Dm (D2/F2/C2/A1) y pad grave; todas las frecuencias del pad cuantizadas a k/8 Hz y sin fundidos para que el bucle en Remotion sea continuo y suene de principio a fin. SFX nuevos `sfx_aplauso.wav` (2,0 s) y `sfx_ambiente_tele.wav` (2,4 s); `MotorGuion` reproduce cada SFX hasta 90 f (3 s). Volumen medido con `volumedetect` en `out/prueba_formato.mp4`: global medio -25,2 dB / máx -2,6 dB; aplauso sin voz -25,8/-9,1 dB; tele sin voz -23,7/-10,0 dB; final tras la voz -37,5/-26,5 dB; sin silencios >0,3 s a -40 dB.
- **Ritmo**: validación rechaza planos con `narrador` vacío y `duracion > 1,5 s` sin `motivo_sin_voz` (texto), y en `generar_voces` comprueba con los tiempos reales el hueco máximo (inicio de la primera palabra / final frente a la duración del plano) > 1,5 s. `prueba_formato.json`: plano de aplauso (1,8 s) con `motivo_sin_voz` y `sfx aplauso`; plano de la tele (1,3 s) con `sfx ambiente_tele`.
- **Viñetas**: máximo 1 por episodio (validación `n_vinetas > 1` → error) y documentado en `FORMATO.md`; quitada la viñeta del guion de prueba (pasa de 9 a 8 planos, 17,2 s, 148 caracteres).
- Revisión a ojo de la hoja y fotogramas a resolución completa: grada y sofá sin piernas dentro de muebles, ojeadores mirando al campo, plano final con la grada al fondo, subtítulos correctos. `verificar_render.py` OK (17,2 s, 9 segmentos con movimiento). **No aprobado; pendiente de revisión del usuario.**

---

## 2026-12-24 – Fase 5: decisión final, estado de la carrera y subtítulos con palabra clave

- **Resumen inicial**: nuevo campo `resultado_anterior` en el guion. Si existe, el vídeo empieza con ese texto grande (mayúsculas, rótulo "RESULTADO ANTERIOR", fondo degradado con luces en movimiento y barra de progreso) durante 1,0-1,5 s, locutado por el narrador (`_voz` en `scripts/motor_guion.py`, caché por hash). Si la voz no cabe en 1,5 s el motor da error y no renderiza.
- **Etiqueta de serie**: campo `episodio` (entero ≥ 0, defecto 0) → pastilla discreta "MODO CARRERA · EP. N" en la esquina superior izquierda durante todo el vídeo.
- **Ruleta determinista**: campo `ruleta` (`titulo`, `opciones` con `probabilidad` que suman 100, `resultado`, `duracion` 2-4 s, `narrador` opcional). Se renderiza justo después del resumen inicial: rueda SVG con sectores de colores, porcentaje, aguja arriba, 5 vueltas con desaceleración (`1-(1-p)^3.2`) y oscilación final; el ángulo objetivo se calcula desde `ruleta.resultado`, así que **el resultado lo marca el guion, no el azar del render**. Validación: probabilidades, resultado exacto y duración.
- **Pantalla A/B final**: `decision` = `{A, B, duracion (3-4 s, def. 3,5), riesgo, efectos, miniatura_A, miniatura_B}`. Render: fondo oscuro con luces en movimiento, "DECISIÓN FINAL / ¿QUÉ ELIGES?", dos tarjetas apiladas (A con letra en círculo verde, B en rojo; miniatura 3D a la izquierda; texto corto a la derecha), entrada escalonada con spring y flotación, CTA "Comenta A o B" con pulso + "Vota en comentarios · 24 h". Las miniaturas se renderizan desde planos 3D del propio guion con `MotorGuionCuadro` (`public/motor/miniatura_<salida>_A.png` / `_B.png`); por defecto A = primer plano 3D al 50 %, B = último al 50 %, o el indicado en `miniatura_A/B`.
- **Estado de la carrera**: `estado.json` en la raíz (`episodio_actual`, `atributos` con confianza/nivel/relacion_hermano/fama, `regla_empate: "mas_arriesgada"`, `plazo_votacion_horas: 24`, `historial`). `scripts/registrar_voto.py <guion> --votos-a N --votos-b N [--episodio N] [--empate A|B] [--estado RUTA] [--fecha AAAA-MM-DD] [--sin-guardar]`: aplica los `efectos` de la opción ganadora (0-100), anota el empate y cómo se desempató, añade la entrada al historial y avanza `episodio_actual`. Probado con 120-95 y con empate 80-80 (gana la más arriesgada).
- **Subtítulos con palabra clave**: la palabra clave de cada frase se muestra más grande (90 px), en serif cursiva dorada (Instrument Serif, OFL, `public/fonts/InstrumentSerif-Italic.ttf`, cargada con `FontFace` + `delayRender`) y con animación de entrada (escala 0,5→1 y giro -12° con `spring`). El guion puede marcarla con `palabra_clave` (texto) o `palabras_clave` (lista); si no, el motor elige la palabra más larga que no sea vacía (a igual longitud, la última). Validación: la palabra marcada debe aparecer en `narrador`.
- `scripts/motor_guion.py`: nueva función `render_cuadro` compartida por viñetas y miniaturas, `generar_miniaturas`, `generar_voces` refactorizado (intro + ruleta + planos), y la duración objetivo ahora compara planos + intro + ruleta + decisión. `Root.tsx` usa `duracionTotalFrames` para la metadata de `MotorGuion`.
- Pruebas: `guiones/prueba_formato.json` (episodio 0, `resultado_anterior` "Ganó la A.", `palabra_clave` en dos planos, decisión A/B con riesgo/efectos/miniaturas, 22,1 s) y `guiones/prueba_ruleta.json` (episodio 1, ruleta 70 % Gol / 30 % Fallo con resultado "Gol", 8,7 s). Fotogramas de comprobación a resolución completa: intro, subtítulo con palabra clave, tarjetas A/B y ruleta antes/después de parar.
- Render final: `out/prueba_formato.mp4` (22,0 s, 110 fotogramas analizados a 5 fps; `verificar_render.py` OK, 11 segmentos con movimiento), `previews/prueba_formato_preview.mp4` (1,01 MB) y `previews/prueba_formato_sheet.jpg` (1,57 MB; umbral de hoja cambiado a 2 MB decimales). Se corrigió el fotograma oscuro del final del resumen inicial (ya no se desvanece) y el arranque de la pantalla A/B (cabecera visible desde el primer fotograma y tarjeta A desde el frame 0, fondo más claro). Revisión a ojo de fotogramas a resolución completa: intro, subtítulos con palabra clave ("ojeadores", "hermano", "Vienen", "turno"), tarjetas A/B y CTA. `out/prueba_ruleta.mp4` (9,2 s; verificar OK; preview 0,51 MB; hoja 0,71 MB): ruleta girando, parada en Gol (70 %) y narración durante la ruleta; el último plano de la prueba se cambió a `GradaPueblo.ojeadores_plano_medio` con acercamiento para que haya movimiento hasta el final. **No aprobado; pendiente de revisión del usuario.**

---

## 2026-12-24 – Fase 5: últimos 4 ajustes (aprobada)

- **Miradas**: `resolverPersonajes` vuelve a orientar el cuerpo entero hacia `mira_a` (como fase 4); se quita `cabezaYaw` de `PersonajeAnimado`/`PersonajeSentado` en el motor.
- **Ruleta sin repetir el chute**: campo de plano `continua_chute` (`"gol"`/`"fallo"`). El plano anterior se corta en el fotograma de contacto (`duracion = (round(contacto*30)+1)/30`, 0,50 s); la ruleta congela ese fotograma (con `offset`/`prev` en `FondoPlano`); el plano siguiente continúa el vuelo del balón desde el pie (entra en la portería con red, o se va fuera con `FALLO_OBJETIVO`) y sigue la animación del chutador desde `contactFrame+1` (prop `prev` en `Escena3D`). Validado en `motor_guion.py` (coherencia con `ruleta.resultado`, mismo encuadre/escenario/animación, duración exacta). `prueba_ruleta` pasa a 4 planos: chute (0,5 s) → ruleta → gol (1,6 s) → celebración `celebrar_1` (2,0 s) → ojeadores `sentado_aplaudir` con «Los ojeadores aplauden.» (2,2 s), 11,0 s.
- **Encuadres sin cortes** (`assets/escenarios/encuadres.json`): `CampoPueblo.porteria` pos [4.8,2.0,-1.6], objetivo [15.0,1.05,1.5], fov 52; `GradaPueblo.ojeadores_plano_medio` pos [0.345,2.1,5.315], fov 46 (plan 4 de `prueba_ruleta` con acercamiento zoom 1,25); `GradaPueblo.ojeadores_primer_plano` pos [0.75,1.55,12.1], objetivo [0.62,1.25,15.96]. `prueba_formato` plan 5: los dos ojeadores `sentado_aplaudir`.
- **Palabra clave**: entra a escala 0,9 → 1 y giro -4° (antes 0,55 → 1 y -10°), sin huecos en la frase.
- Render final: `out/prueba_formato.mp4` (21,8 s) y `out/prueba_ruleta.mp4` (11,0 s); `verificar_render.py` OK en los dos, previews y hojas regeneradas; revisadas a ojo las 4 correcciones.

---

## 2026-12-24 – Fase 5: 5 correcciones tras la revisión del usuario (pendiente de re-revisión)

- **Ojeadores**: vuelven a la grada como en 685171b. `GradaPueblo.ojeadores_plano_medio` cámara [0.22,1.8,8.8] fov 42 y `ojeadores_primer_plano` [0.75,1.45,13.0] objetivo [0.5,1.27,15.8] fov 36; `miradas.campo` = [12,1.0,-1.0]. Se quita `mira_a` de los ojeadores sentados en `prueba_formato`, `prueba_ruleta` y `plantilla` (quedan de frente, con el cuerpo sin girar). Los padres conservan `mira_a: "tele"`.
- **Boca**: en `src/videos/variantes/muneco.ts` se elimina `MOUTH` (#7a3d36); la boca de `celebracion` usa labios suaves (`lip`) y `lipD` como `alegre`, sin contorno marrón. `ExpresionesV4.tsx` reescrito: hoja con las 11 expresiones de `tu` → `out/hoja_expresiones.png` y `previews/hoja_expresiones.jpg` (revisada a ojo).
- **Tele**: nueva composición `TeleEstadio` (1280x720, `src/videos/escenarios/TeleEstadio.tsx`): `EstadioGrande` hora noche con público, `hermanoMadrid` con `correr_2_alta_calidad` y balón. Render fijo → `public/motor/tele_estadio.png` (y `out/tele_estadio.png`). `CasaFamiliar.tsx` sustituye el dibujo plano `teleCanvas()` por esa imagen cargada con `staticFile` + `delayRender`/`continueRender`/`cancelRender` (si falta, error claro) dibujada en canvas 1024x576 con marcador encima (2 - 0, 67', EN DIRECTO, LIGA · JORNADA 12).
- **Plano final**: se sustituye `GradaPueblo.tu_mirando_grada` por `GradaPueblo.tu_final`: cámara [-2.0,1.5,4.2] objetivo [-2.0,1.05,8.5] fov 42, `tu` en [-2.0,0,8.5] con yaw 0 (de frente a cámara, luz cálida del atardecer, grada y pueblo detrás). `prueba_formato` plano 8 usa `tu_final` y quita `mira_a: "grada"`.
- **Palabra clave**: `marcarClaves` en `MotorGuion.tsx` solo destaca las palabras que coinciden con `palabra_clave`/`palabras_clave` (sin elección automática; se borran STOPWORDS/ENFATICAS/esEnfatica). `motor_guion.py`: `MAX_PALABRAS_CLAVE = 3`; error de validación si el episodio tiene más de 3 (probado con un guion de 4). `guiones/FORMATO.md` actualizado (campos, tabla de encuadres con `tu_final`, notas de montaje: tele, plano final y miradas de sentados).
- Render final: `out/prueba_formato.mp4` (21,8 s) y `out/prueba_ruleta.mp4` (11,0 s), `verificar_render.py` OK en los dos; previews y hojas regeneradas (`previews/prueba_formato_preview.mp4` 1,03 MB / `_sheet.jpg` 1,66 MB; `previews/prueba_ruleta_preview.mp4` 0,49 MB / `_sheet.jpg` 0,82 MB; `previews/hoja_expresiones.jpg`). Revisadas a ojo a resolución completa: ojeadores de frente, boca sin contorno, tele con estadio y marcador, plano final de frente, y solo se destacan «ojeadores» y «turno» (ninguna palabra automática en «Vienen a verte a ti»). **No aprobado; pendiente de re-revisión del usuario.**

---

## 2026-12-24 – Fase 5: ideas_thuann (sonido CC0, muebles CC0, luz, cámara, verificación) y padres en el sofá

- **Sofá y tele** (`CasaFamiliar`): `SOFA = {x:-0.25, z:1.15, yaw:1.3102, yawMueble:-1.8314, escala:0.8, seatTop:0.4}`; `TV_YAW = atan2(-dirSofaTele[0], -dirSofaTele[1])` (la pantalla mira al sofá; antes estaba al revés). Asientos `plaza(0.5,-0.1)` (madre) y `plaza(-0.5,-0.1)` (padre) a 0,40 m. En `encuadres.json`, `CasaFamiliar.sofa_mirando_tele` pos [-2.63,1.48,-3.09] objetivo [-0.15,1.02,1.18] fov 52; `CasaFamiliar.tele` objetivo [-2.45,1.3,0.57]. Paredes del fondo y ventana con `rotation=[0,PI,0]` (antes se veían por detrás).
- **Muebles CC0**: `src/videos/escenarios/muebles.tsx` (`Mueble`: GLTFLoader, centrado por Box3, `delayRender` con error claro, sombra de contacto falsa). KayKit Furniture Bits 1.0 en `public/muebles/kaykit/` (couch_pillows, table_low, cabinet_medium, pictureframe_large_A, shelf_A_small, lamp_standing, cactus_medium_A, book_set); Kenney Furniture Kit 2.0 en `public/muebles/kenney/` (Vestuario: bookcaseClosed ×5 = taquillas, benchCushionLow ×5 = banco). Se quitó la alfombra (plano amarillo). Luces del vestuario bajadas para no quemar los muebles. Créditos en `assets/audio/CREDITOS.md`.
- **Luz de personaje** (`personajes.tsx`): `LuzPersonaje` (contraluz cálido #ffd8a8 en el lado del sol, patada fría #8fb4ff al otro lado, punto de brillo suave #ffe2bd delante de la cara) con `SOL_ESCENARIO` por escenario; usa el eje personaje→cámara. Recortes de cara antes/después idénticos: la cara aprobada no cambia.
- **Cámara** (`MotorGuion.tsx`): `Camara` recibe `t` lineal y `u` suavizada; nuevos `descenso_esquina`, `paneo`, `zoom_vertiginoso`, `latigo`, `sobre_hombra`, `zoom_seco`; `fijo` con deriva mínima (0,05 m) para que ningún plano esté 100 % quieto. `camara_parametros`: distancia, zoom, barrido, altura, aleja, balanceo (validados en `motor_guion.py`, documentados en `guiones/FORMATO.md`).
- **Guiones de prueba**: `prueba_formato`: descenso_esquina, zoom_seco, seguimiento, zoom_vertiginoso, paneo, acercamiento, fijo, acercamiento. `prueba_ruleta`: zoom_seco, zoom_vertiginoso, descenso_esquina (barrido 0,22 para que el protagonista entre entero en cuadro), latigo. `sobre_hombra` implementado pero no usado (probado en el sofá y no encuadraba bien).
- **Sonidos CC0**: `public/audio/sfx_*.wav` recortados de BigSoundBank (aplauso 2363, chute 1044, red 1045, destello 1795, tic 0007, ruleta_parada 0479, ambiente_tele 3515), 44,1 kHz, pico −2,5 dBFS. Generados por código solo `musica_tension.wav`. Los `.wav` no se suben (`.gitignore`).
- **Verificación ampliada** (`scripts/verificar_render.py`): métricas por fotograma a 5 fps (luminancia media, desviación, saturación, movimiento), casi negros, blancos no planificados (permite destello, viñeta y ruleta), segmentos sin movimiento, tramos congelados ≥1 s, pops (salto > 9 y > 4× los vecinos) fuera de cortes, ventanas rápidas (zoom_seco, latigo, descenso_esquina), resumen inicial y pantallas de interfaz, estadísticas por plano con `--props`, objetivo de luminancia 100-130 (aviso), saturación, audio EBU R128 (rango −24 a −9 LUFS) y silencios > 1,5 s, hojas de contacto con `--hojas` (tiempo y nº de fotograma dibujados con swift/AppKit). `motor_guion.py` le pasa `--props`.
- Render final: `out/prueba_formato.mp4` (21,8 s) → `previews/prueba_formato_preview.mp4` (1,23 MB) / `_sheet.jpg` (1,66 MB); `out/prueba_ruleta.mp4` (11,0 s) → `previews/prueba_ruleta_preview.mp4` (0,58 MB) / `_sheet.jpg` (0,85 MB). `verificar_render.py` OK en los dos (avisos: luminancia 96 global y 81 en `ojeadores_primer_plano`).
