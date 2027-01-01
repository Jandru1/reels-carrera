# Formato de guion (fases 4-5)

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
Si es válido: genera la voz del resumen inicial, de la ruleta (si la lleva) y de cada plano con
`scripts/generar_voz.py` (caché por texto en `assets/audio/`), genera cada viñeta de cómic y las
miniaturas A/B de la decisión desde el propio 3D (ver abajo), renderiza la composición `MotorGuion`
(1080x1920, 30 fps), pasa `scripts/verificar_render.py` y crea `previews/<nombre>_preview.mp4`
(540x960, <5 MB) y `previews/<nombre>_sheet.jpg` (1 fotograma cada 0,5 s, ≤2 MB).

Orden del vídeo: **resumen inicial** (si hay `resultado_anterior`) → **planos 1..N** → **ruleta** (si hay
`ruleta`, justo después del plano `ruleta.despues_de_plano`, p. ej. tras el disparo) → **planos N+1..** →
**pantalla A/B** (si hay `decision`) o **pantalla de cierre** (si hay `cierre`; nunca las dos). La etiqueta
de serie (`MODO CARRERA · EP. N`, o `MODO CARRERA · PRUEBA` si `prueba` es `true`) está siempre visible
en la esquina superior izquierda. Los subtítulos se ocultan solos mientras hay otro texto en pantalla
(resumen inicial, ruleta, pantalla A/B y cierre), así que nunca se solapan.

El resultado de cada votación se registra con `scripts/registrar_voto.py` (ver «Estado de la carrera»).

## Campos

### Datos generales

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `formato` | texto | no | `"reel-carrera-guion/1"` |
| `titulo` | texto | sí | Título interno del episodio |
| `episodio` | entero ≥ 0 | no (defecto 0) | Número de episodio de la etiqueta de serie: `MODO CARRERA · EP. N` (esquina superior, discreta, todo el vídeo) |
| `prueba` | booleano | no (defecto false) | Con `true` la etiqueta de serie dice `MODO CARRERA · PRUEBA` en vez de `EP. N` (guiones de prueba, para no confundirlos con episodios reales) |
| `duracion_objetivo` | número (s) | sí | Duración total prevista (resumen inicial + ruleta + planos + pantalla A/B o cierre); el motor avisa si se aleja más de 0,5 s |
| `voz` | ruta | sí | Por defecto `"config/voz.json"` (única voz disponible) |
| `gancho` | objeto | sí | `que_se_ve` y `que_se_dice`: lo que se ve y se oye en los 2 primeros segundos |
| `musica` | texto | sí | Solo `"musica_tension"` (`public/audio/musica_tension.wav`, 8 s en bucle exacto, con percusión suave + bajo + pad y ducking bajo la voz; suena durante todo el vídeo) |
| `resultado_anterior` | texto o `null` | no | Resumen inicial: si existe, el vídeo empieza con ese texto grande **sobre el primer plano, que ya está en movimiento**, durante 1-1,5 s como máximo, locutado por el narrador. Formato obligatorio `"Ganó la A: <texto de la opción ganadora>"` (p. ej. `"Ganó la A: aceptas la prueba"`); la validación falla si falta la opción. El plano 1 no puede ser viñeta. La voz se genera más rápida y se comprime para caber en 1,46 s; si no cabe, error |
| `ruleta` | objeto o `null` | no | Ruleta animada determinista que se inserta tras el plano que decide (`despues_de_plano`). Ver «Ruleta» |
| `planos` | lista | sí | Uno o más planos (ver abajo) |
| `mejoras` | true/false | no | **En prueba**: sombras del sol proyectadas. Sin aprobar |
| `desenfoque` | true/false | no | **Elegido (02-01-2027): `true` en los episodios nuevos.** Fondo desenfocado en los planos sin balón |
| `polvo` | true/false | no | **Elegido: `true` en los episodios nuevos.** Nube de tierra al chutar en `CampoPueblo` |
| `sombra_pies` | true/false | no | **Elegido: `true` en los episodios nuevos.** Mancha suave de sombra bajo los pies y el balón |
| `borde_luz` | true/false | no | Probado y descartado (parecía plástico): no usar |
| `personajes_nuevos` | true/false | no | **En prueba**: diseño nuevo del reparto. Con él, cada personaje de un plano admite `caras` (`[{en, expresion}]`, cambia la cara en ese segundo; hay además `aburrido`) y `habla` (`[[desde, hasta]]`, mueve la boca). Parpadean solos |
| `decision` | objeto o `null` | no | Pantalla A/B final de 3-4 s con dos tarjetas apiladas y miniaturas 3D. Ver «Pantalla A/B y estado de la carrera». Excluyente con `cierre` |
| `cierre` | objeto o `null` | no | Pantalla final de cierre de 2-3 s para episodios sin votación (texto grande y texto pequeño sobre el último plano desenfocado, locutados por el narrador). Excluyente con `decision`: un guion lleva uno de los dos. Ver «Pantalla de cierre» |

### Cada plano

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `duracion` | número (s) | sí | Duración del plano (en fotogramas: `round(duracion * 30)`) |
| `escenario` | objeto | sí en planos 3D | `{ "nombre", "hora", "publico" }` (ver valores válidos) |
| `encuadre` | texto | sí en planos 3D | Nombre `"<Escenario>.<slot>"` de `assets/escenarios/encuadres.json` (p. ej. `"GradaPueblo.ojeadores_plano_medio"`). Debe pertenecer al escenario del plano |
| `camara` | texto | sí en planos 3D | Lista cerrada: `"fijo"` (deriva casi imperceptible: el plano nunca queda congelado), `"travelling lateral"`, `"acercamiento"`, `"seguimiento"`, `"giro alrededor"`, `"descenso_esquina"` (empieza alta y girada a una esquina y baja en arco hasta el encuadre), `"paneo"` (la cámara se queda y la mirada barre en horizontal), `"zoom_vertiginoso"` (la cámara retrocede mientras el campo de visión se cierra; efecto vértigo), `"latigo"` (giro rapidísimo a mitad del plano con ligero balanceo), `"sobre_hombra"` (detrás del hombro del primer personaje, mirando al segundo), `"zoom_seco"` (acercamiento brusco al principio y luego quieto) |
| `camara_parametros` | objeto | no | `distancia` (travelling lateral, m; por defecto 2.5), `zoom` (acercamiento, por defecto 1.4; zoom_seco, por defecto 1.5; mínimo recomendado 1.4 para que se note), `barrido` (giro alrededor, por defecto 0.7; descenso_esquina, 0.55; paneo, 0.22; latigo, 0.85; también el lado del hombro en sobre_hombra, 0.42), `altura` (descenso_esquina, m; por defecto 1.15), `aleja` (descenso_esquina, 0.14; zoom_vertiginoso, 0.5), `balanceo` (latigo, rad; por defecto 0.07) |
| `exposicion` | número | no | Exposición de la luz de este plano, entre 0.5 y 1.6 (por defecto 1.12). Bájala (p. ej. 0.6) en primeros planos contra el sol del atardecer para que la cara no quede quemada y la luminosidad siga en 100-130 |
| `personajes` | lista | sí en planos 3D (puede ser vacía) | Personajes del reparto colocados en los sitios del encuadre (ver abajo) |
| `balon` | texto o `null` | no | `"pie"` (conducción con toques: el balón rueda por el suelo delante de los pies, se adelanta ~0,4-0,8 m y el personaje lo alcanza en cada zancada; si el personaje está quieto, queda junto a su pie) o `"chute"` (sale disparado en el fotograma de contacto y vuela a portería). Solo si el encuadre define esa interacción (`modo` `"pie"`, `"chute"` o `"ambos"`). Sin interacción → sin balón en escena (nunca hay dos balones) |
| `continua_chute` | texto o `null` | no | `"gol"` o `"fallo"`: plano que **continúa el chute del plano anterior desde el contacto, sin repetir el chute** (ver «Ruleta sin repetir el chute»). Solo en el plano siguiente a la ruleta (`despues_de_plano + 1`) |
| `narrador` | texto | no | Lo que locuta el narrador en este plano; los subtítulos palabra a palabra se sincronizan con la voz |
| `locucion` | texto | no | El mismo texto de `narrador` (o de `pregunta`, en `decision`) con indicaciones de emoción en inglés entre corchetes, para la voz: `[sad, slow] Pero tu familia no ha venido.` No salen en los subtítulos. Poner una en cada frase según la historia. Vale en planos, `ruleta`, `decision` y `cierre` |
| `tarjeta` | objeto | no | Tarjeta de jugador abajo a la izquierda: `{ "quien": "tu" o "hermano", "media": 1-99 }`. La media es la de `estado.json` |
| `tarjeta.atributos` | objeto | no | Tres atributos de la posición bajo la media, p. ej. `{ "Tiro": 55, "Físico": 53, "Ritmo": 57 }`; su promedio es la media |
| `camiseta_club` | texto | no | Solo `Vestuario.camiseta_club`: camiseta colgada del club (`robledal` o `miraflor`, colores en `assets/equipaciones.json`) |
| `corte` | objeto | no | Cambia de encuadre a mitad del plano sin cortar la voz: `{ "en": 5.6, "encuadre": "Vestuario.entrenador_corte" }` (mismo escenario) |
| `palabra_clave` | texto | no | Palabra del `narrador` que se destaca en el subtítulo (serif cursiva, más grande y con animación de entrada). **Solo se destaca si el guion la marca**: no hay elección automática; si falta, ninguna palabra de la frase se destaca. Como máximo 3 palabras clave por episodio (la validación avisa si hay más) |
| `palabras_clave` | lista de textos | no | Varias palabras clave en un mismo plano (cada una debe aparecer en `narrador`; cuentan para el máximo de 3 por episodio). Sin elección automática |
| `sfx` | lista | no | `[{ "nombre": "chute" | "red" | "destello" | "aplauso" | "ambiente_tele", "en": 0.0, "volumen": 0.55 }]`; `en` = segundos desde el inicio del plano. Añade efectos donde haya acción (aplauso de los ojeadores, ambiente de la tele...) |
| `motivo_sin_voz` | texto | solo si el plano supera 1,5 s sin voz | Justifica un plano sin narración de más de 1,5 s (p. ej. una reacción o un aplauso). Sin este motivo, la validación rechaza el plano; también se comprueba con la duración real de la voz (silencios al principio/final del plano) |
| `vineta` | objeto o `null` | no | **Como máximo 1 viñeta por episodio, solo en el momento clave** (la validación rechaza 2 o más). Si no es `null`, el plano es una viñeta de cómic estática generada desde el 3D: `{ "tipo": "comic", "de_plano": N, "en": s }`. `de_plano` = plano 3D del mismo guion y `en` = segundo de ese plano que se convierte en viñeta. El motor renderiza ese fotograma, le aplica el estilo cómic del proyecto (`scripts/vineta_comic.py`) y no acepta rutas ni imágenes externas |

### Personaje dentro de un plano

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | texto | sí | Uno de `assets/reparto/*.json`: `tu`, `hermano_madrid`, `hermano_prensa` (tu hermano; los dos llevan el 16, el 9 queda para mucho más adelante), `hermano_calle`, `ojeador1`, `ojeador2`, `madre`, `padre`, `entrenador`, `portero`, `rival`, `companero1` (compañero del pueblo: pelo rapado, dorsal 8), `companero2` (compañero del pueblo: tupe castaño, dorsal 5). Debe tener sitio en el encuadre elegido |
| `animacion` | texto | sí | Clip de `assets/mixamo/biblioteca.json` (sin notas) |
| `expresion` | texto | no | `alegre`, `sonrisa` (sonrisa enorme con dientes, ojos cerrados en arco de felicidad y cejas altas, nada fruncidas), `neutral`, `concentrado`, `preocupacion`, `sorpresa`, `enfado`, `triste`, `celebracion`, `ambicion`, `ilusion`, `chuleria` |
| `sostiene` | texto | no | Solo con animaciones de sentado: `camiseta16` = sujeta con las dos manos la camiseta blanca del 16 delante del pecho (pose de brazos por código sobre el clip). Se levanta en los primeros 0,6 s del plano |
| `vista` | texto | no | Solo con `personajes_nuevos`: la cabeza y los ojos apuntan a `"camara"` o a otro personaje. Quien habla o aplaude mira a cámara o a quien le escucha, nunca al suelo; quien usa un objeto (móvil, libreta) lo mira y no lleva este campo. |
| `equipacion` | texto | no | Club cuya ropa lleva el personaje en este plano (`robledal`, `miraflor`) |
| `vista: "frente:<nombre>"` | texto | no | Agacha la cabeza hasta juntar la frente con la de ese personaje, con los ojos cerrados (despedida) |
| `mira_a` | texto | no | Hacia dónde se orienta el personaje **con el cuerpo entero** (sin girar la cabeza aparte): `"campo"`, `"tele"`, `"grada"`, `"porteria"` (puntos definidos en `miradas` del encuadre), `"camara"` (mira a la cámara) o el `nombre` de otro personaje del mismo plano (p. ej. `"ojeador1"`). Si falta, usa la orientación del sitio (`yaw`) |

No se admiten `posicion`, `yaw`, `hasta` ni `asiento` en el guion: los dan el sitio del encuadre y la
animación (los clips de sentado exigen que el sitio tenga `asiento`).

### Ruleta

Para decisiones con probabilidad (p. ej. «70 % de marcar»). Se coloca **después de la acción que decide**
y **el plano siguiente muestra el resultado**: el guion ordena acción (chute) → ruleta → consecuencia
(gol o fallo). `despues_de_plano` debe estar entre 1 y (número de planos - 1); la narración de esos planos
no puede hablar de otra cosa mientras gira la ruleta.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `despues_de_plano` | entero | sí | Nº del plano (1..N) tras el cual se inserta la ruleta (p. ej. `1` = tras el disparo) |
| `titulo` | texto | no | Pregunta sobre la ruleta (p. ej. `"¿Marca tu disparo?"`) |
| `opciones` | lista de 2-4 | sí | `[{ "texto": "Gol", "probabilidad": 70 }, { "texto": "Fallo", "probabilidad": 30 }]`; las probabilidades suman 100 |
| `resultado` | texto | sí | Texto exacto de la opción ganadora. **Lo marca el guion, no el azar en el render**: el motor calcula el giro para que la aguja se pare en esa opción |
| `duracion` | número (s) | no | 2-4 s (por defecto 3,0): ~70 % del tiempo gira con desaceleración y el resto muestra el resultado |
| `narrador` | texto | no | Locución opcional durante la ruleta (debe caber en `duracion`) |

La ruleta se dibuja **sobre el plano congelado y desenfocado** (nada de fondo liso): sectores con
etiquetas siempre legibles y derechas, centro fijo «RULETA» y aguja arriba; suena un «tic» que se va
espaciando con la desaceleración, un golpe al parar y el resultado sale grande con destello blanco.

**Ruleta sin repetir el chute**: el plano anterior a la ruleta se corta **justo en el contacto del pie
con el balón** (`duracion = round(contacto * 30) / 30`, p. ej. 0,5 s con `contacto = 0,467`) y el plano
siguiente a la ruleta lleva `continua_chute` (`"gol"` si `ruleta.resultado` es gol, `"fallo"` si no):
el mismo encuadre, mismo chutador y misma animación que siguen desde el fotograma siguiente al
contacto; el balón continúa el vuelo desde el pie hasta la portería (entra y mueve la red) o se va
fuera si es fallo. Después va la celebración (`celebrar_1`, `celebrar_2_vitorea`) o el lamento
(`lamentarse`). La validación exige el mismo encuadre, escenario y hora, el chutador con la misma
animación en ambos planos y la coherencia entre `continua_chute` y `ruleta.resultado`.

### Pantalla A/B (decisión final)

`decision` es `null` o un objeto:

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `pregunta` | texto | sí | Pregunta que locuta el narrador en la pantalla final (p. ej. `"¿Qué haces con los ojeadores?"`); la voz debe caber en `duracion + 0,05 s` |
| `A`, `B` | texto | sí | Textos cortos de las dos opciones (se muestran en las tarjetas; idea: ≤ 25 caracteres). **Coherencia obligatoria**: A y B salen de lo que acaba de pasar en el episodio (p. ej. tras ver a los ojeadores: A «Hablas con los ojeadores» / B «Te vas sin mirarles») |
| `duracion` | número (s) | no | 3-4 s (por defecto 3,5) |
| `detalle_A`, `detalle_B` | lista de 1-2 textos | no | Datos clave de cada opción (≤ 30 caracteres), bajo su nombre. Con detalles, `duracion` de 5 s |
| `miniatura_A`, `miniatura_B` | objeto | no | `{ "de_plano": N, "en": s }`: fotograma 3D del plano N del propio guion que se usa como miniatura. Por defecto: A = primer plano 3D al 50 %, B = último plano 3D al 50 % |
| `riesgo` | objeto | no | `{ "A": 2, "B": 1 }`: nivel de riesgo de cada opción para la regla de empate (`scripts/registrar_voto.py`) |
| `C`, `detalle_C`, `miniatura_C` | texto / lista / objeto | no | Tercera opción (excepcional, p. ej. la posición). La pantalla pide «Comenta A, B o C» |
| `posicion` | objeto | no | `{ "A": "extremo", ... }`: posición que queda en `estado.json` si gana esa opción |
| `miniatura_X` con `plano` | objeto | no | `{ "plano": {plano completo}, "en": s }`: miniatura de un plano que no sale en el vídeo |
| `efectos` | objeto | no | `{ "A": { "media": 3 }, "B": { "moral": -10 } }`: cambios seguros al ganar esa opción (claves: `media`, `moral`, `ritmo`, `tiro`, `pase`, `regate`, `fisico`, `defensa`; reglas en `BIBLIA.md` §5) (se aplican en `estado.json` al registrar la votación) |

La pantalla final usa como fondo el **último plano congelado y desenfocado** con un zoom lento, rótulo
«Decisión final» y la `pregunta` en grande (la locuta el narrador); debajo, dos tarjetas apiladas (A con
letra en círculo verde, B en círculo rojo) con su miniatura 3D generada por el motor
(`public/motor/miniatura_<salida>_A.png` y `_B.png`), su texto corto, animación continua y suave
mientras están en pantalla (flotación, balanceo, respiración y brillo, además de la entrada con muelle)
y el texto «Comenta A o B» con «Vota en comentarios · 24 h». No hay subtítulos en esta pantalla.

### Pantalla de cierre (episodios sin votación)

`cierre` es `null` o un objeto (solo para episodios sin votación, como el episodio 0). Un guion lleva
`decision` o `cierre`, **no los dos**:

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `grande` | texto | sí | Texto grande en pantalla (p. ej. `"Tu carrera empieza en el episodio 1"`) |
| `pequeno` | texto | sí | Texto pequeño en pantalla (p. ej. `"Síguenos: tú decides cada paso en los comentarios"`) |
| `duracion` | número (s) | no | 2-3 s (por defecto 2,5) |
| `narrador` | texto | no | Lo que dice el narrador durante el cierre; si falta, lee `grande` y `pequeno`. La voz debe caber en `duracion + 0,05 s` |

La pantalla usa como fondo el **último plano congelado y desenfocado** con un zoom lento, rótulo
«Modo Carrera», el texto `grande` en mayúsculas con entrada y flotación suaves, y el texto `pequeno` en
una caja redonda oscura, ambos locutados por el narrador. No hay subtítulos en esta pantalla.

Un personaje de pie admite `luego` (`{"animacion", "en", "yaw"?}`: segunda animación desde ese segundo, con giro opcional) y `congelar` (segundo en el que se queda quieto).

`sostiene` admite además `"movil"` (lo mira con la cabeza baja) y `"movil_pasa"` (igual, con un gesto de "me da igual").

Las frases de más de 5 palabras salen en el subtítulo en trozos cortos (lo hace el motor).

## Encuadres con nombre (`assets/escenarios/encuadres.json`)

Cada escenario tiene una lista de slots. Cada slot define cámara base (`posicion`, `objetivo`, `fov`),
`personajes` (sitios con `posicion`, `yaw` opcional, `asiento` opcional, `hasta` opcional), `miradas`
(puntos a los que se puede mirar) y `balon` opcional (`modo`, `desde`, y para `chute`: `contacto`,
`vuelo`, `objetivo`). En la grada, `vecinos` ([fila, x]) sienta muñecos sencillos de `assets/escenarios/vecinos.json`; con ellos, `publico` va en `false`. Un encuadre con `"diaPartido": true` añade al campo el ambiente de día de partido
(banquillo de madera con petos naranjas, botellas, toalla y bolsas, nevera y conos repartidos).

| Encuadre | Personajes | Miradas | Balón |
|---|---|---|---|
| `CampoPueblo.calentamiento` | `tu` (delante, en el centro), `companero1` y `companero2` (detrás, uno a cada lado): trotan de frente con `trotar_adelante`; cámara `seguimiento`; `diaPartido` | — | — |
| `CampoPueblo.tu_balon` | `tu` (solo, conduciendo el balón de izquierda a derecha en tres cuartos; `diaPartido`, cámara `seguimiento`) | — | `pie` desde `tu` |
| `CampoPueblo.carrera_lateral` | `tu` (corre en línea recta), `companero1` (a su derecha), `rival` (le persigue por detrás a la izquierda); cámara `seguimiento`; los tres avanzan a velocidad constante, animarlos con `correr_1` | — | `pie` desde `tu` |
| `CampoPueblo.porteria` | `tu` | `porteria` | `ambos`: `chute` desde `tu` (contacto 0.467 s, vuelo 1.1 s, objetivo dentro de la portería) o `pie` (balón quieto a sus pies) |
| `GradaPueblo.hueco_familia` | ninguno (dos sitios vacíos entre vecinos; cámara `acercamiento`) | — | — |
| `GradaPueblo.tu_final` | `tu` (de frente a cámara, con la grada y el pueblo detrás) | — | — |
| `GradaPueblo.tu_primer_plano` | `tu` (solo, de frente a cámara; pensado para `acercamiento`: empieza a 3 m de su cara y con `zoom` 1.4 acaba a ~2,1 m, con la cara entera en cuadro) | `camara` | — |
| `GradaPueblo.tu_mira_grada` | `tu` (visto desde la grada, cámara por encima y de frente: mira hacia arriba a la grada) | `camara` | — |
| `GradaPueblo.ojeadores_plano_medio` | `ojeador1`, `ojeador2` | `campo` | — |
| `GradaPueblo.ojeador_robledal` | `ojeador1` (primer plano; pareja de `ojeadores_primer_plano`, donde se ve `ojeador2`) | `campo` | — |
| `CampoPueblo.porteria_portero` | `tu` (usar `chutar_derecha`), `portero` (usar `portero_estirada_izquierda`) | `porteria` | `chute` con el pie derecho (contacto 0.433 s) |
| `CampoClub.gol_desde_banquillo` | `tu` (de espaldas, `de_pie`), `delantero` (`chutar_en_carrera` y luego `celebrar_1`), `portero` | — | `chute` desde `delantero` (contacto 0.6 s) |
| `CampoClub.` `tu_balon`, `antes_chute`, `calentamiento`, `banquillo_tu` | Como los de `CampoPueblo`, en el césped del club | — | igual |
| `CasaFamiliar.padre_contigo` | `tu` (de espaldas, hablándole), `padre` | — | — |
| `CasaFamiliar.padre_primer_plano` | `padre` (primer plano) | — | — |
| `GradaPueblo.ojeadores_primer_plano` | `ojeador1`, `ojeador2` | `campo` | — |
| `CasaFamiliar.sofa_mirando_tele` | `padre`, `madre` | `tele` | — |
| `CasaFamiliar.tele` | — | — | — |
| `CasaFamiliar.sofa_mirando_tele_prensa` | `padre`, `madre` (ángulo de tres cuartos desde atrás: se ven los dos padres y la tele encendida con la rueda de prensa) | `tele` | — |
| `CasaFamiliar.tele_prensa` | — (primer plano de la tele con la rueda de prensa) | — | — |
| `SalaPrensa.plano_medio` | `hermano_prensa` (sentado; `sostiene`: `camiseta16`) | `camara` | — |
| `SalaPrensa.primer_plano` | `hermano_prensa` (sentado; `sostiene`: `camiseta16`) | `camara` | — |
| `Vestuario.banco` | `tu`, `entrenador` | — | — |
| `EstadioGrande.centro_campo` | `hermano_madrid` | — | `pie` desde `hermano_madrid` |

Ojeadores en la grada: sentados de frente sobre el escalón, como en la fase 4 (commit 685171b).

`asiento` es la altura de la **superficie superior** del asiento (grada fila 0: 0,48 m; fila 1: 0,90 m;
cojín del sofá: 0,52 m; banco del vestuario: 0,42 m). La `posicion` del personaje sentado se coloca cerca
del borde delantero para que la cadera apoye sobre el asiento y las piernas queden por delante, sin
atravesar el mueble. Personajes sentados (sofá, banco): mueble y personaje miran en la misma dirección,
la pelvis sobre el cojín (asiento ≈0,38-0,42 m) y los pies en el suelo; comprobarlo en un plano medio.
Si el sofá es muy hondo (KayKit couch_pillows), sentarlos en el borde delantero del cojín (la pelvis a
≈0,32 m del centro) y reencuadrar la cámara: si no, las piernas quedan metidas dentro del cojín.

Para añadir un encuadre, edita `encuadres.json` (mismo formato) y pruébalo con un plano de prueba.

## Valores válidos (se comprueban antes de renderizar)

- **Posturas de pie**: para alguien de pie y quieto usar `de_pie` (natural, con respiración); si además habla, `de_pie_hablando`. No usar `quieto_2`: es un futbolista esperando el balón.
- **Campos**: `CampoPueblo` (tierra, tu pueblo) y `CampoClub` (césped, el club nuevo). Desde que te vas de casa, los planos de campo van en `CampoClub`.
- **Escenarios**: `CampoClub`, `CampoPueblo`, `GradaPueblo`, `CasaFamiliar`, `Vestuario`, `EstadioGrande`, `SalaPrensa` (rueda de prensa de presentación: mesa con micrófonos, pared azul y rótulo de canal en la tele de casa).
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
- **El narrador manda**: ningún sonido puede taparlo. El motor baja `aplauso` y `ambiente_tele` mientras habla y sube las frases de voz que salen demasiado bajas (susurros, tristeza).
- **Viñetas**: como máximo 1 por episodio, solo en el momento clave; siempre generadas desde un plano 3D del propio guion (`vineta.tipo = "comic"`).
- **Ritmo**: ningún plano puede estar sin voz más de 1,5 s salvo que lleve `motivo_sin_voz`.
- **Cierre**: `cierre` solo en episodios sin votación (episodio 0); `decision` y `cierre` son excluyentes.

## Reglas de guion

- **Si dos opciones se presentan a la vez, se enseñan igual:** mismo tipo de plano para cada una.
- **Lo que hace un personaje se ve:** si el narrador habla de su actitud, hay una escena con esa acción; no se reutiliza una pose de otro momento. (BIBLIA.md + skills)

- Narración siempre en segunda persona: el protagonista es «tú», el hermano es «tu hermano», nunca tienen nombre.
- Para pruebas, mantener la narración total en 150 caracteres o menos (ahorro de ElevenLabs; el motor avisa).
- Gancho con tensión en los 2 primeros segundos; la imagen de cada plano muestra lo que dice la frase;
  cada acción tiene consecuencia visible (p. ej. chute → gol + reacción); terminar en «tú» con frase abierta.
- Cada frase del narrador debe tener una imagen **con acción** (algo pasa en pantalla mientras se dice: se mueve,
  corre, señala, algo cambia), no un personaje quieto repitiendo la misma pose.
- **Ningún encuadre se repite más de 2 veces por episodio** (la validación lo comprueba); si un plano necesita
  otra cosa, usa otro encuadre o pide uno nuevo.

## Notas de montaje

- Subtítulos arriba sobre una franja redonda oscura semitransparente y texto con borde oscuro, legibles sobre cualquier fondo; palabra activa en blanco y el resto de la frase en gris/tenue. La **palabra clave** de cada frase se muestra más grande, en serif cursiva dorada (`public/fonts/InstrumentSerif-Italic.ttf`, licencia OFL) y entra con un tamaño cercano al final (escala 0,9 → 1 y giro leve de -4°) para no dejar huecos en la frase, sin desalinear la línea (cajas de palabra con altura de línea fija y centradas). **Solo se destaca la palabra que el guion marca con `palabra_clave`/`palabras_clave`** (no hay elección automática; las palabras sin marca no se destacan) y como máximo 3 por episodio: la validación avisa si hay más.
- **Resumen inicial**: texto grande en mayúsculas con rótulo «RESULTADO ANTERIOR», barra de progreso y una franja degradada sobre **el primer plano, que ya se mueve** (nada de fondo vacío); dura como máximo 1,5 s. Los subtítulos se ocultan durante él.
- **Ruleta**: rueda SVG con sectores de colores y porcentajes, sobre el plano congelado y desenfocado; etiquetas siempre derechas, centro «RULETA» y aguja fijos, «tic» que se espacia al frenar, golpe al parar, destello blanco y resultado grande; el giro termina siempre dentro de `ruleta.resultado`, en un punto aleatorio (estable para el mismo guion) con margen respecto a los bordes del sector. Sin subtítulos durante ella.
- **Miradas (`mira_a`)**: el personaje entero se orienta hacia el punto al que mira (como en la fase 4); la cabeza no gira aparte. Los personajes **sentados en la grada** no llevan `mira_a`: se sientan de frente sobre el escalón, bien encajados. La cámara y los encuadres deben dejar en cuadro a los personajes principales (sin brazos ni cuerpos cortados por el borde).
- **Tele de casa**: la pantalla muestra un render real del estadio grande con tu hermano jugando (`public/motor/tele_estadio.png`, composición `TeleEstadio`) con un marcador sencillo encima (2 - 0, 67', EN DIRECTO, LIGA · JORNADA 12).
- **Plano final**: `GradaPueblo.tu_final` muestra a `tu` de frente a cámara, iluminado por la luz cálida del atardecer, con la grada y el pueblo detrás. Por norma, el protagonista de frente a cámara, salvo que el guion pida otra cosa.
- **Etiqueta de serie**: pastilla discreta `MODO CARRERA · EP. N` en la esquina superior izquierda, visible en todo el vídeo (`MODO CARRERA · PRUEBA` si el guion lleva `prueba: true`).
- La música suena de principio a fin del vídeo (duración total, bucle continuo): baja a 0.16 mientras habla el narrador y sube a 0.38 con rampa de 0.25 s al terminar.
- Los efectos (`aplauso`, `ambiente_tele`, etc.) se reproducen hasta 3 s desde su inicio dentro del plano.
- Los audios de voz se guardan por hash del texto en `assets/audio/motor_*.mp3` (caché; no se vuelve a gastar cuota).
- Cada render deja la viñeta en `public/motor/vineta_<salida>_<plano>.png`, las miniaturas de la decisión en `public/motor/miniatura_<salida>_A.png` y `_B.png`, y los fotogramas 3D originales en `out/motor_vinetas/`.

## Estado de la carrera (`estado.json` + `scripts/registrar_voto.py`)

`estado.json` (raíz del proyecto) guarda el estado de la serie: `episodio_actual`, `temporada`, `edad`,
`club`, `posicion` (`extremo`, `delantero`, `mediapunta` o `null`), `titular`, `media`, `atributos`, `moral`,
`media_hermano`, `puntos_secundario`, `regla_empate`, `plazo_votacion_horas` e `historial` (una entrada por
votación). Qué significa cada dato y cómo cambia: `BIBLIA.md` §5. `club`, `posicion`, `titular`, `temporada`,
`edad` y `media_hermano` se actualizan a mano; el balance de temporada y las ruletas tampoco se calculan solos.

Para registrar una votación:

```bash
python3 scripts/registrar_voto.py guiones/prueba_formato.json --votos-a 120 --votos-b 95
# con tres opciones se añade --votos-c N
```

- Lee la decisión A/B y los `riesgo`/`efectos` del guion.
- Si hay empate, gana la opción más arriesgada (`riesgo` mayor). Si el riesgo también empata, se usa
  `--empate A|B` (o A por defecto) y se anota en el historial.
- Aplica los `efectos` de la opción ganadora (atributos 1-99, moral 0-100), recalcula la media, añade la
  entrada al `historial` y avanza `episodio_actual`. Si hubo ruleta, pasa su resultado con
  `--efectos '{"media": 5}'`.
- Opciones: `--episodio N`, `--empate A|B`, `--estado RUTA`, `--fecha AAAA-MM-DD`, `--sin-guardar`.
- Imprime el resultado y sugiere el `resultado_anterior` para el siguiente guion (`"Ganó la A: <texto de la opción>"`).
