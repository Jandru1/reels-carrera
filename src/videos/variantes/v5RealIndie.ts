// VARIANTE 5 · estilizada indie mejorada (base V3): más expresiva (ojos con brillo, cejas arqueadas asimétricas,
// sonrisa abierta con dientes), pelo rubio peinado de lado con raya, cuerpo más uniforme (sin bolas de articulación
// a la vista: los segmentos se solapan) y pantalón corto largo, casi hasta la rodilla.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAL, Rig, RigBuilder, ellipsoid, hairShell, limb, loftY, makeMats, smooth, tubeAlong } from "./rig";

export const buildV5 = (): Rig => {
  const b = new RigBuilder(makeMats({}, 0.58));
  const root = b.root;

  // ---- pelvis + pantalón corto largo ----
  const pelvis = b.joint("pelvis", root, [0, 0.985, 0]);
  const spine = b.joint("spine", pelvis, [0, 0.015, 0]);
  b.add(pelvis, loftY([
    { y: -0.085, rx: 0.06, rz: 0.058, z: 0.006 }, { y: -0.06, rx: 0.118, rz: 0.09, z: 0.002 }, { y: -0.025, rx: 0.146, rz: 0.101, z: 0.002 },
    { y: 0.01, rx: 0.14, rz: 0.096, z: 0.004 }, { y: 0.03, rx: 0.11, rz: 0.084, z: 0.006 },
  ], 40), PAL.shorts);

  for (const s of [1, -1] as const) {
    const S = s === 1 ? "L" : "R";
    const hip = b.joint(`hip${S}`, pelvis, [0.08 * s, -0.015, 0]);
    b.add(hip, limb([[-0.03, 0.04], [0.005, 0.062], [0.05, 0.088], [0.1, 0.1], [0.2, 0.107], [0.3, 0.108], [0.36, 0.106], [0.39, 0.1]], 36), PAL.shorts); // pernera larga
    b.add(hip, limb([
      [0.0, 0.03, 0, 0.028], [0.03, 0.066, 0.002, 0.062], [0.07, 0.09, 0.004, 0.085], [0.1, 0.096, 0.006, 0.091], [0.17, 0.093, 0.006, 0.088],
      [0.25, 0.083, 0.004, 0.077], [0.33, 0.07, 0.002, 0.064], [0.39, 0.06, 0, 0.055], [0.425, 0.054, 0, 0.05],
    ], 36), PAL.skin); // muslo
    const knee = b.joint(`knee${S}`, hip, [-0.006 * s, -0.425, 0]);
    b.add(knee, limb([[-0.07, 0.054, 0, 0.05], [-0.03, 0.05, 0, 0.048], [0.02, 0.054, -0.002, 0.052], [0.07, 0.061, -0.003, 0.06], [0.11, 0.064, -0.004, 0.063]], 36), PAL.skin); // espinilla
    b.add(knee, limb([
      [0.075, 0.064, -0.002, 0.063], [0.11, 0.068, -0.006, 0.069], [0.165, 0.073, -0.013, 0.075], [0.22, 0.068, -0.012, 0.071],
      [0.29, 0.057, -0.006, 0.059], [0.36, 0.046, -0.002, 0.047], [0.42, 0.039, 0, 0.04], [0.45, 0.038, 0.002, 0.042],
    ], 36), PAL.socks);
    b.add(knee, loftY([{ y: -0.048, rx: 0.0665, rz: 0.0655, z: -0.002 }, { y: -0.08, rx: 0.068, rz: 0.067, z: -0.004 }, { y: -0.107, rx: 0.0695, rz: 0.0685, z: -0.005 }], 28), PAL.maroon); // vuelta granate
    const ankle = b.joint(`ankle${S}`, knee, [0, -0.46, 0]);
    ankle.rotation.y = 0.12 * s;
    b.add(ankle, ellipsoid(0.05, 0.02, 0.138), PAL.sole, [0, -0.063, 0.055]);
    b.add(ankle, ellipsoid(0.047, 0.047, 0.124), PAL.boot, [0, -0.03, 0.052]);
    b.add(ankle, ellipsoid(0.048, 0.056, 0.056), PAL.boot, [0, -0.008, -0.008]);
    b.add(ankle, ellipsoid(0.027, 0.0055, 0.0075), PAL.sole, [0, 0.013, 0.076], [0.3, 0, 0]);
    b.add(ankle, ellipsoid(0.027, 0.0055, 0.0075), PAL.sole, [0, 0.004, 0.101], [0.45, 0, 0]);

    // brazo: hombro -> codo -> muñeca (sin bola en el codo: antebrazo solapado)
    const sh = b.joint(`shoulder${S}`, spine, [0.168 * s, 0.44, 0]);
    b.add(sh, ellipsoid(0.062, 0.06, 0.062), PAL.shirt, [-0.01 * s, 0.008, 0]);
    b.add(sh, limb([[0.018, 0.06], [0.06, 0.066], [0.1, 0.066], [0.13, 0.064]], 36), PAL.shirt);
    b.add(sh, loftY([{ y: -0.12, rx: 0.0665, rz: 0.0665 }, { y: -0.139, rx: 0.0655, rz: 0.0655 }], 28), PAL.maroon);
    b.add(sh, limb([[0.1, 0.054], [0.15, 0.06, 0.005], [0.2, 0.059, 0.004], [0.25, 0.052], [0.285, 0.046]], 36), PAL.skin);
    const el = b.joint(`elbow${S}`, sh, [0, -0.285, 0]);
    b.add(el, limb([[-0.05, 0.047], [-0.02, 0.0475], [0.03, 0.051, 0.002], [0.09, 0.049, 0.002], [0.16, 0.041], [0.225, 0.034], [0.26, 0.03]], 36), PAL.skin);
    const wr = b.joint(`wrist${S}`, el, [0, -0.26, 0]);
    b.add(wr, ellipsoid(0.02, 0.054, 0.045), PAL.skin, [0, -0.052, 0.006]); // palma
    b.add(wr, ellipsoid(0.018, 0.05, 0.042), PAL.skin, [-0.004 * s, -0.112, 0.014], [0.2, 0, 0]); // dedos juntos
    b.add(wr, limb([[0.0, 0.015], [0.032, 0.015]]), PAL.skin, [-0.008 * s, -0.03, 0.038], [-0.55, 0, 0.12 * s]); // pulgar
    sh.rotation.z = 0.2 * s;
    el.rotation.x = -0.14;
  }

  // ---- tronco (camiseta) ----
  b.add(spine, loftY([
    { y: -0.08, rx: 0.15, rz: 0.105, z: 0.004 }, { y: -0.065, rx: 0.17, rz: 0.114, z: 0.004 }, { y: -0.04, rx: 0.166, rz: 0.111, z: 0.005 },
    { y: 0.0, rx: 0.15, rz: 0.102, z: 0.006 }, { y: 0.04, rx: 0.124, rz: 0.09, z: 0.008 }, { y: 0.085, rx: 0.112, rz: 0.083, z: 0.008 },
    { y: 0.17, rx: 0.128, rz: 0.092, z: 0.008 }, { y: 0.26, rx: 0.154, rz: 0.106, z: 0.01 }, { y: 0.33, rx: 0.162, rz: 0.11, z: 0.008 },
    { y: 0.4, rx: 0.164, rz: 0.098, z: 0.0 }, { y: 0.445, rx: 0.16, rz: 0.086, z: -0.004 }, { y: 0.465, rx: 0.14, rz: 0.076, z: -0.006 },
    { y: 0.49, rx: 0.09, rz: 0.066, z: -0.006 }, { y: 0.508, rx: 0.062, rz: 0.06, z: -0.004 },
  ], 44), PAL.shirt);
  b.add(spine, new THREE.TorusGeometry(0.066, 0.021, 16, 36), PAL.maroon, [0, 0.505, 0.0], [Math.PI / 2, 0, 0], [1, 0.9, 1]);

  // ---- cuello + cabeza ----
  const neck = b.joint("neck", spine, [0, 0.495, 0]);
  b.add(neck, loftY([{ y: -0.04, rx: 0.064, rz: 0.058 }, { y: 0.02, rx: 0.054, rz: 0.053 }, { y: 0.105, rx: 0.051, rz: 0.053 }], 28), PAL.skin);
  const head = b.joint("head", neck, [0, 0.105, 0]);
  const RX = 0.094, RY = 0.136, RZ = 0.108, CY = 0.063, CZ = 0;
  const g = new THREE.SphereGeometry(1, 56, 40);
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const pa = g.getAttribute("position");
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) {
      const t = -y;
      x *= 1 - 0.3 * Math.pow(t, 1.5);
      z *= 1 - (z < 0 ? 0.42 : 0.16) * Math.pow(t, z < 0 ? 1.4 : 1.8);
    } else {
      const u = y;
      x *= 1 - 0.06 * u * u;
      z *= 1 - 0.05 * u * u;
    }
    pa.setXYZ(i, x * RX, y * RY, z * RZ);
  }
  const hg = mergeVertices(g, 1e-5);
  hg.computeVertexNormals();
  hg.translate(0, CY, CZ);
  b.add(head, hg, PAL.skin);
  const hz = (x: number, y: number) => {
    const ny = (y - CY) / RY, t = Math.max(0, -ny);
    const fx = 1 - 0.3 * Math.pow(t, 1.5), fz = 1 - 0.18 * Math.pow(t, 1.8);
    const q = 1 - ny * ny - Math.pow(x / (RX * fx), 2);
    return CZ + RZ * fz * Math.sqrt(Math.max(0, q));
  };

  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.011, 0.027, 0.019), PAL.skin, [0.092 * s, CY + 0.006, -0.008], [0, -0.25 * s, 0]);
    const ex = 0.037 * s, ey = CY + 0.011, z = hz(ex, ey);
    b.add(head, ellipsoid(0.0215, 0.0255, 0.01), PAL.sclera, [ex, ey, z - 0.008]);
    b.add(head, ellipsoid(0.0145, 0.017, 0.007), PAL.iris, [ex - 0.001 * s, ey - 0.001, z + 0.001]);
    b.add(head, ellipsoid(0.0075, 0.009, 0.005), PAL.pupil, [ex - 0.001 * s, ey - 0.001, z + 0.005]);
    b.add(head, ellipsoid(0.004, 0.0045, 0.0034), "#ffffff", [ex - 0.007 * s, ey + 0.0075, z + 0.0085]);
    b.add(head, ellipsoid(0.0019, 0.0021, 0.0019), "#ffffff", [ex + 0.006 * s, ey - 0.008, z + 0.0085]);
    const raise = s === 1 ? 0.006 : 0.0; // ceja levantada
    const br: Array<[number, number]> = [[0.012 * s, CY + 0.043 + raise * 0.4], [0.038 * s, CY + 0.054 + raise], [0.066 * s, CY + 0.043 + raise * 0.25]];
    b.add(head, tubeAlong(br.map(([x, y]) => [x, y, hz(x, y) + 0.003] as [number, number, number]), 0.006, 16), PAL.brow);
  }
  b.add(head, ellipsoid(0.011, 0.026, 0.018), PAL.skin, [0.002, CY + 0.003, hz(0.002, CY + 0.003) + 0.005], [-0.32, 0, 0]); // puente
  b.add(head, ellipsoid(0.012, 0.01, 0.0125), PAL.skin, [0.002, CY - 0.022, hz(0.002, CY - 0.022) + 0.01]); // punta
  // boca abierta riendo: hueco + dientes + labio superior
  const my = CY - 0.06;
  b.add(head, ellipsoid(0.029, 0.011, 0.012), "#5c2b2a", [0.002, my, hz(0.002, my) - 0.003]);
  b.add(head, ellipsoid(0.021, 0.0045, 0.008), "#fffdf6", [0.002, my + 0.0058, hz(0.002, my + 0.0058) + 0.004]);
  b.add(head, tubeAlong([
    [-0.031, CY - 0.049, hz(-0.031, CY - 0.049) + 0.0012], [-0.013, CY - 0.042, hz(-0.013, CY - 0.042) + 0.002], [0.013, CY - 0.042, hz(0.013, CY - 0.042) + 0.002], [0.033, CY - 0.049, hz(0.033, CY - 0.049) + 0.0012],
  ], 0.0032, 18), PAL.mouth);
  b.add(head, tubeAlong([
    [-0.021, CY - 0.069, hz(-0.021, CY - 0.069) + 0.0008], [0.002, CY - 0.0735, hz(0.002, CY - 0.0735) + 0.0012], [0.025, CY - 0.068, hz(0.025, CY - 0.068) + 0.0008],
  ], 0.0028, 16), PAL.mouth);

  // ---- pelo: casquete con línea de pelo + volumen peinado de lado + flequillo barrido ----
  const hline = (p: number) => {
    const a = Math.abs(p);
    return 0.076 - 0.04 * smooth(0.3, 1.1, a) - 0.09 * smooth(1.4, 2.8, a);
  };
  b.add(head, hairShell(RX + 0.01, RY + 0.012, RZ + 0.01, 0, CY + 0.002, CZ, hline), PAL.hair);
  b.add(head, ellipsoid(0.082, 0.04, 0.092), PAL.hair, [0.008, CY + 0.112, -0.008], [-0.15, 0, 0.1]); // volumen superior
  b.add(head, ellipsoid(0.064, 0.024, 0.034), PAL.hair, [0.014, CY + 0.1, 0.07], [0.5, 0.3, -0.3]); // flequillo barrido
  b.add(head, ellipsoid(0.04, 0.02, 0.028), PAL.hair, [0.052, CY + 0.082, 0.058], [0.5, 0.45, -0.5]); // sien izquierda
  b.add(head, ellipsoid(0.034, 0.02, 0.03), PAL.hair, [-0.038, CY + 0.094, 0.066], [0.45, 0.05, 0.25]); // lado de la raya
  b.add(head, ellipsoid(0.074, 0.026, 0.06), PAL.hair, [0.018, CY + 0.114, 0.012], [-0.1, 0.2, -0.15]); // remolino hacia atrás
  b.add(head, ellipsoid(0.05, 0.007, 0.018), PAL.hairDark, [0.014, CY + 0.106, 0.076], [0.55, 0.25, -0.3]); // mecha
  for (const s of [1, -1] as const) b.add(head, ellipsoid(0.006, 0.022, 0.014), PAL.hairDark, [(RX + 0.004) * s, CY + 0.042, 0.02]); // patilla

  return b.done();
};
