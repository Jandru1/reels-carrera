// Our cast as lit flat sprites in the 3D world (prueba C): the runner (side view, run cycle), the two scouts
// sitting in the stand (front view: notebook + pen / pointing arm), dust puffs and painted tree billboards.
// Cards are yaw-only billboards shaded by cardShade() and live on the NOINK layer so the world ink pass never outlines them.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, KIT, SCOUT_NOTE, SCOUT_POINT, fxDust, fxTree, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import { FPS, SHOTS, BOY, SCOUTS, boyX, runPhase, boyExpr, actA, actB, ballAt, clamp01 } from "./story";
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
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_TREE = 1;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

/** lit flat character: cardShade() material, receives shadows, casts its silhouette when world.ts says so */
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
/** unlit card: hard cut-out (painted trees) or soft see-through (dust) or a multiply ground blob */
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

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, 60) : v));
const tier = (d: number, big = 1): [number, number, number] =>
  d < 3.4 ? [1800 * big, 3000 * big, 3.0 * big] : d < 7 ? [1080 * big, 1800 * big, 1.8 * big] : d < 16 ? [540 * big, 900 * big, 0.9 * big] : [270 * big, 450 * big, 0.45 * big];

/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = cam.sun.dot(cam.right) * (mirror ? -1 : 1), sy = -cam.sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- life: blinks + reactions ----------------
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - ts + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};

// ---------------- cast ----------------
const boyTier = (f: number, cam: CamInfo): number => cam.pos.distanceTo(new THREE.Vector3(boyX(f / FPS), 1.1, BOY.z));

/** the runner (side view, run cycle) at global frame f (needed for keying: shot 4 is a close-up -> bigger canvas) */
const runner = (f: number, t: number, cam: CamInfo, out: Stage, close: boolean) => {
  const x = boyX(t), z = BOY.z, y = 0, sc = BOY.scale;
  const dx = -1, dz = 0;
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  const side = c < 0.57, mirror = dx * cam.right.x + dz * cam.right.z < 0;
  const d = cam.pos.distanceTo(new THREE.Vector3(x, y + 1.0, z)) / sc;
  const [w, h, k] = close ? tier(d, 1.25) : tier(d);
  const light = light2D(cam, mirror && side), seed = 4;
  const expr = boyExpr(f) as Expr, blink = lidAt(t, 7, [398]);
  // slow pose drift so consecutive run cycles never look identical (stride lift, lean and arm swing breathe a little)
  const so: SideOpts = { phase: runPhase(t), expr, mode: "run", blink, stride: 1, pose: 0.5 + 0.5 * Math.sin(t * 1.15 + 0.4), light, seed };
  const fo: FrontOpts = { expr, mode: "stand", blink, light, seed, look: 0 };
  const f2: FrontOpts = { ...fo }, s2: SideOpts = { ...so };
  const key = side ? `S|kit|${fkey(s2)}` : `F|kit|${fkey(f2)}`;
  out.places.push({ key, x, y, z, scale: sc, mirror: mirror && side, size: [w, h, k], draw: (p) => (side ? bodySide(p, KIT, s2) : bodyFront(p, KIT, f2)) });
  // dust puffs kicked up at each footfall (footfalls at runPhase 0 and 0.5); life 0.6 s
  const cyc = (BOY.v * t) / runCycleLen(); // footfalls elapsed (one every half cycle)
  for (let n = 0; n < 3; n++) {
    // time since the n-th previous footfall
    const kf = Math.floor(cyc) - n, ts = (kf * runCycleLen()) / BOY.v;
    const age = t - ts;
    if (age < 0 || age > 0.6) continue;
    const u = age / 0.6, bx = BOY.x0 - BOY.v * ts;
    const px = bx + 0.28 + 0.55 * u - 0.1 * n, py = 0.06 + 0.42 * u, sz = 0.42 + 0.62 * u;
    out.fx.push({ key: `dust|${q(u, 24)}|${n}`, cw: 256, ch: 256, draw: (p) => fxDust(p, q(u, 24)), x: px, y: py, z: z - 0.12 + 0.06 * n, w: sz, h: sz, soft: true, rot: -0.25 + 0.08 * n });
  }
};
const runCycleLen = () => ((BOY.S / 2 / 0.3) * SU * BOY.scale) / 2; // metres per step (half cycle)

const scouts = (f: number, t: number, cam: CamInfo, out: Stage) => {
  const [A, B] = SCOUTS;
  const a = actA(f), b = actB(f);
  // notebook scout (left)
  {
    const d = cam.pos.distanceTo(new THREE.Vector3(A.x, A.y + 1.0, A.z));
    const [w, h, k] = tier(d, 1.25);
    const light = light2D(cam, false), seed = 2;
    const fo: FrontOpts = { mode: "sit", expr: a.expr as Expr, look: a.look, blink: lidAt(t, 1, [326, 342]), headTilt: a.headTilt, notebook: q(a.notebook, 40), write: q(a.write, 30), light, seed, facing: 0 };
    const f2: FrontOpts = { ...fo };
    out.places.push({ key: `F|sn|${fkey(f2)}`, x: A.x, y: A.y, z: A.z, mirror: false, size: [w, h, k], draw: (p) => bodyFront(p, SCOUT_NOTE, f2) });
  }
  // pointing scout (right)
  {
    const d = cam.pos.distanceTo(new THREE.Vector3(B.x, B.y + 1.0, B.z));
    const [w, h, k] = tier(d, 1.25);
    const light = light2D(cam, false), seed = 5;
    const fo: FrontOpts = { mode: "sit", expr: b.expr as Expr, look: b.look, blink: lidAt(t, 3, [294, 334]), headTilt: b.headTilt, point: q(b.point, 40), light, seed, facing: 0 };
    const f2: FrontOpts = { ...fo };
    out.places.push({ key: `F|sp|${fkey(f2)}`, x: B.x, y: B.y, z: B.z, mirror: false, size: [w, h, k], draw: (p) => bodyFront(p, SCOUT_POINT, f2) });
  }
};

/** painted tree billboards around the village (unlit: dusk silhouette tones) */
const TREES: [number, number, number, number, number][] = [
  // x, z, height (m), seed, variant
  [-24, 36, 7.5, 1, 0], [-28.5, 44, 9, 2, 1], [22, 34, 8, 3, 0], [26.5, 41, 10, 4, 1], [-9, 44, 8.5, 5, 0], [12, 46, 9.5, 6, 1],
  [-36, 30, 8, 7, 0], [34, 33, 7.5, 8, 0], [3, 49, 10, 9, 1], [-18, 58, 11, 10, 1], [18, 60, 10.5, 11, 0], [-42, 40, 9, 12, 1],
  [42, 44, 9, 13, 0], [-30, 18, 6, 14, 1], [32, 20, 6.5, 15, 0],
];
const treeFx = (t: number, out: Stage) => {
  for (const [x, z, hgt, seed, v] of TREES) {
    const sway = 0.012 * Math.sin(t * 0.9 + seed);
    out.fx.push({ key: `tree|${seed}|${v}`, cw: 300, ch: 420, draw: (p) => (v ? fxTree(p, seed, ["#4a4350", "#5e5a4a", "#8a6a4c"]) : fxTree(p, seed, ["#37413c", "#4c5a40", "#7a6a48"])),
      x, y: hgt * 0.5 - 0.2, z, w: hgt * 0.72, h: hgt, rot: sway });
  }
};

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const t = f / FPS, out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  treeFx(t, out);
  if (id <= 2 || id === 4) runner(f, t, cam, out, id === 4);
  if (id === 1 || id === 3) scouts(f, t, cam, out);
  void s; void ballAt; void clamp01;
  return out;
};
