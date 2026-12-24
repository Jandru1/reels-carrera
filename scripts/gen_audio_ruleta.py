#!/usr/bin/env python3
"""Genera los efectos de la ruleta (WAV 44.1k estéreo, síntesis determinista sin IA):
  public/audio/sfx_tic.wav            -> clic corto de cada clavo al pasar la aguja
  public/audio/sfx_ruleta_parada.wav  -> golpe al detenerse la ruleta (thump + campana + destello)

Uso: python3 scripts/gen_audio_ruleta.py
"""
import math
import os
import random
import struct
import wave

SR = 44100
OUT = "public/audio"


def escribir_wav(path, l, r):
    datos = bytearray()
    for a, b in zip(l, r):
        datos += struct.pack("<hh", int(max(-1.0, min(1.0, a)) * 32767), int(max(-1.0, min(1.0, b)) * 32767))
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(datos))


def normalizar(l, r, pico=0.9):
    m = max(max(abs(x) for x in l), max(abs(x) for x in r), 1e-9)
    return [x * pico / m for x in l], [x * pico / m for x in r]


def tic():
    dur = 0.06
    n = int(SR * dur)
    rnd = random.Random(7)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-t / 0.011)
        s = 0.75 * math.sin(2 * math.pi * 2100 * t) * env
        s += 0.35 * math.sin(2 * math.pi * 3150 * t) * math.exp(-t / 0.006)
        s += 0.25 * (rnd.random() * 2 - 1) * math.exp(-t / 0.004)
        l[i], r[i] = s, s * 0.96
    return normalizar(l, r, 0.85)


def parada():
    dur = 0.7
    n = int(SR * dur)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        # golpe grave
        s = 0.9 * math.sin(2 * math.pi * (95 - 35 * min(1.0, t / 0.12)) * t) * math.exp(-t / 0.11)
        # campana brillante que se apaga
        for f, a, d in ((880, 0.35, 0.22), (1320, 0.22, 0.16), (1760, 0.16, 0.12), (2640, 0.1, 0.09)):
            s += a * math.sin(2 * math.pi * f * t + 0.3) * math.exp(-t / d)
        # chasquido inicial
        s += 0.3 * math.sin(2 * math.pi * 3600 * t) * math.exp(-t / 0.008)
        # pequeño trémolo estéreo
        l[i] = s * (1.0 + 0.08 * math.sin(2 * math.pi * 5 * t))
        r[i] = s * (1.0 - 0.08 * math.sin(2 * math.pi * 5 * t))
    return normalizar(l, r, 0.92)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for nombre, (l, r) in (("sfx_tic.wav", tic()), ("sfx_ruleta_parada.wav", parada())):
        escribir_wav(os.path.join(OUT, nombre), l, r)
        print("public/audio/" + nombre)
