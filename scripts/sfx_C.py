#!/usr/bin/env python3
"""Sintetiza la banda de efectos de la prueba C (motion comic): 15,0 s, 48 kHz estéreo 16 bits.

Eventos (fotograma / 30 = segundo), deben coincidir con EV en src/videos/motionComic/timeline.ts:
  pose 237 (7.900 s)  cambio de pose del ojeador 2
  hit1 285 (9.500 s)  entrada viñeta regate (destello blanco)
  hit2 315 (10.500 s) frontera regate -> chute (mismo destello de 2 fotogramas: cierra la 1 y abre la 2)
  hit3 347 (11.567 s) salida viñeta chute
  kick 357 (11.900 s) chute
  net  383 (12.767 s) balón en la red
Salida: public/prueba_C/sfx.wav
"""
import os
import wave

import numpy as np

SR = 48000
DUR = 15.0
N = int(SR * DUR)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "prueba_C", "sfx.wav")
rng = np.random.default_rng(20261221)

L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)


def add(sig, t0, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR))
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    gl = gain * min(1.0, 1.0 - pan)
    gr = gain * min(1.0, 1.0 + pan)
    L[i0:i0 + n] += sig[:n] * gl
    R[i0:i0 + n] += sig[:n] * gr


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def onepole_lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def onepole_hp(x, fc):
    return x - onepole_lp(x, fc)


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def reverb(x, taps=((0.045, 0.32), (0.09, 0.2), (0.15, 0.12), (0.23, 0.07))):
    y = x.copy()
    for dly, g in taps:
        k = int(dly * SR)
        y[k:] += x[: len(x) - k] * g
    return y


def hit(pitch=1.0, gain=1.0, dur=0.9):
    t = tvec(dur)
    # cuerpo grave con caída de tono
    f = 46 * pitch + 95 * pitch * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.105) + 0.35 * np.sin(2 * ph) * np.exp(-t / 0.05)
    # golpe de transiente (ruido filtrado)
    n = noise(dur)
    click = onepole_hp(n, 1800) * np.exp(-t / 0.008)
    slap = onepole_lp(n, 900) * np.exp(-t / 0.03) * 0.6
    # chasquido metálico tipo cómic
    metal = np.sin(2 * np.pi * 2350 * pitch * t) * np.exp(-t / 0.02) * 0.12
    y = body * 1.0 + click * 0.55 + slap * 0.5 + metal
    y = reverb(y)
    y /= np.max(np.abs(y)) + 1e-9
    return y * gain


def soft_thup(pitch=1.0, gain=1.0, dur=0.35):
    t = tvec(dur)
    f = 85 * pitch + 120 * pitch * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / 0.06) + 0.25 * onepole_lp(noise(dur), 1400) * np.exp(-t / 0.025)
    y = reverb(y, taps=((0.05, 0.2), (0.11, 0.1)))
    y /= np.max(np.abs(y)) + 1e-9
    return y * gain


def whoosh(dur=0.36, gain=1.0, up=True):
    t = tvec(dur)
    n = noise(dur)
    # barrido de filtro paso bajo en 4 tramos aproximados
    segs = 4
    y = np.zeros_like(n)
    for s in range(segs):
        u = s / (segs - 1)
        fc = 350 + 2600 * (u if up else (1 - u))
        a, b = int(s * len(n) / segs), int((s + 1) * len(n) / segs)
        y[a:b] = onepole_lp(n, fc)[a:b]
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    y *= env
    y /= np.max(np.abs(y)) + 1e-9
    return y * gain


def kick(gain=1.0, dur=0.5):
    t = tvec(dur)
    f = 48 + 150 * np.exp(-t / 0.022)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.075)
    slap = onepole_lp(noise(dur), 2600) * np.exp(-t / 0.006) * 1.1
    thwack = np.sin(2 * np.pi * 320 * t) * np.exp(-t / 0.018) * 0.35
    y = body + slap + thwack
    y = reverb(y, taps=((0.04, 0.18), (0.09, 0.08)))
    y /= np.max(np.abs(y)) + 1e-9
    return y * gain


def net(gain=1.0, dur=0.8):
    t = tvec(dur)
    n = noise(dur)
    swish = onepole_lp(onepole_hp(n, 300), 2400)
    flutter = 1 + 0.45 * np.sin(2 * np.pi * 24 * t) * np.exp(-t / 0.18)
    swish = swish * np.exp(-t / 0.16) * flutter
    thud = np.sin(2 * np.pi * (55 + 60 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.06) * 0.8
    y = swish + thud
    y = reverb(y, taps=((0.05, 0.2), (0.12, 0.1)))
    y /= np.max(np.abs(y)) + 1e-9
    return y * gain


def main():
    global L, R
    # ambiente: viento suave + zumbido cálido muy bajo
    t = np.arange(N) / SR
    w = onepole_lp(rng.standard_normal(N), 380)
    w2 = onepole_lp(rng.standard_normal(N), 300)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t + 0.4)
    L += w * 0.05 * lfo
    R += w2 * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * t + 1.7))
    drone = 0.022 * np.sin(2 * np.pi * 55 * t) + 0.012 * np.sin(2 * np.pi * 82.5 * t + 0.3)
    L += drone
    R += drone

    # transiciones suaves entre planos
    add(whoosh(0.34, 0.26), 1.84, pan=-0.2)
    add(whoosh(0.34, 0.24), 6.36, pan=0.2)
    add(whoosh(0.3, 0.22), 13.16, pan=-0.15)

    # cambio de pose del ojeador 2
    add(soft_thup(1.15, 0.42), 237 / 30, pan=0.2)
    add(whoosh(0.16, 0.16, up=False), 237 / 30 - 0.12, pan=0.2)

    # golpes de las viñetas de impacto (entrada/salida)
    add(hit(1.0, 0.9), 285 / 30, pan=-0.1)
    add(hit(0.88, 1.0), 315 / 30, pan=0.05)
    add(hit(0.92, 1.0), 347 / 30, pan=0.1)
    # chute y red
    add(kick(0.95), 357 / 30, pan=0.15)
    add(whoosh(0.55, 0.2, up=False), 357 / 30 + 0.08, pan=0.0)
    add(net(0.8), 383 / 30, pan=-0.1)

    # master: limitador suave
    peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
    print("peak antes de limitar:", round(float(peak), 3))
    g = 0.92 / peak if peak > 0.92 else 1.0
    L2, R2 = L * g, R * g
    L2 = np.tanh(L2 * 1.1) / 1.1
    R2 = np.tanh(R2 * 1.1) / 1.1
    st = np.stack([L2, R2], axis=1)
    pcm = np.clip(st * 32767.0, -32768, 32767).astype(np.int16)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with wave.open(OUT, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print("OK", OUT, "dur %.3f s" % (len(pcm) / SR), "peak final %.3f" % float(np.max(np.abs(st))))


if __name__ == "__main__":
    main()
