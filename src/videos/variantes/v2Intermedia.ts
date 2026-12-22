// VARIANTE 2 · intermedia: cabeza algo más pequeña (~4,4 cabezas de alto), cuerpo atlético con algo de forma
// (torso en V suave, deltoides, muslos y gemelos con volumen) y rasgos sencillos (cejas, nariz, orejas, media sonrisa).
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAL, Rig, RigBuilder, ellipsoid, limb, loftY, makeMats, tubeAlong } from "./rig";

export const buildV2 = (): Rig => {
  const b = new RigBuilder(makeMats({}, 0.56));
  const root = b.root;

  // ---- pelvis + pantalón corto ----
  const pelvis = b.joint("pelvis", root, [0, 0.86, 0]);
  const spine = b.joint("spine", pelvis, [0, 0.02, 0]);
  b.add(pelvis, loftY([
    { y: -0.08, rx: 0.06, rz: 0.06 }, { y: -0.055, rx: 0.12, rz: 0.1 }, { y: -0.015, rx: 0.164, rz: 0.128 },
    { y: 0.015, rx: 0.15, rz: 0.112 }, { y: 0.04, rx: 0.128, rz: 0.094 },
  ], 36), PAL.shorts);

  for (const s of [1, -1] as const) {
    const S = s === 1 ? "L" : "R";
    // pierna: cadera -> rodilla -> tobillo
    const hip = b.joint(`hip${S}`, pelvis, [0.088 * s, -0.02, 0]);
    b.add(hip, limb([[0.02, 0.096], [0.07, 0.106], [0.14, 0.112], [0.17, 0.108]]), PAL.shorts); // pernera
    b.add(hip, limb([[0.0, 0.088], [0.05, 0.098], [0.12, 0.097], [0.22, 0.088], [0.31, 0.074], [0.365, 0.066], [0.38, 0.064]]), PAL.skin);
    const knee = b.joint(`knee${S}`, hip, [0, -0.38, 0]);
    b.add(knee, ellipsoid(0.066, 0.069, 0.068), PAL.skin);
    b.add(knee, limb([[0.0, 0.06], [0.04, 0.062], [0.1, 0.064]]), PAL.skin);
    b.add(knee, limb([[0.07, 0.066], [0.1, 0.071], [0.15, 0.076, -0.006], [0.21, 0.071, -0.008], [0.28, 0.058, -0.004], [0.34, 0.048], [0.375, 0.044], [0.385, 0.04]]), PAL.socks);
    b.add(knee, loftY([{ y: -0.064, rx: 0.0705, rz: 0.0705 }, { y: -0.098, rx: 0.0725, rz: 0.0725 }], 24), PAL.maroon); // vuelta granate
    const ankle = b.joint(`ankle${S}`, knee, [0, -0.375, 0]);
    b.add(ankle, ellipsoid(0.058, 0.022, 0.135), PAL.sole, [0, -0.06, 0.05]);
    b.add(ankle, ellipsoid(0.054, 0.05, 0.118), PAL.boot, [0, -0.026, 0.048]);
    b.add(ankle, ellipsoid(0.055, 0.056, 0.062), PAL.boot, [0, -0.006, -0.006]);
    b.add(ankle, ellipsoid(0.032, 0.007, 0.008), PAL.sole, [0, -0.017, 0.068], [0.35, 0, 0]);
    b.add(ankle, ellipsoid(0.032, 0.007, 0.008), PAL.sole, [0, -0.026, 0.094], [0.45, 0, 0]);

    // brazo: hombro -> codo -> muñeca
    const sh = b.joint(`shoulder${S}`, spine, [0.19 * s, 0.365, 0]);
    b.add(sh, ellipsoid(0.087, 0.086, 0.083), PAL.shirt, [0, 0.004, 0]);
    b.add(sh, limb([[0.0, 0.083], [0.06, 0.081], [0.115, 0.077]]), PAL.shirt);
    b.add(sh, loftY([{ y: -0.102, rx: 0.0805, rz: 0.0805 }, { y: -0.128, rx: 0.08, rz: 0.08 }], 24), PAL.maroon);
    b.add(sh, limb([[0.09, 0.062], [0.15, 0.066], [0.2, 0.064], [0.25, 0.056], [0.27, 0.052]]), PAL.skin);
    const el = b.joint(`elbow${S}`, sh, [0, -0.27, 0]);
    b.add(el, ellipsoid(0.055, 0.056, 0.055), PAL.skin);
    b.add(el, limb([[0.0, 0.053], [0.05, 0.06], [0.1, 0.057], [0.17, 0.047], [0.24, 0.039], [0.25, 0.037]]), PAL.skin);
    const wr = b.joint(`wrist${S}`, el, [0, -0.25, 0]);
    b.add(wr, ellipsoid(0.026, 0.058, 0.05), PAL.skin, [0, -0.052, 0.004]); // palma
    b.add(wr, ellipsoid(0.024, 0.05, 0.047), PAL.skin, [-0.003 * s, -0.112, 0.012], [0.18, 0, 0]); // dedos juntos
    b.add(wr, limb([[0.0, 0.018], [0.034, 0.018]]), PAL.skin, [-0.011 * s, -0.03, 0.042], [-0.55, 0, 0.12 * s]); // pulgar
    sh.rotation.z = 0.24 * s;
    el.rotation.x = -0.14;
  }

  // ---- tronco (camiseta): torso en V suave ----
  const T = (y: number, rx: number, k = 0.72) => ({ y, rx, rz: rx * k });
  b.add(spine, loftY([
    T(-0.04, 0.155), T(-0.022, 0.174), T(0.02, 0.168), T(0.06, 0.152), T(0.11, 0.14), T(0.17, 0.154), T(0.23, 0.178),
    T(0.29, 0.198, 0.7), T(0.34, 0.196, 0.7), T(0.375, 0.176, 0.7), T(0.405, 0.14, 0.7), T(0.435, 0.088), T(0.455, 0.06),
  ], 40), PAL.shirt);
  b.add(spine, new THREE.TorusGeometry(0.08, 0.026, 16, 36), PAL.maroon, [0, 0.448, 0.003], [Math.PI / 2, 0, 0], [1, 0.84, 1]);

  // ---- cuello + cabeza ----
  const neck = b.joint("neck", spine, [0, 0.44, 0]);
  b.add(neck, loftY([{ y: -0.04, rx: 0.066, rz: 0.062 }, { y: 0.02, rx: 0.058, rz: 0.056 }, { y: 0.075, rx: 0.056, rz: 0.057 }], 24), PAL.skin);
  const head = b.joint("head", neck, [0, 0.065, 0]);
  const RX = 0.16, RY = 0.2, RZ = 0.172, CY = 0.175, CZ = 0.005;
  const g = new THREE.SphereGeometry(1, 56, 40);
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const pa = g.getAttribute("position");
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) {
      const t = -y;
      x *= 1 - 0.26 * Math.pow(t, 1.7);
      z *= 1 - (z < 0 ? 0.36 : 0.1) * Math.pow(t, 1.6);
    }
    pa.setXYZ(i, x * RX, y * RY, z * RZ);
  }
  const hg = mergeVertices(g, 1e-5);
  hg.computeVertexNormals();
  hg.translate(0, CY, CZ);
  b.add(head, hg, PAL.skin);
  // superficie frontal de la cabeza (misma deformación que la malla) para colocar los rasgos
  const hz = (x: number, y: number) => {
    const ny = (y - CY) / RY, t = Math.max(0, -ny);
    const fx = 1 - 0.26 * Math.pow(t, 1.7), fz = 1 - 0.1 * Math.pow(t, 1.6);
    const q = 1 - ny * ny - Math.pow(x / (RX * fx), 2);
    return CZ + RZ * fz * Math.sqrt(Math.max(0, q));
  };
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.022, 0.044, 0.034), PAL.skin, [0.157 * s, 0.177, -0.006], [0, -0.2 * s, 0]); // oreja
    const ex = 0.064 * s, ey = 0.19, z = hz(ex, ey);
    b.add(head, ellipsoid(0.038, 0.047, 0.022), PAL.sclera, [ex, ey, z - 0.008]);
    b.add(head, ellipsoid(0.027, 0.032, 0.015), PAL.iris, [ex - 0.002 * s, ey - 0.002, z + 0.007]);
    b.add(head, ellipsoid(0.0145, 0.017, 0.011), PAL.pupil, [ex - 0.002 * s, ey - 0.002, z + 0.014]);
    b.add(head, ellipsoid(0.0065, 0.0075, 0.006), "#ffffff", [ex - 0.013 * s, ey + 0.011, z + 0.02]);
    b.add(head, ellipsoid(0.038, 0.012, 0.014), PAL.brow, [0.068 * s, 0.263, hz(0.068, 0.263) + 0.002], [0, 0, 0.09 * s]); // ceja recta
  }
  b.add(head, ellipsoid(0.028, 0.036, 0.033), PAL.skin, [0.002, 0.153, hz(0, 0.153) + 0.007], [-0.25, 0, 0]); // nariz
  const mz = (x: number, y: number) => hz(x, y) + 0.001;
  b.add(head, tubeAlong([
    [-0.048, 0.088, mz(-0.048, 0.088)], [-0.019, 0.079, mz(-0.019, 0.079)], [0.015, 0.08, mz(0.015, 0.08)], [0.054, 0.095, mz(0.054, 0.095)],
  ], 0.009), PAL.mouth); // media sonrisa

  // ---- pelo rubio corto tipo crop: casquete + banda de flequillo + volumen peinado arriba ----
  const cap = new THREE.SphereGeometry(1, 44, 24, 0, Math.PI * 2, 0, 1.42);
  b.add(head, cap, PAL.hair, [0, CY, CZ], [-0.42, 0, 0], [RX + 0.012, RY + 0.016, RZ + 0.013]);
  b.add(head, ellipsoid(0.112, 0.038, 0.047), PAL.hair, [0.006, 0.308, 0.112], [0.32, 0, -0.1]); // banda de flequillo
  b.add(head, ellipsoid(0.045, 0.032, 0.038), PAL.hair, [-0.064, 0.324, 0.1], [0.3, 0, 0.25]);
  b.add(head, ellipsoid(0.046, 0.03, 0.038), PAL.hair, [0.062, 0.32, 0.098], [0.3, 0, -0.3]);
  b.add(head, ellipsoid(0.095, 0.036, 0.07), PAL.hair, [0.01, 0.368, 0.05], [0.28, 0, -0.1]); // volumen arriba
  for (const s of [1, -1] as const) b.add(head, ellipsoid(0.015, 0.042, 0.03), PAL.hairDark, [0.15 * s, 0.225, 0.048]); // patilla

  return b.done();
};
