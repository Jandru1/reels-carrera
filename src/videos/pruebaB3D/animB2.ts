// VERSIÓN B2: animaciones reales de Mixamo (correr.fbx, chutar.fbx, celebrar.fbx) cargadas con FBXLoader.
// La malla original de Mixamo se oculta; cada pieza del muñeco V4 se cuelga de un hueso con un "holder" fijo:
//   pieza_mundo(t) = T(b(t)) · R_delta(t) · T(c) · R(W)     con R_delta = R_hueso(t)·R_hueso(rest)⁻¹
//   holder.matrix  = (parte 3x3 de la matriz mundo en reposo del hueso)⁻¹ · T(c) · R(W)
// Así cada pieza pivota en el origen de su hueso (sin palanca), conserva el tamaño V4 y gira con el hueso.
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { staticFile } from "remotion";
import { buildV4 } from "../variantes/v4RealIntermedia";
import { JOINTS, JointName } from "../variantes/rig";
import { K_SCALE, FACE_RUN, FACE_KICK, FACE_CELEB, CELEB, P0, RUN_X0, RUN_V, FPS, SHOT, CLIP_START } from "./timeline";

const clean = (n: string) => n.replace(/^mixamorig[:_]?/i, "");
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const YOFF = -0.040; // el tobillo Mixamo en reposo está a 0,128·K = 0,122 m y la suela V4 baja 0,082: suela en el suelo

/** base ortonormal: −Y local de la pieza apunta a `dir` (hacia el hueso hijo) */
const basisLimb = (dir: THREE.Vector3) => {
  const y = dir.clone().multiplyScalar(-1).normalize();
  const z = FWD.clone().addScaledVector(y, -FWD.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x, y, z);
};
/** base para el pie: +Z local hacia la punta */
const basisFoot = (dir: THREE.Vector3) => {
  const z = new THREE.Vector3(dir.x, 0, dir.z).normalize();
  const x = new THREE.Vector3().crossVectors(UP, z);
  return new THREE.Matrix4().makeBasis(x, UP.clone(), z);
};

type ClipName = "correr" | "chutar" | "celebrar";

const fetchFbx = async (name: ClipName) => {
  const res = await fetch(staticFile(`mixamo/${name}.fbx`));
  if (!res.ok) throw new Error(`FBX ${name}: ${res.status}`);
  const buf = await res.arrayBuffer();
  return new FBXLoader().parse(buf, "");
};

export class ActorB2 {
  container = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private actions: Record<ClipName, THREE.AnimationAction>;
  private cur: ClipName | null = null;
  private pelvisJoint: THREE.Group;
  shadow = { x: 0, z: 0 };
  visible = true;

  constructor(run: THREE.Group, clips: Record<ClipName, THREE.AnimationClip>) {
    this.container.add(run);
    // 1) esqueleto de referencia + pose de reposo (T-pose) del FBX
    run.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.visible = false; });
    run.scale.setScalar(K_SCALE * 0.01); // FBXLoader da los huesos en cm: a metros y desplazamientos ×K_SCALE
    run.updateMatrixWorld(true);
    const bones: Record<string, THREE.Bone> = {};
    const restPos: Record<string, THREE.Vector3> = {};
    const restInv3: Record<string, THREE.Matrix4> = {};
    run.traverse((o) => {
      if ((o as THREE.Bone).isBone) {
        const k = clean(o.name);
        bones[k] = o as THREE.Bone;
        restPos[k] = o.getWorldPosition(new THREE.Vector3());
        const m = new THREE.Matrix4().copy(o.matrixWorld);
        m.setPosition(0, 0, 0); // solo rotación·escala (inversa de un 3x3 sin traslación)
        restInv3[k] = m.invert();
      }
    });
    const rp = (k: string) => {
      if (!restPos[k]) throw new Error(`hueso no encontrado: ${k} (hay ${Object.keys(restPos).length}: ${Object.keys(restPos).slice(0, 5).join(",")}…)`);
      return restPos[k];
    };
    // 2) piezas del muñeco V4 (se separan de su raíz y se cuelgan de los huesos)
    const rig = buildV4("alegre", { x: 0, y: -0.003 }); // mirada algo baja, hacia el balón / la acción
    for (const j of JOINTS) rig.joints[j].removeFromParent();
    this.pelvisJoint = rig.joints.pelvis;

    const attach = (joint: JointName, bone: string, W: THREE.Matrix4, c: THREE.Vector3 = new THREE.Vector3()) => {
      const holder = new THREE.Group();
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(new THREE.Matrix4().copy(restInv3[bone]).multiply(new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)).multiply(W));
      const g = rig.joints[joint];
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1);
      holder.add(g);
      bones[bone].add(holder);
    };
    const I = new THREE.Matrix4();
    // tronco y cabeza: misma orientación relativa que en reposo; el torso baja 3 cm para solapar el pantalón
    attach("pelvis", "Hips", I);
    attach("spine", "Spine", I, new THREE.Vector3(0, -0.03, 0));
    attach("neck", "Neck", I);
    attach("head", "Head", I);
    // extremidades: −Y de la pieza apunta al hueso hijo
    const limbs: Array<[JointName, string, string, boolean]> = [
      ["shoulderL", "LeftArm", "LeftForeArm", false], ["elbowL", "LeftForeArm", "LeftHand", false], ["wristL", "LeftHand", "LeftForeArm", true],
      ["shoulderR", "RightArm", "RightForeArm", false], ["elbowR", "RightForeArm", "RightHand", false], ["wristR", "RightHand", "RightForeArm", true],
      ["hipL", "LeftUpLeg", "LeftLeg", false], ["kneeL", "LeftLeg", "LeftFoot", false],
      ["hipR", "RightUpLeg", "RightLeg", false], ["kneeR", "RightLeg", "RightFoot", false],
    ];
    for (const [joint, bone, child, rev] of limbs) {
      const dir = new THREE.Vector3().subVectors(rp(child), rp(bone));
      if (rev) dir.multiplyScalar(-1);
      attach(joint, bone, basisLimb(dir));
    }
    // pies: +Z de la pieza mira hacia la punta
    for (const [joint, bone, toe] of [["ankleL", "LeftFoot", "LeftToeBase"], ["ankleR", "RightFoot", "RightToeBase"]] as Array<[JointName, string, string]>) {
      const dir = new THREE.Vector3().subVectors(rp(toe), rp(bone));
      attach(joint, bone, basisFoot(dir));
    }
    // 3) mezclador con los tres clips
    this.mixer = new THREE.AnimationMixer(run);
    this.actions = {
      correr: this.mixer.clipAction(clips.correr),
      chutar: this.mixer.clipAction(clips.chutar),
      celebrar: this.mixer.clipAction(clips.celebrar),
    };
    this.actions.correr.setLoop(THREE.LoopRepeat, Infinity);
    this.actions.chutar.setLoop(THREE.LoopOnce, 1); this.actions.chutar.clampWhenFinished = true;
    this.actions.celebrar.setLoop(THREE.LoopOnce, 1); this.actions.celebrar.clampWhenFinished = true;
  }

  private setClip(name: ClipName, t: number) {
    if (this.cur !== name) {
      for (const k of Object.keys(this.actions) as ClipName[]) this.actions[k].stop();
      this.actions[name].reset().play();
      this.cur = name;
    }
    const a = this.actions[name];
    const dur = a.getClip().duration;
    // correr en bucle continuo durante todo el plano: el tiempo se envuelve módulo la duración del clip
    a.time = a.loop === THREE.LoopRepeat ? ((t % dur) + dur) % dur : Math.min(Math.max(0, t), dur - 1e-4);
    this.mixer.update(0);
  }

  apply(f: number) {
    if (f >= SHOT.PANEL && f < SHOT.CELEB) { this.container.visible = false; this.visible = false; return; }
    this.container.visible = true; this.visible = true;
    const c = this.container;
    if (f < CLIP_START) {
      // carrera en el sitio del clip correr: el contenedor avanza con el jugador
      this.setClip("correr", f / FPS);
      c.position.set(RUN_X0 + (RUN_V * f) / FPS, YOFF, P0.z); c.rotation.set(0, FACE_RUN, 0);
    } else if (f < SHOT.PANEL) {
      // el clip chutar lleva su propio desplazamiento (root motion): el contenedor se queda en P0
      this.setClip("chutar", (f - CLIP_START) / FPS);
      c.position.set(P0.x, YOFF, P0.z); c.rotation.set(0, FACE_KICK, 0);
    } else {
      this.setClip("celebrar", (f - SHOT.CELEB + 10) / FPS);
      c.position.set(CELEB.x, YOFF, CELEB.z); c.rotation.set(0, FACE_CELEB, 0);
    }
    c.updateMatrixWorld(true);
    const v = this.pelvisJoint.getWorldPosition(new THREE.Vector3());
    this.shadow.x = v.x; this.shadow.z = v.z;
  }
}

let cache: Promise<ActorB2> | null = null;
/** carga los tres FBX una sola vez y devuelve el actor B2 */
export const loadB2 = () => {
  if (!cache) {
    cache = (async () => {
      const [run, kick, celeb] = await Promise.all([fetchFbx("correr"), fetchFbx("chutar"), fetchFbx("celebrar")]);
      if (!run.animations.length || !kick.animations.length || !celeb.animations.length) throw new Error("FBX sin animaciones");
      return new ActorB2(run, { correr: run.animations[0], chutar: kick.animations[0], celebrar: celeb.animations[0] });
    })();
    cache.catch(() => { cache = null; });
  }
  return cache;
};
