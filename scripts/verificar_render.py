#!/usr/bin/env python3
"""Verificación automática de un vídeo renderizado.

Falla (exit 1) si:
  - hay fotogramas casi negros (medio o muy oscuros), o
  - algún segmento (por defecto 2 s, como las animaciones del catálogo) no tiene
    movimiento: comparando fotogramas consecutivos dentro del segmento.

Uso:
  python3 scripts/verificar_render.py <video.mp4> [--segmento 2] [--fps 5] [--ancho 64]

Requiere solo ffmpeg/ffprobe y la librería estándar de Python.
"""
import argparse
import json
import subprocess
import sys


def info_video(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height:format=duration",
        "-of", "json", path,
    ])
    d = json.loads(out)
    s = d["streams"][0]
    dur = float(d["format"].get("duration", 0))
    return int(s["width"]), int(s["height"]), dur


def leer_frames(path, fps, ancho, alto):
    """Devuelve lista de frames (bytes en escala de grises, ancho*alto)."""
    cmd = [
        "ffmpeg", "-v", "error", "-i", path,
        "-vf", f"fps={fps},scale={ancho}:{alto}:flags=area",
        "-f", "rawvideo", "-pix_fmt", "gray", "-",
    ]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    size = ancho * alto
    frames = []
    while True:
        buf = p.stdout.read(size)
        if len(buf) < size:
            break
        frames.append(buf)
    err = p.stderr.read().decode(errors="replace")
    p.wait()
    if p.returncode not in (0, None) and not frames:
        raise RuntimeError(f"ffmpeg falló: {err.strip()}")
    return frames


def media(frame):
    return sum(frame) / len(frame)


def casi_negro(frame):
    """Casi negro si la media global es muy baja (<35/255) o hay <1,5% de píxeles claros (>=80)."""
    m = media(frame)
    claros = sum(1 for v in frame[::3] if v >= 80)
    frac_claros = claros / len(frame[::3])
    return m < 35 or frac_claros < 0.015, m, frac_claros


def diff_medio(a, b):
    # muestreo para velocidad
    sa, sb = a[::3], b[::3]
    return sum(abs(x - y) for x, y in zip(sa, sb)) / len(sa)


def main():
    ap = argparse.ArgumentParser(description="Verifica que un render no tenga fotogramas negros ni segmentos congelados")
    ap.add_argument("video")
    ap.add_argument("--segmento", type=float, default=2.0, help="duración de cada animación en segundos (0 = vídeo entero)")
    ap.add_argument("--fps", type=float, default=5.0, help="fps de muestreo para analizar")
    ap.add_argument("--ancho", type=int, default=64)
    ap.add_argument("--min-mov", type=float, default=0.35, help="diferencia media mínima entre fotogramas consecutivos")
    ap.add_argument("--min-mov-max", type=float, default=1.2, help="diferencia máxima mínima dentro del segmento")
    args = ap.parse_args()

    W, H, dur = info_video(args.video)
    if W <= 0 or H <= 0 or dur <= 0:
        print(f"FALLO: no se pudo leer el vídeo {args.video}")
        return 1
    ancho = args.ancho
    alto = max(2, int(round(ancho * H / W / 2)) * 2)
    frames = leer_frames(args.video, args.fps, ancho, alto)
    if not frames:
        print("FALLO: no se extrajeron fotogramas")
        return 1

    fallos = []

    # 1) fotogramas casi negros
    negros = []
    for i, f in enumerate(frames):
        mal, m, frac = casi_negro(f)
        if mal:
            negros.append((i / args.fps, m, frac))
    if negros:
        muestra = ", ".join(f"t={t:.1f}s (media {m:.1f}, claros {frac*100:.1f}%)" for t, m, frac in negros[:8])
        fallos.append(f"{len(negros)} fotogramas casi negros: {muestra}")

    # 2) movimiento por segmento (diffs solo dentro del segmento)
    fps = args.fps
    if args.segmento > 0:
        seg_frames = max(1, int(round(args.segmento * fps)))
    else:
        seg_frames = len(frames)
    diffs = [diff_medio(frames[i], frames[i - 1]) for i in range(1, len(frames))]
    congelados = []
    movs = []
    for s in range(0, len(frames), seg_frames):
        e = min(s + seg_frames, len(frames))
        # diffs entre frames dentro de [s, e): índices de diff i (frame i vs i-1) con s < i < e
        ds = diffs[s:e - 1] if e - s > 1 else []
        if len(ds) >= 2:
            mx, avg = max(ds), sum(ds) / len(ds)
            movs.append((s / fps, mx, avg))
            if mx < args.min_mov_max or avg < args.min_mov:
                congelados.append((s / fps, mx, avg))
    if congelados:
        detalle = ", ".join(f"t={t:.1f}s (max {mx:.2f}, media {avg:.2f})" for t, mx, avg in congelados)
        fallos.append(f"{len(congelados)} segmentos SIN movimiento: {detalle}")

    print(f"Vídeo: {args.video}  ({W}x{H}, {dur:.1f}s, {len(frames)} fotogramas analizados a {fps:g} fps)")
    print(f"Segmentos analizados: {len(movs)}; movimiento medio máx/med: " + (
        f"{max(m[1] for m in movs):.2f}/{sum(m[2] for m in movs)/len(movs):.2f}" if movs else "n/d"))
    if fallos:
        print("FALLO:")
        for f in fallos:
            print("  - " + f)
        return 1
    print("OK: sin fotogramas casi negros y todas las animaciones tienen movimiento.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
