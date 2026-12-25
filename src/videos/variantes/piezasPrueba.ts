// Piezas nuevas de la PRUEBA de muñeco: pelo de una pieza y mano con dedos.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RigBuilder, ellipsoid, smooth } from "./rig";

type V3 = [number, number, number];

type Estilo = "crop" | "despeinado";

/** Interpola suavemente una tabla [ángulo, altura]. */
const tabla = (t: Array<[number, number]>, a: number) => {
  for (let i = 1; i < t.length; i++) if (a <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * smooth(t[i - 1][0], t[i][0], a);
  return t[t.length - 1][1];
};
// línea del pelo (altura respecto al centro de la cabeza) según el ángulo: 0 = frente, π = nuca; incluye patilla y hueco de la oreja
const LINEA: Array<[number, number]> = [[0, 0.128], [0.5, 0.122], [0.85, 0.095], [1.12, 0.045], [1.28, -0.012], [1.4, 0.008], [1.55, 0.062], [1.8, 0.052], [2.15, -0.04], [2.6, -0.065], [3.15, -0.07]];

/**
 * Pelo de una sola pieza, como de juguete moldeado: casco con volumen, peinado marcado con surcos suaves
 * (más oscuros) y borde fino pegado a la cabeza. Sin piezas sueltas.
 */
export const pelo = (estilo: Estilo, color: string, surco: string, RX: number, RY: number, RZ: number, CY: number, CZ: number) => {
  const sph = new THREE.SphereGeometry(1, 180, 130);
  sph.deleteAttribute("uv"); sph.deleteAttribute("normal");
  const g = mergeVertices(sph, 1e-5);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(color), cB = new THREE.Color(color).lerp(new THREE.Color(surco), 0.75), c = new THREE.Color();
  const fuera = new Uint8Array(pos.count);
  const EX = RX + 0.004, EY = RY + 0.005, EZ = RZ + 0.005;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i), dz = pos.getZ(i);
    let y = pos.getY(i) * EY;
    const phi = Math.atan2(dx, dz), a = Math.abs(phi);
    let hy = tabla(LINEA, a);
    // borde del flequillo: ondas suaves (más marcadas en el despeinado)
    const front = 1 - smooth(0.6, 1.0, a);
    hy += front * (estilo === "crop" ? 0.007 * Math.sin(phi * 9 + 0.6) - 0.022 * phi : 0.011 * Math.abs(Math.sin(phi * 7.5 + 0.4)) - 0.004);
    if (y < hy) { y = hy; fuera[i] = 1; }
    const ny = y / EY, r = Math.sqrt(Math.max(0, 1 - ny * ny)), t = Math.max(0, -ny);
    const x = Math.sin(phi) * r * EX * (1 - 0.3 * Math.pow(t, 1.6));
    const z = Math.cos(phi) * r * EZ * (1 - 0.11 * Math.pow(t, 1.6));
    const alto = y - hy;
    const gauss = (cx: number, cy: number, cz: number, w: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (w * w));
    // volumen y dirección del peinado (u constante = un surco)
    let vol: number, u: number, paso: number, hondo: number;
    if (estilo === "crop") {
      vol = 0.006 + 0.012 * smooth(0.06, 0.16, y) + 0.048 * gauss(0.035, 0.168, 0.11, 0.095) + 0.016 * gauss(0.11, 0.13, 0.08, 0.07);
      u = 0.75 * y + 0.75 * z + 0.55 * x + 2.2 * x * x;
      paso = 0.058; hondo = 0.009;
    } else {
      vol = 0.008 + 0.018 * smooth(0.06, 0.17, y) + 0.04 * gauss(0.02, 0.17, 0.1, 0.11) + 0.016 * gauss(-0.07, 0.18, -0.02, 0.08);
      u = x - 0.45 * z + 0.25 * y + 0.012 * Math.sin(z * 38 + x * 20);
      paso = 0.055; hondo = 0.013;
    }
    const onda = Math.pow(Math.abs(Math.sin((Math.PI * u) / paso)), 0.55); // lomos redondos, surcos estrechos
    const marca = smooth(0.0, 0.07, alto) * (0.35 + 0.65 * smooth(0.0, 0.1, y));
    const grosor = 0.0015 + vol * Math.pow(smooth(-0.004, 0.06, alto), 0.7) + hondo * (onda - 0.6) * marca;
    const n = new THREE.Vector3(x / (EX * EX), y / (EY * EY), z / (EZ * EZ)).normalize();
    pos.setXYZ(i, x + n.x * grosor, CY + y + n.y * grosor, CZ + z + n.z * grosor);
    c.copy(cB).lerp(cA, 1 - (1 - smooth(0.0, 0.75, onda)) * marca);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const idx = g.getIndex()!, out: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const [p, q, w] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    if (!(fuera[p] && fuera[q] && fuera[w])) out.push(p, q, w);
  }
  g.setIndex(out);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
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
