# Formato de guion (fase 4)

Un guion es un JSON que el motor (`scripts/motor_guion.py`) convierte en vídeo sin intervención.
Plantilla con valores reales: `guiones/plantilla.json`. Ejemplo completo: `guiones/prueba_formato.json`.

## Uso

```bash
python3 scripts/motor_guion.py guiones/prueba_formato.json out/prueba_formato.mp4
```

El motor **valida primero** el guion contra los recursos reales (escenarios, reparto, biblioteca de
animaciones, cámaras, música, efectos y viñetas). Si algo no existe, imprime los errores y **no genera nada**.
Si es válido: genera la voz de cada plano con `scripts/generar_voz.py` (caché por texto en
`assets/audio/`), copia los audios a `public/audio/motor/`, renderiza la composición `MotorGuion`
(1080x1920, 30 fps), pasa `scripts/verificar_render.py` y crea `previews/<nombre>_preview.mp4`
(540x960, <5 MB) y `previews/<nombre>_sheet.jpg` (1 fotograma cada 0,5 s, ≤2 MB).

## Campos

### Datos generales

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `formato` | texto | no | `"reel-carrera-guion/1"` |
| `titulo` | texto | sí | Título interno del episodio |
| `duracion_objetivo` | número (s) | sí | Duración total prevista; el motor avisa si la suma de planos se aleja más de 0,5 s |
| `voz` | ruta | sí | Por defecto `"config/voz.json"` (única voz disponible) |
| `gancho` | objeto | sí | `que_se_ve` y `que_se_dice`: lo que se ve y se oye en los 2 primeros segundos |
| `musica` | texto | sí | Solo `"musica_tension"` (`public/audio/musica_tension.wav`, en bucle, con ducking bajo la voz) |
| `planos` | lista | sí | Uno o más planos (ver abajo) |
| `decision` | objeto o `null` | no | `{ "A": "texto", "B": "texto" }`. En esta fase solo se guarda; no se renderiza |

### Cada plano

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `duracion` | número (s) | sí | Duración del plano (en fotogramas: `round(duracion * 30)`) |
| `escenario` | objeto | sí | `{ "nombre", "hora", "publico" }` (ver valores válidos) |
| `camara` | texto | sí | Lista cerrada: `"fijo"`, `"travelling lateral"`, `"acercamiento"`, `"seguimiento"`, `"giro alrededor"` |
| `camara_parametros` | objeto | no | `distancia` (travelling lateral, m; por defecto 2.5), `zoom` (acercamiento, por defecto 1.25), `barrido` (giro alrededor, rad; por defecto 0.7) |
| `encuadre` | objeto | no | Cámara base: `{ "posicion": [x,y,z], "objetivo": [x,y,z], "fov": 42 }`. Si falta, se usa el encuadre por defecto del escenario |
| `personajes` | lista | sí (puede ser vacía) | Personajes del reparto colocados en la escena (ver abajo) |
| `narrador` | texto | no | Lo que locuta el narrador en este plano; los subtítulos palabra a palabra se sincronizan con la voz |
| `sfx` | lista | no | `[{ "nombre": "chute" | "red" | "destello", "en": 0.0, "volumen": 0.55 }]`; `en` = segundos desde el inicio del plano |
| `vineta` | ruta o `null` | no | Si no es `null`, el plano es una viñeta de cómic estática: ruta dentro de `public/` (p. ej. `"prueba_B3D/05_vineta_chute_comic.png"`). Lleva un zoom lento y destellos blancos al entrar/salir |

### Personaje dentro de un plano

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | texto | sí | Uno de `assets/reparto/*.json`: `tu`, `hermano_madrid`, `hermano_calle`, `ojeador1`, `ojeador2`, `madre`, `padre`, `entrenador`, `portero`, `rival` |
| `posicion` | `[x,y,z]` | sí | Posición en metros en el escenario (suelo = y 0) |
| `yaw` | número (rad) | no | Giro vertical; `0` = de cara a la cámara del encuadre (hacia −z) |
| `animacion` | texto | sí | Clip de `assets/mixamo/biblioteca.json` (sin notas). Si es un clip de sentado, usar `asiento` |
| `expresion` | texto | no | `alegre`, `neutral`, `concentrado`, `preocupacion`, `sorpresa`, `enfado`, `triste`, `celebracion`, `ambicion`, `ilusion`, `chuleria` |
| `asiento` | número (m) | sí en clips de sentado | Altura de la superficie del asiento (p. ej. grada fila 0 = 0.42, fila 1 = 0.84, sofá = 0.44) |
| `hasta` | `[x,y,z]` | no | Si existe, el personaje se desplaza linealmente de `posicion` a `hasta` durante el plano |

## Valores válidos (se comprueban antes de renderizar)

- **Escenarios**: `CampoPueblo`, `GradaPueblo`, `CasaFamiliar`, `Vestuario`, `EstadioGrande`.
  `hora`: `atardecer` o `noche`. `publico`: `true` o `false` (en interiores no tiene efecto).
- **Cámaras**: `fijo`, `travelling lateral`, `acercamiento`, `seguimiento`, `giro alrededor`.
  `seguimiento` sigue al primer personaje de la lista (útil con `hasta`).
- **Personajes**: los JSON de `assets/reparto/`.
- **Animaciones**: las entradas con `archivo` de `assets/mixamo/biblioteca.json`. Clips de sentado:
  `sentado`, `sentado_hablar`, `sentado_hablar_2`, `sentado_hablar_2_espejo`, `sentado_aplaudir`,
  `sentado_celebrar`, `sentado_gritar` (requieren `asiento`).
- **Música**: `musica_tension`.
- **Efectos**: `chute` (0.55), `red` (0.80), `destello` (0.35) — volumen por defecto entre paréntesis.
- **Viñetas**: archivos existentes en `public/`.

## Encuadres por defecto

| Escenario | posicion | objetivo | fov |
|---|---|---|---|
| CampoPueblo | `[14.5, 2.4, -13]` | `[19, 1.2, 1]` | 46 |
| GradaPueblo | `[0.35, 1.85, 9.6]` | `[-0.1, 1.15, 15.9]` | 42 |
| CasaFamiliar | `[1.25, 1.6, -4.55]` | `[-0.35, 1.0, 0.55]` | 45 |
| Vestuario | `[0.8, 1.5, -3.85]` | `[0.35, 1.02, 0.55]` | 46 |
| EstadioGrande | `[0.2, 1.3, -8.8]` | `[0, 3.2, 6]` | 50 |

## Reglas de guion (BIBLIA.md)

- Narración siempre en segunda persona: el protagonista es «tú», el hermano es «tu hermano», nunca tienen nombre.
- Para pruebas, mantener la narración total en 150 caracteres o menos (ahorro de ElevenLabs; el motor avisa).
- Cada plano debe tener un cambio claro (escenario, encuadre o acción) y el gancho debe funcionar en los 2 primeros segundos.

## Notas de montaje

- Subtítulos arriba, palabra activa en blanco y el resto de la frase en gris/tenue (igual que `PruebaSonido`).
- La música baja a 0.16 mientras habla el narrador y sube a 0.38 con rampa de 0.25 s al terminar.
- Los audios de voz se guardan por hash del texto en `assets/audio/motor_*.mp3` (caché; no se vuelve a gastar cuota).
