// VARIANTE 3 · estilizada tipo videojuego indie: proporciones casi realistas (~6,8 cabezas de alto), hombros,
// cintura y piernas con forma (deltoides, bíceps, antebrazo, muslo, gemelo, rodilla), sin detalle realista.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAL, Rig, RigBuilder, ellipsoid, limb, loftY, makeMats, tubeAlong } from "./rig";

export const buildV3 = (): Rig => {
  const b = new RigBuilder(makeMats({}, 0.62));
  const root = b.root;

  // ---- pelvis + pantalón corto ----
  const pelvis = b.joint("pelvis", root, [0, 0.985, 0]);
  const spine = b.joint("spine", pelvis, [0, 0.015, 0]);
  b.add(pelvis, loftY([
    { y: -0.085, rx: 0.06, rz: 0.058, z: 0.006 }, { y: -0.06, rx: 0.118, rz: 0.09, z: 0.002 }, { y: -0.025, rx: 0.146, rz: 0.101, z: 0.002 },
    { y: 0.01, rx: 0.14, rz: 0.096, z: 0.004 }, { y: 0.03, rx: 0.11, rz: 0.084, z: 0.006 },
  ], 40), PAL.shorts);

  for (const s of [1, -1] as const) {
    const S = s === 1 ? "L" : "R";
    // pierna: cadera -> rodilla -> tobillo
    const hip = b.joint(`hip${S}`, pelvis, [0.08 * s, -0.015, 0]);
    b.add(hip, loftY([{ y: 0.012, rx: 0.06, rz: 0.058, z: 0.002 }, { y: -0.02, rx: 0.088, rz: 0.083, z: 0.002 }, { y: -0.07, rx: 0.1, rz: 0.094, z: 0.002 }, { y: -0.125, rx: 0.103, rz: 0.097, z: 0.002 }, { y: -0.16, rx: 0.096, rz: 0.09, z: 0.002 }], 32), PAL.shorts); // pernera
    b.add(hip, limb([
      [0.0, 0.03, 0, 0.028], [0.03, 0.066, 0.002, 0.062], [0.07, 0.09, 0.004, 0.085], [0.1, 0.096, 0.006, 0.091], [0.17, 0.093, 0.006, 0.088],
      [0.25, 0.083, 0.004, 0.077], [0.33, 0.07, 0.002, 0.064], [0.39, 0.06, 0, 0.055], [0.425, 0.054, 0, 0.05],
    ], 28), PAL.skin);
    const knee = b.joint(`knee${S}`, hip, [-0.006 * s, -0.425, 0]);
    b.add(knee, ellipsoid(0.058, 0.062, 0.06), PAL.skin, [0, 0.0, 0.002]);
    b.add(knee, limb([[0.0, 0.053, 0, 0.051], [0.05, 0.055, -0.002, 0.053]]), PAL.skin);
    b.add(knee, limb([
      [0.08, 0.06, -0.001, 0.059], [0.13, 0.067, -0.008, 0.068], [0.185, 0.073, -0.013, 0.075], [0.24, 0.068, -0.012, 0.071],
      [0.30, 0.057, -0.006, 0.059], [0.37, 0.046, -0.002, 0.047], [0.43, 0.039, 0, 0.04], [0.46, 0.038, 0.002, 0.042],
    ], 28), PAL.socks);
    b.add(knee, loftY([{ y: -0.072, rx: 0.063, rz: 0.062, z: -0.003 }, { y: -0.106, rx: 0.0655, rz: 0.0645, z: -0.006 }], 24), PAL.maroon);
    const ankle = b.joint(`ankle${S}`, knee, [0, -0.46, 0]);
    ankle.rotation.y = 0.12 * s;
    b.add(ankle, ellipsoid(0.05, 0.02, 0.138), PAL.sole, [0, -0.063, 0.055]);
    b.add(ankle, ellipsoid(0.047, 0.047, 0.124), PAL.boot, [0, -0.03, 0.052]);
    b.add(ankle, ellipsoid(0.048, 0.056, 0.056), PAL.boot, [0, -0.008, -0.008]);
    b.add(ankle, ellipsoid(0.027, 0.0055, 0.0075), PAL.sole, [0, 0.013, 0.076], [0.3, 0, 0]);
    b.add(ankle, ellipsoid(0.026, 0.0055, 0.0075), PAL.sole, [0, 0.004, 0.101], [0.45, 0, 0]);

    // brazo: hombro -> codo -> muñeca
    const sh = b.joint(`shoulder${S}`, spine, [0.168 * s, 0.44, 0]);
    b.add(sh, ellipsoid(0.07, 0.07, 0.07), PAL.shirt, [0, 0.012, 0]);
    b.add(sh, limb([[0.0, 0.066], [0.05, 0.07], [0.1, 0.068], [0.13, 0.066]]), PAL.shirt);
    b.add(sh, loftY([{ y: -0.122, rx: 0.0675, rz: 0.0675 }, { y: -0.14, rx: 0.067, rz: 0.067 }], 24), PAL.maroon);
    b.add(sh, limb([[0.1, 0.054], [0.15, 0.06, 0.005], [0.2, 0.059, 0.004], [0.25, 0.052], [0.285, 0.046]]), PAL.skin);
    const el = b.joint(`elbow${S}`, sh, [0, -0.285, 0]);
    b.add(el, ellipsoid(0.047, 0.049, 0.048), PAL.skin);
    b.add(el, limb([[0.0, 0.047], [0.045, 0.053, 0.003], [0.09, 0.05, 0.002], [0.16, 0.041], [0.225, 0.034], [0.26, 0.03]]), PAL.skin);
    const wr = b.joint(`wrist${S}`, el, [0, -0.26, 0]);
    b.add(wr, ellipsoid(0.02, 0.054, 0.045), PAL.skin, [0, -0.052, 0.006]); // palma
    b.add(wr, ellipsoid(0.018, 0.05, 0.042), PAL.skin, [-0.004 * s, -0.112, 0.014], [0.2, 0, 0]); // dedos
    b.add(wr, limb([[0.0, 0.015], [0.032, 0.015]]), PAL.skin, [-0.008 * s, -0.03, 0.038], [-0.55, 0, 0.12 * s]); // pulgar
    sh.rotation.z = 0.2 * s;
    el.rotation.x = -0.14;
  }

  // ---- tronco (camiseta blanca): hombros, pecho, cintura y cadera con forma ----
  b.add(spine, loftY([
    { y: -0.08, rx: 0.15, rz: 0.105, z: 0.004 }, { y: -0.065, rx: 0.17, rz: 0.114, z: 0.004 }, { y: -0.04, rx: 0.166, rz: 0.111, z: 0.005 },
    { y: 0.0, rx: 0.15, rz: 0.102, z: 0.006 }, { y: 0.04, rx: 0.124, rz: 0.09, z: 0.008 }, { y: 0.085, rx: 0.112, rz: 0.083, z: 0.008 },
    { y: 0.17, rx: 0.128, rz: 0.092, z: 0.008 }, { y: 0.26, rx: 0.154, rz: 0.106, z: 0.01 }, { y: 0.33, rx: 0.162, rz: 0.11, z: 0.008 },
    { y: 0.4, rx: 0.164, rz: 0.098, z: 0.0 }, { y: 0.445, rx: 0.16, rz: 0.086, z: -0.004 }, { y: 0.465, rx: 0.14, rz: 0.076, z: -0.006 },
    { y: 0.49, rx: 0.09, rz: 0.066, z: -0.006 }, { y: 0.508, rx: 0.062, rz: 0.06, z: -0.004 },
  ], 44), PAL.shirt);
  b.add(spine, new THREE.TorusGeometry(0.07, 0.022, 16, 36), PAL.maroon, [0, 0.505, 0.0], [Math.PI / 2, 0, 0], [1, 0.9, 1]);

  // ---- cuello + cabeza ----
  const neck = b.joint("neck", spine, [0, 0.495, 0]);
  b.add(neck, loftY([{ y: -0.04, rx: 0.06, rz: 0.056 }, { y: 0.02, rx: 0.052, rz: 0.052 }, { y: 0.105, rx: 0.05, rz: 0.053 }], 24), PAL.skin);
  const head = b.joint("head", neck, [0, 0.105, 0]);
  const RX = 0.094, RY = 0.136, RZ = 0.108, CY = 0.063, CZ = 0.0;
  const g = new THREE.SphereGeometry(1, 64, 48);
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const pa = g.getAttribute("position");
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) {
      const t = -y;
      x *= 1 - 0.3 * Math.pow(t, 1.5);
      z *= 1 - (z < 0 ? 0.42 : 0.16) * Math.pow(t, z < 0 ? 1.4 : 1.8);
    } else {
      x *= 1 - 0.06 * Math.pow(y, 2); // cráneo algo más estrecho arriba
      z *= 1 - 0.05 * Math.pow(y, 2);
    }
    pa.setXYZ(i, x * RX, y * RY, z * RZ);
  }
  const hg = mergeVertices(g, 1e-5);
  hg.computeVertexNormals();
  hg.translate(0, CY, CZ);
  b.add(head, hg, PAL.skin);
  const hz = (x: number, y: number) => {
    const ny = y / RY, t = Math.max(0, -ny);
    const fx = 1 - 0.3 * Math.pow(t, 1.5), fz = 1 - 0.18 * Math.pow(t, 1.8);
    const q = 1 - ny * ny - Math.pow(x / (RX * fx), 2);
    return CZ + RZ * fz * Math.sqrt(Math.max(0, q));
  };
  const at = (x: number, y: number) => [x, CY + y, hz(x, y)] as [number, number, number];
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.011, 0.027, 0.019), PAL.skin, [0.092 * s, CY + 0.008, -0.008], [0, -0.25 * s, 0]); // oreja
    const ex = 0.037 * s, ey = 0.008, z = hz(ex, ey);
    b.add(head, ellipsoid(0.021, 0.025, 0.01), PAL.sclera, [ex, CY + ey, z - 0.007]);
    b.add(head, ellipsoid(0.014, 0.016, 0.007), PAL.iris, [ex - 0.001 * s, CY + ey - 0.001, z + 0.001]);
    b.add(head, ellipsoid(0.0075, 0.009, 0.005), PAL.pupil, [ex - 0.001 * s, CY + ey - 0.001, z + 0.0045]);
    b.add(head, ellipsoid(0.0038, 0.0042, 0.0035), "#ffffff", [ex - 0.006 * s, CY + ey + 0.006, z + 0.0085]);
    const bx = 0.04 * s, by = 0.05;
    b.add(head, ellipsoid(0.022, 0.0068, 0.008), PAL.brow, [bx, CY + by, hz(bx, by) + 0.002], [0, 0, 0.1 * s]); // ceja
  }
  b.add(head, ellipsoid(0.0125, 0.031, 0.02), PAL.skin, [0.002, CY + 0.0, hz(0, 0) + 0.005], [-0.32, 0, 0]); // caballete
  b.add(head, ellipsoid(0.0125, 0.011, 0.013), PAL.skin, [0.002, CY - 0.025, hz(0, -0.025) + 0.009]); // punta
  const mp: Array<[number, number]> = [[-0.028, -0.064], [-0.011, -0.071], [0.009, -0.07], [0.031, -0.059]];
  b.add(head, tubeAlong(mp.map(([x, y]) => { const p = at(x, y); p[2] += 0.0012; return p; }), 0.0052), PAL.mouth); // media sonrisa

  // ---- pelo rubio corto tipo crop: casquete, volumen peinado a un lado, flequillo corto, patillas degradadas ----
  const cap = new THREE.SphereGeometry(1, 48, 26, 0, Math.PI * 2, 0, 1.43);
  b.add(head, cap, PAL.hair, [0, CY, CZ], [-0.49, 0, 0], [RX + 0.009, RY + 0.012, RZ + 0.007]);
  b.add(head, ellipsoid(0.062, 0.046, 0.032), PAL.hair, [0, CY - 0.052, -0.083]); // nuca
  b.add(head, ellipsoid(0.08, 0.036, 0.07), PAL.hair, [0.006, CY + 0.1, 0.02], [0.25, 0, -0.08]); // volumen superior
  b.add(head, ellipsoid(0.052, 0.03, 0.052), PAL.hair, [0.028, CY + 0.09, 0.056], [0.3, 0, -0.18]); // mechón peinado
  const fr: Array<[number, number, number, number, number, number, number]> = [
    [-0.058, 0.078, 0.07, 0.032, 0.026, 0.03, 0.3], [-0.018, 0.086, 0.082, 0.034, 0.028, 0.032, 0.3],
    [0.025, 0.086, 0.081, 0.034, 0.028, 0.031, 0.28], [0.06, 0.076, 0.06, 0.024, 0.025, 0.026, 0.3],
  ];
  for (const [x, y, z, rx, ry, rz, tilt] of fr) b.add(head, ellipsoid(rx, ry, rz), PAL.hair, [x, CY + y, z], [tilt, 0, -x * 1.6]);
  for (const s of [1, -1] as const) b.add(head, ellipsoid(0.007, 0.03, 0.017), PAL.hairDark, [0.09 * s, CY + 0.026, 0.026]); // patilla

  return b.done();
};
