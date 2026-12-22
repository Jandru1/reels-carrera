// VARIANTE 1 · tipo juguete (estilo Wii Sports): cabeza enorme y redonda (~2,8 cabezas de alto), formas muy simples,
// articulaciones de bola visibles en hombros, codos, caderas y rodillas. Plástico satinado.
import * as THREE from "three";
import { PAL, Rig, RigBuilder, ellipsoid, limb, loftY, makeMats, surfZ, tubeAlong } from "./rig";

export const buildV1 = (): Rig => {
  const b = new RigBuilder(makeMats({ [PAL.skin]: 0.5 }, 0.4));
  const root = b.root;

  // ---- pelvis + pantalón corto azul ----
  const pelvis = b.joint("pelvis", root, [0, 0.52, 0]);
  const spine = b.joint("spine", pelvis, [0, 0.08, 0]);
  b.add(pelvis, loftY([
    { y: -0.165, rx: 0.2, rz: 0.165 }, { y: -0.12, rx: 0.246, rz: 0.196 }, { y: -0.04, rx: 0.252, rz: 0.2 },
    { y: 0.015, rx: 0.236, rz: 0.184 }, { y: 0.05, rx: 0.205, rz: 0.158 },
  ], 36), PAL.shorts);

  for (const s of [1, -1] as const) {
    const S = s === 1 ? "L" : "R";
    // pierna: cadera -> rodilla -> tobillo
    const hip = b.joint(`hip${S}`, pelvis, [0.118 * s, -0.01, 0]);
    b.add(hip, limb([[0.0, 0.1], [0.05, 0.112], [0.125, 0.114], [0.155, 0.075]]), PAL.shorts); // pernera
    const knee = b.joint(`knee${S}`, hip, [0, -0.245, 0]);
    b.add(knee, ellipsoid(0.082, 0.082, 0.082), PAL.skin); // rótula de bola
    b.add(knee, limb([[0.0, 0.072], [0.04, 0.08], [0.11, 0.078], [0.175, 0.07]]), PAL.socks);
    b.add(knee, loftY([{ y: -0.03, rx: 0.0825, rz: 0.0825 }, { y: -0.066, rx: 0.083, rz: 0.083 }], 24), PAL.maroon); // vuelta granate de la media
    const ankle = b.joint(`ankle${S}`, knee, [0, -0.175, 0]);
    b.add(ankle, ellipsoid(0.088, 0.076, 0.152), PAL.boot, [0, -0.02, 0.052]); // zapatilla
    b.add(ankle, ellipsoid(0.08, 0.072, 0.086), PAL.boot, [0, -0.018, -0.015]); // talón
    b.add(ankle, ellipsoid(0.094, 0.03, 0.168), PAL.sole, [0, -0.064, 0.048]); // suela clara
    b.add(ankle, ellipsoid(0.042, 0.022, 0.068), PAL.sole, [0, 0.036, 0.092]); // cordones

    // brazo: hombro -> codo -> muñeca
    const sh = b.joint(`shoulder${S}`, spine, [0.262 * s, 0.445, 0]);
    b.add(sh, ellipsoid(0.104, 0.104, 0.104), PAL.shirt); // manga corta (bola)
    b.add(sh, limb([[0.07, 0.07], [0.15, 0.066], [0.18, 0.06]]), PAL.skin);
    const el = b.joint(`elbow${S}`, sh, [0, -0.18, 0]);
    b.add(el, ellipsoid(0.07, 0.07, 0.07), PAL.skin); // codo de bola
    b.add(el, limb([[0.0, 0.062], [0.05, 0.066], [0.12, 0.06], [0.165, 0.054]]), PAL.skin);
    const wr = b.joint(`wrist${S}`, el, [0, -0.165, 0]);
    b.add(wr, ellipsoid(0.076, 0.09, 0.066), PAL.skin, [0, -0.055, 0.004]); // manopla
    b.add(wr, ellipsoid(0.028, 0.048, 0.032), PAL.skin, [-0.014 * s, -0.03, 0.054], [-0.55, 0, 0.15 * s]); // pulgar
    sh.rotation.z = 0.3 * s;
    el.rotation.x = -0.12;
  }

  // ---- tronco (camiseta blanca) + cuello granate ----
  b.add(spine, loftY([
    { y: -0.045, rx: 0.18, rz: 0.145 }, { y: -0.02, rx: 0.222, rz: 0.173 }, { y: 0.05, rx: 0.242, rz: 0.188 },
    { y: 0.15, rx: 0.255, rz: 0.197 }, { y: 0.26, rx: 0.265, rz: 0.2 }, { y: 0.36, rx: 0.255, rz: 0.192 },
    { y: 0.43, rx: 0.225, rz: 0.17 }, { y: 0.48, rx: 0.16, rz: 0.125 }, { y: 0.52, rx: 0.095, rz: 0.082 },
  ], 40), PAL.shirt);
  b.add(spine, new THREE.TorusGeometry(0.108, 0.032, 16, 36), PAL.maroon, [0, 0.515, 0.004], [Math.PI / 2, 0, 0], [1, 0.84, 1]);

  // ---- cuello + cabeza ----
  const neck = b.joint("neck", spine, [0, 0.53, 0]);
  b.add(neck, loftY([{ y: 0.0, rx: 0.09, rz: 0.085 }, { y: 0.085, rx: 0.085, rz: 0.082 }], 24), PAL.skin);
  const head = b.joint("head", neck, [0, 0.065, 0]);
  const HX = 0.35, HY = 0.325, HZ = 0.34, CY = 0.3; // elipsoide de la cabeza
  b.add(head, ellipsoid(HX, HY, HZ, 48, 36), PAL.skin, [0, CY, 0]);
  const hz = (x: number, y: number) => surfZ(0, CY, 0, HX, HY, HZ, x, y);
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.058, 0.078, 0.05), PAL.skin, [0.348 * s, CY, -0.005]); // oreja
    const ex = 0.125 * s, ey = CY + 0.035, hzc = hz(ex, ey);
    b.add(head, ellipsoid(0.05, 0.068, 0.034), PAL.sclera, [ex, ey, hzc - 0.026]);
    b.add(head, ellipsoid(0.036, 0.042, 0.018), PAL.iris, [ex - 0.004 * s, ey - 0.003, hzc - 0.004]);
    b.add(head, ellipsoid(0.021, 0.025, 0.012), PAL.pupil, [ex - 0.004 * s, ey - 0.003, hzc + 0.004]);
    b.add(head, ellipsoid(0.008, 0.009, 0.007), "#ffffff", [ex - 0.015 * s, ey + 0.011, hzc + 0.012]);
  }
  b.add(head, ellipsoid(0.034, 0.03, 0.03), PAL.skin, [0.004, CY - 0.03, hz(0, CY - 0.03) + 0.006]); // naricita
  b.add(head, tubeAlong([
    [-0.066, CY - 0.098, hz(-0.066, CY - 0.098) + 0.002], [-0.03, CY - 0.112, hz(-0.03, CY - 0.112) + 0.004],
    [0.03, CY - 0.112, hz(0.03, CY - 0.112) + 0.004], [0.072, CY - 0.094, hz(0.072, CY - 0.094) + 0.002],
  ], 0.013), PAL.mouth); // sonrisa simple

  // ---- pelo rubio: casquete inclinado + flequillo ----
  const cap = new THREE.SphereGeometry(1, 44, 22, 0, Math.PI * 2, 0, 1.62);
  b.add(head, cap, PAL.hair, [0, CY, 0], [-0.3, 0, 0], [HX + 0.012, HY + 0.014, HZ + 0.012]);
  b.add(head, ellipsoid(0.235, 0.07, 0.07), PAL.hair, [0.012, CY + 0.15, 0.2535], [0.25, 0, 0]); // rollo de flequillo
  b.add(head, ellipsoid(0.08, 0.045, 0.05), PAL.hair, [0.11, CY + 0.128, 0.248], [0.3, 0, -0.3]); // mechón
  for (const s of [1, -1] as const) b.add(head, ellipsoid(0.02, 0.055, 0.034), PAL.hairDark, [0.338 * s, CY + 0.04, 0.075]); // patilla

  return b.done();
};
