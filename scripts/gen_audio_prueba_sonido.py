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
    """Base rítmica de tensión (8 s, bucle exacto a 90 BPM = 12 pulsos): percusión suave (bombo, caja,
    charles), bajo con pulso y pad menor grave. Todo es periódico en 8 s y sin fundidos para que el
    bucle en Remotion no haga clic ni baje de volumen."""
    n = int(SR * dur)
    l, r = [0.0] * n, [0.0] * n
    bpm = 90.0
    beat = 60.0 / bpm          # 0.6667 s -> 12 pulsos = 8.0 s exactos
    eighth = beat / 2.0
    D2, F2, A1, C2, G2 = 73.42, 87.31, 55.0, 65.41, 98.0

    # --- pad menor grave: frecuencias cuantizadas a k/8 Hz para que el bucle sea continuo ---
    q = lambda f: round(f * dur) / dur
    notas = [(q(73.42), 0.105, 0.125, 0.0), (q(110.0), 0.070, 0.25, 1.1),
             (q(146.83), 0.048, 0.375, 2.0), (q(174.61), 0.034, 0.5, 0.7)]
    for i in range(n):
        t = i / SR
        s = 0.0
        for f, amp, lfo_f, ph in notas:
            lfo = 0.78 + 0.22 * math.sin(2 * math.pi * lfo_f * t + ph)
            s += amp * lfo * (math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * 1.001 * f * t + 0.6))
        l[i] = s
        r[i] = s * 0.92 + 0.012 * math.sin(2 * math.pi * q(220.0) * t)

    def add_event(t0, fn, pan=0.0, dur_e=0.5):
        """Añade un evento; puede empezar en t0 (s) y sumarse en estéreo con paneo [-1,1]."""
        i0 = int(round(t0 * SR))
        m = min(n - i0, int(dur_e * SR))
        gl = min(1.0, 1.0 - pan * 0.5)
        gr = min(1.0, 1.0 + pan * 0.5)
        for k in range(m):
            v = fn(k / SR)
            l[i0 + k] += v * gl
            r[i0 + k] += v * gr

    # --- bajo pluck: pulso en negras con síncopas (3 compases de 4 pulsos) ---
    compases = [(D2, F2), (D2, C2), (D2, A1)]
    for b, (root, alt) in enumerate(compases):
        t0 = b * 4 * beat
        for off_b, f, amp, pan in [(0.0, root, 0.50, 0.0), (1.5, root, 0.30, 0.0),
                                   (2.0, alt, 0.46, 0.0), (3.25, root * 2, 0.0001, 0.0)]:
            if off_b == 3.25:
                continue
            def bass(tt, f=f, amp=amp):
                env = min(1.0, tt / 0.006) * math.exp(-tt / 0.20)
                ph = 2 * math.pi * f * tt
                return amp * env * (math.sin(ph) + 0.28 * math.sin(2 * ph) + 0.08 * math.sin(3 * ph))
            add_event(t0 + off_b * beat, bass, 0.0, 0.9)

    # --- bombo suave (pulsos 1 y 3 de cada compás + fantasma) ---
    rngk = random.Random(101)
    for b in range(3):
        t0 = b * 4 * beat
        for off_b, amp in [(0.0, 0.62), (2.0, 0.55), (2.75, 0.22)]:
            def kick(tt, amp=amp):
                f = 42 + 70 * math.exp(-tt / 0.03)
                env = math.exp(-tt / 0.11)
                click = (rngk.random() * 2 - 1) * math.exp(-tt / 0.004) * 0.18
                return amp * (env * math.sin(2 * math.pi * f * tt) + click)
            add_event(t0 + off_b * beat, kick, 0.0, 0.6)

    # --- caja/rim suave (pulsos 2 y 4) ---
    for b in range(3):
        t0 = b * 4 * beat
        for off_b, amp in [(1.0, 0.20), (3.0, 0.22)]:
            rngs = random.Random(200 + b * 2 + int(off_b))
            prev = [0.0]
            def snare(tt, amp=amp, rngs=rngs, prev=prev):
                x = rngs.random() * 2 - 1
                hp = x - prev[0] * 0.65
                prev[0] = x
                env = math.exp(-tt / 0.055)
                body = 0.5 * math.exp(-tt / 0.04) * math.sin(2 * math.pi * 190 * tt)
                return amp * (env * hp * 0.9 + body)
            add_event(t0 + off_b * beat, snare, 0.15, 0.35)

    # --- charles/shaker en corcheas, acento alterno ---
    for k in range(24):
        amp = 0.085 if k % 2 == 0 else 0.05
        if k % 4 == 3:
            amp *= 0.55
        rngz = random.Random(300 + k)
        prev = [0.0, 0.0]
        def hat(tt, amp=amp, rngz=rngz, prev=prev):
            x = rngz.random() * 2 - 1
            hp = x - 1.2 * prev[0] + 0.45 * prev[1]
            prev[1] = prev[0]
            prev[0] = x
            return amp * math.exp(-tt / 0.022) * hp
        add_event(k * eighth, hat, 0.25 if k % 2 else -0.2, 0.12)

    # --- golpe de tensión al empezar cada compás (pad + campana suave) ---
    for b in range(3):
        def stab(tt, b=b):
            f = D2 * (2 if b else 1)
            env = math.exp(-tt / 0.35)
            return (0.10 if b == 0 else 0.05) * env * math.sin(2 * math.pi * f * tt)
        add_event(b * 4 * beat, stab, 0.0, 1.4)

    return normalizar(l, r, 0.86)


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


def sfx_aplauso(dur=2.0):
    """Aplauso de grada (ojeadores): muchos golpes de palmas superpuestos con densidad creciente."""
    n = int(SR * dur)
    rng = random.Random(21)
    l, r = [0.0] * n, [0.0] * n
    t = 0.03
    while t < dur - 0.05:
        # densidad creciente al principio y luego sostenida
        tt = t
        amp = (0.35 + 0.65 * min(1.0, tt / 0.45)) * (0.55 + 0.45 * rng.random())
        dec = 0.018 + rng.random() * 0.02
        f0 = 900 + rng.random() * 1500
        pan = rng.random() * 2 - 1
        prev = [0.0]
        i0 = int(tt * SR)
        m = min(n - i0, int(0.09 * SR))
        for k in range(m):
            x = rng.random() * 2 - 1
            bp = x - 0.75 * prev[0]
            prev[0] = x
            env = math.exp(-(k / SR) / dec)
            # pequeño cuerpo resonante alrededor de f0
            v = amp * env * bp * (0.8 + 0.35 * math.sin(2 * math.pi * f0 * (k / SR)))
            gl = 1.0 - max(0.0, pan) * 0.45
            gr = 1.0 + min(0.0, pan) * 0.45
            l[i0 + k] += v * gl
            r[i0 + k] += v * gr
        t += 0.012 + rng.random() * 0.028
    # cola: caída suave desde el final del aplauso
    fade = int(0.25 * SR)
    for i in range(fade):
        k = i / fade
        l[n - 1 - i] *= k
        r[n - 1 - i] *= k
    for i in range(int(0.02 * SR)):
        l[i] *= i / (0.02 * SR)
        r[i] *= i / (0.02 * SR)
    return normalizar(l, r, 0.82)


def sfx_ambiente_tele(dur=2.4):
    """Ambiente de retransmisión: rumor de estadio filtrado con oleadas + pitido tenue de marcador."""
    n = int(SR * dur)
    rng = random.Random(33)
    l, r = [0.0] * n, [0.0] * n
    lp_l = lp_r = 0.0
    for i in range(n):
        t = i / SR
        xl, xr = rng.random() * 2 - 1, rng.random() * 2 - 1
        lp_l = lp_l * 0.93 + xl * 0.07
        lp_r = lp_r * 0.93 + xr * 0.07
        oleada = 0.6 + 0.25 * math.sin(2 * math.pi * 0.8 * t) + 0.15 * math.sin(2 * math.pi * 1.7 * t + 1.0)
        # locutor lejano: banda media modulada suavemente (sin palabras reconocibles)
        voz = 0.0
        for f in (210, 320, 460):
            voz += math.sin(2 * math.pi * f * t + 1.8 * math.sin(2 * math.pi * 3.1 * t)) / 3
        voz *= 0.10 * (0.5 + 0.5 * math.sin(2 * math.pi * 0.9 * t + 0.4)) * (0.6 + 0.4 * math.sin(2 * math.pi * 5.3 * t))
        beep = 0.0
        if abs(t - 1.2) < 0.06:
            beep = 0.08 * math.sin(2 * math.pi * 880 * (t - 1.2))
        l[i] = lp_l * 2.6 * oleada + voz + beep * 0.7
        r[i] = lp_r * 2.6 * oleada + voz * 0.9 - beep * 0.7
    fade_in, fade_out = int(0.06 * SR), int(0.35 * SR)
    for i in range(fade_in):
        k = i / fade_in
        l[i] *= k; r[i] *= k
    for i in range(fade_out):
        k = i / fade_out
        l[n - 1 - i] *= k; r[n - 1 - i] *= k
    return normalizar(l, r, 0.72)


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
    for nombre, fn in (("musica_tension.wav", musica_tension), ("sfx_chute.wav", sfx_chute), ("sfx_red.wav", sfx_red), ("sfx_destello.wav", sfx_destello), ("sfx_aplauso.wav", sfx_aplauso), ("sfx_ambiente_tele.wav", sfx_ambiente_tele)):
        l, r = fn()
        escribir_wav(os.path.join(OUT, nombre), l, r)
        print("ok", nombre, f"{len(l)/SR:.2f}s")
    ws = narrador_timings()
    print("palabras:", [(w["word"], round(w["start"], 2), round(w["end"], 2)) for w in ws])
