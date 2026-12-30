#!/usr/bin/env python3
"""Registra el resultado de una votación y actualiza estado.json.

Uso:
  python3 scripts/registrar_voto.py guiones/prueba_formato.json --votos-a 120 --votos-b 95
  python3 scripts/registrar_voto.py guion.json --votos-a 80 --votos-b 80 --episodio 1

Qué hace:
  1. Lee la decisión A/B del guion (textos, riesgos y efectos por opción).
  2. Compara los votos. Si hay empate gana la opción más arriesgada ('decision.riesgo');
     si el riesgo también empata se usa '--empate' (o A por defecto) y se anota en el historial.
  3. Aplica los efectos de la opción ganadora (BIBLIA.md §5): 'media', 'moral' o un atributo
     (ritmo, tiro, pase, regate, fisico, defensa). La media se recalcula desde los atributos.
  4. Añade la decisión al historial con el resultado ganador y guarda el archivo.

Opciones:
  --episodio N     episodio al que pertenece la votación (por defecto, estado["episodio_actual"])
  --empate A|B     desempate manual cuando hay empate y el riesgo también empata
  --estado RUTA    ruta del estado (por defecto estado.json en la raíz del proyecto)
  --fecha AAAA-MM-DD  fecha del resultado (por defecto, hoy)
  --efectos JSON   efectos a aplicar en vez de los del guion (p. ej. tras una ruleta: '{"media": 5}')
  --sin-guardar    no escribe el archivo (solo muestra el resultado)
"""
import argparse
import datetime
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRINCIPALES = {
    "extremo": ("ritmo", "regate", "tiro"),
    "delantero": ("tiro", "fisico", "ritmo"),
    "mediapunta": ("pase", "regate", "tiro"),
}
SECUNDARIO = {"extremo": "pase", "delantero": "regate", "mediapunta": "ritmo"}
DE_ATAQUE = ("ritmo", "tiro", "pase", "regate", "fisico")
ATRIBUTOS = DE_ATAQUE + ("defensa",)


def acotar(v, minimo, maximo):
    return max(minimo, min(maximo, v))


def calcular_media(estado):
    claves = PRINCIPALES.get(estado.get("posicion"), DE_ATAQUE)
    return round(sum(estado["atributos"][k] for k in claves) / len(claves))


def aplicar(estado, cambios):
    """Aplica los efectos al estado y devuelve {clave: {antes, cambio, despues}} de lo que ha variado."""
    malas = [k for k in cambios if k not in ATRIBUTOS + ("media", "moral")]
    if malas:
        raise SystemExit(f"ERROR: efectos desconocidos: {', '.join(malas)} (válidos: media, moral, {', '.join(ATRIBUTOS)})")
    pos = estado.get("posicion")
    if pos is not None and pos not in PRINCIPALES:
        raise SystemExit(f"ERROR: posición desconocida en el estado: {pos}")
    at = estado["atributos"]
    antes = dict(at, moral=estado["moral"], media=calcular_media(estado))
    puntos = int(cambios.get("media", 0))
    if puntos:
        for k in PRINCIPALES.get(pos, DE_ATAQUE):
            at[k] = acotar(at[k] + puntos, 1, 99)
        if pos and puntos > 0:  # el secundario sube 1 por cada 2 puntos de media
            total = estado.get("puntos_secundario", 0) + puntos
            at[SECUNDARIO[pos]] = acotar(at[SECUNDARIO[pos]] + total // 2, 1, 99)
            estado["puntos_secundario"] = total % 2
    for k, v in cambios.items():
        if k in ATRIBUTOS:
            at[k] = acotar(at[k] + v, 1, 99)
    estado["moral"] = acotar(estado["moral"] + cambios.get("moral", 0), 0, 100)
    estado["media"] = calcular_media(estado)
    despues = dict(at, moral=estado["moral"], media=estado["media"])
    return {k: {"antes": antes[k], "cambio": despues[k] - antes[k], "despues": despues[k]}
            for k in despues if despues[k] != antes[k]}


def cargar(ruta):
    if not os.path.exists(ruta):
        raise SystemExit(f"ERROR: no existe '{ruta}'")
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def texto_opcion(decision, letra):
    return (decision.get(letra) or "").strip()


def riesgo_opcion(decision, letra):
    r = decision.get("riesgo") or {}
    v = r.get(letra, 0)
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else 0.0


def efectos_opcion(decision, letra):
    e = (decision.get("efectos") or {}).get(letra) or {}
    return {k: v for k, v in e.items() if isinstance(v, (int, float)) and not isinstance(v, bool)}


def main():
    ap = argparse.ArgumentParser(description="Registra el resultado de una votación y actualiza estado.json")
    ap.add_argument("guion", help="guion JSON con el campo 'decision'")
    ap.add_argument("--votos-a", type=int, required=True)
    ap.add_argument("--votos-b", type=int, required=True)
    ap.add_argument("--votos-c", type=int, default=None, help="solo si la decisión tiene opción C")
    ap.add_argument("--episodio", type=int, default=None)
    ap.add_argument("--empate", choices=["A", "B", "C"], default=None)
    ap.add_argument("--estado", default=os.path.join(ROOT, "estado.json"))
    ap.add_argument("--fecha", default=None)
    ap.add_argument("--efectos", type=json.loads, default=None)
    ap.add_argument("--sin-guardar", action="store_true")
    args = ap.parse_args()

    if args.votos_a < 0 or args.votos_b < 0:
        raise SystemExit("ERROR: los votos no pueden ser negativos")
    guion = cargar(args.guion)
    decision = guion.get("decision")
    if not isinstance(decision, dict) or not decision.get("A") or not decision.get("B"):
        raise SystemExit(f"ERROR: {args.guion} no tiene una decisión A/B válida")
    estado = cargar(args.estado)

    episodio = args.episodio if args.episodio is not None else int(estado.get("episodio_actual", 0))
    letras = ["A", "B"] + (["C"] if decision.get("C") else [])
    if ("C" in letras) != (args.votos_c is not None):
        raise SystemExit("ERROR: --votos-c va con (y solo con) una decisión de tres opciones")
    votos = {"A": args.votos_a, "B": args.votos_b}
    if "C" in letras:
        votos["C"] = args.votos_c
    mejores = [k for k in letras if votos[k] == max(votos.values())]
    empate = len(mejores) > 1
    desempate = None
    if empate:
        riesgos = {k: riesgo_opcion(decision, k) for k in mejores}
        arriesgadas = [k for k in mejores if riesgos[k] == max(riesgos.values())]
        if len(arriesgadas) == 1:
            ganadora, desempate = arriesgadas[0], "mas_arriesgada"
        else:
            ganadora = args.empate if args.empate in arriesgadas else arriesgadas[0]
            desempate = "indicada" if args.empate == ganadora else "sin_diferencia_de_riesgo"
    else:
        ganadora = mejores[0]

    cambios = args.efectos if args.efectos is not None else efectos_opcion(decision, ganadora)
    nueva_posicion = (decision.get("posicion") or {}).get(ganadora)
    if nueva_posicion:
        if nueva_posicion not in PRINCIPALES:
            raise SystemExit(f"ERROR: posición desconocida: {nueva_posicion}")
        estado["posicion"] = nueva_posicion
        estado["media"] = calcular_media(estado)
    aplicados = aplicar(estado, cambios)

    fecha = args.fecha or datetime.date.today().isoformat()
    resultado = f"Ganó la {ganadora}: {texto_opcion(decision, ganadora)}"
    entrada = {
        "episodio": episodio,
        "fecha": fecha,
        "titulo": guion.get("titulo"),
        "opciones": {k: texto_opcion(decision, k) for k in letras},
        "riesgo": {k: riesgo_opcion(decision, k) for k in letras},
        "votos": votos,
        "ganadora": ganadora,
        "empate": empate,
        "desempate": desempate,
        "regla_empate": estado.get("regla_empate", "mas_arriesgada"),
        "plazo_votacion_horas": estado.get("plazo_votacion_horas", 24),
        "resultado": resultado,
        "cambios": aplicados,
        "media": estado["media"],
        "moral": estado["moral"],
        "atributos": dict(estado["atributos"]),
    }
    historial = estado.setdefault("historial", [])
    historial.append(entrada)
    estado["episodio_actual"] = max(int(estado.get("episodio_actual", 0)), episodio + 1)
    estado["ultima_actualizacion"] = fecha

    if not args.sin_guardar:
        with open(args.estado, "w", encoding="utf-8") as f:
            json.dump(estado, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print(f"Episodio {episodio}: " + " / ".join(f"{votos[k]} votos a {k}" for k in letras) + (" (empate)" if empate else ""))
    if empate:
        print(f"  Empate -> gana la opción más arriesgada: {ganadora}" + (f" (desempate {desempate})" if desempate else ""))
    print(f"  {resultado}")
    if aplicados:
        for k, c in aplicados.items():
            print(f"  {k}: {c['antes']} -> {c['despues']} ({c['cambio']:+d})")
    else:
        print("  sin cambios de atributos")
    print(f"  resultado_anterior sugerido: \"Ganó la {ganadora}: {texto_opcion(decision, ganadora)}\"")
    print(f"  estado: {os.path.relpath(args.estado, ROOT)} (episodio_actual {estado['episodio_actual']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
