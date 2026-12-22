// Timeline of "Prueba de estilo C — motion comic 2.5D" (15 s, 450 f at 30 fps).
// Illustrations generated with AI (novel-graphic style) placed as flat layers at different depths inside three.js:
// real perspective parallax when the camera travels / dollies, plus floating dust at 3 depths and sunset light.
export const FPS = 30;
export const TOTAL = 450;
export const FOV = 32;
const TAN = Math.tan((FOV * Math.PI) / 360);
/** visible height / width (world units) of the frame at depth d in front of the camera */
export const visH = (d: number) => 2 * d * TAN;
export const visW = (d: number) => (visH(d) * 9) / 16;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** smootherstep 0..1 */
export const smooth = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));

export const SHOT = {
  hook: [0, 60],        // 0.0-2.0 s  close-up of your face, slow push-in
  field: [60, 195],     // 2.0-6.5 s  wide shot, lateral travelling, running cutout crosses the pitch
  stand: [195, 285],    // 6.5-9.5 s  dolly-in to the scouts, scout 2 snaps to the pointing pose at f=237
  pan1: [285, 317],     // 9.5-10.57s impact panel: dribble past the defender
  pan2: [317, 349],     // 10.57-11.63s impact panel: shot at goal
  goal: [349, 399],     // 11.63-13.3 s kicker cutout + ball flies into the net
  close: [399, 450],    // 13.3-15.0 s cut to the stand: scout 1 writing in his notebook
} as const;
export type ShotName = keyof typeof SHOT;
export const shotAt = (f: number): ShotName => {
  for (const k of Object.keys(SHOT) as ShotName[]) if (f >= SHOT[k][0] && f < SHOT[k][1]) return k;
  return "close";
};

/** 2-frame white impact flash on entry and exit of each panel: pan1 in 285-286, boundary pan1->pan2 315-316
 *  (the same 2-frame flash closes panel 1 and opens panel 2), pan2 out 347-348. Never more than 2 white frames in a row. */
export const flashAt = (f: number) =>
  f === 285 || f === 286 || f === 315 || f === 316 || f === 347 || f === 348;

/** event frames (must match scripts/sfx_C.py) */
export const EV = {
  hitPan1In: 285, hitMid: 315, hitPan2Out: 347,
  kick: 357, net: 383, pose: 237,
} as const;
export const POSE_F = SHOT.stand[0] + 42; // 237: scout 2 switches to the pointing pose
