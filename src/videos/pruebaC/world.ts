// The place as one three.js scene (prueba C): sunset sky, dirt pitch with worn chalk lines, goals, the small
// concrete stand, village roofs + church + trees, hills, the ball and the cast. update(id, f, cam, scene) poses
// everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, quadUp, quad, tri, V, lam, ctex, rep, grassField, dirtPitch, PITCH, concrete, roofTex, netTex, ballTex, cloudTex } from "./build";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, CamInfo } from "./cast";
import { FPS, SHOTS, STAND, boyX, BALL_R, ballAt, ballRoll, V3, ShotDef, camAt as camAtLocal } from "./story";

// ---------------- small textures ----------------
const discTex = () => ctex("pc_sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("pc_sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// ---------------- village layout ----------------
type House = { x: number; z: number; w: number; h: number; d: number; rh: number; wall: string };
const HOUSES: House[] = [
  { x: -23, z: 45, w: 8.2, h: 4.6, d: 6, rh: 2.0, wall: "#e6cfa8" },
  { x: -13.5, z: 46.5, w: 6.6, h: 4.0, d: 6, rh: 1.8, wall: "#d9b98c" },
  { x: -4, z: 47.5, w: 7.6, h: 4.8, d: 6.2, rh: 2.1, wall: "#eadfc6" },
  { x: 6.5, z: 46.5, w: 6.8, h: 4.2, d: 6, rh: 1.9, wall: "#d8a878" },
  { x: 16.5, z: 45.5, w: 8.2, h: 4.8, d: 6.5, rh: 2.1, wall: "#e3c9a0" },
  { x: 27, z: 47, w: 6.6, h: 4.4, d: 6, rh: 1.9, wall: "#cfae84" },
  { x: -17, z: 57, w: 8.4, h: 5.0, d: 6.5, rh: 2.0, wall: "#e0c59c" },
  { x: 1, z: 58, w: 9.2, h: 5.8, d: 7, rh: 2.3, wall: "#ecd9b6" },
  { x: 15, z: 57, w: 7.2, h: 4.8, d: 6, rh: 2.0, wall: "#d6b088" },
  { x: 29, z: 59, w: 8.4, h: 5.4, d: 6.5, rh: 2.1, wall: "#e4cca4" },
  { x: -32, z: 54, w: 7.2, h: 4.6, d: 6, rh: 1.9, wall: "#d9c09a" },
];

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#efb489", 50, 380);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private ball: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, M: Record<string, THREE.Material> = {};
    // ---- sky ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudTex(k, LOOK.day.cloud.lit, LOOK.day.cloud.mid, LOOK.day.cloud.shade)),
      golden: [0, 1, 2, 3].map((k) => cloudTex(k, LOOK.golden.cloud.lit, LOOK.golden.cloud.mid, LOOK.golden.cloud.shade)),
    };
    for (let i = 0; i < 10; i++) {
      const a = -0.9 + (i / 9) * 1.8 + 0.15, d = 640 + (i % 3) * 50; // clustered toward +z (the backdrop of every shot)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.golden[i % 4], color: new THREE.Color(1.05, 1.0, 1.0), transparent: true, depthWrite: false, fog: false }));
      const w = 120 + (i % 4) * 34;
      m.position.set(d * Math.sin(a) * 1.1, 70 + (i % 4) * 34, d * Math.cos(a));
      m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground + pitch ----
    const b = new Batch();
    M.grass = lam("pc_grass", () => ({ map: rep(grassField(), 120, 120) }));
    M.dirt = lam("pc_dirt", () => ({ map: dirtPitch() }));
    b.add(quadUp(-420, 420, -420, 420, 140, 140, -0.03), M.grass);
    b.add(quadUp(PITCH.x0, PITCH.x1, PITCH.z0, PITCH.z1, 1, 1, 0.0), M.dirt);
    // ---- concrete stand ----
    M.conc = lam("pc_conc", () => ({ map: rep(concrete(), 1, 1) }));
    
    const S = STAND;
    for (let r = 0; r < S.rows; r++) {
      const top = S.stepH * (r + 1), z0 = S.z0 + S.stepD * r, z1 = z0 + S.stepD;
      b.add(boxGeo(V(S.x0, 0, z0), V(S.x1, top, z1), 2.6, false), M.conc);
      // darker worn seat strip along the front edge of each step
    }
    b.add(boxGeo(V(S.x0 - 0.35, 0, S.z0 + S.stepD * S.rows), V(S.x1 + 0.35, 3.1, S.z0 + S.stepD * S.rows + 0.35), 3), M.conc);
    b.add(boxGeo(V(S.x0 - 0.35, 0, S.z0), V(S.x0, 2.5, S.z0 + S.stepD * S.rows), 3), M.conc);
    b.add(boxGeo(V(S.x1, 0, S.z0), V(S.x1 + 0.35, 2.5, S.z0 + S.stepD * S.rows), 3), M.conc);
    // steel rail along the front of the stand
    M.rail = lam("pc_rail", () => ({ color: "#3c4250" }));
    for (const x of [S.x0, S.x0 + 4.3, S.x0 + 8.6, S.x0 + 13, S.x0 + 17.3, S.x0 + 21.6, S.x1]) b.add(boxGeo(V(x - 0.04, 0, S.z0 - 0.05), V(x + 0.04, 0.95, S.z0 + 0.03), 0), M.rail);
    b.add(boxGeo(V(S.x0 - 0.05, 0.9, S.z0 - 0.06), V(S.x1 + 0.05, 0.98, S.z0 + 0.02), 0), M.rail);

    // ---- goals ----
    M.post = lam("pc_post", () => ({ color: "#f1eee6" }));
    M.net = lam("pc_net", () => ({ map: rep(netTex(), 6, 2), transparent: false, alphaTest: 0.35, side: THREE.DoubleSide }));
    for (const s of [-1, 1]) {
      const gx = s * 44, dep = 1.7 * s, hw = 3.66, hh = 2.44, r = 0.075;
      for (const zz of [-hw, hw]) b.add(boxGeo(V(gx - r, 0, zz - r), V(gx + r, hh + r, zz + r), 0), M.post);
      b.add(boxGeo(V(gx - r, hh - r, -hw - r), V(gx + r, hh + r, hw + r), 0), M.post);
      // net: back, top, sides
      const bx = gx + dep;
      b.add(quad(V(bx, 0, -hw), V(bx, 0, hw), V(bx, hh, hw), V(bx, hh, -hw), 6, 2), M.net);
      b.add(quad(V(gx, hh, -hw), V(gx, hh, hw), V(bx, hh, hw), V(bx, hh, -hw), 6, 1), M.net);
      b.add(quad(V(gx, 0, -hw), V(bx, 0, -hw), V(bx, hh, -hw), V(gx, hh, -hw), 1, 2), M.net);
      b.add(quad(V(gx, 0, hw), V(bx, 0, hw), V(bx, hh, hw), V(gx, hh, hw), 1, 2), M.net);
    }
    // corner flags (plain cream pennant on a wooden pole)
    M.pole = lam("pc_pole", () => ({ color: "#7a5a3c" }));
    M.pennant = lam("pc_pennant", () => ({ color: "#c8372d", side: THREE.DoubleSide }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const fx = sx * 44, fz = sz * 21;
      b.add(boxGeo(V(fx - 0.025, 0, fz - 0.025), V(fx + 0.025, 1.55, fz + 0.025), 0), M.pole);
      b.add(tri(V(fx, 1.52, fz), V(fx, 1.3, fz), V(fx + 0.42 * sx, 1.43, fz + 0.1 * sx)), M.pennant);
      b.add(tri(V(fx, 1.52, fz), V(fx + 0.42 * sx, 1.43, fz + 0.1 * sx), V(fx, 1.3, fz), ), M.pennant);
    }

    // ---- village ----
    const wallMats = new Map<string, THREE.Material>();
    const wm = (hex: string) => { let m = wallMats.get(hex); if (!m) { m = lam("pc_wall" + hex, () => ({ color: hex, map: rep(concrete(), 1, 1) })); wallMats.set(hex, m); } return m; };
    M.roof = lam("pc_roof", () => ({ map: rep(roofTex(), 4, 1.6) }));
    M.roofDark = lam("pc_roofDark", () => ({ color: "#5a4a52", map: rep(roofTex(), 2, 1) }));
    let wi = 0;
    for (const h of HOUSES) {
      const { x, z, w, h: hh, d, rh, wall } = h, y0 = -0.05;
      b.add(boxGeo(V(x - w / 2, y0, z - d / 2), V(x + w / 2, hh, z + d / 2), 3.2), wm(wall));
      const ox = w / 2 + 0.3, oz = d / 2 + 0.3, ey = hh - 0.05, ry = hh + rh;
      // ridge along x: two slopes
      b.add(quad(V(x - ox, ey, z + oz), V(x + ox, ey, z + oz), V(x + ox, ry, z), V(x - ox, ry, z), w / 3, rh / 1.5), M.roof);
      b.add(quad(V(x + ox, ey, z - oz), V(x - ox, ey, z - oz), V(x - ox, ry, z), V(x + ox, ry, z), w / 3, rh / 1.5), M.roof);
      // gable ends
      b.add(tri(V(x - w / 2, hh, z - d / 2), V(x - w / 2, hh, z + d / 2), V(x - w / 2, ry - 0.1, z)), wm(wall));
      b.add(tri(V(x + w / 2, hh, z + d / 2), V(x + w / 2, hh, z - d / 2), V(x + w / 2, ry - 0.1, z)), wm(wall));
      // windows on the front facade (z - d/2): a few warm-lit, the rest dark
      const nW = Math.max(2, Math.floor(w / 2.6));
      for (let i = 0; i < nW; i++) {
        const wx = x - w / 2 + ((i + 0.5) * w) / nW, wy = hh * 0.52, lit = (wi++ * 7 + i * 3) % 5 < 2;
        const m = lit ? this.litMat("#ffcf8a", 1.7) : this.darkMat();
        b.add(quad(V(wx - 0.42, wy - 0.55, z - d / 2 - 0.03), V(wx + 0.42, wy - 0.55, z - d / 2 - 0.03), V(wx + 0.42, wy + 0.55, z - d / 2 - 0.03), V(wx - 0.42, wy + 0.55, z - d / 2 - 0.03), 1, 1), m);
      }
    }
    // church: nave + tower + spire
    {
      const x = -20, z = 57, m = wm("#e9dcc0"), mc = wm("#dccfb4");
      b.add(boxGeo(V(x - 4, 0, z), V(x + 4, 7.5, z + 13), 5), m);
      b.add(tri(V(x + 4, 7.5, z), V(x + 4, 7.5, z + 13), V(x + 4, 10.6, z + 6.5)), m);
      b.add(tri(V(x - 4, 7.5, z + 13), V(x - 4, 7.5, z), V(x - 4, 10.6, z + 6.5)), m);
      b.add(quad(V(x - 4.2, 7.5, z + 13.3), V(x - 4.2, 7.5, z - 0.3), V(x - 4.2, 10.5, z + 6.5), V(x - 4.2, 10.5, z + 6.5), 3, 1.5), M.roof);
      // tower in front (toward the pitch)
      b.add(boxGeo(V(x - 2.2, 0, z - 4.5), V(x + 2.2, 17, z - 0.1), 4), mc);
      const sp = new THREE.ConeGeometry(3.1, 6.5, 4);
      sp.rotateY(Math.PI / 4);
      b.add(sp, M.roofDark, new THREE.Matrix4().makeTranslation(x, 17 + 3.25, z - 2.3));
      b.add(quad(V(x - 0.7, 13.2, z - 4.54), V(x + 0.7, 13.2, z - 4.54), V(x + 0.7, 15.0, z - 4.54), V(x - 0.7, 15.0, z - 4.54), 1, 1), this.litMat("#ffe0a0", 1.5));
    }
    // floodlight tower behind the stand
    {
      const x = 14.2, z = 32.4;
      b.add(boxGeo(V(x - 0.12, 0, z - 0.12), V(x + 0.12, 9.5, z + 0.12), 0), M.rail);
      b.add(boxGeo(V(x - 1.1, 9.4, z - 0.15), V(x + 1.1, 9.6, z + 0.15), 0), M.rail);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const lx = x - 0.8 + i * 0.8, ly = 9.75 + j * 0.45;
        b.add(boxGeo(V(lx - 0.26, ly - 0.14, z - 0.2), V(lx + 0.26, ly + 0.14, z - 0.14), 0), this.litMat("#fff1c8", 2.6));
      }
    }
    b.build(R, true);

    // ---- hills (far, fogged) ----
    const hillMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7d7668" }));
    const hillMat2 = twoTone(new THREE.MeshLambertMaterial({ color: "#8a7a80" }));
    const sg = new THREE.SphereGeometry(1, 32, 16);
    for (const [x, z, rx, ry, rz, m] of [[-150, 330, 230, 46, 90, hillMat], [120, 300, 210, 38, 90, hillMat2], [330, 260, 190, 52, 80, hillMat], [-360, 250, 200, 40, 90, hillMat2], [30, 420, 300, 60, 90, hillMat2]] as const) {
      const mesh = new THREE.Mesh(sg, m); mesh.position.set(x, -6, z); mesh.scale.set(rx, ry, rz); mesh.receiveShadow = false; mesh.castShadow = false; R.add(mesh);
    }

    // ---- the ball ----
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 32, 20), new THREE.MeshBasicMaterial({ map: ballTex(), color: new THREE.Color(1.0, 0.93, 0.86) }));
    this.ball.castShadow = true; this.ball.receiveShadow = true; R.add(this.ball);
  }

  private litCache = new Map<string, THREE.MeshBasicMaterial>();
  private litMat(hex: string, k: number) {
    const key = hex + k; let m = this.litCache.get(key);
    if (!m) { m = new THREE.MeshBasicMaterial({ color: untone(hex).multiplyScalar(k), fog: true }); (m as THREE.MeshBasicMaterial & { fog: boolean }).fog = true; this.litCache.set(key, m); }
    return m;
  }
  private _dark: THREE.Material | null = null;
  private darkMat() { return this._dark ?? (this._dark = lam("pc_winDark", () => ({ color: "#3a3848" }))); }

  /** camera-relative sun, frozen per shot: mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: { az: number; el: number }) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAtLocal(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAtLocal(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && (s.sunAz ?? L.az) > -60 && (s.sunAz ?? L.az) < 60;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- ball ----
    const bp = ballAt(t);
    this.ball.position.set(bp[0], bp[1], bp[2]);
    this.ball.rotation.set(0.18 * Math.sin(t * 2.7), 0.1 * Math.sin(t * 1.3), ballRoll(t));
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const camInfo: CamInfo = { pos: cam.position, right, sun: sunDir };
    const st = stage(id, f, camInfo);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.0 * sc2, p.z), 3.0 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = p.cast ?? true;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const fx = this.fx(fi++);
      fx.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      fx.use(!!p.soft);
      fx.mesh.visible = true;
      fx.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) fx.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { fx.mesh.quaternion.copy(cam.quaternion); fx.mesh.rotateZ(p.rot ?? 0); }
      fx.mesh.scale.set(p.w, p.h, 1);
      fused.push(fx);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const fx of fused) fx.bind();
    void boyX; void V3;
    return focus;
  }
}
