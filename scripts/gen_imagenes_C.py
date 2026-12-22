#!/usr/bin/env python3
"""Genera imagenes con OpenRouter (google/gemini-nano-banana-3) para la prueba de estilo B.

Uso:
  .venv-img/bin/python -I scripts/gen_imagenes_C.py <salida.png> <prompt.txt> [ref1.png ref2.png ...]
Guarda la imagen y registra el coste real (usage) en out/prueba_C_img/log.json.
"""
import base64
import json
import mimetypes
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG = os.environ.get("OR_LOG", os.path.join(ROOT, "out", "prueba_C_img", "log.json"))
MODEL = os.environ.get("OR_MODEL", "google/gemini-nano-banana-3")
API = "https://openrouter.ai/api/v1/chat/completions"


def get_key():
    env = os.path.expanduser("~/.fcc/.env")
    with open(env, "r", encoding="utf-8") as f:
        m = re.search(r"sk-or-[A-Za-z0-9_\-]+", f.read())
    if not m:
        sys.exit("No se encontro la clave sk-or- en ~/.fcc/.env")
    return m.group(0)


def data_url(path):
    mime = mimetypes.guess_type(path)[0] or "image/png"
    with open(path, "rb") as f:
        b = base64.b64encode(f.read()).decode()
    return f"data:{mime};base64,{b}"


def main():
    out_path, prompt_path = sys.argv[1], sys.argv[2]
    refs = sys.argv[3:]
    prompt = open(prompt_path, "r", encoding="utf-8").read().strip()

    content = [{"type": "text", "text": prompt}]
    for r in refs:
        content.append({"type": "image_url", "image_url": {"url": data_url(r)}})

    body = {
        "model": MODEL,
        "messages": [{"role": "user", "content": content}],
        "modalities": ["image", "text"],
        "image_config": {"aspect_ratio": os.environ.get("OR_ASPECT", "9:16"), "image_size": os.environ.get("OR_SIZE", "2K")},
    }
    req = urllib.request.Request(
        API,
        data=json.dumps(body).encode(),
        headers={
            "Authorization": f"Bearer {get_key()}",
            "Content-Type": "application/json",
            "X-Title": "reels-carrera prueba B",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            data = json.load(resp)
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:500]}")

    msg = data["choices"][0]["message"]
    images = msg.get("images") or []
    if not images:
        sys.exit("Sin imagen en la respuesta: " + json.dumps(msg)[:400])

    url = images[0]["image_url"]["url"]
    b64 = url.split(",", 1)[1]
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(base64.b64decode(b64))

    usage = data.get("usage", {})
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    log = []
    if os.path.exists(LOG):
        log = json.load(open(LOG))
    entry = {"file": os.path.basename(out_path), "model": data.get("model", MODEL),
             "refs": [os.path.basename(r) for r in refs], "usage": usage}
    log.append(entry)
    json.dump(log, open(LOG, "w"), indent=1, ensure_ascii=False)
    print("OK", os.path.basename(out_path), os.path.getsize(out_path), "bytes")
    print("usage:", json.dumps(usage))
    txt = (msg.get("content") or "")
    if isinstance(txt, str) and txt.strip():
        print("texto:", txt.strip()[:200])


if __name__ == "__main__":
    main()
