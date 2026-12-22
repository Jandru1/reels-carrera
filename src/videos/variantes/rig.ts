// Rig y utilidades geométricas compartidas por las 3 variantes del muñeco del protagonista (hoja de aprobación).
// Convención: el personaje mira hacia +Z, su izquierda es +X. Cada articulación es un THREE.Group con nombre,
// con el hueso colgando hacia -Y desde el pivote (rotar el grupo = rotar la articulación).
import * as THREE from "three";

export type V3 = [number, number, number];

export const JOINTS = [
  "pelvis", "spine", "neck", "head",
  "shoulderL", "shoulderR", "elbowL", "elbowR", "wristL", "wristR",
  "hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR",
] as const;
export type JointName = (typeof JOINTS)[number];

export type Rig = { root: THREE.Group; joints: Record<JointName, THREE.Group> };

// Paleta del protagonista (BIBLIA.md: rubio, ojos azules #4f74c4, piel #f8d5b0; kit blanco + granate, azul, medias blancas, botas negras)
export const PAL = {
  skin: "#f8d5b0",
  hair: "#e8c168",
  hairDark: "#c39a4c",
  brow: "#b5853f",
  iris: "#4f74c4",
  pupil: "#16161e",
  sclera: "#fbfaf5",
  mouth: "#7a3d36",
  shirt: "#f7f5ef",
  maroon: "#a51d3c",
  shorts: "#21409a",
  socks: "#f5f2ea",
  boot: "#1b1c22",
  sole: "#e9e4d8",
};

/** Crea materiales con el brillo del estilo (juguete = plástico satinado, indie = mate). */
export const makeMats = (rough: Record<string, number> = {}, base = 0.58, gloss: Record<string, number> = {}) => {
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  return (color: string): THREE.MeshStandardMaterial => {
    const key = color + "|" + (gloss[color] ?? base) + "|" + (rough[color] ?? 0);
    let m = cache.get(key);
    if (!m) {
      const r = rough[color] ?? base;
      m = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0, ...(gloss[color] !== undefined ? { envMapIntensity: 1 } : {}) });
      cache.set(key, m);
    }
    return m;
  };
};

export const ellipsoid = (rx: number, ry: number, rz: number, w = 32, h = 24) => {
  const g = new THREE.SphereGeometry(1, w, h);
  g.scale(rx, ry, rz);
  return g;
};

/** Cápsula orientada a lo largo de -Y, desde y=0 (arriba) hasta y=-len (no incluye los casquetes). */
export const capsuleY = (r: number, len: number, seg = 20) => {
  const g = new THREE.CapsuleGeometry(r, len, 8, seg);
  g.translate(0, -len / 2, 0);
  return g;
};

/** Tubo a lo largo de una polilínea suavizada (para sonrisas, cejas, cordones). */
export const tubeAlong = (pts: V3[], radius: number, seg = 24, taperEnds = true) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, seg, radius, 10, false);
  if (taperEnds) {
    // casquetes esféricos en los extremos
    const a = curve.getPoint(0), b = curve.getPoint(1);
    const c1 = new THREE.SphereGeometry(radius, 10, 8).translate(a.x, a.y, a.z);
    const c2 = new THREE.SphereGeometry(radius, 10, 8).translate(b.x, b.y, b.z);
    return mergeGeos([geo, c1, c2]);
  }
  return geo;
};

/** Une geometrías no indexadas en una sola BufferGeometry (conserva normales y uvs si existen). */
export const mergeGeos = (geos: THREE.BufferGeometry[]) => {
  const nonIdx = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const hasUv = nonIdx.every((g) => g.getAttribute("uv"));
  const names = ["position", "normal", ...(hasUv ? ["uv"] : [])];
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const size = (nonIdx[0].getAttribute(name) as THREE.BufferAttribute).itemSize;
    const total = nonIdx.reduce((n, g) => n + g.getAttribute(name).count, 0);
    const arr = new Float32Array(total * size);
    let off = 0;
    for (const g of nonIdx) {
      const attr = g.getAttribute(name) as THREE.BufferAttribute;
      arr.set(attr.array as Float32Array, off);
      off += attr.count * size;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
};

export type Section = { y: number; rx: number; rz?: number; x?: number; z?: number };

/**
 * Loft de secciones elípticas a lo largo de Y (para tronco, muslos, gemelos, brazos...).
 * Cada sección: centro (x, y, z), semieje rx y semieje rz (por defecto rz = rx). Extremos cerrados con polos.
 */
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Casquete de pelo: elipsoide mayor que la cabeza, recortado por una línea de pelo hline(phi) (phi=0 frente, ±π nuca). */
export const hairShell = (rx: number, ry: number, rz: number, cx: number, cy: number, cz: number, hline: (phi: number) => number, w = 64, h = 40) => {
  const g = new THREE.SphereGeometry(1, w, h);
  g.scale(rx, ry, rz);
  g.translate(cx, cy, cz);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const idx = g.getIndex()!;
  const below = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - cx, y = pos.getY(i) - cy, z = pos.getZ(i) - cz;
    const hy = hline(Math.atan2(x, z));
    if (y < hy) { pos.setY(i, cy + hy); below[i] = 1; } // se proyecta sobre la línea de pelo: borde continuo, sin dientes de sierra
  }
  const out: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
    if (!(below[a] && below[b] && below[c])) out.push(a, b, c);
  }
  g.setIndex(out);
  g.deleteAttribute("uv");
  g.computeVertexNormals();
  return g;
};

export const loftY = (secsIn: Section[], radial = 28) => {
  // normaliza a y creciente: el sentido de las caras depende de ello
  const secs = secsIn[0].y > secsIn[secsIn.length - 1].y ? [...secsIn].reverse() : secsIn;
  const pos: number[] = [];
  const idx: number[] = [];
  const rings = secs.length;
  for (let i = 0; i < rings; i++) {
    const s = secs[i];
    const rz = s.rz ?? s.rx;
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      pos.push((s.x ?? 0) + s.rx * Math.cos(a), s.y, (s.z ?? 0) + rz * Math.sin(a));
    }
  }
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial);
      const c = a + radial, d = b + radial;
      idx.push(a, d, b, a, c, d); // sentido antihorario visto desde fuera
    }
  }
  // polos: el remate no pasa de 0,6 veces la separación con la sección vecina (si no, asoma por fuera de la ropa)
  const first = secs[0], last = secs[rings - 1];
  const bOff = Math.min(first.rx * 0.45, Math.abs(secs[1].y - first.y) * 0.6);
  const tOff = Math.min(last.rx * 0.45, Math.abs(last.y - secs[rings - 2].y) * 0.6);
  const p0 = pos.length / 3;
  pos.push(first.x ?? 0, first.y - bOff, first.z ?? 0);
  const p1 = pos.length / 3;
  pos.push(last.x ?? 0, last.y + tOff, last.z ?? 0);
  for (let j = 0; j < radial; j++) {
    const jn = (j + 1) % radial;
    idx.push(p0, j, jn);
    idx.push(p1, (rings - 1) * radial + jn, (rings - 1) * radial + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // fusionar la costura (columna 0 y columna radial-1 son el mismo punto)
  const n = g.getAttribute("normal") as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < rings; i++) {
    const a = i * radial, b = a + radial - 1;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    if (v.lengthSq() > 1e-6) [a, b].forEach((k) => n.setXYZ(k, v.x, v.y, v.z));
  }
  return g;
};

/** Loft a lo largo de -Y desde un pivote: secciones [distancia, radio, z?, rz?]. */
export const limb = (secs: Array<[number, number, number?, number?]>, radial = 24) =>
  loftY(secs.map(([d, r, z, rz]) => ({ y: -d, rx: r, rz: rz ?? r, z: z ?? 0 })), radial);

/** Tapa el hueco de un loft con un remate redondeado (media esfera achatada) en y. */
export const dome = (y: number, r: number, up: boolean, z = 0, rz = r) => {
  const g = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);
  g.scale(r, r * 0.8, rz);
  g.translate(0, y, z);
  return g;
};

/** Deforma una esfera unitaria (radio 1) con una función (x,y,z) => factor/escala aplicada in-place. */
export const sphereGeo = (w = 48, h = 36) => new THREE.SphereGeometry(1, w, h);

export class RigBuilder {
  root = new THREE.Group();
  joints = {} as Record<JointName, THREE.Group>;
  mat: (c: string) => THREE.MeshStandardMaterial;
  constructor(mat: (c: string) => THREE.MeshStandardMaterial) { this.mat = mat; }
  joint(name: JointName, parent: THREE.Object3D, pos: V3) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(pos[0], pos[1], pos[2]);
    parent.add(g);
    this.joints[name] = g;
    return g;
  }
  add(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: string, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 | number = 1) {
    const m = new THREE.Mesh(geo, this.mat(color));
    m.position.set(...pos);
    m.rotation.set(...rot);
    if (typeof scale === "number") m.scale.setScalar(scale); else m.scale.set(...scale);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  done(): Rig { return { root: this.root, joints: this.joints }; }
}

/** Punto z de la superficie (cara delantera) de un elipsoide centrado en (cx,cy,cz) con semiejes (rx,ry,rz). */
export const surfZ = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, x: number, y: number) => {
  const dx = (x - cx) / rx, dy = (y - cy) / ry;
  return cz + rz * Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
};

/** Mide el tiempo (ms) que tarda en construirse una variante y devuelve su rig. */
export const timed = (name: string, fn: () => Rig, log: Record<string, number>) => {
  const t0 = performance.now();
  const rig = fn();
  rig.root.updateMatrixWorld(true);
  const dt = performance.now() - t0;
  log[name] = Math.round(dt * 100) / 100;
  // eslint-disable-next-line no-console
  console.log(`[variantes] ${name}: ${log[name]} ms`);
  return rig;
};
