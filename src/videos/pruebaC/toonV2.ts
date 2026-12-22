// Character style v2 ("cuerpo" upgrade of the cartoon-3d-short cast, for the Modo Carrera project):
// same thick plum ink outline, but figures are ~4.5 heads tall (was 3.5), limbs are tapered volumes with hands and
// feet (not sticks with dots), clothes have real shapes (football kit: jersey with collar/cuffs, shorts, long socks,
// boots; street clothes: jackets, coats, jeans, caps), hair is modern and coloured (blond quiff for you), and the
// eyes have shape (white sclera + coloured iris + pupil + lid line) instead of ink dots.
// Design canvas 600 x 1000, soles at y = 975, figure centred on x = 300. Light from the upper left.
import { Pen, headBlob, blobPts, thickAngle, INK, mul, shade, mix } from "./toon";

type P2 = [number, number];
type C3 = [number, number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const LIGHT = rad(-128); // canvas angle the key light comes FROM (upper left)
const SH_SKIN: C3 = [0.93, 0.82, 0.8];
const SH_CLOTH: C3 = [0.7, 0.7, 0.8];
const WHITE = "#fffdf8";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp2 = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** signed area (positive = clockwise on screen, y down) */
const area = (pts: P2[]) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const cw = (pts: P2[]) => (area(pts) < 0 ? [...pts].reverse() : pts);

/** closed Catmull-Rom through the control points -> smooth contour */
const smoothClosed = (c: P2[], seg = 8): P2[] => {
  const n = c.length, out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = c[(i + n - 1) % n], p1 = c[i], p2 = c[(i + 1) % n], p3 = c[(i + 2) % n];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
};
/** open Catmull-Rom polyline */
const smoothOpen = (c: P2[], seg = 8): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < c.length - 1; i++) {
    const p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(c.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(c[c.length - 1]);
  return out;
};
const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 40): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

/** tapered limb with round caps along a (smoothed) centreline and per-knot radii; clockwise on screen */
const tubePts = (center: P2[], radii: number[], seg = 8): P2[] => {
  const c = center.length > 2 ? smoothOpen(center, seg) : center;
  const m = c.length, rr: number[] = [];
  for (let i = 0; i < m; i++) {
    const u = (i / (m - 1)) * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(u));
    rr.push(lerp(radii[k], radii[k + 1], u - k));
  }
  const nrm = (i: number): [P2, P2] => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(m - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [[-dy / l, dx / l], [dx / l, dy / l]]; // [left normal, tangent]
  };
  const out: P2[] = [];
  for (let i = 0; i < m; i++) { const [n] = nrm(i); out.push([c[i][0] - n[0] * rr[i], c[i][1] - n[1] * rr[i]]); } // right side, forward
  { const [n, t] = nrm(m - 1), r = rr[m - 1]; for (let k = 1; k < 7; k++) { const th = (Math.PI * k) / 7; out.push([c[m - 1][0] + r * (-n[0] * Math.cos(th) + t[0] * Math.sin(th)), c[m - 1][1] + r * (-n[1] * Math.cos(th) + t[1] * Math.sin(th))]); } }
  for (let i = m - 1; i >= 0; i--) { const [n] = nrm(i); out.push([c[i][0] + n[0] * rr[i], c[i][1] + n[1] * rr[i]]); } // left side, backward
  { const [n, t] = nrm(0), r = rr[0]; for (let k = 1; k < 7; k++) { const th = (Math.PI * k) / 7; out.push([c[0][0] + r * (n[0] * Math.cos(th) - t[0] * Math.sin(th)), c[0][1] + r * (n[1] * Math.cos(th) - t[1] * Math.sin(th))]); } }
  return cw(out);
};

/** filled + thick-thin ink ring */
const shape = (p: Pen, pts: P2[], lit: string, sh: string | null, ow: number, thick: number, flat = 0.25) => {
  const q = cw(pts);
  if (sh) p.gradFill(q, lit, sh, LIGHT, flat); else { p.path(q, true); p.g.fillStyle = lit; p.g.fill(); }
  p.inkRing(q, ow, thick);
  return q;
};
/** limb: tapered tube with two-tone cloth/skin shading and thick-thin ink */
const limb = (p: Pen, center: P2[], radii: number[], col: string, ow: number, thick: number, shMul: C3 = SH_CLOTH) =>
  shape(p, tubePts(center, radii), col, mul(col, shMul), ow, thick);
/** band clipped inside a shape (cuffs, stripes, hems) with round ends */
const bandIn = (p: Pen, clip: P2[], line: P2[], col: string, w: number, inkRim = 0) => {
  const g = p.g;
  g.save(); p.path(cw(clip), true); g.clip();
  g.lineCap = "round"; g.lineJoin = "round";
  if (inkRim) { p.path(line, false); g.strokeStyle = INK; g.lineWidth = w + 2 * inkRim; g.stroke(); }
  p.path(line, false); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  g.restore();
};

// ---------------- hands & eyes ----------------
/** simple mitten hand: rounded palm+fingers as one shape with a thumb on the body side (no ball, no detached fingers).
 *  ang = direction the fingers point (rad), (x, y) = palm centre */
const hand = (p: Pen, x: number, y: number, r: number, ang: number, skin: string, ow: number, thick: number, side: number) => {
  const deg = (ang * 180) / Math.PI;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  // local (lx = across, +lx = screen right when fingers point down; ly = along the fingers)
  const W2 = (lx: number, ly: number): P2 => [x + ly * ca + lx * sa, y + ly * sa - lx * ca];
  // thumb on the body side, tucked against the palm
  const tc = W2(-side * r * 0.82, -r * 0.25);
  shape(p, ellPts(tc[0], tc[1], r * 0.36, r * 0.66, 0, 360, deg - side * 32, 20), skin, mul(skin, SH_SKIN), ow * 0.85, thick);
  // mitten: wrist (narrow) -> plump palm -> rounded finger end (flatter shading so it reads as a volume, not a ball)
  const local: P2[] = [[-0.64, -1.05], [0.64, -1.05], [0.9, -0.18], [0.93, 0.62], [0.74, 1.16], [0.14, 1.42], [-0.52, 1.34], [-0.9, 0.8], [-0.9, -0.12]].map(([lx, ly]) => W2(lx * r, ly * r));
  shape(p, smoothClosed(local, 6), skin, mul(skin, SH_SKIN), ow, thick, 0.4);
  // two short finger lines near the tip + a tiny knuckle crease
  for (const k of [-0.28, 0.28]) p.stroke([W2(k * r, 0.86 * r), W2(k * r * 0.92, 1.34 * r)], r * 0.085, mul(skin, [0.62, 0.5, 0.5]));
  p.stroke([W2(-side * r * 0.45, 0.2 * r), W2(-side * r * 0.1, 0.42 * r)], r * 0.07, mul(skin, [0.66, 0.54, 0.54]));
};

export type EyeSpec = { iris: string; lid?: "open" | "happy" | "smirk"; look?: number };
/** shaped eye: white sclera (almond), coloured iris + dark pupil + catchlight, thick upper lid line. u = 1 % of head width */
const eyeV2 = (p: Pen, x: number, y: number, u: number, side: number, spec: EyeSpec, lidK: number) => {
  const g = p.g, rx = 10.4 * u, ry = 11 * u, lw = 3.3 * u;
  if (spec.lid === "happy" || lidK >= 0.9) { // closed happy arc
    p.arc(x, y + 4 * u, 10.5 * u, 7.5 * u, 200, 340, lw + 0.6 * u);
    return;
  }
  const open = lidK > 0 ? 1 - 0.55 * lidK : 1;
  // sclera: almond (pointed outer corner)
  const s: P2[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * 2 * i) / 36, ex = Math.cos(a) * rx * (side > 0 ? 1.04 : 1.04), ey = Math.sin(a) * ry * open;
    const pinch = 1 - 0.16 * Math.abs(Math.cos(a)) ** 3 * (side < 0 ? 1 : 1);
    s.push([x + ex * pinch * (side < 0 ? 1 : 1), y + ey * 0.96 - u]);
  }
  // almost level eye line (only a tiny lift of the outer corner)
  const tilt = rad(-side * 2);
  const rotS = s.map(([px, py]): P2 => [x + (px - x) * Math.cos(tilt) - (py - y) * Math.sin(tilt), y + (px - x) * Math.sin(tilt) + (py - y) * Math.cos(tilt)]);
  g.save();
  p.path(cw(rotS), true); g.fillStyle = WHITE; g.fill(); g.clip();
  // iris (clipped by the sclera), pupil, catchlight
  const lx = x + (spec.look ?? 0) * 2.6 * u - side * 0.6 * u, ly = y - 0.4 * u;
  const ir = 6.8 * u;
  const ig = g.createRadialGradient(lx - ir * 0.3, ly - ir * 0.3, ir * 0.1, lx, ly, ir);
  ig.addColorStop(0, mix(spec.iris, "#ffffff", 0.25)); ig.addColorStop(0.65, spec.iris); ig.addColorStop(1, shade(spec.iris, 0.62));
  g.fillStyle = ig; g.beginPath(); g.arc(lx, ly, ir, 0, Math.PI * 2); g.fill();
  g.strokeStyle = INK; g.lineWidth = 1.7 * u; g.stroke();
  g.fillStyle = "#1a1420"; g.beginPath(); g.arc(lx, ly, 3.1 * u, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(lx - 2.6 * u, ly - 2.9 * u, 1.9 * u, 0, Math.PI * 2); g.fill();
  // upper lid shadow on the sclera
  const sg = g.createLinearGradient(0, y - ry, 0, y - ry * 0.15);
  sg.addColorStop(0, "rgba(60,36,60,0.42)"); sg.addColorStop(1, "rgba(60,36,60,0)");
  g.fillStyle = sg; g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 1.2);
  g.restore();
  // outline: thinner lower, thick upper lid line that overshoots the outer corner a little
  p.path(cw(rotS), true); g.strokeStyle = "rgba(36,23,38,0.82)"; g.lineWidth = 1.6 * u; g.lineJoin = "round"; g.stroke();
  const lidPts: P2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = rad(198 + (144 * i) / 14), px = x + Math.cos(a) * rx * 1.06 - side * 0.5 * u, py = y + Math.sin(a) * ry * 0.98 * open - u * 1.2;
    lidPts.push([x + (px - x) * Math.cos(tilt) - (py - y) * Math.sin(tilt), y + (px - x) * Math.sin(tilt) + (py - y) * Math.cos(tilt)]);
  }
  p.stroke(lidPts, lw + 0.4 * u);
};

// ---------------- figure spec ----------------
export type HairStyle = "crop" | "quiff" | "tousled" | "part" | "cap";
export type OutfitV2 =
  | { kind: "hoodie"; hoodie: string; rib: string; tee: string; pants: string; shoes: string; sole: string; cord: string }
  | { kind: "kit"; shirt: string; trim: string; shorts: string; shortsTrim: string; socks: string; socksTrim: string; boots: string; sole: string; number?: string }
  | { kind: "bomber"; jacket: string; rib: string; tee: string; jeans: string; shoes: string; sole: string; stripe?: string }
  | { kind: "jacket"; coat: string; pants: string; shoes: string; sole: string; shirt: string; shirtTrim: string; inner: string }
  | { kind: "coat"; coat: string; lapel: string; scarf: string; scarfStripe: string; buttons: string; pants: string; shoes: string; sole: string }
  | { kind: "blazer"; blazer: string; shirt: string; tee: string; pants: string; shoes: string; sole: string };

export type FigureSpec = {
  build: "teen" | "athletic" | "adult" | "stout";
  skin: string;
  hair: HairStyle;
  hairCol: string; hairShade: string; hairLit: string;
  iris: string;
  expr: "grin" | "confident" | "smirk" | "calm" | "stern";
  moustache?: string;
  stubble?: boolean;
  /** jaw exponent of the head blob (bigger = squarer, more marked jaw); default 2.58 */
  jaw?: number;
  outfit: OutfitV2;
  /** notebook in the right hand and pen in the raised left hand */
  notebook?: boolean;
  /** right arm extended sideways pointing (screen right) instead of hanging */
  pointArm?: boolean;
};

// Male proportions in half-widths (design units; head half-width = 81): rounded deltoids wider than chest,
// chest tapering to the waist, hips narrower than the shoulders. Keeps the cartoon head but a believable body under it.
const BUILDS: Record<FigureSpec["build"], { sh: number; chest: number; waist: number; hip: number; torso: number; leg: number; arm: number }> = {
  teen: { sh: 134, chest: 128, waist: 94, hip: 102, torso: 188, leg: 1.05, arm: 1.04 }, // 16 y: lean, shoulders still forming
  athletic: { sh: 166, chest: 154, waist: 104, hip: 108, torso: 200, leg: 1.06, arm: 1.08 }, // 21 y: taller, broader V shape, narrow hips
  adult: { sh: 148, chest: 140, waist: 112, hip: 118, torso: 188, leg: 1.035, arm: 1.04 },
  stout: { sh: 156, chest: 148, waist: 130, hip: 136, torso: 184, leg: 0.97, arm: 1.04 },
};

const EYE_BLUE = "#4f74c4"; // both brothers share the same blue eyes and nose (same family look)

export const FIG = {
  you: {
    build: "teen", skin: "#f8d5b0", hair: "crop", hairCol: "#e6bf62", hairShade: "#a97a36", hairLit: "#f6da92", iris: EYE_BLUE, expr: "confident",
    outfit: { kind: "hoodie", hoodie: "#3f6650", rib: "#2f5040", tee: "#f1ece0", pants: "#3b4250", shoes: "#f1eee6", sole: "#c2bcae", cord: "#f1ece0" },
  } as FigureSpec,
  brother: {
    build: "athletic", skin: "#f3cba2", hair: "tousled", hairCol: "#3a2a22", hairShade: "#1f1614", hairLit: "#6a4e3c", iris: EYE_BLUE, expr: "confident", stubble: true, jaw: 3.0,
    outfit: { kind: "bomber", jacket: "#2c3c5e", rib: "#1c2740", tee: "#f3efe4", jeans: "#3f5a80", shoes: "#f1eee6", sole: "#c9c2b4", stripe: "#e8c45a" },
  } as FigureSpec,
  scoutNote: {
    build: "adult", skin: "#e9bf98", hair: "part", hairCol: "#b3aea6", hairShade: "#77726e", hairLit: "#dedad2", iris: "#5a6a4a", expr: "calm", moustache: "#9a958e", notebook: true,
    outfit: { kind: "jacket", coat: "#77743f", pants: "#4a4a54", shoes: "#5a3a26", sole: "#2e211a", shirt: "#9fb4c8", shirtTrim: "#e8e2d4", inner: "#c9b37a" },
  } as FigureSpec,
  scoutPoint: {
    pointArm: true, build: "stout", skin: "#f0c7a2", hair: "cap", hairCol: "#8e8a86", hairShade: "#5c5856", hairLit: "#c9c5bf", iris: "#4a5a72", expr: "stern", moustache: "#7a7672",
    outfit: { kind: "coat", coat: "#2f3f60", lapel: "#3c4e74", scarf: "#9a3b32", scarfStripe: "#eadfc2", buttons: "#d9b05a", pants: "#3a3d48", shoes: "#6a3f28", sole: "#2a1c16" },
  } as FigureSpec,
};

/** draw one full-body front figure (design units 600 x 1000, soles at y = 975) */
export const drawFigureV2 = (p: Pen, f: FigureSpec) => {
  const B = BUILDS[f.build];
  const HH = 160, W = f.build === "teen" ? 162 : 170, u = W / 100, ow = 5.2 * u, thick = thickAngle(LIGHT);
  const sole = 975;
  const legH = 1.85 * HH * B.leg, crotchY = sole - legH, waistY = crotchY - 0.35 * HH, shoulderY = waistY - B.torso, chinY = shoulderY - 0.15 * HH;
  // male jaw: squarer bottom (bigger nBot; brother even more marked via f.jaw), less tapered chin, no random asymmetry
  const H = { ...headBlob(4, W / 2, 0), nBot: f.jaw ?? 2.58, egg: f.jaw ? -0.02 : -0.05, asym: 0.015, rot: 0 }, hc = chinY - H.b, crown = hc - H.b;
  const cx = 300, skin = f.skin, skinSh = mul(skin, SH_SKIN);
  const sh = B.sh, hip = B.hip, chest = B.chest, waist = B.waist;

  // ---------- geometry of limbs ----------
  const hipX = hip * 0.47, ankX = hip * 0.52, kneeY = sole - legH * 0.5, sockTop = sole - legH * 0.3;
  // arms hang from the shoulder joints, nearly vertical along the trunk; long enough for the hand to reach mid-thigh
  const shoulderJ: [P2, P2] = [[cx - (sh - 30), shoulderY + 42], [cx + (sh - 30), shoulderY + 42]];
  const elbow: [P2, P2] = [[cx - (sh - 26), shoulderY + 42 + 136 * B.arm], [cx + (sh - 26), shoulderY + 42 + 136 * B.arm]];
  const wrist: [P2, P2] = [[cx - (sh - 24), shoulderY + 42 + 272 * B.arm], [cx + (sh - 24), shoulderY + 42 + 272 * B.arm]];
  if (f.pointArm) {
    // the pointing scout lifts his right arm out to the side, index finger toward screen right (as if pointing at you on the pitch)
    elbow[1] = [shoulderJ[1][0] + 44, shoulderJ[1][1] + 26];
    wrist[1] = [elbow[1][0] + 46, elbow[1][1] - 4];
  }
  if (f.notebook) {
    // left arm (screen left) bent: elbow at the side, forearm raised across the belly holding the pen
    elbow[0] = [shoulderJ[0][0] + 8, shoulderY + 42 + 126 * B.arm];
    wrist[0] = [cx - 76, waistY - 36];
  }
  // anatomical taper: deltoid 23.5 -> bicep 18 -> elbow 16 -> forearm 18 -> wrist 11.5
  const armR = [23.5, 18, 16, 18, 11.5];
  const handR = 17.5;

  const legs = () => {
    for (const side of [-1, 1]) {
      const hx = cx + side * hipX, kx = cx + side * (hipX * 1.02), ax = cx + side * ankX;
      const o = f.outfit;
      // leg tube (visible skin or trousers)
      if (o.kind === "kit") {
        limb(p, [[hx, crotchY - 26], [kx, kneeY], [ax, sockTop - 10]], [36, 27, 24], skin, ow, thick, SH_SKIN);
        // long sock with turnover band
        const sk = shape(p, tubePts([[ax, sockTop + 6], [ax, sole - 20]], [23, 19]), o.socks, mul(o.socks, SH_CLOTH), ow, thick);
        bandIn(p, sk, [[ax - 30, sockTop + 20], [ax + 30, sockTop + 20]], o.socksTrim, 9);
        bandIn(p, sk, [[ax - 30, sockTop + 34], [ax + 30, sockTop + 34]], o.socksTrim, 4.5);
      } else if (o.kind === "bomber" || o.kind === "hoodie") {
        const pc = o.kind === "bomber" ? o.jeans : o.pants;
        limb(p, [[hx, crotchY - 26], [kx, kneeY], [ax, sole - 24]], [33, 25, 21], pc, ow, thick);
        // trouser seam + cuff
        p.stroke([[kx + side * 6, kneeY - 40], [ax + side * 5, sole - 70]], 1.6 * u, shade(pc, 0.72));
        bandIn(p, tubePts([[ax, sole - 70], [ax, sole - 24]], [22, 21]), [[ax - 32, sole - 29], [ax + 32, sole - 29]], shade(pc, 0.82), 12);
      } else {
        limb(p, [[hx, crotchY - 26], [kx, kneeY], [ax, sole - 24]], o.kind === "coat" ? [39, 31, 26] : [36, 28, 23], o.pants, ow, thick);
        // trouser crease
        p.stroke([[cx + side * hipX * 1.04, kneeY + 10], [ax, sole - 60]], 1.5 * u, shade(o.pants, 0.74));
      }
      // shoe / boot: shaped, pointing slightly outward
      const bootCol = o.kind === "kit" ? o.boots : o.shoes, soleCol = o.sole;
      const toe: P2 = [ax + side * 26, sole - 9], heel: P2 = [ax - side * 2, sole - 32];
      const shoeR = o.kind === "kit" ? 23 : f.build === "adult" || f.build === "stout" ? 26 : 24;
      const shoe = tubePts([heel, toe], [shoeR, o.kind === "kit" ? 20 : 18], 4).map(([x, y]): P2 => [x, Math.min(y, sole)]);
      const sq = shape(p, shoe, bootCol, mul(bootCol, SH_CLOTH), ow, thick);
      // sole
      bandIn(p, sq, [[ax - 44, sole - 5], [ax + 54, sole - 5]], soleCol, 9, 1.6 * u);
      if (o.kind === "kit") { // laces / stripes
        bandIn(p, sq, [[ax + side * 6, sole - 30], [ax + side * 14, sole - 12]], o.sole, 3.2);
      } else { bandIn(p, sq, [[ax + side * 2, sole - 22], [ax + side * 16, sole - 15]], mul(soleCol, [0.8, 0.8, 0.85]), 3.5); }
    }
  };

  const handsAndArms = (behindTorso: boolean) => {
    const o = f.outfit;
    for (const side of [-1, 1] as const) {
      if (f.notebook && side < 0) continue; // the pen arm is drawn later, in front of the torso
      const i = side < 0 ? 0 : 1;
      const S = shoulderJ[i], E = elbow[i], Wr = wrist[i];
      // arm: skin (kit), long sleeve (bomber / hoodie, drawn before the torso so the shoulder overlaps it -> rounded
      // shoulder without a sleeve seam), or jacket sleeve (scouts)
      if (o.kind === "kit") {
        limb(p, [S, E, Wr], armR, skin, ow, thick, SH_SKIN);
      } else if (o.kind === "bomber" || o.kind === "hoodie") {
        const jacket = o.kind === "bomber" ? o.jacket : o.hoodie, rib = o.rib;
        const cuff0 = lerp2(E, Wr, 0.86);
        // sleeve: deltoid cap, bicep, elbow, forearm -> ribbed cuff (same taper as the arm, slightly looser)
        // sleeve top starts low and inside the torso so the rounded deltoid of the torso is the only shoulder silhouette
        const sl = shape(p, tubePts([[S[0] - side * 4, S[1] + 16], E, cuff0], [armR[0] + 3.5, armR[1] + 4, armR[2] + 4, armR[3] + 4, armR[4] + 3.5], 8), jacket, mul(jacket, SH_CLOTH), ow, thick);
        if (o.kind === "hoodie") { // elbow fold creases
          p.clip(cw(sl), () => {
            p.stroke(smoothOpen([[E[0] - side * 14, E[1] - 6], [E[0] + side * 3, E[1] + 4], [E[0] + side * 13, E[1] - 4]], 5), 2.4 * u, shade(jacket, 0.8));
            p.stroke(smoothOpen([[E[0] - side * 12, E[1] + 14], [E[0] + side * 4, E[1] + 20], [E[0] + side * 12, E[1] + 12]], 5), 2.2 * u, shade(jacket, 0.82));
          });
        }
        const cf = shape(p, tubePts([cuff0, Wr], [armR[4] + 5, armR[4] + 4], 4), rib, mul(rib, SH_CLOTH), ow * 0.85, thick);
        for (const k of [-0.5, 0, 0.5]) bandIn(p, cf, [[Wr[0] + k * 14, cuff0[1] + 2], [Wr[0] + k * 14, Wr[1] + 8]], shade(rib, 0.78), 2.4);
      } else {
        limb(p, [S, E, Wr], armR, o.kind === "coat" ? o.coat : o.kind === "jacket" ? o.coat : o.blazer, ow, thick);
      }
      const pointing = !!f.pointArm && side > 0;
      const hAng = pointing ? rad(4) : side < 0 ? rad(98) : rad(82);
      const hy = pointing ? Wr[1] + 1 : Wr[1] + handR * 0.72, hx = pointing ? Wr[0] + handR * 0.75 : Wr[0] + side * 2;
      if (!behindTorso) hand(p, hx, hy, pointing ? handR * 1.05 : handR, hAng, skin, ow, thick, pointing ? 0 : side);
      if (pointing && !behindTorso) { // index finger extended
        p.band([[hx + handR * 0.85, hy - 3], [hx + handR * 2.4, hy - 7]], 9.5, 2.2 * u, "round");
        p.band([[hx + handR * 0.85, hy - 3], [hx + handR * 2.4, hy - 7]], 5.2, 0, "round");
      }
    }
  };

  // ---------- draw order ----------
  p.rot = null;
  // 1) legs + shoes
  legs();
  // 2) torso garment (covers hips/waist)
  const o = f.outfit;
  // neck (behind collar and head)
  limb(p, [[cx, chinY - 10], [cx, shoulderY + 16]], [21, 24], skin, ow, thick, SH_SKIN);

  // 3) arms behind the torso body so the body edge overlaps the shoulders
  handsAndArms(false);

  // 4) garment body: follows a real male trunk — shoulder caps wider than the waist, chest/lats tapering to the waist, then hips
  const hemY = waistY + (o.kind === "jacket" ? 78 : o.kind === "coat" ? 150 : o.kind === "bomber" ? 14 : o.kind === "hoodie" ? 44 : 12);
  const bodyCol = o.kind === "kit" ? o.shirt : o.kind === "bomber" ? o.jacket : o.kind === "hoodie" ? o.hoodie : o.kind === "jacket" ? o.coat : o.kind === "coat" ? o.coat : o.blazer;
  const hemHalf = o.kind === "coat" ? hip + 26 : o.kind === "jacket" ? hip + 12 : o.kind === "kit" ? hip + 6 : o.kind === "hoodie" ? hip + 12 : hip + 6; // bomber: ribbed hem hugs the hip
  const chestHalf = o.kind === "hoodie" ? Math.max(chest, sh) + 4 : o.kind === "jacket" || o.kind === "coat" ? Math.max(chest, sh) : o.kind === "kit" ? Math.max(chest, sh) : chest;
  // ease of the garment around the waist (bomber rib, hoodie fabric)
  const waistHalf = o.kind === "bomber" ? waist - 4 : o.kind === "hoodie" ? waist + 8 : waist + (o.kind === "coat" ? 18 : 6);
  const side: P2[] = [
    // neck -> sloping trapezius -> rounded deltoid (widest at shoulderY+62) -> under the deltoid -> armpit -> ribs -> waist
    [cx - 40, shoulderY + 2], [cx - (sh - 36), shoulderY + 12], [cx - (sh - 20), shoulderY + 24], [cx - (sh - 6), shoulderY + 42], [cx - sh, shoulderY + 62],
    [cx - (sh - 6), shoulderY + 84], [cx - chestHalf, shoulderY + 102], [cx - lerp(chestHalf, waistHalf, 0.5), shoulderY + 138], [cx - waistHalf, waistY + 4],
    [cx - lerp(waistHalf, hemHalf - 1, 0.65), lerp(waistY + 4, hemY - 16, 0.55)], [cx - (hemHalf - 1), hemY - 16], // waist -> hips (y monotonic: no overshoot loop)
  ];
  const bodyPts: P2[] = [
    ...side, [cx - hemHalf + 10, hemY - 1], [cx - hemHalf * 0.72, hemY + 6], [cx - hemHalf * 0.36, hemY + 8.5], [cx, hemY + 9], // rounded hem corners + hem bottom
    [cx + hemHalf * 0.36, hemY + 8.5], [cx + hemHalf * 0.72, hemY + 6], [cx + hemHalf - 10, hemY - 1],
    ...side.map(([x, y], i): P2 => [2 * cx - x, y + (f.pointArm && i < 6 ? -9 * (1 - i / 7) : 0)]).reverse(), // right side up (pointing arm: shoulder raised a little)
    [cx + 22, shoulderY + 20], [cx, shoulderY + 26], [cx - 22, shoulderY + 20], // neck opening
  ];
  const torso = shape(p, smoothClosed(bodyPts, 6), bodyCol, mul(bodyCol, SH_CLOTH), ow, thick);

  // 5) garment details
  if (o.kind === "kit") {
    // claret collar ring, raglan piping, side panels, crest + number
    bandIn(p, torso, [[cx - 50, shoulderY + 8], [cx - 24, shoulderY + 26], [cx, shoulderY + 30], [cx + 24, shoulderY + 26], [cx + 50, shoulderY + 8]], o.trim, 13, 0);
    bandIn(p, torso, [[cx - sh + 6, shoulderY + 92], [cx - hip - 10, hemY - 6]], o.trim, 6);
    // keep the piping inside: repaint outer side stripes clipped
    p.clip(cw(torso), () => {
      for (const side of [-1, 1]) {
        p.band([[cx + side * (sh - 22), shoulderY + 20], [cx + side * (sh + 6), shoulderY + 50]], o.trim, 7, 0);
        p.band([[cx + side * (sh - 12), shoulderY + 148], [cx + side * (hip + 10), hemY - 4]], o.trim, 7, 0);
      }
      // fabric folds
      p.stroke([[cx - 52, shoulderY + 130], [cx - 40, waistY - 6]], 1.8 * u, mul(o.shirt, [0.84, 0.84, 0.9]));
      p.stroke([[cx + 58, shoulderY + 126], [cx + 44, waistY + 4]], 1.8 * u, mul(o.shirt, [0.84, 0.84, 0.9]));
    });
  } else if (o.kind === "hoodie") {
    // zip hoodie: tee V at the neck, zip, kangaroo pocket, ribbed hem, hood roll + drawstrings
    p.clip(cw(torso), () => {
      // soft fabric folds from the armpits toward the pocket
      p.stroke(smoothOpen([[cx - waistHalf + 14, shoulderY + 104], [cx - waistHalf + 26, shoulderY + 150], [cx - waistHalf + 20, waistY + 8]], 5), 2.4 * u, shade(o.hoodie, 0.82));
      p.stroke(smoothOpen([[cx + waistHalf - 14, shoulderY + 104], [cx + waistHalf - 26, shoulderY + 150], [cx + waistHalf - 20, waistY + 8]], 5), 2.4 * u, shade(o.hoodie, 0.82));
      // kangaroo pocket
      const py = waistY - 18;
      p.poly([[cx - 64, py], [cx + 64, py], [cx + 76, hemY - 24], [cx - 76, hemY - 24]], shade(o.hoodie, 0.9), 2.6 * u);
      p.stroke([[cx - 44, py + 8], [cx - 52, hemY - 30]], 2 * u, shade(o.hoodie, 0.78));
      p.stroke([[cx + 44, py + 8], [cx + 52, hemY - 30]], 2 * u, shade(o.hoodie, 0.78));
      // zip
      p.stroke([[cx, shoulderY + 70], [cx, hemY - 18]], 3.4 * u, shade(o.hoodie, 0.66));
      for (let k = 0; k < 9; k++) p.stroke([[cx - 3 * u, shoulderY + 76 + k * 16], [cx + 3 * u, shoulderY + 76 + k * 16]], 1.4 * u, mul(o.hoodie, [0.55, 0.55, 0.62]));
    });
    // ribbed hem band
    bandIn(p, torso, [[cx - hemHalf - 12, hemY - 10], [cx + hemHalf + 12, hemY - 10]], o.rib, 22, 1.8 * u);
    for (let k = -6; k <= 6; k++) bandIn(p, torso, [[cx + k * 16, hemY - 22], [cx + k * 16, hemY + 10]], shade(o.rib, 0.8), 2.2);
    // tee showing in the V opening, then hood roll around the neck
    p.clip(cw(torso), () => {
      p.poly([[cx - 38, shoulderY - 2], [cx, shoulderY + 76], [cx + 38, shoulderY - 2]], o.tee, 0);
      p.poly([[cx - 30, shoulderY + 2], [cx, shoulderY + 48], [cx + 30, shoulderY + 2]], shade(o.rib, 0.7), 0); // inside of the hood
      p.stroke([[cx - 30, shoulderY + 2], [cx, shoulderY + 54], [cx + 30, shoulderY + 2]], 4.2 * u, o.tee); // tee collar rib
    });
    const hs = shoulderY + 34;
    const hoodPts: P2[] = [
      [cx - 60, hs], [cx - 62, hs - 30], [cx - 38, hs - 52], [cx, hs - 56], [cx + 38, hs - 52], [cx + 62, hs - 30], [cx + 60, hs],
      [cx + 40, hs + 4], [cx + 30, hs - 24], [cx + 16, hs - 34], [cx, hs - 36], [cx - 16, hs - 34], [cx - 30, hs - 24], [cx - 40, hs + 4],
    ];
    const hood = shape(p, smoothClosed(hoodPts, 6), o.hoodie, mul(o.hoodie, SH_CLOTH), ow * 0.95, thick, 0.3);
    p.clip(cw(hood), () => {
      p.stroke(smoothOpen([[cx - 48, hs - 22], [cx - 24, hs - 44], [cx, hs - 48], [cx + 24, hs - 44], [cx + 48, hs - 22]], 6), 3 * u, shade(o.hoodie, 0.8));
      p.stroke(smoothOpen([[cx - 54, hs - 4], [cx - 30, hs - 28], [cx, hs - 30], [cx + 30, hs - 28], [cx + 54, hs - 4]], 6), 2.4 * u, shade(o.hoodie, 0.8));
    });
    // drawstrings with aglets
    for (const sd of [-1, 1]) {
      p.band([[cx + sd * 13, hs - 26], [cx + sd * 15, hs + 30], [cx + sd * 14, hs + 62]], 4.6 * u, 2.2 * u, "round");
      p.band([[cx + sd * 13, hs - 26], [cx + sd * 15, hs + 30], [cx + sd * 14, hs + 62]], 2.4 * u, 0, "round");
      p.dot(cx + sd * 14, hs + 64, 5.2 * u, o.sole);
    }
  } else if (o.kind === "bomber") {
    // zip line, ribbed hem + collar, chest stripe, small badge
    bandIn(p, torso, [[cx, shoulderY + 30], [cx, hemY + 10]], o.rib, 6);
    p.clip(cw(torso), () => {
      p.poly([[cx - hemHalf - 12, hemY - 15], [cx + hemHalf + 12, hemY - 15], [cx + hemHalf + 12, hemY + 8], [cx - hemHalf - 12, hemY + 8]], o.rib, 0);
      for (let k = -6; k <= 6; k++) if (Math.abs(k * 15) < hemHalf - 12) p.band([[cx + k * 15, hemY - 13], [cx + k * 15, hemY + 6]], shade(o.rib, 0.82), 2.2, 0, "butt");
      p.band([[cx - hemHalf - 12, hemY - 15], [cx + hemHalf + 12, hemY - 15]], shade(o.jacket, 0.6), 2.4 * u, 0, "butt");
    });
    bandIn(p, torso, smoothOpen([[cx - sh + 8, shoulderY + 124], [cx - sh * 0.55, shoulderY + 135], [cx, shoulderY + 139], [cx + sh * 0.55, shoulderY + 135], [cx + sh - 8, shoulderY + 124]], 6), o.stripe ?? "#e8c45a", 12);
    // ribbed collar band around the neck opening
    bandIn(p, torso, smoothOpen([[cx - 46, shoulderY + 10], [cx - 26, shoulderY + 27], [cx, shoulderY + 33], [cx + 26, shoulderY + 27], [cx + 46, shoulderY + 10]], 6), o.rib, 15, 1.8 * u);
  } else if (o.kind === "jacket") {
    // field jacket: placket, lapels, pockets, waist cinch
    bandIn(p, torso, [[cx, shoulderY + 30], [cx, hemY + 8]], shade(o.coat, 0.82), 5);
    for (const side of [-1, 1]) {
      // pocket with flap
      const px = cx + side * 62, py = shoulderY + 118;
      p.clip(cw(torso), () => {
        p.poly([[px - 30, py - 6], [px + 30, py - 6], [px + 28, py + 44], [px - 28, py + 44]], shade(o.coat, 0.9), 2.2 * u);
        p.poly([[px - 32, py - 12], [px + 32, py - 12], [px + 30, py + 8], [px - 30, py + 8]], shade(o.coat, 0.8), 2.2 * u);
        p.dot(px, py + 1, 4.5, o.inner);
      });
      // lapel
      p.clip(cw(torso), () => p.poly([[cx + side * 26, shoulderY + 16], [cx + side * 78, shoulderY + 20], [cx + side * 54, shoulderY + 74], [cx + side * 18, shoulderY + 44]], shade(o.coat, 0.84), 2.4 * u));
    }
    // inner shirt at the V
    p.clip(cw(torso), () => {
      p.poly([[cx - 20, shoulderY + 14], [cx, shoulderY + 60], [cx + 20, shoulderY + 14]], o.shirt, 0);
      p.stroke([[cx, shoulderY + 30], [cx, shoulderY + 54]], 2.6, o.shirtTrim);
    });
    bandIn(p, torso, [[cx - hip - 16, waistY + 20], [cx + hip + 16, waistY + 20]], shade(o.coat, 0.8), 12, 1.6 * u);
  } else if (o.kind === "coat") {
    // overcoat: big lapels, double-breasted buttons, pocket flaps
    p.clip(cw(torso), () => {
      for (const side of [-1, 1]) {
        p.poly([[cx + side * 24, shoulderY + 12], [cx + side * 86, shoulderY + 14], [cx + side * 64, shoulderY + 86], [cx + side * 12, shoulderY + 96]], o.lapel, 3 * u);
        p.poly([[cx + side * 26, shoulderY + 128], [cx + side * (hip + 4), shoulderY + 128], [cx + side * (hip + 4), shoulderY + 140], [cx + side * 26, shoulderY + 140]], shade(o.coat, 0.8), 2.2 * u);
      }
      for (const row of [0, 1, 2]) for (const side of [-1, 1]) p.dot(cx + side * 34, shoulderY + 116 + row * 52, 8, INK), p.dot(cx + side * 34, shoulderY + 116 + row * 52, 5.6, o.buttons);
      p.stroke([[cx, shoulderY + 96], [cx, hemY + 6]], 2.4 * u, shade(o.coat, 0.7));
    });
    // winter scarf: striped wool scarf crossed twice around the neck, with a knot and one end hanging down the chest
    {
      const sc = o.scarf, scS = o.scarfStripe, scSh = mul(sc, SH_CLOTH);
      // hanging end first (behind the wraps): wide striped tail from the knot, with fringe
      const tx0 = cx - 54, ty0 = shoulderY + 38, tx1 = cx - 72, ty1 = shoulderY + 170;
      const tail = shape(p, tubePts([[tx0, ty0], [(tx0 + tx1) / 2 - 2, (ty0 + ty1) / 2], [tx1, ty1]], [16.5, 18, 19.5], 6), sc, scSh, ow * 0.9, thick);
      p.clip(cw(tail), () => { for (let k = 0; k < 5; k++) { const yy = ty0 + 28 + k * 30; p.band([[tx0 - 38, yy], [tx0 + 34, yy - 7]], scS, 9, 0, "butt"); } });
      for (let k = -2; k <= 2; k++) p.stroke([[tx1 + k * 7, ty1 + 16], [tx1 + k * 8, ty1 + 34]], 2.8 * u, scS); // fringe
      // two wraps crossing in an X in front of the neck
      const wrap = (a: P2, m: P2, b: P2) => {
        const q = shape(p, tubePts([a, m, b], [16.5, 19.5, 16.5], 6), sc, scSh, ow, thick);
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        p.clip(cw(q), () => {
          for (let k = -3; k <= 3; k++) {
            const t = 0.5 + k * 0.12;
            const pt = lerp2(lerp2(a, m, t), lerp2(m, b, t), t);
            p.band([[pt[0] - nx * 34, pt[1] - ny * 34], [pt[0] + nx * 34, pt[1] + ny * 34]], scS, 8.5, 0, "butt");
          }
        });
      };
      wrap([cx - 60, shoulderY + 6], [cx - 4, shoulderY + 28], [cx + 34, shoulderY + 52]);
      wrap([cx + 60, shoulderY + 6], [cx + 6, shoulderY + 24], [cx - 34, shoulderY + 50]);
      // knot where the hanging end comes out (front left of the neck)
      const kx = cx - 46, ky = shoulderY + 46;
      shape(p, smoothClosed([[kx - 19, ky - 12], [kx + 2, ky - 20], [kx + 20, ky - 8], [kx + 18, ky + 14], [kx - 2, ky + 22], [kx - 20, ky + 10]], 6), sc, scSh, ow * 0.9, thick);
      p.clip(smoothClosed([[kx - 19, ky - 12], [kx + 2, ky - 20], [kx + 20, ky - 8], [kx + 18, ky + 14], [kx - 2, ky + 22], [kx - 20, ky + 10]], 6), () => { p.band([[kx - 26, ky + 2], [kx + 26, ky - 4]], scS, 8, 0, "butt"); });
    }
  } else if (o.kind === "blazer") {
    p.clip(cw(torso), () => {
      for (const side of [-1, 1]) p.poly([[cx + side * 24, shoulderY + 12], [cx + side * 80, shoulderY + 14], [cx + side * 56, shoulderY + 76], [cx + side * 12, shoulderY + 84]], shade(o.blazer, 0.82), 2.6 * u);
      p.poly([[cx - 24, shoulderY + 12], [cx, shoulderY + 86], [cx + 24, shoulderY + 12]], o.shirt, 0);
      p.poly([[cx - 14, shoulderY + 12], [cx, shoulderY + 60], [cx + 14, shoulderY + 12]], o.tee, 0);
      p.dot(cx, shoulderY + 110, 6, INK); p.dot(cx + 10, shoulderY + 142, 6, INK);
    });
    bandIn(p, torso, [[cx - 20, shoulderY + 14], [cx, shoulderY + 60], [cx + 20, shoulderY + 14]], o.shirt, 10, 2.2 * u);
  }

  // 6) shorts (kit) or long coat skirt over the thighs
  if (o.kind === "kit") {
    const hemX = hipX + 40, sHemY = crotchY + 66;
    const shortsPts: P2[] = smoothClosed([
      [cx - hip - 12, waistY - 2], [cx - hipX - hemX, sHemY - 14], [cx - hipX - hemX * 0.86, sHemY + 12], [cx - hipX - 6, sHemY + 8], [cx - 8, crotchY + 22], [cx, crotchY + 14],
      [cx + 8, crotchY + 22], [cx + hipX + 6, sHemY + 8], [cx + hipX + hemX * 0.86, sHemY + 12], [cx + hipX + hemX, sHemY - 14], [cx + hip + 12, waistY - 2],
      [cx + hip * 0.6, waistY - 16], [cx, waistY - 18], [cx - hip * 0.6, waistY - 16],
    ], 6);
    const shp = shape(p, shortsPts, o.shorts, mul(o.shorts, SH_CLOTH), ow, thick);
    p.clip(cw(shp), () => {
      for (const side of [-1, 1]) {
        p.band([[cx + side * (hipX + hemX - 10), sHemY - 26], [cx + side * (hipX + hemX - 4), sHemY + 16]], o.shortsTrim, 7, 0);
        p.band([[cx + side * (hipX + 10), waistY - 2], [cx + side * (hipX + hemX * 0.9 + 4), sHemY + 4]], o.shortsTrim, 4, 0); // hem line
      }
      p.stroke([[cx, waistY + 6], [cx, crotchY + 8]], 2.2 * u, shade(o.shorts, 0.65));
    });
    // waistband
    bandIn(p, shp, [[cx - hip - 12, waistY - 4], [cx, waistY - 12], [cx + hip + 12, waistY - 4]], o.shortsTrim, 9, 1.6 * u);
  } else if (o.kind === "coat") {
    // overcoat skirt: gentle folds + hem band, clipped inside the single coat silhouette
    p.clip(cw(torso), () => {
      p.band([[cx - hemHalf - 10, hemY - 14], [cx + hemHalf + 10, hemY - 14]], shade(o.coat, 0.82), 10, 1.6 * u);
      for (const side of [-1, 1]) {
        p.stroke(smoothOpen([[cx + side * (hip + 6), waistY + 24], [cx + side * (hemHalf - 16), hemY - 22]], 5), 2.4 * u, shade(o.coat, 0.78));
        p.band([[cx + side * (hip + 2), waistY + 36], [cx + side * (hemHalf - 12), waistY + 36]], shade(o.coat, 0.84), 5); // pocket welt
      }
    });
  } else if (o.kind === "jacket") {
    // jacket hem band already in torso (waist length below); nothing more
  } else if (o.kind === "bomber") {
    // ribbed hem drawn inside torso; draw its ribs (already done)
  }

  // 7) kit sleeves over the upper arms (drawn after torso so the shoulder joins cleanly) + garment cuffs
  if (o.kind === "kit") {
    for (const side of [-1, 1] as const) {
      const i = side < 0 ? 0 : 1, S = shoulderJ[i], E = elbow[i];
      const end: P2 = lerp2(S, E, 0.58);
      const sl = shape(p, tubePts([[S[0] - side * 4, S[1] - 6], end], [27, 27.5], 5), o.shirt, mul(o.shirt, SH_CLOTH), ow, thick);
      bandIn(p, sl, [[end[0] - 34, end[1] - 11], [end[0] + 34, end[1] - 11]], o.trim, 9, 1.8 * u);
    }
    // crest on the left chest (screen right) + number
    const bx = cx + 58, by = shoulderY + 86;
    p.poly([[bx - 17, by - 18], [bx + 17, by - 18], [bx + 17, by + 4], [bx, by + 22], [bx - 17, by + 4]], o.trim, 2.4 * u);
    p.poly([[bx - 9, by - 2], [bx, by - 11], [bx + 9, by - 2], [bx, by + 8]], "#f1d48a", 0);
    if (o.number) drawNumber(p, o.number, cx - 2, shoulderY + 104, 46, o.trim, o.shorts);
  } else if (o.kind === "bomber" || o.kind === "hoodie") {
    // sleeves + cuffs were already drawn with the arm (before the torso) so the shoulder overlaps them cleanly
  } else {
    // street jackets: cuff band at the wrist
    for (const side of [-1, 1] as const) {
      if (f.notebook && side < 0) continue; // drawn below, in front of the torso
      const i = side < 0 ? 0 : 1, Wr = wrist[i], E = elbow[i];
      const c0 = lerp2(E, Wr, 0.8);
      const col = o.kind === "coat" ? shade(o.coat, 0.84) : shade(o.coat, 0.86);
      shape(p, tubePts([c0, Wr], [armR[4] + 6, armR[4] + 5], 4), col, mul(col, SH_CLOTH), ow * 0.85, thick);
      // redraw hand over cuff
      const pointing = !!f.pointArm && side > 0;
      const hx = pointing ? Wr[0] + handR * 0.75 : Wr[0] + side * 2, hy = pointing ? Wr[1] + 1 : Wr[1] + handR * 0.72;
      hand(p, hx, hy, pointing ? handR * 105 / 100 : handR, pointing ? rad(4) : side < 0 ? rad(98) : rad(82), skin, ow, thick, pointing ? 0 : side);
      if (pointing) {
        p.band([[hx + handR * 0.85, hy - 3], [hx + handR * 2.4, hy - 7]], 11, 2.4 * u, "round");
        p.band([[hx + handR * 0.85, hy - 3], [hx + handR * 2.4, hy - 7]], 6.2, 0, "round");
      }
    }
  }

  // 8) scout 1: notebook (clear rectangle) in his right hand (screen right) + pen held in the raised left hand
  if (f.notebook) {
    // raised left arm with the pen (drawn in front of the jacket)
    {
      const S = shoulderJ[0], E = elbow[0], Wr = wrist[0];
      const col = o.kind === "jacket" ? o.coat : o.kind === "coat" ? o.coat : o.blazer;
      limb(p, [S, E, Wr], armR, col, ow, thick);
      const c0 = lerp2(E, Wr, 0.76);
      shape(p, tubePts([c0, Wr], [armR[4] + 6, armR[4] + 5], 4), shade(col, 0.86), mul(col, SH_CLOTH), ow * 0.85, thick);
      const hx = Wr[0] - 3, hy = Wr[1] - handR * 0.05;
      hand(p, hx, hy, handR, rad(-28), skin, ow, thick, -1);
      // ballpoint pen held in the fist, slightly bowed, pointing up-right
      const p0: P2 = [hx + 20, hy + 16], pm: P2 = [hx + 38, hy - 8], p1: P2 = [hx + 52, hy - 36];
      p.band(smoothOpen([p0, pm, p1], 5), "#2c2a33", 8.5, 2.2 * u, "round");
      const g1 = lerp2(pm, p1, 0.1), g2 = lerp2(pm, p1, 0.42);
      p.band([g1, g2], "#e2c060", 8.5, 0, "butt");
      p.dot(p1[0], p1[1], 3, "#3a3842");
      // hand's thumb drawn over the pen body so it reads as gripped
      shape(p, ellPts(hx + 24, hy - 2, 5.5, 9.5, 0, 360, -28, 16), skin, mul(skin, SH_SKIN), ow * 0.7, thick);
    }
    // notebook: upright cream rectangle with soft rounded corners, slightly tilted, spine + ruled lines
    const rot = rad(8), nbw = 66, nbh = 88, cr = 9;
    const nbx = wrist[1][0] + 10, nby = wrist[1][1] - 40;
    const R = (lx: number, ly: number): P2 => [nbx + lx * Math.cos(rot) - ly * Math.sin(rot), nby + lx * Math.sin(rot) + ly * Math.cos(rot)];
    const hw = nbw / 2, hh = nbh / 2;
    const nb = smoothClosed([R(-hw + cr, -hh), R(hw - cr, -hh), R(hw, -hh + cr), R(hw, hh - cr), R(hw - cr, hh), R(-hw + cr, hh), R(-hw, hh - cr), R(-hw, -hh + cr)], 3);
    shape(p, nb, "#f8f1df", "#d9cfb6", ow * 0.85, thick);
    p.clip(cw(nb), () => {
      p.poly([R(-nbw / 2 - 2, -nbh / 2 - 2), R(-nbw / 2 + 10, -nbh / 2 - 2), R(-nbw / 2 + 10, nbh / 2 + 2), R(-nbw / 2 - 2, nbh / 2 + 2)], "#7a5636", 0); // spine
      p.band([R(-nbw / 2 + 18, -nbh / 2), R(-nbw / 2 + 18, nbh / 2)], "#c98c86", 1.8 * u, 0, "butt"); // margin
      for (let k = 0; k < 6; k++) { const yy = -nbh / 2 + 16 + k * 12; p.band([R(-nbw / 2 + 24, yy), R(nbw / 2 - 8, yy)], "#9a9488", 1.8 * u, 0, "butt"); }
    });
    // right hand gripping the lower-left corner of the notebook
    hand(p, wrist[1][0] - 6, wrist[1][1] + handR * 0.72, handR, rad(82), skin, ow, thick, 1);
  }

  // ---------- head ----------
  // ears
  for (const side of [-1, 1]) {
    const ear = ellPts(cx + side * (W / 2 - 1 * u), hc + 3 * u, 11 * u, 16 * u, 0, 360, side * 8, 24);
    shape(p, ear, skin, skinSh, ow * 0.8, thick);
    p.arc(cx + side * (W / 2 + 2 * u), hc + 4 * u, 5 * u, 8 * u, side < 0 ? 110 : -110, side < 0 ? 250 : 30, 2 * u, mul(skin, [0.62, 0.52, 0.52]));
  }
  // face
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, skinSh, LIGHT, H.a);
  p.inkRing(cw(hp), ow, thick);
  // hair behind the face line (sides / back) drawn first for styles that wrap the temples
  drawHairBack(p, f, cx, hc, W, HH, u, ow, thick);
  // ---- face features ----
  const ey = hc + 5 * u, ex = 16.5 * u;
  const lidK = 0;
  for (const side of [-1, 1] as const) {
    const x = cx + side * ex;
    eyeV2(p, x, ey, u, side, { iris: f.iris, look: side * 0.4 }, lidK);
    // shaped brow (tapered, colour = darkened hair); masculine: low, straight, thick — arch only for smiles
    const tilt = f.expr === "stern" ? side * -0.3 : f.expr === "smirk" || f.expr === "confident" ? side * 0.04 : side * 0.06;
    const by = ey - 21 * u, bcol = mix(f.hairShade, INK, 0.42), browW = f.build === "teen" ? 0.95 : 1.04;
    const inner: P2 = [x - side * 11 * u, by + 1.5 * u - tilt * 10 * u * side], outer: P2 = [x + side * 13 * u, by - 1.5 * u + tilt * 10 * u * side];
    const mid: P2 = [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - 1.4 * u];
    p.poly([...ellPts(mid[0], mid[1], 15.5 * u * browW, 4.3 * u * browW, 0, 360, (Math.atan2(outer[1] - inner[1], outer[0] - inner[0]) * 180) / Math.PI, 20)], bcol, 0);
    p.poly(ellPts(inner[0], inner[1], 6 * u * browW, 5.6 * u * browW, 0, 360, 0, 16), bcol, 0);
  }
  // nose
  p.stroke([[cx - 4 * u, hc + 11 * u], [cx - 5.5 * u, hc + 17 * u], [cx - 0.5 * u, hc + 18.5 * u], [cx + 3.5 * u, hc + 16.5 * u]], 2.6 * u, mul(skin, [0.55, 0.42, 0.42]));
  // mouth
  const my = hc + 31 * u;
  if (f.expr === "grin") {
    // friendly open smile: white teeth, dark mouth line, corners up
    const m: P2[] = [[cx - 15 * u, my - 4 * u], [cx, my - 1 * u], [cx + 15 * u, my - 4 * u], [cx + 12 * u, my + 6 * u], [cx, my + 9.5 * u], [cx - 12 * u, my + 6 * u]];
    const mq = shape(p, smoothClosed(m, 6), "#5a2230", null, 2.8 * u, thick);
    p.clip(mq, () => p.poly([[cx - 14 * u, my - 5 * u], [cx, my - 0.5 * u], [cx + 14 * u, my - 5 * u], [cx + 10 * u, my + 2.4 * u], [cx, my + 3.4 * u], [cx - 10 * u, my + 2.4 * u]], WHITE, 0));
    p.stroke([[cx - 16.5 * u, my - 6.5 * u], [cx - 13 * u, my - 2.5 * u]], 2.8 * u);
    p.stroke([[cx + 16.5 * u, my - 6.5 * u], [cx + 13 * u, my - 2.5 * u]], 2.8 * u);
  } else if (f.expr === "confident") {
    // relaxed closed-mouth half smile: confident, not cutesy (small teeth line, one corner a touch higher)
    const m: P2[] = [[cx - 12.5 * u, my - 2 * u], [cx - 2 * u, my + 0.5 * u], [cx + 9 * u, my - 1 * u], [cx + 14.5 * u, my - 4.5 * u], [cx + 9 * u, my + 3.6 * u], [cx - 1 * u, my + 5.6 * u], [cx - 10 * u, my + 3.8 * u]];
    const mq = shape(p, smoothClosed(m, 6), "#5a2230", null, 2.8 * u, thick);
    p.clip(mq, () => p.poly([[cx - 12 * u, my - 3 * u], [cx - 1 * u, my - 0.5 * u], [cx + 13 * u, my - 5 * u], [cx + 9 * u, my + 1.4 * u], [cx - 1 * u, my + 2.6 * u], [cx - 9 * u, my + 1.2 * u]], WHITE, 0));
  } else if (f.expr === "smirk") {
    p.stroke(smoothOpen([[cx - 13 * u, my + 1 * u], [cx - 2 * u, my + 5 * u], [cx + 10 * u, my + 2 * u], [cx + 17 * u, my - 5 * u]], 6), 3.4 * u);
    p.stroke([[cx + 13 * u, my - 8 * u], [cx + 19 * u, my - 7 * u]], 2.4 * u, mul(skin, [0.55, 0.42, 0.42]));
  } else if (f.expr === "calm") {
    p.stroke(smoothOpen([[cx - 12 * u, my + 1 * u], [cx, my + 5 * u], [cx + 12 * u, my + 1 * u]], 6), 3.2 * u);
  } else {
    p.stroke(smoothOpen([[cx - 13 * u, my + 4 * u], [cx, my + 1 * u], [cx + 13 * u, my + 4 * u]], 6), 3.4 * u);
  }
  if (f.stubble) { // brother: few-days stubble — grey-brown shadow over jaw, chin and upper lip + short stipple hairs
    const g = p.g; g.save(); p.path(cw(hp), true); g.clip();
    const sg = g.createRadialGradient(cx, hc + 50 * u, 6 * u, cx, hc + 42 * u, 58 * u);
    sg.addColorStop(0, "rgba(64,44,42,0.34)"); sg.addColorStop(0.75, "rgba(64,44,42,0.2)"); sg.addColorStop(1, "rgba(64,44,42,0)");
    g.fillStyle = sg; g.fillRect(cx - 90 * u, hc + 2 * u, 180 * u, 96 * u);
    // short stipple dashes along the jaw and around the mouth
    g.lineCap = "round"; g.strokeStyle = "rgba(58,40,40,0.55)"; g.lineWidth = 1.5 * u;
    for (let k = 0; k < 44; k++) {
      const a = rad(18 + (144 * ((k * 37) % 44)) / 44), rr = 0.62 + 0.2 * (((k * 13) % 7) / 7);
      const x = cx + Math.cos(a) * 66 * u * rr, y = hc + 30 * u + Math.sin(a) * 56 * u * rr + ((k % 5) - 2) * 2.2 * u;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.2 * u, y + 2.6 * u); g.stroke();
    }
    g.restore();
  }
  if (f.moustache) {
    for (const side of [-1, 1]) {
      const a: P2 = [cx + side * 1.5 * u, my - 8 * u], b: P2 = [cx + side * 20 * u, my - 3 * u];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      p.poly([[a[0] + nx * 5.5 * u, a[1] + ny * 5.5 * u], [b[0] + nx * 1.8 * u, b[1] + ny * 1.8 * u], [b[0] - nx * 1.8 * u, b[1] - ny * 1.8 * u], [a[0] - nx * 5.5 * u, a[1] - ny * 5.5 * u]], f.moustache, 0);
      p.dot(a[0], a[1], 5.5 * u, f.moustache); p.dot(b[0], b[1], 1.9 * u, f.moustache);
    }
  }
  // hair on top
  drawHairFront(p, f, cx, hc, W, HH, u, ow, thick);
};

/** jersey number drawn with thick round strokes (design units) */
const drawNumber = (p: Pen, num: string, x: number, y: number, size: number, col: string, outline: string) => {
  const g = p.g, seg = (pts: P2[]) => { p.path(pts, false); g.strokeStyle = outline; g.lineWidth = size * 0.34; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); p.path(pts, false); g.strokeStyle = col; g.lineWidth = size * 0.2; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); };
  const s = size * 0.5, x0 = x - size * 0.55, y0 = y - size * 0.5;
  for (let i = 0; i < num.length; i++) {
    const ox = x0 + i * size * 0.62, ch = num[i];
    if (ch === "1") seg([[ox + s * 0.15, y0 + s * 0.2], [ox + s * 0.35, y0], [ox + s * 0.35, y0 + s], [ox + s * 0.1, y0 + s]]);
    else if (ch === "6") { const pts: P2[] = []; for (let k = 0; k <= 16; k++) { const a = rad(40 + k * 24); pts.push([ox + s * 0.42 + Math.cos(a) * s * 0.36, y0 + s * 0.68 + Math.sin(a) * s * 0.32]); } seg([[ox + s * 0.72, y0 + s * 0.16], [ox + s * 0.5, y0 + s * 0.02], [ox + s * 0.36, y0 + s * 0.2], [ox + s * 0.36, y0 + s * 0.6]]); seg(pts); }
    else if (ch === "9") { const pts: P2[] = []; for (let k = 0; k <= 16; k++) { const a = rad(0 + k * 22.5); pts.push([ox + s * 0.42 + Math.cos(a) * s * 0.32, y0 + s * 0.3 + Math.sin(a) * s * 0.3]); } seg(pts); seg([[ox + s * 0.74, y0 + s * 0.3], [ox + s * 0.56, y0 + s * 0.72], [ox + s * 0.32, y0 + s * 1.0]]); }
    else if (ch === "0") { const pts: P2[] = []; for (let k = 0; k <= 20; k++) { const a = rad(k * 18); pts.push([ox + s * 0.42 + Math.cos(a) * s * 0.32, y0 + s * 0.5 + Math.sin(a) * s * 0.48]); } seg(pts); }
  }
};

// ---------------- hair ----------------
const drawHairBack = (p: Pen, f: FigureSpec, cx: number, hc: number, W: number, HH: number, u: number, ow: number, thick: number) => {
  if (f.hair === "crop") {
    // very short faded sides + small sideburn in front of the ear (keeps the ears and jaw line visible -> reads male)
    for (const side of [-1, 1]) {
      const pts = smoothClosed([[cx + side * 0.46 * W, hc - 0.24 * HH], [cx + side * 0.515 * W, hc - 0.12 * HH], [cx + side * 0.52 * W, hc - 0.02 * HH], [cx + side * 0.495 * W, hc + 0.05 * HH], [cx + side * 0.47 * W, hc - 0.01 * HH], [cx + side * 0.455 * W, hc - 0.1 * HH]], 5);
      shape(p, pts, side < 0 ? f.hairShade : mix(f.hairCol, f.hairShade, 0.5), mul(f.hairShade, [0.8, 0.8, 0.9]), ow * 0.85, thick);
    }
  } else if (f.hair === "quiff" || f.hair === "tousled" || f.hair === "part") {
    // short sides / sideburns hugging the temples, behind the face outline
    for (const side of [-1, 1]) {
      const pts = smoothClosed([[cx + side * 0.44 * W, hc - 0.34 * HH], [cx + side * 0.53 * W, hc - 0.16 * HH], [cx + side * 0.535 * W, hc - 0.02 * HH], [cx + side * 0.5 * W, hc + 0.05 * HH], [cx + side * 0.44 * W, hc + 0.02 * HH], [cx + side * 0.42 * W, hc - 0.1 * HH]], 5);
      shape(p, pts, side < 0 ? f.hairShade : mix(f.hairCol, f.hairShade, 0.45), mul(f.hairShade, [0.8, 0.8, 0.9]), ow * 0.9, thick);
    }
  }
};

const drawHairFront = (p: Pen, f: FigureSpec, cx: number, hc: number, W: number, HH: number, u: number, ow: number, thick: number) => {
  const col = f.hairCol, sh = f.hairShade, lit = f.hairLit;
  const g = p.g;
  if (f.hair === "crop") {
    // short modern male crop: tight faded sides that stop above the ears, choppy textured top with a short fringe
    const pts: P2[] = [
      [cx - 0.505 * W, hc - 0.09 * HH], [cx - 0.53 * W, hc - 0.22 * HH], [cx - 0.50 * W, hc - 0.42 * HH], [cx - 0.42 * W, hc - 0.58 * HH],
      [cx - 0.33 * W, hc - 0.70 * HH], [cx - 0.24 * W, hc - 0.66 * HH], [cx - 0.13 * W, hc - 0.73 * HH], [cx - 0.02 * W, hc - 0.68 * HH],
      [cx + 0.09 * W, hc - 0.74 * HH], [cx + 0.2 * W, hc - 0.67 * HH], [cx + 0.31 * W, hc - 0.69 * HH], [cx + 0.42 * W, hc - 0.57 * HH],
      [cx + 0.505 * W, hc - 0.38 * HH], [cx + 0.53 * W, hc - 0.2 * HH], [cx + 0.505 * W, hc - 0.09 * HH],
      // short choppy fringe, right to left
      [cx + 0.45 * W, hc - 0.2 * HH], [cx + 0.36 * W, hc - 0.27 * HH], [cx + 0.28 * W, hc - 0.19 * HH], [cx + 0.19 * W, hc - 0.28 * HH],
      [cx + 0.1 * W, hc - 0.2 * HH], [cx + 0.0 * W, hc - 0.29 * HH], [cx - 0.1 * W, hc - 0.2 * HH], [cx - 0.2 * W, hc - 0.28 * HH],
      [cx - 0.3 * W, hc - 0.19 * HH], [cx - 0.4 * W, hc - 0.24 * HH], [cx - 0.47 * W, hc - 0.15 * HH],
    ];
    const hair = shape(p, smoothClosed(pts, 5), col, sh, ow, thick, 0.3);
    p.clip(cw(hair), () => {
      const strands: [P2[], number, string][] = [
        [[[cx - 0.38 * W, hc - 0.28 * HH], [cx - 0.2 * W, hc - 0.48 * HH], [cx + 0.04 * W, hc - 0.6 * HH], [cx + 0.3 * W, hc - 0.56 * HH]], 7, sh],
        [[[cx - 0.32 * W, hc - 0.26 * HH], [cx - 0.1 * W, hc - 0.44 * HH], [cx + 0.18 * W, hc - 0.5 * HH], [cx + 0.42 * W, hc - 0.4 * HH]], 8, lit],
        [[[cx - 0.2 * W, hc - 0.24 * HH], [cx + 0.02 * W, hc - 0.38 * HH], [cx + 0.28 * W, hc - 0.4 * HH], [cx + 0.46 * W, hc - 0.28 * HH]], 8, lit],
        [[[cx - 0.34 * W, hc - 0.46 * HH], [cx - 0.18 * W, hc - 0.62 * HH], [cx + 0.02 * W, hc - 0.68 * HH]], 6, lit],
        [[[cx + 0.04 * W, hc - 0.22 * HH], [cx + 0.16 * W, hc - 0.3 * HH], [cx + 0.3 * W, hc - 0.26 * HH]], 5, sh],
        [[[cx - 0.44 * W, hc - 0.16 * HH], [cx - 0.46 * W, hc - 0.32 * HH], [cx - 0.38 * W, hc - 0.46 * HH]], 8, sh],
      ];
      for (const [s, w, c] of strands) p.stroke(smoothOpen(s, 8), w * 0.9 * u, c);
      // darker faded undercut around the temples
      for (const side of [-1, 1]) p.stroke(smoothOpen([[cx + side * 0.49 * W, hc - 0.11 * HH], [cx + side * 0.48 * W, hc - 0.26 * HH], [cx + side * 0.42 * W, hc - 0.44 * HH]], 6), 8 * u, "rgba(140,96,44,0.5)");
    });
    // crisp ink edge along the choppy fringe
    p.stroke(smoothOpen([[cx + 0.47 * W, hc - 0.12 * HH], [cx + 0.45 * W, hc - 0.2 * HH], [cx + 0.36 * W, hc - 0.27 * HH], [cx + 0.28 * W, hc - 0.19 * HH], [cx + 0.19 * W, hc - 0.28 * HH], [cx + 0.1 * W, hc - 0.2 * HH], [cx, hc - 0.29 * HH], [cx - 0.1 * W, hc - 0.2 * HH], [cx - 0.2 * W, hc - 0.28 * HH], [cx - 0.3 * W, hc - 0.19 * HH], [cx - 0.4 * W, hc - 0.24 * HH], [cx - 0.47 * W, hc - 0.15 * HH], [cx - 0.49 * W, hc - 0.11 * HH]], 6), ow * 0.8);
  } else if (f.hair === "quiff") {
    // modern blond crop-quiff: faded short sides, fuller textured top swept up and toward screen right, chunky fringe locks
    const pts: P2[] = [
      [cx - 0.49 * W, hc + 0.08 * HH], [cx - 0.545 * W, hc - 0.12 * HH], [cx - 0.505 * W, hc - 0.38 * HH],
      [cx - 0.42 * W, hc - 0.62 * HH], [cx - 0.24 * W, hc - 0.80 * HH], [cx + 0.0 * W, hc - 0.86 * HH], [cx + 0.24 * W, hc - 0.80 * HH],
      [cx + 0.44 * W, hc - 0.58 * HH], [cx + 0.555 * W, hc - 0.30 * HH], [cx + 0.53 * W, hc - 0.04 * HH], [cx + 0.49 * W, hc + 0.1 * HH],
      // chunky fringe underside: locks sweeping from the right temple toward the left brow
      [cx + 0.43 * W, hc - 0.10 * HH], [cx + 0.34 * W, hc - 0.20 * HH], [cx + 0.24 * W, hc - 0.14 * HH], [cx + 0.12 * W, hc - 0.27 * HH],
      [cx - 0.02 * W, hc - 0.19 * HH], [cx - 0.16 * W, hc - 0.26 * HH], [cx - 0.30 * W, hc - 0.12 * HH], [cx - 0.42 * W, hc - 0.02 * HH],
    ];
    const hair = shape(p, smoothClosed(pts, 8), col, sh, ow, thick, 0.3);
    p.clip(cw(hair), () => {
      const strands: [P2[], number, string][] = [
        [[[cx - 0.40 * W, hc - 0.30 * HH], [cx - 0.26 * W, hc - 0.56 * HH], [cx + 0.02 * W, hc - 0.72 * HH], [cx + 0.3 * W, hc - 0.66 * HH]], 7, sh],
        [[[cx - 0.34 * W, hc - 0.24 * HH], [cx - 0.10 * W, hc - 0.46 * HH], [cx + 0.22 * W, hc - 0.56 * HH], [cx + 0.44 * W, hc - 0.42 * HH]], 9, lit],
        [[[cx - 0.22 * W, hc - 0.18 * HH], [cx + 0.04 * W, hc - 0.38 * HH], [cx + 0.32 * W, hc - 0.42 * HH], [cx + 0.49 * W, hc - 0.28 * HH]], 9, lit],
        [[[cx - 0.36 * W, hc - 0.44 * HH], [cx - 0.2 * W, hc - 0.68 * HH], [cx + 0.04 * W, hc - 0.8 * HH]], 6, lit],
        [[[cx + 0.06 * W, hc - 0.16 * HH], [cx + 0.18 * W, hc - 0.26 * HH], [cx + 0.34 * W, hc - 0.22 * HH]], 5, sh],
      ];
      for (const [s, w, c] of strands) p.stroke(smoothOpen(s, 8), w * 0.95 * u, c);
      // faded darker sides + temple shadows
      for (const side of [-1, 1]) p.stroke(smoothOpen([[cx + side * 0.5 * W, hc - 0.08 * HH], [cx + side * 0.47 * W, hc - 0.3 * HH], [cx + side * 0.38 * W, hc - 0.52 * HH]], 6), 9 * u, "rgba(150,104,48,0.5)");
      p.stroke(smoothOpen([[cx - 0.06 * W, hc - 0.3 * HH], [cx + 0.06 * W, hc - 0.44 * HH], [cx + 0.2 * W, hc - 0.5 * HH]], 6), 4 * u, mix(lit, "#ffffff", 0.25));
    });
    // crisp ink edge along the fringe locks
    p.stroke(smoothOpen([[cx + 0.45 * W, hc - 0.04 * HH], [cx + 0.34 * W, hc - 0.19 * HH], [cx + 0.24 * W, hc - 0.13 * HH], [cx + 0.12 * W, hc - 0.26 * HH], [cx - 0.02 * W, hc - 0.18 * HH], [cx - 0.16 * W, hc - 0.25 * HH], [cx - 0.3 * W, hc - 0.11 * HH], [cx - 0.43 * W, hc - 0.01 * HH]], 6), ow * 0.8);
  } else if (f.hair === "tousled") {
    // dark tousled crop: fuller top with a few jagged tufts falling forward, shorter sides
    const pts: P2[] = [
      [cx - 0.50 * W, hc + 0.10 * HH], [cx - 0.55 * W, hc - 0.16 * HH], [cx - 0.47 * W, hc - 0.46 * HH],
      [cx - 0.34 * W, hc - 0.62 * HH], [cx - 0.30 * W, hc - 0.80 * HH], [cx - 0.12 * W, hc - 0.74 * HH], [cx - 0.04 * W, hc - 0.94 * HH],
      [cx + 0.14 * W, hc - 0.80 * HH], [cx + 0.30 * W, hc - 0.86 * HH], [cx + 0.36 * W, hc - 0.66 * HH], [cx + 0.50 * W, hc - 0.54 * HH],
      [cx + 0.56 * W, hc - 0.24 * HH], [cx + 0.52 * W, hc + 0.0 * HH], [cx + 0.49 * W, hc + 0.12 * HH],
      [cx + 0.38 * W, hc - 0.08 * HH], [cx + 0.30 * W, hc - 0.26 * HH], [cx + 0.14 * W, hc - 0.16 * HH], [cx + 0.04 * W, hc - 0.30 * HH],
      [cx - 0.14 * W, hc - 0.20 * HH], [cx - 0.28 * W, hc - 0.28 * HH], [cx - 0.38 * W, hc - 0.06 * HH], [cx - 0.44 * W, hc + 0.04 * HH],
    ];
    const hair = shape(p, smoothClosed(pts, 6), col, sh, ow, thick, 0.3);
    p.clip(cw(hair), () => {
      for (const [s, w, c] of [
        [[[cx - 0.3 * W, hc - 0.46 * HH], [cx - 0.06 * W, hc - 0.66 * HH], [cx + 0.24 * W, hc - 0.62 * HH]], 10, lit],
        [[[cx - 0.24 * W, hc - 0.3 * HH], [cx + 0.04 * W, hc - 0.48 * HH], [cx + 0.34 * W, hc - 0.4 * HH]], 11, lit],
        [[[cx - 0.12 * W, hc - 0.18 * HH], [cx + 0.1 * W, hc - 0.3 * HH], [cx + 0.3 * W, hc - 0.2 * HH]], 8, sh],
      ] as [P2[], number, string][]) p.stroke(smoothOpen(s, 7), w * 0.9 * u, c);
    });
    p.stroke(smoothOpen([[cx + 0.42 * W, hc - 0.02 * HH], [cx + 0.30 * W, hc - 0.24 * HH], [cx + 0.14 * W, hc - 0.16 * HH], [cx + 0.04 * W, hc - 0.28 * HH], [cx - 0.14 * W, hc - 0.2 * HH], [cx - 0.28 * W, hc - 0.26 * HH], [cx - 0.4 * W, hc - 0.06 * HH]], 6), ow * 0.75);
  } else if (f.hair === "part") {
    // grey short hair, side part, combed to screen right, tapered at the temples
    const pts: P2[] = [
      [cx - 0.49 * W, hc + 0.02 * HH], [cx - 0.53 * W, hc - 0.18 * HH], [cx - 0.50 * W, hc - 0.42 * HH], [cx - 0.40 * W, hc - 0.60 * HH],
      [cx - 0.22 * W, hc - 0.70 * HH], [cx + 0.04 * W, hc - 0.72 * HH], [cx + 0.28 * W, hc - 0.63 * HH], [cx + 0.46 * W, hc - 0.45 * HH],
      [cx + 0.53 * W, hc - 0.22 * HH], [cx + 0.50 * W, hc - 0.02 * HH],
      [cx + 0.42 * W, hc - 0.16 * HH], [cx + 0.24 * W, hc - 0.30 * HH], [cx - 0.02 * W, hc - 0.36 * HH], [cx - 0.26 * W, hc - 0.32 * HH], [cx - 0.40 * W, hc - 0.16 * HH],
    ];
    const hair = shape(p, smoothClosed(pts, 6), col, sh, ow, thick, 0.3);
    p.clip(cw(hair), () => {
      p.stroke(smoothOpen([[cx - 0.28 * W, hc - 0.66 * HH], [cx - 0.25 * W, hc - 0.46 * HH], [cx - 0.27 * W, hc - 0.34 * HH]], 5), 4.5 * u, sh); // parting
      for (const dy of [0, 0.09, 0.18, 0.27]) p.stroke(smoothOpen([[cx - 0.2 * W, hc - (0.58 - dy) * HH], [cx + 0.1 * W, hc - (0.62 - dy * 0.8) * HH], [cx + 0.4 * W, hc - (0.36 - dy * 0.6) * HH]], 7), dy === 0.18 ? 4 * u : 3.2 * u, dy === 0.18 ? lit : "rgba(98,94,92,0.7)");
    });
    p.stroke(smoothOpen([[cx + 0.44 * W, hc - 0.08 * HH], [cx + 0.3 * W, hc - 0.24 * HH], [cx + 0.08 * W, hc - 0.31 * HH], [cx - 0.14 * W, hc - 0.32 * HH], [cx - 0.34 * W, hc - 0.22 * HH], [cx - 0.44 * W, hc - 0.06 * HH]], 6), ow * 0.8);
  } else if (f.hair === "cap") {
    // flat cap (tweed): soft dome + brim, grey hair showing at the temples
    for (const side of [-1, 1]) {
      shape(p, smoothClosed([[cx + side * 0.46 * W, hc - 0.2 * HH], [cx + side * 0.535 * W, hc - 0.1 * HH], [cx + side * 0.53 * W, hc + 0.1 * HH], [cx + side * 0.47 * W, hc + 0.14 * HH], [cx + side * 0.45 * W, hc - 0.04 * HH]], 5), f.hairCol, mul(f.hairCol, [0.8, 0.8, 0.88]), ow * 0.9, thick);
      p.stroke(smoothOpen([[cx + side * 0.48 * W, hc - 0.12 * HH], [cx + side * 0.5 * W, hc], [cx + side * 0.48 * W, hc + 0.08 * HH]], 4), 3.5 * u, f.hairShade);
    }
    const capCol = "#8a7458", capSh = "#5c4a38", capLit = "#a8906c", ch = hc - 0.26 * HH; // cap sits high on the head, clear of the brows
    const dome: P2[] = [[cx - 0.56 * W, ch - 0.04 * HH], [cx - 0.5 * W, ch - 0.36 * HH], [cx - 0.28 * W, ch - 0.6 * HH], [cx + 0.04 * W, ch - 0.66 * HH], [cx + 0.34 * W, ch - 0.54 * HH], [cx + 0.54 * W, ch - 0.28 * HH], [cx + 0.58 * W, ch - 0.02 * HH], [cx + 0.3 * W, ch + 0.02 * HH], [cx - 0.3 * W, ch + 0.02 * HH]];
    const dq = shape(p, smoothClosed(dome, 8), capCol, capSh, ow, thick, 0.3);
    p.clip(cw(dq), () => {
      // tweed texture: cross-hatch dashes
      for (let k = 0; k < 46; k++) { const x = cx - 0.6 * W + ((k * 37) % 100) / 100 * 1.2 * W, y = ch - 0.66 * HH + ((k * 53) % 100) / 100 * 0.64 * HH; p.stroke([[x, y], [x + 6 * u, y + 3 * u]], 1.8 * u, k % 3 ? "rgba(60,44,32,0.5)" : "rgba(220,200,160,0.45)"); }
      p.stroke(smoothOpen([[cx - 0.44 * W, ch - 0.38 * HH], [cx - 0.1 * W, ch - 0.56 * HH], [cx + 0.3 * W, ch - 0.48 * HH]], 8), 8 * u, capLit);
    });
    // brim: rounded tongue in front (above the eyebrows)
    const brim = smoothClosed([[cx - 0.44 * W, ch], [cx + 0.46 * W, ch + 0.02 * HH], [cx + 0.36 * W, ch + 0.16 * HH], [cx, ch + 0.2 * HH], [cx - 0.36 * W, ch + 0.15 * HH]], 8);
    shape(p, brim, shade(capCol, 0.86), capSh, ow, thick);
    p.dot(cx, ch - 0.66 * HH, 6 * u, capSh);
  }
  void g;
};

/** draw the whole character sheet (1080 x 1920) onto a 2D context */
export const drawSheet = (g: CanvasRenderingContext2D, W: number, H: number) => {
  // paper background
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#f7efdd"); bg.addColorStop(1, "#ecdcc0");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // faint grid dots
  g.fillStyle = "rgba(140,110,80,0.10)";
  for (let y = 40; y < H; y += 40) for (let x = 40; x < W; x += 40) g.fillRect(x, y, 2, 2);
  // header
  g.fillStyle = "#241726"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = "800 46px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  g.fillText("HOJA DE PERSONAJES", W / 2, 96);
  g.font = "600 24px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.fillStyle = "#6a4a3a";
  g.fillText("estilo cartoon 3D · contorno de tinta · cuerpo realista y estilizado", W / 2, 134);

  const cells: { fig: FigureSpec; x: number; y: number; label: string; sub: string }[] = [
    { fig: FIG.you, x: 40, y: 170, label: "TÚ · 16 años", sub: "ropa de calle · sudadera · pelo rubio · ojos azules" },
    { fig: FIG.brother, x: 550, y: 170, label: "TU HERMANO · 21 años", sub: "más alto y ancho · chupa, vaqueros y barba de días" },
    { fig: FIG.scoutNote, x: 40, y: 1000, label: "OJEADOR 1", sub: "cazadora · libreta en una mano, bolígrafo en la otra" },
    { fig: FIG.scoutPoint, x: 550, y: 1000, label: "OJEADOR 2", sub: "abrigo, bufanda y gorra plana · el que señala" },
  ];
  const cellW = 490, cellH = 790;
  for (const c of cells) {
    // card
    g.save();
    g.shadowColor = "rgba(60,36,40,0.22)"; g.shadowBlur = 24; g.shadowOffsetY = 10;
    g.fillStyle = "#fbf6ea";
    roundRect(g, c.x, c.y, cellW, cellH, 26); g.fill();
    g.restore();
    // soft floor shadow under the feet
    const fx = c.x + cellW / 2, fy = c.y + cellH - 78;
    const sg = g.createRadialGradient(fx, fy, 6, fx, fy, 170);
    sg.addColorStop(0, "rgba(70,44,50,0.36)"); sg.addColorStop(1, "rgba(70,44,50,0)");
    g.save(); g.translate(fx, fy); g.scale(1, 0.2); g.translate(-fx, -fy); g.fillStyle = sg; g.beginPath(); g.arc(fx, fy, 170, 0, Math.PI * 2); g.fill(); g.restore();
    // figure: design 600x1000 -> cell (scale to fit height ~ 640)
    const sc = 0.70, dw = 600 * sc, dh = 1000 * sc;
    g.save();
    g.translate(c.x + cellW / 2 - dw / 2, c.y + 22);
    g.scale(sc, sc);
    drawFigureV2(new Pen(g), c.fig);
    g.restore();
    // label
    g.fillStyle = "#241726"; g.font = "800 30px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.textAlign = "center";
    g.fillText(c.label, c.x + cellW / 2, c.y + cellH - 30);
    g.fillStyle = "#6a4a3a"; g.font = "500 19px 'Helvetica Neue', Helvetica, Arial, sans-serif";
    g.fillText(c.sub, c.x + cellW / 2, c.y + cellH - 6);
  }
  // footer note
  g.fillStyle = "rgba(60,44,50,0.65)"; g.font = "500 19px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.textAlign = "center";
  g.fillText("proporciones realistas · brazos y piernas con volumen · ojos con forma · Modo Carrera", W / 2, H - 16);
};

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
