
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

1. Lee la sección "Estado actual" al empezar y ACTUALÍZALA al terminar cada tarea.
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

Preparación del repositorio público (22-12-2026): `.gitignore` completado con exclusiones de claves (`.env*`, patrones de secretos), archivos pesados (`*.mp4`, `*.mov`, `*.wav`, `*.blend1`, `assets/mixamo/`, `assets/pelo/`, FBX ~52 MB, PNGs >20 MB, vídeos >20 MB), `node_modules/`, `.venv*/`, `tmp_remotion/`, fotogramas intermedios (`out/frames_A/`, `out/sim_test/`, `out/prueba_C_mc_stills/`, `out/prueba_B_stills/`, `out/fase2_25d/raw/`, archivos sueltos grandes en `out/`). Verificación de claves: solo referencias a `~/.fcc/.env` en `scripts/gen_imagenes_B.py` y `scripts/gen_imagenes_C.py` (leer la clave, no la contienen). Creado `SKILLS.md` con 7 skills instaladas (animation-principles, banana3-25d-parallax, cartoon-3d-short, find-skills, gemini-api-cli, motion-art-direction, remotion-video) y sus fuentes. Añadida sección "Repositorio" a CLAUDE.md. **Repositorio GitHub CREADO Y PUSHEADO**: https://github.com/Jandru1/reels-carrera (público, 317 archivos, ~186 MB trackeados). `tmp_remotion/` vaciado.

Proyecto movido a `~/GitHub/reels-carrera` (22-12-2026), antes en `~/Documents/reels-carrera`, para subirlo como
repositorio. Se recogió el único resto suelto (`~/reels-carrera/assets/prueba-voz.wav`, 8 s, 389 KB) → `assets/prueba-voz.wav`.
Añadidos `.gitignore` (excluye `node_modules/`, `.venv-img/`, `tmp_remotion/`, `.DS_Store` y las secuencias de fotogramas
intermedias `out/frames_A/`, `out/sim_test/`, `out/prueba_C_mc_stills/`, `out/prueba_B_stills/`, `out/fase2_25d/raw/`) y
`README.md` (estructura y comandos). No había rutas absolutas en scripts/código. Comprobado tras la mudanza: `remotion still
ExpresionesV4` da el mismo PNG (md5 idéntico). 1016 ficheros sin contar `node_modules`/`.venv-img`; 2,7 GB en total
(`out` 1,2 GB, `public` 201 MB, `assets` 175 MB, `node_modules` 1,1 GB). **Repositorio git INICIALIZADO Y SUBIDO A GITHUB**. `tmp_remotion/` vaciado.

Expresiones faciales del muñeco V4 (22-12-2026): `out/v4_expresiones.png` (1080x1920, composición `ExpresionesV4` en
`src/Root.tsx`, código `src/videos/variantes/ExpresionesV4.tsx`): 4 bustos de frente (TRISTE, CONCENTRADO, ALEGRE,
CELEBRACIÓN) + fila de los mismos a tres cuartos. La API es `buildV4(expr)` en `v4RealIntermedia.ts` con
`Expr = "triste" | "concentrado" | "alegre" | "celebracion"` (`EXPRS`, `BROWS`); el valor por defecto `"alegre"` reproduce
exactamente el V4 anterior (comprobado: el still f40 de `PruebaB1` sale idéntico byte a byte tras el cambio). Solo cambian
ojos/párpados, cejas (tabla `BROWS`: 3 puntos + radio, con el espejo del lado izquierdo), nariz igual y boca; el resto del
cuerpo, pelo y ropa no se tocan. TRISTE: cejas con el interior alzado y el exterior caído, párpado a 0,86 (mirada baja
gy −0,007), gota de lágrima azul `#bfe3f7` con brillo en el pico exterior-inferior de cada ojo, boca cerrada con comisuras
caídas (tubo en ∩) + labio inferior de puchero pegado a la cara. CONCENTRADO: cejas bajas y fruncidas hacia dentro con dos
arrugas cortas `#d39d7c` entre ellas, párpado a 0,52, boca apretada recta con labio fino. ALEGRE: el V4 aprobado (ojos
abiertos, brillos, cejas arqueadas asimétricas, sonrisa abierta con dientes). CELEBRACIÓN: párpado en piel casi plano +
arco de pestañas ∩ `#2b1d22` (ojos cerrados), cejas muy alzadas, boca grande abierta: hueco `#4a1f20`, lengua `#c9585c`,
dientes arriba y abajo, labios estirados. En las expresiones abiertas el globo ocular se achica desde arriba
(`op`: párpado baja desde arriba, iris/pupila/brillos escalan con k = 0,55 + 0,45·op). Coste de generación: $0 (código
puro, sin IA). Revisión Gemini ronda 1: 7,5/10 (boca del triste con efecto hocico en 3/4, triste y concentrado poco
distintos, párpados de celebración algo flotantes, lágrima poco visible) → corregido (boca pegada a la cara, cejas más
bajas con arrugas, lágrima como gota azul, párpado plano). Ronda 2 (tras las correcciones): 9/10, "ningún fallo grave"; las cuatro expresiones se reconocen sin leer el rótulo y
triste/concentrado se distinguen con nitidez (solo un detalle menor de estilo: la ceja lejana del concentrado en 3/4 algo
rígida). `tmp_remotion/` vaciado. Pendiente de aprobación del usuario.

Prueba de la OPCIÓN B (muñecos 3D V4 en escenario 3D, B1 por código vs B2 con Mixamo) COMPLETADA (22-12-2026), PENDIENTE DE
APROBACIÓN. Vídeos 1080x1920, 30 fps, 240 f (8 s), h264 yuv420p CRF 16: `out/prueba_B1.mp4` (6,0 MB), `out/prueba_B2.mp4`
(5,4 MB) y `out/comparativa_B1_B2.mp4` (3,5 MB; B1 izquierda, B2 derecha, 522x928 cada uno sobre panel oscuro con rótulos
generado con PIL en `out/prueba_B3D_test/overlay_cmp.png`). Código en `src/videos/pruebaB3D/` (composiciones `PruebaB1` y
`PruebaB2` en `src/Root.tsx`): `timeline.ts` (constantes y guion de cámara/balón), `scene.ts` (clase Field: campo de tierra
con líneas de tiza, casas/iglesia/árboles/colinas, cielo de atardecer en shader, sol, niebla, portería con red rejilla y
ondulación, balón, sombras de contacto), `animB1.ts`, `animB2.ts`, `PruebaB3D.tsx`. Copias para Remotion: `public/mixamo/`
(correr/chutar/celebrar.fbx de `assets/mixamo/animaciones/`) y `public/prueba_B3D/04_chute_lateral.png`. Escena y guion
idénticos en las dos versiones: 0-3 s (f 0-89) carrera de perfil con cámara lateral que sigue al jugador; 3-5 s (f 90-149)
chute en tres cuartos (impacto en f=133); 5-6 s (f 150-179) viñeta estática `04_chute_lateral.png` con destello blanco de
2 fotogramas a la entrada (150-151) y a la salida (178-179) — comprobado por píxeles: únicos fotogramas con YAVG>245
[150,151,178,179] en ambos vídeos; 6-8 s balón entrando en la red en f=183 (cámara junto a la portería, sin muñeco, f
180-198) y celebración f 199-239. Balón igual en las dos: bota por delante al correr (x = corredor + 0,64), parado hasta
f=133, parábola hasta la red en (20,02, 1,88, 1,5) y rebote/rodadura. B1 (`animB1.ts`, 20 canales en grados, tablas
hermite): ciclo de carrera de 19 fases (contacto/impulso/vuelo, φ=0 contacto izquierdo, pelvis con doble rebote, tronco
inclinado), chute con tablas alrededor del contacto (preparación x=−7…−2, golpeo x=−1…0, seguimiento hasta x=16) y
celebración con brazos en V y balanceo; auto-apoyo en el suelo por la suela mínima. B2 (`animB2.ts`, FBXLoader + 
AnimationMixer): 3 FBX (54 MB cada uno) cargados con `fetch` + `delayRender`; 6 SkinnedMeshes ocultas; `run.scale =
K_SCALE*0.01` porque FBXLoader da los huesos en cm; se captura la matriz mundo en reposo (T-pose) de los 65 huesos y cada
pieza V4 se cuelga con `holder.matrix = (parte 3x3 de la matriz mundo en reposo del hueso)⁻¹ · T(c) · R(W)` con
`matrixAutoUpdate=false` → la pieza pivota en el origen de su hueso (clave: usar la posición de la pieza como traslación
dejaba una palanca de ~0,2 m en hombros y ~0,5 m en codos y descolocaba los brazos); W = identidad para tronco/cabeza,
`basisLimb` para extremidades (−Y de la pieza hacia el hueso hijo) y `basisFoot` para pies; c=(0,−0,03,0) en spine para que
el torso solape el pantalón; YOFF −0,040 para que las suelas toquen el suelo; clips: correr en bucle t=f/30 con el contenedor
avanzando a 5 m/s, chutar con root motion (contenedor fijo en P0), celebrar desde t=(f−199+10)/30. Cámara: plano 1
[a.x+0.85, 1,12, a.z−4,3] fov 42; plano 2 [a.x+4.4, 1,36, a.z−3,0]; plano 3 [15,9, 1,52, −3,05] mirando a [20,75, 1,32,
1,3]; plano 4 [11,95, 1,26, −3,5]→[11,65, 1,41, −3,2] (t en s). Revisión Gemini (flash-lite): B1 ronda 1 7,5/10 (cumple
los 4 planos, fases de carrera claras, balón en la red creíble; fallos menores: impacto del chute algo brusco, viñeta
brusca [intencionado], leve sliding del pie de apoyo). B2 ronda 1 6,5/10 (penalizó el corte de perfil a tres cuartos, que
es el corte de plano pedido, y que el vídeo acabe a los 8 s) → ronda 2 explicando lo intencionado: 8,5/10 (pie atraviesa
levemente el balón en el impacto, leve sliding; sin piezas despegadas ni fotogramas negros). YAVG mín 104,7 (B1) y 103,8
(B2). `tmp_remotion/` vaciado. Coste de generación: $0 (sin imágenes de IA; los FBX de Mixamo ya estaban en assets; solo
llamadas de texto a gemini-flash-lite, céntimos). Revisión Gemini de `comparativa_B1_B2.mp4`: 9/10 (el primer intento
dio 503; al reintentar: composición, rótulos y sincronía bien; único reparo: en el golpeo la pose difiere algo entre
versiones, lógico por ser animaciones distintas). Pendiente de aprobación del usuario.

Versiones mejoradas V4 y V5 del muñeco 3D (22-12-2026): `out/variantes_muneco_plus.png` (1080x1920, composición
`VariantesMunecoPlus` en `src/Root.tsx`; `VariantesMuneco.tsx` parametrizado con `Sheet`/`SHEET_3`/`SHEET_PLUS`). Dos filas
frente+perfil: V4 `v4RealIntermedia.ts` (base V2, ~4,6 cabezas) y V5 `v5RealIndie.ts` (base V3, ~6,8 cabezas). Cambios
sobre V2/V3: articulaciones integradas (sin bolas: muslo/espinilla y brazo/antebrazo se solapan; manga nace del tronco),
pelo rubio con `hairShell` (casquete recortado por línea de pelo proyectada, sin dientes de sierra) + volumen peinado de
lado + flequillo barrido + patillas, cara más expresiva (ojos con dos brillos, cejas arqueadas asimétricas, sonrisa abierta
con dientes y labios, nariz con punta), pantalón corto largo hasta casi la rodilla, banda de la media tipo vuelta. En el
perfil de la hoja los tobillos pierden el giro hacia fuera (pies paralelos, una zapatilla oculta a la otra). Geometría: V4
19 ms (incluye calentamiento), V5 9,0 ms; `render still` ~2,2 s con bundle en caché. Gemini ronda 1 6,5/10 (zapatillas
cruzadas en perfil V5, pestañas, cuello, flequillo flotante) → corregido; ronda 2 8,5/10. Coste de generación: $0 en las
cinco variantes (V1–V5, código puro sin IA; solo la revisión con gemini-flash-lite). Pendiente de aprobación del usuario.

Variantes del muñeco 3D del protagonista – hoja APROBABLE (22-12-2026): `out/variantes_muneco.png` (1080x1920, still de la
composición `VariantesMuneco` en `src/Root.tsx`; código en `src/videos/variantes/`: `rig.ts` helpers, `v1Juguete.ts`
`v2Intermedia.ts`, `v3Indie.ts`, `VariantesMuneco.tsx`). Three.js dentro de Remotion, sin IA, nada animado. Tres filas con
frente y perfil: V1 JUGUETE (~2,8 cabezas, plástico satinado, articulaciones de bola a la vista en hombros/codos/rodillas);
V2 INTERMEDIA (~4,4 cabezas, torso con forma, cejas/nariz/orejas, codo y rodilla de bola); V3 ESTILIZADA · INDIE (~6,8
cabezas, hombros, cintura y piernas con forma, pelo con flequillo y nuca). Todas con jerarquía de joints: pelvis → cadera →
rodilla → tobillo; pelvis → columna → hombro → codo → muñeca; columna → cuello → cabeza. Geometría generada en 9,3 / 9,4 /
10 ms por variante (mostrado en la hoja; `render still` ~2,2 s con bundle en caché). `loftY` normaliza las secciones a y
creciente (si no, las caras salen invertidas y la ropa "atraviesa" la piel). Revisión Gemini de la hoja: 7,5/10 (fallos
señalados de estilo/rigidez propios del diseño y T-pose de reposo; nada de geometría rota). Pendiente de aprobación del usuario.

Escena de ojeadores rehecha – FASE 2 (capas 2.5D + clips de prueba) COMPLETADA (21-12-2026), A LA ESPERA DE APROBACIÓN.
Vídeo `out/fase2_capas.mp4` (12,7 s, 381 f, 1080x1920, 30 fps, h264 yuv420p, 9,95 MB): 5 clips (p1 2,5 s figure8_loop;
p2 2,6 s push_in; p3 2,6 s dolly_zoom; p4 2,4 s dolly_zoom; p5 2,6 s push_in con balón volando a la red) unidos con
cortes secos (f 75, 153, 231, 303). Capas en `out/fase2_25d/tasks/pX/layers/` (L1 fondo opaco + L2/L3 RGBA), configs
`scene_config.json`, QA `qa/qa_recomp.jpg` y `qa/qa_video_keyframes.png`, prompts en `out/fase2_25d/prompts.md` y
`scripts/prompts_fase2/`. Método (skill banana3-25d-parallax adaptada a OpenRouter): como OpenRouter no da alfa, los
personajes/balón se piden sobre verde croma y se recortan con `scripts/capas_fase2.py` (clave de croma de recortar_C.py +
alineado por bordes con la original; los 7 recortes salieron a escala 1,0 y desplazamiento 0); los fondos son placas
editadas de la original. 12 llamadas de imagen (máx. 14), coste real $0,6685 (`out/fase2_25d/log.json`). Capas: p1 fondo+chico;
p2 fondo (grada VACÍA, sin ojeadores)+jugador+balón; p3 fondo+dos ojeadores; p4 fondo+jugador+balón; p5 fondo (red continua
sin balón)+balón (capa aparte con motion.flight: empieza 2,3x en primer plano en (0,40, 0,82) y llega a la red en
(0,691, 0,4735)). Render con `render_25d_parallax.py` de la skill (openCV instalado en `.venv-img` con uv). Ronda 1: con
pan_drift en p3 y p4 se cortaban el dedo del ojeador 2 y el balón en el borde → se pasó p3/p4 a dolly_zoom bloqueando al
sujeto (base_zoom 1,008). Ronda 2: p1 a figure8_loop, dolly zoom más suaves, balón inicial 2,3x más centrado. Revisión
Gemini ronda 1: 4/10 (penalizaba lo intencionado/pedido); ronda 2 explicando lo intencionado: 7,5/10. Comprobado por
píxeles en los 381 fotogramas: 0 px de borde casi negros y 0 px verdosos (los "halos verdes" y "esquina negra" que cita
Gemini no aparecen en los píxeles). `tmp_remotion/` vacío (no hizo falta). FASE 3 (ciclo de carrera de 6 poses cada 3 f)
NO empezada; pendiente de aprobación.

Escena de ojeadores rehecha – FASE 1 (storyboard v2) generada (21-12-2026), A LA ESPERA DE APROBACIÓN DEL USUARIO.
5 ilustraciones 1530x2720 (9:16) en `out/storyboard_v2/` (prompts en `scripts/prompts_storyboard_v2/`, registro y coste en
`out/storyboard_v2/log.json`): `01_closeup_determinacion.png`, `02_general_corriendo.png`, `03_ojeadores_grada.png`,
`04_chute_lateral.png`, `05_balon_en_red.png`. Modelo `google/gemini-nano-banana-3`, referencia `out/hoja_novela_grafica.png`
(el usuario la citó como out/prueba_C_img/, pero está en out/). Coste real total $0,2865 (~$0,057/imagen); cap de 5 imágenes
agotado. Revisión Gemini (flash-lite): plano 1 8/10; planos 2 y 3 6/10; planos 4 y 5 6/10. Fallos reales: en el 2 los dos
ojeadores salen DE PIE en la grada (deberían no salir o estar sentados) y el balón va algo despegado del pie; en el 3 dedos
de la mano del bolígrafo y del índice algo rígidos; en el 4 vista de tres cuartos más que de perfil y hueco entre bota y
balón (ya golpeado, con estela); en el 5 guante del portero raro y trazos confusos en el primer plano. No se hizo ronda 2
por el límite de 5 imágenes; pendiente decisión del usuario. FASE 2 (capas con banana3-25d-parallax vía OpenRouter) y
FASE 3 (ciclo de carrera de 6 poses cada 3 f) NO empezadas; nada animado.

Prueba de estilo C "motion comic 2.5D" completada (21-12-2026): `out/prueba_C_motioncomic.mp4` (15 s, 450 f, 1080x1920,
30 fps, h264 CRF 16 + AAC estéreo, 29,1 MB). Ilustraciones de novela gráfica generadas con OpenRouter
`google/gemini-nano-banana-3` (12 imágenes, coste real $0,6748 en total, ~$0,056/imagen; registro en
`out/prueba_C_img/log.json`, script `scripts/gen_imagenes_C.py`, prompts en `scripts/prompts_C/`): hoja de personajes
`out/hoja_novela_grafica.png` (TÚ rubio 16 años camiseta blanca ribetes granate + pantalón azul + medias blancas;
ojeador 1 canoso con bigote, cazadora oliva, libreta y bolígrafo; ojeador 2 gorra plana tweed, abrigo azul con botones,
bufanda clara) usada como referencia en todas las demás; fondos vacíos `02_fondo_campo`, `03b_fondo_grada` (el primer
intento `03_fondo_grada` salió con los personajes dentro y se rehízo sin referencia); poses sobre verde croma
`04_pose_corriendo`, `05_pose_chutando`, `06_pose_ojeador1`, `07_pose_ojeador2_senala`, `08_pose_ojeador2_neutro`;
viñetas `09_vineta_regate`, `10_vineta_chute`; `11_closeup_cara`. Recorte por croma a PNG transparentes con
`scripts/recortar_C.py` (venv `.venv-img` con pillow+numpy) -> `public/prueba_C/`; el balón (`balon.png`) se extrajo como
componente conexo de `05_pose_chutando` (por eso no hay imagen propia de balón). Montaje: composición `MotionComic`
(`src/videos/motionComic/MotionComic.tsx` + `timeline.ts`), three.js dentro de Remotion con capas planas a distintas
profundidades (parallax real: travelling lateral en el campo, dolly-in en la grada), polvo dorado en 3 profundidades
(THREE.Points), sombras de contacto bajo los ojeadores, fuga de luz, viñeta y grano; secuencia: gancho 0-2 s (primer plano
con acercamiento), campo 2-6,5 s, grada 6,5-9,5 s (el ojeador 2 pasa de neutro a señalar en f=237 con pop), viñetas
9,5-11,6 s con zoom lento, líneas de velocidad que hierven cada 2 f, trama de puntos Ben-Day y destellos blancos de
EXACTAMENTE 2 fotogramas (285-286, 315-316 y 347-348; el mismo destello cierra la viñeta 1 y abre la 2; comprobado por
píxeles en el MP4), gol 11,6-13,3 s (figura chutando + balón en parábola por detrás/delante de su cabeza hasta la red en
383 con ondas), corte a la grada 13,3-15 s (ojeador 1 escribiendo con temblor de mano y manecillas de tinta). Sonido
sintetizado con `scripts/sfx_C.py` -> `public/prueba_C/sfx.wav` (3 golpes en los destellos, chute en 357, red en 383,
golpe suave en 237, whooshes y viento). OJO: las texturas deben cargarse ya decodificadas (las <img> precargadas por
`AssetGate` + `new THREE.Texture(img)`); con TextureLoader asíncrono los planos salían en blanco en los stills. Revisión
Gemini del vídeo subido: ronda 1 6/10 (destello entre viñetas de 4 fotogramas, recortes estáticos sin sombra, escritura
rígida, artefacto de IA en la pierna del defensa de la viñeta); ronda 2 tras destellos de 2 f, sombras de contacto,
microanimación de escritura y manecillas: 8,2/10 (quedan como fallos menores que los destellos se sienten bruscos —es
intencionado— y que la escritura sigue algo rígida, y el artefacto del defensa de la viñeta, que está en la imagen de IA
y no se puede corregir sin gastar más imágenes). `tmp_remotion/` vacío (bundles borrados). Las 12 imágenes permitidas
están agotadas.

Simulación "final de la Champions" – VERSIÓN CORREGIDA (21-12-2026, 18:10): `out/sim_final.mp4` (15 s, 450 f, 1080x1920,
30 fps, h264 CRF 16, 18,2 MB, YAVG mín 88 media 99), composición `SimFinal` (`src/videos/simFinal/`, motor cartoon-3d-short).
Cambios pedidos por el usuario (5 puntos) ya aplicados:
1) Proporciones atléticas en `simFinal/toonV2.ts`: bloque `BUILDS` (`BuildB`: hw/tot/sh/chest/waist/hip; teen 132/790, athletic
138/812/130/122/84/90, adult 136/800, stout 142/785), tronco en V, pantalón corto ajustado (`legW=41`, `sHemY=crotchY+0.115*legH`),
brazos largos (muñeca en shoulderY+30+armLen ≈ medio muslo), piernas largas con muslo/gemelo, cabeza más pequeña, hombros
redondeados y manos tipo manopla. Hoja de aprobación: `out/sim_cast.png` (composición `SimCast` en `src/components/SimCast.tsx`).
2) 6 planos (constantes en `story.ts`): S1 0-66 GANCHO primer plano de la cara del hermano mirándote (cámara a 1,5 m, fov 30→27,
DOF cInf 13, ceja/pupila al centro; el rig lleva `look:0`); S2 66-126 plano aéreo corto en grúa hasta el círculo central; S3
126-234 DUELO LATERAL desde la banda (cámara z≈8,3, los dos de frente escalonados en x: tú a la izquierda, él a la derecha; él
entra con el balón, amaga a la derecha (tilt +14), tú picas y te desequilibras a la derecha (tilt hasta 62°, pivotX 22), él toca
el balón a la izquierda y arranca a la izquierda pasando por detrás (z=-0,65), la cámara hace paneo a la izquierda siguiéndole
con el balón; `broX3`, `youX3`, `broTilt3`, `broPhase3`, `ball3`); S4 234-274 cámara retrocediendo delante de él, planta y chuta
(kickF 249, strikeF 256) y el balón pasa junto a la cámara (~f271); S5 274-352 cámara A UN LADO DE LA PORTERÍA desde el césped
(pos 42,8→43,1 / 1,5→1,44 / -5,0→-4,3; look 50,05,1,42,1,3; fov 44→41): la red queda solo detrás de la línea de gol, el balón
entra por la escuadra lejana en f=290 (`ballNet`) y el portero (rig adult, amarillo) se lanza; S6 352-450 celebración con el
puño en alto y TÚ visible detrás levantándote del césped (P6.youX 44,9, z 3,9; tablas de tilt/lift/stepX/brazos de 58° a 4°,
expr dazed→stern). Publicidad LED (`adTex` en `build.ts`, 2048x128, 2 paneles lógicos de 420x100 para que el texto no se
aplaste): "MODO CARRERA" (azul/oro) y "COPA DE EUROPA" (grana), legibles también en el plano del gol.
Fallo corregido en el rig: `eyeV2` y la barba pintaban con `g.arc`/gradientes/`clip` sin la rotación de `Pen.rot`, así que
con tilt/headTilt/bob los iris se desplazaban (ojos blancos en el primer plano); se añadió `applyRot(p)` tras el `clip`.
Otros ajustes: `tierK` limitado a 3,2 (tarjetas de hasta 4480x3200 en el primer plano), `broPhase3` admite fase negativa (corre
hacia la izquierda), polvo solo en las pisadas de la carrera. Kits genéricos sin escudos: `KIT_BARCA` (azul/rayas grana),
`KIT_MADRID` (blanco/oro), `KIT_GK` (amarillo). Revisión Gemini del vídeo final (ronda 1, gemini-flash-lite-latest): 7/10.
Punto 2 gancho CUMPLE, 3 regate CUMPLE, 5 visible tras caer CUMPLE; 4 PARCIAL (la red queda detrás del balón al entrar en
el 00:09); 1 NO CUMPLE según Gemini (cabezas estilo cartoon grandes, "chibi") aunque la hoja de personajes con estas
proporciones fue aprobada por el usuario y en los planos de acción la figura mide ~5 cabezas con pelo. No se hizo ronda 2
(nota ≥7). `tmp_remotion` limpio. Nota: `simFinal/toonV2.ts` parte de la v3 + proporciones atléticas + arreglo de ojos; la
hoja v4 de `pruebaC/toonV2.ts` (cuello/bufanda/ojeadores) no se portó (los ojeadores no salen en este vídeo).

Estilo de personajes v4 – hoja de personajes APROBADA (21-12-2026): `out/hoja_personajes.png` (1080x1920, still de la
composición `HojaPersonajes` en src/Root.tsx; `src/videos/pruebaC/toonV2.ts`). Reglas guardadas en BIBLIA.md, sección
13 "Estilo de personajes" (usar SIEMPRE estos personajes en los vídeos). Cambios de la v4 sobre la v3: hombros redondeados
(puntos del tronco: cuello -> trapecio en pendiente -> deltoides redondeado con máximo en shoulderY+62 -> axila -> cintura;
las mangas de chupa/sudadera se dibujan ANTES del tronco para que el hombro las tape sin costura y su tope empieza bajo
e interior al hombro para que no asome ningún bulto), tronco en V (teen 134/128/94/102, athletic 166/154/104/108 con
torso 200 y pierna 1,06: tu hermano es más alto y de hombros más anchos que tú), brazos hasta medio muslo (codo en
shoulderY+42+136*arm, muñeca en +42+272*arm), manos tipo manopla simple con pulgar (función `hand` reescrita), mandíbula
de tu hermano más marcada (`jaw: 3.0`), barba de pocos días (sombra + puntitos), mismos ojos azules (`EYE_BLUE #4f74c4`) y
misma nariz y sonrisa que tú; franja dorada de la chupa curvada; ojeador 1 con libreta rectangular de esquinas redondeadas
en la mano derecha y bolígrafo curvado en la izquierda levantada (`notebook: true` dobla el codo izquierdo), piernas algo
más largas (adult leg 1,035) y zapatos mayores; ojeador 2 con bufanda de rayas granate/crema cruzada en X al cuello, nudo
y extremo colgante con flecos (`scarf`, `scarfStripe`), hombro del brazo que señala algo elevado. Revisión Gemini de la
hoja: ronda 1 7,5/10 (hombros cuadrados del hermano [grave], nariz distinta, bufanda poco clara, libreta angulosa, manos
planas); ronda 2 tras redondear hombros, cruzar la bufanda, redondear la libreta y abultar manoplas: 7,5/10 (pendientes
menores ya corregidos sin nueva ronda: franja curvada, piernas/pies del ojeador 1, hombro inclinado del ojeador 2).
Pendiente: `src/videos/simFinal/toonV2.ts` es una copia animada con la versión anterior; portar la v4 al portar los
personajes animados. `pruebaC/toon.ts` (v1) sigue siendo el de PruebaC.

Prueba de estilo C completada (21-12-2026): `out/prueba_C.mp4` (15 s, 1080x1920, 30 fps, 450 frames, h264 CRF 16), hecha con la skill
cartoon-3d-short (personajes 2D planos con contorno tinta dentro de un mundo 3D pintado, three.js + Remotion, cadena de post
tinta -> DOF -> bloom -> tone map -> grade). Código en `src/videos/pruebaC/` (composición `PruebaC` en `src/Root.tsx`): `story.ts`
(4 planos: travelling lateral del chico corriendo 0-4 s, plano bajo del balón 4-8 s, disolvencia y dolly-in a la grada con los
ojeadores 8-12 s, primer plano corriendo 12-15 s), `world.ts` (campo de tierra con líneas de tiza pintadas, gradas de hormigón,
pueblo con casas/iglesia/árboles, colinas, torre de focos, balón), `cast.ts` + `toon.ts` (chico de 16 años con kit blanco y
pantalón azul, ciclo de carrera nuevo, dos ojeadores sentados: uno con libreta y bolígrafo que escribe, otro que señala y habla;
polvo en las pisadas), `build.ts` (texturas pintadas). Los módulos ink/lensblur/grade/shade/lights/cardshade se copiaron de la
plantilla de la skill; se instalaron `postprocessing` y `@react-three/postprocessing` en package.json. Revisión Gemini (vídeo subido):
ronda 1 7,5/10; ronda 2 tras añadir disolvencia a la grada, balón menos flotante y zancada variable: 7,5/10. Fallos que quedan:
rebotes raros del balón en el plano bajo, disolvencia a la grada aún algo brusca, sombras muy azuladas, reacciones de los
ojeadores algo robóticas. TEMP/TMP/REMOTION_TMP se fijaron en `tmp_remotion/` y quedó vacío (sin carpetas remotion-webpack-bundle).
Todavía sin sonido ni subtítulos (es solo la prueba de estilo). Stills de prueba en `out/prueba_C_test/`.

Fase 1b completada (rehecha con look deportivo-juvenil). Leo recreado en T-pose (leo.blend) con los nuevos assets:
pelo `short02` castaño, camiseta azul con emblema + vaqueros (`male_casualsuit04`) y zapatillas
`shoes05` blancas; edad macro 0.47, piel GAMEENGINE con tinte cálido, ojos con textura `materials/brown.mhmat`
(el material procedural de ojos falla en Blender 5.3). Render con AgX, luces suaves y cámara apuntando a un vacío
a 0.92 m (encuadre de cuerpo entero). Se probaron las camisetas de `shirts01` (`elvs_crude_t-shirt_male` y
`toigo_basic_tucked_t-shirt`): quedan cortas o con borde dentado sobre el pantalón, así que se usa la camiseta del
conjunto `male_casualsuit04`. Gemini puntuó 6/10 en frente y 5/10 en tres cuartos con este outfit (6.5/10 con el polo): los fallos
restantes (rigidez de la T-pose, manos mecánicas, ropa plástica, rostro algo joven) son propios de los assets MPFB y
de la T-pose obligatoria para Mixamo. Paquetes MPFB instalados: los 10 principales + hair01 + system_hair_materials01
(faltan opcionales pants03, shoes02, shirts03). Listo para iniciar la Fase 1c (Mixamo).
Inventario de capacidades y herramientas en CAPACIDADES.md (20-12-2026).

Prueba de estilo A completada (21-12-2026): `out/prueba_A.mp4` (10 s, 1080x1920, 30 fps, EEVEE).
- Personajes nuevos: `scripts/crear_ojeadores.py` -> `assets/personajes/ojeador1.blend` (chaqueta `male_casualsuit05` + zapatillas `shoes05`, pelo `short04`, lleva libreta y bolígrafo) y `ojeador2.blend` (traje `male_elegantsuit01` + `shoes04`, pelo `short01`). Nota: los rigs MPFB salen en A-pose (brazos ~50° bajo la horizontal), no en T-pose.
- Escena: `scripts/escena_prueba_a.py` (campo de tierra con líneas de cal desgastadas, círculo central, grada de 4 filas con murete y torres de focos, pueblo/iglesia/árboles/colinas al fondo, cielo de atardecer procedural con halo y disco solar). 3 planos: general con Leo y balón (20 mm), dos ojeadores sentados en la grada a contraluz (85 mm), primer plano de Leo (85 mm, DoF f/2.2). Poses y animación sutil por rotación de huesos Mixamo por script (aún sin clips de Mixamo). Modos: `-- stills [pct] [samples]` y `-- anim [samples] [start end]`; frames PNG en `out/frames_A` y montaje con ffmpeg (CRF 17).
- Revisión Gemini: ronda 1 7,5/10 (pies del ojeador del traje atravesaban el banco); corregido subiendo el asiento y re-renderizado: ronda 2 8,5/10. Fallos menores restantes: gesto de señalar algo cíclico, salto de luz en el corte al primer plano, artefactos de sombreado en cuello/hombros de MPFB. Render ~2 s/fotograma a 20 muestras.

Prueba de estilo B completada (20-12-2026): versión 2D ilustrada con IA + Remotion, escena del campo de tierra al
atardecer. 4 imágenes generadas con OpenRouter `google/gemini-nano-banana-3` (coste real $0,2238 en total, ~$0,056 por
imagen, 1680 tokens de imagen a $0,00003): hoja de personaje (`out/prueba_B_img/01_hoja_personaje.png`) usada como
referencia en los 3 planos (`02_plano_general`, `03_ojeadores`, `04_primer_plano`; 1530x2720, 9:16). Script
`scripts/gen_imagenes_B.py` (prompts en `scripts/prompts_B/`, registro de costes en `out/prueba_B_img/log.json`).
Personaje: chico español de 16 años, pelo castaño despeinado, camiseta blanca con ribetes granate, pantalón azul marino.
Montaje: composición Remotion `PruebaB` (`src/components/PruebaB.tsx`, imágenes en `public/prueba_B/`) con zoom/pan
lento, transiciones de empuje con blur, polvo dorado en dos capas (parallax), fuga de luz, viñeta y grano ->
`out/prueba_B.mp4` (10 s, 1080x1920, 30 fps, 300 frames, h264). Revisión Gemini del vídeo subido: 7,5/10 (la primera
revisión con hoja de contacto se descartó porque el modelo leyó mal los fotogramas). Fallos señalados: piernas algo
delgadas y bota izquierda rara en el plano general, ojeadores algo más realistas que el resto, mano del bolígrafo rígida,
transición al primer plano algo brusca y ligeras variaciones de rasgos entre planos. Quedan 4 de las 8 imágenes
disponibles sin usar.

## Biblia del proyecto

Antes de escribir guiones o episodios, lee SIEMPRE BIBLIA.md (historia, personajes, reglas del juego y estilo).
Importante: el protagonista no tiene nombre (siempre "tú") y el hermano tampoco (siempre "tu hermano").
