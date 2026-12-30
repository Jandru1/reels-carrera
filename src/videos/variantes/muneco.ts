// Muñeco V4 configurable: mismo cuerpo/estilo que v4RealIntermedia, pero con parámetros para generar
// cualquier personaje del reparto desde un JSON (assets/reparto/<nombre>.json).
// Todo es geometría three.js por código (sin imágenes de IA).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Rig, RigBuilder, ellipsoid, hairShell, limb, loftY, makeMats, smooth, tubeAlong } from "./rig";
import { pelo as peloProta, mano as manoMuneco } from "./piezas";
import { barbaVolumen, bigoteVolumen, montarCara, trazo } from "./caraNueva";
import { peinadoNuevo } from "./peinadosNuevos";

export type Expr =
  | "triste" | "concentrado" | "neutral" | "alegre" | "celebracion"
  | "ambicion" | "preocupacion" | "sorpresa" | "enfado" | "ilusion" | "chuleria" | "sonrisa";
export type Gaze = { x?: number; y?: number };

export type Peinado =
  | "crop" | "despeinado" | "corto" | "raya_lado" | "rapado" | "rizado"
  | "tupe" | "flequillo" | "entradas" | "media_melena" | "recogido";
export type Rasgos = {
  cejas?: { grosor?: number; altura?: number; inclinacion?: number };
  nariz?: { ancho?: number; largo?: number; punta?: number };
  ojos?: { ancho?: number; alto?: number; sep?: number };
};
export type Barba = "ninguna" | "pocos_dias" | "bigote" | "completa";
export type Torso = "camiseta" | "chaqueta" | "cazadora" | "abrigo" | "sudadera";

export type MunecoConfig = {
  nombre: string;
  piel: string;
  iris: string;
  pelo: { estilo: Peinado; color: string; color2: string; ceja?: string };
  altura: number; // 1 = tú (1,78 m aprox.)
  complexion: number; // 1 = normal
  hombros: number; // 1 = normal
  barba?: Barba;
  barbaColor?: string;
  guantes?: string;
  ropa: {
    torso: Torso;
    manga: "corta" | "larga";
    colorTorso: string;
    colorTorso2: string;
    franja?: string;
    cremallera?: string;
    pantalon: "corto" | "largo";
    colorPantalon: string;
    colorPantalon2?: string;
    medias?: string;
    medias2?: string;
    calzado: "botas" | "zapatos";
    colorCalzado: string;
    colorSuela: string;
    dorsal?: number;
    colorDorsal?: string;
    escudo?: { color: string; color2: string };
    bufanda?: { color: string; color2: string };
    gorra?: { color: string; visera: string };
  };
  cabeza?: { ancho: number; alto: number }; // forma de la cara (1 = normal)
  extras?: Array<"libreta" | "silbato">;
  rasgos?: Rasgos;
  nuevo?: boolean; // PRUEBA sin aprobar: cara, pelo, barba y cuerpo "estilo plastilina"
};

export const PROTAGONISTA: MunecoConfig = {
  nombre: "tu",
  piel: "#f8d5b0",
  iris: "#4f74c4",
  pelo: { estilo: "crop", color: "#e8c168", color2: "#c39a4c", ceja: "#b5853f" },
  altura: 1,
  complexion: 1,
  hombros: 1,
  ropa: {
    torso: "camiseta", manga: "corta", colorTorso: "#f7f5ef", colorTorso2: "#a51d3c",
    pantalon: "corto", colorPantalon: "#21409a", medias: "#f5f2ea", medias2: "#a51d3c",
    calzado: "botas", colorCalzado: "#1b1c22", colorSuela: "#e9e4d8",
  },
};

// cejas por expresión: 3 puntos [x, y] (interior, centro, exterior) del lado derecho (s = 1); el izquierdo es espejo
const BROWS: Record<Expr, { p: Array<[number, number]>; r: number }> = {
  triste: { p: [[0.024, 0.267], [0.066, 0.262], [0.110, 0.243]], r: 0.0112 },
  concentrado: { p: [[0.022, 0.238], [0.066, 0.247], [0.110, 0.264]], r: 0.0135 },
  neutral: { p: [[0.024, 0.256], [0.066, 0.264], [0.110, 0.255]], r: 0.0115 },
  alegre: { p: [[0.024, 0.254], [0.066, 0.272], [0.108, 0.254]], r: 0.011 },
  celebracion: { p: [[0.024, 0.262], [0.066, 0.279], [0.110, 0.262]], r: 0.012 },
  ambicion: { p: [[0.024, 0.244], [0.066, 0.252], [0.110, 0.268]], r: 0.013 },
  preocupacion: { p: [[0.024, 0.270], [0.066, 0.266], [0.110, 0.245]], r: 0.011 },
  sorpresa: { p: [[0.024, 0.279], [0.066, 0.294], [0.110, 0.276]], r: 0.011 },
  // enfado: cejas gruesas muy fruncidas hacia dentro (el extremo interior casi toca al otro)
  enfado: { p: [[0.018, 0.232], [0.064, 0.247], [0.110, 0.263]], r: 0.0135 },
  ilusion: { p: [[0.024, 0.270], [0.066, 0.280], [0.108, 0.264]], r: 0.0105 },
  chuleria: { p: [[0.024, 0.250], [0.066, 0.262], [0.110, 0.264]], r: 0.012 },
  // sonrisa enorme: cejas altas, arqueadas y finas (nada de cejas fruncidas)
  sonrisa: { p: [[0.024, 0.286], [0.068, 0.306], [0.110, 0.283]], r: 0.0096 },
};
// apertura de ojos y desplazamiento de mirada por expresión
const EYES: Record<Exclude<Expr, "celebracion">, { op: number; gy: number }> = {
  triste: { op: 0.86, gy: -0.007 },
  concentrado: { op: 0.52, gy: 0 },
  neutral: { op: 1, gy: 0 },
  alegre: { op: 1, gy: 0 },
  ambicion: { op: 0.82, gy: 0.001 },
  preocupacion: { op: 1.08, gy: 0 },
  sorpresa: { op: 1.32, gy: 0.001 },
  enfado: { op: 0.58, gy: 0.003 },
  ilusion: { op: 1.22, gy: 0.004 },
  chuleria: { op: 0.5, gy: 0 },
  sonrisa: { op: 0.8, gy: 0 },
};

// dígitos de 7 segmentos (para el dorsal de la camiseta)
const SEG: Record<number, string> = {
  0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg",
  6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg",
};
const hex2rgb = (h: string) => {
  const v = h.replace("#", "");
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const mixHex = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hex2rgb(a), [r2, g2, b2] = hex2rgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return "#" + c(r1, r2) + c(g1, g2) + c(b1, b2);
};

// textura de opacidad procedural (campo suave calculado por píxel) para la barba / bigote:
// se ciñe a la superficie esférica de la cara y tiene bordes degradados
const beardAlphaTex = (kind: "pocos_dias" | "bigote") => {
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  const sstep = (e0: number, e1: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let j = 0; j < N; j++) {
    const y = 0.03 + (j / (N - 1)) * 0.135; // fila 0 = v 0 = parte baja de la cara (flipY = false)
    for (let i = 0; i < N; i++) {
      const x = -0.115 + (i / (N - 1)) * 0.23;
      const ax = Math.abs(x);
      let c = 0;
      if (kind === "pocos_dias") {
        // mandíbula: sombra bajo la línea de la mejilla, subiendo hacia las patillas
        const top = 0.116 + 0.038 * sstep(0.035, 0.098, ax);
        const jaw = sstep(0.012, -0.012, y - top) * sstep(0.032, 0.056, y) * sstep(0.116, 0.096, ax);
        // recorte suave alrededor de la boca / labios
        const rm = Math.hypot((x - 0.002) / 0.05, (y - 0.089) / 0.027);
        const mouthCut = sstep(0.82, 1.18, rm);
        const must = sstep(0.0115, 0.007, Math.abs(y - (0.125 - 0.01 * Math.min(1, (ax / 0.055) ** 2))))
          * sstep(0.06, 0.045, ax) * sstep(0.03, 0.055, y);
        c = Math.max(jaw * mouthCut, must);
      } else {
        // bigote: mancha suave sobre el labio superior, algo caída en las puntas
        const yc = 0.126 - 0.014 * Math.min(1, (ax / 0.062) ** 2);
        const r = Math.hypot((x - 0.002) / 0.062, (y - yc) / 0.0125);
        c = sstep(1.25, 0.45, r);
      }
      const val = Math.round(Math.min(1, Math.max(0, c)) * 255);
      const o = (j * N + i) * 4;
      data[o] = val; data[o + 1] = val; data[o + 2] = val; data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

export const geoDigito = (d: number, H: number) => {
  const w = H * 0.46, t = H * 0.13, geos: THREE.BufferGeometry[] = [];
  const segs = SEG[d] ?? "";
  const add = (kind: string) => {
    let g: THREE.BufferGeometry;
    if (kind === "a" || kind === "d" || kind === "g") g = new THREE.BoxGeometry(w - t * 0.6, t, 0.004);
    else g = new THREE.BoxGeometry(t, H / 2 - t * 0.4, 0.004);
    const y = kind === "a" ? H / 2 : kind === "d" ? -H / 2 : kind === "g" ? 0 : kind === "b" || kind === "f" ? H / 4 : -H / 4;
    const x = kind === "b" || kind === "c" ? w / 2 : kind === "e" || kind === "f" ? -w / 2 : 0;
    g.translate(x, y, 0);
    geos.push(g);
  };
  segs.split("").forEach(add);
  return geos;
};

export const buildMuneco = (cfgBase: MunecoConfig, expr: Expr = "alegre", gaze: Gaze = {}): Rig => {
  // PRUEBA: con "personajes_nuevos" en el guion, todos se construyen con el estilo nuevo
  const global = (getInputProps() as { guion?: { personajes_nuevos?: boolean } }).guion?.personajes_nuevos;
  const cfg = global ? { ...cfgBase, nuevo: true } : cfgBase;
  const R = cfg.ropa;
  const b = new RigBuilder(makeMats({}, 0.54));
  const root = b.root;
  root.name = cfg.nombre;
  const PIEL = cfg.piel;
  const PELO = cfg.pelo.color;
  const PELO2 = cfg.pelo.color2;
  const CEJA = cfg.pelo.ceja ?? cfg.pelo.color2;
  const IRIS = cfg.iris;
  const hf = 0.62 + 0.38 * cfg.hombros; // ensancha el tronco en anchura
  const larga = R.manga === "larga";
  const calzado = R.colorCalzado;
  const suela = R.colorSuela;
  const ropaLarga = R.torso !== "camiseta";

  // ---- pelvis + pantalón ----
  const pelvis = b.joint("pelvis", root, [0, 0.86, 0]);
  const spine = b.joint("spine", pelvis, [0, 0.02, 0]);
  b.add(pelvis, loftY([
    { y: -0.07, rx: 0.07, rz: 0.064 }, { y: -0.045, rx: 0.13, rz: 0.104 }, { y: -0.01, rx: 0.164, rz: 0.128 },
    { y: 0.02, rx: 0.152, rz: 0.114 }, { y: 0.045, rx: 0.13, rz: 0.096 },
  ], 40), R.colorPantalon);

  // abrigo largo (faldón hasta medio muslo)
  if (R.torso === "abrigo") {
    b.add(pelvis, loftY([
      { y: -0.30, rx: 0.20, rz: 0.15 }, { y: -0.22, rx: 0.196, rz: 0.148 }, { y: -0.08, rx: 0.19, rz: 0.142 }, { y: 0.03, rx: 0.182, rz: 0.134 },
    ], 40), R.colorTorso);
  }

  for (const s of [1, -1] as const) {
    const S = s === 1 ? "L" : "R";
    const hip = b.joint(`hip${S}`, pelvis, [0.082 * s, -0.02, 0]);
    if (R.pantalon === "corto") {
      b.add(hip, limb([[-0.06, 0.055], [-0.03, 0.078], [0.0, 0.094], [0.03, 0.102], [0.06, 0.105], [0.1, 0.107], [0.2, 0.109], [0.28, 0.112], [0.315, 0.108]], 36), R.colorPantalon);
    } else {
      b.add(hip, limb([[-0.06, 0.058], [-0.02, 0.096], [0.05, 0.103], [0.16, 0.105], [0.28, 0.094], [0.36, 0.081], [0.385, 0.078]], 36), R.colorPantalon);
    }
    b.add(hip, limb([[0.0, 0.088], [0.05, 0.098], [0.12, 0.097], [0.22, 0.088], [0.31, 0.074], [0.365, 0.066], [0.38, 0.064]], 36), PIEL);
    const knee = b.joint(`knee${S}`, hip, [0, -0.38, 0]);
    if (R.pantalon === "largo") {
      b.add(knee, limb([[-0.035, 0.078], [0.0, 0.079], [0.08, 0.078, -0.004], [0.16, 0.074, -0.006], [0.26, 0.066, -0.004], [0.335, 0.059], [0.372, 0.056]], 36), R.colorPantalon);
      if (R.colorPantalon2) b.add(knee, limb([[0.02, 0.0815], [0.08, 0.081, -0.004], [0.16, 0.077, -0.006]], 24), R.colorPantalon2);
    } else {
      b.add(knee, limb([[-0.075, 0.065], [-0.04, 0.0655], [0.0, 0.064], [0.06, 0.063]], 36), PIEL);
      b.add(knee, limb([[0.02, 0.068], [0.06, 0.073, -0.005], [0.12, 0.077, -0.008], [0.2, 0.071, -0.006], [0.28, 0.058, -0.003], [0.34, 0.048], [0.375, 0.044], [0.385, 0.04]], 36), R.medias ?? "#f5f2ea");
      b.add(knee, loftY([{ y: 0.002, rx: 0.0705, rz: 0.0705, z: -0.001 }, { y: -0.03, rx: 0.0725, rz: 0.0725, z: -0.004 }, { y: -0.066, rx: 0.0755, rz: 0.0755, z: -0.006 }], 28), R.medias2 ?? R.colorTorso2);
    }
    const ankle = b.joint(`ankle${S}`, knee, [0, -0.375, 0]);
    b.add(ankle, ellipsoid(0.058, 0.022, 0.135), suela, [0, -0.06, 0.05]);
    b.add(ankle, ellipsoid(0.054, 0.05, 0.118), calzado, [0, -0.026, 0.048]);
    b.add(ankle, ellipsoid(0.055, 0.056, 0.062), calzado, [0, -0.006, -0.006]);
    b.add(ankle, ellipsoid(0.032, 0.007, 0.008), suela, [0, -0.017, 0.068], [0.35, 0, 0]);
    b.add(ankle, ellipsoid(0.032, 0.007, 0.008), suela, [0, -0.026, 0.094], [0.45, 0, 0]);

    // brazo
    const sh = b.joint(`shoulder${S}`, spine, [0.192 * s * cfg.hombros * (cfg.nuevo ? 0.91 : 1), cfg.nuevo ? 0.34 : 0.355, 0]);
    b.add(sh, ellipsoid(0.07, 0.06, 0.068), R.colorTorso, [-0.022 * s, -0.008, 0]);
    if (larga) {
      b.add(sh, limb([[-0.028, 0.042], [0.0, 0.068], [0.05, 0.078], [0.115, 0.083], [0.2, 0.076], [0.27, 0.068], [0.3, 0.064]], 36), R.colorTorso);
      b.add(sh, loftY([{ y: -0.292, rx: 0.0685, rz: 0.0685 }, { y: -0.316, rx: 0.067, rz: 0.067 }], 28), R.colorTorso2);
    } else {
      b.add(sh, limb([[-0.028, 0.04], [0.0, 0.064], [0.05, 0.073], [0.115, 0.073], [0.13, 0.071]], 36), R.colorTorso);
      b.add(sh, loftY([{ y: -0.116, rx: 0.0745, rz: 0.0745 }, { y: -0.142, rx: 0.073, rz: 0.073 }], 28), R.colorTorso2);
    }
    b.add(sh, limb([[0.1, 0.064], [0.16, 0.067], [0.22, 0.063], [0.285, 0.054], [0.3, 0.052]], 36), PIEL);
    const el = b.joint(`elbow${S}`, sh, [0, -0.285, 0]);
    if (larga) {
      b.add(el, limb([[-0.04, 0.066], [0.0, 0.068], [0.06, 0.063], [0.14, 0.056], [0.22, 0.048], [0.26, 0.046]], 36), R.colorTorso);
      b.add(el, loftY([{ y: -0.242, rx: 0.05, rz: 0.05 }, { y: -0.268, rx: 0.048, rz: 0.048 }], 24), R.colorTorso2);
    } else {
      b.add(el, limb([[-0.05, 0.053], [-0.02, 0.0535], [0.03, 0.056], [0.09, 0.053], [0.17, 0.045], [0.24, 0.038], [0.26, 0.036]], 36), PIEL);
    }
    const wr = b.joint(`wrist${S}`, el, [0, -0.26, 0]);
    manoMuneco(b, wr, s, cfg.guantes ?? PIEL, cfg.guantes ? 1.12 : 1);
    sh.rotation.z = 0.22 * s;
    el.rotation.x = -0.14;
  }

  // ---- tronco ----
  const T = (y: number, rx: number, k = 0.72) => {
    const m = y > 0.17 ? hf : 1;
    return { y, rx: rx * m, rz: rx * k * m };
  };
  const troncoRxs = (cfg.nuevo ? [
    // hombros caídos y algo de vuelo abajo, como un muñeco de plastilina
    [-0.085, 0.19, 0.84], [-0.06, 0.2, 0.86], [-0.005, 0.192, 0.88], [0.05, 0.176, 0.86], [0.11, 0.166], [0.17, 0.168],
    [0.23, 0.172], [0.29, 0.176, 0.7], [0.34, 0.172, 0.7], [0.375, 0.158, 0.7], [0.405, 0.132, 0.7], [0.435, 0.092], [0.458, 0.064],
  ] : [
    [-0.055, 0.17, 0.76], [-0.04, 0.183, 0.76], [-0.005, 0.18, 0.76], [0.03, 0.171, 0.75], [0.07, 0.164], [0.11, 0.163], [0.17, 0.168],
    [0.23, 0.179], [0.29, 0.19, 0.7], [0.34, 0.196, 0.7], [0.375, 0.19, 0.7], [0.405, 0.164, 0.7], [0.435, 0.11], [0.458, 0.066],
  ]) as Array<[number, number, number?]>;
  // la ropa de abrigo añade algo de volumen al tronco
  const gr = ropaLarga ? 0.008 : 0;
  b.add(spine, loftY(troncoRxs.map(([y, rx, k]) => {
    const s = T(y, rx + (gr && y > -0.06 ? gr : 0), k ?? 0.72);
    return s;
  }), 44), R.colorTorso);
  b.add(spine, new THREE.TorusGeometry(0.076, 0.026, 16, 36), R.colorTorso2, [0, 0.451, 0.003], [Math.PI / 2, 0, 0], [1, 0.84, 1]);

  // franja horizontal (chupa) y cremallera (chaquetas/abrigos/chándal)
  const surfTorso = (y: number) => {
    let prev = troncoRxs[0], next = troncoRxs[troncoRxs.length - 1];
    for (let i = 0; i < troncoRxs.length - 1; i++) {
      if (y >= troncoRxs[i][0] && y <= troncoRxs[i + 1][0]) { prev = troncoRxs[i]; next = troncoRxs[i + 1]; break; }
    }
    const t = (y - prev[0]) / Math.max(1e-5, next[0] - prev[0]);
    const rx = (prev[1] + (next[1] - prev[1]) * t) + gr;
    const k = (prev[2] ?? 0.72) + ((next[2] ?? 0.72) - (prev[2] ?? 0.72)) * t;
    const m = y > 0.17 ? hf : 1;
    return { rx: rx * m, rz: rx * k * m };
  };
  if (R.franja) {
    const y0 = 0.262, y1 = 0.3;
    const s0 = surfTorso(y0), s1 = surfTorso(y1);
    b.add(spine, loftY([
      { y: y0, rx: s0.rx + 0.004, rz: s0.rz + 0.004 }, { y: y1, rx: s1.rx + 0.004, rz: s1.rz + 0.004 },
    ], 44), R.franja);
  }
  if (R.cremallera) {
    const pts: Array<[number, number, number]> = [];
    for (const y of [0.05, 0.12, 0.2, 0.28, 0.36, 0.43]) {
      const ss = surfTorso(y);
      pts.push([0, y, ss.rz + 0.004]);
    }
    b.add(spine, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.006, 8, false), R.cremallera);
  }
  if (cfg.nuevo) {
    // ropa "cosida": dobladillo, pliegues en la cintura y, en chaquetas, solapas y bolsillos
    const sombra = mixHex(R.colorTorso, "#1c1410", 0.22);
    const en = (x: number, y: number, d = 0.003): [number, number, number] => {
      const ss = surfTorso(y);
      return [x, y, ss.rz * Math.sqrt(Math.max(0, 1 - (x / ss.rx) ** 2)) + d];
    };
    const bajo = surfTorso(-0.05);
    if (R.torso !== "abrigo") b.add(spine, new THREE.TorusGeometry(1, 0.045, 8, 48), sombra, [0, -0.07, 0], [Math.PI / 2, 0, 0], [bajo.rx + 0.008, bajo.rz + 0.008, 0.2]);
    for (const [x0, y0, x1, y1] of [[-0.13, 0.07, -0.05, 0.045], [0.13, 0.1, 0.06, 0.06], [-0.12, 0.015, -0.06, 0.008]]) {
      b.add(spine, trazo([en(x0, y0, 0), en((x0 + x1) / 2, (y0 + y1) / 2 - 0.006, 0.004), en(x1, y1, 0)], [0.001, 0.0055, 0.001], 10), sombra);
    }
    if (R.torso === "sudadera") {
      // capucha caída, cordones y bolsillo de canguro
      b.add(spine, new THREE.TorusGeometry(0.092, 0.034, 12, 32), R.colorTorso2, [0, 0.432, -0.035], [Math.PI / 2 - 0.45, 0, 0]);
      for (const s of [1, -1]) b.add(spine, trazo([en(s * 0.028, 0.41, 0.012), en(s * 0.034, 0.34, 0.012), en(s * 0.032, 0.28, 0.01)], [0.004, 0.004, 0.006], 10), "#e8e4dc");
      b.add(spine, trazo([en(-0.1, 0.05), en(-0.065, 0.13, 0.006), en(0, 0.135, 0.008), en(0.065, 0.13, 0.006), en(0.1, 0.05)], [0.004, 0.005, 0.005, 0.005, 0.004], 24), sombra);
    } else if (ropaLarga && !R.bufanda) {
      for (const s of [1, -1]) {
        b.add(spine, trazo([en(s * 0.062, 0.438, 0.006), en(s * 0.05, 0.39, 0.012), en(s * 0.008, 0.33, 0.006)], [0.012, 0.019, 0.003], 12), R.colorTorso2);
        b.add(spine, trazo([en(s * 0.05, 0.13), en(s * 0.085, 0.125, 0.006), en(s * 0.12, 0.115)], [0.004, 0.006, 0.004], 10), R.colorTorso2);
        b.add(spine, trazo([en(s * 0.055, 0.118, 0.001), en(s * 0.085, 0.075, 0.002), en(s * 0.115, 0.105, 0.001)], [0.0016, 0.0022, 0.0016], 10), sombra);
      }
    }
  }
  if (R.dorsal !== undefined) {
    const str = String(R.dorsal);
    const Hn = 0.076, dx = Hn * 0.82;
    const zc = surfTorso(0.3).rz + 0.006;
    str.split("").forEach((ch, i) => {
      const d = parseInt(ch, 10);
      const off = (i - (str.length - 1) / 2) * dx;
      for (const g of geoDigito(d, Hn)) {
        const m = b.add(spine, g, R.colorDorsal ?? "#ffffff", [off, 0.3, zc]);
        m.castShadow = false;
      }
    });
  }
  if (R.escudo) {
    const sh = new THREE.Shape();
    sh.moveTo(-0.024, 0.03); sh.lineTo(0.024, 0.03); sh.lineTo(0.024, -0.006);
    sh.quadraticCurveTo(0.02, -0.024, 0, -0.034); sh.quadraticCurveTo(-0.02, -0.024, -0.024, -0.006); sh.closePath();
    const ex = 0.085 * hf, ey = 0.366;
    const s = surfTorso(ey);
    const ez = s.rz * Math.sqrt(Math.max(0, 1 - (ex / s.rx) ** 2)) + 0.005;
    b.add(spine, new THREE.ShapeGeometry(sh, 12), R.escudo.color, [ex, ey, ez], [0, 0.25, 0]);
    b.add(spine, ellipsoid(0.011, 0.011, 0.004), R.escudo.color2, [ex, ey + 0.004, ez + 0.002], [0, 0.25, 0]);
  }

  // ---- cuello + cabeza ----
  const neck = b.joint("neck", spine, [0, 0.445, 0]);
  b.add(neck, loftY([{ y: -0.045, rx: 0.07, rz: 0.064 }, { y: 0.02, rx: 0.06, rz: 0.057 }, { y: 0.075, rx: 0.058, rz: 0.058 }], 28), PIEL);
  const head = b.joint("head", neck, [0, 0.065, 0]);
  if (cfg.cabeza) head.scale.set(cfg.cabeza.ancho, cfg.cabeza.alto, 1);
  if (cfg.nuevo) head.scale.multiplyScalar(1.03);
  const RX = 0.158, RY = 0.198, RZ = 0.17, CY = 0.175, CZ = 0.005;
  const g = new THREE.SphereGeometry(1, 56, 40);
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const pa = g.getAttribute("position");
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) {
      const t = -y;
      x *= 1 - (cfg.nuevo ? 0.22 : 0.3) * Math.pow(t, 1.6);
      z *= 1 - (z < 0 ? 0.36 : 0.11) * Math.pow(t, 1.6);
    }
    pa.setXYZ(i, x * RX, y * RY, z * RZ);
  }
  const hg = mergeVertices(g, 1e-5);
  hg.computeVertexNormals();
  hg.translate(0, CY, CZ);
  b.add(head, hg, PIEL);
  const hz = (x: number, y: number) => {
    const ny = (y - CY) / RY, t = Math.max(0, -ny);
    const fx = 1 - (cfg.nuevo ? 0.22 : 0.3) * Math.pow(t, 1.6), fz = 1 - 0.11 * Math.pow(t, 1.6);
    const q = 1 - ny * ny - Math.pow(x / (RX * fx), 2);
    return CZ + RZ * fz * Math.sqrt(Math.max(0, q));
  };

  // rasgos variables por personaje (para que no parezcan clones)
  const rOjos = cfg.rasgos?.ojos ?? {};
  const oAncho = (rOjos.ancho ?? 1) * 1.2, oAlto = (rOjos.alto ?? 1) * 1.2, oSep = rOjos.sep ?? 1;
  const rNariz = cfg.rasgos?.nariz ?? {};
  const nAncho = (rNariz.ancho ?? 1) * 0.74, nLargo = (rNariz.largo ?? 1) * 0.82, nPunta = (rNariz.punta ?? 1) * 0.9;
  const rCejas = cfg.rasgos?.cejas ?? {};
  const cGrosor = rCejas.grosor ?? 1, cAltura = rCejas.altura ?? 0, cInclin = rCejas.inclinacion ?? 0;

  if (cfg.nuevo) {
    montarCara({ b, head, hz, mix: mixHex, piel: PIEL, iris: IRIS, ceja: mixHex(CEJA, PELO, 0.45), expr, gaze, grosorCeja: cGrosor, ojos: cfg.rasgos?.ojos, nariz: cfg.rasgos?.nariz, arrugas: ["#bcb9b3"].includes(PELO) || cfg.nombre.startsWith("ojeador"), mujer: cfg.nombre === "madre" || cfg.pelo.estilo === "media_melena" || cfg.pelo.estilo === "recogido" }, cfg.nombre);
  } else {
  // orejas, ojos, cejas y nariz
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.024, 0.046, 0.036), PIEL, [0.154 * s, 0.176, -0.006], [0, -0.2 * s, 0]);
    const ex = 0.065 * oSep * s, ey = 0.186, z = hz(ex, ey);
    if (expr === "celebracion" || expr === "sonrisa") {
      // ojos cerrados en arco de felicidad (∩): párpado del color de la piel y línea curva oscura
      const LRX = 0.036, LRY = 0.040, LRZ = 0.020, LZ = z - 0.014;
      b.add(head, ellipsoid(LRX, LRY, LRZ), PIEL, [ex, ey, LZ]);
      const lz = (dx: number, dy: number) => LZ + LRZ * Math.sqrt(Math.max(0, 1 - (dx / LRX) ** 2 - (dy / LRY) ** 2)) + 0.0015;
      const arc: Array<[number, number]> = [[-0.029, -0.010], [-0.017, 0.007], [0, 0.013], [0.017, 0.007], [0.029, -0.010]];
      b.add(head, tubeAlong(arc.map(([dx, dy]) => [ex + dx, ey + dy, lz(dx, dy)] as [number, number, number]), 0.005, 20), "#2b1d22");
    } else {
      const { op, gy } = EYES[expr];
      const k = 0.55 + 0.45 * op;
      const nx = ex / (RX * RX), ny = (ey - CY) / (RY * RY), nz = (z - CZ) / (RZ * RZ);
      const nl = Math.hypot(nx, ny, nz);
      const eye = new THREE.Group();
      eye.position.set(ex, ey, z);
      eye.rotation.y = Math.atan2(nx / nl, nz / nl);
      // enfado: ojo más estrecho y ladeado hacia la nariz (el párpado cae hacia dentro, como las cejas)
      const enf = expr === "enfado";
      if (enf) eye.rotation.z = 0.24 * s;
      head.add(eye);
      const ew = 0.026 * oAncho * (enf ? 1.08 : 1), eh = 0.029 * oAlto * (enf ? 0.76 : 1);
      b.add(eye, ellipsoid(ew, eh, 0.008), "#fbfaf5", [0, 0, -0.004]);
      // sin contorno grueso arriba/abajo: solo una línea fina en el párpado superior
      const lop = Math.min(1.06, op);
      const ly = (v: number) => v * eh * (0.3 + 0.7 * lop);
      b.add(eye, tubeAlong([
        [-ew * 1.02, ly(0.16), 0.0035], [-ew * 0.55, ly(0.84), 0.006], [0, ly(1.0), 0.007], [ew * 0.55, ly(0.84), 0.006], [ew * 1.02, ly(0.16), 0.0035],
      ], 0.0023, 16), "#3b2a26");
      const gx = gaze.x ?? 0, gyv = (gaze.y ?? 0) + gy;
      b.add(eye, ellipsoid(0.0135 * oAncho, 0.0145 * k * oAlto, 0.004), IRIS, [-0.0015 * s + gx, gyv, 0.002]);
      b.add(eye, ellipsoid(0.0072 * oAncho, 0.0086 * k * oAlto, 0.003), "#16161e", [-0.0015 * s + gx, gyv, 0.004]);
      b.add(eye, ellipsoid(0.0034, 0.0038 * k, 0.0025), "#ffffff", [-0.0015 * s + gx - 0.005, 0.0058 * k + gyv, 0.0055]);
      b.add(eye, ellipsoid(0.0016, 0.0018 * k, 0.002), "#ffffff", [-0.0015 * s + gx + 0.0042, -0.0055 * k + gyv, 0.0055]);
      if (expr === "triste") {
        const tx = ex + 0.031 * s, ty = ey - 0.022 + gy;
        const tz = hz(tx, ty);
        b.add(head, ellipsoid(0.0085, 0.0125, 0.008), "#bfe3f7", [tx, ty, tz + 0.004], [0, 0, -0.25 * s]);
        b.add(head, ellipsoid(0.0028, 0.0032, 0.003), "#ffffff", [tx - 0.002 * s, ty + 0.004, tz + 0.010]);
      }
    }
    if (expr === "concentrado") {
      for (const fx of [-0.011, 0.011]) {
        b.add(head, tubeAlong([[fx, 0.234, hz(fx, 0.234) + 0.003], [fx * 1.15, 0.248, hz(fx * 1.15, 0.248) + 0.003], [fx * 0.9, 0.260, hz(fx * 0.9, 0.260) + 0.003]], 0.0032, 12), "#d39d7c");
      }
    }
    const bw = BROWS[expr];
    const raise = expr === "sonrisa"
      ? 0
      : s === 1
        ? (expr === "alegre" ? 0.009 : expr === "chuleria" ? 0.028 : 0)
        : (expr === "chuleria" ? -0.012 : 0);
    const br = bw.p.map(([x, y], i) => [x * s, y + raise * [0.4, 1, 0.25][i] + cAltura + cInclin * (0.07 - x)] as [number, number]);
    b.add(head, tubeAlong(br.map(([x, y]) => [x, y, hz(x, y) + 0.005] as [number, number, number]), bw.r * cGrosor, 16), CEJA);
  }
  if (expr === "enfado") {
    // arruga del ceño: dos pliegues cortos encima de las cejas, en tono de sombra de piel (no es contorno)
    const surco = mixHex(PIEL, "#b4605a", 0.5);
    for (const s of [1, -1] as const) {
      b.add(head, tubeAlong([
        [s * 0.009, 0.250, hz(s * 0.009, 0.250) + 0.003], [s * 0.011, 0.257, hz(s * 0.011, 0.257) + 0.004], [s * 0.014, 0.264, hz(s * 0.014, 0.264) + 0.003],
      ], 0.0022, 12), surco);
    }
  }
  b.add(head, ellipsoid(0.026 * nAncho, 0.032 * nLargo, 0.03 * nAncho), PIEL, [0.002, 0.152, hz(0, 0.152) + 0.007], [-0.28, 0, 0]);
  b.add(head, ellipsoid(0.017 * nAncho * nPunta, 0.012 * nPunta, 0.015 * nAncho), PIEL, [0.002, 0.139 - (nLargo - 1) * 0.006, hz(0, 0.139) + 0.011]);

  // boca
  const mz = (x: number, y: number, d = 0) => hz(x, y) + d;
  const lip = mixHex(PIEL, "#b4605a", 0.42);
  const lipD = mixHex(PIEL, "#7f4440", 0.5);
  const seam = (pts: Array<[number, number]>, r = 0.0021) =>
    b.add(head, tubeAlong(pts.map(([x, y]) => [x, y, mz(x, y, 0.005)] as [number, number, number]), r, 20), lipD);
  const nAntes = head.children.length;
  if (expr === "triste") {
    // tristeza: comisuras caídas, labios suaves
    b.add(head, ellipsoid(0.026, 0.006, 0.009), lip, [0.002, 0.086, mz(0.002, 0.086, 0.003)]);
    b.add(head, ellipsoid(0.022, 0.007, 0.010), lip, [0.002, 0.077, mz(0.002, 0.077, 0.004)]);
    seam([[-0.034, 0.077], [-0.016, 0.084], [0.002, 0.087], [0.020, 0.084], [0.038, 0.077]]);
  } else if (expr === "concentrado") {
    // concentración: boca firme y cerrada
    b.add(head, ellipsoid(0.027, 0.0055, 0.009), lip, [0.002, 0.09, mz(0.002, 0.09, 0.003)]);
    b.add(head, ellipsoid(0.023, 0.0065, 0.010), lip, [0.002, 0.08, mz(0.002, 0.08, 0.004)]);
    seam([[-0.034, 0.086], [-0.014, 0.084], [0.002, 0.083], [0.020, 0.084], [0.038, 0.086]]);
  } else if (expr === "neutral") {
    // serenidad: boca cerrada, sonrisa leve
    b.add(head, ellipsoid(0.027, 0.0055, 0.009), lip, [0.002, 0.095, mz(0.002, 0.095, 0.003)]);
    b.add(head, ellipsoid(0.024, 0.0075, 0.010), lip, [0.002, 0.081, mz(0.002, 0.081, 0.004)]);
    seam([[-0.031, 0.091], [-0.014, 0.087], [0.002, 0.086], [0.018, 0.087], [0.035, 0.091]]);
  } else if (expr === "alegre") {
    // alegría: sonrisa abierta con dientes
    b.add(head, ellipsoid(0.058, 0.017, 0.018), "#5c2b2a", [0.004, 0.09, mz(0.004, 0.09, -0.004)]);
    b.add(head, ellipsoid(0.044, 0.0065, 0.011), "#fffdf6", [0.004, 0.098, mz(0.004, 0.098, 0.006)]);
    b.add(head, ellipsoid(0.05, 0.007, 0.012), lip, [0.004, 0.109, mz(0.004, 0.109, 0.002)]);
    b.add(head, ellipsoid(0.036, 0.0065, 0.009), lip, [0.004, 0.071, mz(0.004, 0.071, 0.001)]);
  } else if (expr === "ambicion") {
    // ambición: media sonrisa cerrada, muy subida de un lado
    b.add(head, ellipsoid(0.028, 0.0055, 0.009), lip, [0.003, 0.092, mz(0.003, 0.092, 0.002)], [0, 0, 0.18]);
    b.add(head, ellipsoid(0.024, 0.007, 0.010), lip, [0.004, 0.08, mz(0.004, 0.08, 0.004)], [0, 0, 0.18]);
    seam([[-0.032, 0.081], [-0.008, 0.083], [0.018, 0.09], [0.046, 0.108]], 0.0028);
    seam([[0.04, 0.112], [0.047, 0.107], [0.049, 0.099]], 0.002);
  } else if (expr === "preocupacion") {
    // preocupación: boca pequeña tensa, entreabierta
    b.add(head, ellipsoid(0.024, 0.006, 0.009), lip, [0.002, 0.09, mz(0.002, 0.09, 0.003)]);
    b.add(head, ellipsoid(0.02, 0.0065, 0.010), lip, [0.002, 0.077, mz(0.002, 0.077, 0.004)]);
    b.add(head, ellipsoid(0.015, 0.005, 0.008), "#5c2b2a", [0.002, 0.083, mz(0.002, 0.083, 0.005)]);
    seam([[-0.026, 0.079], [-0.01, 0.085], [0.002, 0.086], [0.015, 0.085], [0.030, 0.079]]);
  } else if (expr === "sorpresa") {
    // sorpresa: boca redonda en O
    b.add(head, ellipsoid(0.022, 0.024, 0.010), lip, [0.002, 0.083, mz(0.002, 0.083, 0.002)]);
    b.add(head, ellipsoid(0.014, 0.017, 0.008), "#4a1f20", [0.002, 0.083, mz(0.002, 0.083, 0.006)]);
  } else if (expr === "enfado") {
    // enfado: labios muy apretados y comisuras caídas (boca de pocos amigos)
    // la línea de la boca queda dentro de los labios: nada de puntas sueltas en las comisuras
    b.add(head, ellipsoid(0.036, 0.0058, 0.010), lip, [0.002, 0.093, mz(0.002, 0.093, 0.003)]);
    b.add(head, ellipsoid(0.031, 0.0078, 0.011), lip, [0.002, 0.079, mz(0.002, 0.079, 0.004)]);
    const sf: Array<[number, number, number]> = [
      [-0.032, 0.077, 0.002], [-0.024, 0.081, 0.004], [-0.010, 0.085, 0.005], [0.002, 0.086, 0.005],
      [0.014, 0.085, 0.005], [0.028, 0.081, 0.004], [0.036, 0.077, 0.002],
    ];
    b.add(head, tubeAlong(sf.map(([x, y, d]) => [x, y, mz(x, y, d)] as [number, number, number]), 0.0027, 20), lipD);
  } else if (expr === "ilusion") {
    // ilusión: boca entreabierta sonriendo, en forma de D
    b.add(head, ellipsoid(0.038, 0.020, 0.010), "#5c2b2a", [0.002, 0.082, mz(0.002, 0.082, -0.001)]);
    b.add(head, ellipsoid(0.030, 0.0065, 0.009), "#fffdf6", [0.002, 0.094, mz(0.002, 0.094, 0.004)]);
    b.add(head, ellipsoid(0.02, 0.007, 0.008), "#c9585c", [0.002, 0.069, mz(0.002, 0.069, 0.003)]);
    seam([[-0.046, 0.102], [-0.022, 0.097], [0.002, 0.096], [0.026, 0.097], [0.050, 0.102]], 0.0025);
  } else if (expr === "sonrisa") {
    // sonrisa enorme: boca muy abierta de oreja a oreja, dientes arriba, lengua y labios suaves
    // (el interior va hundido: no debe asomar por delante de los labios)
    b.add(head, ellipsoid(0.066, 0.025, 0.012), "#5c2b2a", [0.004, 0.085, mz(0.004, 0.085, -0.008)]);
    b.add(head, ellipsoid(0.052, 0.010, 0.010), "#fffdf6", [0.004, 0.101, mz(0.004, 0.101, 0.003)]);
    b.add(head, ellipsoid(0.036, 0.009, 0.009), "#c9585c", [0.004, 0.069, mz(0.004, 0.069, -0.001)]);
    b.add(head, ellipsoid(0.052, 0.0085, 0.012), lip, [0.004, 0.114, mz(0.004, 0.114, 0.002)]);
    b.add(head, ellipsoid(0.048, 0.0085, 0.011), lip, [0.004, 0.059, mz(0.004, 0.059, 0.002)]);
    // mejillas alzadas y sonrosadas de la sonrisa (suaves, integradas en la cara)
    const mejilla = mixHex(PIEL, "#e2705f", 0.24);
    for (const sx of [1, -1]) b.add(head, ellipsoid(0.026, 0.018, 0.011), mejilla, [sx * 0.088, 0.116, mz(sx * 0.088, 0.116, -0.006)]);
  } else if (expr === "chuleria") {
    // chulería / desafío: sonrisa de medio lado (comisura izquierda arriba) y una ceja alzada
    b.add(head, ellipsoid(0.028, 0.0055, 0.009), lip, [0.002, 0.093, mz(0.002, 0.093, 0.003)]);
    b.add(head, ellipsoid(0.024, 0.007, 0.010), lip, [0.002, 0.08, mz(0.002, 0.08, 0.004)]);
    seam([[-0.042, 0.097], [-0.014, 0.085], [0.008, 0.083], [0.028, 0.085]], 0.0022);
  } else {
    // celebración: boca abierta gritando con labios suaves, sin contorno marrón (mismo estilo que alegre)
    b.add(head, ellipsoid(0.058, 0.034, 0.024), "#4a1f20", [0.004, 0.078, mz(0.004, 0.078, -0.006)]);
    b.add(head, ellipsoid(0.030, 0.013, 0.012), "#c9585c", [0.004, 0.058, mz(0.004, 0.058, 0.003)]);
    b.add(head, ellipsoid(0.045, 0.0085, 0.012), "#fffdf6", [0.004, 0.103, mz(0.004, 0.103, 0.005)]);
    b.add(head, ellipsoid(0.031, 0.006, 0.010), "#fffdf6", [0.004, 0.048, mz(0.004, 0.048, 0.004)]);
    b.add(head, ellipsoid(0.052, 0.0075, 0.012), lip, [0.004, 0.116, mz(0.004, 0.116, 0.002)]);
    b.add(head, ellipsoid(0.044, 0.0065, 0.010), lip, [0.004, 0.041, mz(0.004, 0.041, 0.002)]);
  }

  {
    const boca = new THREE.Group();
    const piezas = head.children.slice(nAntes);
    piezas.forEach((p) => boca.add(p));
    const KX = 1.22, KY = 1.18, Y0 = 0.084;
    boca.scale.set(KX, KY, 1);
    boca.position.set(0, Y0 * (1 - KY), 0.0015);
    head.add(boca);
  }

  }

  if (cfg.nuevo && (cfg.barba === "pocos_dias" || cfg.barba === "completa")) {
    const completa = cfg.barba === "completa";
    barbaVolumen(b, head, hz, mixHex(cfg.barbaColor ?? PELO, PIEL, completa ? 0.08 : 0.3), completa);
  }

  if (cfg.nuevo && cfg.barba === "bigote") bigoteVolumen(b, head, hz, mixHex(cfg.barbaColor ?? PELO, PIEL, 0.1));

  // ---- barba / bigote: sombra suave y uniforme (geometría ceñida a la cara + textura de opacidad) ----
  if (!cfg.nuevo && (cfg.barba === "pocos_dias" || cfg.barba === "bigote")) {
    const kind = cfg.barba === "pocos_dias" ? "pocos_dias" : "bigote";
    const STUB = mixHex(cfg.barbaColor ?? PELO, PIEL, kind === "pocos_dias" ? 0.45 : 0.3);
    const tex = beardAlphaTex(kind);
    const gx0 = -0.125, gx1 = 0.125, gy0 = 0.03, gy1 = 0.165, NX = 36, NY = 26;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NY; j++) {
      const y = gy0 + ((gy1 - gy0) * j) / NY;
      for (let i = 0; i <= NX; i++) {
        const x = gx0 + ((gx1 - gx0) * i) / NX;
        const z = hz(x, y);
        pos.push(x, y, Math.max(z, 0) + 0.0016);
        uv.push((x + 0.115) / 0.23, (y - 0.03) / 0.135);
      }
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, c = a + 1, d = a + NX + 1, e = d + 1;
      idx.push(a, c, d, c, e, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: STUB, roughness: 0.95, metalness: 0, transparent: true, alphaMap: tex, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 1;
    head.add(mesh);
  }

  // ---- pelo según estilo (biblioteca de 11 peinados) ----
  const hlineCrop = (p: number) => {
    const a = Math.abs(p);
    return 0.104 - 0.055 * smooth(0.3, 1.1, a) - 0.125 * smooth(1.4, 2.8, a);
  };
  const hlineCorto = (p: number) => {
    const a = Math.abs(p);
    return 0.07 - 0.05 * smooth(0.4, 1.2, a) - 0.12 * smooth(1.5, 2.8, a);
  };
  const patillas = (h = 0.06, rx = 0.011, ry = 0.038, z = 0.03) => {
    for (const s of [1, -1] as const) b.add(head, ellipsoid(rx, ry, 0.026), PELO2, [(RX + 0.004) * s, CY + h, z]);
  };
  const protagonista = cfg.nombre === "tu" || cfg.nombre.startsWith("hermano");
  if (cfg.nuevo) {
    peinadoNuevo(b, head, cfg.nombre, cfg.pelo.estilo, PELO, mixHex, { RX, RY, RZ, CY, CZ });
  } else if (protagonista && (cfg.pelo.estilo === "crop" || cfg.pelo.estilo === "despeinado")) {
    head.add(peloProta(cfg.pelo.estilo, PELO, RX, RY, RZ, CY, CZ));
  } else if (cfg.pelo.estilo === "crop") {
    b.add(head, hairShell(RX + 0.011, RY + 0.014, RZ + 0.012, 0, CY + 0.004, CZ, hlineCrop), PELO);
    b.add(head, ellipsoid(0.128, 0.058, 0.145), PELO, [0.014, CY + 0.166, -0.014], [-0.15, 0, 0.12]);
    b.add(head, ellipsoid(0.1, 0.036, 0.055), PELO, [0.025, CY + 0.148, 0.108], [0.5, 0.3, -0.3]);
    b.add(head, ellipsoid(0.056, 0.03, 0.045), PELO, [0.092, CY + 0.112, 0.076], [0.5, 0.45, -0.5]);
    b.add(head, ellipsoid(0.05, 0.03, 0.05), PELO, [-0.074, CY + 0.138, 0.096], [0.45, 0.05, 0.25]);
    b.add(head, ellipsoid(0.11, 0.04, 0.09), PELO, [0.03, CY + 0.17, 0.02], [-0.1, 0.2, -0.15]);
    b.add(head, ellipsoid(0.08, 0.011, 0.03), PELO2, [0.022, CY + 0.16, 0.123], [0.55, 0.25, -0.3]);
    b.add(head, ellipsoid(0.05, 0.009, 0.024), PELO2, [-0.03, CY + 0.155, 0.116], [0.55, 0.2, -0.28]);
    for (const s of [1, -1] as const) b.add(head, ellipsoid(0.011, 0.038, 0.026), PELO2, [(RX + 0.004) * s, CY + 0.062, 0.03]);
  } else if (cfg.pelo.estilo === "despeinado") {
    b.add(head, hairShell(RX + 0.012, RY + 0.016, RZ + 0.013, 0, CY + 0.004, CZ, hlineCrop), PELO);
    b.add(head, ellipsoid(0.136, 0.066, 0.152), PELO, [0.008, CY + 0.172, -0.012], [-0.12, 0.1, 0.1]);
    // mechones despeinados hacia delante y arriba
    b.add(head, ellipsoid(0.072, 0.034, 0.06), PELO, [0.046, CY + 0.176, 0.096], [0.75, 0.35, -0.45]);
    b.add(head, ellipsoid(0.05, 0.03, 0.055), PELO, [-0.036, CY + 0.182, 0.092], [0.7, -0.2, 0.5]);
    b.add(head, ellipsoid(0.04, 0.026, 0.05), PELO, [0.1, CY + 0.126, 0.07], [0.4, 0.5, -0.6]);
    b.add(head, ellipsoid(0.034, 0.03, 0.042), PELO, [-0.088, CY + 0.148, 0.07], [0.5, -0.4, 0.55]);
    b.add(head, ellipsoid(0.044, 0.034, 0.044), PELO, [0.018, CY + 0.222, 0.018], [0.1, 0.2, -0.2]);
    b.add(head, ellipsoid(0.04, 0.03, 0.044), PELO, [-0.05, CY + 0.212, -0.02], [-0.1, 0.3, 0.35]);
    b.add(head, ellipsoid(0.07, 0.01, 0.024), PELO2, [0.03, CY + 0.188, 0.118], [0.65, 0.3, -0.35]);
    b.add(head, ellipsoid(0.05, 0.009, 0.02), PELO2, [-0.04, CY + 0.186, 0.112], [0.6, -0.2, 0.4]);
    for (const s of [1, -1] as const) b.add(head, ellipsoid(0.011, 0.04, 0.026), PELO2, [(RX + 0.004) * s, CY + 0.06, 0.03]);
  } else if (cfg.pelo.estilo === "corto") {
    b.add(head, hairShell(RX + 0.011, RY + 0.013, RZ + 0.012, 0, CY + 0.004, CZ, hlineCorto), PELO);
    b.add(head, ellipsoid(0.132, 0.044, 0.148), PELO, [0, CY + 0.19, -0.012], [-0.12, 0, 0]);
    b.add(head, ellipsoid(0.1, 0.03, 0.05), PELO, [0.02, CY + 0.168, 0.09], [0.5, 0.1, -0.1]);
    b.add(head, ellipsoid(0.09, 0.012, 0.035), PELO2, [0, CY + 0.176, 0.118], [0.55, 0, 0]);
    for (const s of [1, -1] as const) b.add(head, ellipsoid(0.01, 0.035, 0.024), PELO2, [(RX + 0.003) * s, CY + 0.058, 0.03]);
  } else if (cfg.pelo.estilo === "raya_lado") {
    // corto peinado con raya al lado y flequillo barrido
    b.add(head, hairShell(RX + 0.011, RY + 0.014, RZ + 0.012, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.09 - 0.05 * smooth(0.3, 1.1, a) - 0.13 * smooth(1.4, 2.8, a) + 0.028 * smooth(0.05, 0.8, p);
    }), PELO);
    b.add(head, ellipsoid(0.134, 0.052, 0.142), PELO, [0.018, CY + 0.174, -0.012], [-0.12, 0, -0.16]);
    b.add(head, ellipsoid(0.095, 0.034, 0.06), PELO, [0.036, CY + 0.158, 0.1], [0.55, 0.35, -0.42]);
    b.add(head, ellipsoid(0.06, 0.028, 0.045), PELO, [0.096, CY + 0.118, 0.064], [0.5, 0.5, -0.55]);
    b.add(head, ellipsoid(0.055, 0.024, 0.04), PELO, [-0.04, CY + 0.148, 0.1], [0.5, -0.1, 0.2]);
    b.add(head, ellipsoid(0.085, 0.01, 0.026), PELO2, [0.03, CY + 0.166, 0.112], [0.55, 0.3, -0.4]);
    patillas(0.062, 0.011, 0.036);
  } else if (cfg.pelo.estilo === "rapado") {
    // rapado al cero: cáscara muy fina pegada al cráneo
    b.add(head, hairShell(RX + 0.006, RY + 0.008, RZ + 0.007, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.095 - 0.06 * smooth(0.35, 1.1, a) - 0.13 * smooth(1.5, 2.8, a);
    }), PELO);
    patillas(0.062, 0.007, 0.028);
  } else if (cfg.pelo.estilo === "rizado") {
    // rizado: cáscara base + multitud de rizos en anillos
    b.add(head, hairShell(RX + 0.014, RY + 0.018, RZ + 0.014, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.1 - 0.04 * smooth(0.3, 1.0, a) - 0.13 * smooth(1.5, 2.8, a);
    }), PELO2);
    const rings: Array<[number, number, number]> = [[1.42, 1, 0], [1.12, 6, 0.3], [0.8, 10, 0.1], [0.52, 12, 0.2], [0.26, 12, 0.45]];
    for (const [e, n, ph] of rings) {
      for (let i = 0; i < n; i++) {
        const th = (i / n) * Math.PI * 2 + ph;
        const x = 0.156 * Math.cos(e) * Math.sin(th);
        const y = 0.176 * Math.sin(e);
        const z = 0.164 * Math.cos(e) * Math.cos(th);
        if (z > 0.05 && y < 0.125) continue; // deja libre la frente
        if (y < 0.05) continue;
        const r = 0.036 + 0.006 * Math.sin(i * 2.3 + e * 5);
        b.add(head, ellipsoid(r, r, r, 14, 10), i % 3 === 0 ? PELO2 : PELO, [x, CY + y + 0.006, z + 0.004]);
      }
    }
  } else if (cfg.pelo.estilo === "tupe") {
    // tupé: volumen alto peinado hacia atrás sobre la frente
    b.add(head, hairShell(RX + 0.011, RY + 0.014, RZ + 0.012, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.102 - 0.05 * smooth(0.3, 1.05, a) - 0.13 * smooth(1.4, 2.8, a);
    }), PELO);
    b.add(head, ellipsoid(0.136, 0.062, 0.148), PELO, [0.006, CY + 0.176, -0.006], [-0.1, 0, 0.04]);
    b.add(head, ellipsoid(0.118, 0.052, 0.075), PELO, [0.008, CY + 0.188, 0.078], [-0.4, 0, 0.06]);
    b.add(head, ellipsoid(0.092, 0.042, 0.05), PELO, [0.012, CY + 0.166, 0.11], [0.5, 0.08, 0.06]);
    b.add(head, ellipsoid(0.06, 0.03, 0.04), PELO, [-0.062, CY + 0.166, 0.094], [0.5, -0.25, 0.35]);
    b.add(head, ellipsoid(0.075, 0.01, 0.026), PELO2, [0.012, CY + 0.182, 0.128], [-0.2, 0.08, 0.08]);
    patillas(0.06, 0.01, 0.032);
  } else if (cfg.pelo.estilo === "flequillo") {
    // flequillo: pelo que cae sobre la frente
    b.add(head, hairShell(RX + 0.012, RY + 0.015, RZ + 0.012, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.088 + 0.03 * smooth(0.25, 1.0, a) - 0.14 * smooth(1.45, 2.8, a);
    }), PELO);
    b.add(head, ellipsoid(0.132, 0.055, 0.145), PELO, [0.008, CY + 0.175, -0.01], [-0.12, 0, 0.05]);
    b.add(head, ellipsoid(0.112, 0.026, 0.05), PELO, [0.012, CY + 0.112, 0.122], [0.5, 0.06, 0.06]);
    b.add(head, ellipsoid(0.06, 0.028, 0.045), PELO, [0.072, CY + 0.112, 0.092], [0.5, 0.45, -0.3]);
    b.add(head, ellipsoid(0.05, 0.026, 0.04), PELO, [-0.05, CY + 0.118, 0.098], [0.5, -0.25, 0.25]);
    b.add(head, ellipsoid(0.07, 0.01, 0.024), PELO2, [0.02, CY + 0.126, 0.132], [0.5, 0.1, 0.05]);
    patillas(0.06, 0.01, 0.032);
  } else if (cfg.pelo.estilo === "entradas") {
    // entradas: frente amplia y sienes despejadas, algo de volumen arriba
    b.add(head, hairShell(RX + 0.009, RY + 0.012, RZ + 0.01, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.098 + 0.05 * smooth(0.2, 0.65, a) - 0.045 * smooth(0.65, 1.15, a) - 0.12 * smooth(1.45, 2.8, a);
    }), PELO);
    b.add(head, ellipsoid(0.128, 0.045, 0.135), PELO, [0, CY + 0.18, -0.018], [-0.1, 0, 0]);
    b.add(head, ellipsoid(0.09, 0.03, 0.07), PELO, [0.01, CY + 0.176, 0.045], [-0.25, 0.1, 0.05]);
    b.add(head, ellipsoid(0.07, 0.012, 0.03), PELO2, [0.01, CY + 0.192, 0.07], [-0.2, 0.1, 0.05]);
    patillas(0.072, 0.011, 0.03);
  } else if (cfg.pelo.estilo === "media_melena") {
    // media melena: melena lisa hasta los hombros con flequillo lateral
    b.add(head, hairShell(RX + 0.014, RY + 0.016, RZ + 0.015, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.095 - 0.04 * smooth(0.4, 1.0, a) - 0.15 * smooth(1.3, 2.6, a);
    }), PELO);
    b.add(head, ellipsoid(0.14, 0.058, 0.15), PELO, [0, CY + 0.18, -0.014], [-0.14, 0, 0]);
    for (const s of [1, -1] as const) {
      b.add(head, ellipsoid(0.052, 0.18, 0.105), PELO, [0.148 * s, CY - 0.045, 0.0], [0, 0, 0.08 * s]);
      b.add(head, ellipsoid(0.028, 0.145, 0.06), PELO2, [0.178 * s, CY - 0.055, 0.04], [0, 0, 0.1 * s]);
    }
    b.add(head, ellipsoid(0.148, 0.17, 0.075), PELO, [0, CY - 0.035, -0.1], [0.12, 0, 0]);
    b.add(head, ellipsoid(0.05, 0.16, 0.075), PELO, [0.07, CY - 0.045, -0.12], [0.1, 0, 0.1]);
    b.add(head, ellipsoid(0.05, 0.16, 0.075), PELO, [-0.07, CY - 0.045, -0.12], [0.1, 0, -0.1]);
    b.add(head, ellipsoid(0.09, 0.036, 0.06), PELO, [0.035, CY + 0.15, 0.105], [0.5, 0.35, -0.4]);
    b.add(head, ellipsoid(0.06, 0.03, 0.05), PELO, [-0.06, CY + 0.14, 0.095], [0.5, -0.15, 0.3]);
  } else {
    // recogido: pelo largo recogido en moño
    b.add(head, hairShell(RX + 0.013, RY + 0.015, RZ + 0.014, 0, CY + 0.004, CZ, (p) => {
      const a = Math.abs(p);
      return 0.085 - 0.05 * smooth(0.5, 1.4, a) - 0.3 * smooth(1.65, 3.0, a);
    }), PELO);
    b.add(head, ellipsoid(0.136, 0.052, 0.15), PELO, [0, CY + 0.185, -0.015], [-0.15, 0, 0]);
    b.add(head, ellipsoid(0.088, 0.042, 0.055), PELO, [0.03, CY + 0.162, 0.086], [0.55, 0.25, -0.2]);
    b.add(head, ellipsoid(0.06, 0.05, 0.06), PELO, [0, CY + 0.14, -0.175], [0.2, 0, 0]); // moño
  }

  // ---- gorra plana ----
  if (R.gorra) {
    const n0 = head.children.length;
    b.add(head, ellipsoid(0.178, 0.054, 0.184), R.gorra.color, [0.004, CY + 0.176, 0.004], [-0.08, 0, 0]);
    b.add(head, ellipsoid(0.148, 0.015, 0.095), R.gorra.visera, [0.004, CY + 0.148, 0.155], [-0.12, 0, 0]);
    b.add(head, ellipsoid(0.028, 0.013, 0.028), R.gorra.color, [0.004, CY + 0.226, 0.002]);
    if (cfg.nuevo) head.children.slice(n0).forEach((o) => { o.position.y -= 0.01; o.scale.x *= 1.05; o.scale.z *= 1.05; o.scale.y *= 1.12; });
  }

  // ---- bufanda ----
  if (R.bufanda) {
    const sf = (y: number) => surfTorso(y).rz;
    b.add(spine, new THREE.TorusGeometry(0.088, 0.036, 16, 36), R.bufanda.color, [0, 0.443, 0.004], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
    for (let i = 0; i < 5; i++) {
      const y = 0.405 - i * 0.048;
      b.add(spine, new THREE.BoxGeometry(0.082, 0.048, 0.022), i % 2 === 0 ? R.bufanda.color : R.bufanda.color2, [0.05, y, sf(y) + 0.018], [0.08, 0, 0.05]);
    }
  }

  // ---- extras: libreta y bolígrafo, silbato ----
  if (cfg.extras?.includes("libreta")) {
    // libreta rectangular en la mano izquierda + bolígrafo en la derecha
    const wrL = b.joints.wristL;
    const wrR = b.joints.wristR;
    const COVER = "#7a4a2e", PAGE = "#f1e8d2", ELAS = "#b93a2f";
    const nb = new THREE.Group();
    nb.position.set(0.012, -0.145, 0.082);
    nb.rotation.set(0.46, 0.3, 0.14);
    wrL.add(nb);
    b.add(nb, new THREE.BoxGeometry(0.118, 0.168, 0.004), COVER, [0, 0, 0.012]);
    b.add(nb, new THREE.BoxGeometry(0.118, 0.168, 0.004), COVER, [0, 0, -0.012]);
    b.add(nb, new THREE.BoxGeometry(0.112, 0.162, 0.02), PAGE, [0.004, 0, 0]);
    b.add(nb, new THREE.BoxGeometry(0.01, 0.168, 0.028), COVER, [-0.056, 0, 0]);
    b.add(nb, new THREE.BoxGeometry(0.012, 0.168, 0.03), ELAS, [0.036, 0, 0]);
    b.add(nb, new THREE.BoxGeometry(0.05, 0.03, 0.004), "#3b2a20", [-0.018, 0.05, 0.0145]);
    const pen = new THREE.Group();
    pen.position.set(0.0, -0.115, 0.062);
    pen.rotation.set(0.35, 0.2, -0.5);
    wrR.add(pen);
    b.add(pen, new THREE.CylinderGeometry(0.0062, 0.0062, 0.135, 10), "#1d3358");
    b.add(pen, new THREE.ConeGeometry(0.0062, 0.024, 10), "#c9a24a", [0, -0.0795, 0]);
    b.add(pen, new THREE.CylinderGeometry(0.0072, 0.0072, 0.04, 10), "#c9a24a", [0, 0.042, 0]);
    b.add(pen, new THREE.BoxGeometry(0.003, 0.045, 0.006), "#c9a24a", [0, 0.045, 0.011]);
  }
  if (cfg.extras?.includes("silbato")) {
    // cordón al cuello + silbato metálico en el pecho
    b.add(spine, new THREE.TorusGeometry(0.076, 0.007, 8, 32), "#2c2c34", [0, 0.455, 0.0], [Math.PI / 2, 0, 0], [1, 0.85, 1]);
    const zc = surfTorso(0.31).rz + 0.012;
    b.add(spine, new THREE.CylinderGeometry(0.034, 0.034, 0.03, 16), "#d7dce2", [0.01, 0.3, zc], [Math.PI / 2, 0, 0], [1, 0.72, 1]);
    b.add(spine, new THREE.BoxGeometry(0.07, 0.042, 0.036), "#d7dce2", [0.01, 0.3, zc], [0, 0, 0.1]);
    b.add(spine, new THREE.BoxGeometry(0.016, 0.02, 0.04), "#2d3038", [0.046, 0.3, zc], [0, 0, 0.1]);
  }

  root.scale.set(cfg.complexion, cfg.altura, cfg.complexion);
  return b.done();
};
