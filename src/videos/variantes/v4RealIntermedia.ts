// VARIANTE 4 · intermedia mejorada (base V2): más expresiva (ojos grandes con brillo, cejas arqueadas asimétricas,
// sonrisa abierta con dientes), pelo rubio peinado de lado con raya y degradado en los lados, cuerpo más uniforme
// (sin bolas de articulación a la vista: los segmentos se solapan) y pantalón corto largo, casi hasta la rodilla.
// Expresiones faciales: buildV4(expr) con "triste" | "concentrado" | "alegre" (por defecto, la de siempre) | "celebracion".
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PAL, Rig, RigBuilder, ellipsoid, hairShell, limb, loftY, makeMats, smooth, tubeAlong } from "./rig";

export type Expr = "triste" | "concentrado" | "alegre" | "celebracion";
export const EXPRS: Expr[] = ["triste", "concentrado", "alegre", "celebracion"];

// cejas por expresión: 3 puntos [x, y] (interior, centro, exterior) del lado derecho (s = 1); el izquierdo es espejo
const BROWS: Record<Expr, { p: Array<[number, number]>; r: number }> = {
  triste: { p: [[0.024, 0.267], [0.066, 0.262], [0.110, 0.243]], r: 0.0112 }, // interior alzado, exterior caído
  concentrado: { p: [[0.022, 0.238], [0.066, 0.247], [0.110, 0.264]], r: 0.0135 }, // fruncidas hacia dentro, muy bajas
  alegre: { p: [[0.024, 0.254], [0.066, 0.272], [0.108, 0.254]], r: 0.011 }, // arqueadas (la derecha algo más alta)
  celebracion: { p: [[0.024, 0.262], [0.066, 0.279], [0.110, 0.262]], r: 0.012 }, // muy arqueadas
};

/** mirada: desplazamiento (m) de iris y pupila sobre el plano del ojo (x = hacia su izquierda, y = arriba) */
export type Gaze = { x?: number; y?: number };

export const buildV4 = (expr: Expr = "alegre", gaze: Gaze = {}): Rig => {
  const b = new RigBuilder(makeMats({}, 0.54));
  const root = b.root;

  // ---- pelvis + pantalón corto largo ----
  const pelvis = b.joint("pelvis", root, [0, 0.86, 0]);
  const spine = b.joint("spine", pelvis, [0, 0.02, 0]);
  b.add(pelvis, loftY([
    { y: -0.07, rx: 0.07, rz: 0.064 }, { y: -0.045, rx: 0.13, rz: 0.104 }, { y: -0.01, rx: 0.164, rz: 0.128 },
    { y: 0.02, rx: 0.152, rz: 0.114 }, { y: 0.045, rx: 0.13, rz: 0.096 },
  ], 40), PAL.shorts);

  for (const s of [1, -1] as const) {
    const S = s === 1 ? "L" : "R";
    // pierna: cadera -> rodilla -> tobillo (sin bola en la rodilla: espinilla y muslo se solapan)
    const hip = b.joint(`hip${S}`, pelvis, [0.082 * s, -0.02, 0]);
    b.add(hip, limb([[-0.06, 0.055], [-0.03, 0.078], [0.0, 0.094], [0.03, 0.102], [0.06, 0.105], [0.1, 0.107], [0.2, 0.109], [0.28, 0.112], [0.315, 0.108]], 36), PAL.shorts); // pernera larga
    b.add(hip, limb([[0.0, 0.088], [0.05, 0.098], [0.12, 0.097], [0.22, 0.088], [0.31, 0.074], [0.365, 0.066], [0.38, 0.064]], 36), PAL.skin); // muslo
    const knee = b.joint(`knee${S}`, hip, [0, -0.38, 0]);
    b.add(knee, limb([[-0.075, 0.065], [-0.04, 0.0655], [0.0, 0.064], [0.06, 0.063]], 36), PAL.skin); // espinilla
    b.add(knee, limb([[0.02, 0.068], [0.06, 0.073, -0.005], [0.12, 0.077, -0.008], [0.2, 0.071, -0.006], [0.28, 0.058, -0.003], [0.34, 0.048], [0.375, 0.044], [0.385, 0.04]], 36), PAL.socks);
    b.add(knee, loftY([{ y: 0.002, rx: 0.0705, rz: 0.0705, z: -0.001 }, { y: -0.03, rx: 0.0725, rz: 0.0725, z: -0.004 }, { y: -0.066, rx: 0.0755, rz: 0.0755, z: -0.006 }], 28), PAL.maroon); // vuelta granate
    const ankle = b.joint(`ankle${S}`, knee, [0, -0.375, 0]);
    b.add(ankle, ellipsoid(0.058, 0.022, 0.135), PAL.sole, [0, -0.06, 0.05]);
    b.add(ankle, ellipsoid(0.054, 0.05, 0.118), PAL.boot, [0, -0.026, 0.048]);
    b.add(ankle, ellipsoid(0.055, 0.056, 0.062), PAL.boot, [0, -0.006, -0.006]);
    b.add(ankle, ellipsoid(0.032, 0.007, 0.008), PAL.sole, [0, -0.017, 0.068], [0.35, 0, 0]);
    b.add(ankle, ellipsoid(0.032, 0.007, 0.008), PAL.sole, [0, -0.026, 0.094], [0.45, 0, 0]);

    // brazo: hombro -> codo -> muñeca (manga que nace del tronco y antebrazo solapado sobre el codo)
    const sh = b.joint(`shoulder${S}`, spine, [0.192 * s, 0.355, 0]);
    b.add(sh, ellipsoid(0.08, 0.076, 0.08), PAL.shirt, [-0.012 * s, 0.01, 0]);
    b.add(sh, limb([[-0.01, 0.076], [0.05, 0.082], [0.115, 0.079], [0.13, 0.076]], 36), PAL.shirt);
    b.add(sh, loftY([{ y: -0.116, rx: 0.0805, rz: 0.0805 }, { y: -0.142, rx: 0.079, rz: 0.079 }], 28), PAL.maroon);
    b.add(sh, limb([[0.1, 0.064], [0.16, 0.067], [0.22, 0.063], [0.285, 0.054], [0.3, 0.052]], 36), PAL.skin); // brazo
    const el = b.joint(`elbow${S}`, sh, [0, -0.285, 0]);
    b.add(el, limb([[-0.05, 0.053], [-0.02, 0.0535], [0.03, 0.056], [0.09, 0.053], [0.17, 0.045], [0.24, 0.038], [0.26, 0.036]], 36), PAL.skin); // antebrazo
    const wr = b.joint(`wrist${S}`, el, [0, -0.26, 0]);
    b.add(wr, ellipsoid(0.026, 0.058, 0.05), PAL.skin, [0, -0.052, 0.004]); // palma
    b.add(wr, ellipsoid(0.024, 0.05, 0.047), PAL.skin, [-0.003 * s, -0.112, 0.012], [0.18, 0, 0]); // dedos juntos
    b.add(wr, limb([[0.0, 0.018], [0.034, 0.018]]), PAL.skin, [-0.011 * s, -0.03, 0.042], [-0.55, 0, 0.12 * s]); // pulgar
    sh.rotation.z = 0.22 * s;
    el.rotation.x = -0.14;
  }

  // ---- tronco (camiseta): hombros que bajan en pendiente, cintura suave ----
  const T = (y: number, rx: number, k = 0.72) => ({ y, rx, rz: rx * k });
  b.add(spine, loftY([
    T(-0.055, 0.17), T(-0.04, 0.182), T(-0.005, 0.178), T(0.03, 0.165), T(0.07, 0.148), T(0.11, 0.142), T(0.17, 0.155), T(0.23, 0.179),
    T(0.29, 0.198, 0.7), T(0.34, 0.197, 0.7), T(0.375, 0.182, 0.7), T(0.405, 0.152, 0.7), T(0.435, 0.102), T(0.458, 0.066),
  ], 44), PAL.shirt);
  b.add(spine, new THREE.TorusGeometry(0.076, 0.026, 16, 36), PAL.maroon, [0, 0.451, 0.003], [Math.PI / 2, 0, 0], [1, 0.84, 1]);

  // ---- cuello + cabeza ----
  const neck = b.joint("neck", spine, [0, 0.445, 0]);
  b.add(neck, loftY([{ y: -0.045, rx: 0.07, rz: 0.064 }, { y: 0.02, rx: 0.06, rz: 0.057 }, { y: 0.075, rx: 0.058, rz: 0.058 }], 28), PAL.skin);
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
      if (z > 0 && t < 0.25) z *= 1; // mejillas llenas
    }
    pa.setXYZ(i, x * RX, y * RY, z * RZ);
  }
  const hg = mergeVertices(g, 1e-5);
  hg.computeVertexNormals();
  hg.translate(0, CY, CZ);
  b.add(head, hg, PAL.skin);
  const hz = (x: number, y: number) => {
    const ny = (y - CY) / RY, t = Math.max(0, -ny);
    const fx = 1 - 0.3 * Math.pow(t, 1.6), fz = 1 - 0.11 * Math.pow(t, 1.6);
    const q = 1 - ny * ny - Math.pow(x / (RX * fx), 2);
    return CZ + RZ * fz * Math.sqrt(Math.max(0, q));
  };

  // orejas, ojos, cejas y nariz según la expresión
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.024, 0.046, 0.036), PAL.skin, [0.154 * s, 0.176, -0.006], [0, -0.2 * s, 0]);
    const ex = 0.062 * s, ey = 0.186, z = hz(ex, ey);
    if (expr === "celebracion") {
      // ojos cerrados: párpado en piel (apenas abultado sobre la cara) + arco de pestañas ∩ pegado a él
      const LRX = 0.036, LRY = 0.040, LRZ = 0.020, LZ = z - 0.014;
      b.add(head, ellipsoid(LRX, LRY, LRZ), PAL.skin, [ex, ey, LZ]);
      const lz = (dx: number, dy: number) => LZ + LRZ * Math.sqrt(Math.max(0, 1 - (dx / LRX) ** 2 - (dy / LRY) ** 2)) + 0.0015;
      const arc: Array<[number, number]> = [[-0.029, -0.010], [-0.017, 0.007], [0, 0.013], [0.017, 0.007], [0.029, -0.010]];
      b.add(head, tubeAlong(arc.map(([dx, dy]) => [ex + dx, ey + dy, lz(dx, dy)] as [number, number, number]), 0.005, 20), "#2b1d22");
    } else {
      const op = expr === "triste" ? 0.86 : expr === "concentrado" ? 0.52 : 1; // apertura del ojo (el párpado baja desde arriba)
      const gy = expr === "triste" ? -0.007 : 0; // mirada baja si está triste
      const k = 0.55 + 0.45 * op;
      // ojo integrado en la cara: marco tangente al elipsoide de la cabeza en (ex, ey), girado hacia su normal
      const nx = ex / (RX * RX), ny = (ey - CY) / (RY * RY), nz = (z - CZ) / (RZ * RZ);
      const nl = Math.hypot(nx, ny, nz);
      const eye = new THREE.Group();
      eye.position.set(ex, ey, z);
      eye.rotation.y = Math.atan2(nx / nl, nz / nl);
      head.add(eye);
      // apertura entre párpados (en el plano del ojo, z = hacia fuera): el superior baja con op
      const top = 0.014 * op, bot = -0.017;
      // globo ocular casi a ras (solo 4 mm por delante de la superficie): de perfil queda dentro del contorno de la cara
      b.add(eye, ellipsoid(0.026, 0.029, 0.008), PAL.sclera, [0, 0, -0.004]);
      // párpados superior e inferior en piel: dan forma de almendra y funden el ojo con la cara
      b.add(eye, ellipsoid(0.031, 0.015, 0.010), PAL.skin, [0, top + 0.015, -0.002]);
      b.add(eye, ellipsoid(0.030, 0.012, 0.010), PAL.skin, [0, bot - 0.012, -0.002]);
      // iris y pupila algo más pequeños, con la mirada (gaze) hacia donde va la acción
      const gx = gaze.x ?? 0, gyv = (gaze.y ?? 0) + gy;
      b.add(eye, ellipsoid(0.0135, 0.0145 * k, 0.004), PAL.iris, [-0.0015 * s + gx, gyv, 0.002]);
      b.add(eye, ellipsoid(0.0072, 0.0086 * k, 0.003), PAL.pupil, [-0.0015 * s + gx, gyv, 0.004]);
      b.add(eye, ellipsoid(0.0034, 0.0038 * k, 0.0025), "#ffffff", [-0.0015 * s + gx - 0.005, 0.0058 * k + gyv, 0.0055]);
      b.add(eye, ellipsoid(0.0016, 0.0018 * k, 0.002), "#ffffff", [-0.0015 * s + gx + 0.0042, -0.0055 * k + gyv, 0.0055]);
      if (expr === "triste") {
        // lágrima: gota azulada en el pico exterior-inferior del ojo, con su brillo
        const tx = ex + 0.031 * s, ty = eyC - 0.022 + gy;
        const tz = hz(tx, ty);
        b.add(head, ellipsoid(0.0085, 0.0125, 0.008), "#bfe3f7", [tx, ty, tz + 0.004], [0, 0, -0.25 * s]);
        b.add(head, ellipsoid(0.0028, 0.0032, 0.003), "#ffffff", [tx - 0.002 * s, ty + 0.004, tz + 0.010]);
      }
    }
    if (expr === "concentrado") {
      // arrugas de fruncir el ceño entre las cejas
      for (const fx of [-0.011, 0.011]) {
        b.add(head, tubeAlong([[fx, 0.234, hz(fx, 0.234) + 0.003], [fx * 1.15, 0.248, hz(fx * 1.15, 0.248) + 0.003], [fx * 0.9, 0.260, hz(fx * 0.9, 0.260) + 0.003]], 0.0032, 12), "#d39d7c");
      }
    }
    const bw = BROWS[expr];
    const raise = expr === "alegre" && s === 1 ? 0.009 : 0; // una ceja más levantada: gesto pícaro
    const br = bw.p.map(([x, y], i) => [x * s, y + raise * [0.4, 1, 0.25][i]] as [number, number]);
    b.add(head, tubeAlong(br.map(([x, y]) => [x, y, hz(x, y) + 0.005] as [number, number, number]), bw.r, 16), PAL.brow);
  }
  b.add(head, ellipsoid(0.026, 0.032, 0.03), PAL.skin, [0.002, 0.152, hz(0, 0.152) + 0.007], [-0.28, 0, 0]); // nariz
  b.add(head, ellipsoid(0.017, 0.012, 0.015), PAL.skin, [0.002, 0.139, hz(0, 0.139) + 0.011]); // punta

  // boca según la expresión (mz = z de la superficie de la cara + desplazamiento)
  const mz = (x: number, y: number, d = 0) => hz(x, y) + d;
  if (expr === "triste") {
    // boca cerrada con las comisuras caídas + labio inferior algo sacado (puchero), pegado a la cara
    b.add(head, ellipsoid(0.021, 0.008, 0.009), PAL.mouth, [0.002, 0.078, mz(0.002, 0.078, 0.002)]);
    b.add(head, tubeAlong([
      [-0.046, 0.081, mz(-0.046, 0.081, 0.002)], [-0.022, 0.089, mz(-0.022, 0.089, 0.003)], [0.002, 0.093, mz(0.002, 0.093, 0.003)], [0.026, 0.089, mz(0.026, 0.089, 0.003)], [0.050, 0.081, mz(0.050, 0.081, 0.002)],
    ], 0.0052, 22), PAL.mouth);
  } else if (expr === "concentrado") {
    // boca apretada: línea firme y algo hacia abajo, labios finos
    b.add(head, ellipsoid(0.026, 0.0068, 0.010), PAL.mouth, [0.001, 0.076, mz(0.001, 0.076, 0.003)]);
    b.add(head, tubeAlong([
      [-0.047, 0.086, mz(-0.047, 0.086, 0.003)], [-0.024, 0.086, mz(-0.024, 0.086, 0.004)], [0.002, 0.083, mz(0.002, 0.083, 0.004)], [0.028, 0.086, mz(0.028, 0.086, 0.004)], [0.051, 0.086, mz(0.051, 0.086, 0.003)],
    ], 0.0055, 22), PAL.mouth);
  } else if (expr === "alegre") {
    // sonrisa abierta riendo: hueco oscuro + dientes + labios
    b.add(head, ellipsoid(0.058, 0.017, 0.018), "#5c2b2a", [0.004, 0.09, mz(0.004, 0.09, -0.004)]);
    b.add(head, ellipsoid(0.044, 0.0065, 0.011), "#fffdf6", [0.004, 0.098, mz(0.004, 0.098, 0.006)]);
    b.add(head, tubeAlong([
      [-0.058, 0.101, mz(-0.058, 0.101, 0.002)], [-0.03, 0.111, mz(-0.03, 0.111, 0.004)], [0.004, 0.114, mz(0.004, 0.114, 0.004)], [0.034, 0.111, mz(0.034, 0.111, 0.004)], [0.062, 0.101, mz(0.062, 0.101, 0.002)],
    ], 0.0052, 22), PAL.mouth);
    b.add(head, tubeAlong([
      [-0.042, 0.073, mz(-0.042, 0.073, 0.001)], [0.004, 0.067, mz(0.004, 0.067, 0.002)], [0.048, 0.074, mz(0.048, 0.074, 0.001)],
    ], 0.0046, 18), PAL.mouth);
  } else {
    // celebración: boca muy abierta rugiendo (hueco grande, lengua, dientes arriba y abajo, labios estirados)
    b.add(head, ellipsoid(0.058, 0.034, 0.024), "#4a1f20", [0.004, 0.078, mz(0.004, 0.078, -0.006)]);
    b.add(head, ellipsoid(0.030, 0.013, 0.012), "#c9585c", [0.004, 0.058, mz(0.004, 0.058, 0.003)]);
    b.add(head, ellipsoid(0.045, 0.0085, 0.012), "#fffdf6", [0.004, 0.103, mz(0.004, 0.103, 0.005)]);
    b.add(head, ellipsoid(0.031, 0.006, 0.010), "#fffdf6", [0.004, 0.048, mz(0.004, 0.048, 0.004)]);
    b.add(head, tubeAlong([
      [-0.066, 0.107, mz(-0.066, 0.107, 0.002)], [-0.036, 0.118, mz(-0.036, 0.118, 0.005)], [0.004, 0.122, mz(0.004, 0.122, 0.005)], [0.042, 0.118, mz(0.042, 0.118, 0.005)], [0.070, 0.107, mz(0.070, 0.107, 0.002)],
    ], 0.006, 22), PAL.mouth);
    b.add(head, tubeAlong([
      [-0.049, 0.037, mz(-0.049, 0.037, 0.002)], [-0.022, 0.031, mz(-0.022, 0.031, 0.004)], [0.004, 0.029, mz(0.004, 0.029, 0.004)], [0.030, 0.031, mz(0.030, 0.031, 0.004)], [0.055, 0.037, mz(0.055, 0.037, 0.002)],
    ], 0.0055, 22), PAL.mouth);
  }

  // ---- pelo: casquete con línea de pelo + volumen peinado de lado + flequillo barrido hacia su izquierda ----
  const hline = (p: number) => {
    const a = Math.abs(p);
    return 0.104 - 0.055 * smooth(0.3, 1.1, a) - 0.125 * smooth(1.4, 2.8, a);
  };
  b.add(head, hairShell(RX + 0.011, RY + 0.014, RZ + 0.012, 0, CY + 0.004, CZ, hline), PAL.hair);
  b.add(head, ellipsoid(0.128, 0.058, 0.145), PAL.hair, [0.014, CY + 0.166, -0.014], [-0.15, 0, 0.12]); // volumen superior (más bajo en la raya)
  b.add(head, ellipsoid(0.1, 0.036, 0.055), PAL.hair, [0.025, CY + 0.148, 0.108], [0.5, 0.3, -0.3]); // flequillo barrido
  b.add(head, ellipsoid(0.056, 0.03, 0.045), PAL.hair, [0.092, CY + 0.112, 0.076], [0.5, 0.45, -0.5]); // sien izquierda
  b.add(head, ellipsoid(0.05, 0.03, 0.05), PAL.hair, [-0.074, CY + 0.138, 0.096], [0.45, 0.05, 0.25]); // lado de la raya
  b.add(head, ellipsoid(0.11, 0.04, 0.09), PAL.hair, [0.03, CY + 0.17, 0.02], [-0.1, 0.2, -0.15]); // remolino hacia atrás
  b.add(head, ellipsoid(0.08, 0.011, 0.03), PAL.hairDark, [0.022, CY + 0.16, 0.123], [0.55, 0.25, -0.3]); // mecha
  b.add(head, ellipsoid(0.05, 0.009, 0.024), PAL.hairDark, [-0.03, CY + 0.155, 0.116], [0.55, 0.2, -0.28]);
  for (const s of [1, -1] as const) b.add(head, ellipsoid(0.011, 0.038, 0.026), PAL.hairDark, [(RX + 0.004) * s, CY + 0.062, 0.03]); // patilla

  return b.done();
};
