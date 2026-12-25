// Piezas nuevas de la PRUEBA de muñeco: pelo de una pieza y mano con dedos.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RigBuilder, ellipsoid, smooth } from "./rig";

type V3 = [number, number, number];

type V3 = [number, number, number];
// alza = cuánto se separa la punta de la cabeza
type Mechon = { p: V3[]; ancho: number; grosor: number; alza?: number; raiz?: boolean };

/*
 * Peinados = base lisa pegada a la cabeza + unos pocos mechones grandes en punta.
 * Para retocar uno basta con mover los puntos de su lista. x: + derecha de la imagen; y: altura desde el
 * centro de la cabeza; z: + hacia la cara. El último punto de cada mechón es la punta.
 */
const MECHONES: Record<"crop" | "despeinado", Mechon[]> = {
  // «tú»: flequillo ladeado y puntas cortas hacia arriba
  crop: [
    { p: [[0.09, 0.19, 0.03], [0.04, 0.2, 0.12], [-0.04, 0.165, 0.163], [-0.115, 0.1, 0.14]], ancho: 0.048, grosor: 0.026 },
    { p: [[0.11, 0.18, 0.05], [0.085, 0.185, 0.12], [0.04, 0.15, 0.17], [-0.005, 0.105, 0.166]], ancho: 0.038, grosor: 0.024 },
  ],
  // hermano: tupé a un lado dividido en mechones, de la frente hacia la coronilla
  despeinado: [
    { p: [[0.115, 0.125, 0.11], [0.065, 0.178, 0.143], [-0.02, 0.19, 0.14], [-0.09, 0.172, 0.12], [-0.14, 0.14, 0.09]], ancho: 0.033, grosor: 0.046, alza: 0.01, raiz: true },
    { p: [[0.12, 0.148, 0.095], [0.07, 0.213, 0.115], [-0.02, 0.23, 0.11], [-0.095, 0.212, 0.085], [-0.155, 0.17, 0.05]], ancho: 0.036, grosor: 0.05, alza: 0.014, raiz: true },
    { p: [[0.125, 0.16, 0.065], [0.075, 0.232, 0.07], [-0.015, 0.25, 0.062], [-0.095, 0.232, 0.038], [-0.165, 0.18, 0.0]], ancho: 0.036, grosor: 0.05, alza: 0.014, raiz: true },
    { p: [[0.12, 0.162, 0.025], [0.075, 0.232, 0.02], [-0.01, 0.245, 0.008], [-0.09, 0.225, -0.02], [-0.155, 0.17, -0.055]], ancho: 0.036, grosor: 0.046, alza: 0.01, raiz: true },
    { p: [[0.11, 0.158, -0.02], [0.065, 0.22, -0.035], [-0.015, 0.232, -0.055], [-0.085, 0.208, -0.08], [-0.14, 0.15, -0.11]], ancho: 0.036, grosor: 0.042, alza: 0.008, raiz: true },
  ],
};

// relleno de la base: [altura, profundidad, grosor]
const RELLENO = { crop: [0.2, 0.04, 0.018], despeinado: [0.19, 0.11, 0.065] } as const;

// puntas moldeadas en la propia base: [x, z, altura]. Salen hacia arriba y un poco hacia un lado.
const PUNTAS: Record<"crop" | "despeinado", Array<[number, number, number]>> = {
  crop: [[-0.092, 0.085, 0.026], [-0.045, 0.108, 0.034], [0.008, 0.115, 0.042], [0.062, 0.105, 0.036], [0.108, 0.072, 0.024], [-0.07, 0.015, 0.03], [-0.015, 0.03, 0.04], [0.045, 0.022, 0.036], [0.095, -0.005, 0.024], [-0.035, -0.055, 0.028], [0.03, -0.06, 0.03]],
  despeinado: [],
};

/** Mechón: tubo aplastado contra el cráneo que acaba en punta. */
const mechon = ({ p, ancho, grosor, alza = 0.008, raiz = false }: Mechon, centro: THREE.Vector3, sup: (d: THREE.Vector3) => number) => {
  const curve = new THREE.CatmullRomCurve3(p.map(([x, y, z]) => new THREE.Vector3(x, centro.y + y, centro.z + z)));
  const N = 32, M = 20;
  // lleva el punto de la curva a la superficie del pelo; solo la punta se separa un poco
  const pegado = (t: number) => {
    const d = curve.getPointAt(t).sub(centro).normalize();
    return centro.clone().addScaledVector(d, sup(d) + 0.002 + alza * t * t - (raiz ? 0.012 * (1 - smooth(0, 0.3, t)) : 0));
  };
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const c = pegado(t), tg = pegado(Math.min(1, t + 0.02)).sub(pegado(Math.max(0, t - 0.02))).normalize();
    const out = c.clone().sub(centro);
    out.addScaledVector(tg, -out.dot(tg)).normalize();
    const lado = new THREE.Vector3().crossVectors(tg, out).normalize();
    const k0 = raiz ? 0.15 : 0.6;
    const k = t < 0.3 ? k0 + (1 - k0) * Math.sin((t / 0.3) * (Math.PI / 2)) : Math.max(0.07, 1 - Math.pow((t - 0.3) / 0.7, 1.7));
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2;
      const v = c.clone().addScaledVector(lado, Math.cos(a) * ancho * 0.75 * k).addScaledVector(out, Math.sin(a) * grosor * 0.45 * k);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M);
    idx.push(a, b, b + M, a, b + M, a + M);
  }
  for (const [t, base, giro] of [[0, 0, 1], [1, N * M, 0]]) {
    const c = pegado(t), n = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    for (let j = 0; j < M; j++) {
      const a = base + j, b = base + ((j + 1) % M);
      if (giro) idx.push(n, b, a); else idx.push(n, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// línea del pelo (altura desde el centro de la cabeza) según el ángulo: 0 = frente, π = nuca
const LINEA: Array<[number, number]> = [[0, 0.125], [0.5, 0.12], [0.85, 0.095], [1.12, 0.045], [1.28, -0.012], [1.4, 0.008], [1.55, 0.062], [1.8, 0.052], [2.15, -0.04], [2.6, -0.065], [3.15, -0.07]];
const linea = (a: number) => {
  for (let i = 1; i < LINEA.length; i++) if (a <= LINEA[i][0]) return LINEA[i - 1][1] + (LINEA[i][1] - LINEA[i - 1][1]) * smooth(LINEA[i - 1][0], LINEA[i][0], a);
  return LINEA[LINEA.length - 1][1];
};

export const pelo = (estilo: "crop" | "despeinado", color: string, RX: number, RY: number, RZ: number, CY: number, CZ: number) => {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
  const add = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    grupo.add(m);
  };
  const sph = new THREE.SphereGeometry(1, 200, 150);
  sph.deleteAttribute("uv"); sph.deleteAttribute("normal");
  const g = mergeVertices(sph, 1e-5);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const fuera = new Uint8Array(pos.count);
  const EX = RX + 0.007, EY = RY + 0.009, EZ = RZ + 0.008;
  for (let i = 0; i < pos.count; i++) {
    const phi = Math.atan2(pos.getX(i), pos.getZ(i));
    let y = pos.getY(i) * EY;
    const hy = linea(Math.abs(phi));
    if (y < hy) { y = hy; fuera[i] = 1; }
    const alto = smooth(hy, hy + 0.07, y); // el relleno no toca el borde del pelo
    const r = Math.sqrt(Math.max(0, 1 - (y / EY) ** 2)), t = Math.max(0, -y / EY);
    const x = Math.sin(phi) * r * EX * (1 - 0.3 * Math.pow(t, 1.6)), z = Math.cos(phi) * r * EZ * (1 - 0.11 * Math.pow(t, 1.6));
    // relleno bajo los mechones, para que de lado no queden en el aire
    const [vy, vz, v] = RELLENO[estilo];
    const k = v * alto * Math.exp(-(x * x + (y - vy) ** 2 + (z - vz) ** 2) / (0.13 * 0.13));
    const n = new THREE.Vector3(x / (EX * EX), y / (EY * EY), z / (EZ * EZ)).normalize();
    let px = x + n.x * k, py = y + n.y * k, pz = z + n.z * k;
    // la punta más cercana tira del vértice hacia arriba: base ancha y remate afilado
    let h = 0;
    if (y > 0.08) for (const [qx, qz, alto2] of PUNTAS[estilo]) {
      const q = 1 - Math.hypot(x - qx, z - qz) / 0.043;
      if (q > 0) h = Math.max(h, alto2 * Math.pow(q, 1.5));
    }
    px -= 0.45 * h; py += h; pz -= 0.15 * h;
    pos.setXYZ(i, px, CY + py, CZ + pz);
  }
  const idx = g.getIndex()!, out: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
    if (!(fuera[a] && fuera[b] && fuera[c])) out.push(a, b, c);
  }
  g.setIndex(out);
  g.computeVertexNormals();
  add(g);
  const centro = new THREE.Vector3(0, CY, CZ);
  // distancia del centro a la base del pelo en una dirección (elipsoide + relleno)
  const sup = (d: THREE.Vector3) => {
    const r = 1 / Math.sqrt((d.x / EX) ** 2 + (d.y / EY) ** 2 + (d.z / EZ) ** 2);
    const [vy, vz, v] = RELLENO[estilo];
    return r + v * Math.exp(-((d.x * r) ** 2 + (d.y * r - vy) ** 2 + (d.z * r - vz) ** 2) / (0.13 * 0.13));
  };
  MECHONES[estilo].forEach((m) => add(mechon(m, centro, sup)));
  return grupo;
};

const capsula = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 14).translate(0, -len / 2, 0);

/** Mano: palma, cuatro dedos un poco curvados y pulgar separado. La palma mira al cuerpo (-s en X). */
export const mano = (b: RigBuilder, wr: THREE.Object3D, s: 1 | -1, color: string, k = 1) => {
  const g = new THREE.Group();
  g.scale.setScalar(k);
  g.rotation.y = -0.55 * s; // el dorso se ve algo de frente
  wr.add(g);
  b.add(g, ellipsoid(0.027, 0.045, 0.047), color, [0, -0.046, 0.004]);
  b.add(g, ellipsoid(0.03, 0.028, 0.034), color, [0, -0.014, 0.0]);
  // meñique → índice, de atrás hacia delante
  const dedos: Array<[number, number, number]> = [[-0.031, 0.036, 0.0118], [-0.01, 0.047, 0.0128], [0.012, 0.05, 0.0132], [0.034, 0.044, 0.0128]];
  for (const [z, len, r] of dedos) {
    const d = new THREE.Group();
    d.position.set(0, -0.074, z);
    d.rotation.z = -0.1 * s;
    g.add(d);
    b.add(d, capsula(r, len * 0.55), color);
    const punta = new THREE.Group();
    punta.position.set(0, -len * 0.55, 0);
    punta.rotation.z = -0.42 * s;
    d.add(punta);
    b.add(punta, capsula(r * 0.92, len * 0.45), color);
  }
  const pul = new THREE.Group();
  pul.position.set(-0.008 * s, -0.03, 0.036);
  pul.rotation.set(-0.62, 0, -0.12 * s);
  g.add(pul);
  b.add(pul, capsula(0.0152, 0.046), color);
};
