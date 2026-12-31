#!/usr/bin/env python3
"""Motor de guiones (fases 4-5): un guion JSON -> vídeo completo sin intervención.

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
import re
import shutil
import subprocess
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30

ESCENARIOS = ["CampoClub", "CampoPueblo", "GradaPueblo", "CasaFamiliar", "Vestuario", "EstadioGrande", "SalaPrensa"]
HORAS = ["atardecer", "noche"]
CAMARAS = ["fijo", "travelling lateral", "acercamiento", "seguimiento", "giro alrededor",
           "descenso_esquina", "paneo", "zoom_vertiginoso", "latigo", "sobre_hombra", "zoom_seco"]
ENCUADRES_PATH = os.path.join(ROOT, "assets", "escenarios", "encuadres.json")
ENCUADRES = json.load(open(ENCUADRES_PATH, encoding="utf-8")) if os.path.exists(ENCUADRES_PATH) else {}
MODOS_BALON = ["pie", "chute"]
MAX_REPETICIONES_ENCUADRE = 2  # ningún encuadre se repite más de 2 veces por episodio
CONTINUA_CHUTE = ["gol", "fallo"]
SENTADO = [
    "sentado", "sentado_hablar", "sentado_hablar_2", "sentado_hablar_2_espejo",
    "sentado_aplaudir", "sentado_celebrar", "sentado_gritar",
]
CLUBES = list(json.load(open(os.path.join(ROOT, "assets", "equipaciones.json"), encoding="utf-8")))
SOSTIENE = ["camiseta16", "movil", "movil_pasa"]
EXPRESIONES = [
    "triste", "concentrado", "neutral", "alegre", "celebracion",
    "ambicion", "preocupacion", "sorpresa", "enfado", "ilusion", "chuleria", "sonrisa",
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
MAX_PALABRAS_CLAVE = 3  # como máximo tres palabras clave por episodio (solo las marcadas en el guion)
INTRO_MIN, INTRO_MAX, INTRO_ESTIMADA = 1.0, 1.5, 1.4   # resumen inicial: 1-1,5 s sobre el primer plano
INTRO_SPEED = 1.2      # el resumen inicial es corto: voz algo más rápida (y atempo si no cabe)
RULETA_DUR_DEF, RULETA_DUR_MIN, RULETA_DUR_MAX = 3.0, 2.0, 4.0
DECISION_DUR_DEF, DECISION_DUR_MIN, DECISION_DUR_MAX = 3.5, 3.0, 5.0
CIERRE_DUR_DEF, CIERRE_DUR_MIN, CIERRE_DUR_MAX = 2.5, 2.0, 3.0


def texto_cierre(cierre):
    """Lo que dice el narrador en la pantalla de cierre: 'cierre.narrador' o, si falta, grande + pequeño."""
    if not isinstance(cierre, dict):
        return ""
    if isinstance(cierre.get("narrador"), str) and cierre["narrador"].strip():
        return cierre["narrador"].strip()
    partes = [x.strip() for x in (cierre.get("grande"), cierre.get("pequeno"))
              if isinstance(x, str) and x.strip()]
    if not partes:
        return ""
    texto = ". ".join(p.rstrip(".") for p in partes)
    return texto if texto.rstrip().endswith((".", "!", "?", "…")) else texto + "."



def normalizar(texto):
    """Minúsculas sin acentos ni signos (para comparar palabras clave)."""
    s = unicodedata.normalize("NFD", texto.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return "".join(c for c in s if c.isalnum())


def recursos():
    reparto = {}
    d = os.path.join(ROOT, "assets", "reparto")
    for f in sorted(os.listdir(d)):
        if f.endswith(".json"):
            data = json.load(open(os.path.join(d, f), encoding="utf-8"))
            reparto[data.get("nombre", os.path.splitext(f)[0])] = f
    biblio = json.load(open(os.path.join(ROOT, "assets", "mixamo", "biblioteca.json"), encoding="utf-8"))
    anims = [e["nombre"] for e in biblio if e.get("archivo") and e.get("tipo") != "nota"]
    anims += ["de_pie", "de_pie_hablando"]  # posturas por código (personajes.tsx, DE_PIE)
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

    episodio = guion.get("episodio", 0)
    if not isinstance(episodio, int) or isinstance(episodio, bool) or episodio < 0:
        err("'episodio' debe ser un entero >= 0 (etiqueta de serie: MODO CARRERA · EP. N)")
    if "prueba" in guion and not isinstance(guion["prueba"], bool):
        err("'prueba' debe ser true o false (con true la etiqueta de serie dice MODO CARRERA · PRUEBA)")

    res_ant = guion.get("resultado_anterior")
    if res_ant is not None:
        if not isinstance(res_ant, str) or not res_ant.strip():
            err("'resultado_anterior' debe ser texto no vacío o null")
        elif not re.match(r"^\s*Gan[oó]\s+la\s+[AB]\s*:\s*\S", res_ant.strip(), re.I):
            err("'resultado_anterior' debe decir qué ganó y qué significa, con el texto de la opción "
                "(p. ej. \"Ganó la A: aceptas la prueba\")")

    decision = guion.get("decision")
    if decision is not None:
        if not isinstance(decision, dict) or not isinstance(decision.get("A"), str) or not isinstance(decision.get("B"), str) \
                or not decision["A"].strip() or not decision["B"].strip():
            err("'decision' debe ser null o { \"A\": \"texto\", \"B\": \"texto\" } no vacíos")
        else:
            if not isinstance(decision.get("pregunta"), str) or not decision["pregunta"].strip():
                err("'decision.pregunta' es obligatoria: el narrador la dice en la pantalla A/B "
                    "(p. ej. \"¿Qué haces con los ojeadores?\")")
            if "duracion" in decision and (not es_num(decision["duracion"])
                                           or not (DECISION_DUR_MIN <= decision["duracion"] <= DECISION_DUR_MAX)):
                err(f"'decision.duracion' debe estar entre {DECISION_DUR_MIN} y {DECISION_DUR_MAX} s (pantalla A/B)")
            if "C" in decision and (not isinstance(decision["C"], str) or not decision["C"].strip()):
                err("'decision.C' (tercera opción) debe ser texto no vacío")
            for k in ("detalle_A", "detalle_B", "detalle_C"):
                d = decision.get(k)
                if d is not None and not (isinstance(d, list) and 1 <= len(d) <= 2
                                          and all(isinstance(x, str) and 0 < len(x) <= 30 for x in d)):
                    err(f"'decision.{k}' debe ser una lista de 1-2 textos de 30 caracteres como mucho")
            if "riesgo" in decision:
                r = decision["riesgo"]
                if not isinstance(r, dict):
                    err("'decision.riesgo' debe ser { \"A\": número, \"B\": número }")
                else:
                    for o, v in r.items():
                        if o not in ("A", "B", "C"):
                            err(f"'decision.riesgo': opción desconocida '{o}' (A, B o C)")
                        elif not es_num(v) or v < 0:
                            err(f"'decision.riesgo.{o}' debe ser un número >= 0")
            if "efectos" in decision:
                e = decision["efectos"]
                if not isinstance(e, dict):
                    err("'decision.efectos' debe ser { \"A\": {atributo: número}, \"B\": {...} }")
                else:
                    for o, ef in e.items():
                        if o not in ("A", "B", "C") or not isinstance(ef, dict):
                            err(f"'decision.efectos.{o}' debe ser un objeto de atributos (A o B)")
                        else:
                            for k, v in ef.items():
                                if not es_num(v):
                                    err(f"'decision.efectos.{o}.{k}' debe ser un número")
            for letra in ("A", "B", "C"):
                m = decision.get(f"miniatura_{letra}")
                if m is not None:
                    if isinstance(m, dict) and isinstance(m.get("plano"), dict) and es_num(m.get("en")):
                        continue
                    if not isinstance(m, dict) or not isinstance(m.get("de_plano"), int) or isinstance(m.get("de_plano"), bool) \
                            or not es_num(m.get("en")) or m["en"] < 0:
                        err(f"'decision.miniatura_{letra}' debe ser {{ \"de_plano\": N, \"en\": s }}")

    cierre = guion.get("cierre")
    if cierre is not None:
        if not isinstance(cierre, dict):
            err("'cierre' debe ser null o { \"grande\": \"texto\", \"pequeno\": \"texto\" }")
        else:
            if not isinstance(cierre.get("grande"), str) or not cierre["grande"].strip():
                err("'cierre.grande' es obligatorio: texto grande de la pantalla final "
                    "(p. ej. \"Tu carrera empieza en el episodio 1\")")
            if not isinstance(cierre.get("pequeno"), str) or not cierre["pequeno"].strip():
                err("'cierre.pequeno' es obligatorio: texto pequeño de la pantalla final "
                    "(p. ej. \"Síguenos: tú decides cada paso en los comentarios\")")
            if "duracion" in cierre and (not es_num(cierre["duracion"])
                                         or not (CIERRE_DUR_MIN <= cierre["duracion"] <= CIERRE_DUR_MAX)):
                err(f"'cierre.duracion' debe estar entre {CIERRE_DUR_MIN:g} y {CIERRE_DUR_MAX:g} s (pantalla de cierre)")
            if "narrador" in cierre and (not isinstance(cierre["narrador"], str) or not cierre["narrador"].strip()):
                err("'cierre.narrador' debe ser texto no vacío (si falta, el narrador lee grande y pequeño)")
    if decision is not None and cierre is not None:
        err("un guion lleva 'decision' o 'cierre', no los dos")

    ruleta = guion.get("ruleta")
    if ruleta is not None:
        if not isinstance(ruleta, dict):
            err("'ruleta' debe ser null o un objeto")
        else:
            op = ruleta.get("opciones")
            textos_op = []
            if not isinstance(op, list) or not (2 <= len(op) <= 4):
                err("'ruleta.opciones' debe ser una lista de 2 a 4 opciones")
            else:
                total_p = 0.0
                for k, o in enumerate(op, 1):
                    if not isinstance(o, dict) or not isinstance(o.get("texto"), str) or not o["texto"].strip():
                        err(f"ruleta.opciones {k}: falta 'texto' (texto no vacío)")
                        continue
                    if not es_num(o.get("probabilidad")) or o["probabilidad"] <= 0:
                        err(f"ruleta.opciones {k}: 'probabilidad' debe ser un número > 0")
                        continue
                    total_p += o["probabilidad"]
                    textos_op.append(o["texto"])
                if abs(total_p - 100) > 0.01:
                    err(f"ruleta: las probabilidades suman {total_p:g}, deben sumar 100")
            if not isinstance(ruleta.get("resultado"), str) or ruleta["resultado"] not in textos_op:
                err("'ruleta.resultado' debe ser el texto exacto de una de las opciones (el resultado lo marca el guion, no el azar)")
            if "titulo" in ruleta and (not isinstance(ruleta["titulo"], str) or not ruleta["titulo"].strip()):
                err("'ruleta.titulo' debe ser texto no vacío")
            if "duracion" in ruleta and (not es_num(ruleta["duracion"])
                                         or not (RULETA_DUR_MIN <= ruleta["duracion"] <= RULETA_DUR_MAX)):
                err(f"'ruleta.duracion' debe estar entre {RULETA_DUR_MIN} y {RULETA_DUR_MAX} s")
            if "narrador" in ruleta and not isinstance(ruleta["narrador"], str):
                err("'ruleta.narrador' debe ser texto")
            ddp = ruleta.get("despues_de_plano")
            if not isinstance(ddp, int) or isinstance(ddp, bool) or ddp < 1:
                err("'ruleta.despues_de_plano' es obligatorio: número de plano tras el que se coloca la ruleta "
                    "(después de la acción que decide; el plano siguiente muestra el resultado)")

    planos = guion.get("planos")
    if not isinstance(planos, list) or not planos:
        err("falta 'planos' (lista no vacía)")
        return errores, avisos

    if isinstance(ruleta, dict) and isinstance(ruleta.get("despues_de_plano"), int) \
            and not isinstance(ruleta.get("despues_de_plano"), bool):
        ddp = ruleta["despues_de_plano"]
        if not (1 <= ddp < len(planos)):
            err(f"'ruleta.despues_de_plano' debe estar entre 1 y {len(planos) - 1}: la ruleta va después de la "
                "acción que decide y el plano siguiente muestra el resultado")
    if isinstance(res_ant, str) and res_ant.strip() and planos and isinstance(planos[0], dict) \
            and isinstance(planos[0].get("vineta"), dict):
        err("con 'resultado_anterior' el primer plano debe ser 3D (el resumen inicial se superpone al primer plano)")

    total_chars = 0
    total_dur = 0.0
    infos = []
    if isinstance(res_ant, str):
        total_chars += len(res_ant.strip())
    if isinstance(ruleta, dict) and isinstance(ruleta.get("narrador"), str):
        total_chars += len(ruleta["narrador"].strip())
    if isinstance(cierre, dict):
        total_chars += len(texto_cierre(cierre))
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
            if "exposicion" in p and (not es_num(p["exposicion"]) or not (0.5 <= p["exposicion"] <= 1.6)):
                err(f"{pref} 'exposicion' debe ser un número entre 0.5 y 1.6 (1.12 por defecto)")
            if "camara_parametros" in p:
                cp = p["camara_parametros"]
                if not isinstance(cp, dict):
                    err(f"{pref} 'camara_parametros' debe ser un objeto")
                else:
                    for k in cp:
                        if k not in ("distancia", "zoom", "barrido", "altura", "aleja", "balanceo"):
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
                if "equipacion" in c and c["equipacion"] not in CLUBES:
                    err(f"{cp2} equipación desconocida '{c['equipacion']}' (válidas: {', '.join(CLUBES)})")
                anim = c.get("animacion")
                if anim not in anims_ok:
                    err(f"{cp2} animación desconocida '{anim}' (debe existir en assets/mixamo/biblioteca.json)")
                for cambio in c.get("caras", []):
                    if cambio.get("expresion") not in EXPRESIONES + ["aburrido"]:
                        err(f"{cp2} expresión desconocida en 'caras': '{cambio.get('expresion')}'")
                if "expresion" in c and c["expresion"] not in EXPRESIONES:
                    err(f"{cp2} expresión desconocida '{c['expresion']}' (válidas: {', '.join(EXPRESIONES)})")
                if anim in SENTADO:
                    asiento = (slots.get(nombre) or {}).get("asiento") if isinstance(slots, dict) else None
                    if not es_num(asiento) or not (0 < asiento <= 1.5):
                        err(f"{cp2} la animación '{anim}' es de sentado y el encuadre '{enc}' no da 'asiento' para '{nombre}'")
                if "sostiene" in c:
                    if c["sostiene"] not in SOSTIENE:
                        err(f"{cp2} 'sostiene' desconocido '{c['sostiene']}' (válidos: {', '.join(SOSTIENE)})")
                    elif anim not in SENTADO:
                        err(f"{cp2} 'sostiene' solo vale con animaciones de sentado ({', '.join(SENTADO)})")

            balon = p.get("balon")
            if balon is not None:
                if balon not in MODOS_BALON:
                    err(f"{pref} 'balon' debe ser null, \"pie\" o \"chute\" (sin coordenadas)")
                elif isinstance(enc_def, dict):
                    bdef = enc_def.get("balon")
                    if not isinstance(bdef, dict) or bdef.get("modo") not in (balon, "ambos"):
                        err(f"{pref} el encuadre '{enc}' no define interacción de balón '{balon}'")
                    elif bdef.get("desde") not in nombres_plano:
                        err(f"{pref} el balón del encuadre '{enc}' se ancla a '{bdef.get('desde')}', que no está en personajes")

        if "camiseta_club" in p and p["camiseta_club"] not in CLUBES:
            err(f"{pref} 'camiseta_club' desconocido (válidos: {', '.join(CLUBES)})")
        if "tarjeta" in p:
            tj = p["tarjeta"]
            if not isinstance(tj, dict) or tj.get("quien") not in ("tu", "hermano") \
                    or not isinstance(tj.get("media"), int) or isinstance(tj.get("media"), bool) or not (1 <= tj["media"] <= 99):
                err(f'{pref} \'tarjeta\' debe ser {{ "quien": "tu" o "hermano", "media": 1-99 }}')
            elif not os.path.exists(os.path.join(ROOT, "public", "tarjeta", tj["quien"] + ".png")):
                err(f"{pref} falta el retrato public/tarjeta/{tj['quien']}.png")

        narrador = p.get("narrador", "")
        if not isinstance(narrador, str):
            err(f"{pref} 'narrador' debe ser texto")
        else:
            total_chars += len(narrador.strip())
        marcas = []
        for campo in ("palabra_clave", "palabras_clave"):
            if campo not in p:
                continue
            v = p[campo]
            if campo == "palabra_clave":
                if not isinstance(v, str) or not v.strip():
                    err(f"{pref} 'palabra_clave' debe ser texto no vacío")
                else:
                    marcas.append(v.strip())
            else:
                if not isinstance(v, list) or not v or not all(isinstance(x, str) and x.strip() for x in v):
                    err(f"{pref} 'palabras_clave' debe ser una lista no vacía de textos")
                else:
                    marcas.extend(x.strip() for x in v)
        if marcas and isinstance(narrador, str):
            palabras_narr = {normalizar(x) for x in narrador.split()}
            for m in marcas:
                if normalizar(m) not in palabras_narr:
                    err(f"{pref} la palabra clave '{m}' no aparece en 'narrador'")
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

    # Plano que continúa el chute de la ruleta sin repetirlo: el anterior se corta en el contacto del pie
    # con el balón y este sigue el vuelo (dentro o fuera) y la animación del que chuta desde ese fotograma.
    for n, p in enumerate(planos, 1):
        if not isinstance(p, dict) or "continua_chute" not in p:
            continue
        pref = f"plano {n}:"
        cc = p.get("continua_chute")
        if cc not in CONTINUA_CHUTE:
            err(f"{pref} 'continua_chute' debe ser \"gol\" o \"fallo\"")
            continue
        if isinstance(p.get("vineta"), dict):
            err(f"{pref} 'continua_chute' no vale en una viñeta")
            continue
        ddp = ruleta.get("despues_de_plano") if isinstance(ruleta, dict) else None
        if not isinstance(ddp, int) or isinstance(ddp, bool) or n != ddp + 1:
            err(f"{pref} 'continua_chute' solo vale en el plano justo después de la ruleta (el del resultado)")
        else:
            res_norm = normalizar(str(ruleta.get("resultado", "")))
            if (cc == "gol") != ("gol" in res_norm):
                err(f"{pref} 'continua_chute: \"{cc}\"' no es coherente con ruleta.resultado '{ruleta.get('resultado')}' "
                    "(\"gol\" si el resultado es gol; \"fallo\" si no)")
        if p.get("balon") != "chute":
            err(f"{pref} 'continua_chute' necesita 'balon': \"chute\" (el balón sigue su vuelo desde el contacto)")
        if n < 2 or not isinstance(planos[n - 2], dict):
            err(f"{pref} 'continua_chute' necesita un plano anterior con 'balon': \"chute\"")
            continue
        prev = planos[n - 2]
        if prev.get("balon") != "chute":
            err(f"{pref} el plano {n - 1} debe tener 'balon': \"chute\" (es el chute que continúa el plano {n})")
        if prev.get("encuadre") != p.get("encuadre"):
            err(f"{pref} 'continua_chute' exige el mismo 'encuadre' que el plano {n - 1} para que la acción siga sin cortes")
        prev_esc = prev.get("escenario") if isinstance(prev.get("escenario"), dict) else {}
        p_esc = p.get("escenario") if isinstance(p.get("escenario"), dict) else {}
        if prev_esc.get("nombre") != p_esc.get("nombre") or prev_esc.get("hora") != p_esc.get("hora"):
            err(f"{pref} 'continua_chute' exige el mismo escenario y hora que el plano {n - 1}")
        enc_cur = p.get("encuadre") if isinstance(p.get("encuadre"), str) and "." in p.get("encuadre") else ""
        enc_def = (ENCUADRES.get(p_esc.get("nombre"), {}) or {}).get(enc_cur.partition(".")[2]) or {}
        bdef = enc_def.get("balon") if isinstance(enc_def, dict) else None
        if not isinstance(bdef, dict) or bdef.get("modo") not in ("chute", "ambos"):
            continue
        contacto = bdef.get("contacto", 0.467) if es_num(bdef.get("contacto", 0.467)) else 0.467
        frames_contacto = round(contacto * FPS) + 1
        dur_prev = prev.get("duracion") if es_num(prev.get("duracion")) else 0
        if round(dur_prev * FPS) != frames_contacto:
            err(f"{pref} el plano {n - 1} del chute debe cortarse justo en el contacto: 'duracion' = {frames_contacto / FPS:.2f} s")
        desde = bdef.get("desde")
        p_prev = next((c for c in (prev.get("personajes") or []) if isinstance(c, dict) and c.get("nombre") == desde), None)
        p_cur = next((c for c in (p.get("personajes") or []) if isinstance(c, dict) and c.get("nombre") == desde), None)
        if not p_prev or not p_cur:
            err(f"{pref} 'continua_chute' necesita a '{desde}' (quien chuta) en los planos {n - 1} y {n}")
        elif p_prev.get("animacion") != p_cur.get("animacion"):
            err(f"{pref} '{desde}' debe repetir en el plano {n} la animación del plano {n - 1} "
                f"('{p_prev.get('animacion')}'): la acción sigue desde el contacto sin repetir el chute")

    # ningún encuadre se repite más de 2 veces por episodio (cada frase con imagen tiene que pasar algo distinto)
    usos = {}
    for p in planos:
        if isinstance(p, dict) and isinstance(p.get("encuadre"), str) and p["encuadre"].strip():
            usos.setdefault(p["encuadre"], []).append(planos.index(p) + 1)
    for enc_usado, nums in usos.items():
        if len(nums) > MAX_REPETICIONES_ENCUADRE:
            err(f"el encuadre '{enc_usado}' se repite {len(nums)} veces (planos {', '.join(map(str, nums))}): "
                f"como máximo {MAX_REPETICIONES_ENCUADRE} por episodio; usa otro encuadre o pide uno nuevo")

    n_vinetas = sum(1 for p in planos if isinstance(p, dict) and isinstance(p.get("vineta"), dict))
    if n_vinetas > MAX_VINETAS:
        err(f"hay {n_vinetas} viñetas: como máximo {MAX_VINETAS} por episodio y solo en el momento clave")

    n_claves = 0
    for p in planos:
        if not isinstance(p, dict):
            continue
        if isinstance(p.get("palabra_clave"), str) and p["palabra_clave"].strip():
            n_claves += 1
        if isinstance(p.get("palabras_clave"), list):
            n_claves += sum(1 for x in p["palabras_clave"] if isinstance(x, str) and x.strip())
    if n_claves > MAX_PALABRAS_CLAVE:
        err(f"hay {n_claves} palabras clave: como máximo {MAX_PALABRAS_CLAVE} por episodio "
            "(solo se destacan las marcadas con 'palabra_clave'; no hay elección automática)")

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

    # Miniaturas de la decisión A/B: referencias a planos 3D del mismo guion
    if isinstance(decision, dict):
        planos_3d = [n for n in range(1, len(planos) + 1)
                     if isinstance(planos[n - 1], dict) and not isinstance(planos[n - 1].get("vineta"), dict)]
        if not planos_3d:
            err("la decisión A/B necesita al menos un plano 3D para generar las miniaturas")
        for letra in ("A", "B", "C"):
            m = decision.get(f"miniatura_{letra}")
            if not isinstance(m, dict):
                continue
            if "plano" in m:
                continue
            ref = m.get("de_plano")
            info = infos[ref - 1] if isinstance(ref, int) and not isinstance(ref, bool) and 1 <= ref <= len(planos) else None
            if info is None:
                err(f"decision.miniatura_{letra}: de_plano debe ser un número de plano (1, 2, ...)")
            elif info.get("vineta") is not None:
                err(f"decision.miniatura_{letra}: el plano {ref} no es un plano 3D")
            elif es_num(m.get("en")) and es_num(info.get("dur")) and m["en"] >= info["dur"]:
                err(f"decision.miniatura_{letra}: 'en' ({m['en']} s) debe ser menor que la duración del plano {ref} ({info['dur']} s)")

    extra_dur = 0.0
    if isinstance(res_ant, str) and res_ant.strip():
        extra_dur += INTRO_ESTIMADA
    if isinstance(ruleta, dict):
        extra_dur += ruleta["duracion"] if es_num(ruleta.get("duracion")) else RULETA_DUR_DEF
    if isinstance(decision, dict):
        extra_dur += decision["duracion"] if es_num(decision.get("duracion")) else DECISION_DUR_DEF
    if isinstance(cierre, dict):
        extra_dur += cierre["duracion"] if es_num(cierre.get("duracion")) else CIERRE_DUR_DEF
    objetivo = guion.get("duracion_objetivo")
    if es_num(objetivo) and abs(total_dur + extra_dur - objetivo) > 0.5:
        avi(f"la suma de planos + intro/ruleta/decisión/cierre es {total_dur + extra_dur:.2f} s y duracion_objetivo es {objetivo:.2f} s")
    if total_chars > MAX_CARACTERES_AVISO:
        avi(f"narración con {total_chars} caracteres (más de {MAX_CARACTERES_AVISO}: cuida el gasto de ElevenLabs)")
    return errores, avisos


MAX_PALABRAS_SUB = 5   # las frases largas se muestran en trozos, para que el subtítulo no tape la imagen


def con_frases(palabras):
    """Añade índice de frase (trozo de subtítulo) a cada palabra: cambia al terminar en . ! ? … y,
    en frases largas, cada pocas palabras (antes en una coma o dos puntos)."""
    frases, actual = [], []
    for w in palabras:
        actual.append(w)
        if w["word"].rstrip('"»)]').endswith((".", "!", "?", "…")):
            frases.append(actual)
            actual = []
    if actual:
        frases.append(actual)
    out, sid = [], 0
    for frase in frases:
        # trozos del mismo tamaño (6 palabras -> 3 + 3, no 5 + 1)
        trozo = math.ceil(len(frase) / math.ceil(len(frase) / MAX_PALABRAS_SUB))
        n = 0
        for k, w in enumerate(frase):
            out.append({**w, "sentence": sid})
            n += 1
            quedan = len(frase) - k - 1
            pausa = w["word"].rstrip('"»)]').endswith((",", ":", ";"))
            if quedan >= 2 and ((pausa and n >= 3) or n >= trozo):
                sid += 1
                n = 0
        sid += 1
    return out


def _locucion(bloque, texto):
    """Texto que se manda a la voz: 'locucion' (el mismo texto con [indicaciones] de emoción) o el texto."""
    loc = (bloque.get("locucion") or "").strip()
    if not loc:
        return texto
    solo = lambda t: "".join(c for c in re.sub(r"\[[^\]]*\]", " ", t).lower() if c.isalnum())
    if solo(loc) != solo(texto):
        raise SystemExit(f"ERROR: 'locucion' no dice lo mismo que el texto: «{texto}». No se ha renderizado nada.")
    return loc


VOZ_MIN_DB = -23.0     # volumen medio mínimo de cada frase: las susurradas se suben para que se oigan


def _nivelar(origen, destino):
    """Copia la voz a `destino`, subiendo las frases que han salido demasiado bajas."""
    r = subprocess.run(["ffmpeg", "-nostats", "-i", origen, "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True)
    medio = float(re.search(r"mean_volume: (-?[\d.]+) dB", r.stderr).group(1))
    if medio >= VOZ_MIN_DB:
        shutil.copyfile(origen, destino)
        return
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", origen, "-af",
                    f"volume={VOZ_MIN_DB - medio:.1f}dB,alimiter=limit=0.89:level=disabled",
                    "-c:a", "libmp3lame", "-b:a", "128k", destino], check=True)


def _voz(texto, ctx, speed=None):
    """Devuelve {"audio", "words", ...} para un texto, con caché por hash en assets/audio/motor_*.mp3."""
    cfg = open(os.path.join(ROOT, "config", "voz.json"), encoding="utf-8").read()
    os.makedirs(os.path.join(ROOT, "public", "audio", "motor"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "assets", "audio"), exist_ok=True)
    key = hashlib.sha1((texto + "|" + cfg + "|" + str(speed or "")).encode("utf-8")).hexdigest()[:12]
    nombre = f"motor_{key}"
    mp3 = os.path.join(ROOT, "assets", "audio", nombre + ".mp3")
    wjson = os.path.join(ROOT, "assets", "audio", nombre + "_words.json")
    if not (os.path.exists(mp3) and os.path.exists(wjson)):
        print(f"Voz {ctx}: generando con ElevenLabs ({len(texto)} caracteres)...")
        cmd = [sys.executable, os.path.join(ROOT, "scripts", "generar_voz.py"), texto, nombre]
        if speed:
            cmd += ["--speed", str(speed)]
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if r.returncode != 0:
            detalle = (r.stderr or r.stdout).strip()[-400:]
            raise SystemExit(f"ERROR: fallo al generar la voz ({ctx}): {detalle}\nNo se ha renderizado nada.")
    else:
        print(f"Voz {ctx}: caché ({nombre})")
    dest = os.path.join(ROOT, "public", "audio", "motor", nombre + ".mp3")
    _nivelar(mp3, dest)
    data = json.load(open(wjson, encoding="utf-8"))
    palabras = con_frases(data.get("words", []))
    return {"audio": f"audio/motor/{nombre}.mp3", "words": palabras, "mp3": dest, "nombre": nombre}


def _acortar_voz(v, objetivo, ctx):
    """Si la voz supera `objetivo` s, la acelera con atempo (máx 1,5x) y reescala las marcas de palabra."""
    words = v["words"]
    fin = words[-1]["end"] if words else 0.0
    if fin <= objetivo:
        return v
    factor = fin / max(0.2, objetivo)
    if factor > 1.5:
        raise SystemExit(
            f"ERROR: la voz de {ctx} dura {fin:.2f} s y no cabe en {objetivo:.2f} s ni acelerando (máx 1,5x). "
            "Acorta el texto. No se ha renderizado nada."
        )
    nombre_c = v["nombre"] + "_c"
    mp3c = os.path.join(ROOT, "assets", "audio", nombre_c + ".mp3")
    wc = os.path.join(ROOT, "assets", "audio", nombre_c + "_words.json")
    if not (os.path.exists(mp3c) and os.path.exists(wc)):
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", v["mp3"], "-filter:a", f"atempo={factor:.4f}",
            "-c:a", "libmp3lame", "-b:a", "128k", mp3c,
        ], check=True)
        words_c = [{**w, "start": round(w["start"] / factor, 4), "end": round(w["end"] / factor, 4)} for w in words]
        json.dump({"text": "", "words": words_c}, open(wc, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    dest = os.path.join(ROOT, "public", "audio", "motor", nombre_c + ".mp3")
    shutil.copyfile(mp3c, dest)
    data = json.load(open(wc, encoding="utf-8"))
    return {"audio": f"audio/motor/{nombre_c}.mp3", "words": con_frases(data["words"]), "nombre": nombre_c}


def generar_voces(guion, slug):
    """Genera la voz del resumen inicial, de la ruleta (si la lleva), de cada plano, de la pregunta A/B
    o del cierre."""
    intro = None
    res_ant = guion.get("resultado_anterior")
    if isinstance(res_ant, str) and res_ant.strip():
        texto = res_ant.strip()
        v = _voz(texto, "resumen inicial", speed=INTRO_SPEED)
        v = _acortar_voz(v, INTRO_MAX - 0.04, "resumen inicial")
        fin = v["words"][-1]["end"] if v["words"] else 0.0
        if fin > INTRO_MAX:
            raise SystemExit(
                f"ERROR: 'resultado_anterior' dura {fin:.2f} s de voz y el resumen inicial admite como máximo "
                f"{INTRO_MAX} s. Acorta el texto. No se ha renderizado nada."
            )
        dur = round(min(INTRO_MAX, max(INTRO_MIN, fin + 0.10)), 2)
        if dur < fin:
            dur = min(INTRO_MAX, fin + 0.02)
        intro = {"texto": texto, "duracion": dur, "audio": v["audio"], "words": v["words"]}

    ruleta = None
    rul = guion.get("ruleta")
    if isinstance(rul, dict):
        dur = float(rul.get("duracion", RULETA_DUR_DEF))
        ruleta = {**rul, "duracion": dur, "audio": "", "words": []}
        texto = (rul.get("narrador") or "").strip()
        if texto:
            v = _voz(_locucion(rul, texto), "ruleta")
            fin = v["words"][-1]["end"] if v["words"] else 0.0
            if fin > dur + 0.05:
                raise SystemExit(
                    f"ERROR: la narración de la ruleta termina en {fin:.2f} s y la ruleta dura {dur:.2f} s. "
                    "Acorta el texto o alarga 'ruleta.duracion'. No se ha renderizado nada."
                )
            ruleta["audio"] = v["audio"]
            ruleta["words"] = v["words"]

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
        v = _voz(_locucion(p, texto), f"plano {i}")
        palabras = v["words"]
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
        voces.append({"audio": v["audio"], "words": palabras})

    decision = None
    dec = guion.get("decision")
    if isinstance(dec, dict):
        dur = float(dec.get("duracion", DECISION_DUR_DEF))
        texto = dec["pregunta"].strip()
        v = _voz(_locucion(dec, texto), "pregunta final")
        fin = v["words"][-1]["end"] if v["words"] else 0.0
        if fin > dur + 0.05:
            raise SystemExit(
                f"ERROR: la pregunta de la pantalla A/B termina en {fin:.2f} s y la pantalla dura {dur:.2f} s. "
                "Acorta 'decision.pregunta' o alarga 'decision.duracion'. No se ha renderizado nada."
            )
        decision = {"audio": v["audio"], "words": v["words"], "texto": texto}

    cierre = None
    cie = guion.get("cierre")
    if isinstance(cie, dict):
        dur = float(cie.get("duracion", CIERRE_DUR_DEF))
        texto = texto_cierre(cie)
        v = _voz(_locucion(cie, texto), "cierre")
        fin = v["words"][-1]["end"] if v["words"] else 0.0
        if fin > dur + 0.05:
            raise SystemExit(
                f"ERROR: la narración del cierre termina en {fin:.2f} s y la pantalla dura {dur:.2f} s. "
                "Acorta 'cierre.narrador' o alarga 'cierre.duracion'. No se ha renderizado nada."
            )
        cierre = {"audio": v["audio"], "words": v["words"], "texto": texto}
    return {"intro": intro, "ruleta": ruleta, "planos": voces, "decision": decision, "cierre": cierre}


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
    for q in (3, 5, 7, 10, 14, 18):
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", video,
            "-vf", f"fps=2,scale=540:960,tile=4x{filas}", "-frames:v", "1", "-q:v", str(q), sheet,
        ], check=True)
        if os.path.getsize(sheet) <= 2_000_000:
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


def render_cuadro(guion, plano, t, dest_png, tag, slug):
    """Renderiza un fotograma 3D del guion con MotorGuionCuadro (para viñetas y miniaturas)."""
    cuadro_dir = os.path.join(ROOT, "assets", "audio", "motor")
    os.makedirs(cuadro_dir, exist_ok=True)
    src_path = os.path.join(cuadro_dir, f"cuadro_{slug}_{tag}.json")
    json.dump({"guion": guion, "plano": plano, "tiempo": t}, open(src_path, "w", encoding="utf-8"), ensure_ascii=False)
    os.makedirs(os.path.dirname(dest_png), exist_ok=True)
    r = subprocess.run([
        "npx", "remotion", "still", "MotorGuionCuadro", dest_png,
        f"--props={src_path}", "--frame=0", "--image-format=png",
    ], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(dest_png):
        print("\n".join((r.stderr or r.stdout).strip().splitlines()[-20:]))
        raise SystemExit(f"ERROR: no se pudo generar el fotograma 3D ({tag}).")


def generar_miniaturas(guion, slug):
    """Miniaturas de la pantalla A/B: fotogramas 3D de planos del propio guion (o del indicado en
    decision.miniatura_A/B). Se guardan en public/motor/miniatura_<slug>_<A|B>.png."""
    dec = guion.get("decision")
    if not isinstance(dec, dict):
        return guion
    planos_3d = [(i, p) for i, p in enumerate(guion["planos"], 1) if not isinstance(p.get("vineta"), dict)]
    if not planos_3d:
        raise SystemExit("ERROR: la decisión A/B necesita al menos un plano 3D para las miniaturas.")
    tmp_dir = os.path.join(ROOT, "out", "motor_vinetas")
    opciones = [("A", planos_3d[0]), ("B", planos_3d[-1])] + ([("C", planos_3d[-1])] if dec.get("C") else [])
    for letra, defecto in opciones:
        ref = dec.get(f"miniatura_{letra}")
        base = guion
        if isinstance(ref, dict) and isinstance(ref.get("plano"), dict):
            # miniatura con un plano propio que no sale en el vídeo
            base = {**guion, "planos": [ref["plano"]]}
            plano_n, t = 1, float(ref.get("en", 0))
        elif isinstance(ref, dict):
            plano_n, t = ref["de_plano"], float(ref.get("en", 0))
        else:
            plano_n, p = defecto
            t = round(p["duracion"] * 0.5, 2)
        png_tmp = os.path.join(tmp_dir, f"{slug}_miniatura_{letra}.png")
        print(f"Generando miniatura {letra} de la decisión desde el plano 3D {plano_n} (t={t:.2f} s)...")
        render_cuadro(base, plano_n, t, png_tmp, f"min_{letra}", slug)
        dst_rel = f"motor/miniatura_{slug}_{letra}.png"
        dst_abs = os.path.join(ROOT, "public", dst_rel)
        os.makedirs(os.path.dirname(dst_abs), exist_ok=True)
        shutil.copyfile(png_tmp, dst_abs)
        dec[f"imagen_{letra}"] = dst_rel
    return guion


def generar_vinetas(guion, slug):
    """Cada viñeta de cómic se genera desde el fotograma 3D del propio guion (MotorGuionCuadro),
    nunca reutilizando imágenes antiguas. Devuelve la lista actualizada de planos."""
    for i, p in enumerate(guion["planos"], 1):
        vin = p.get("vineta")
        if not isinstance(vin, dict):
            continue
        ref = vin["de_plano"]
        t = float(vin.get("en", 0))
        tmp_dir = os.path.join(ROOT, "out", "motor_vinetas")
        png_tmp = os.path.join(tmp_dir, f"{slug}_p{i}_src.png")
        print(f"Generando viñeta del plano {i} desde el plano 3D {ref} (t={t:.2f} s)...")
        render_cuadro(guion, ref, t, png_tmp, str(i), slug)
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
    guion = generar_miniaturas(guion, slug)
    props_dir = os.path.join(ROOT, "assets", "audio", "motor")
    os.makedirs(props_dir, exist_ok=True)
    props_path = os.path.join(props_dir, f"props_{slug}.json")
    props = {"guion": guion, "voces": voces["planos"], "intro": voces["intro"], "ruleta": voces["ruleta"],
             "decision": voces["decision"], "cierre": voces["cierre"]}
    json.dump(props, open(props_path, "w", encoding="utf-8"), ensure_ascii=False)

    print("Renderizando con Remotion (MotorGuion)...")
    r = subprocess.run([
        "npx", "remotion", "render", "MotorGuion", out_path,
        f"--props={props_path}", "--codec=h264", "--crf=16", "--pixel-format=yuv420p",
        "--timeout=300000", "--concurrency=3",
    ], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        print("\n".join((r.stderr or r.stdout).strip().splitlines()[-25:]))
        raise SystemExit("ERROR: el render ha fallado.")

    print("Verificando render...")
    v = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "verificar_render.py"), out_path,
                        "--props", props_path],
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
