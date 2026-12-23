#!/usr/bin/env python3
"""Genera la música de tensión y los efectos de la prueba de sonido (WAV 44.1k estéreo)
y convierte la alineación de ElevenLabs en marcas de palabra (JSON).

Uso: python3 scripts/gen_audio_prueba_sonido.py
Salida:
  assets/audio/musica_tension.wav
  assets/audio/sfx_chute.wav
  assets/audio/sfx_red.wav
  assets/audio/sfx_destello.wav
  src/videos/pruebaB3D/narrador_timings.json
"""
import json
import math
import os
import random
import struct
import wave

SR = 44100
OUT = "assets/audio"


def escribir_wav(path, canales_l, canales_r):
    """canales_l/r: listas de floats en [-1,1]."""
    n = len(canales_l)
    datos = bytearray()
    for i in range(n):
        l = max(-1.0, min(1.0, canales_l[i]))
        r = max(-1.0, min(1.0, canales_r[i]))
        datos += struct.pack("<hh", int(l * 32767), int(r * 32767))
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(datos))


def normalizar(l, r, pico=0.9):
    m = max(max(abs(x) for x in l), max(abs(x) for x in r), 1e-9)
    k = pico / m
    return [x * k for x in l], [x * k for x in r]


def musica_tension(dur=8.0):
    n = int(SR * dur)
    rng = random.Random(42)
    l, r = [0.0] * n, [0.0] * n
    # acorde menor grave (D2, A2, D3, F3) con leve desafinado y LFO lento
    notas = [(73.42, 0.36, 0.1), (110.0, 0.24, 0.25), (146.83, 0.16, 0.4), (174.61, 0.12, 0.55)]
    for i in range(n):
        t = i / SR
        s = 0.0
        for f, amp, lfo_f in notas:
            lfo = 0.75 + 0.25 * math.sin(2 * math.pi * lfo_f * t + f)
            s += amp * lfo * (math.sin(2 * math.pi * f * t) + 0.35 * math.sin(2 * math.pi * f * 1.004 * t))
        # pulso cardíaco cada 0.8 s (dos golpes)
        pulso = 0.0
        for off, a in ((0.0, 0.35), (0.22, 0.22)):
            tt = (t - off) % 0.8
            if tt < 0.35:
                pulso += a * math.exp(-tt / 0.09) * math.sin(2 * math.pi * (52 - 18 * tt) * tt)
        # brillo tenso muy suave (quinta aguda con trémolo)
        brillo = 0.025 * (0.5 + 0.5 * math.sin(2 * math.pi * 6.0 * t)) * math.sin(2 * math.pi * 293.66 * t)
        # aire grave tipo viento (ruido filtrado)
        ruido = (rng.random() * 2 - 1) * 0.015
        v = s * 0.5 + pulso + brillo + ruido
        # curva: entra suave, crece ligeramente hacia el final
        env = min(1.0, t / 0.4) * (0.8 + 0.2 * t / dur)
        l[i] = v * env * (1.0 + 0.06 * math.sin(2 * math.pi * 0.13 * t))
        r[i] = v * env * (1.0 - 0.06 * math.sin(2 * math.pi * 0.13 * t))
    # fundido final de 0.25 s
    fade = int(0.25 * SR)
    for i in range(fade):
        k = i / fade
        l[n - 1 - i] *= k
        r[n - 1 - i] *= k
    return normalizar(l, r, 0.85)


def sfx_chute():
    """Golpe al chutar: thump grave + chasquido de bota."""
    dur = 0.40
    n = int(SR * dur)
    rng = random.Random(7)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        f = 130 * math.exp(-t / 0.05) + 45
        thump = math.exp(-t / 0.085) * math.sin(2 * math.pi * f * t)
        click = (rng.random() * 2 - 1) * math.exp(-t / 0.012) * 0.45
        v = thump + click
        l[i] = v
        r[i] = v * 0.96
    return normalizar(l, r, 0.92)


def sfx_red():
    """Balón en la red: roce de malla + golpe sordo."""
    dur = 0.60
    n = int(SR * dur)
    rng = random.Random(11)
    l, r = [0.0] * n, [0.0] * n
    lp = 0.0
    for i in range(n):
        t = i / SR
        ruido = rng.random() * 2 - 1
        lp = lp * 0.62 + ruido * 0.38  # ruido suavizado (malla)
        swish = lp * math.exp(-t / 0.16) * (0.55 + 0.45 * math.sin(2 * math.pi * 23 * t))
        thud = 0.55 * math.exp(-t / 0.07) * math.sin(2 * math.pi * (85 * math.exp(-t / 0.08) + 40) * t)
        v = swish * 0.8 + thud
        l[i] = v
        r[i] = v * (0.93 + 0.07 * math.sin(2 * math.pi * 3 * t))
    return normalizar(l, r, 0.85)


def sfx_destello():
    """Golpe seco del destello de la viñeta: transiente corto y metálico."""
    dur = 0.32
    n = int(SR * dur)
    rng = random.Random(3)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        click = (rng.random() * 2 - 1) * math.exp(-t / 0.006)
        body = math.exp(-t / 0.055) * math.sin(2 * math.pi * (190 * math.exp(-t / 0.05) + 70) * t)
        metal = 0.28 * math.exp(-t / 0.045) * math.sin(2 * math.pi * 915 * t)
        v = click * 0.7 + body * 0.9 + metal
        l[i] = v
        r[i] = v
    return normalizar(l, r, 0.92)


def narrador_timings():
    a = json.load(open(os.path.join(OUT, "narrador_alignment.json")))
    chars = a["characters"]
    starts = a["character_start_times_seconds"]
    ends = a["character_end_times_seconds"]
    palabras = []
    actual = None
    for i, c in enumerate(chars):
        if c.isspace():
            if actual:
                palabras.append(actual)
                actual = None
            continue
        if actual is None:
            actual = {"word": c, "start": starts[i], "end": ends[i]}
        else:
            actual["word"] += c
            actual["end"] = ends[i]
    if actual:
        palabras.append(actual)
    # frases: cortar tras . ! ?
    frases, idx = [], 0
    for w in palabras:
        w["sentence"] = idx
        if w["word"].endswith("."):
            idx += 1
    # reasignar sentence por palabra
    sid = 0
    for w in palabras:
        w["sentence"] = sid
        if w["word"].endswith("."):
            sid += 1
    data = {"words": palabras, "sentences": sid}
    os.makedirs("src/videos/pruebaB3D", exist_ok=True)
    with open("src/videos/pruebaB3D/narrador_timings.json", "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    return palabras


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for nombre, fn in (("musica_tension.wav", musica_tension), ("sfx_chute.wav", sfx_chute), ("sfx_red.wav", sfx_red), ("sfx_destello.wav", sfx_destello)):
        l, r = fn()
        escribir_wav(os.path.join(OUT, nombre), l, r)
        print("ok", nombre, f"{len(l)/SR:.2f}s")
    ws = narrador_timings()
    print("palabras:", [(w["word"], round(w["start"], 2), round(w["end"], 2)) for w in ws])
