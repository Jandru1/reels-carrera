// Muñeco V4 configurable: mismo cuerpo/estilo que v4RealIntermedia, pero con parámetros para generar
// cualquier personaje del reparto desde un JSON (assets/reparto/<nombre>.json).
// Todo es geometría three.js por código (sin imágenes de IA).
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Rig, RigBuilder, ellipsoid, hairShell, limb, loftY, makeMats, smooth, tubeAlong } from "./rig";

export type Expr = "triste" | "concentrado" | "alegre" | "celebracion";
export type Gaze = { x?: number; y?: number };

export type Peinado = "crop" | "despeinado" | "corto" | "recogido";
export type Barba = "ninguna" | "pocos_dias" | "bigote";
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
  extras?: Array<"libreta" | "silbato">;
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
  alegre: { p: [[0.024, 0.254], [0.066, 0.272], [0.108, 0.254]], r: 0.011 },
  celebracion: { p: [[0.024, 0.262], [0.066, 0.279], [0.110, 0.262]], r: 0.012 },
};

// dígitos de 7 segmentos (para el dorsal de la camiseta)
const SEG: Record<number, string> = {
  0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg",
  6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg",
};
const geoDigito = (d: number, H: number) => {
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

export const buildMuneco = (cfg: MunecoConfig, expr: Expr = "alegre", gaze: Gaze = {}): Rig => {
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
    const sh = b.joint(`shoulder${S}`, spine, [0.192 * s * cfg.hombros, 0.355, 0]);
    b.add(sh, ellipsoid(0.08, 0.076, 0.08), R.colorTorso, [-0.012 * s, 0.01, 0]);
    if (larga) {
      b.add(sh, limb([[-0.01, 0.079], [0.05, 0.086], [0.115, 0.083], [0.2, 0.076], [0.27, 0.068], [0.3, 0.064]], 36), R.colorTorso);
      b.add(sh, loftY([{ y: -0.292, rx: 0.0685, rz: 0.0685 }, { y: -0.316, rx: 0.067, rz: 0.067 }], 28), R.colorTorso2);
    } else {
      b.add(sh, limb([[-0.01, 0.076], [0.05, 0.082], [0.115, 0.079], [0.13, 0.076]], 36), R.colorTorso);
      b.add(sh, loftY([{ y: -0.116, rx: 0.0805, rz: 0.0805 }, { y: -0.142, rx: 0.079, rz: 0.079 }], 28), R.colorTorso2);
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
    const mano = cfg.guantes ?? PIEL;
    b.add(wr, ellipsoid(0.026, 0.058, 0.05), mano, [0, -0.052, 0.004]);
    b.add(wr, ellipsoid(0.024, 0.05, 0.047), mano, [-0.003 * s, -0.112, 0.012], [0.18, 0, 0]);
    b.add(wr, limb([[0.0, 0.018], [0.034, 0.018]]), mano, [-0.011 * s, -0.03, 0.042], [-0.55, 0, 0.12 * s]);
    sh.rotation.z = 0.22 * s;
    el.rotation.x = -0.14;
  }

  // ---- tronco ----
  const T = (y: number, rx: number, k = 0.72) => {
    const m = y > 0.17 ? hf : 1;
    return { y, rx: rx * m, rz: rx * k * m };
  };
  const troncoRxs = [
    [-0.055, 0.17], [-0.04, 0.182], [-0.005, 0.178], [0.03, 0.165], [0.07, 0.148], [0.11, 0.142], [0.17, 0.155],
    [0.23, 0.179], [0.29, 0.198, 0.7], [0.34, 0.197, 0.7], [0.375, 0.182, 0.7], [0.405, 0.152, 0.7], [0.435, 0.102], [0.458, 0.066],
  ] as Array<[number, number, number?]>;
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
  const RX = 0.158, RY = 0.198, RZ = 0.17, CY = 0.175, CZ = 0.005;
  const g = new THREE.SphereGeometry(1, 56, 40);
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const pa = g.getAttribute("position");
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) {
      const t = -y;
      x *= 1 - 0.3 * Math.pow(t, 1.6);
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
    const fx = 1 - 0.3 * Math.pow(t, 1.6), fz = 1 - 0.11 * Math.pow(t, 1.6);
    const q = 1 - ny * ny - Math.pow(x / (RX * fx), 2);
    return CZ + RZ * fz * Math.sqrt(Math.max(0, q));
  };

  // orejas, ojos, cejas y nariz
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.024, 0.046, 0.036), PIEL, [0.154 * s, 0.176, -0.006], [0, -0.2 * s, 0]);
    const ex = 0.062 * s, ey = 0.186, z = hz(ex, ey);
    if (expr === "celebracion") {
      const LRX = 0.036, LRY = 0.040, LRZ = 0.020, LZ = z - 0.014;
      b.add(head, ellipsoid(LRX, LRY, LRZ), PIEL, [ex, ey, LZ]);
      const lz = (dx: number, dy: number) => LZ + LRZ * Math.sqrt(Math.max(0, 1 - (dx / LRX) ** 2 - (dy / LRY) ** 2)) + 0.0015;
      const arc: Array<[number, number]> = [[-0.029, -0.010], [-0.017, 0.007], [0, 0.013], [0.017, 0.007], [0.029, -0.010]];
      b.add(head, tubeAlong(arc.map(([dx, dy]) => [ex + dx, ey + dy, lz(dx, dy)] as [number, number, number]), 0.005, 20), "#2b1d22");
    } else {
      const op = expr === "triste" ? 0.86 : expr === "concentrado" ? 0.52 : 1;
      const gy = expr === "triste" ? -0.007 : 0;
      const k = 0.55 + 0.45 * op;
      const nx = ex / (RX * RX), ny = (ey - CY) / (RY * RY), nz = (z - CZ) / (RZ * RZ);
      const nl = Math.hypot(nx, ny, nz);
      const eye = new THREE.Group();
      eye.position.set(ex, ey, z);
      eye.rotation.y = Math.atan2(nx / nl, nz / nl);
      head.add(eye);
      const top = 0.014 * op, bot = -0.017;
      b.add(eye, ellipsoid(0.026, 0.029, 0.008), "#fbfaf5", [0, 0, -0.004]);
      b.add(eye, ellipsoid(0.031, 0.015, 0.010), PIEL, [0, top + 0.015, -0.002]);
      b.add(eye, ellipsoid(0.030, 0.012, 0.010), PIEL, [0, bot - 0.012, -0.002]);
      const gx = gaze.x ?? 0, gyv = (gaze.y ?? 0) + gy;
      b.add(eye, ellipsoid(0.0135, 0.0145 * k, 0.004), IRIS, [-0.0015 * s + gx, gyv, 0.002]);
      b.add(eye, ellipsoid(0.0072, 0.0086 * k, 0.003), "#16161e", [-0.0015 * s + gx, gyv, 0.004]);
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
    const raise = expr === "alegre" && s === 1 ? 0.009 : 0;
    const br = bw.p.map(([x, y], i) => [x * s, y + raise * [0.4, 1, 0.25][i]] as [number, number]);
    b.add(head, tubeAlong(br.map(([x, y]) => [x, y, hz(x, y) + 0.005] as [number, number, number]), bw.r, 16), CEJA);
  }
  b.add(head, ellipsoid(0.026, 0.032, 0.03), PIEL, [0.002, 0.152, hz(0, 0.152) + 0.007], [-0.28, 0, 0]);
  b.add(head, ellipsoid(0.017, 0.012, 0.015), PIEL, [0.002, 0.139, hz(0, 0.139) + 0.011]);

  // boca
  const mz = (x: number, y: number, d = 0) => hz(x, y) + d;
  const MOUTH = "#7a3d36";
  if (expr === "triste") {
    b.add(head, ellipsoid(0.021, 0.008, 0.009), MOUTH, [0.002, 0.078, mz(0.002, 0.078, 0.002)]);
    b.add(head, tubeAlong([
      [-0.046, 0.081, mz(-0.046, 0.081, 0.002)], [-0.022, 0.089, mz(-0.022, 0.089, 0.003)], [0.002, 0.093, mz(0.002, 0.093, 0.003)], [0.026, 0.089, mz(0.026, 0.089, 0.003)], [0.050, 0.081, mz(0.050, 0.081, 0.002)],
    ], 0.0052, 22), MOUTH);
  } else if (expr === "concentrado") {
    b.add(head, ellipsoid(0.026, 0.0068, 0.010), MOUTH, [0.001, 0.076, mz(0.001, 0.076, 0.003)]);
    b.add(head, tubeAlong([
      [-0.047, 0.086, mz(-0.047, 0.086, 0.003)], [-0.024, 0.086, mz(-0.024, 0.086, 0.004)], [0.002, 0.083, mz(0.002, 0.083, 0.004)], [0.028, 0.086, mz(0.028, 0.086, 0.004)], [0.051, 0.086, mz(0.051, 0.086, 0.003)],
    ], 0.0055, 22), MOUTH);
  } else if (expr === "alegre") {
    b.add(head, ellipsoid(0.058, 0.017, 0.018), "#5c2b2a", [0.004, 0.09, mz(0.004, 0.09, -0.004)]);
    b.add(head, ellipsoid(0.044, 0.0065, 0.011), "#fffdf6", [0.004, 0.098, mz(0.004, 0.098, 0.006)]);
    b.add(head, tubeAlong([
      [-0.058, 0.101, mz(-0.058, 0.101, 0.002)], [-0.03, 0.111, mz(-0.03, 0.111, 0.004)], [0.004, 0.114, mz(0.004, 0.114, 0.004)], [0.034, 0.111, mz(0.034, 0.111, 0.004)], [0.062, 0.101, mz(0.062, 0.101, 0.002)],
    ], 0.0052, 22), MOUTH);
    b.add(head, tubeAlong([
      [-0.042, 0.073, mz(-0.042, 0.073, 0.001)], [0.004, 0.067, mz(0.004, 0.067, 0.002)], [0.048, 0.074, mz(0.048, 0.074, 0.001)],
    ], 0.0046, 18), MOUTH);
  } else {
    b.add(head, ellipsoid(0.058, 0.034, 0.024), "#4a1f20", [0.004, 0.078, mz(0.004, 0.078, -0.006)]);
    b.add(head, ellipsoid(0.030, 0.013, 0.012), "#c9585c", [0.004, 0.058, mz(0.004, 0.058, 0.003)]);
    b.add(head, ellipsoid(0.045, 0.0085, 0.012), "#fffdf6", [0.004, 0.103, mz(0.004, 0.103, 0.005)]);
    b.add(head, ellipsoid(0.031, 0.006, 0.010), "#fffdf6", [0.004, 0.048, mz(0.004, 0.048, 0.004)]);
    b.add(head, tubeAlong([
      [-0.066, 0.107, mz(-0.066, 0.107, 0.002)], [-0.036, 0.118, mz(-0.036, 0.118, 0.005)], [0.004, 0.122, mz(0.004, 0.122, 0.005)], [0.042, 0.118, mz(0.042, 0.118, 0.005)], [0.070, 0.107, mz(0.070, 0.107, 0.002)],
    ], 0.006, 22), MOUTH);
    b.add(head, tubeAlong([
      [-0.049, 0.037, mz(-0.049, 0.037, 0.002)], [-0.022, 0.031, mz(-0.022, 0.031, 0.004)], [0.004, 0.029, mz(0.004, 0.029, 0.004)], [0.030, 0.031, mz(0.030, 0.031, 0.004)], [0.055, 0.037, mz(0.055, 0.037, 0.002)],
    ], 0.0055, 22), MOUTH);
  }

  // ---- barba / bigote ----
  if (cfg.barba === "pocos_dias") {
    const STUB = cfg.barbaColor ?? "#c2a283";
    const jaw: Array<[number, number]> = [[-0.112, 0.152], [-0.102, 0.108], [-0.062, 0.064], [0, 0.05], [0.062, 0.064], [0.102, 0.108], [0.112, 0.152]];
    b.add(head, tubeAlong(jaw.map(([x, y]) => [x, y, hz(x, y) + 0.001] as [number, number, number]), 0.0095, 26), STUB);
    b.add(head, ellipsoid(0.026, 0.013, 0.009), STUB, [0, 0.05, hz(0, 0.05) + 0.004]);
    b.add(head, tubeAlong([
      [-0.048, 0.129, mz(-0.048, 0.129, 0.002)], [-0.02, 0.133, mz(-0.02, 0.133, 0.003)], [0.004, 0.133, mz(0.004, 0.133, 0.003)], [0.026, 0.133, mz(0.026, 0.133, 0.003)], [0.052, 0.129, mz(0.052, 0.129, 0.002)],
    ], 0.006, 20), STUB);
  } else if (cfg.barba === "bigote") {
    b.add(head, tubeAlong([
      [-0.062, 0.122, mz(-0.062, 0.122, 0.004)], [-0.03, 0.131, mz(-0.03, 0.131, 0.006)], [0.002, 0.133, mz(0.002, 0.133, 0.006)], [0.034, 0.131, mz(0.034, 0.131, 0.006)], [0.066, 0.122, mz(0.066, 0.122, 0.004)],
    ], 0.011, 22), PELO);
  }

  // ---- pelo según estilo ----
  const hlineCrop = (p: number) => {
    const a = Math.abs(p);
    return 0.104 - 0.055 * smooth(0.3, 1.1, a) - 0.125 * smooth(1.4, 2.8, a);
  };
  const hlineCorto = (p: number) => {
    const a = Math.abs(p);
    return 0.07 - 0.05 * smooth(0.4, 1.2, a) - 0.12 * smooth(1.5, 2.8, a);
  };
  if (cfg.pelo.estilo === "crop") {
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
    b.add(head, ellipsoid(0.178, 0.054, 0.184), R.gorra.color, [0.004, CY + 0.176, 0.004], [-0.08, 0, 0]);
    b.add(head, ellipsoid(0.148, 0.015, 0.095), R.gorra.visera, [0.004, CY + 0.148, 0.155], [-0.12, 0, 0]);
    b.add(head, ellipsoid(0.028, 0.013, 0.028), R.gorra.color, [0.004, CY + 0.226, 0.002]);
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
    const wrL = b.joints.wristL;
    b.add(wrL, ellipsoid(0.075, 0.105, 0.016), "#e6d6b3", [0.01, -0.115, 0.075], [0.55, 0.25, 0.15]);
    b.add(wrL, new THREE.BoxGeometry(0.13, 0.185, 0.01), "#b48c54", [0.01, -0.115, 0.058], [0.55, 0.25, 0.15]);
    b.add(wrL, new THREE.CylinderGeometry(0.007, 0.007, 0.15, 8), "#2a2b33", [-0.04, -0.09, 0.06], [0.4, 0, 0.5]);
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
