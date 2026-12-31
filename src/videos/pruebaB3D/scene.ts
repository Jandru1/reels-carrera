// Escenario 3D de la prueba B: campo de tierra de un pueblo al atardecer, con portería y red.
// Todo es geometría y texturas procedurales (canvas) hechas por código: nada de imágenes de IA.
import * as THREE from "three";
import { BALL_R, GOAL_BACK_BOT, GOAL_BACK_TOP, GOAL_H, GOAL_HALF, GOAL_X, KICK, type BallState } from "./timeline";

const cv = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
};
const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** tierra seca con manchas (para el suelo lejano y de fondo de la parcela) */
const dirtCanvas = (w: number, h: number, seed: number, base = "#a98257") => {
  const [c, g] = cv(w, h);
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const cols = ["#8e6a44", "#b99468", "#7d5b3a", "#c09a6d", "#97734d", "#a57b50"];
  for (let i = 0; i < Math.round(w * h * 0.0022); i++) {
    g.globalAlpha = 0.06 + r() * 0.14;
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    const x = r() * w, y = r() * h, rx = 8 + r() * 60, ry = 4 + r() * 26;
    g.beginPath(); g.ellipse(x, y, rx, ry, r() * Math.PI, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 0.25;
  for (let i = 0; i < w * 0.25; i++) { g.fillStyle = r() < 0.5 ? "#6d5236" : "#c8a57a"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  g.globalAlpha = 1;
  return c;
};

// el campo ocupa x ∈ [-20, 24], z ∈ [-14, 14]
const FX0 = -20, FX1 = 24, FZ0 = -14, FZ1 = 14;
/** Césped del club: franjas en dos tonos y líneas blancas (mismas medidas que la parcela de tierra) */
const grassCanvas = () => {
  const W = 2048, H = 1304;
  const [c, g] = cv(W, H);
  const px = (x: number) => ((x - FX0) / (FX1 - FX0)) * W;
  const pz = (z: number) => ((z - FZ0) / (FZ1 - FZ0)) * H;
  for (let i = 0, x = FX0; x < FX1; i++, x += 3.4) {
    g.fillStyle = i % 2 ? "#3f9143" : "#4aa24b";
    g.fillRect(px(x), 0, px(x + 3.4) - px(x) + 1, H);
  }
  g.strokeStyle = "#f4f6ee"; g.lineWidth = (0.12 / (FX1 - FX0)) * W;
  const rect = (x0: number, z0: number, x1: number, z1: number) => g.strokeRect(px(x0), pz(z0), px(x1) - px(x0), pz(z1) - pz(z0));
  rect(-18, -12.3, GOAL_X, 12.3);
  rect(GOAL_X - 9, -7, GOAL_X, 7);
  rect(GOAL_X - 3, -3.6, GOAL_X, 3.6);
  g.beginPath(); g.moveTo(px(0), pz(-12.3)); g.lineTo(px(0), pz(12.3)); g.stroke();
  g.beginPath(); g.ellipse(px(0), pz(0), (4 / (FX1 - FX0)) * W, (4 / (FZ1 - FZ0)) * H, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#f4f6ee";
  g.beginPath(); g.ellipse(px(GOAL_X - 6.5), pz(0), 9, 9, 0, 0, Math.PI * 2); g.fill();
  return c;
};

const pitchCanvas = () => {
  const W = 2048, H = 1024;
  const [c, g] = cv(W, H);
  const r = rng(77);
  g.drawImage(dirtCanvas(W, H, 21), 0, 0);
  const px = (x: number) => ((x - FX0) / (FX1 - FX0)) * W;
  const pz = (z: number) => ((z - FZ0) / (FZ1 - FZ0)) * H;
  // desgaste: más oscuro en el área, el punto de penalti y la boca de gol
  const worn = (x: number, z: number, rx: number, rz: number, a = 0.22) => { g.globalAlpha = a; g.fillStyle = "#7f5f3f"; g.beginPath(); g.ellipse(px(x), pz(z), (rx / 44) * W, (rz / 28) * H, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; };
  worn(15.5, 0, 5.5, 6.5, 0.26); worn(18.6, 0, 2.2, 3.2, 0.24); worn(13.2, 0, 1.2, 1.1, 0.3); worn(2, 0, 5, 4.5, 0.14);
  const line = (x0: number, z0: number, x1: number, z1: number) => {
    g.strokeStyle = "#f4ecd8"; g.lineCap = "round"; g.lineWidth = 6.5; g.globalAlpha = 0.82;
    g.beginPath(); g.moveTo(px(x0), pz(z0)); g.lineTo(px(x1), pz(z1)); g.stroke(); g.globalAlpha = 1;
  };
  // líneas del campo (campo de tierra: tiza gastada)
  for (const [a, b, d, e] of [[-16, -12.5, 20, -12.5], [-16, 12.5, 20, 12.5], [-16, -12.5, -16, 12.5], [20, -12.5, 20, 12.5], [12, -6.5, 20, -6.5], [12, 6.5, 20, 6.5], [12, -6.5, 12, 6.5], [15.5, -3.8, 20, -3.8], [15.5, 3.8, 20, 3.8], [15.5, -3.8, 15.5, 3.8]] as const) line(a, b, d, e);
  line(2, -12.5, 2, 12.5);
  g.strokeStyle = "#f4ecd8"; g.lineWidth = 6.5; g.globalAlpha = 0.82;
  g.beginPath(); g.ellipse(px(2), pz(0), (4.6 / 44) * W, (4.6 / 28) * H, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(px(13.2), pz(0), 0.25, 0.25, 0, 0, Math.PI * 2); g.fillStyle = "#f4ecd8"; g.fill();
  g.globalAlpha = 1;
  // tiza borrada a manchas
  for (let i = 0; i < 900; i++) {
    g.globalAlpha = 0.1 + r() * 0.22; g.fillStyle = "#9a7650";
    g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 16, 2 + r() * 7, r() * 3, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  return c;
};

const netCanvas = () => {
  const [c, g] = cv(64, 64);
  g.strokeStyle = "rgba(250,246,236,0.95)"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(64, 32); g.moveTo(32, 0); g.lineTo(32, 64); g.stroke();
  return c;
};

const ballCanvas = () => {
  const [c, g] = cv(256, 128);
  const r = rng(5);
  g.fillStyle = "#f3f0e6"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 16; i++) {
    const cx = r() * 256, cy = 14 + r() * 100, rad = 9 + r() * 9, a0 = r() * 6;
    g.fillStyle = "#232838";
    g.beginPath();
    for (let k = 0; k < 5; k++) { const a = a0 + (k / 5) * Math.PI * 2; const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 0.9; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill();
  }
  return c;
};

const glowCanvas = () => {
  const [c, g] = cv(256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,225,170,0.95)"); gr.addColorStop(0.35, "rgba(255,170,100,0.45)"); gr.addColorStop(1, "rgba(255,140,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return c;
};

const blobCanvas = () => {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, "rgba(26,14,8,0.62)"); gr.addColorStop(0.6, "rgba(26,14,8,0.34)"); gr.addColorStop(1, "rgba(26,14,8,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
};

const gridMesh = (nx: number, ny: number, pt: (u: number, v: number) => [number, number, number], uvr: [number, number], mat: THREE.Material) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny;
    const p = pt(u, v);
    pos.push(p[0], p[1], p[2]); uv.push(u * uvr[0], v * uvr[1]);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return new THREE.Mesh(g, mat);
};

/** Fondo del campo del club: valla baja, grada pequeña, banquillo cubierto, árboles y edificios claros */
const fondoClub = (R: THREE.Group) => {
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const M = (col: string) => {
    let m = cache.get(col);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }); cache.set(col, m); }
    return m;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: string) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col)); m.position.set(x, y, z); R.add(m); return m;
  };
  // valla baja blanca y roja alrededor (banda lejana y detrás de la portería)
  for (let x = -22; x <= 26; x += 2) box(0.1, 0.9, 0.1, x, 0.45, 15, "#e9e9e4");
  box(48, 0.1, 0.08, 2, 0.92, 15, "#e9e9e4");
  box(48, 0.42, 0.06, 2, 0.45, 15, "#c62b2b");
  for (let z = -14; z <= 14; z += 2) box(0.1, 0.9, 0.1, 25.5, 0.45, z, "#e9e9e4");
  box(0.08, 0.1, 29, 25.5, 0.92, 0, "#e9e9e4");
  box(0.06, 0.42, 29, 25.5, 0.45, 0, "#c62b2b");
  // grada pequeña de cuatro escalones con asientos rojos
  const grada = (cx: number, cz: number, ancho: number, giro: number) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = giro; R.add(g);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.55 * (i + 1), 0.9), M("#cfd2d6")); b.position.set(0, 0.275 * (i + 1), i * 0.9); g.add(b);
      for (let x = -ancho / 2 + 0.6; x < ancho / 2 - 0.3; x += 0.75) {
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.42), M("#c62b2b")); a.position.set(x, 0.55 * (i + 1) + 0.15, i * 0.9 + 0.1); g.add(a);
      }
    }
  };
  grada(-6, 17, 18, 0);
  grada(29, 0, 16, Math.PI / 2);
  // banquillo cubierto junto a la banda
  for (const x of [5.1, 8.1]) { box(0.08, 2.0, 0.08, x, 1.0, 13.55, "#e9e9e4"); }
  box(3.2, 1.9, 0.06, 6.6, 0.95, 13.6, "#9fc4dd");
  box(3.4, 0.1, 1.3, 6.6, 2.02, 13.1, "#c62b2b");
  // edificios claros del club y de la ciudad
  const r = rng(51);
  const paredes = ["#e8e2d6", "#d9d4cc", "#cfdbe4", "#e3cfb6"];
  for (let i = 0; i < 20; i++) {
    const x = -55 + i * 6 + (r() - 0.5) * 2, h = 4 + r() * 7, w = 4.2 + r() * 1.4, z = 50 + r() * 12;
    box(w, h, 5, x, h / 2, z, paredes[Math.floor(r() * paredes.length)]);
    for (let y = 1.4; y < h - 0.6; y += 1.5) box(w - 1, 0.55, 0.08, x, y, z - 2.54, "#5d7f99");
    const lx = 46 + r() * 10, hz = -55 + i * 6;
    box(5, h, w, lx, h / 2, hz, paredes[Math.floor(r() * paredes.length)]);
    for (let y = 1.4; y < h - 0.6; y += 1.5) box(0.08, 0.55, w - 1, lx - 2.54, y, hz, "#5d7f99");
  }
  // árboles redondos de un solo verde
  for (let i = 0; i < 40; i++) {
    const lado = i % 2 === 0;
    const x = lado ? -48 + i * 2.4 : 36 + r() * 5, z = lado ? 28 + r() * 8 : -46 + i * 2.3, s = 0.9 + r() * 0.5;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2.1 * s, 7), M("#7a543a")); tr.position.set(x, 1.05 * s, z); R.add(tr);
    const fo = new THREE.Mesh(new THREE.SphereGeometry(1.4 * s, 12, 9), M(i % 3 ? "#3f8c4a" : "#56a557")); fo.position.set(x, 2.7 * s, z); R.add(fo);
  }
};

export class Field {
  root = new THREE.Group();
  fogColor = 0xee9c6c;
  fogNear = 32;
  fogFar = 230;
  ball = new THREE.Mesh();
  ballShadow: THREE.Mesh;
  actorShadow: THREE.Mesh;
  netBack: THREE.Mesh;
  netRest: Float32Array;
  private netGeo: THREE.BufferGeometry;

  constructor(opts: { hora?: "atardecer" | "noche"; club?: boolean } = {}) {
    const R = this.root;
    const noche = opts.hora === "noche";
    const club = !!opts.club;
    // ---- cielo, sol, niebla ----
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(420, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: noche ? `varying vec3 vDir;
          void main(){
            float h = normalize(vDir).y;
            vec3 hor = vec3(0.20, 0.28, 0.50); vec3 mid = vec3(0.08, 0.12, 0.30); vec3 top = vec3(0.02, 0.03, 0.10); vec3 low = vec3(0.06, 0.08, 0.16);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.17, h)); c = mix(c, top, smoothstep(0.1, 0.62, h)); c = mix(low, c, smoothstep(-0.07, 0.0, h));
            gl_FragColor = vec4(c, 1.0);
          }` : `varying vec3 vDir;
          void main(){
            float h = normalize(vDir).y;
            vec3 hor = vec3(1.0, 0.66, 0.36); vec3 mid = vec3(0.86, 0.43, 0.40); vec3 top = vec3(0.19, 0.25, 0.52); vec3 low = vec3(0.60, 0.38, 0.30);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.17, h)); c = mix(c, top, smoothstep(0.1, 0.62, h)); c = mix(low, c, smoothstep(-0.07, 0.0, h));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    if (club) {
      (sky.material as THREE.ShaderMaterial).fragmentShader = `varying vec3 vDir;
        void main(){
          float h = normalize(vDir).y;
          vec3 c = mix(vec3(0.80, 0.91, 1.0), vec3(0.30, 0.58, 0.92), smoothstep(0.0, 0.45, h));
          gl_FragColor = vec4(c, 1.0);
        }`;
    }
    sky.renderOrder = -10;
    R.add(sky);
    if (noche) {
      // luna y estrellas
      const moon = new THREE.Mesh(new THREE.CircleGeometry(5.2, 36), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false, toneMapped: false }));
      moon.position.set(14, 34, 168); moon.lookAt(0, 1.5, 0); R.add(moon);
      const rs = rng(99);
      const starGeo = new THREE.BufferGeometry();
      const sp: number[] = [];
      for (let i = 0; i < 220; i++) {
        const az = rs() * Math.PI * 2, el = 0.15 + rs() * 1.2, rr = 380;
        sp.push(Math.cos(el) * Math.sin(az) * rr, Math.sin(el) * rr, Math.cos(el) * Math.cos(az) * rr);
      }
      starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
      const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf2f5ff, size: 1.6, sizeAttenuation: true, fog: false }));
      stars.renderOrder = -9; R.add(stars);
    } else if (!club) {
      const sun = new THREE.Mesh(new THREE.CircleGeometry(8.5, 40), new THREE.MeshBasicMaterial({ color: 0xfff2c4, fog: false, toneMapped: false }));
      sun.position.set(10, 17, 168); sun.lookAt(0, 1.5, 0); R.add(sun);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: tex(glowCanvas()), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      glow.position.set(10, 16, 167); glow.lookAt(0, 1.5, 0); R.add(glow);
    }

    // ---- luces: sol bajo cálido (contraluz), relleno clave del lado de cámara, hemisférica ----
    if (noche) {
      R.add(new THREE.HemisphereLight(0x8ea4e0, 0x353a5a, 1.15));
      const moonL = new THREE.DirectionalLight(0xa9bcff, 1.9); moonL.position.set(14, 30, 60); R.add(moonL);
      const keyN = new THREE.DirectionalLight(0xd9e2ff, 2.0); keyN.position.set(-8, 12, -22); R.add(keyN);
      R.add(new THREE.AmbientLight(0x5a68a8, 0.55));
    } else if (club) {
      R.add(new THREE.HemisphereLight(0xdcebff, 0x5c7a4c, 1.15));
      const sunL = new THREE.DirectionalLight(0xfff0d8, 1.9); sunL.position.set(10, 22, 60); R.add(sunL);
      const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-8, 12, -22); R.add(key);
      R.add(new THREE.AmbientLight(0x93a2c0, 0.4));
    } else {
      const hemi = new THREE.HemisphereLight(0xffc59a, 0x5d4a55, 0.95);
      R.add(hemi);
      const sunL = new THREE.DirectionalLight(0xffa860, 2.4); sunL.position.set(10, 14, 70); R.add(sunL);
      const key = new THREE.DirectionalLight(0xffe3c6, 2.1); key.position.set(-8, 12, -22); R.add(key);
      const amb = new THREE.AmbientLight(0x7078a8, 0.45); R.add(amb);
    }
    // niebla propia de la hora (la escena hija puede sobrescribirla)
    this.fogColor = noche ? 0x1a2340 : 0xee9c6c;
    this.fogNear = noche ? 30 : 32;
    this.fogFar = noche ? 240 : 230;
    if (club) { this.fogColor = 0xcfe4f7; this.fogNear = 60; this.fogFar = 300; }

    // ---- suelo: tierra lejana + parcela con líneas de tiza ----
    const far = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: club ? null : tex(dirtCanvas(512, 512, 9, "#9c7950"), 70, 70), color: club ? 0x4b9a49 : 0xffffff, roughness: 1 }));
    far.rotation.x = -Math.PI / 2; far.position.set(0, -0.02, 0); R.add(far);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(FX1 - FX0, FZ1 - FZ0), new THREE.MeshStandardMaterial({ map: tex(club ? grassCanvas() : pitchCanvas()), roughness: 1 }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.set((FX0 + FX1) / 2, 0, 0); R.add(pitch);

    if (club) {
      fondoClub(R);
    } else {
    // ---- pueblo al fondo (+Z, detrás del jugador en el plano de perfil) ----
    const r = rng(2024);
    const matCache = new Map<string, THREE.MeshStandardMaterial>();
    const M = (col: string, em = false) => {
      let m = matCache.get(col + em);
      if (!m) { m = em ? new THREE.MeshBasicMaterial({ color: col, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 }); matCache.set(col + em, m); }
      return m;
    };
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: string, em = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col, em)); m.position.set(x, y, z); R.add(m); return m;
    };
    const walls = ["#c98a5b", "#b5734c", "#d6a06b", "#a8765a", "#c47f5a", "#b98b6a", "#9c6a52"];
    for (let i = 0; i < 26; i++) {
      const x = -52 + i * 4.3 + (r() - 0.5) * 2.2;
      const gap = x > 5 && x < 16; // hueco para que se vea el sol
      const z = 46 + r() * 16;
      const w = 3.8 + r() * 2.2, h = gap ? 2.2 + r() * 1.2 : 3 + r() * 3.6, d = 4 + r() * 2;
      box(w, h, d, x, h / 2, z, walls[Math.floor(r() * walls.length)]);
      box(w + 0.5, 0.28, d + 0.5, x, h + 0.12, z, "#7c473a");
      if (!gap) {
        const nwin = 1 + Math.floor(r() * 3);
        for (let k = 0; k < nwin; k++) box(0.5, 0.62, 0.08, x - w / 2 + 0.7 + k * ((w - 1.2) / Math.max(1, nwin - 1 || 1)), h * (0.45 + r() * 0.2), z - d / 2 - 0.04, r() < 0.55 ? "#ffd685" : "#4a3630", r() < 0.55);
      }
    }
    // iglesia
    box(5, 6.5, 8, -7, 3.25, 56, "#bb8a68"); box(5.4, 0.4, 8.4, -7, 6.6, 56, "#74453b");
    box(2.7, 13, 2.7, -3.4, 6.5, 52.5, "#c49470"); box(3.1, 0.4, 3.1, -3.4, 13.1, 52.5, "#74453b");
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.4, 4), M("#6d4038")); spire.position.set(-3.4, 15.0, 52.5); spire.rotation.y = Math.PI / 4; R.add(spire);
    // árboles
    for (let i = 0; i < 26; i++) {
      const x = -48 + r() * 100, z = 28 + r() * 18;
      if (x > 6 && x < 15) continue;
      const s = 1.1 + r() * 1.3;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2.1 * s, 7), M("#5a3f2e")); tr.position.set(x, 1.05 * s, z); R.add(tr);
      const fo = new THREE.Mesh(new THREE.SphereGeometry(1.5 * s, 12, 9), M(i % 3 ? "#3f4a33" : "#4a5136")); fo.scale.set(1, 0.9, 1); fo.position.set(x, 2.6 * s, z); R.add(fo);
    }
    // colinas lejanas
    for (const [x, z, sx, sy] of [[-70, 135, 70, 16], [10, 150, 90, 20], [95, 135, 70, 15], [-140, 120, 60, 12], [160, 120, 60, 13]] as const) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), M("#8f6068")); hl.scale.set(sx, sy, 26); hl.position.set(x, -sy * 0.35, z); R.add(hl);
    }

    }

    // ---- portería ----
    const white = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.45 });
    const post = (x: number, z: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GOAL_H, 16), white); m.position.set(x, GOAL_H / 2, z); R.add(m); };
    post(GOAL_X, -GOAL_HALF); post(GOAL_X, GOAL_HALF);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2 * GOAL_HALF + 0.12, 16), white); bar.rotation.x = Math.PI / 2; bar.position.set(GOAL_X, GOAL_H, 0); R.add(bar);
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(GOAL_X, GOAL_H, s * GOAL_HALF), b = new THREE.Vector3(GOAL_BACK_BOT, 0.01, s * GOAL_HALF);
      const len = a.distanceTo(b);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len, 10), white);
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); R.add(m);
    }
    const netTex = tex(netCanvas()); netTex.colorSpace = THREE.SRGBColorSpace;
    const netMat = (ru: number, rv: number) => {
      const t = netTex.clone(); t.needsUpdate = true; t.repeat.set(ru, rv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, color: 0xf5eede, fog: true });
    };
    // red trasera (la que se abomba)
    const NZ = 28, NY = 12;
    const back = gridMesh(NZ, NY, (u, v) => {
      const z = -GOAL_HALF + 2 * GOAL_HALF * u;
      const x = GOAL_BACK_TOP + (GOAL_BACK_BOT - GOAL_BACK_TOP) * v;
      return [x, GOAL_H * (1 - v), z];
    }, [61, 20.6], netMat(1, 1));
    this.netBack = back; this.netGeo = back.geometry as THREE.BufferGeometry;
    this.netRest = new Float32Array((this.netGeo.getAttribute("position") as THREE.BufferAttribute).array as Float32Array);
    R.add(back);
    // redes laterales (trapecios) y techo
    for (const s of [-1, 1]) {
      const side = gridMesh(6, 6, (u, v) => {
        const xb = GOAL_X + (GOAL_BACK_BOT - GOAL_X) * u, xt = GOAL_X + (GOAL_BACK_TOP - GOAL_X) * u;
        return [xb + (xt - xb) * v, GOAL_H * v, s * GOAL_HALF];
      }, [15.8, 20.3], netMat(1, 1));
      R.add(side);
    }
    R.add(gridMesh(6, 8, (u, v) => [GOAL_X + (GOAL_BACK_TOP - GOAL_X) * u, GOAL_H, -GOAL_HALF + 2 * GOAL_HALF * v], [12.5, 61], netMat(1, 1)));

    // ---- balón y sombras de contacto ----
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 24), new THREE.MeshStandardMaterial({ map: tex(ballCanvas()), roughness: 0.42 }));
    this.ball.position.set(KICK.x, BALL_R, KICK.z);
    R.add(this.ball);
    const blobT = tex(blobCanvas()); blobT.wrapS = blobT.wrapT = THREE.ClampToEdgeWrapping;
    const blob = (w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; R.add(m); return m; };
    this.ballShadow = blob(0.52, 0.52); this.actorShadow = blob(1.7, 1.05);
  }

  updateBall(b: BallState) {
    this.ball.position.set(b.x, b.y, b.z);
    this.ball.rotation.set(0, 0, b.rz);
    const s = Math.max(0.45, 1 - (b.y - BALL_R) * 0.14);
    this.ballShadow.position.set(b.x, 0.03, b.z);
    this.ballShadow.scale.setScalar(s);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.45 * s;
  }
  updateActorShadow(x: number, z: number, lift: number) {
    this.actorShadow.position.set(x, 0.028, z);
    this.actorShadow.scale.setScalar(Math.max(0.5, 1 - lift * 0.8));
    (this.actorShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.25, 1 - lift * 1.6);
  }
  setNet(amp: number, cy: number, cz: number) {
    const pos = this.netGeo.getAttribute("position") as THREE.BufferAttribute;
    const rest = this.netRest;
    const inv = 1 / (2 * 0.55 * 0.55);
    for (let i = 0; i < pos.count; i++) {
      const ry = rest[i * 3 + 1], rz = rest[i * 3 + 2];
      const g = Math.exp(-((ry - cy) * (ry - cy) + (rz - cz) * (rz - cz)) * inv);
      pos.setX(i, rest[i * 3] + amp * g);
    }
    pos.needsUpdate = true;
  }
}
