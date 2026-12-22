"""
Convierte un fotograma del vídeo 3D (chute) en viñeta de cómic, sin IA:
  - colores más intensos y posterizados (colores planos)
  - contorno de tinta (Canny + dilatado)
  - trama de puntos Ben-Day en sombras y medios tonos
  - líneas de velocidad radiales en el cielo (sin tapar al personaje)
  - marco de viñeta (margen crema + borde negro)
Uso: python scripts/vineta_comic.py entrada.png salida.png
"""
import sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
rng = np.random.default_rng(7)
INK = np.array([0.10, 0.06, 0.13])  # tinta morada oscura


def comic(src: str, dst: str):
    raw = np.asarray(Image.open(src).convert("RGB"))
    assert raw.shape[1] == W and raw.shape[0] == H, raw.shape

    # 1) suavizar el sombreado 3D y aplanar a colores de cómic (más vivos, saturados y claros)
    flat = cv2.bilateralFilter(raw, 9, 60, 9)
    hsv = cv2.cvtColor(flat, cv2.COLOR_RGB2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.50 + 10, 0, 255)
    hsv[..., 2] = np.clip((hsv[..., 2] / 255.0) ** 0.72 * 1.18 * 255, 0, 255)
    rgb = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32) / 255.0
    levels = 7
    rgb = np.round(rgb * (levels - 1)) / (levels - 1)
    img = rgb.copy()

    # 2) trama de puntos Ben-Day (retícula girada 24°): puntos oscuros en sombras/medios tonos
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    th = np.deg2rad(24)
    u = xx * np.cos(th) + yy * np.sin(th)
    v = -xx * np.sin(th) + yy * np.cos(th)
    period = 11.0
    dist = np.sqrt(((u % period) - period / 2) ** 2 + ((v % period) - period / 2) ** 2)
    gray = cv2.cvtColor((img * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    lum = cv2.GaussianBlur(gray, (0, 0), 3.0)
    cov = np.clip((0.66 - lum) / 0.55, 0, 1) ** 1.0 * 0.30  # cobertura del punto (0 en luces, 0,30 en sombras)
    rad = np.sqrt(cov / np.pi) * period
    dots = cv2.GaussianBlur((dist < rad).astype(np.float32), (0, 0), 0.45)
    a = (dots * 0.55)[..., None]
    img = img * (1 - a) + (img * 0.55 + INK * 0.45) * a  # punto = versión oscura del color local

    # 3) líneas de velocidad radiales: salen del balón/impacto hacia el cielo, sin tapar al muñeco
    focus = (520.0, 1430.0)
    speed = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(speed)
    for i in range(54):
        ang = rng.uniform(-np.pi * 1.02, np.pi * 0.02)  # abanico superior
        r0 = rng.uniform(260, 900)
        r1 = 2600
        w0 = rng.uniform(0.0008, 0.0028)
        w1 = rng.uniform(0.003, 0.011)
        a0, a1 = ang - w0, ang + w0
        b0, b1 = ang - w1, ang + w1
        pts = [
            (focus[0] + r0 * np.cos(a0), focus[1] + r0 * np.sin(a0)),
            (focus[0] + r1 * np.cos(b0), focus[1] + r1 * np.sin(b0)),
            (focus[0] + r1 * np.cos(b1), focus[1] + r1 * np.sin(b1)),
            (focus[0] + r0 * np.cos(a1), focus[1] + r0 * np.sin(a1)),
        ]
        d.polygon(pts, fill=255)
    # exclusión: elipse del muñeco (girada) y círculo del balón
    ex, ey, erx, ery, eang = 700.0, 1070.0, 250.0, 470.0, np.deg2rad(-14)
    dx, dy = xx - ex, yy - ey
    ux = dx * np.cos(eang) + dy * np.sin(eang)
    uy = -dx * np.sin(eang) + dy * np.cos(eang)
    excl = ((ux / erx) ** 2 + (uy / ery) ** 2 < 1.0) | (((xx - 520) ** 2 + (yy - 1430) ** 2) < 150 ** 2)
    sm = np.asarray(speed.filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255.0
    sm[excl] = 0
    # líneas solo en el cielo (arriba del horizonte): el suelo queda limpio
    sm *= np.clip((900 - yy) / 220.0, 0, 1)
    img = img * (1 - 0.86 * sm[..., None]) + INK * 0.86 * sm[..., None]
    # chispas cortas alrededor del balón (impacto del chute)
    burst = Image.new("L", (W, H), 0)
    db = ImageDraw.Draw(burst)
    for i in range(20):
        ang = rng.uniform(0, 2 * np.pi)
        r0 = rng.uniform(165, 205)
        r1 = rng.uniform(230, 360)
        w = rng.uniform(0.012, 0.03)
        db.polygon([
            (focus[0] + r0 * np.cos(ang - w), focus[1] + r0 * np.sin(ang - w)),
            (focus[0] + r1 * np.cos(ang), focus[1] + r1 * np.sin(ang)),
            (focus[0] + r0 * np.cos(ang + w), focus[1] + r0 * np.sin(ang + w)),
        ], fill=255)
    bm = np.asarray(burst.filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255.0
    bm[excl] = 0
    img = img * (1 - 0.82 * bm[..., None]) + INK * 0.82 * bm[..., None]

    # 4) contorno de tinta: Canny sobre la imagen muy suavizada (solo contornos principales)
    g8 = (np.clip(img, 0, 1) * 255).astype(np.uint8)
    sm_img = cv2.bilateralFilter(g8, 13, 75, 11)
    gray2 = cv2.cvtColor(sm_img, cv2.COLOR_RGB2GRAY)
    edges = cv2.Canny(gray2, 80, 170)
    edges = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8))
    edges = cv2.dilate(edges, np.ones((3, 3), np.uint8), iterations=1)
    edges = cv2.GaussianBlur(edges, (0, 0), 0.5).astype(np.float32) / 255.0
    img = img * (1 - 0.88 * edges[..., None]) + INK * 0.88 * edges[..., None]

    # 5) marco de viñeta: margen crema + borde negro grueso + filete interior
    base = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    cream = (244, 234, 214)
    ink_frame = (16, 10, 18)
    m0, m1 = 34, 58
    out = Image.new("RGB", (W, H), cream)
    out.paste(base.crop((m1, m1, W - m1, H - m1)), (m1, m1))
    dr = ImageDraw.Draw(out)
    dr.rectangle([m0, m0, W - m0 - 1, H - m0 - 1], outline=ink_frame, width=12)
    dr.rectangle([m1 - 4, m1 - 4, W - m1 + 3, H - m1 + 3], outline=ink_frame, width=6)

    out.save(dst)
    print("guardada", dst, out.size)


if __name__ == "__main__":
    comic(sys.argv[1], sys.argv[2])
