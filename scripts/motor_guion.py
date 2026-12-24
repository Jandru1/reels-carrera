#!/usr/bin/env python3
"""Motor de guiones (fase 4): un guion JSON -> vídeo completo sin intervención.

Uso:
  python3 scripts/motor_guion.py guiones/prueba_formato.json out/prueba_formato.mp4
  python3 scripts/motor_guion.py guion.json --solo-validar

Pasos:
  1. Valida el guion contra los recursos reales (escenarios, reparto, biblioteca Mixamo,
     cámaras, música, efectos y viñetas). Si algo no existe, avisa y NO genera nada.
  2. Genera la voz de cada plano con scripts/generar_voz.py (caché por hash del texto).
  3. Monta y renderiza la composición Remotion `MotorGuion`.
  4. Pasa scripts/verificar_render.py y crea previews/<nombre>_preview.mp4 + previews/<nombre>_sheet.jpg.

Formato documentado en guiones/FORMATO.md.
"""
import hashlib
import json
import math
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30

ESCENARIOS = ["CampoPueblo", "GradaPueblo", "CasaFamiliar", "Vestuario", "EstadioGrande"]
HORAS = ["atardecer", "noche"]
CAMARAS = ["fijo", "travelling lateral", "acercamiento", "seguimiento", "giro alrededor"]
ENCUADRES_PATH = os.path.join(ROOT, "assets", "escenarios", "encuadres.json")
ENCUADRES = json.load(open(ENCUADRES_PATH, encoding="utf-8")) if os.path.exists(ENCUADRES_PATH) else {}
MODOS_BALON = ["pie", "chute"]
SENTADO = [
    "sentado", "sentado_hablar", "sentado_hablar_2", "sentado_hablar_2_espejo",
    "sentado_aplaudir", "sentado_celebrar", "sentado_gritar",
]
EXPRESIONES = [
    "triste", "concentrado", "neutral", "alegre", "celebracion",
    "ambicion", "preocupacion", "sorpresa", "enfado", "ilusion", "chuleria",
]
MUSICA = {"musica_tension": "audio/musica_tension.wav"}
SFX = {
    "chute": "audio/sfx_chute.wav", "red": "audio/sfx_red.wav", "destello": "audio/sfx_destello.wav",
    "aplauso": "audio/sfx_aplauso.wav", "ambiente_tele": "audio/sfx_ambiente_tele.wav",
}
FORMATO = "reel-carrera-guion/1"
MAX_CARACTERES_AVISO = 150
MAX_SIN_VOZ = 1.5       # segundos máximos de plano sin narración (salvo motivo_sin_voz)
MAX_VINETAS = 1         # como máximo una viñeta por episodio, solo en el momento clave


def recursos():
    reparto = {}
    d = os.path.join(ROOT, "assets", "reparto")
    for f in sorted(os.listdir(d)):
        if f.endswith(".json"):
            data = json.load(open(os.path.join(d, f), encoding="utf-8"))
            reparto[data.get("nombre", os.path.splitext(f)[0])] = f
    biblio = json.load(open(os.path.join(ROOT, "assets", "mixamo", "biblioteca.json"), encoding="utf-8"))
    anims = [e["nombre"] for e in biblio if e.get("archivo") and e.get("tipo") != "nota"]
    return set(reparto), set(anims)


def es_num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def es_vec3(x):
    return isinstance(x, list) and len(x) == 3 and all(es_num(v) for v in x)


def validar(guion, personajes_ok, anims_ok):
    errores, avisos = [], []

    def err(msg):
        errores.append(msg)

    def avi(msg):
        avisos.append(msg)

    if not isinstance(guion, dict):
        return ["el guion debe ser un objeto JSON"], []

    if "formato" in guion and guion["formato"] != FORMATO:
        err(f"formato desconocido '{guion['formato']}' (se esperaba '{FORMATO}')")

    if not isinstance(guion.get("titulo"), str) or not guion["titulo"].strip():
        err("falta 'titulo' (texto no vacío)")
    if not es_num(guion.get("duracion_objetivo")) or guion.get("duracion_objetivo", 0) <= 0:
        err("falta 'duracion_objetivo' (número > 0)")

    voz = guion.get("voz", "config/voz.json")
    if voz != "config/voz.json":
        err(f"voz '{voz}' no disponible: la única voz configurada es 'config/voz.json'")
    elif not os.path.exists(os.path.join(ROOT, voz)):
        err(f"no existe el archivo de voz '{voz}'")

    gancho = guion.get("gancho")
    if not isinstance(gancho, dict) or not isinstance(gancho.get("que_se_ve"), str) or not isinstance(gancho.get("que_se_dice"), str):
        err("falta 'gancho' con 'que_se_ve' y 'que_se_dice' (textos)")

    musica = guion.get("musica")
    if musica not in MUSICA:
        err(f"música desconocida '{musica}' (válidas: {', '.join(MUSICA)})")
    elif not os.path.exists(os.path.join(ROOT, "public", MUSICA[musica])):
        err(f"no existe el archivo de música public/{MUSICA[musica]}")

    decision = guion.get("decision")
    if decision is not None:
        if not isinstance(decision, dict) or not isinstance(decision.get("A"), str) or not isinstance(decision.get("B"), str) \
                or not decision["A"].strip() or not decision["B"].strip():
            err("'decision' debe ser null o { \"A\": \"texto\", \"B\": \"texto\" } no vacíos")

    planos = guion.get("planos")
    if not isinstance(planos, list) or not planos:
        err("falta 'planos' (lista no vacía)")
        return errores, avisos

    total_chars = 0
    total_dur = 0.0
    infos = []
    for n, p in enumerate(planos, 1):
        pref = f"plano {n}:"
        if not isinstance(p, dict):
            err(f"{pref} debe ser un objeto")
            continue

        dur = p.get("duracion")
        if not es_num(dur) or dur <= 0:
            err(f"{pref} 'duracion' debe ser número > 0")
            dur = 0
        total_dur += dur if es_num(dur) else 0

        vin = p.get("vineta")
        es_comic = isinstance(vin, dict)
        infos.append({"dur": dur, "vineta": vin})
        if vin is not None and not es_comic:
            err(f"{pref} 'vineta' debe ser null o {{ \"tipo\": \"comic\", \"de_plano\": N, \"en\": s }} "
                "(la viñeta se genera desde un plano 3D del propio guion; no se reutilizan imágenes)")
        elif es_comic:
            if vin.get("tipo") != "comic":
                err(f"{pref} vineta.tipo desconocido '{vin.get('tipo')}' (válido: 'comic')")
            if not isinstance(vin.get("de_plano"), int) or isinstance(vin.get("de_plano"), bool) or vin["de_plano"] < 1:
                err(f"{pref} vineta.de_plano debe ser un número de plano (1, 2, ...)")
            if not es_num(vin.get("en")) or vin["en"] < 0:
                err(f"{pref} vineta.en debe ser un número >= 0 (segundos del plano de origen)")

        if not es_comic:
            esc = p.get("escenario")
            esc_nombre = None
            if not isinstance(esc, dict):
                err(f"{pref} falta 'escenario'")
            else:
                esc_nombre = esc.get("nombre")
                if esc_nombre not in ESCENARIOS:
                    err(f"{pref} escenario desconocido '{esc_nombre}' (válidos: {', '.join(ESCENARIOS)})")
                if "hora" in esc and esc["hora"] not in HORAS:
                    err(f"{pref} hora desconocida '{esc['hora']}' (válidas: {', '.join(HORAS)})")
                if "publico" in esc and not isinstance(esc["publico"], bool):
                    err(f"{pref} 'publico' debe ser true o false")

            cam = p.get("camara")
            if cam not in CAMARAS:
                err(f"{pref} cámara desconocida '{cam}' (válidas: {', '.join(CAMARAS)})")
            if "camara_parametros" in p:
                cp = p["camara_parametros"]
                if not isinstance(cp, dict):
                    err(f"{pref} 'camara_parametros' debe ser un objeto")
                else:
                    for k in cp:
                        if k not in ("distancia", "zoom", "barrido"):
                            err(f"{pref} parámetro de cámara desconocido '{k}'")
                        elif not es_num(cp[k]) or (k == "zoom" and cp[k] <= 1):
                            err(f"{pref} camara_parametros.{k} debe ser un número válido (zoom > 1)")
                    if cam == "acercamiento" and "zoom" in cp and es_num(cp["zoom"]) and cp["zoom"] < 1.25:
                        avi(f"{pref} acercamiento con zoom {cp['zoom']}: usa 1.4 o más para que se note")

            enc_def = None
            enc = p.get("encuadre")
            if isinstance(enc, dict):
                err(f"{pref} el guion no lleva coordenadas: 'encuadre' debe ser un nombre "
                    f"(p. ej. \"{esc_nombre}.<slot>\"), definido en assets/escenarios/encuadres.json")
            elif not isinstance(enc, str) or "." not in enc:
                err(f"{pref} falta 'encuadre' con nombre \"<Escenario>.<slot>\"")
            else:
                esc_slot, _, slot = enc.partition(".")
                if esc_slot != esc_nombre:
                    err(f"{pref} el encuadre '{enc}' no pertenece al escenario '{esc_nombre}'")
                enc_def = ENCUADRES.get(esc_nombre, {}).get(slot)
                if not isinstance(enc_def, dict):
                    disponibles = ", ".join(f"{esc_nombre}.{k}" for k in sorted(ENCUADRES.get(esc_nombre, {})))
                    err(f"{pref} encuadre desconocido '{enc}' (disponibles: {disponibles or 'ninguno'})")

            slots = (enc_def or {}).get("personajes", {}) if isinstance(enc_def, dict) else {}
            miradas = (enc_def or {}).get("miradas", {}) if isinstance(enc_def, dict) else {}

            personajes = p.get("personajes", [])
            if not isinstance(personajes, list):
                err(f"{pref} 'personajes' debe ser una lista")
                personajes = []
            nombres_plano = [c.get("nombre") for c in personajes if isinstance(c, dict)]
            for j, c in enumerate(personajes, 1):
                cp2 = f"plano {n}, personaje {j}:"
                if not isinstance(c, dict):
                    err(f"{cp2} debe ser un objeto")
                    continue
                nombre = c.get("nombre")
                if nombre not in personajes_ok:
                    err(f"{cp2} personaje desconocido '{nombre}' (válidos: {', '.join(sorted(personajes_ok))})")
                for coord in ("posicion", "yaw", "hasta", "asiento"):
                    if coord in c:
                        err(f"{cp2} '{coord}' no se escribe en el guion: viene del encuadre con nombre")
                if isinstance(enc_def, dict) and nombre not in slots:
                    err(f"{cp2} el encuadre '{enc}' no tiene sitio para '{nombre}' (sitios: {', '.join(sorted(slots)) or 'ninguno'})")
                if "mira_a" in c:
                    mira = c["mira_a"]
                    otros = [x for x in nombres_plano if x != nombre]
                    validas = sorted(set(miradas) | {"camara"} | set(otros))
                    if not isinstance(mira, str) or mira not in validas:
                        err(f"{cp2} mirada desconocida '{mira}' en el encuadre '{enc}' "
                            f"(válidas: {', '.join(validas) or 'ninguna'})")
                anim = c.get("animacion")
                if anim not in anims_ok:
                    err(f"{cp2} animación desconocida '{anim}' (debe existir en assets/mixamo/biblioteca.json)")
                if "expresion" in c and c["expresion"] not in EXPRESIONES:
                    err(f"{cp2} expresión desconocida '{c['expresion']}' (válidas: {', '.join(EXPRESIONES)})")
                if anim in SENTADO:
                    asiento = (slots.get(nombre) or {}).get("asiento") if isinstance(slots, dict) else None
                    if not es_num(asiento) or not (0 < asiento <= 1.5):
                        err(f"{cp2} la animación '{anim}' es de sentado y el encuadre '{enc}' no da 'asiento' para '{nombre}'")

            balon = p.get("balon")
            if balon is not None:
                if balon not in MODOS_BALON:
                    err(f"{pref} 'balon' debe ser null, \"pie\" o \"chute\" (sin coordenadas)")
                elif isinstance(enc_def, dict):
                    bdef = enc_def.get("balon")
                    if not isinstance(bdef, dict) or bdef.get("modo") != balon:
                        err(f"{pref} el encuadre '{enc}' no define interacción de balón '{balon}'")
                    elif bdef.get("desde") not in nombres_plano:
                        err(f"{pref} el balón del encuadre '{enc}' se ancla a '{bdef.get('desde')}', que no está en personajes")

        narrador = p.get("narrador", "")
        if not isinstance(narrador, str):
            err(f"{pref} 'narrador' debe ser texto")
        else:
            total_chars += len(narrador.strip())
        motivo = p.get("motivo_sin_voz")
        if "motivo_sin_voz" in p and (not isinstance(motivo, str) or not motivo.strip()):
            err(f"{pref} 'motivo_sin_voz' debe ser texto no vacío")
        if isinstance(narrador, str) and not narrador.strip() and es_num(dur) and dur > MAX_SIN_VOZ:
            if not isinstance(motivo, str) or not motivo.strip():
                err(f"{pref} está {dur:.2f} s sin voz (más de {MAX_SIN_VOZ} s): escribe 'motivo_sin_voz' "
                    f"o acorta el plano")
        infos[-1]["motivo"] = motivo if isinstance(motivo, str) and motivo.strip() else None

        sfx = p.get("sfx", [])
        if not isinstance(sfx, list):
            err(f"{pref} 'sfx' debe ser una lista")
            sfx = []
        for k, s in enumerate(sfx, 1):
            if not isinstance(s, dict):
                err(f"{pref} sfx {k} debe ser un objeto")
                continue
            if s.get("nombre") not in SFX:
                err(f"{pref} efecto desconocido '{s.get('nombre')}' (válidos: {', '.join(SFX)})")
            elif not os.path.exists(os.path.join(ROOT, "public", SFX[s["nombre"]])):
                err(f"{pref} no existe el archivo del efecto public/{SFX[s['nombre']]}")
            en = s.get("en", 0)
            if not es_num(en) or en < 0 or (dur and en >= dur):
                err(f"{pref} sfx {k}: 'en' debe estar entre 0 y la duración del plano")
            if "volumen" in s and (not es_num(s["volumen"]) or not (0 <= s["volumen"] <= 1)):
                err(f"{pref} sfx {k}: 'volumen' debe estar entre 0 y 1")

    n_vinetas = sum(1 for p in planos if isinstance(p, dict) and isinstance(p.get("vineta"), dict))
    if n_vinetas > MAX_VINETAS:
        err(f"hay {n_vinetas} viñetas: como máximo {MAX_VINETAS} por episodio y solo en el momento clave")

    # Referencias de viñetas de cómic a planos 3D del mismo guion
    for n, p in enumerate(planos, 1):
        if not isinstance(p, dict) or not isinstance(p.get("vineta"), dict):
            continue
        vin = p["vineta"]
        ref = vin.get("de_plano")
        if not isinstance(ref, int) or isinstance(ref, bool) or not (1 <= ref <= len(planos)):
            continue
        if ref == n:
            err(f"plano {n}: la viñeta no puede generarse desde el propio plano")
            continue
        info = infos[ref - 1] if ref - 1 < len(infos) else None
        if not info or info.get("vineta") is not None:
            err(f"plano {n}: la viñeta debe generarse desde un plano 3D (el plano {ref} no lo es)")
            continue
        if es_num(vin.get("en")) and es_num(info.get("dur")) and vin["en"] >= info["dur"]:
            err(f"plano {n}: vineta.en ({vin['en']} s) debe ser menor que la duración del plano {ref} ({info['dur']} s)")

    objetivo = guion.get("duracion_objetivo")
    if es_num(objetivo) and abs(total_dur - objetivo) > 0.5:
        avi(f"la suma de planos es {total_dur:.2f} s y duracion_objetivo es {objetivo:.2f} s")
    if total_chars > MAX_CARACTERES_AVISO:
        avi(f"narración con {total_chars} caracteres (más de {MAX_CARACTERES_AVISO}: cuida el gasto de ElevenLabs)")
    return errores, avisos


def con_frases(palabras):
    """Añade índice de frase a cada palabra (cambia al terminar en . ! ? …)."""
    out, sid = [], 0
    for w in palabras:
        out.append({**w, "sentence": sid})
        if w["word"].rstrip('"»)]').endswith((".", "!", "?", "…")):
            sid += 1
    return out


def generar_voces(guion, slug):
    cfg = open(os.path.join(ROOT, "config", "voz.json"), encoding="utf-8").read()
    os.makedirs(os.path.join(ROOT, "public", "audio", "motor"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "assets", "audio"), exist_ok=True)
    voces = []
    for i, p in enumerate(guion["planos"], 1):
        texto = (p.get("narrador") or "").strip()
        if not texto:
            motivo = p.get("motivo_sin_voz")
            if p["duracion"] > MAX_SIN_VOZ and not (isinstance(motivo, str) and motivo.strip()):
                raise SystemExit(
                    f"ERROR: el plano {i} dura {p['duracion']:.2f} s sin voz (más de {MAX_SIN_VOZ} s) y no "
                    "tiene 'motivo_sin_voz'. No se ha renderizado nada."
                )
            voces.append({"audio": "", "words": []})
            continue
        key = hashlib.sha1((texto + "|" + cfg).encode("utf-8")).hexdigest()[:12]
        nombre = f"motor_{key}"
        mp3 = os.path.join(ROOT, "assets", "audio", nombre + ".mp3")
        wjson = os.path.join(ROOT, "assets", "audio", nombre + "_words.json")
        if not (os.path.exists(mp3) and os.path.exists(wjson)):
            print(f"Voz plano {i}: generando con ElevenLabs ({len(texto)} caracteres)...")
            r = subprocess.run(
                [sys.executable, os.path.join(ROOT, "scripts", "generar_voz.py"), texto, nombre],
                cwd=ROOT, capture_output=True, text=True,
            )
            if r.returncode != 0:
                detalle = (r.stderr or r.stdout).strip()[-400:]
                raise SystemExit(f"ERROR: fallo al generar la voz del plano {i}: {detalle}\nNo se ha renderizado nada.")
        else:
            print(f"Voz plano {i}: caché ({nombre})")
        dest = os.path.join(ROOT, "public", "audio", "motor", nombre + ".mp3")
        shutil.copyfile(mp3, dest)
        data = json.load(open(wjson, encoding="utf-8"))
        palabras = con_frases(data.get("words", []))
        if palabras:
            fin = palabras[-1]["end"]
            if fin > p["duracion"] + 0.05:
                raise SystemExit(
                    f"ERROR: la narración del plano {i} termina en {fin:.2f} s y el plano dura {p['duracion']:.2f} s. "
                    "Acorta el texto o alarga el plano. No se ha renderizado nada."
                )
        motivo = p.get("motivo_sin_voz")
        if isinstance(motivo, str) and motivo.strip():
            motivo = motivo.strip()
        else:
            motivo = None
        hueco = 0.0
        if palabras:
            hueco = max(palabras[0]["start"], p["duracion"] - palabras[-1]["end"])
        else:
            hueco = p["duracion"]
        if hueco > MAX_SIN_VOZ and motivo is None:
            raise SystemExit(
                f"ERROR: el plano {i} queda {hueco:.2f} s sin voz (más de {MAX_SIN_VOZ} s) y no tiene "
                "'motivo_sin_voz'. Acorta el plano o justifícalo en el guion. No se ha renderizado nada."
            )
        voces.append({"audio": f"audio/motor/{nombre}.mp3", "words": palabras})
    return voces


def crear_previews(video):
    stem = os.path.splitext(os.path.basename(video))[0]
    pdir = os.path.join(ROOT, "previews")
    os.makedirs(pdir, exist_ok=True)
    prev = os.path.join(pdir, stem + "_preview.mp4")
    for crf in (28, 32, 36):
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", video, "-vf", "scale=540:960",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf), "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", prev,
        ], check=True)
        if os.path.getsize(prev) <= 5 * 1024 * 1024:
            break
    dur = float(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video,
    ]).decode().strip())
    n = max(1, int(math.ceil(dur * 2 - 1e-6)))
    filas = int(math.ceil(n / 4))
    sheet = os.path.join(pdir, stem + "_sheet.jpg")
    for q in (3, 5, 7):
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", video,
            "-vf", f"fps=2,scale=540:960,tile=4x{filas}", "-frames:v", "1", "-q:v", str(q), sheet,
        ], check=True)
        if os.path.getsize(sheet) <= 2 * 1024 * 1024:
            break
    return prev, sheet


def _python_vineta():
    """Interpretador con Pillow/OpenCV para vineta_comic.py (prefiere .venv del proyecto)."""
    venv = os.path.join(ROOT, ".venv", "bin", "python")
    if os.path.exists(venv):
        r = subprocess.run([venv, "-c", "import cv2, PIL"], capture_output=True)
        if r.returncode == 0:
            return venv
    return sys.executable


def generar_vinetas(guion, slug):
    """Cada viñeta de cómic se genera desde el fotograma 3D del propio guion (MotorGuionCuadro),
    nunca reutilizando imágenes antiguas. Devuelve la lista actualizada de planos."""
    for i, p in enumerate(guion["planos"], 1):
        vin = p.get("vineta")
        if not isinstance(vin, dict):
            continue
        ref = vin["de_plano"]
        t = float(vin.get("en", 0))
        cuadro_dir = os.path.join(ROOT, "assets", "audio", "motor")
        os.makedirs(cuadro_dir, exist_ok=True)
        src_path = os.path.join(cuadro_dir, f"cuadro_{slug}_{i}.json")
        json.dump({"guion": guion, "plano": ref, "tiempo": t}, open(src_path, "w", encoding="utf-8"), ensure_ascii=False)
        tmp_dir = os.path.join(ROOT, "out", "motor_vinetas")
        os.makedirs(tmp_dir, exist_ok=True)
        png_tmp = os.path.join(tmp_dir, f"{slug}_p{i}_src.png")
        print(f"Generando viñeta del plano {i} desde el plano 3D {ref} (t={t:.2f} s)...")
        r = subprocess.run([
            "npx", "remotion", "still", "MotorGuionCuadro", png_tmp,
            f"--props={src_path}", "--frame=0", "--image-format=png",
        ], cwd=ROOT, capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(png_tmp):
            print("\n".join((r.stderr or r.stdout).strip().splitlines()[-20:]))
            raise SystemExit(f"ERROR: no se pudo generar el fotograma 3D de la viñeta del plano {i}.")
        dst_rel = f"motor/vineta_{slug}_{i}.png"
        dst_abs = os.path.join(ROOT, "public", dst_rel)
        os.makedirs(os.path.dirname(dst_abs), exist_ok=True)
        r = subprocess.run([_python_vineta(), os.path.join(ROOT, "scripts", "vineta_comic.py"), png_tmp, dst_abs],
                           cwd=ROOT, capture_output=True, text=True)
        if r.stdout.strip():
            print(" ", r.stdout.strip())
        if r.returncode != 0 or not os.path.exists(dst_abs):
            print(r.stderr.strip())
            raise SystemExit(f"ERROR: vineta_comic.py falló en el plano {i}.")
        vin["imagen"] = dst_rel
    return guion


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    solo_validar = "--solo-validar" in sys.argv
    if len(args) != 2 and not (solo_validar and len(args) == 1):
        raise SystemExit("Uso: python3 scripts/motor_guion.py <guion.json> <salida.mp4> [--solo-validar]")
    guion_path = os.path.abspath(args[0])
    if not os.path.exists(guion_path):
        raise SystemExit(f"ERROR: no existe el guion {args[0]}")
    try:
        guion = json.load(open(guion_path, encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise SystemExit(f"ERROR: el guion no es JSON válido: {e}")

    personajes_ok, anims_ok = recursos()
    errores, avisos = validar(guion, personajes_ok, anims_ok)
    for a in avisos:
        print("AVISO:", a)
    if errores:
        print("GUION NO VÁLIDO. No se ha generado nada:")
        for e in errores:
            print("  -", e)
        return 1
    if solo_validar:
        print(f"Guion válido: {len(guion['planos'])} planos, "
              f"{sum(p['duracion'] for p in guion['planos']):.2f} s.")
        return 0

    if len(args) != 2:
        raise SystemExit("Uso: python3 scripts/motor_guion.py <guion.json> <salida.mp4>")
    out_path = os.path.abspath(args[1])
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    slug = os.path.splitext(os.path.basename(out_path))[0]
    print(f"Guion válido: {guion['titulo']!r}, {len(guion['planos'])} planos, "
          f"{sum(p['duracion'] for p in guion['planos']):.2f} s.")

    voces = generar_voces(guion, slug)
    guion = generar_vinetas(guion, slug)
    props_dir = os.path.join(ROOT, "assets", "audio", "motor")
    os.makedirs(props_dir, exist_ok=True)
    props_path = os.path.join(props_dir, f"props_{slug}.json")
    json.dump({"guion": guion, "voces": voces}, open(props_path, "w", encoding="utf-8"), ensure_ascii=False)

    print("Renderizando con Remotion (MotorGuion)...")
    r = subprocess.run([
        "npx", "remotion", "render", "MotorGuion", out_path,
        f"--props={props_path}", "--codec=h264", "--crf=16", "--pixel-format=yuv420p",
    ], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        print("\n".join((r.stderr or r.stdout).strip().splitlines()[-25:]))
        raise SystemExit("ERROR: el render ha fallado.")

    print("Verificando render...")
    v = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "verificar_render.py"), out_path],
                       cwd=ROOT, capture_output=True, text=True)
    print(v.stdout.strip())
    if v.returncode != 0:
        print(v.stderr.strip())
        raise SystemExit("ERROR: verificar_render.py ha fallado; el vídeo no está listo.")

    prev, sheet = crear_previews(out_path)
    print("Vídeo:", os.path.relpath(out_path, ROOT))
    print("Preview:", os.path.relpath(prev, ROOT), f"({os.path.getsize(prev)/1e6:.2f} MB)")
    print("Hoja:", os.path.relpath(sheet, ROOT), f"({os.path.getsize(sheet)/1e6:.2f} MB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
