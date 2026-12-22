// VERSIÓN B1: el muñeco V4 animado a mano (keyframes + Hermite/Catmull-Rom) moviendo las articulaciones.
// Principios de animación: carrera con contacto -> apoyo -> impulso -> vuelo, chute con preparación -> impacto -> seguimiento,
// celebración con anticipación (agacharse) -> acción (brazos arriba) -> asentamiento. Pies al suelo por auto-grounding.
import * as THREE from "three";
import { buildV4 } from "../variantes/v4RealIntermedia";
import { FACE_RUN, FACE_KICK, FACE_CELEB, CELEB, actorAt, SHOT, CLIP_START, KICK_F, CLIP_CONTACT, TOTAL } from "./timeline";

const D2R = Math.PI / 180;
type Keys = Array<[number, number]>;

/** spline de Hermite (Catmull-Rom) no periódico */
const herm = (K: Keys, x: number) => {
  const n = K.length;
  if (x <= K[0][0]) return K[0][1];
  if (x >= K[n - 1][0]) return K[n - 1][1];
  let i = 0;
  while (i < n - 2 && x > K[i + 1][0]) i++;
  const x0 = K[i][0], v0 = K[i][1], x1 = K[i + 1][0], v1 = K[i + 1][1];
  const m = (j: number) =>
    j === 0
      ? (K[1][1] - K[0][1]) / (K[1][0] - K[0][0])
      : j === n - 1
      ? (K[n - 1][1] - K[n - 2][1]) / (K[n - 1][0] - K[n - 2][0])
      : (K[j + 1][1] - K[j - 1][1]) / (K[j + 1][0] - K[j - 1][0]);
  const h = x1 - x0, t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * h * m(i + 1);
};
/** spline cíclico: K cubre [0,1) */
const cyc = (K: Keys, p: number) => {
  const n = K.length;
  p = ((p % 1) + 1) % 1;
  const ext: Keys = [
    [K[n - 2][0] - 1, K[n - 2][1]],
    [K[n - 1][0] - 1, K[n - 1][1]],
    ...K,
    [K[0][0] + 1, K[0][1]],
    [K[1][0] + 1, K[1][1]],
  ];
  return herm(ext, p);
};
const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const CH = [
  "hipLx", "kneeL", "ankL", "hipRx", "kneeR", "ankR",
  "shLx", "shLz", "elL", "shRx", "shRz", "elR",
  "spineX", "spineY", "spineZ", "neckX", "headX", "headY", "pelvisY", "pelvisZ",
] as const;
type ChName = (typeof CH)[number];
type Pose = Record<ChName, number>;

// =====================================================================================
// CARRERA (ciclo de 19 fotogramas, fase 0 = contacto del pie izquierdo)
// Tablas en grados; convención del rig: giro X positivo = extremidad hacia atrás
// =====================================================================================
const R_HIP: Keys = [[0, -37], [.0526, -36], [.105, -33], [.158, -26], [.211, -10], [.263, 7], [.316, 26], [.368, 33], [.421, 32], [.474, 26], [.526, 21], [.579, 13], [.632, 6], [.684, -9], [.737, -28], [.789, -40], [.842, -51], [.895, -50], [.947, -43]];
const R_KNEE: Keys = [[0, 31], [.0526, 29], [.105, 39], [.158, 50], [.211, 46], [.263, 39], [.316, 19], [.368, 21], [.421, 41], [.474, 67], [.526, 88], [.579, 106], [.632, 120], [.684, 126], [.737, 125], [.789, 114], [.842, 98], [.895, 76], [.947, 51]];
const R_ANK: Keys = [[0, -14], [.0526, -9], [.105, -6], [.158, -23], [.211, -36], [.263, -29], [.316, 3], [.368, 27], [.421, 24], [.474, 28], [.526, 24], [.579, 12], [.632, -7], [.684, -8], [.737, -2], [.789, 3], [.842, 6], [.895, -1], [.947, -10]];
// brazo izquierdo (el derecho va desfasado medio ciclo)
const R_SH: Keys = [[0, 70], [.0526, 59], [.105, 43], [.158, 22], [.211, -2], [.263, -22], [.316, -36], [.368, -41], [.421, -34], [.474, -16], [.526, 6], [.579, 27], [.632, 44], [.684, 57], [.737, 69], [.789, 81], [.842, 88], [.895, 88], [.947, 81]];
const R_EL: Keys = [[0, -78], [.0526, -83], [.105, -92], [.158, -98], [.211, -96], [.263, -91], [.316, -91], [.368, -98], [.421, -103], [.474, -99], [.526, -91], [.579, -83], [.632, -74], [.684, -64], [.737, -64], [.789, -75], [.842, -85], [.895, -85], [.947, -80]];

/** altura de la pelvis a lo largo del ciclo (m): baja en el apoyo (φ≈0,21) y sube en el impulso/vuelo (φ≈0,46) */
const pelvisProfile = (phi: number) => 0.8 - 0.034 * Math.cos(4 * Math.PI * (phi - 0.21));

const runPose = (p: number): Pose => {
  const q = (p + 0.5) % 1;
  const c = Math.cos(2 * Math.PI * p);
  return {
    hipLx: cyc(R_HIP, p), kneeL: cyc(R_KNEE, p), ankL: cyc(R_ANK, p),
    hipRx: cyc(R_HIP, q), kneeR: cyc(R_KNEE, q), ankR: cyc(R_ANK, q),
    shLx: cyc(R_SH, p), elL: cyc(R_EL, p), shRx: cyc(R_SH, q), elR: cyc(R_EL, q),
    shLz: 12.6, shRz: -12.6,
    spineX: 12 + 2 * Math.sin(4 * Math.PI * p + 0.5), spineY: 8 * c, spineZ: 2.5 * Math.sin(2 * Math.PI * p),
    neckX: -8, headX: -3, headY: -2.5 * c,
    pelvisY: -7 * c, pelvisZ: 2.5 * Math.sin(2 * Math.PI * p),
  };
};

// =====================================================================================
// CHUTE (x = fotograma del clip chutar − 15; x=0 es F15, x=−1 es F14 = impacto real, punta en el suelo)
// preparación: x=−6..−2 (pierna atrás, brazo adelante), impacto: x=−1..0, seguimiento: x=1..16
// =====================================================================================
const KICK: Partial<Record<ChName, Keys>> = {
  hipLx: [[-7, -45], [-6, -47], [-5, -45], [-4, -47], [-3, -48], [-2, -44], [-1, -35], [0, -25], [1, -14], [2, -6], [3, -2], [4, -4], [5, -8], [6, -14], [7, -21], [8, -27], [9, -32], [12, -28], [16, -22]],
  kneeL: [[-7, 26], [-6, 32], [-5, 35], [-4, 46], [-3, 57], [-2, 60], [-1, 54], [0, 42], [1, 28], [2, 20], [3, 16], [4, 11], [5, 11], [6, 15], [7, 20], [8, 25], [9, 29], [12, 30], [16, 26]],
  ankL: [[-7, -10], [-6, -11], [-5, -4], [-4, -1], [-3, -7], [-2, -14], [-1, -18], [0, -16], [1, -12], [2, -1], [3, 17], [4, 38], [5, 46], [6, 43], [7, 36], [8, 29], [9, 26], [12, 20], [16, 15]],
  hipRx: [[-7, 39], [-6, 42], [-5, 29], [-4, 2], [-3, -31], [-2, -52], [-1, -61], [0, -79], [1, -92], [2, -96], [3, -98], [4, -103], [5, -109], [6, -113], [7, -114], [8, -110], [9, -104], [12, -90], [16, -78]],
  kneeR: [[-7, 21], [-6, 29], [-5, 50], [-4, 81], [-3, 106], [-2, 93], [-1, 60], [0, 42], [1, 30], [2, 19], [3, 12], [4, 13], [5, 24], [6, 38], [7, 52], [8, 62], [9, 68], [12, 72], [16, 70]],
  ankR: [[-7, 39], [-6, 54], [-5, 67], [-4, 67], [-3, -12], [-2, -65], [-1, -87], [0, 38], [1, 44], [2, 47], [3, 46], [4, 41], [5, 34], [6, 34], [7, 39], [8, 41], [9, 40], [12, 32], [16, 22]],
  shLx: [[-7, 87], [-6, 95], [-5, -50], [-4, -50], [-3, -46], [-2, -46], [-1, -51], [0, -57], [1, -62], [2, -65], [3, -68], [4, -72], [5, -76], [6, -83], [7, -91], [8, -99], [9, -111], [12, -100], [16, -95]],
  elL: [[-7, -100], [-6, -100], [-5, -18], [-4, -18], [-3, -18], [-2, -16], [-1, -16], [0, -17], [1, -18], [2, -17], [3, -15], [4, -12], [5, -8], [6, -4], [7, -1], [8, 2], [9, 6], [12, 4], [16, 3]],
  shRx: [[-7, -9], [-6, -3], [-5, 6], [-4, 19], [-3, 34], [-2, 47], [-1, 55], [0, 61], [1, 66], [2, 71], [3, 74], [4, 75], [5, 73], [6, 67], [7, 61], [8, 55], [9, 49], [12, 42], [16, 40]],
  elR: [[-7, -29], [-6, -30], [-5, -29], [-4, -25], [-3, -17], [-2, -9], [-1, -5], [0, -3], [1, -1], [2, -1], [3, -1], [4, -4], [5, -9], [6, -15], [7, -20], [8, -22], [9, -23], [12, -21], [16, -20]],
  shLz: [[-7, 16], [-3, 20], [0, 18], [3, 16], [9, 13], [16, 12]],
  shRz: [[-7, -16], [-3, -20], [0, -18], [3, -16], [9, -13], [16, -12]],
  spineX: [[-7, 6], [-6, 0], [-5, -6], [-4, -10], [-3, -12], [-2, -12], [-1, -13], [0, -13], [1, -12], [3, -10], [5, -3], [7, 2], [9, 4], [12, 5], [16, 3]],
  spineY: [[-7, 0], [-4, 8], [-2, 6], [-1, 2], [0, -10], [3, -12], [9, -6], [16, 0]],
  pelvisY: [[-7, -2], [-4, -10], [-2, -14], [-1, -4], [0, 10], [3, 13], [9, 6], [16, 0]],
};

const kickPose = (x: number): Pose => {
  const P = {} as Pose;
  for (const k of CH) P[k] = 0;
  for (const k of CH) { const K = KICK[k]; if (K) P[k] = herm(K, x); }
  P.neckX = Math.max(-14, Math.min(10, -0.5 * P.spineX));
  P.headX = -0.25 * P.spineX;
  return P;
};

// =====================================================================================
// CELEBRACIÓN (tl = fotograma − 199; 0 = arranque del clip en el gesto de agacharse)
// =====================================================================================
const C_HIP: Keys = [[0, -26], [1, -28], [4, -25], [7, -13], [10, -9], [13, -6], [16, -6], [19, -7], [22, -8], [25, -8], [28, -7], [31, -6], [34, -5], [37, -5], [40, -5]];
const C_KNEE: Keys = [[0, 58], [1, 62], [4, 59], [7, 40], [10, 31], [13, 24], [16, 25], [19, 25], [22, 28], [25, 29], [28, 30], [31, 28], [34, 26], [37, 25], [40, 26]];
const C_ANK: Keys = [[0, -27], [1, -29], [4, -29], [7, -22], [10, -17], [13, -13], [16, -14], [19, -13], [22, -15], [25, -16], [28, -18], [31, -17], [34, -16], [37, -15], [40, -16]];
const C_LEAN: Keys = [[0, 10], [1, 15], [4, -1], [7, -17], [10, -10], [13, -5], [16, -7], [19, -7], [22, -7], [25, -6], [28, -5], [31, -5], [34, -5], [37, -4], [40, -4]];
const C_SH: Keys = [[0, 6.5], [1, 7], [4, -10], [7, -66], [10, -154], [13, -173], [16, -174], [19, -169], [22, -164], [25, -160], [28, -157], [31, -155], [34, -153], [37, -153], [40, -154]]; // ángulo adelante
const C_EL_L: Keys = [[0, 27], [1, 25], [4, 41], [7, 33], [10, -9], [13, -13], [16, -11], [19, -8], [22, -6], [25, -6], [28, -5], [31, -3], [34, -3], [37, -4], [40, -6]]; // flexión
const C_EL_R: Keys = [[0, 35], [1, 31], [4, 46], [7, 73], [10, -14], [13, -8], [16, -7], [19, -9], [22, -8], [25, -7], [28, -7], [31, -7], [34, -9], [37, -8], [40, -5]];

const celebPose = (tl: number): Pose => {
  const P = {} as Pose;
  const sh = herm(C_SH, tl);
  const lean = herm(C_LEAN, tl);
  const hip = herm(C_HIP, tl), knee = herm(C_KNEE, tl), ank = herm(C_ANK, tl);
  const up = Math.min(1, Math.max(0, (-sh - 60) / 100)); // 0 con los brazos abajo, 1 con los brazos arriba
  P.hipLx = hip; P.hipRx = hip; P.kneeL = knee; P.kneeR = knee; P.ankL = ank; P.ankR = ank;
  P.shLx = -sh; P.shRx = -sh; P.elL = -herm(C_EL_L, tl); P.elR = -herm(C_EL_R, tl);
  P.shLz = 12.6 + 26 * up; P.shRz = -(12.6 + 26 * up); // los brazos se abren en V al subir
  P.spineX = lean; P.spineY = 0; P.spineZ = 3.5 * Math.sin((2 * Math.PI * tl) / 40) * up;
  P.neckX = Math.max(-11, Math.min(8, -0.6 * lean)); P.headX = -0.3 * lean; P.headY = 0;
  P.pelvisY = 0; P.pelvisZ = 0;
  return P;
};

const lerpPose = (a: Pose, b: Pose, w: number): Pose => {
  const o = {} as Pose;
  for (const k of CH) o[k] = a[k] + (b[k] - a[k]) * w;
  return o;
};

// =====================================================================================
export class ActorB1 {
  rig = buildV4();
  root = this.rig.root;
  private J = this.rig.joints;
  private sole = [new THREE.Vector3(0, -0.083, -0.065), new THREE.Vector3(0, -0.083, 0.05), new THREE.Vector3(0, -0.083, 0.155)];
  private tmp = new THREE.Vector3();
  shadow = { x: 0, z: 0 };
  visible = true;

  private applyPose(P: Pose) {
    const J = this.J;
    J.pelvis.rotation.set(0, P.pelvisY * D2R, P.pelvisZ * D2R);
    J.spine.rotation.set(P.spineX * D2R, P.spineY * D2R, P.spineZ * D2R);
    J.neck.rotation.set(P.neckX * D2R, 0, 0);
    J.head.rotation.set(P.headX * D2R, P.headY * D2R, 0);
    J.hipL.rotation.set(P.hipLx * D2R, 0, 0); J.hipR.rotation.set(P.hipRx * D2R, 0, 0);
    J.kneeL.rotation.set(P.kneeL * D2R, 0, 0); J.kneeR.rotation.set(P.kneeR * D2R, 0, 0);
    J.ankleL.rotation.set(P.ankL * D2R, 0, 0); J.ankleR.rotation.set(P.ankR * D2R, 0, 0);
    J.shoulderL.rotation.set(P.shLx * D2R, 0, P.shLz * D2R); J.shoulderR.rotation.set(P.shRx * D2R, 0, P.shRz * D2R);
    J.elbowL.rotation.set(P.elL * D2R, 0, 0); J.elbowR.rotation.set(P.elR * D2R, 0, 0);
    J.wristL.rotation.set(0, 0, 0); J.wristR.rotation.set(0, 0, 0);
  }

  /** altura mínima de la suela (ambos pies) con el root en y=0 */
  private minSole() {
    let m = Infinity;
    for (const a of [this.J.ankleL, this.J.ankleR]) for (const p of this.sole) {
      this.tmp.copy(p); a.localToWorld(this.tmp); if (this.tmp.y < m) m = this.tmp.y;
    }
    return m;
  }

  apply(f: number) {
    const r = this.root;
    if ((f >= SHOT.PANEL && f < SHOT.CELEB)) { r.visible = false; this.visible = false; return; }
    r.visible = true; this.visible = true;
    if (f < SHOT.CELEB) {
      const a = actorAt(f);
      let P: Pose, yaw: number, run = false, phi = 0;
      if (f <= CLIP_START) {
        run = true; yaw = FACE_RUN; phi = (((f - 4) / 19) % 1 + 1) % 1; P = runPose(phi);
      } else {
        yaw = FACE_KICK;
        const x = f - CLIP_START - CLIP_CONTACT; // = fotograma del clip chutar − 15
        P = kickPose(x);
        const w = sm(CLIP_START, CLIP_START + 7, f); // transición carrera -> chute
        if (w < 1) P = lerpPose(runPose((((f - 4) / 19) % 1 + 1) % 1), P, w);
      }
      r.position.set(a.x, 0, a.z); r.rotation.set(0, yaw, 0);
      this.applyPose(P);
      r.updateMatrixWorld(true);
      const ms = this.minSole();
      r.position.y = run ? Math.max(pelvisProfile(phi) - 0.86, -ms) : -ms;
      r.updateMatrixWorld(true);
      this.shadow.x = a.x; this.shadow.z = a.z;
    } else {
      const tl = f - SHOT.CELEB;
      r.position.set(CELEB.x, 0, CELEB.z); r.rotation.set(0, FACE_CELEB, 0);
      this.applyPose(celebPose(tl));
      r.updateMatrixWorld(true);
      r.position.y = -this.minSole();
      r.updateMatrixWorld(true);
      this.shadow.x = CELEB.x; this.shadow.z = CELEB.z;
    }
  }
}

export const TOTAL_F = TOTAL;
