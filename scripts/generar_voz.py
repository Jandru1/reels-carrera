#!/usr/bin/env python3
"""Genera una locución con ElevenLabs a partir de un texto y guarda audio + marcas por palabra.

Uso:
  python3 scripts/generar_voz.py "Texto a locutar" nombre_salida

Lee la voz y sus ajustes de config/voz.json y la clave ELEVENLABS_API_KEY de .env.
Salida:
  assets/audio/<nombre>.mp3          (formato de config/voz.json)
  assets/audio/<nombre>_words.json   ({"words": [{"word", "start", "end"}, ...]})
"""
import base64
import json
import os
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG = os.path.join(ROOT, "config", "voz.json")
AUDIO_DIR = os.path.join(ROOT, "assets", "audio")


def leer_env(clave):
    if os.environ.get(clave):
        return os.environ[clave]
    ruta = os.path.join(ROOT, ".env")
    if os.path.exists(ruta):
        with open(ruta, encoding="utf-8") as f:
            for linea in f:
                linea = linea.strip()
                if linea.startswith(clave + "="):
                    return linea.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit(f"Falta {clave} en .env")


def palabras_desde_alignment(a):
    """Agrupa la alineación por caracteres de ElevenLabs en palabras (word, start, end)."""
    chars = a.get("characters", [])
    starts = a.get("character_start_times_seconds", [])
    ends = a.get("character_end_times_seconds", [])
    palabras, actual = [], None
    for i, c in enumerate(chars):
        if c.isspace():
            if actual:
                palabras.append(actual)
                actual = None
            continue
        if actual is None:
            actual = {"word": c, "start": round(starts[i], 4), "end": round(ends[i], 4)}
        else:
            actual["word"] += c
            actual["end"] = round(ends[i], 4)
    if actual:
        palabras.append(actual)
    # fuera las indicaciones de emoción: [excited, like breaking news]
    limpias, dentro = [], False
    for p in palabras:
        dentro = dentro or p["word"].startswith("[")
        if not dentro:
            limpias.append(p)
        elif p["word"].endswith("]"):
            dentro = False
    return limpias


def generar(texto, nombre, speed=None):
    cfg = json.load(open(CONFIG, encoding="utf-8"))
    voice_settings = dict(cfg.get("voice_settings", {}))
    if speed is not None and not cfg.get("model_id", "").startswith("eleven_v4"):
        voice_settings["speed"] = speed
    api_key = leer_env("ELEVENLABS_API_KEY")
    url = (
        f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voice_id']}/with-timestamps"
        f"?output_format={cfg.get('output_format', 'mp3_44100_128')}"
    )
    body = {
        "text": texto,
        "model_id": cfg.get("model_id", "eleven_multilingual_v2"),
        "voice_settings": voice_settings,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            data = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detalle = e.read().decode("utf-8", errors="replace")[:300]
        raise SystemExit(f"ElevenLabs respondió {e.code}: {detalle}")
    os.makedirs(AUDIO_DIR, exist_ok=True)
    audio_path = os.path.join(AUDIO_DIR, nombre + ".mp3")
    with open(audio_path, "wb") as f:
        f.write(base64.b64decode(data["audio_base64"]))
    palabras = palabras_desde_alignment(data.get("alignment") or {})
    words_path = os.path.join(AUDIO_DIR, nombre + "_words.json")
    with open(words_path, "w", encoding="utf-8") as f:
        json.dump({"text": texto, "words": palabras}, f, ensure_ascii=False, indent=1)
    return audio_path, words_path, palabras


if __name__ == "__main__":
    args = sys.argv[1:]
    speed = None
    if "--speed" in args:
        i = args.index("--speed")
        try:
            speed = float(args[i + 1])
        except (IndexError, ValueError):
            raise SystemExit("--speed necesita un número (p. ej. 1.2)")
        del args[i:i + 2]
    if len(args) != 2:
        raise SystemExit('Uso: python3 scripts/generar_voz.py "texto" nombre_salida [--speed 1.2]')
    texto, nombre = args
    if len(texto) > 5000:
        raise SystemExit("Texto demasiado largo")
    audio, words, palabras = generar(texto, nombre, speed)
    print("audio:", os.path.relpath(audio, ROOT), f"({len(texto)} caracteres)")
    print("palabras:", os.path.relpath(words, ROOT), len(palabras))
    print(" ".join(f"{w['word']}@{w['start']:.2f}-{w['end']:.2f}" for w in palabras))
