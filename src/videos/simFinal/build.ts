// Geometry + painted-texture helpers for the dirt-pitch scene (prueba C). Compact version of the bridge build.ts:
// Batch merges static pieces per material, every material is two-tone via lam() (shade.ts).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};
const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + key.charCodeAt(0)));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};
export const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
export const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) =>
  quad(V(x0, dy, z1), V(x1, dy, z1), V(x1, dy, z0), V(x0, dy, z0), u, v);
export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- painted textures ----------------
const blotch = (g: CanvasRenderingContext2D, r: () => number, n: number, cols: string[], r0: number, r1: number, W: number, H: number) => {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, rad = r0 + r() * (r1 - r0);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = cols[Math.floor(r() * cols.length)];
    gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
};

/** dry grass / scrub around the pitch (tiling 512 px = 6 m) */
export const grassField = () => ctex("pc_grassField", 512, 512, (g, r) => {
  g.fillStyle = "#8f8f4c"; g.fillRect(0, 0, 512, 512);
  blotch(g, r, 90, ["rgba(120,128,62,0.55)", "rgba(158,140,78,0.5)", "rgba(96,112,54,0.5)", "rgba(176,150,84,0.45)", "rgba(74,98,50,0.45)"], 20, 80, 512, 512);
  for (let i = 0; i < 2400; i++) { // blade strokes
    const x = r() * 512, y = r() * 512, l = 3 + r() * 6;
    g.strokeStyle = r() < 0.5 ? "rgba(60,84,44,0.55)" : "rgba(190,170,100,0.5)";
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke();
  }
});

/** the dirt pitch itself: one big painting 2048 x 1024 for the whole 92 x 46 m field (x along u, z along v).
 *  Worn ochre earth, darker damp patches, straw tufts, and chalk lines: boundary, halfway, centre circle, boxes, spots. */
export const PITCH = { x0: -50, x1: 50, z0: -32, z1: 32 };
export const dirtPitch = () => ctex("pc_dirtPitch", 2048, 1024, (g, r) => {
  const W = 2048, H = 1024;
  const ux = (x: number) => ((x - PITCH.x0) / (PITCH.x1 - PITCH.x0)) * W, vz = (z: number) => ((z - PITCH.z0) / (PITCH.z1 - PITCH.z0)) * H;
  const sx = W / (PITCH.x1 - PITCH.x0), sz = H / (PITCH.z1 - PITCH.z0); // px per metre (22.3 / 22.3)
  g.fillStyle = "#b98a5a"; g.fillRect(0, 0, W, H);
  // big tonal patches (earth is never flat)
  blotch(g, r, 160, ["rgba(158,112,68,0.55)", "rgba(202,158,104,0.5)", "rgba(140,100,62,0.5)", "rgba(210,170,116,0.45)", "rgba(128,116,72,0.4)"], 60, 260, W, H);
  // worn grass strip at the edges (scrub creeping in)
  for (const [ex, col] of [[0, "rgba(96,112,54,0.75)"], [H, "rgba(96,112,54,0.75)"]] as const) {
    const gr = g.createLinearGradient(0, ex, 0, ex === 0 ? 70 : H - 70);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(96,112,54,0)");
    g.fillStyle = gr; g.fillRect(0, ex === 0 ? 0 : H - 70, W, 70);
  }
  for (const [ex, col] of [[0, "rgba(96,112,54,0.75)"], [W, "rgba(96,112,54,0.75)"]] as const) {
    const gr = g.createLinearGradient(ex, 0, ex === 0 ? 60 : W - 60, 0);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(96,112,54,0)");
    g.fillStyle = gr; g.fillRect(ex === 0 ? 0 : W - 60, 0, 60, H);
  }
  // scrub tufts along perimeter
  for (let i = 0; i < 900; i++) {
    const edge = Math.floor(r() * 4), t = r();
    let x = 0, y = 0, d = 6 + r() * 40;
    if (edge === 0) { x = t * W; y = d; } else if (edge === 1) { x = t * W; y = H - d; } else if (edge === 2) { x = d; y = t * H; } else { x = W - d; y = t * H; }
    g.fillStyle = r() < 0.5 ? "rgba(84,104,50,0.7)" : "rgba(120,128,62,0.6)";
    g.beginPath(); g.ellipse(x, y, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill();
  }
  // pebbles + straw
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = r() * H, rr = 0.8 + r() * 2.4;
    g.fillStyle = r() < 0.45 ? "rgba(92,66,44,0.5)" : r() < 0.8 ? "rgba(226,196,150,0.5)" : "rgba(244,224,180,0.55)";
    g.beginPath(); g.ellipse(x, y, rr * 1.4, rr, r() * 3, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 700; i++) {
    const x = r() * W, y = r() * H, a = r() * Math.PI, l = 4 + r() * 12;
    g.strokeStyle = "rgba(226,200,140,0.45)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // faint worn running lanes
  g.strokeStyle = "rgba(214,176,128,0.25)"; g.lineWidth = 22;
  g.beginPath(); g.moveTo(0, vz(4)); g.bezierCurveTo(W * 0.3, vz(2), W * 0.7, vz(6), W, vz(3)); g.stroke();
  // ---- chalk lines (dry, broken, worn) ----
  const chalk = (draw: () => void) => {
    g.save();
    g.strokeStyle = "rgba(246,238,222,0.86)"; g.lineCap = "round";
    g.setLineDash([34, 3, 60, 2, 22, 4, 80, 2]);
    g.lineWidth = 0.16 * sx; draw();
    g.restore();
  };
  const LX0 = ux(-44), LX1 = ux(44), LZ0 = vz(-21), LZ1 = vz(21), CX = ux(0), CZ = vz(0);
  chalk(() => { g.strokeRect(LX0, LZ0, LX1 - LX0, LZ1 - LZ0); });
  chalk(() => { g.beginPath(); g.moveTo(CX, LZ0); g.lineTo(CX, LZ1); g.stroke(); });
  chalk(() => { g.beginPath(); g.ellipse(CX, CZ, 5.5 * sx, 5.5 * sz, 0, 0, Math.PI * 2); g.stroke(); });
  chalk(() => { g.beginPath(); g.ellipse(CX, CZ, 0.3 * sx, 0.3 * sz, 0, 0, Math.PI * 2); g.fillStyle = "rgba(246,238,222,0.86)"; g.fill(); });
  for (const s of [-1, 1]) { // penalty + goal areas
    chalk(() => { g.strokeRect(Math.min(LX0, LX0 + s * 14.5 * sx), vz(-18), 14.5 * sx, 36 * sz); });
    chalk(() => { g.strokeRect(Math.min(LX0, LX0 + s * 5 * sx), vz(-9), 5 * sx, 18 * sz); });
    chalk(() => { g.beginPath(); g.ellipse(LX0 + s * 10 * sx, CZ, 0.25 * sx, 0.25 * sz, 0, 0, Math.PI * 2); g.fillStyle = "rgba(246,238,222,0.86)"; g.fill(); });
  }
  // dust scuffs over the lines so they sit in the dirt
  blotch(g, r, 120, ["rgba(170,124,78,0.28)", "rgba(190,146,96,0.25)"], 20, 70, W, H);
});

export const concrete = () => ctex("pc_concrete", 512, 512, (g, r) => {
  g.fillStyle = "#a6a6a8"; g.fillRect(0, 0, 512, 512);
  // fine speckle + faint vertical weather streaks (no round blotches: they read as stains on the steps)
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(86,82,78,0.22)" : "rgba(226,222,214,0.22)"; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 26; i++) { const x = r() * 512, w = 6 + r() * 30, gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(70,66,64,0.07)"); gr.addColorStop(0.7, "rgba(70,66,64,0.02)"); gr.addColorStop(1, "rgba(70,66,64,0)"); g.fillStyle = gr; g.fillRect(x, 0, w, 512); }
  // slab joints (one per texture: boxGeo tiles per metre, joints every 2.6 m on the stand)
  g.strokeStyle = "rgba(64,60,58,0.55)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509);
});

export const roofTex = () => ctex("pc_roof", 256, 256, (g, r) => {
  g.fillStyle = "#b06a48"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 16; x++) {
    const px = x * 16 + (y % 2) * 8, py = y * 13, k = r();
    g.fillStyle = k < 0.33 ? "#bb7552" : k < 0.66 ? "#a8644a" : "#995a44";
    g.fillRect(px + 0.8, py + 0.8, 14.4, 11.4);
    g.fillStyle = "rgba(70,40,36,0.3)"; g.fillRect(px, py + 11, 16, 2);
  }
});

/** goal net: transparent grid (alphaTest cut-out) */
export const netTex = () => ctex("pc_net", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(244,240,230,0.95)"; g.lineWidth = 7;
  for (let i = 0; i <= 4; i++) { const p = i * 64; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); }
});

/** classic football: white with dark navy-black pentagon patches (equirect on a sphere) */
export const ballTex = () => ctex("pc_ball", 512, 256, (g, r) => {
  g.fillStyle = "#f2efe6"; g.fillRect(0, 0, 512, 256);
  blotch(g, r, 30, ["rgba(200,190,170,0.35)", "rgba(150,130,108,0.3)"], 10, 40, 512, 256); // mud stains
  const pent = (cx: number, cy: number, rad: number, rot: number) => {
    g.beginPath();
    for (let i = 0; i < 5; i++) { const a = rot + (i / 5) * Math.PI * 2, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 1.05; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fillStyle = "#20232c"; g.fill();
  };
  for (let i = 0; i < 6; i++) pent(24 + i * 88, 64 + (i % 2) * 128, 30, i * 0.7);
  for (let i = 0; i < 5; i++) pent(68 + i * 88, 192 - (i % 2) * 128, 30, i * 0.9 + 0.4);
  for (let i = 0; i < 4; i++) pent(44 + i * 128, 128, 26, i * 0.5);
  // painted spherical shading (the ball is an unlit mesh): warm light from upper left, plum shade lower right
  let gr = g.createRadialGradient(150, 70, 30, 256, 128, 300);
  gr.addColorStop(0, "rgba(255,236,200,0.35)"); gr.addColorStop(0.45, "rgba(255,220,170,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(40,26,48,0.45)"); gr.addColorStop(0.35, "rgba(40,26,48,0)"); gr.addColorStop(0.7, "rgba(40,26,48,0)"); gr.addColorStop(1, "rgba(40,26,48,0.55)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
});

export const cloudTex = (seed: number, lit: string, mid: string, shade: string) => ctex(`pc_cloud_${lit}_${seed}`, 1024, 512, (g) => {
  const r = rng(seed * 7919 + 17);
  const U = (a: number, b: number) => a + r() * (b - a);
  const W = 1024, H = 512, base = 400, n = 6 + Math.floor(r() * 4), lobes: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = (60 + 110 * Math.sin(Math.PI * t) ** 0.8) * U(0.75, 1.15); lobes.push({ x: 150 + t * 724 + U(-30, 30), y: base - rad * U(0.35, 0.65), r: rad }); }
  for (let i = 0; i < Math.floor(n / 2); i++) { const t = U(0.25, 0.75), rad = U(60, 110); lobes.push({ x: 150 + t * 724, y: base - 150 - rad * U(0.3, 0.7), r: rad }); }
  const layer = (dx: number, dy: number, k: number, col: string, blur: number) => {
    g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath();
    for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, Math.PI * 2); }
    g.fill(); g.restore();
  };
  layer(0, 0, 1.0, shade, 6); layer(-0.04, -0.12, 0.9, mid, 8); layer(-0.1, -0.26, 0.72, lit, 10);
  g.globalCompositeOperation = "destination-in";
  const m = g.createLinearGradient(0, base - 18, 0, base + 6);
  m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = m; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
});

// ===================== SimFinal: floodlit night stadium textures =====================
/** pitch 2048 x 1024 for the whole 100 x 64 m field: mowing stripes, lush green, crisp white lines */
export const nightPitch = () => ctex("sf_nightPitch", 2048, 1024, (g, r) => {
  const W = 2048, H = 1024;
  const ux = (x: number) => ((x - PITCH.x0) / (PITCH.x1 - PITCH.x0)) * W, vz = (z: number) => ((z - PITCH.z0) / (PITCH.z1 - PITCH.z0)) * H;
  const sx = W / (PITCH.x1 - PITCH.x0), sz = H / (PITCH.z1 - PITCH.z0);
  g.fillStyle = "#3f9148"; g.fillRect(0, 0, W, H);
  // mowing stripes along x (bands of 6.25 m)
  for (let i = 0; i < 16; i++) {
    const x0 = (i / 16) * W, x1 = ((i + 1) / 16) * W;
    g.fillStyle = i % 2 ? "#4ea556" : "#3a8a42"; g.fillRect(x0, 0, x1 - x0, H);
  }
  blotch(g, r, 140, ["rgba(70,150,74,0.35)", "rgba(110,176,92,0.3)", "rgba(52,116,60,0.35)", "rgba(130,186,98,0.22)"], 50, 220, W, H);
  for (let i = 0; i < 5200; i++) { // grass speckle
    const x = r() * W, y = r() * H;
    g.fillStyle = r() < 0.5 ? "rgba(40,96,50,0.35)" : "rgba(150,200,120,0.3)";
    g.fillRect(x, y, 1 + r() * 2.5, 1 + r() * 1.5);
  }
  // worn patches: goalmouths and the centre
  for (const [px, py, pr, col] of [[ux(-48), vz(0), 130, "rgba(150,140,92,0.4)"], [ux(48), vz(0), 130, "rgba(150,140,92,0.4)"], [ux(0), vz(0), 90, "rgba(140,150,92,0.3)"]] as const) {
    const gr = g.createRadialGradient(px, py, 4, px, py, pr);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(150,140,92,0)");
    g.save(); g.translate(px, py); g.scale(1, 0.62); g.translate(-px, -py); g.fillStyle = gr; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill(); g.restore();
  }
  // lines
  g.strokeStyle = "rgba(248,250,246,0.95)"; g.lineCap = "butt"; g.lineJoin = "miter"; g.lineWidth = 0.14 * sx;
  const LX0 = ux(-50), LX1 = ux(50), LZ0 = vz(-32), LZ1 = vz(32), CX = ux(0), CZ = vz(0);
  g.strokeRect(LX0 + g.lineWidth / 2, LZ0 + g.lineWidth / 2, LX1 - LX0 - g.lineWidth, LZ1 - LZ0 - g.lineWidth);
  g.beginPath(); g.moveTo(CX, LZ0); g.lineTo(CX, LZ1); g.stroke();
  g.beginPath(); g.ellipse(CX, CZ, 9.15 * sx, 9.15 * sz, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(CX, CZ, 0.3 * sx, 0.3 * sz, 0, 0, Math.PI * 2); g.fillStyle = "rgba(248,250,246,0.95)"; g.fill();
  for (const s of [-1, 1]) {
    const gx = s > 0 ? LX1 : LX0, d = -s;
    // penalty area 16.5 x 40.32, goal area 5.5 x 18.32
    g.strokeRect(Math.min(gx, gx + d * 16.5 * sx), vz(-20.16), 16.5 * sx, 40.32 * sz);
    g.strokeRect(Math.min(gx, gx + d * 5.5 * sx), vz(-9.16), 5.5 * sx, 18.32 * sz);
    // penalty spot + arc
    const px = gx + d * 11 * sx;
    g.beginPath(); g.ellipse(px, CZ, 0.25 * sx, 0.25 * sz, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(px, CZ, 9.15 * sx, 9.15 * sz, 0, s > 0 ? Math.PI * 0.56 : Math.PI * 1.56 - Math.PI, s > 0 ? Math.PI * 1.44 : Math.PI * 0.44, s > 0); g.stroke();
  }
  for (const ssx of [-1, 1]) for (const ssz of [-1, 1]) {
    g.beginPath(); g.ellipse(ux(ssx * 50), vz(ssz * 32), 1 * sx, 1 * sz, 0, 0, Math.PI * 2); g.stroke();
  }
});

/** packed crowd tile (1024 x 512 = 10 m wide x 13 m tall = 16 seats x 14 rows). variant 0 = white home end, 1 = blaugrana away block */
export const crowdTex = (variant: number) => ctex("sf_crowd" + variant, 1024, 1024, (g, r) => {
  g.fillStyle = variant ? "#181b33" : "#161c35"; g.fillRect(0, 0, 1024, 1024);
  const home = ["#f2efe6", "#f6f3ec", "#e9e6dc", "#dfe6f2", "#cfd8ee", "#f2efe6", "#f6f3ec", "#d7dcec", "#c9a23a", "#23408f", "#f2efe6", "#e6dcc8", "#3a4058", "#2b3350", "#5a4a5a", "#7a2a3a", "#e8e2d0", "#f2efe6"];
  const away = ["#8f1f3f", "#a51d3c", "#1e3a8c", "#2647a8", "#d9c26a", "#2a4cb0", "#8f1f3f", "#1e3a8c", "#f1ede2", "#a51d3c", "#2b3350", "#5c1a30", "#2647a8"];
  const skins = ["#f2c9a0", "#e0ac7e", "#c68a5c", "#f7d7b8", "#8f5f3c", "#d9a074"];
  const hairs = ["#2a1e1a", "#4a3426", "#1a1614", "#6a4a2c", "#c9a25a", "#3a2a22", "#7a6a58"];
  const cols = 30, rows = 21, cw = 1024 / cols, rh = 1024 / rows;
  // loose patches of darker / lighter fans break the regular wall of dots
  for (let k = 0; k < 30; k++) { g.fillStyle = r() < 0.5 ? `rgba(8,10,28,${0.06 + 0.08 * r()})` : `rgba(255,240,210,${0.04 + 0.07 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 50 + 130 * r(), 26 + 70 * r(), r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5 + (j % 2 ? 0.25 : -0.25)) * cw + (r() - 0.5) * 8, y = (j + 0.6) * rh + (r() - 0.5) * 8;
    const shirt = (variant ? away : home)[Math.floor(r() * (variant ? away.length : home.length))];
    const scale = 0.84 + r() * 0.3;
    // shoulders / torso
    g.fillStyle = shirt; g.beginPath(); g.ellipse(x, y + 10 * scale, 16.5 * scale, 13 * scale, 0, Math.PI, 0); g.fill();
    g.fillStyle = "rgba(10,14,30,0.26)"; g.beginPath(); g.ellipse(x, y + 14 * scale, 16.5 * scale, 5 * scale, 0, 0, Math.PI); g.fill();
    // raised arms now and then
    if (r() < 0.18) { g.strokeStyle = shirt; g.lineWidth = 5.4 * scale; g.lineCap = "round"; g.beginPath(); const sd = r() < 0.5 ? -1 : 1; g.moveTo(x + sd * 13 * scale, y + 2 * scale); g.lineTo(x + sd * (18 + 4 * r()) * scale, y - (16 + 8 * r()) * scale); g.stroke(); }
    // scarf / flag accent
    if (r() < 0.06) { g.fillStyle = variant ? "#f1ede2" : "#d9b45a"; g.fillRect(x - 8 * scale, y + 4 * scale, 16 * scale, 3.4 * scale); }
    // head + hair
    g.fillStyle = skins[Math.floor(r() * skins.length)]; g.beginPath(); g.arc(x, y - 5 * scale, 8.4 * scale, 0, Math.PI * 2); g.fill();
    g.fillStyle = hairs[Math.floor(r() * hairs.length)]; g.beginPath(); g.arc(x, y - 7.5 * scale, 8.2 * scale, Math.PI * 1.02, Math.PI * 1.98); g.fill();
  }
  // floodlight wash: brighter near the top of the stand, dim gap between rows
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "rgba(255,244,214,0.14)"); gr.addColorStop(1, "rgba(10,14,34,0.24)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j <= rows; j++) { g.fillStyle = "rgba(8,10,26,0.2)"; g.fillRect(0, j * rh - 4, 1024, 8); }
});

/** LED advertising board strip (fictional brands, one repeat = 8 m = two 4 m panels, logical panel 4.2:1 so text is not squeezed) */
export const adTex = () => ctex("sf_ad3", 2048, 128, (g) => {
  const ads = [
    { bg: "#122450", fg: "#ffffff", ac: "#f2c230", t: "MODO CARRERA" },
    { bg: "#b3182f", fg: "#ffffff", ac: "#ffffff", t: "COPA DE EUROPA" },
  ];
  ads.forEach((ad, i) => {
    const x0 = i * 1024;
    g.save();
    g.setTransform(1024 / 420, 0, 0, 128 / 100, x0, 0); // logical 420 x 100 units per panel
    g.fillStyle = ad.bg; g.fillRect(0, 0, 420, 100);
    // simple emblem: ring + centre dot (abstract ball)
    g.strokeStyle = ad.ac; g.lineWidth = 5; g.beginPath(); g.arc(38, 50, 17, 0, Math.PI * 2); g.stroke();
    g.fillStyle = ad.ac; g.beginPath(); g.arc(38, 50, 6, 0, Math.PI * 2); g.fill();
    g.font = "900 50px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = ad.fg; g.fillText(ad.t, 232, 53, 320);
    g.fillRect(68, 82, 328, 4);
    g.restore();
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x0, 0, 4, 128); g.fillRect(x0 + 1020, 0, 4, 128);
  });
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0.14)"); gr.addColorStop(0.45, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.22)");
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 128);
});
