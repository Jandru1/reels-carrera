# Formato de guion (fase 4)

Un guion es un JSON que el motor (`scripts/motor_guion.py`) convierte en vídeo sin intervención.
Plantilla con valores reales: `guiones/plantilla.json`. Ejemplo completo: `guiones/prueba_formato.json`.

**El guion no lleva coordenadas.** Las posiciones, cámaras, asientos y miradas viven en
`assets/escenarios/encuadres.json` como encuadres con nombre (`Escenario.slot`), y el guion solo elige
el nombre. Así el guion es legible y los encuadres se pueden reajustar sin tocar los guiones.

## Uso

```bash
python3 scripts/motor_guion.py guiones/prueba_formato.json out/prueba_formato.mp4
```

El motor **valida primero** el guion contra los recursos reales (encuadres, escenarios, reparto,
biblioteca de animaciones, cámaras, música y efectos). Si algo no existe, imprime los errores y **no genera nada**.
Si es válido: genera la voz de cada plano con `scripts/generar_voz.py` (caché por texto en
`assets/audio/`), genera cada viñeta de cómic desde el propio 3D (ver abajo), renderiza la composición
`MotorGuion` (1080x1920, 30 fps), pasa `scripts/verificar_render.py` y crea
`previews/<nombre>_preview.mp4` (540x960, <5 MB) y `previews/<nombre>_sheet.jpg` (1 fotograma cada 0,5 s, ≤2 MB).

## Campos

### Datos generales

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `formato` | texto | no | `"reel-carrera-guion/1"` |
| `titulo` | texto | sí | Título interno del episodio |
| `duracion_objetivo` | número (s) | sí | Duración total prevista; el motor avisa si la suma de planos se aleja más de 0,5 s |
| `voz` | ruta | sí | Por defecto `"config/voz.json"` (única voz disponible) |
| `gancho` | objeto | sí | `que_se_ve` y `que_se_dice`: lo que se ve y se oye en los 2 primeros segundos |
| `musica` | texto | sí | Solo `"musica_tension"` (`public/audio/musica_tension.wav`, 8 s en bucle exacto, con percusión suave + bajo + pad y ducking bajo la voz; suena durante todo el vídeo) |
| `planos` | lista | sí | Uno o más planos (ver abajo) |
| `decision` | objeto o `null` | no | `{ "A": "texto", "B": "texto" }`. En esta fase solo se guarda; no se renderiza |

### Cada plano

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `duracion` | número (s) | sí | Duración del plano (en fotogramas: `round(duracion * 30)`) |
| `escenario` | objeto | sí en planos 3D | `{ "nombre", "hora", "publico" }` (ver valores válidos) |
| `encuadre` | texto | sí en planos 3D | Nombre `"<Escenario>.<slot>"` de `assets/escenarios/encuadres.json` (p. ej. `"GradaPueblo.ojeadores_plano_medio"`). Debe pertenecer al escenario del plano |
| `camara` | texto | sí en planos 3D | Lista cerrada: `"fijo"`, `"travelling lateral"`, `"acercamiento"`, `"seguimiento"`, `"giro alrededor"` |
| `camara_parametros` | objeto | no | `distancia` (travelling lateral, m; por defecto 2.5), `zoom` (acercamiento, por defecto 1.4; mínimo recomendado 1.4 para que se note), `barrido` (giro alrededor, rad; por defecto 0.7) |
| `personajes` | lista | sí en planos 3D (puede ser vacía) | Personajes del reparto colocados en los sitios del encuadre (ver abajo) |
| `balon` | texto o `null` | no | `"pie"` (balón pegado al pie del personaje que corre, siguiendo la animación) o `"chute"` (sale disparado en el fotograma de contacto y vuela a portería). Solo si el encuadre define esa interacción. Sin interacción → sin balón en escena (nunca hay dos balones) |
| `narrador` | texto | no | Lo que locuta el narrador en este plano; los subtítulos palabra a palabra se sincronizan con la voz |
| `sfx` | lista | no | `[{ "nombre": "chute" | "red" | "destello" | "aplauso" | "ambiente_tele", "en": 0.0, "volumen": 0.55 }]`; `en` = segundos desde el inicio del plano. Añade efectos donde haya acción (aplauso de los ojeadores, ambiente de la tele...) |
| `motivo_sin_voz` | texto | solo si el plano supera 1,5 s sin voz | Justifica un plano sin narración de más de 1,5 s (p. ej. una reacción o un aplauso). Sin este motivo, la validación rechaza el plano; también se comprueba con la duración real de la voz (silencios al principio/final del plano) |
| `vineta` | objeto o `null` | no | **Como máximo 1 viñeta por episodio, solo en el momento clave** (la validación rechaza 2 o más). Si no es `null`, el plano es una viñeta de cómic estática generada desde el 3D: `{ "tipo": "comic", "de_plano": N, "en": s }`. `de_plano` = plano 3D del mismo guion y `en` = segundo de ese plano que se convierte en viñeta. El motor renderiza ese fotograma, le aplica el estilo cómic del proyecto (`scripts/vineta_comic.py`) y no acepta rutas ni imágenes externas |

### Personaje dentro de un plano

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | texto | sí | Uno de `assets/reparto/*.json`: `tu`, `hermano_madrid`, `hermano_calle`, `ojeador1`, `ojeador2`, `madre`, `padre`, `entrenador`, `portero`, `rival`. Debe tener sitio en el encuadre elegido |
| `animacion` | texto | sí | Clip de `assets/mixamo/biblioteca.json` (sin notas) |
| `expresion` | texto | no | `alegre`, `neutral`, `concentrado`, `preocupacion`, `sorpresa`, `enfado`, `triste`, `celebracion`, `ambicion`, `ilusion`, `chuleria` |
| `mira_a` | texto | no | Hacia dónde gira cabeza y cuerpo el personaje: `"campo"`, `"tele"`, `"grada"`, `"porteria"` (puntos definidos en `miradas` del encuadre), `"camara"` (mira a la cámara) o el `nombre` de otro personaje del mismo plano (p. ej. `"ojeador1"`). Si falta, usa la orientación del sitio (`yaw`) |

No se admiten `posicion`, `yaw`, `hasta` ni `asiento` en el guion: los dan el sitio del encuadre y la
animación (los clips de sentado exigen que el sitio tenga `asiento`).

## Encuadres con nombre (`assets/escenarios/encuadres.json`)

Cada escenario tiene una lista de slots. Cada slot define cámara base (`posicion`, `objetivo`, `fov`),
`personajes` (sitios con `posicion`, `yaw` opcional, `asiento` opcional, `hasta` opcional), `miradas`
(puntos a los que se puede mirar) y `balon` opcional (`modo`, `desde`, y para `chute`: `contacto`,
`vuelo`, `objetivo`).

| Encuadre | Personajes | Miradas | Balón |
|---|---|---|---|
| `CampoPueblo.carrera_lateral` | `tu` (corre en línea recta) | — | `pie` desde `tu` |
| `CampoPueblo.porteria` | `tu` | `porteria` | `chute` desde `tu` (contacto 0.467 s, vuelo 1.1 s, objetivo dentro de la portería) |
| `GradaPueblo.tu_mirando_grada` | `tu` (de espaldas a tres cuartos, mirando a la grada) | `grada` | — |
| `GradaPueblo.ojeadores_plano_medio` | `ojeador1`, `ojeador2` | `campo` | — |
| `GradaPueblo.ojeadores_primer_plano` | `ojeador1`, `ojeador2` | `campo` | — |
| `CasaFamiliar.sofa_mirando_tele` | `padre`, `madre` | `tele` | — |
| `CasaFamiliar.tele` | — | — | — |
| `Vestuario.banco` | `tu`, `entrenador` | — | — |
| `EstadioGrande.centro_campo` | `hermano_madrid` | — | `pie` desde `hermano_madrid` |

`asiento` es la altura de la **superficie superior** del asiento (grada fila 0: 0,48 m; fila 1: 0,90 m;
cojín del sofá: 0,52 m; banco del vestuario: 0,42 m). La `posicion` del personaje sentado se coloca cerca
del borde delantero para que la cadera apoye sobre el asiento y las piernas queden por delante, sin
atravesar el mueble.

Para añadir un encuadre, edita `encuadres.json` (mismo formato) y pruébalo con un plano de prueba.

## Valores válidos (se comprueban antes de renderizar)

- **Escenarios**: `CampoPueblo`, `GradaPueblo`, `CasaFamiliar`, `Vestuario`, `EstadioGrande`.
  `hora`: `atardecer` o `noche`. `publico`: `true` o `false` (en interiores no tiene efecto).
- **Cámaras**: `fijo`, `travelling lateral`, `acercamiento`, `seguimiento`, `giro alrededor`.
  `seguimiento` sigue al primer personaje del plano manteniéndolo siempre encuadrado.
  `acercamiento` hace dolly-in y cierra el fov (`zoom` 1.4 o más se nota).
- **Personajes**: los JSON de `assets/reparto/`.
- **Animaciones**: las entradas con `archivo` de `assets/mixamo/biblioteca.json`. Clips de sentado:
  `sentado`, `sentado_hablar`, `sentado_hablar_2`, `sentado_hablar_2_espejo`, `sentado_aplaudir`,
  `sentado_celebrar`, `sentado_gritar` (requieren que el sitio del encuadre tenga `asiento`).
- **Música**: `musica_tension` (base rítmica a 90 BPM con percusión suave y bajo; bucle de 8 s sin cortes).
- **Efectos**: `chute` (0.55), `red` (0.80), `destello` (0.35), `aplauso` (0.50), `ambiente_tele` (0.45) — volumen por defecto entre paréntesis.
- **Viñetas**: como máximo 1 por episodio, solo en el momento clave; siempre generadas desde un plano 3D del propio guion (`vineta.tipo = "comic"`).
- **Ritmo**: ningún plano puede estar sin voz más de 1,5 s salvo que lleve `motivo_sin_voz`.

## Reglas de guion (BIBLIA.md + skills)

- Narración siempre en segunda persona: el protagonista es «tú», el hermano es «tu hermano», nunca tienen nombre.
- Para pruebas, mantener la narración total en 150 caracteres o menos (ahorro de ElevenLabs; el motor avisa).
- Gancho con tensión en los 2 primeros segundos; la imagen de cada plano muestra lo que dice la frase;
  cada acción tiene consecuencia visible (p. ej. chute → gol + reacción); terminar en «tú» con frase abierta.

## Notas de montaje

- Subtítulos arriba sobre una franja redonda oscura semitransparente y texto con borde oscuro, legibles sobre cualquier fondo; palabra activa en blanco y el resto de la frase en gris/tenue.
- La música suena de principio a fin del vídeo (duración total, bucle continuo): baja a 0.16 mientras habla el narrador y sube a 0.38 con rampa de 0.25 s al terminar.
- Los efectos (`aplauso`, `ambiente_tele`, etc.) se reproducen hasta 3 s desde su inicio dentro del plano.
- Los audios de voz se guardan por hash del texto en `assets/audio/motor_*.mp3` (caché; no se vuelve a gastar cuota).
- Cada render deja la viñeta en `public/motor/vineta_<salida>_<plano>.png` y el fotograma 3D original en `out/motor_vinetas/`.
