// "Prueba de estilo C — motion comic 2.5D": 15 s (450 f @ 30 fps), 1080x1920.
// AI illustrations in modern graphic-novel style used as flat layers at different depths in three.js:
//   - real perspective parallax (camera travels sideways in the field shot, dollies in on the stand),
//   - floating golden dust as THREE.Points at 3 depths (near/mid/far) + sunset light leak, vignette, paper grain,
//   - impact panels with slow zoom, ink+white speed lines (boiling every 2 f), Ben-Day halftone dots and 2-frame
//     white flashes on entry/exit, synced with synthesized impact hits (public/prueba_C/sfx.wav).
// Layer / camera math lives in update() as pure functions of the frame (deterministic, no timers / Math.random).
import React, { useMemo } from "react";
import * as THREE from "three";
import {
  AbsoluteFill, Audio, Easing, Img, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  EV, FOV, POSE_F, SHOT, TOTAL, clamp01, easeOut, flashAt, lerp, seg, shotAt, smooth, visH, visW,
} from "./timeline";

export const MOTIONCOMIC_FRAMES = TOTAL;
export const MOTIONCOMIC_FPS = 30;

const DIR = "prueba_C/";
const FILES = {
  closeup: "11_closeup_cara.png",
  field: "02_fondo_campo.png",
  stand: "03b_fondo_grada.png",
  run: "04_pose_corriendo.png",
  shoot: "05_pose_chutando.png",
  s1: "06_pose_ojeador1.png",
  s2p: "07_pose_ojeador2_senala.png",
  s2n: "08_pose_ojeador2_neutro.png",
  pan1: "09_vineta_regate.png",
  pan2: "10_vineta_chute.png",
  ball: "balon.png",
} as const;
type TexKey = keyof typeof FILES;
const ASPECT: Record<TexKey, number> = {
  closeup: 1530 / 2720, field: 1530 / 2720, stand: 1530 / 2720,
  run: 1176 / 2006, shoot: 1358 / 1822, s1: 757 / 2287, s2p: 1096 / 2286, s2n: 758 / 2320,
  pan1: 1530 / 2720, pan2: 1530 / 2720, ball: 290 / 287,
};
const cl = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;

type Cam = {x: number; y: number; z: number; roll: number};

/** decoded <img> cache filled by <AssetGate> before the WebGL scene mounts */
const imgCache: Partial<Record<TexKey, HTMLImageElement>> = {};
const loadAll = () =>
  Promise.all(
    (Object.keys(FILES) as TexKey[]).map(
      (k) =>
        new Promise<void>((res) => {
          const im = new Image();
          im.onload = () => {
            imgCache[k] = im;
            res();
          };
          im.onerror = () => res();
          im.src = staticFile(DIR + FILES[k]);
        }),
    ),
  );

/** Impact / shot screen coordinates (fractions of the frame, sy up) used by both three.js layers and DOM fx */
const GOAL_HIT = {sx: -0.30, sy: -0.345};
const POSE_POS = {sx: 0.30, sy: -0.14};

class ComicWorld {
  root = new THREE.Group();
  tex: Record<string, THREE.Texture> = {};
  mesh: Record<string, THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>> = {};
  dust: {pts: THREE.Points; base: Float32Array; vx: Float32Array; vy: Float32Array; hw: number; hh: number}[] = [];

  constructor() {
    // textures are created synchronously from <img> elements already decoded by <AssetGate> (no async texture upload)
    for (const k of Object.keys(FILES) as TexKey[]) {
      const img = imgCache[k];
      if (!img) continue;
      const t = new THREE.Texture(img);
      t.needsUpdate = true;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      this.tex[k] = t;
    }
    // soft golden mote sprite
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,240,205,1)");
    gr.addColorStop(0.35, "rgba(255,208,135,0.62)");
    gr.addColorStop(1, "rgba(255,170,80,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const dustTex = new THREE.CanvasTexture(c);
    dustTex.colorSpace = THREE.SRGBColorSpace;
    // soft contact shadow sprite (warm dark ellipse) to ground the cut-out figures on the stone steps
    const sc = document.createElement("canvas");
    sc.width = sc.height = 128;
    const sg = sc.getContext("2d")!;
    const sgr = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
    sgr.addColorStop(0, "rgba(24,12,20,0.78)");
    sgr.addColorStop(0.5, "rgba(24,12,20,0.42)");
    sgr.addColorStop(1, "rgba(24,12,20,0)");
    sg.fillStyle = sgr;
    sg.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(sc);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    this.shadowTex = shadowTex;
    const layers = [
      {d: 2.4, n: 14, size: 0.026, op: 0.70, seed: "near"},
      {d: 5.5, n: 24, size: 0.055, op: 0.58, seed: "mid"},
      {d: 10.5, n: 30, size: 0.12, op: 0.50, seed: "far"},
    ];
    for (const L of layers) {
      const pos = new Float32Array(L.n * 3);
      const base = new Float32Array(L.n * 2);
      const vx = new Float32Array(L.n);
      const vy = new Float32Array(L.n);
      const hw = visW(L.d) * 0.8;
      const hh = visH(L.d) * 0.8;
      for (let i = 0; i < L.n; i++) {
        base[i * 2] = (random(`${L.seed}-x-${i}`) * 2 - 1) * hw;
        base[i * 2 + 1] = (random(`${L.seed}-y-${i}`) * 2 - 1) * hh;
        vx[i] = (random(`${L.seed}-vx-${i}`) - 0.55) * 0.14;
        vy[i] = 0.03 + random(`${L.seed}-vy-${i}`) * 0.09;
        pos[i * 3] = base[i * 2];
        pos[i * 3 + 1] = base[i * 2 + 1];
        pos[i * 3 + 2] = -L.d + (random(`${L.seed}-z-${i}`) - 0.5) * 0.9;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        map: dustTex, size: L.size, sizeAttenuation: true, transparent: true, opacity: L.op, depthWrite: false,
        blending: THREE.AdditiveBlending, color: new THREE.Color("#ffd9a0"), toneMapped: false,
      });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      this.root.add(pts);
      this.dust.push({pts, base, vx, vy, hw, hh});
    }
  }

  private geom: THREE.PlaneGeometry | null = null;
  private shadowTex: THREE.Texture | null = null;

  /** soft contact shadow under a cut-out figure: half-width wSx in sx units at depth d, drawn just behind the figure */
  private putShadow(name: string, d: number, sx: number, sy: number, wSx: number, opacity = 0.55) {
    let m = this.mesh[name];
    if (!m) {
      this.geom = this.geom ?? new THREE.PlaneGeometry(1, 1);
      m = new THREE.Mesh(this.geom, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}));
      this.root.add(m);
      this.mesh[name] = m;
    }
    const W = wSx * visW(d);
    const H = W / 3.4;
    m.visible = true;
    m.material.map = this.shadowTex;
    m.material.opacity = opacity;
    m.scale.set(W, H, 1);
    m.position.set((sx * visW(d)) / 2, (sy * visH(d)) / 2, -(d + 0.06));
    m.rotation.set(0, 0, 0);
  }
  private put(name: string, key: TexKey, d: number, sx: number, sy: number, h: number, o: {rot?: number; flip?: boolean; opacity?: number} = {}) {
    let m = this.mesh[name];
    if (!m) {
      this.geom = this.geom ?? new THREE.PlaneGeometry(1, 1);
      m = new THREE.Mesh(this.geom, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}));
      m.renderOrder = 1;
      this.root.add(m);
      this.mesh[name] = m;
    }
    const H = h * visH(d);
    const Wd = H * ASPECT[key];
    m.visible = true;
    m.material.map = this.tex[key];
    m.material.opacity = o.opacity ?? 1;
    m.scale.set(o.flip ? -Wd : Wd, H, 1);
    m.position.set((sx * visW(d)) / 2, (sy * visH(d)) / 2, -d);
    m.rotation.set(0, 0, o.rot ?? 0);
  }

  update(f: number, camera: THREE.PerspectiveCamera) {
    for (const k in this.mesh) this.mesh[k].visible = false;
    const s = shotAt(f);
    const t = f / 30;
    const cam: Cam = {x: 0, y: 0, z: 0, roll: 0};

    if (s === "hook") {
      const [a, b] = SHOT.hook;
      const u = seg(f, a, b - 1);
      const e = smooth(u);
      cam.x = lerp(-0.03, 0.03, e);
      cam.y = lerp(-0.01, 0.025, e);
      cam.z = lerp(0, 0.55, e);
      cam.roll = lerp(0.008, -0.014, e);
      this.put("bg", "closeup", 10, 0, lerp(0.0, 0.015, e), lerp(1.05, 1.08, e));
    } else if (s === "field") {
      const [a, b] = SHOT.field;
      const u = seg(f, a, b - 1);
      cam.x = lerp(-0.42, 0.42, 0.35 * smooth(u) + 0.65 * u);
      cam.y = lerp(0.03, -0.02, u);
      cam.z = lerp(0.0, 0.5, smooth(u));
      cam.roll = lerp(0.014, -0.01, smooth(u));
      this.put("bg", "field", 16, lerp(0.01, -0.01, u), lerp(0.0, 0.02, smooth(u)), 1.3);
      // runner: crosses the frame from left-centre to right; camera travel adds parallax against the field
      const d = 8;
      const halfW = visW(d) / 2;
      const h = 0.74;
      const sxScreen = lerp(0.14, 0.76, u);
      const bob = 0.032 * Math.abs(Math.sin(2 * Math.PI * 2.35 * t));
      const sy = lerp(-0.42, -0.42, u) + bob + h / 2 + cam.y / (visH(d) / 2);
      this.put("run", "run", d, sxScreen + cam.x / halfW, sy, h, {rot: 0.035 * Math.sin(2 * Math.PI * 2.35 * t + 0.5)});
    } else if (s === "stand") {
      const [a, b] = SHOT.stand;
      const u = seg(f, a, b - 1);
      const e = smooth(u);
      cam.x = lerp(-0.02, 0.06, e);
      cam.y = lerp(0.0, -0.02, e);
      cam.z = lerp(0.0, 2.0, e);
      cam.roll = lerp(0.0, 0.018, e);
      this.put("bg", "stand", 14, 0.03, lerp(0.0, 0.02, e), 1.1);
      const d = 7;
      const halfW = visW(d) / 2;
      const h = 0.42;
      // scout 1: writing (small hand jitter + breathing)
      const s1x = -0.44 + cam.x / halfW;
      this.putShadow("sh1", d, s1x, -0.30 - 0.005, 0.2, 0.6);
      this.put("s1", "s1", d, s1x + 0.005 * Math.sin(t * 13) + 0.004 * Math.sin(t * 1.3), -0.30 + h / 2 + 0.004 * Math.sin(t * 13) + 0.003 * Math.sin(t * 1.5), h, {rot: 0.014 * Math.sin(t * 2.8) + 0.016 * Math.sin(t * 13)});
      // scout 2: neutral -> pointing at POSE_F with a 6-frame pop
      const k = f - POSE_F;
      const pointing = f >= POSE_F;
      const pop = pointing && k < 10 ? 1 + 0.16 * Math.exp(-k / 2.4) * Math.cos(k * 1.05) : 1;
      const hh = h * pop;
      const key: TexKey = pointing ? "s2p" : "s2n";
      const widthSx = (hh * ASPECT[key] * visH(d)) / (visW(d) / 2) / 2; // half-width in sx units
      const dx = pointing ? 0.24 * widthSx : 0; // body sits left of centre in the pointing cutout: shift plane so the body stays put
      const idle = pointing
        ? 0.03 * Math.sin(2 * Math.PI * 1.5 * (k / 30)) * Math.exp(-k / 16) + 0.016 * Math.sin(t * 2.3)
        : 0.011 * Math.sin(t * 1.9) + 0.003 * Math.sin(t * 0.9);
      const s2x = POSE_POS.sx + dx + cam.x / halfW;
      this.putShadow("sh2", d, s2x, -0.33 - 0.005, pointing ? 0.22 : 0.19, 0.6);
      this.put("s2", key, d, s2x + 0.004 * Math.sin(t * 1.4), -0.33 + hh / 2 + 0.004 * Math.sin(t * 1.7), hh, {flip: true, rot: idle});
    } else if (s === "pan1" || s === "pan2") {
      const [a, b] = SHOT[s];
      const u = seg(f, a, b - 1);
      const e = smooth(u);
      const float = Math.sin(2 * Math.PI * 0.55 * t) * 0.004;
      if (s === "pan1") this.put("bg", "pan1", 10, 0, float, lerp(1.03, 1.16, e), {rot: lerp(-0.028, 0.006, e)});
      else this.put("bg", "pan2", 10, 0, float, lerp(1.04, 1.18, e), {rot: lerp(0.024, -0.005, e)});
    } else if (s === "goal") {
      const [a, b] = SHOT.goal;
      const l = f - a;
      const u = seg(f, a, b - 1);
      const e = smooth(u);
      cam.x = lerp(0, -0.10, e);
      cam.z = lerp(0, 0.5, e);
      cam.roll = lerp(0.012, 0.0, e);
      const kNet = l - (EV.net - a);
      const jig = kNet >= 0 ? Math.exp(-kNet / 3.2) * Math.sin(kNet * 2.4) : 0;
      this.put("bg", "field", 14, 0 + 0.004 * jig, 0.003 * jig, 1.15 + 0.003 * jig, {rot: 0.004 * jig});
      // kicker slides in from the right with speed, then follows through
      const dK = 7;
      const halfWK = visW(dK) / 2;
      const hK = 0.62;
      const inK = easeOut(clamp01(l / 9));
      const sxK = lerp(1.72, 0.52, inK) + cam.x / halfWK;
      const kK = l - (EV.kick - a);
      const rotK = kK >= 0 ? 0.04 * Math.exp(-kK / 5) * Math.sin(kK * 0.9) : 0.015;
      this.put("shoot", "shoot", dK, sxK, -0.68 + hK / 2 + 0.006 * (kK >= 0 ? Math.exp(-kK / 4) : 0), hK, {rot: rotK});
      // ball: kicked at EV.kick from his boot, lobs high over/behind his head (drawn behind the kicker: d=8 > 7) and drops into the net
      const dB = 8;
      const halfWB = visW(dB) / 2;
      const ballAt = (ll: number) => {
        const k = ll - (EV.kick - a);
        const sx0 = 0.80 + cam.x / halfWB;
        if (k <= 0) return {sx: sx0, sy: -0.44, h: 0.165, rot: 0};
        const p = clamp01(k / (EV.net - EV.kick));
        const pe = p * p * (3 - 2 * p) * 0.4 + p * 0.6;
        let sx = lerp(sx0, GOAL_HIT.sx + cam.x / halfWB, pe);
        let sy = lerp(-0.44, GOAL_HIT.sy, pe) + 0.75 * Math.sin(Math.PI * Math.pow(pe, 0.35));
        let h = lerp(0.17, 0.062, pe);
        let rot = -k * 0.42;
        if (k > EV.net - EV.kick) {
          const q = easeOut(clamp01((k - (EV.net - EV.kick)) / 10));
          sx = lerp(GOAL_HIT.sx + cam.x / halfWB, GOAL_HIT.sx - 0.035 + cam.x / halfWB, q) + 0.004 * jig;
          sy = lerp(GOAL_HIT.sy, -0.39, q) + 0.012 * jig;
          h = lerp(0.062, 0.056, q);
          rot = 0;
        }
        return {sx, sy, h, rot};
      };
      for (let g = 5; g >= 0; g--) {
        const dk = g === 0 ? 0 : 1.1 + (g - 1) * 1.3;
        const ll = l - dk;
        const k = ll - (EV.kick - a);
        if (k <= 0) continue;
        if (g > 0 && k > EV.net - EV.kick + 1) continue;
        const B = ballAt(ll);
        this.put(`trail${g}`, "ball", dB, B.sx, B.sy, B.h, {rot: B.rot, opacity: g === 0 ? 1 : 0.36 - g * 0.052});
      }
    } else if (s === "close") {
      const [a, b] = SHOT.close;
      const u = seg(f, a, b - 1);
      const e = smooth(u);
      cam.x = lerp(-0.05, -0.10, e);
      cam.y = lerp(0.0, -0.02, e);
      cam.z = lerp(0.9, 2.4, e);
      cam.roll = lerp(0.012, 0.0, e);
      this.put("bg", "stand", 14, 0.02, 0.02, 1.15);
      const d1 = 6.8;
      const halfW1 = visW(d1) / 2;
      const h1 = 0.92;
      const c1x = -0.16 + cam.x / halfW1;
      this.putShadow("sh1", d1, c1x, -0.52 + 0.01, 0.34, 0.62);
      this.put("s1", "s1", d1, c1x + 0.011 * Math.sin(t * 14) + 0.004 * Math.sin(t * 1.4), -0.52 + h1 / 2 + 0.005 * Math.sin(t * 14) + 0.004 * Math.sin(t * 1.6), h1, {rot: 0.026 * Math.sin(t * 14 + 0.4) + 0.012 * Math.sin(t * 5.3)});
      const d2 = 7.4;
      const halfW2 = visW(d2) / 2;
      const h2 = 0.6;
      const widthSx = (h2 * ASPECT.s2p * visH(d2)) / halfW2;
      const c2x = 0.49 + 0.24 * widthSx + cam.x / halfW2;
      this.putShadow("sh2", d2, c2x - 0.06, -0.32 - 0.005, 0.3, 0.6);
      this.put("s2", "s2p", d2, c2x, -0.32 + h2 / 2 + 0.004 * Math.sin(t * 1.6), h2, {flip: true, rot: 0.022 + 0.026 * Math.sin(t * 2.1)});
    }

    camera.position.set(cam.x, cam.y, cam.z);
    camera.rotation.set(0, 0, 0);
    camera.rotateZ(cam.roll);
    camera.updateMatrixWorld();

    // dust drift (deterministic wrap inside each layer's box)
    for (const L of this.dust) {
      const attr = L.pts.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < L.vx.length; i++) {
        const bx = L.base[i * 2] + L.vx[i] * t;
        const by = L.base[i * 2 + 1] + L.vy[i] * t;
        arr[i * 3] = ((((bx + L.hw) % (2 * L.hw)) + 2 * L.hw) % (2 * L.hw)) - L.hw;
        arr[i * 3 + 1] = ((((by + L.hh) % (2 * L.hh)) + 2 * L.hh) % (2 * L.hh)) - L.hh;
      }
      attr.needsUpdate = true;
    }
  }
}

const World: React.FC<{world: ComicWorld}> = ({world}) => {
  const f = useCurrentFrame();
  const {camera} = useThree();
  world.update(f, camera as THREE.PerspectiveCamera);
  return <primitive object={world.root} dispose={null} />;
};

// ---------------------------------------------------------------- DOM overlays (2D comic fx)

const SpeedLines: React.FC<{frame: number; seed: string; dir: 1 | -1}> = ({frame, seed, dir}) => {
  const boil = Math.floor(frame / 2);
  const N = 70;
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const a = random(`${seed}-a-${i}-${boil}`) * Math.PI * 2;
    const r0 = 360 + random(`${seed}-r-${i}-${boil}`) * 420;
    const r1 = 1750;
    const w = 2.5 + random(`${seed}-w-${i}-${boil}`) * 15;
    const x0 = 540 + Math.cos(a) * r0;
    const y0 = 960 + Math.sin(a) * r0;
    const x1 = 540 + Math.cos(a) * r1;
    const y1 = 960 + Math.sin(a) * r1;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    const col = i % 3 === 0 ? "#1b1120" : "#fff7e8";
    lines.push(
      <polygon
        key={i}
        points={`${x0.toFixed(1)},${y0.toFixed(1)} ${(x1 + nx * w).toFixed(1)},${(y1 + ny * w).toFixed(1)} ${(x1 - nx * w).toFixed(1)},${(y1 - ny * w).toFixed(1)}`}
        fill={col}
        opacity={0.4 + 0.45 * random(`${seed}-o-${i}-${boil}`)}
      />,
    );
  }
  const sc = lerp(0.95, 1.07, clamp01(frame / 31));
  return (
    <svg viewBox="0 0 1080 1920" style={{position: "absolute", inset: 0, width: "100%", height: "100%", transform: `rotate(${(frame * 0.5 * dir).toFixed(2)}deg) scale(${sc.toFixed(3)})`}}>
      {lines}
    </svg>
  );
};

const HALFTONE_DARK = "radial-gradient(circle, rgba(27,17,32,0.88) 0 26%, rgba(27,17,32,0) 29%)";
const HALFTONE_LIGHT = "radial-gradient(circle, rgba(255,244,226,0.9) 0 26%, rgba(255,244,226,0) 29%)";

const Halftone: React.FC<{frame: number}> = ({frame}) => (
  <>
    <AbsoluteFill
      style={{
        backgroundImage: HALFTONE_DARK, backgroundSize: "15px 15px",
        backgroundPosition: `${(frame * 2.2) % 15}px ${(frame * 1.4) % 15}px`,
        WebkitMaskImage: "radial-gradient(ellipse 72% 62% at 50% 50%, transparent 44%, black 92%)",
        maskImage: "radial-gradient(ellipse 72% 62% at 50% 50%, transparent 44%, black 92%)",
        opacity: 0.5, mixBlendMode: "multiply",
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: HALFTONE_LIGHT, backgroundSize: "19px 19px",
        backgroundPosition: `${-(frame * 1.8) % 19}px ${(frame * 1.1) % 19}px`,
        WebkitMaskImage: "radial-gradient(ellipse 60% 45% at 50% 46%, transparent 30%, black 85%)",
        maskImage: "radial-gradient(ellipse 60% 45% at 50% 46%, transparent 30%, black 85%)",
        opacity: 0.32, mixBlendMode: "soft-light",
      }}
    />
  </>
);

const LightLeak: React.FC<{frame: number}> = ({frame}) => {
  const t = frame / 30;
  const x = 78 + Math.sin(t * 0.42) * 12;
  const y = 18 + Math.cos(t * 0.31) * 5;
  const o = 0.3 + 0.08 * Math.sin(t * 1.2);
  const x2 = 12 + Math.cos(t * 0.36) * 8;
  return (
    <AbsoluteFill style={{mixBlendMode: "screen", pointerEvents: "none"}}>
      <div style={{position: "absolute", left: `${x - 48}%`, top: `${y - 30}%`, width: "96%", height: "60%", background: "radial-gradient(ellipse at center, rgba(255,196,120,0.95) 0%, rgba(255,150,80,0.45) 36%, rgba(255,120,60,0) 70%)", opacity: o, filter: "blur(8px)"}} />
      <div style={{position: "absolute", left: `${x2 - 40}%`, top: "58%", width: "80%", height: "52%", background: "radial-gradient(ellipse at center, rgba(255,170,100,0.75) 0%, rgba(255,130,70,0.3) 40%, rgba(255,110,60,0) 70%)", opacity: o * 0.8, filter: "blur(10px)"}} />
    </AbsoluteFill>
  );
};

/** expanding rings + dust burst for the goal impact and the pose switch */
const Ripple: React.FC<{k: number; xPct: number; yPct: number; strong?: boolean}> = ({k, xPct, yPct, strong}) => {
  if (k < 0 || k > 14) return null;
  const fade = Math.max(0, 1 - k / 14);
  const rings = [0, 1, 2].map((i) => {
    const r = (strong ? 14 : 10) + i * (strong ? 26 : 30) + k * (strong ? 34 : 26);
    return (
      <div
        key={i}
        style={{
          position: "absolute", left: `${xPct}%`, top: `${yPct}%`, width: r * 2, height: r * 2,
          marginLeft: -r, marginTop: -r, borderRadius: "50%",
          border: `${strong ? 6 : 4}px solid rgba(255,247,232,${0.85 * fade * (1 - i * 0.22)})`,
          boxShadow: "0 0 12px rgba(255,200,120,0.55)",
        }}
      />
    );
  });
  const dots: React.ReactNode[] = [];
  const n = strong ? 18 : 10;
  for (let i = 0; i < n; i++) {
    const a = random(`rip-a-${i}`) * Math.PI * 2;
    const sp = 60 + random(`rip-s-${i}`) * (strong ? 190 : 120);
    const dist = easeOut(clamp01(k / 12)) * sp;
    const size = 4 + random(`rip-z-${i}`) * 7;
    dots.push(
      <div key={i} style={{position: "absolute", left: `calc(${xPct}% + ${Math.cos(a) * dist}px)`, top: `calc(${yPct}% + ${Math.sin(a) * dist}px)`, width: size, height: size, borderRadius: "50%", background: i % 2 ? "#ffd98a" : "#fff3da", opacity: 0.85 * fade}} />,
    );
  }
  return (
    <AbsoluteFill style={{pointerEvents: "none"}}>
      {rings}
      {dots}
    </AbsoluteFill>
  );
};

/** two or three quick ink ticks by the notebook hand while scout 1 writes (flicker at ~12 Hz) */
const ScratchTicks: React.FC<{frame: number}> = ({frame}) => {
  const ph = Math.floor(frame / 2.5);
  const o = 0.35 + 0.55 * Math.abs(Math.sin(frame * 1.05));
  const j = (ph % 3) * 3 - 3;
  return (
    <svg viewBox="0 0 1080 1920" style={{position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: o}}>
      <g transform={`translate(${590 + j} ${735 - j * 0.6}) rotate(-28)`} stroke="#1b1120" strokeWidth={8} strokeLinecap="round" fill="none">
        <path d={`M 0 0 q ${22 + j} -12 ${42 + j} -34`} />
        <path d={`M ${14} ${30} q ${24 + j} -10 ${48 + j} -30`} strokeWidth={7} />
        <path d={`M ${-24} ${22} q ${12 + j} -5 ${24 + j} -18`} strokeWidth={6} opacity={0.75} />
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------- composition

const Inner: React.FC = () => {
  const world = useMemo(() => new ComicWorld(), []);
  return <World world={world} />;
};

/** waits until every illustration is decoded (and HTTP-cached) before mounting the WebGL scene */
const AssetGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [ready, setReady] = React.useState(false);
  const [handle] = React.useState(() => delayRender("motion comic assets"));
  React.useEffect(() => {
    loadAll().then(() => setReady(true));
  }, []);
  React.useEffect(() => {
    if (!ready) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
    return () => cancelAnimationFrame(id);
  }, [ready, handle]);
  return ready ? <>{children}</> : null;
};

const Scene3D: React.FC = () => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} dpr={1} gl={{antialias: true, powerPreference: "high-performance"}} camera={{fov: FOV, near: 0.1, far: 200, position: [0, 0, 0]}}>
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const MotionComic: React.FC = () => {
  const f = useCurrentFrame();
  const shot = shotAt(f);
  const t = f / 30;
  const isPan = shot === "pan1" || shot === "pan2";
  const panLocal = isPan ? f - SHOT[shot][0] : 0;
  const flash = flashAt(f);
  // second flash frame is drawn slightly translucent so the impact reads as a strike, not a blank frame
  const flashOp = flash ? 1 : 0;
  const grainSeed = f % 24;

  return (
    <AbsoluteFill style={{backgroundColor: "#1a0d12"}}>
      <AssetGate>
        <Scene3D />
      </AssetGate>

      {/* sunset light leak + paper grain + vignette */}
      <LightLeak frame={f} />

      {isPan ? (
        <>
          <Halftone frame={panLocal} />
          <SpeedLines frame={panLocal} seed={shot} dir={shot === "pan1" ? 1 : -1} />
          <AbsoluteFill style={{background: "radial-gradient(ellipse 75% 66% at 50% 48%, rgba(0,0,0,0) 52%, rgba(26,10,22,0.6) 100%)", pointerEvents: "none"}} />
        </>
      ) : (
        <AbsoluteFill style={{background: "radial-gradient(ellipse 82% 74% at 50% 48%, rgba(0,0,0,0) 58%, rgba(38,12,24,0.48) 100%)", pointerEvents: "none"}} />
      )}

      {/* goal impact ripples at the net */}
      {shot === "goal" ? <Ripple k={f - EV.net} xPct={((GOAL_HIT.sx + 1) / 2) * 100} yPct={((1 - GOAL_HIT.sy) / 2) * 100} strong /> : null}
      {/* pose-switch pop at scout 2 (stand shot) */}
      {shot === "stand" ? <Ripple k={f - POSE_F} xPct={((POSE_POS.sx + 1) / 2) * 100} yPct={((1 - POSE_POS.sy) / 2) * 100 - 6} /> : null}

      {/* pen scratch ticks while scout 1 writes (close shot) */}
      {shot === "close" ? <ScratchTicks frame={f - SHOT.close[0]} /> : null}

      {/* film grain */}
      <AbsoluteFill style={{opacity: 0.06, mixBlendMode: "overlay", pointerEvents: "none"}}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <filter id="grainC">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={grainSeed} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width={1080} height={1920} filter="url(#grainC)" />
        </svg>
      </AbsoluteFill>

      {/* 2-frame white impact flash */}
      <AbsoluteFill style={{backgroundColor: "#fff8ee", opacity: flashOp, pointerEvents: "none"}} />

      {/* opening warm fade-in (first 3 frames) */}
      {f < 3 ? <AbsoluteFill style={{backgroundColor: "#ffd9a8", opacity: interpolate(f, [0, 3], [0.7, 0], cl)}} /> : null}

      <Audio src={staticFile(DIR + "sfx.wav")} />
    </AbsoluteFill>
  );
};
