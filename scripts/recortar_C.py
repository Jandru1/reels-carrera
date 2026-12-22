#!/usr/bin/env python3
"""Recorta el fondo verde croma de las poses de la prueba C y separa componentes (p. ej. el balón).

Uso: .venv-img/bin/python -I scripts/recortar_C.py
Entrada: out/prueba_C_img/*.png  ->  Salida: public/prueba_C/<nombre>.png (RGBA) + metadatos en out/prueba_C_img/cut.json
"""
import json
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "out", "prueba_C_img")
DST = os.path.join(ROOT, "public", "prueba_C")
os.makedirs(DST, exist_ok=True)

POSES = ["04_pose_corriendo", "05_pose_chutando", "06_pose_ojeador1", "07_pose_ojeador2_senala", "08_pose_ojeador2_neutro"]


def key_green(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # exceso de verde: cuanto más verde que rojo/azul, más fondo
    ex = g - np.maximum(r, b)
    # borde suave entre 35 y 75 de exceso
    alpha = np.clip((70.0 - ex) / (70.0 - 35.0), 0.0, 1.0)
    # despill: quitar el verde que tiñe los bordes semitransparentes y el halo
    g2 = np.where(ex > 12, np.maximum(r, b) + 12 * np.clip(1 - alpha, 0, 1) + 0 * g, g)
    # halo verde en píxeles opacos cercanos al borde: limitar el exceso a ~14
    g2 = np.minimum(g2, np.maximum(r, b) + 14)
    out = np.stack([r, g2, b, alpha * 255.0], axis=-1).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def components(mask, scale=8):
    """Etiquetas de componentes conexas sobre la máscara reducida (vecindad de 4). Devuelve (labels_small, sizes)."""
    h, w = mask.shape
    hs, ws = h // scale, w // scale
    small = mask[: hs * scale, : ws * scale].reshape(hs, scale, ws, scale).mean(axis=(1, 3)) > 0.5
    lab = np.zeros((hs, ws), dtype=np.int32)
    sizes = [0]
    cur = 0
    for y0 in range(hs):
        for x0 in range(ws):
            if small[y0, x0] and lab[y0, x0] == 0:
                cur += 1
                q = deque([(y0, x0)])
                lab[y0, x0] = cur
                n = 0
                while q:
                    y, x = q.popleft()
                    n += 1
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < hs and 0 <= xx < ws and small[yy, xx] and lab[yy, xx] == 0:
                            lab[yy, xx] = cur
                            q.append((yy, xx))
                sizes.append(n)
    return lab, sizes, scale


def crop_rgba(im, pad=12):
    bb = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb:
        return None, None
    x0, y0, x1, y1 = bb
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(im.width, x1 + pad), min(im.height, y1 + pad)
    return im.crop((x0, y0, x1, y1)), (x0, y0, x1, y1)


def main():
    meta = {}
    for name in POSES:
        im = key_green(os.path.join(SRC, name + ".png"))
        arr = np.asarray(im)
        mask = arr[..., 3] > 128
        lab, sizes, sc = components(mask)
        order = sorted(range(1, len(sizes)), key=lambda i: -sizes[i])
        comps = []
        for rank, ci in enumerate(order):
            frac = sizes[ci] * sc * sc / mask.sum()
            if frac < 0.02:  # ruido
                continue
            # máscara a resolución completa: dilatar etiqueta pequeña
            small = (lab == ci).astype(np.uint8) * 255
            up = np.asarray(Image.fromarray(small).resize((lab.shape[1] * sc, lab.shape[0] * sc), Image.NEAREST))
            full = np.zeros_like(arr[..., 3])
            hh, ww = min(up.shape[0], arr.shape[0]), min(up.shape[1], arr.shape[1])
            full[:hh, :ww] = up[:hh, :ww]
            # dilatar 1 bloque para no cortar bordes
            dil = np.asarray(Image.fromarray(full).resize((lab.shape[1], lab.shape[0]), Image.BOX))
            big = np.asarray(Image.fromarray((dil > 0).astype(np.uint8) * 255).resize((lab.shape[1] * sc, lab.shape[0] * sc), Image.NEAREST))
            keep = np.zeros_like(arr[..., 3])
            k = np.zeros_like(arr[..., 3])
            k[:hh, :ww] = big[:hh, :ww]
            keep = (k > 0)
            comp = arr.copy()
            comp[~keep, 3] = 0
            cim = Image.fromarray(comp, "RGBA")
            cim, bb = crop_rgba(cim)
            comps.append({"rank": rank, "frac": round(float(frac), 4), "bbox": bb, "size": cim.size, "img": cim})
        meta[name] = []
        for c in comps:
            suffix = "" if c["rank"] == 0 else f"_comp{c['rank']}"
            fn = name + suffix + ".png"
            c["img"].save(os.path.join(DST, fn))
            meta[name].append({"file": fn, "frac": c["frac"], "bbox": c["bbox"], "size": c["size"]})
            print(fn, c["size"], "frac", c["frac"], "bbox", c["bbox"])
    json.dump(meta, open(os.path.join(SRC, "cut.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
