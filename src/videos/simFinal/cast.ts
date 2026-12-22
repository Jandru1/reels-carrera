// SimFinal cast: the NEW style-v3 characters (toonV2 drawFigureV2, ported to the animated rig) as lit flat sprites in the
// 3D stadium world. Your brother wears the all-white kit with gold trim, you the blaugrana stripes; the keeper is in
// yellow. Wide cards (1400 design units) so a falling figure or raised arms always fit. Cards are yaw-only billboards
// shaded by cardShade() and live on the NOINK layer so the world ink pass never outlines them.
import * as THREE from "three";
import { Pen } from "./toon";
import { drawFigureV2, FigureSpec, PoseV2 } from "./toonV2";
import { FPS, P1, P2, P3, P4, P6, SC, broX3, youX3, broTilt3, broPhase3, broX4, broPhase4, kickPose, broX6, clamp01, smooth, lerp, tbl, runCycleDist } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m (v2 figure ~ 725 units = 1.57 m at scale 1)
/** wide card: 1400 x 1000 design units, the 600-wide figure is drawn at design x 700 (translate +400) */
export const CARD_W = 1400, CARD_TX = 400;
const BODY = (() => { const g = new THREE.PlaneGeometry(CARD_W * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number]; cast?: boolean;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; alpha?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const q = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, 60) : v));

const LID = [0.5, 1, 1, 0.5];
export const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - ts + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * ((Math.sin(i * 127.1 + 9 * 311.7) * 43758.5453) % 1 + 1) % 1);
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    const h = Math.sin((i * 31 + n) * 127.1 + 13 * 311.7) * 43758.5453; s += Math.round(15 + 54 * (h - Math.floor(h)));
  }
  return 0;
};

// ---------------- the two brothers + keeper (style v3) ----------------
export const KIT_BARCA = { kind: "kit" as const, shirt: "#23408f", stripes: "#a51d3c", trim: "#a51d3c", shorts: "#1f3a8a", shortsTrim: "#a51d3c", socks: "#1f3a8a", socksTrim: "#a51d3c", boots: "#1a1c24", sole: "#e9e4d8" };
export const KIT_MADRID = { kind: "kit" as const, shirt: "#f7f5ef", trim: "#d9b45a", shorts: "#f1eee4", shortsTrim: "#d9b45a", socks: "#f5f2ea", socksTrim: "#d9b45a", boots: "#1a1c24", sole: "#e9e4d8", number: "9" };
export const KIT_GK = { kind: "kit" as const, shirt: "#d9c53c", trim: "#262a38", shorts: "#262a38", shortsTrim: "#d9c53c", socks: "#d9c53c", socksTrim: "#262a38", boots: "#1a1c24", sole: "#e9e4d8", number: "1" };

export const SPEC_YOU: FigureSpec = { build: "teen", skin: "#f8d5b0", hair: "crop", hairCol: "#e6bf62", hairShade: "#a97a36", hairLit: "#f6da92", iris: "#4f74c4", expr: "confident", outfit: KIT_BARCA };
export const SPEC_BRO: FigureSpec = { build: "athletic", skin: "#f3cba2", hair: "tousled", hairCol: "#3a2a22", hairShade: "#1f1614", hairLit: "#6a4e3c", iris: "#4a3226", expr: "smirk", stubble: true, outfit: KIT_MADRID };
export const SPEC_GK: FigureSpec = { build: "adult", skin: "#e9bf98", hair: "crop", hairCol: "#4a3426", hairShade: "#2a1a14", hairLit: "#7a5a44", iris: "#4a3226", expr: "stern", outfit: KIT_GK };

/** metres per second covered by one run cycle of the v2 rig (one footfall per half cycle; legs ~0.66*scale m) */
export const runDist = (scale: number) => 1.45 * scale;

const tierK = (d: number, big = 1) => Math.min(3.2, (d < 2.8 ? 3.2 : d < 4 ? 2.7 : d < 7 ? 1.9 : d < 16 ? 1.0 : 0.5) * big * 0.8);

const figure = (out: Stage, idKey: string, spec: FigureSpec, x: number, z: number, sc: number, pose: PoseV2, expr: FigureSpec["expr"], cam: CamInfo, big = 1.2) => {
  const d = cam.pos.distanceTo(new THREE.Vector3(x, 1.0 * sc, z)) / sc;
  const k = tierK(d, big);
  const w = Math.round(CARD_W * k), h = Math.round(1000 * k);
  const sp: FigureSpec = { ...spec, expr, pose };
  out.places.push({
    key: `V|${idKey}|${expr}|${fkey(pose)}`, x, y: 0, z, scale: sc, size: [w, h, k],
    draw: (p) => { p.g.translate(CARD_TX, 0); drawFigureV2(p, sp); },
  });
};

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] };
  if (id === 1) {
    // HOOK: close-up of your brother's face looking straight at you; the smirk grows into a grin, a slow lean of the head
    const poseB: PoseV2 = {
      tilt: tbl([[0, -1.5], [20, 1.2], [40, -0.6], [58, 1.6], [66, 0.8]], f),
      headTilt: tbl([[0, -4], [24, 3], [46, -2], [66, 2]], f),
      blink: lidAt(t, 3, [16, 42]), look: 0,
    };
    figure(out, "bro", SPEC_BRO, P1.bx, P1.bz, SC.bro, poseB, f < 22 ? "smirk" : "grin", cam, 1.3);
  } else if (id === 2) {
    // short aerial: the two of them face off at the centre circle
    figure(out, "bro", SPEC_BRO, P2.bro[0], P2.bro[1], SC.bro, { blink: lidAt(t, 3), tilt: 2 }, "smirk", cam);
    figure(out, "you", SPEC_YOU, P2.you[0], P2.you[1], SC.you, { blink: lidAt(t, 7), tilt: -2 }, "confident", cam);
  } else if (id === 3) {
    // the lateral duel: he comes in from the right with the ball, feints right, you bite and slide; he chops it left and bursts past
    const runningB = f <= 156 || f > 186;
    const shaping = f > 156 && f <= 186;
    const poseB: PoseV2 = {
      tilt: broTilt3(f), run: runningB ? broPhase3(f) : undefined,
      armL: shaping ? 0.32 : undefined, armR: shaping ? 0.26 : undefined,
      bob: shaping ? 3 * Math.sin(f * 0.7) : undefined,
      blink: lidAt(t, 3, [170]), look: -0.35,
    };
    figure(out, "bro", SPEC_BRO, broX3(f), P3.broZ, SC.bro, poseB, f < 184 ? "smirk" : "grin", cam, 1.2);
    const tiltY = [[126, 0], [154, 0], [158, -4], [164, 8], [172, 16], [178, 30], [184, 50], [192, 60], [234, 62]] as [number, number][];
    const falling = f >= 170;
    const fu = smooth((f - 172) / 16);
    const liftY: [number, number] = [lerp(0, 92, fu), lerp(0, 62, fu)];
    const stepY: [number, number] = [lerp(0, -42, fu), lerp(0, 32, fu)];
    const armY = falling ? lerp(0.1, 0.8, smooth((f - 168) / 12)) : 0.08;
    const poseY: PoseV2 = {
      tilt: tbl(tiltY, f), pivotX: 22, lift: f >= 172 ? liftY : undefined, stepX: f >= 172 ? stepY : undefined,
      armL: armY, armR: armY * 0.9, bob: f < 154 ? 2.5 * Math.sin(f * 0.55) : undefined,
      blink: lidAt(t, 7, [170]), look: -0.3, headTilt: falling ? 10 : 0,
    };
    figure(out, "you", SPEC_YOU, youX3(f), P3.youZ, SC.you, poseY, f < 166 ? "stern" : "shock", cam, 1.15);
    // footfall dust while he bursts away + the turf spray of your fall
    const rd = runCycleDist(SC.bro);
    for (let n = 0; n < 2; n++) {
      const cyc = (P3.broStand - broX3(f)) / rd, kf = Math.floor(cyc) - n, stepD = rd / 2;
      const ts = P3.broStand - kf * stepD, age = ts - broX3(f);
      if (f <= 186 || age < 0 || age > 1.7) continue;
      const u = age / 1.7;
      out.fx.push({ key: `dust|${q(age / 0.05, 24)}|${n}`, cw: 128, ch: 128, draw: (p) => fxTurf(p, age / 0.05), x: ts - 0.1 - 0.3 * u, y: 0.05 + 0.3 * u, z: P3.broZ + 0.15, w: 0.35 + 0.5 * u, h: 0.35 + 0.5 * u, soft: true, rot: -0.2 });
    }
  } else if (id === 4) {
    // he drives at the lens with the ball, plants and strikes: the ball rockets past the camera
    const kicking = f >= P4.kickF;
    const kp = kickPose(f);
    const poseB: PoseV2 = kicking
      ? { kick: kp, tilt: tbl([[249, 0], [253, -10], [274, -4]], f), armL: 0.35 * kp, armR: 0.45 * kp, blink: lidAt(t, 3) }
      : { run: broPhase4(f), tilt: tbl([[234, 4], [242, 4], [249, 0]], f), blink: lidAt(t, 3) };
    figure(out, "bro", SPEC_BRO, broX4(f), P4.z, SC.bro, poseB, f < 247 ? "smirk" : f < 258 ? "stern" : "grin", cam, 1.3);
    const rd = runCycleDist(SC.bro);
    for (let n = 0; n < 2; n++) {
      const cyc = (broX4(f) - P4.x0) / rd, kf = Math.floor(cyc) - n, stepD = rd / 2;
      const ts = P4.x0 + kf * stepD, age = broX4(f) - ts;
      if (f > P4.kickF || age < 0 || age > 1.7) continue;
      const u = age / 1.7;
      out.fx.push({ key: `dust|${q(age / 0.05, 24)}|${n}`, cw: 128, ch: 128, draw: (p) => fxTurf(p, age / 0.05), x: ts + 0.1 + 0.3 * u, y: 0.05 + 0.3 * u, z: P4.z + 0.15, w: 0.35 + 0.5 * u, h: 0.35 + 0.5 * u, soft: true, rot: 0.2 });
    }
  } else if (id === 5) {
    // beside the goal: the keeper dives helplessly toward the far corner as the ball flies in
    const dive = smooth((f - 278) / 14);
    const poseG: PoseV2 = {
      tilt: tbl([[274, -4], [280, -14], [286, -36], [294, -56], [352, -60]], f),
      lift: f >= 278 ? [lerp(0, 110, dive), lerp(0, 68, dive)] : undefined,
      stepX: f >= 278 ? [lerp(0, -52, dive), lerp(0, 32, dive)] : undefined,
      armL: tbl([[274, 0.15], [292, 0.9]], f), armR: tbl([[274, 0.15], [298, 0.6]], f), blink: 0,
      bob: f < 278 ? 2 * Math.sin(f * 0.55) : undefined,
    };
    figure(out, "gk", SPEC_GK, 49.45, lerp(0.85, 1.45, dive), SC.gk, poseG, "shock", cam, 1.0);
  } else {
    // celebration: he runs at the lens with the fist up, laughing; behind him you get back up off the turf and watch
    const wv = Math.sin((f - 352) * 0.42);
    figure(out, "bro", SPEC_BRO, broX6(f), P6.broZ, SC.bro, { run: (f - 352) / 11, armR: 0.96, wave: wv, armL: 0.18 + 0.08 * wv, tilt: 3 * Math.sin((f - 352) * 0.21), blink: lidAt(t, 3, [416]), look: -0.2, headTilt: 3 * wv }, f < 418 ? "laugh" : "grin", cam, 1.3);
    const tl: [number, number][] = [[352, 58], [362, 58], [374, 46], [388, 30], [402, 16], [416, 9], [450, 4]];
    const kf = tbl(tl, f) / 58; // 1 = flat on the turf, 0 = standing
    const poseY: PoseV2 = {
      tilt: tbl(tl, f), pivotX: 38,
      lift: [lerp(0, 86, kf), lerp(0, 58, kf)], stepX: [lerp(0, -38, kf), lerp(0, 30, kf)],
      armL: tbl([[352, 0.35], [364, 0.35], [384, 0.5], [402, 0.25], [450, 0.12]], f),
      armR: tbl([[352, 0.55], [382, 0.55], [404, 0.22], [450, 0.1]], f),
      headTilt: tbl([[352, 10], [404, 6], [450, 3]], f), blink: lidAt(t, 7, [386, 428]), look: 0.25,
    };
    figure(out, "you", SPEC_YOU, P6.youX, P6.youZ, SC.you, poseY, f < 408 ? "dazed" : "stern", cam, 1.15);
  }
  return out;
};

/** little turf/dust puffs: stage index 0..6 as age grows */
export const fxTurf = (p: Pen, age: number) => {
  // white-ish puff with a dark ink edge, fading as it grows (alpha on the card)
  const a = clamp01(1 - age / 6.5);
  p.g.globalAlpha = a;
  for (const [dx, dy, r] of [[0, 0, 26], [-18, 8, 18], [16, 10, 16], [-6, -14, 15], [10, -8, 13]] as [number, number, number][]) {
    p.ell(64 + dx, 64 + dy * 0.8, r * (1 + age * 0.07), r * (0.85 + age * 0.06), "#dfe6e0", 3.5);
  }
  p.g.globalAlpha = 1;
};
