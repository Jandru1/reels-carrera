// SimFinal place as one three.js scene: a floodlit night stadium, packed bowl all around the pitch (unlit painted
// crowd tiles so the stands read bright), LED boards, goals with nets, floodlight strips and masts, night sky, the ball
// and the cast. update(id, f, cam, scene) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, quadUp, quad, V, lam, ctex, rep, nightPitch, crowdTex, adTex, PITCH, netTex, ballTex } from "./build";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, CamInfo } from "./cast";
import { FPS, SHOTS, GOAL, ballAt, ballRot, V3, ShotDef, camAt as camAtLocal } from "./story";

// stadium dimensions (metres)
const ZF = 34.5, XF = 52.5, ROWS = 24, STEP_D = 0.95, STEP_H = 0.62, FRONT_Y = 1.3;
const Y_TOP = FRONT_Y + ROWS * STEP_H, ZB = ZF + ROWS * STEP_D, XB = XF + ROWS * STEP_D;
const END_P = 60.5, END_M = 54.5; // front of the end stands (extra run-off behind the +x goal where the goal camera lives)
const SKY_T = 19.5;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1d2b5a", 70, 460);
  private sunCache = new Map<number, THREE.Vector3>();
  private ball: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, M: Record<string, THREE.Material> = {};
    // ---- night sky ----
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
    this.hemi = new THREE.HemisphereLight("#8fa6e0", "#2a3348", 1.0);
    this.sun = new THREE.DirectionalLight("#eef2ff", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.0);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    // ---- ground: dark track around the pitch, then the pitch painting on top ----
    const b = new Batch();
    M.track = lam("sf_track", () => ({ color: "#4a5266" }));
    M.pitch = lam("sf_pitch", () => ({ map: nightPitch() }));
    b.add(quadUp(-120, 120, -110, 110, 1, 1, -0.04), M.track);
    b.add(quadUp(PITCH.x0, PITCH.x1, PITCH.z0, PITCH.z1, 1, 1, 0.0), M.pitch);

    // ---- stands: unlit painted crowd tiles (packed), mesh stands toward the camera ----
    const crowdHome = new THREE.MeshBasicMaterial({ map: rep(crowdTex(0), 1, 1), color: new THREE.Color(1.08, 1.08, 1.1) });
    const crowdAway = new THREE.MeshBasicMaterial({ map: rep(crowdTex(1), 1, 1), color: new THREE.Color(1.04, 1.04, 1.08) });
    const crowdGray = new THREE.MeshBasicMaterial({ map: rep(crowdTex(0), 1, 1), color: new THREE.Color(0.86, 0.88, 0.98) });
    const crowdSide = new THREE.MeshBasicMaterial({ map: rep(crowdTex(0), 1, 1), color: new THREE.Color(0.9, 0.92, 1.02), side: THREE.DoubleSide });
    const crowdAwaySide = new THREE.MeshBasicMaterial({ map: rep(crowdTex(1), 1, 1), color: new THREE.Color(0.92, 0.92, 1.0), side: THREE.DoubleSide });
    const slopeV = Math.hypot(ROWS * STEP_D, ROWS * STEP_H) / 16; // crowd tile = 16 m x 16 m (30 x 21 fans)
    const uW = (len: number) => len / 16;
    // north side stand (z = -ZF): the main backdrop, full of home fans (white)
    {
      const a = V(-XF, FRONT_Y, -ZF), bb = V(XF, FRONT_Y, -ZF), c = V(XF, Y_TOP, -ZB), d = V(-XF, Y_TOP, -ZB);
      b.add(quad(a, bb, c, d, uW(2 * XF), slopeV), crowdHome);
    }
    // south side stand (z = +ZF): home fans, with the away block (blaugrana) in the middle
    {
      const blk = 15; // away block x in [-blk, blk]
      const seg = (x0: number, x1: number, mat: THREE.Material) =>
        b.add(quad(V(x1, FRONT_Y, ZF), V(x0, FRONT_Y, ZF), V(x0, Y_TOP, ZB), V(x1, Y_TOP, ZB), uW(x1 - x0), slopeV), mat);
      seg(-XF, -blk, crowdHome); seg(-blk, blk, crowdAway); seg(blk, XF, crowdHome);
    }
    // east end stand (x = +END_P .. XB+7): the end the goal camera looks toward the pitch from -> fills the far view of shot 4/5
    {
      const xb = END_P + ROWS * STEP_D;
      b.add(quad(V(END_P, FRONT_Y, -ZF), V(END_P, FRONT_Y, ZF), V(xb, Y_TOP, ZF), V(xb, Y_TOP, -ZF), uW(2 * ZF), slopeV), crowdHome);
      {
        const blk = 11;
        const seg = (z0: number, z1: number, mat: THREE.Material) =>
          b.add(quad(V(END_P, FRONT_Y, z0), V(END_P, FRONT_Y, z1), V(xb, Y_TOP, z1), V(xb, Y_TOP, z0), uW(z1 - z0), slopeV), mat);
        seg(-ZF, -blk, crowdHome); seg(-blk, blk, crowdAway); seg(blk, ZF, crowdHome);
      }
    }
    // west end stand (x = -END_M .. -END_M-ROWS*STEP_D)
    {
      const xb = END_M + ROWS * STEP_D;
      b.add(quad(V(-END_M, FRONT_Y, ZF), V(-END_M, FRONT_Y, -ZF), V(-xb, Y_TOP, -ZF), V(-xb, Y_TOP, ZF), uW(2 * ZF), slopeV), crowdGray);
    }
    // corner fillers (triangular decks between the stands)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const xf = sx > 0 ? END_P : END_M, xb = xf + ROWS * STEP_D, cxm = 54; // outer x at the corner deck
      const A = V(sx * XF, FRONT_Y, sz * ZF), B = V(sx * XF, Y_TOP, sz * ZB), C = V(sx * Math.max(xb, cxm + 20), Y_TOP, sz * ZB), D = V(sx * xf, Y_TOP, sz * ZF);
      b.add(quad(A, B, C, D, uW(14), slopeV), crowdSide);
      b.add(quad(A, D, C, B, uW(14), slopeV), crowdAwaySide);
    }

    // ---- concrete: parapets, fascia + roof ring, dark steel ----
    M.conc = lam("sf_conc", () => ({ color: "#7c8296" }));
    M.steel = lam("sf_steel", () => ({ color: "#2a3248" }));
    const para = (x0: number, x1: number, z0: number, z1: number) => b.add(boxGeo(V(x0, 0, z0), V(x1, FRONT_Y + 0.05, z1), 0), M.conc);
    para(-XF, XF, -ZF - 0.3, -ZF); para(-XF, XF, ZF, ZF + 0.3);
    para(END_P, END_P + 0.3, -ZF - 0.3, ZF + 0.3); para(-END_M - 0.3, -END_M, -ZF - 0.3, ZF + 0.3);
    // fascia band + roof slab above every stand
    const xbP = END_P + ROWS * STEP_D, xbM = END_M + ROWS * STEP_D;
    b.add(boxGeo(V(-XF, Y_TOP, -ZB - 1.4), V(XF, SKY_T, -ZB), 0), M.steel);
    b.add(boxGeo(V(-XF, Y_TOP, ZB), V(XF, SKY_T, ZB + 1.4), 0), M.steel);
    b.add(boxGeo(V(END_P + ROWS * STEP_D, Y_TOP, -ZB - 1.4), V(END_P + ROWS * STEP_D + 1.4, SKY_T, ZB + 1.4), 0), M.steel);
    b.add(boxGeo(V(-xbM - 1.4, Y_TOP, -ZB - 1.4), V(-xbM, SKY_T, ZB + 1.4), 0), M.steel);
    // roof lips (cantilever) hanging over the top rows toward the pitch
    b.add(boxGeo(V(-XF, SKY_T - 0.5, -ZB), V(XF, SKY_T, -ZB + 9), 0), M.steel);
    b.add(boxGeo(V(-XF, SKY_T - 0.5, ZB - 9), V(XF, SKY_T, ZB), 0), M.steel);
    b.add(boxGeo(V(xbP, SKY_T - 0.5, -ZB), V(xbP + 9, SKY_T, ZB), 0), M.steel);
    b.add(boxGeo(V(-xbM - 9, SKY_T - 0.5, -ZB), V(-xbM, SKY_T, ZB), 0), M.steel);

    // ---- floodlight strips under the roof lips (emissive, they bloom) ----
    const lamp = (hex: string, k: number) => this.litMat(hex, k);
    const strip = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), lamp("#fff3d2", 3.4));
    for (const sx of [-1, 1]) for (const seg of [[-46, -16], [-13, 13], [16, 46]] as const) strip(seg[0], SKY_T - 1.15, sx > 0 ? ZB - 8.6 : -ZB + 8.3, seg[1], SKY_T - 0.55, sx > 0 ? ZB - 8.3 : -ZB + 8.6);
    for (const seg of [[-30, -12], [-10, 10], [12, 30]] as const) {
      strip(xbP - 8.6, SKY_T - 1.15, seg[0], xbP - 8.3, SKY_T - 0.55, seg[1]);
      strip(-xbM + 8.3, SKY_T - 1.15, seg[0], -xbM + 8.6, SKY_T - 0.55, seg[1]);
    }
    // floodlight masts at the four outer corners of the roof
    for (const [mx, mz] of [[xbP + 1.0, ZB + 1.0], [xbP + 1.0, -ZB - 1.0], [-xbM - 1.0, ZB + 1.0], [-xbM - 1.0, -ZB - 1.0]] as const) {
      b.add(boxGeo(V(mx - 0.25, SKY_T, mz - 0.25), V(mx + 0.25, SKY_T + 9, mz + 0.25), 0), M.steel);
      const cx2 = mx - Math.sign(mx) * 0.4, cz2 = mz - Math.sign(mz) * 0.4;
      b.add(boxGeo(V(cx2 - 2.0, SKY_T + 7.6, cz2 - 0.25), V(cx2 + 2.0, SKY_T + 9.0, cz2 + 0.25), 0), lamp("#fff8e4", 3.8));
    }

    // ---- LED advertising boards around the pitch ----
    const ad = new THREE.MeshBasicMaterial({ map: rep(adTex(), 1, 1), color: new THREE.Color(1.18, 1.18, 1.22), side: THREE.DoubleSide });
    const adH = 0.95, zh = 33.6, xh = 51.6;
    b.add(quad(V(-xh, 0, -zh), V(xh, 0, -zh), V(xh, adH, -zh), V(-xh, adH, -zh), (2 * xh) / 8, 1), ad);
    b.add(quad(V(-xh, 0, zh), V(xh, 0, zh), V(xh, adH, zh), V(-xh, adH, zh), (2 * xh) / 8, 1), ad);
    b.add(quad(V(xh, 0, -zh), V(xh, 0, zh), V(xh, adH, zh), V(xh, adH, -zh), (2 * zh) / 8, 1), ad);
    b.add(quad(V(-xh, 0, -zh), V(-xh, 0, zh), V(-xh, adH, zh), V(-xh, adH, -zh), (2 * zh) / 8, 1), ad);

    // ---- goals ----
    M.post = lam("sf_post", () => ({ color: "#f4f2ec" }));
    M.net = lam("sf_net", () => ({ map: rep(netTex(), 6, 2), transparent: false, alphaTest: 0.35, side: THREE.DoubleSide }));
    for (const s of [-1, 1]) {
      const gx = s * GOAL.x, dep = GOAL.depth * s, hw = GOAL.hw, hh = GOAL.hh, r = 0.075;
      for (const zz of [-hw, hw]) b.add(boxGeo(V(gx - r, 0, zz - r), V(gx + r, hh + r, zz + r), 0), M.post);
      b.add(boxGeo(V(gx - r, hh - r, -hw - r), V(gx + r, hh + r, hw + r), 0), M.post);
      const bx = gx + dep;
      b.add(quad(V(bx, 0, -hw), V(bx, 0, hw), V(bx, hh, hw), V(bx, hh, -hw), 6, 2), M.net);
      b.add(quad(V(gx, hh, -hw), V(gx, hh, hw), V(bx, hh, hw), V(bx, hh, -hw), 6, 1), M.net);
      b.add(quad(V(gx, 0, -hw), V(bx, 0, -hw), V(bx, hh, -hw), V(gx, hh, -hw), 1, 2), M.net);
      b.add(quad(V(gx, 0, hw), V(bx, 0, hw), V(bx, hh, hw), V(gx, hh, hw), 1, 2), M.net);
    }
    // corner flags
    M.pole = lam("sf_pole", () => ({ color: "#7a5a3c" }));
    M.pennant = lam("sf_pennant", () => ({ color: "#c8372d", side: THREE.DoubleSide }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const fx = sx * 50, fz = sz * 32;
      b.add(boxGeo(V(fx - 0.025, 0, fz - 0.025), V(fx + 0.025, 1.55, fz + 0.025), 0), M.pole);
      b.add(quad(V(fx, 1.52, fz), V(fx, 1.3, fz), V(fx + 0.42 * sx, 1.43, fz + 0.1 * sx), V(fx + 0.42 * sx, 1.43, fz + 0.1 * sx)), M.pennant);
    }
    b.build(R, false);

    // ---- the ball ----
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 20), new THREE.MeshBasicMaterial({ map: ballTex(), color: new THREE.Color(1.08, 1.04, 0.98) }));
    this.ball.castShadow = true; this.ball.receiveShadow = true; R.add(this.ball);
  }

  private litCache = new Map<string, THREE.MeshBasicMaterial>();
  private litMat(hex: string, k: number) {
    const key = hex + k; let m = this.litCache.get(key);
    if (!m) { m = new THREE.MeshBasicMaterial({ color: untone(hex).multiplyScalar(k), fog: true }); this.litCache.set(key, m); }
    return m;
  }

  /** camera-relative key light (floodlights), frozen per shot: mean view direction turned by az toward screen right, lifted by el */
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
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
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
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    // ---- ball ----
    const bp = ballAt(f), br = ballRot(f);
    this.ball.position.set(bp[0], bp[1], bp[2]);
    this.ball.rotation.set(br[0], br[1], br[2]);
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
    void FPS; void V3; void ctex;
    return focus;
  }
}
