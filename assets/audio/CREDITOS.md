# Créditos y licencias de sonidos y muebles

Todos los recursos externos son **CC0 1.0 (dominio público)**: se pueden usar comercialmente,
sin atribución obligatoria y sin derechos de terceros. Se listan igualmente por trazabilidad.

Los `.wav` de `public/audio/sfx_*.wav` están ignorados por git (regla `*.wav` del `.gitignore`);
se regeneran con los comandos de abajo descargando antes el original indicado.

## Efectos de sonido (BigSoundBank — Joseph SARDIN, CC0)

Fuente: https://bigsoundbank.com (ficha de cada sonido en `https://bigsoundbank.com/sound-<ID>.html`).
Cada archivo es un recorte del original en FLAC 44,1 kHz, convertido a WAV estéreo 16 bits con
fundidos de entrada/salida y normalizado a pico −2,5 dBFS (ffmpeg: `atrim`, `afade`, `volume`).

| Archivo en `public/audio/` | Original (ID y título) | Recorte | Duración final |
|---|---|---|---|
| `sfx_aplauso.wav` | 2363 «Applause #1» | desde 0,15 s | 2,95 s |
| `sfx_chute.wav` | 1044 «Ball Kicked» | desde 0,24 s | 0,55 s |
| `sfx_red.wav` | 1045 «Ball Rebounds» | desde 0,10 s | 1,00 s |
| `sfx_destello.wav` | 1795 «Whoosh #3» | desde 0,20 s | 0,71 s |
| `sfx_tic.wav` | 0007 «Clock (tick and tack)» | desde 0,19 s | 0,16 s |
| `sfx_ruleta_parada.wav` | 0479 «Counter bell #1» | desde 0,00 s | 1,90 s |
| `sfx_ambiente_tele.wav` | 3515 «Crowd of 50-60 People #1» | desde 30,0 s | 2,60 s |

Ejemplo de regeneración (sustituyendo `<ID>` y `<inicio>`/`<duración>`):

```bash
ffmpeg -y -ss <inicio> -t <duración> -i <ID>.flac -ar 44100 -ac 2 -af "afade=t=in:d=0.015,afade=t=out:st=<duración-0.06>:d=0.06" -c:a pcm_s16le sfx_<nombre>.wav
```

`public/audio/musica_tension.wav` es síntesis propia con Python estándar (sin derechos):
sigue generándose con `scripts/gen_audio_prueba_sonido.py`.

## Muebles 3D

### KayKit — Furniture Bits 1.0 (Kay Lousberg, CC0)

- Carpeta: `public/muebles/kaykit/` (GLTF + BIN + texturas PNG; licencia en `LICENSE_KayKit.txt`).
- Origen: https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 (kaylousberg.com).
- Usados en `CasaFamiliar`: `couch_pillows`, `table_low`, `cabinet_medium`, `pictureframe_large_A`,
  `shelf_A_small`, `lamp_standing`, `cactus_medium_A`, `book_set`.

### Kenney — Furniture Kit 2.0 (Kenney, CC0)

- Carpeta: `public/muebles/kenney/` (GLB; licencia en `LICENSE_Kenney.txt`).
- Origen: https://kenney.nl/assets/furniture-kit (copia espejo usada: repositorio GitHub
  `sobaya-0141/Seedance_Madogiwa`, ruta `04_GAME_ASSETS/models3d/kenney/furniture-kit/`).
- Usados en `Vestuario`: `bookcaseClosed` (taquillas), `benchCushionLow` (banco con cojín).

Los muebles se cargan con `src/videos/escenarios/muebles.tsx` (`Mueble`): se centran por su caja
envolvente, se escalan al muñeco (≈1,78 m) y llevan una sombra de contacto falsa en el suelo.
