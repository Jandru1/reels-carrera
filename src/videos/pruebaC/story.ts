// Timeline of "Prueba de estilo C" (15 s, 450 f at 30 fps): you (16, white kit) dribble across the dirt pitch at
// sunset while two scouts watch from the small stand. 4 shots: tracking side view with sun behind -> low ball-level
// tracking -> dolly-in approach to the stand (scouts point and write) -> tracking close-up of the runner.
export const FPS = 30;
export const TOTAL = 450;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return pts[pts.length - 1][1];
};

// ---------------- the runner ----------------
export const SU = 0.00216; // metres per design unit at card scale 1
export const BOY = { z: 4.0, x0: 15.5, v: 3.6, scale: 1.22, S: 380, ahead: 0.64 };
export const boyX = (t: number) => BOY.x0 - BOY.v * t;
/** distance covered per run cycle (foot stance covers S/2 over 30 % of the cycle) */
export const RUN_D = (BOY.S / 2 / 0.3) * SU * BOY.scale;
export const runPhase = (t: number) => { const p = (BOY.v * t) / RUN_D; return p - Math.floor(p); };
export const BALL_R = 0.115;
export const ballAt = (t: number): V3 => [boyX(t) - BOY.ahead - 0.05 * Math.sin(2 * Math.PI * runPhase(t)), BALL_R + 0.012 * Math.abs(Math.sin(2 * Math.PI * runPhase(t))), BOY.z];
/** ball rolling: it touches the ground each cycle (angular speed from the ground speed) */
export const ballRoll = (t: number) => (BOY.v * t) / BALL_R;

// ---------------- the stand and the scouts ----------------
export const STAND = { x0: -13, x1: 13, z0: 25.5, rows: 4, stepD: 1.25, stepH: 0.52 };
export const SCOUTS = [
  { x: -0.62, y: 0.52 * 2 - 0.2, z: STAND.z0 + STAND.stepD * 1 - 0.07 }, // notebook
  { x: 0.62, y: 0.52 * 2 - 0.2, z: STAND.z0 + STAND.stepD * 1 - 0.07 }, // pointing
] as const;
export const SCOUT_HEAD: V3 = [0.0, 2.02, SCOUTS[0].z + 0.1];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 120, light: "golden", sunAz: -9, sunEl: 15 },
  { id: 2, a: 120, b: 240, light: "golden", sunAz: 8, sunEl: 15 },
  { id: 3, a: 240, b: 360, light: "golden", sunAz: 152, sunEl: 26 },
  { id: 4, a: 360, b: TOTAL, light: "golden", sunAz: -12, sunEl: 14 },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** soft dissolve into the stand shot (frames around the cut) so the jump from the low ball shot to the stand is not abrupt */
export const XFADE: Record<number, number> = { 240: 8 };
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const T = (f: number) => f / FPS;
/** holds creep: push-in rate per frame since f0 */
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number): { pos: V3; look: V3 } => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look,
});

export const camAt = (id: number, f: number): Cam => {
  const t = T(f), s = SHOTS[id - 1];
  if (id === 1) {
    // tracking side view: camera rides with the runner, slightly ahead; glides closer while the sun sits behind him
    const u = glide((f - s.a) / (s.b - s.a));
    const bx = boyX(t);
    const pos: V3 = [bx - 1.2 - 0.5 * u, 1.05 + 0.15 * u, BOY.z - lerp(8.4, 5.6, u)];
    const look: V3 = [bx - 0.2 - 0.15 * u, 1.0, BOY.z];
    return { ...dolly(pos, look, pushK(f, s.a, 0.0012)), fov: lerp(37, 33, u), roll: -0.05 + 0.02 * u };
  }
  if (id === 2) {
    // low tracking at grass/ball level, gliding backwards ahead of him; focus on the ball
    const u = glide((f - s.a) / (s.b - s.a));
    const bx = boyX(t);
    const pos: V3 = [bx - 0.75 - 0.45 * u, 0.42 + 0.1 * u, BOY.z - lerp(4.6, 3.5, u)];
    const look: V3 = [bx - 0.42, 0.52, BOY.z];
    return { ...dolly(pos, look, pushK(f, s.a, 0.0012)), fov: lerp(36, 40, u), roll: 0.045 - 0.03 * u };
  }
  if (id === 3) {
    // approach to the stand: slow creep, then a long dolly-in toward the two scouts, ending in a medium close shot
    const u = glide((f - s.a - 10) / (s.b - s.a - 18));
    const pos: V3 = [lerp(4.6, 0.05, u), lerp(1.8, 2.5, u), lerp(8.6, 18.5, u)];
    const look: V3 = [lerp(0.7, 0.0, u), lerp(1.95, 1.92, u), 27.8];
    return { ...dolly(pos, look, pushK(f, s.a, 0.001)), fov: lerp(40, 25, u), roll: 0.02 - 0.04 * u };
  }
  // 4: tracking close-up of the runner: tight on his face and shoulders, sun flaring behind
  const u = glide((f - s.a) / (s.b - s.a));
  const bx = boyX(t);
  const pos: V3 = [bx - 0.95 - 0.3 * u, 1.32 + 0.05 * u, BOY.z - lerp(4.3, 3.6, u)];
  const look: V3 = [bx + 0.02, 1.2, BOY.z];
  return { ...dolly(pos, look, pushK(f, s.a, 0.0015)), fov: lerp(32, 30, u), roll: 0.04 };
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const boyHead = (f: number): V3 => [boyX(T(f)) + 0.12, 1.22, BOY.z];
const boyBall = (f: number): V3 => ballAt(T(f));
export const DOF: Dof[] = [
  { f: 0, cInf: 4, focus: boyHead }, // shot 1: mild separation, runner sharp
  { f: 120, cInf: 15, focus: boyBall }, // shot 2: shallow, focus on the ball at his feet
  { f: 240, cInf: 10, focus: () => SCOUT_HEAD }, // shot 3: stand sharp, village soft
  { f: 300, dur: 50, cInf: 13, focus: () => SCOUT_HEAD },
  { f: 360, cInf: 14, focus: boyHead }, // shot 4: close-up, sky and stand melted
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- scout acting (absolute frames) ----------------
export type ActA = { expr: "neutral" | "stern" | "grin" | "laugh" | "shock" | "whistle" | "relief_open" | "smile_closed"; look: number; notebook: number; write: number; headTilt: number };
export type ActB = { expr: ActA["expr"]; look: number; point: number; headTilt: number };
/** A = notebook scout (left): notebook up, starts scribbling at 296, lifts his head amazed at 326, back to writing at 342 */
export const actA = (f: number): ActA => {
  const notebook = lin([[240, 0.72], [262, 0.9], [300, 0.9], [326, 0.62], [342, 0.9], [360, 0.9]], f);
  const writeK = lin([[294, 0], [300, 1], [322, 1], [328, 0.15], [340, 0.15], [346, 1], [360, 1]], f);
  // pen sweeps as a quick zigzag while writing
  const sweep = 0.5 + 0.42 * Math.sin((f - 296) * 0.62) * (0.6 + 0.4 * Math.sin((f - 296) * 0.21));
  const write = lerp(0.5, sweep, writeK);
  let expr: ActA["expr"] = "neutral", look = 0.65, headTilt = lin([[240, -3], [290, 1], [300, 7], [322, 7], [328, -4], [340, -4], [348, 6], [360, 6]], f);
  if (f < 262) { expr = "neutral"; look = 0.75; }
  else if (f < 296) { expr = f > 282 ? "grin" : "neutral"; look = 0.7; }
  else if (f < 322) { expr = "smile_closed"; look = 0.0; } // looking down at the page
  else if (f < 330) { expr = "shock"; look = 0.85; headTilt = -5; } // looks up, eyebrows up
  else if (f < 342) { expr = "grin"; look = -0.5; } // turns to his partner
  else { expr = "smile_closed"; look = 0.0; }
  return { expr, look, notebook, write, headTilt };
};
/** B = pointing scout (right): points at the runner 250-294 with little jabs, then turns to A talking, grins */
export const actB = (f: number): ActB => {
  const point = lin([[240, 0.15], [248, 0.15], [258, 1], [290, 1], [304, 0.22], [336, 0.22], [342, 0.42], [360, 0.38]], f)
    + (f > 258 && f < 290 ? 0.06 * Math.sin((f - 258) * 0.75) : 0);
  let expr: ActB["expr"] = "neutral", look = 0.8, headTilt = 0;
  if (f < 250) { expr = "neutral"; look = 0.85; headTilt = -3; }
  else if (f < 294) { expr = f > 276 ? "grin" : "stern"; look = 0.95; headTilt = 5 + 1.5 * Math.sin(f * 0.5); }
  else if (f < 322) { expr = "grin"; look = -0.85; headTilt = -4 + 2 * Math.sin((f - 294) * 0.6); } // talking to A
  else if (f < 334) { expr = "laugh"; look = -0.8; headTilt = -6 + 2.5 * Math.sin((f - 294) * 0.8); }
  else { expr = "grin"; look = 0.85; headTilt = 2; } // back to the field, satisfied
  return { expr, look, point: clamp01(point) + (point > 0.3 ? 0 : 0), headTilt };
};

/** runner expression by shot: determined grin while running, wide grin in the close-up */
export const boyExpr = (f: number): "grin" | "laugh" | "stern" | "smile_closed" => {
  if (f < 120) return "grin";
  if (240 && f >= 120 && f < 240) return "stern";
  return f > 395 ? "laugh" : "grin";
};
