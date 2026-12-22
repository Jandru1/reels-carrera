#!/usr/bin/env python3
"""Fase 2: recorta las capas croma de OpenRouter, las alinea sobre la ilustración original y monta
las carpetas de tarea de la skill banana3-25d-parallax (layers/L1.png.. + qa/qa_recomp.png).

Uso: .venv-img/bin/python -I scripts/capas_fase2.py
Entrada: out/fase2_25d/raw/<pX_Ln_nombre>.png  y  out/storyboard_v2/0X_*.png
Salida : out/fase2_25d/tasks/pX/layers/L*.png  +  out/fase2_25d/tasks/pX/qa/qa_recomp.jpg  + out/fase2_25d/capas.json
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, "out", "fase2_25d")
RAW = os.path.join(BASE, "raw")
TASKS = os.path.join(BASE, "tasks")

PLANES = {
    "p1": {"orig": "01_closeup_determinacion", "layers": [
        ("L1", "p1_L1_fondo", "fondo"), ("L2", "p1_L2_chico", "croma")]},
    "p2": {"orig": "02_general_corriendo", "layers": [
        ("L1", "p2_L1_fondo", "fondo"), ("L2", "p2_L2_jugador", "croma"), ("L3", "p2_L3_balon", "croma")]},
    "p3": {"orig": "03_ojeadores_grada", "layers": [
        ("L1", "p3_L1_fondo", "fondo"), ("L2", "p3_L2_ojeadores", "croma")]},
    "p4": {"orig": "04_chute_lateral", "layers": [
        ("L1", "p4_L1_fondo", "fondo"), ("L2", "p4_L2_jugador", "croma"), ("L3", "p4_L3_balon", "croma")]},
    "p5": {"orig": "05_balon_en_red", "layers": [
        ("L1", "p5_L1_fondo", "fondo"), ("L2", "p5_L2_balon", "croma")]},
}


def key_green(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    ex = g - np.maximum(r, b)
    alpha = np.clip((70.0 - ex) / (70.0 - 35.0), 0.0, 1.0)
    g2 = np.where(ex > 12, np.maximum(r, b) + 12 * np.clip(1 - alpha, 0, 1), g)
    g2 = np.minimum(g2, np.maximum(r, b) + 14)
    out = np.stack([r, g2, b, alpha * 255.0], axis=-1).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def clean_alpha(rgba, min_frac=0.004):
    """Quita motas sueltas de verde mal recortado (componentes conexas diminutas)."""
    arr = np.asarray(rgba).copy()
    mask = (arr[..., 3] > 96).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    keep = np.zeros(n, dtype=bool)
    tot = mask.sum()
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > min_frac * tot:
            keep[i] = True
    km = keep[lab]
    km = cv2.dilate(km.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    arr[..., 3] = np.where(km, arr[..., 3], 0)
    return Image.fromarray(arr, "RGBA")


def bbox_alpha(im, thr=24, pad=4):
    bb = im.getchannel("A").point(lambda v: 255 if v > thr else 0).getbbox()
    if not bb:
        return None
    x0, y0, x1, y1 = bb
    return max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)


def align(tmpl_rgba, orig_rgb):
    """Busca escala y posición del recorte dentro de la ilustración original (bordes + máscara)."""
    H, W = orig_rgb.shape[:2]
    gray = cv2.cvtColor(orig_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    eo = cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(gray, (0, 0), 1.5), cv2.CV_32F)), (0, 0), 1.0)
    eo = np.minimum(eo, 60.0)
    best = None
    scales = [1.0] if os.environ.get("SIN_ESCALA") else [round(0.70 + 0.02 * i, 3) for i in range(31)]
    for s in scales:
        w = int(round(tmpl_rgba.width * s))
        h = int(round(tmpl_rgba.height * s))
        if w >= W or h >= H or w < 12 or h < 12:
            continue
        t = np.asarray(tmpl_rgba.resize((w, h), Image.LANCZOS))
        tg = cv2.cvtColor(t[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32)
        te = cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(tg, (0, 0), 1.5), cv2.CV_32F)), (0, 0), 1.0)
        te = np.minimum(te, 60.0)
        mask = cv2.erode((t[..., 3] > 128).astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
        if mask.sum() < 255 * 20:
            continue
        r = cv2.matchTemplate(eo, te, cv2.TM_CCORR_NORMED, mask=mask)
        r = np.nan_to_num(r, nan=-1, posinf=-1, neginf=-1)
        _, mx, _, loc = cv2.minMaxLoc(r)
        if best is None or mx > best[0]:
            best = (float(mx), float(s), int(loc[0]), int(loc[1]))
    return best


def main():
    only = set(sys.argv[1:])
    meta_path = os.path.join(BASE, "capas.json")
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for pid, cfg in PLANES.items():
        if only and pid not in only:
            continue
        tdir = os.path.join(TASKS, pid)
        ldir = os.path.join(tdir, "layers")
        qdir = os.path.join(tdir, "qa")
        os.makedirs(ldir, exist_ok=True)
        os.makedirs(qdir, exist_ok=True)
        orig_path = os.path.join(ROOT, "out", "storyboard_v2", cfg["orig"] + ".png")
        orig = Image.open(orig_path).convert("RGB")
        OW, OH = orig.size
        orig_rgb = np.asarray(orig)
        comp = None
        meta[pid] = meta.get(pid, {})
        for lid, raw, kind in cfg["layers"]:
            rp = os.path.join(RAW, raw + ".png")
            if not os.path.exists(rp):
                print(pid, lid, "FALTA", raw)
                continue
            if kind == "fondo":
                im = Image.open(rp).convert("RGB").resize((OW, OH), Image.LANCZOS)
                im.save(os.path.join(ldir, lid + ".png"))
                comp = np.asarray(im).astype(np.float32)
                meta[pid][lid] = {"raw": raw, "kind": kind}
                print(pid, lid, "fondo OK")
                continue
            keyed = clean_alpha(key_green(rp))
            if keyed.size != (OW, OH):
                keyed = keyed.resize((OW, OH), Image.LANCZOS)
            bb = bbox_alpha(keyed)
            if bb is None:
                print(pid, lid, "SIN SUJETO", raw)
                continue
            tmpl = keyed.crop(bb)
            best = align(tmpl, orig_rgb)
            canvas = Image.new("RGBA", (OW, OH), (0, 0, 0, 0))
            if best is None:
                print(pid, lid, "sin alineación", raw)
                continue
            score, s, x, y = best
            tw, th = int(round(tmpl.width * s)), int(round(tmpl.height * s))
            t = tmpl.resize((tw, th), Image.LANCZOS)
            canvas.paste(t, (x, y))
            canvas.save(os.path.join(ldir, lid + ".png"))
            meta[pid][lid] = {"raw": raw, "kind": kind, "score": round(score, 4), "scale": s, "x": x, "y": y,
                              "w": tw, "h": th, "bbox_croma": bb,
                              "desplazamiento_nativo": [x - bb[0], y - bb[1]]}
            print(pid, lid, "score", round(score, 3), "escala", s, "pos", x, y, "tam", tw, th, "desplaz nativo", x - bb[0], y - bb[1])
            if comp is not None:
                c = Image.fromarray(comp.astype(np.uint8), "RGB").convert("RGBA")
                c.alpha_composite(canvas)
                comp = np.asarray(c.convert("RGB")).astype(np.float32)
        if comp is not None:
            side = Image.new("RGB", (OW * 2, OH))
            side.paste(orig, (0, 0))
            side.paste(Image.fromarray(comp.astype(np.uint8), "RGB"), (OW, 0))
            side.thumbnail((1400, 1240))
            side.save(os.path.join(qdir, "qa_recomp.jpg"), quality=86)
        json.dump(meta, open(meta_path, "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
