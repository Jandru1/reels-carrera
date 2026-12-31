#!/usr/bin/env python3
"""Verificación automática ampliada de un vídeo renderizado (idea 10 de ideas_thuann.md).

Falla (exit 1) si:
  - hay fotogramas casi negros (media < 35/255 o < 1,5 % de píxeles claros),
  - hay fotogramas casi blancos no planificados (destello, viñeta de cómic o ruleta sí lo están),
  - algún segmento (2 s por defecto) no tiene movimiento,
  - hay tramos congelados (fotogramas casi idénticos durante 1 s o más),
  - hay saltos bruscos entre fotogramas consecutivos ("pops" / cortes no previstos) fuera de los
    cortes de plano y de los movimientos rápidos de cámara planificados,
  - el audio tiene silencios largos (> 1,5 s) o la sonoridad integrada EBU R128 se sale de rango.

Avisa (no falla) si:
  - la luminancia media del vídeo o la de algún plano se sale del objetivo 100-130/255,
  - la saturación media es muy baja (< 0,08, aspecto apagado).

Mide por fotograma (a 5 fps por defecto): luminancia media, desviación típica, saturación media y
movimiento (diferencia media con el fotograma anterior). Con --props (o --guion) da estadísticas
por plano y conoce los cortes y movimientos de cámara planificados. Con --hojas crea hojas de
contacto cada 2 s con el tiempo y el número de fotograma impresos (ffmpeg + swift/CoreGraphics).
Solo usa ffmpeg/ffprobe y la librería estándar de Python (sin numpy ni Pillow).

Uso:
  python3 scripts/verificar_render.py <video.mp4> [--props assets/audio/motor/props_x.json]
        [--guion guiones/x.json] [--hojas] [--hoja-dir out/verificacion]
"""
import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile

FPS_VIDEO = 30


# ---------------------------------------------------------------- vídeo y métricas
def info_video(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration",
        "-of", "json", path,
    ])
    d = json.loads(out)
    v = next((s for s in d["streams"] if s.get("codec_type") == "video"), None)
    if not v:
        return 0, 0, 0.0, False
    dur = float(d["format"].get("duration", 0))
    con_audio = any(s.get("codec_type") == "audio" for s in d["streams"])
    return int(v["width"]), int(v["height"]), dur, con_audio


def leer_rgb(path, fps, ancho, alto):
    """Fotogramas en rgb24 a tamaño reducido (lista de bytes de ancho*alto*3)."""
    cmd = [
        "ffmpeg", "-v", "error", "-i", path,
        "-vf", f"fps={fps},scale={ancho}:{alto}:flags=area",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    size = ancho * alto * 3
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


def metricas(rgb, ancho, alto):
    """Devuelve (luminancia media, desviación, saturación media, lista de luminancias muestreadas)."""
    ys = []
    sats = []
    for y in range(0, alto, 2):
        base = y * ancho * 3
        for x in range(0, ancho, 2):
            i = base + x * 3
            r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
            ys.append(0.2126 * r + 0.7152 * g + 0.0722 * b)
            mx, mn = max(r, g, b), min(r, g, b)
            sats.append((mx - mn) / mx if mx > 0 else 0.0)
    n = len(ys)
    m = sum(ys) / n
    sd = math.sqrt(sum((v - m) ** 2 for v in ys) / n)
    return m, sd, sum(sats) / n, ys


def diff_medio(a, b):
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def mediana(v):
    s = sorted(v)
    n = len(s)
    if n == 0:
        return 0.0
    return s[n // 2] if n % 2 else 0.5 * (s[n // 2 - 1] + s[n // 2])


# ---------------------------------------------------------------- línea de tiempo del guion
def linea_tiempo(props):
    """Segmentos (inicio, fin, nombre, plano) y cortes planificados a partir de props o guion."""
    guion = props.get("guion", props)
    planos = guion.get("planos", []) if isinstance(guion, dict) else []
    intro = props.get("intro") if isinstance(props.get("intro"), dict) else None
    ruleta = guion.get("ruleta") if isinstance(guion, dict) else None
    dec = guion.get("decision") if isinstance(guion, dict) else None
    fr = lambda x: max(1, round(float(x) * FPS_VIDEO))
    segs, cursor = [], 0
    for i, p in enumerate(planos):
        n = fr(p.get("duracion", 0)) + (fr(intro.get("duracion", 0)) if (i == 0 and intro) else 0)
        seg = {"nombre": f"plano {i + 1}", "ini": cursor / FPS_VIDEO, "fin": (cursor + n) / FPS_VIDEO, "plano": p}
        if i == 0 and intro:
            seg["intro_fin"] = cursor / FPS_VIDEO + fr(intro.get("duracion", 0)) / FPS_VIDEO  # fundido de salida del resumen inicial
        segs.append(seg)
        cursor += n
        if isinstance(ruleta, dict) and ruleta.get("despues_de_plano") == i + 1:
            rn = fr(ruleta.get("duracion", 3.0))
            segs.append({"nombre": "ruleta", "ini": cursor / FPS_VIDEO, "fin": (cursor + rn) / FPS_VIDEO, "plano": None})
            cursor += rn
    if isinstance(dec, dict):
        dn = fr(dec.get("duracion", 3.5))
        segs.append({"nombre": "decisión", "ini": cursor / FPS_VIDEO, "fin": (cursor + dn) / FPS_VIDEO, "plano": None})
        cursor += dn
    cie = guion.get("cierre") if isinstance(guion, dict) else None
    if isinstance(cie, dict):
        cn = fr(cie.get("duracion", 2.5))
        segs.append({"nombre": "cierre", "ini": cursor / FPS_VIDEO, "fin": (cursor + cn) / FPS_VIDEO, "plano": None})
        cursor += cn
    return segs


def cortes_planificados(segs):
    cortes = {round(s["ini"], 3) for s in segs[1:]}
    # cambios de encuadre a mitad de plano (campo "corte" del guion)
    cortes |= {round(s["ini"] + float(s["plano"]["corte"]["en"]), 3) for s in segs if s["plano"] and s["plano"].get("corte")}
    return sorted(cortes)


def blanco_planificado(t, segs):
    """Blancos previstos: destello del guion, destello de viñeta de cómic y tablero de la ruleta."""
    for s in segs:
        ini, fin, p = s["ini"], s["fin"], s["plano"]
        if not (ini - 0.02 <= t <= fin + 0.02):
            continue
        if s["nombre"] == "ruleta":
            return True
        if p is None:
            continue
        if p.get("vineta") and (t <= ini + 0.15 or t >= fin - 0.15):
            return True
        for sfx in p.get("sfx") or []:
            if sfx.get("nombre") == "destello" and ini + float(sfx.get("en", 0)) - 0.1 <= t <= ini + float(sfx.get("en", 0)) + 0.7:
                return True
    return False


def ventanas_rapidas(segs):
    """Tramos en los que se espera un salto grande legítimo por un movimiento de cámara rápido."""
    v = []
    for s in segs:
        p, ini, dur = s["plano"], s["ini"], s["fin"] - s["ini"]
        if "intro_fin" in s:
            # el resumen inicial se funde en sus últimos 3 fotogramas (0,1 s): salto legítimo de luz
            v.append((s["intro_fin"] - 0.35, s["intro_fin"] + 0.1))
        if s["nombre"] in ("decisión", "ruleta", "cierre"):
            # pantallas de interfaz animadas (tarjetas A/B, botón, giro de la ruleta, cierre): sus saltos son de diseño
            v.append((ini - 0.1, s["fin"] + 0.1))
            continue
        if not p:
            continue
        cam = p.get("camara")
        if cam == "zoom_seco":
            v.append((ini - 0.05, ini + 0.15 * dur + 0.15))
        elif cam == "latigo":
            v.append((ini + 0.08 * dur, ini + 0.72 * dur + 0.1))
        elif cam == "descenso_esquina":
            v.append((ini, ini + 0.35 * dur))
    return v


# ---------------------------------------------------------------- audio
def analizar_audio(path, silencio_s):
    """Sonoridad integrada EBU R128 (LUFS), pico real (dBFS) y silencios largos."""
    r = subprocess.run([
        "ffmpeg", "-hide_banner", "-nostats", "-i", path, "-map", "0:a:0",
        "-af", "ebur128=peak=true", "-f", "null", "-",
    ], capture_output=True, text=True)
    txt = r.stderr or ""
    lufs = re.findall(r"I:\s+(-?[\d.]+)\s+LUFS", txt)
    lra = re.findall(r"LRA:\s+(-?[\d.]+)\s+LU", txt)
    pico = re.findall(r"Peak:\s+(-?[\d.]+)\s+dBFS", txt)
    res = {
        "lufs": float(lufs[-1]) if lufs else None,
        "lra": float(lra[-1]) if lra else None,
        "pico": float(pico[-1]) if pico else None,
        "silencios": [],
    }
    r2 = subprocess.run([
        "ffmpeg", "-hide_banner", "-nostats", "-i", path, "-map", "0:a:0",
        "-af", f"silencedetect=noise=-45dB:d={silencio_s}", "-f", "null", "-",
    ], capture_output=True, text=True)
    t2 = r2.stderr or ""
    inicios = [float(x) for x in re.findall(r"silence_start:\s+(-?[\d.]+)", t2)]
    fines = re.findall(r"silence_end:\s+(-?[\d.]+)", t2)
    for k, ini in enumerate(inicios):
        fin = float(fines[k]) if k < len(fines) else None
        dur = (fin - ini) if fin is not None else None
        res["silencios"].append((ini, fin, dur))
    return res


# ---------------------------------------------------------------- hojas de contacto con número de fotograma
SWIFT_HOJA = r'''
import AppKit
import Foundation

let a = CommandLine.arguments
guard a.count >= 7 else { exit(2) }
let dir = a[1]
let cols = Int(a[2])!, filas = Int(a[3])!
let cada = Double(a[4])!, fps = Double(a[5])!
let prefijo = a[6]
let fm = FileManager.default
let files = ((try? fm.contentsOfDirectory(atPath: dir)) ?? []).filter { $0.hasPrefix("f_") && $0.hasSuffix(".jpg") }.sorted()
guard !files.isEmpty else { exit(3) }
let porHoja = cols * filas
var hoja = 0
var idx = 0
while idx < files.count {
    let trozo = Array(files[idx..<min(idx + porHoja, files.count)])
    var cw = 270.0, ch = 480.0
    if let p = NSImage(contentsOfFile: dir + "/" + trozo[0]), p.size.width > 0 {
        ch = p.size.height * (cw / p.size.width)
    }
    let W = Int(cw) * cols, H = Int(ch) * filas
    guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { exit(4) }
    rep.size = NSSize(width: W, height: H)
    NSGraphicsContext.saveGraphicsState()
    if let ctx = NSGraphicsContext(bitmapImageRep: rep) { NSGraphicsContext.current = ctx }
    NSColor(white: 0.08, alpha: 1).setFill()
    NSRect(x: 0, y: 0, width: W, height: H).fill()
    let attrs: [NSAttributedString.Key: Any] = [.font: NSFont.boldSystemFont(ofSize: 19), .foregroundColor: NSColor.white]
    for (k, f) in trozo.enumerated() {
        let c = k % cols, r = k / cols
        let x = Double(c) * cw
        let y = Double(H) - Double(r + 1) * ch
        if let img = NSImage(contentsOfFile: dir + "/" + f) {
            img.draw(in: NSRect(x: x, y: y, width: cw, height: ch), from: .zero, operation: .sourceOver, fraction: 1)
        }
        let t = Double(idx + k) * cada
        let frame = Int((t * fps).rounded())
        let ns = String(format: "t=%.1fs  f%d", t, frame) as NSString
        let sz = ns.size(withAttributes: attrs)
        NSColor(white: 0, alpha: 0.68).setFill()
        NSRect(x: x + 4, y: y + ch - sz.height - 10, width: sz.width + 12, height: sz.height + 6).fill()
        ns.draw(at: NSPoint(x: x + 10, y: y + ch - sz.height - 6), withAttributes: attrs)
    }
    NSGraphicsContext.restoreGraphicsState()
    hoja += 1
    if let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.72]) {
        try? data.write(to: URL(fileURLWithPath: prefijo + "_\(hoja).jpg"))
    }
    idx += porHoja
}
'''


def crear_hojas(video, cada, cols, filas, dir_salida):
    stem = os.path.splitext(os.path.basename(video))[0]
    os.makedirs(dir_salida, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="verif_hojas_")
    try:
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", video,
            "-vf", f"fps=1/{cada},scale=270:480", "-q:v", "3", os.path.join(tmp, "f_%04d.jpg"),
        ], check=True)
        prefijo = os.path.join(dir_salida, f"{stem}_contacto")
        swift = shutil.which("swift")
        if swift:
            script = os.path.join(tmp, "componer.swift")
            open(script, "w").write(SWIFT_HOJA)
            r = subprocess.run([swift, script, tmp, str(cols), str(filas), str(cada), str(FPS_VIDEO), prefijo],
                               capture_output=True, text=True)
            if r.returncode == 0:
                return sorted(p for p in os.listdir(dir_salida) if p.startswith(f"{stem}_contacto_"))
            print("AVISO: no se pudieron componer las hojas con swift:", (r.stderr or "").strip()[:200])
        # alternativa sin texto: rejilla simple con ffmpeg
        salida = prefijo + "_1.jpg"
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", video,
            "-vf", f"fps=1/{cada},scale=270:480,tile={cols}x{filas}", "-frames:v", "1", "-q:v", "5", salida,
        ], check=True)
        print("AVISO: hojas sin número de fotograma impreso (swift no disponible)")
        return [os.path.basename(salida)]
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# ---------------------------------------------------------------- principal
def main():
    ap = argparse.ArgumentParser(description="Verificación ampliada de un render (luminancia, saturación, movimiento, pops, audio, hojas)")
    ap.add_argument("video")
    ap.add_argument("--segmento", type=float, default=2.0, help="duración de cada tramo de movimiento en segundos (0 = vídeo entero)")
    ap.add_argument("--fps", type=float, default=5.0, help="fps de muestreo para analizar")
    ap.add_argument("--ancho", type=int, default=64)
    ap.add_argument("--min-mov", type=float, default=0.35, help="diferencia media mínima entre fotogramas consecutivos")
    ap.add_argument("--min-mov-max", type=float, default=1.2, help="diferencia máxima mínima dentro del segmento")
    ap.add_argument("--lum-min", type=float, default=100.0, help="objetivo de luminancia media mínima (0-255)")
    ap.add_argument("--lum-max", type=float, default=130.0, help="objetivo de luminancia media máxima (0-255)")
    ap.add_argument("--pop", type=float, default=9.0, help="salto de luminancia media que se considera pop/corte no previsto")
    ap.add_argument("--congelado", type=float, default=0.08, help="diferencia por debajo de la cual dos fotogramas son casi idénticos")
    ap.add_argument("--congelado-s", type=float, default=1.0, help="duración mínima (s) de un tramo congelado")
    ap.add_argument("--props", help="props del motor (assets/audio/motor/props_<slug>.json) para estadísticas por plano y cortes planificados")
    ap.add_argument("--guion", help="guion JSON (alternativa a --props; sin duración del resumen inicial)")
    ap.add_argument("--cortes", help="cortes planificados en segundos separados por comas (si no hay --props/--guion)")
    ap.add_argument("--sin-audio", action="store_true", help="no analizar el audio")
    ap.add_argument("--lufs-min", type=float, default=-24.0, help="sonoridad integrada mínima en LUFS (aviso de vídeo demasiado bajo)")
    ap.add_argument("--lufs-max", type=float, default=-9.0)
    ap.add_argument("--silencio", type=float, default=1.5, help="duración (s) a partir de la cual un silencio es un fallo")
    ap.add_argument("--hojas", action="store_true", help="crear hojas de contacto cada --hoja-cada segundos con el número de fotograma")
    ap.add_argument("--hoja-dir", default="out/verificacion")
    ap.add_argument("--hoja-cada", type=float, default=2.0)
    ap.add_argument("--hoja-cols", type=int, default=4)
    ap.add_argument("--hoja-filas", type=int, default=3)
    args = ap.parse_args()

    W, H, dur, con_audio = info_video(args.video)
    if W <= 0 or H <= 0 or dur <= 0:
        print(f"FALLO: no se pudo leer el vídeo {args.video}")
        return 1
    ancho = args.ancho
    alto = max(2, int(round(ancho * H / W / 2)) * 2)
    raw = leer_rgb(args.video, args.fps, ancho, alto)
    if not raw:
        print("FALLO: no se extrajeron fotogramas")
        return 1
    fps = args.fps
    n = len(raw)
    lum, desv, sat, ys = [], [], [], []
    for f in raw:
        m, sd, s, y = metricas(f, ancho, alto)
        lum.append(m); desv.append(sd); sat.append(s); ys.append(y)
    diffs = [diff_medio(ys[i], ys[i - 1]) for i in range(1, n)]  # diffs[i-1] = salto entre frame i-1 e i
    t_de = lambda i: i / fps

    # ---- línea de tiempo planificada
    segs, cortes = [], []
    if args.props or args.guion:
        try:
            src = json.load(open(args.props or args.guion, encoding="utf-8"))
            segs = linea_tiempo(src)
            cortes = cortes_planificados(segs)
        except Exception as e:  # noqa: BLE001
            print(f"AVISO: no se pudo leer la línea de tiempo ({e})")
    if args.cortes:
        cortes = sorted({float(x) for x in args.cortes.split(",") if x.strip()})
    rapidas = ventanas_rapidas(segs)

    def cerca_de_corte(t, margen=0.3):
        return any(abs(t - c) <= margen for c in cortes)

    def en_ventana_rapida(t):
        return any(a <= t <= b for a, b in rapidas)

    fallos, avisos = [], []

    # 1) fotogramas casi negros
    negros = []
    for i, m in enumerate(lum):
        frac = sum(1 for v in ys[i][::2] if v >= 80) / len(ys[i][::2])
        if m < 35 or frac < 0.015:
            negros.append((t_de(i), m, frac))
    if negros:
        muestra = ", ".join(f"t={t:.1f}s (media {m:.1f}, claros {frac*100:.1f}%)" for t, m, frac in negros[:8])
        fallos.append(f"{len(negros)} fotogramas casi negros: {muestra}")

    # 2) fotogramas casi blancos no planificados
    blancos, blancos_ok = [], 0
    for i, m in enumerate(lum):
        frac_b = sum(1 for v in ys[i][::2] if v >= 240) / len(ys[i][::2])
        if m > 225 or frac_b > 0.55:
            if blanco_planificado(t_de(i), segs):
                blancos_ok += 1
            else:
                blancos.append((t_de(i), m))
    if blancos:
        muestra = ", ".join(f"t={t:.1f}s (media {m:.0f})" for t, m in blancos[:8])
        fallos.append(f"{len(blancos)} fotogramas casi blancos NO planificados: {muestra}")

    # 3) movimiento por segmento (diffs solo dentro del segmento)
    if args.segmento > 0:
        seg_frames = max(1, int(round(args.segmento * fps)))
    else:
        seg_frames = n
    congelados, movs = [], []
    for s in range(0, n, seg_frames):
        e = min(s + seg_frames, n)
        ds = diffs[s:e - 1] if e - s > 1 else []
        if len(ds) >= 2:
            mx, avg = max(ds), sum(ds) / len(ds)
            movs.append((t_de(s), mx, avg))
            if mx < args.min_mov_max or avg < args.min_mov:
                congelados.append((t_de(s), mx, avg))
    if congelados:
        detalle = ", ".join(f"t={t:.1f}s (max {mx:.2f}, media {avg:.2f})" for t, mx, avg in congelados)
        fallos.append(f"{len(congelados)} segmentos SIN movimiento: {detalle}")

    # 4) tramos congelados (fotogramas casi idénticos durante --congelado-s o más)
    tramos, ini = [], None
    for i in range(1, n):
        if diffs[i - 1] < args.congelado:
            if ini is None:
                ini = i - 1
        else:
            if ini is not None:
                tramos.append((ini, i - 1))
                ini = None
    if ini is not None:
        tramos.append((ini, n - 1))
    largos = [(a, b) for a, b in tramos if (b - a) / fps >= args.congelado_s]
    if largos:
        detalle = ", ".join(f"t={t_de(a):.1f}–{t_de(b):.1f}s" for a, b in largos[:8])
        fallos.append(f"{len(largos)} tramos congelados (≥{args.congelado_s:g} s): {detalle}")

    # 5) pops / cortes no previstos
    pops = []
    for i in range(1, n):
        d = diffs[i - 1]
        t = t_de(i)
        if d <= args.pop or cerca_de_corte(t) or en_ventana_rapida(t):
            continue
        vecinos = [diffs[j - 1] for j in range(max(1, i - 4), min(n, i + 5)) if j != i]
        base = mediana(vecinos) if vecinos else 0.0
        sig = diffs[i] if i < len(diffs) else 0.0
        if d > 4.0 * max(base, 0.3) and sig < 0.6 * d:
            pops.append((t, d, base))
    if pops:
        detalle = ", ".join(f"t={t:.1f}s (salto {d:.1f}, normal {b:.1f})" for t, d, b in pops[:8])
        fallos.append(f"{len(pops)} saltos bruscos no previstos (posibles pops): {detalle}")

    # 6) estadísticas por plano y luminancia objetivo
    lum_global = sum(lum) / n
    sat_global = sum(sat) / n
    desv_global = sum(desv) / n
    if not (args.lum_min <= lum_global <= args.lum_max):
        avisos.append(f"luminancia media del vídeo {lum_global:.0f}/255 fuera del objetivo {args.lum_min:.0f}-{args.lum_max:.0f}")
    if sat_global < 0.08:
        avisos.append(f"saturación media muy baja ({sat_global:.3f}): aspecto apagado")
    filas = []
    for s in segs:
        idx = [i for i in range(n) if s["ini"] - 1e-6 <= t_de(i) < s["fin"] - 1e-6]
        if not idx:
            continue
        lm = sum(lum[i] for i in idx) / len(idx)
        sm = sum(sat[i] for i in idx) / len(idx)
        mov = [diffs[i - 1] for i in idx if i > 0]
        mv = sum(mov) / len(mov) if mov else 0.0
        cam = (s["plano"] or {}).get("camara", "-") if s["plano"] else "-"
        enc = (s["plano"] or {}).get("encuadre", "") if s["plano"] else ""
        filas.append((s["nombre"], enc, cam, s["ini"], s["fin"], lm, sm, mv))
        if s["nombre"] not in ("decisión", "ruleta", "cierre") and not (args.lum_min <= lm <= args.lum_max):
            avisos.append(f"{s['nombre']} ({enc}): luminancia media {lm:.0f} fuera del objetivo {args.lum_min:.0f}-{args.lum_max:.0f}")
    if segs:
        total_plan = segs[-1]["fin"]
        if abs(total_plan - dur) > 0.6:
            avisos.append(f"la línea de tiempo del guion dura {total_plan:.1f} s y el vídeo {dur:.1f} s (¿resumen inicial u otro montaje?)")

    # 7) audio: EBU R128 y silencios largos
    audio = None
    if con_audio and not args.sin_audio:
        audio = analizar_audio(args.video, args.silencio)
        if audio["lufs"] is None:
            avisos.append("no se pudo medir la sonoridad EBU R128")
        elif not (args.lufs_min <= audio["lufs"] <= args.lufs_max):
            fallos.append(f"sonoridad integrada {audio['lufs']:.1f} LUFS fuera de rango ({args.lufs_min:.0f} a {args.lufs_max:.0f} LUFS)")
        malos = [s for s in audio["silencios"] if s[2] is None or s[2] >= args.silencio]
        if malos:
            detalle = ", ".join(f"t={a:.1f}–{(b if b is not None else dur):.1f}s" for a, b, _ in malos[:8])
            fallos.append(f"{len(malos)} silencios largos (≥{args.silencio:g} s): {detalle}")
    elif not con_audio:
        avisos.append("el vídeo no tiene pista de audio")

    # ---- salida
    print(f"Vídeo: {args.video}  ({W}x{H}, {dur:.1f}s, {n} fotogramas analizados a {fps:g} fps)")
    print(f"Luminancia media {lum_global:.0f}/255 (objetivo {args.lum_min:.0f}-{args.lum_max:.0f}), desviación media {desv_global:.0f}, "
          f"saturación media {sat_global:.2f}, movimiento máx/med {max(diffs) if diffs else 0:.2f}/{sum(diffs)/len(diffs) if diffs else 0:.2f}")
    if filas:
        print("Por plano:  nombre               encuadre                              cámara               lum±desv  sat   mov")
        for nombre, enc, cam, ini, fin, lm, sm, mv in filas:
            print(f"  {nombre:<9} {ini:5.1f}-{fin:4.1f}s  {enc:<36} {cam:<20} {lm:5.0f}    {sm:.2f}  {mv:.2f}")
    if blancos_ok:
        print(f"Destellos planificados: {blancos_ok} fotogramas casi blancos")
    if audio:
        pico = f", pico {audio['pico']:.1f} dBFS" if audio["pico"] is not None else ""
        lra = f", LRA {audio['lra']:.1f} LU" if audio["lra"] is not None else ""
        print(f"Audio: sonoridad integrada {audio['lufs']:.1f} LUFS{lra}{pico}" if audio["lufs"] is not None else "Audio: sin medida de sonoridad")
    if args.hojas:
        hojas = crear_hojas(args.video, args.hoja_cada, args.hoja_cols, args.hoja_filas, args.hoja_dir)
        print(f"Hojas de contacto ({args.hoja_dir}, cada {args.hoja_cada:g} s): " + ", ".join(hojas))
    for a in avisos:
        print("AVISO: " + a)
    if fallos:
        print("FALLO:")
        for f in fallos:
            print("  - " + f)
        return 1
    print("OK: luminancia y saturación correctas, todas las animaciones tienen movimiento, sin pops ni blancos/negros no planificados y audio correcto.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
