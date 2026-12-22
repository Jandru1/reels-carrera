// Timeline of "SimFinal" v2 (15 s, 450 f at 30 fps): final night at a packed stadium. You (16, blaugrana stripes, blond)
// defend against your brother (21, all white with gold trim). 6 shots, all with the athletic v3 front rig:
//   1 (0-66)     HOOK: close-up of your brother's face looking straight at you (smirk growing into a grin), packed stand blurred behind
//   2 (66-126)   short aerial crane over the packed bowl down to the centre circle where the two face off
//   3 (126-234)  lateral duel from the touchline side: he comes in from the right with the ball, feints right, you bite and
//                slide, he chops the ball left and bursts past you (you end on the turf)
//   4 (234-270)  camera retreating in front of him: he drives at the lens, plants and strikes; the ball rockets past the camera
//   5 (270-348)  from beside the goal, pitch side (no net in front of the lens): the ball flies into the far top corner, keeper beaten
//   6 (348-450)  he celebrates with his fist up while you pick yourself up off the turf behind him
export const FPS = 30;
export const TOTAL = 450;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** piecewise smooth table lookup */
export const tbl = (table: [number, number][], f: number) => {
  if (f <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) if (f <= table[i][0]) { const [x0, y0] = table[i - 1], [x1, y1] = table[i]; return lerp(y0, y1, smooth((f - x0) / (x1 - x0))); }
  return table[table.length - 1][1];
};

export const BALL_R = 0.115;
export const GOAL = { x: 50, hw: 3.66, hh: 2.44, depth: 1.7 };
export const SU = 0.00216; // metres per design unit at card scale 1
/** metres covered by one run cycle of the v2 rig (one footfall per half cycle) */
export const runCycleDist = (scale: number) => 1.45 * scale;

// ---------------- character scales / places ----------------
export const SC = { bro: 1.08, you: 1.04, gk: 1.08 };

// shot 1: the hook close-up
export const P1 = { bx: 0, bz: 4.0, ball: [0.62, BALL_R, 3.5] as V3 };

// shot 2: aerial -> centre circle
export const P2 = { bro: [1.05, -0.1] as [number, number], you: [-1.2, 0.35] as [number, number] };

// shot 3: the lateral duel
export const P3 = { youX0: 26.15, youZ: 0.55, broZ: -0.65, broIn: 29.4, broStand: 27.45, broEnd: 23.8 };
export const broX3 = (f: number) => {
  if (f <= 156) return lerp(P3.broIn, P3.broStand, smooth((f - 126) / 30));
  if (f <= 184) return P3.broStand;
  const u = clamp01((f - 184) / 46);
  return lerp(P3.broStand, P3.broEnd, 1 - Math.pow(1 - u, 1.7));
};
export const youX3 = (f: number) => tbl([[126, P3.youX0], [156, P3.youX0], [172, 26.3], [180, 26.32], [234, 26.32]], f);
export const broTilt3 = (f: number) => tbl([[126, 3], [150, 0], [158, 4], [164, 14], [172, 11], [177, 4], [183, -14], [190, -8], [200, 5], [212, 3], [234, 1]], f);
export const broPhase3 = (f: number) => (f <= 156 ? (f - 126) / 15 : f <= 186 ? 0 : (broX3(f) - P3.broStand) / runCycleDist(SC.bro));
export const ball3 = (f: number): V3 => {
  let x: number, z = P3.broZ + 0.12;
  if (f < 156) x = broX3(f) - 0.52 + 0.05 * Math.sin(f * 0.42);
  else if (f < 174) { const u = smooth((f - 156) / 10); x = lerp(P3.broStand - 0.52, 27.72, u); z = lerp(P3.broZ + 0.12, P3.broZ + 0.3, u); }
  else if (f < 190) { const u = smooth((f - 174) / 11); x = lerp(27.72, 26.1, u); z = lerp(P3.broZ + 0.3, P3.broZ + 0.1, u); }
  else x = broX3(f) - 0.6 + 0.04 * Math.sin(f * 0.5);
  const hop = f > 156 && f <= 190 ? 0.05 * Math.abs(Math.sin(((f - 156) / 34) * Math.PI * 2)) : 0.012 * Math.abs(Math.sin(f * 0.24));
  return [x, BALL_R + hop, z];
};

// shot 4: the drive at the lens and the strike
export const P4 = { z: -6.0, x0: 38.1, x1: 40.0, kickF: 249, strikeF: 256 };
export const broX4 = (f: number) => lerp(P4.x0, P4.x1, smooth((f - 234) / 24));
export const broPhase4 = (f: number) => (broX4(f) - P4.x0) / runCycleDist(SC.bro);
export const kickPose = (f: number) => clamp01((f - P4.kickF) / 8);
const STRIKE: V3 = [40.8, BALL_R, -5.2];
const T_GOAL = (290 - P4.strikeF) / FPS; // flight time from the strike to the net
const VX = (50.2 - STRIKE[0]) / T_GOAL, VZ = (1.85 - STRIKE[2]) / T_GOAL, VY = (1.95 - STRIKE[1] + 2.3 * T_GOAL * T_GOAL) / T_GOAL;
export const ball4 = (f: number): V3 => {
  if (f <= P4.kickF) return [broX4(f) + 0.9 + 0.05 * Math.sin(f * 0.42), BALL_R + 0.012 * Math.abs(Math.sin(f * 0.24)), P4.z + 0.15];
  if (f <= P4.strikeF) { const u = smooth((f - P4.kickF) / (P4.strikeF - P4.kickF)); return [lerp(broX4(f) + 0.9, STRIKE[0], u), BALL_R, lerp(P4.z + 0.15, STRIKE[2], u)]; }
  const t = (f - P4.strikeF) / FPS;
  return [STRIKE[0] + VX * t, STRIKE[1] + VY * t - 2.3 * t * t, STRIKE[2] + VZ * t];
};
/** ball in the net (shots 5 and 6): hits the top corner at f = 290, muffled by the netting and drops */
export const ballNet = (f: number): V3 => {
  const s = f - 290;
  if (s <= 0) return ball4(f);
  const x = 50.2 + 1.22 * (1 - Math.exp(-s / 4.5)), z = 1.85 + 0.06 * (1 - Math.exp(-s / 6));
  const y = s < 22 ? 1.95 - 1.84 * (s / 22) * (s / 22) : BALL_R + 0.07 * Math.abs(Math.sin((s - 22) * 0.55)) * Math.exp(-(s - 22) / 9);
  return [x, Math.max(BALL_R, y), z];
};

// shot 6: the celebration
export const P6 = { broZ: 5.6, youX: 44.9, youZ: 3.9 };
export const broX6 = (f: number) => 46.6 + 0.010 * (f - 352);

/** ball in the world for any frame */
export const ballAt = (f: number): V3 => {
  if (f < 66) return P1.ball;
  if (f < 126) return [0, BALL_R, 0];
  if (f < 234) return ball3(f);
  if (f < 270) return ball4(f);
  return ballNet(f);
};
/** ball spin */
export const ballRot = (f: number): [number, number, number] => {
  if (f < 126) return [0, 0.2, 0];
  if (f < 234) return [0, 0.2, -(f - 126) * (f < 186 ? 0.25 : 0.62)];
  if (f < P4.strikeF) return [0, 0.2, -(f - 234) * 0.55];
  if (f < 290) return [(f - P4.strikeF) * 0.8, (f - P4.strikeF) * 0.25, 0];
  return [0.4, 0.2 + (f - 290) * 0.03, 1.2];
};

// ---------------- shots ----------------
export type Light = "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 66, light: "night", sunAz: 16, sunEl: 38 },
  { id: 2, a: 66, b: 126, light: "night", sunAz: 12, sunEl: 46 },
  { id: 3, a: 126, b: 234, light: "night", sunAz: 24, sunEl: 50 },
  { id: 4, a: 234, b: 274, light: "night", sunAz: 30, sunEl: 50 },
  { id: 5, a: 274, b: 352, light: "night", sunAz: 8, sunEl: 46 },
  { id: 6, a: 352, b: TOTAL, light: "night", sunAz: 20, sunEl: 48 },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** hard cuts everywhere (a broadcast-style final) */
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
/** holds creep: push-in rate per frame since f0 */
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number): { pos: V3; look: V3 } => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look,
});

export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1];
  if (id === 1) {
    // HOOK: close-up on your brother's face, slow push-in
    const u = glide((f - s.a) / (s.b - s.a));
    const pos: V3 = [lerp(0.12, 0.05, u), lerp(1.74, 1.71, u), lerp(5.62, 5.34, u)];
    const look: V3 = [0.0, 1.685, P1.bz];
    return { ...dolly(pos, look, pushK(f, s.a, 0.0006)), fov: lerp(30, 27, u), roll: lerp(-0.03, 0.02, u) };
  }
  if (id === 2) {
    // short aerial crane from the south-west corner down toward the centre circle
    const u = glide((f - s.a) / (s.b - s.a));
    const pos: V3 = [lerp(-20, 1.6, u), lerp(30, 11.5, u), lerp(42, 31.5, u)];
    const look: V3 = [lerp(8, 3.5, u), lerp(-4, 1.3, u), lerp(-30, -1.5, u)];
    return { ...dolly(pos, look, pushK(f, s.a, 0.0008)), fov: lerp(54, 44, u), roll: lerp(0.05, 0.015, u) };
  }
  if (id === 3) {
    // lateral duel, camera low on the touchline side: he comes from the right, feints, you slide, he bursts past going left
    const u = glide((f - s.a) / (s.b - s.a));
    const lx = tbl([[126, 27.5], [150, 27.3], [160, 27.15], [174, 27.05], [186, 26.9], [196, 26.45], [206, 25.7], [218, 24.72], [234, 24.1]], f);
    const pos: V3 = [lx - lerp(0.25, 0.6, smooth((f - 186) / 44)), lerp(1.16, 1.1, u), lerp(8.2, 8.5, u)];
    const look: V3 = [lx, 1.0, -0.35];
    return { ...dolly(pos, look, pushK(f, s.a, 0.0006)), fov: lerp(42, 40, u), roll: lerp(-0.02, 0.03, smooth((f - 180) / 30)) };
  }
  if (id === 4) {
    // camera retreating in front of the runner, drifting onto the line of the shot; he plants and strikes, the ball rockets past the lens
    const u = glide((f - s.a) / (s.b - s.a));
    const bx = broX4(Math.min(f, P4.kickF));
    const pos: V3 = [bx + lerp(5.6, 5.1, u), lerp(1.3, 1.0, u), P4.z + lerp(0.7, 4.0, u)];
    const look: V3 = [bx + 0.2, lerp(1.05, 1.12, u), P4.z];
    return { ...dolly(pos, look, pushK(f, s.a, 0.0009)), fov: lerp(42, 36, u), roll: -0.02 + 0.03 * u };
  }
  if (id === 5) {
    // from the side of the goal, out on the pitch (net only behind the goal line, never in front of the lens): ball into the far top corner
    const u = glide((f - s.a) / (s.b - s.a));
    const pos: V3 = [lerp(42.8, 43.1, u), lerp(1.5, 1.44, u), lerp(-5.0, -4.3, u)];
    const look: V3 = [50.05, 1.42, 1.3];
    return { ...dolly(pos, look, pushK(f, s.a, 0.001)), fov: lerp(44, 41, u), roll: 0.03 };
  }
  // 6: celebration, camera backing away in front of him; you are getting up behind him
  const u = glide((f - s.a) / (s.b - s.a));
  const pos: V3 = [lerp(51.0, 50.55, u), lerp(1.52, 1.42, u), lerp(8.3, 8.9, u)];
  const look: V3 = [broX6(f) + 0.05, 1.28, P6.broZ];
  return { ...dolly(pos, look, pushK(f, s.a, 0.0014)), fov: lerp(38, 36, u), roll: lerp(0.04, 0.02, u) };
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const broHead1 = (): V3 => [0.0, 1.72, P1.bz];
const broHead3 = (f: number): V3 => [broX3(f) + 0.05, 1.35, P3.broZ];
const broHead4 = (f: number): V3 => [broX4(f) + 0.05, 1.35, P4.z];
const broHead6 = (f: number): V3 => [broX6(f) + 0.05, 1.35, P6.broZ];
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: broHead1 }, // hook: eyes sharp, crowd melted
  { f: 66, cInf: 2.5, focus: () => [4, 1.0, 4] }, // aerial: deep focus
  { f: 126, cInf: 6, focus: broHead3 }, // lateral duel: both sharp, stands soft
  { f: 234, cInf: 6, focus: broHead4 }, // drive
  { f: 274, cInf: 6, focus: (f) => (f < 290 ? ballAt(f) : ballNet(f)) }, // rack on the ball into the net
  { f: 352, cInf: 8, focus: broHead6 }, // celebration, crowd soft
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
