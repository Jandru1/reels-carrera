// Biblioteca Mixamo para muñeco V4 - función reutilizable
// Carga FBX, crea actor V4 con holders por hueso, y aplica animaciones por nombre
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { staticFile } from "remotion";
import { buildV4, buildMuneco, type MunecoConfig, type Expr, type Gaze } from "./variantes/v4RealIntermedia";
import { JOINTS, JointName, Rig } from "./variantes/rig";
import type { Gaze } from "./variantes/v4RealIntermedia";
import bibliotecaData from "../../assets/mixamo/biblioteca.json";

export type BiblioEntry = typeof bibliotecaData[0];

const clean = (n: string) => n.replace(/^mixamorig\d*[:_]?/i, "");
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const K_SCALE = 0.95;
const YOFF = -0.040; // suela en suelo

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

type ClipName = string;

const fetchFbx = async (filename: string): Promise<THREE.Group> => {
  if (!filename) throw new Error("FBX sin nombre de archivo (entrada de biblioteca sin archivo)");
  const res = await fetch(staticFile(`mixamo/${filename}`));
  if (!res.ok) throw new Error(`FBX ${filename}: ${res.status}`);
  const buf = await res.arrayBuffer();
  return new FBXLoader().parse(buf, "");
};

/** Entradas que son animaciones reales (excluye notas y entradas sin archivo) */
export const animEntries = bibliotecaData.filter((e) => e.archivo && e.tipo !== "nota");

export class MixamoActor {
  container = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private actions: Map<string, THREE.AnimationAction> = new Map();
  private curClip: string | null = null;
  private refSkeleton: THREE.Group; // esqueleto de referencia (T-pose) para holders
  readonly bones: Map<string, THREE.Bone> = new Map();
  private restInv3: Map<string, THREE.Matrix4> = new Map();
  private restPos: Map<string, THREE.Vector3> = new Map();
  private pelvisJoint: THREE.Group;
  private bindQuat: Map<string, THREE.Quaternion> = new Map();
  private bindPos: Map<string, THREE.Vector3> = new Map();
  shadow = { x: 0, z: 0 };
  visible = true;

  constructor(refSkeleton: THREE.Group, clips: Map<string, THREE.AnimationClip>, rig: Rig) {
    this.refSkeleton = refSkeleton;
    this.container.add(refSkeleton);

    // 1) ocultar malla original Mixamo
    refSkeleton.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.visible = false; });
    refSkeleton.scale.setScalar(K_SCALE * 0.01); // cm -> metros * K_SCALE
    refSkeleton.updateMatrixWorld(true);

    // 2) capturar huesos en reposo (T-pose)
    refSkeleton.traverse((o) => {
      if ((o as THREE.Bone).isBone) {
        const k = clean(o.name);
        // el FBX trae nodos duplicados anidados con el mismo nombre: quedarse con el primero
        // visitado (el hueso real de la cadena, que es el que anima el AnimationMixer)
        if (this.bones.has(k)) return;
        const bone = o as THREE.Bone;
        this.bones.set(k, bone);
        this.bindQuat.set(k, bone.quaternion.clone());
        this.bindPos.set(k, bone.position.clone());
        this.restPos.set(k, bone.getWorldPosition(new THREE.Vector3()));
        const m = new THREE.Matrix4().copy(bone.matrixWorld);
        m.setPosition(0, 0, 0);
        this.restInv3.set(k, m.invert());
      }
    });
    const rp = (k: string) => {
      if (!this.restPos.has(k)) throw new Error(`hueso no encontrado: ${k}`);
      return this.restPos.get(k)!;
    };

    // 3) piezas V4 cuelgan de los huesos
    for (const j of JOINTS) rig.joints[j].removeFromParent();
    this.pelvisJoint = rig.joints.pelvis;

    const attach = (joint: JointName, bone: string, W: THREE.Matrix4, c: THREE.Vector3 = new THREE.Vector3()) => {
      const holder = new THREE.Group();
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(new THREE.Matrix4().copy(this.restInv3.get(bone)!).multiply(new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)).multiply(W));
      const g = rig.joints[joint];
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1);
      holder.add(g);
      this.bones.get(bone)!.add(holder);
    };
    const I = new THREE.Matrix4();
    // tronco y cabeza
    attach("pelvis", "Hips", I);
    attach("spine", "Spine", I, new THREE.Vector3(0, -0.03, 0));
    attach("neck", "Neck", I);
    attach("head", "Head", I);
    // extremidades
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
    // pies
    for (const [joint, bone, toe] of [["ankleL", "LeftFoot", "LeftToeBase"], ["ankleR", "RightFoot", "RightToeBase"]] as Array<[JointName, string, string]>) {
      const dir = new THREE.Vector3().subVectors(rp(toe), rp(bone));
      attach(joint, bone, basisFoot(dir));
    }

    // 4) mezclador con todos los clips
    this.mixer = new THREE.AnimationMixer(refSkeleton);
    for (const [name, clip] of clips) {
      const action = this.mixer.clipAction(clip);
      const entry = bibliotecaData.find(e => e.nombre === name);
      if (entry?.enBucle) {
        action.setLoop(THREE.LoopRepeat, Infinity);
      } else {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.actions.set(name, action);
    }
  }

  /** Cambia de clip y pone el tiempo (para bucle: módulo duración; para única: clamp) */
  private setClip(name: string, t: number) {
    if (this.curClip !== name) {
      for (const a of this.actions.values()) a.stop();
      const action = this.actions.get(name);
      if (!action) throw new Error(`Clip no encontrado: ${name}`);
      action.reset().play();
      this.curClip = name;
    }
    const action = this.actions.get(name)!;
    const dur = action.getClip().duration;
    const isLoop = action.loop === THREE.LoopRepeat;
    action.time = isLoop ? ((t % dur) + dur) % dur : Math.min(Math.max(0, t), dur - 1e-4);
    this.mixer.update(0);
  }

  /** Postura de pie natural: piernas rectas bajo las caderas y, con "entero", tronco recto y brazos
   *  relajados a los lados con respiración suave. `t` en segundos. */
  private ponerDePie(modo: "entero" | "piernas", t: number) {
    const reposo = ["Hips", "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftToeBase", "RightUpLeg", "RightLeg", "RightFoot", "RightToeBase"];
    if (modo === "entero") {
      reposo.push("Spine", "Spine1", "Spine2", "Neck", "Head", "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand",
        "RightShoulder", "RightArm", "RightForeArm", "RightHand");
    }
    for (const n of reposo) {
      const q = this.bindQuat.get(n);
      if (q) this.bones.get(n)!.quaternion.copy(q);
    }
    this.bones.get("Hips")!.position.copy(this.bindPos.get("Hips")!);
    this.container.updateMatrixWorld(true);
    if (modo !== "entero") return;

    const aire = Math.sin((t * 2 * Math.PI) / 3.4);
    const pecho = this.bones.get("Spine1") ?? this.bones.get("Spine");
    pecho?.rotateX(0.015 * aire);
    this.container.updateMatrixWorld(true);
    const abajo = new THREE.Vector3(0, -1, 0);
    const lado = this.boneWorldPos("LeftArm").sub(this.boneWorldPos("RightArm")).setY(0).normalize();
    for (const [pref, s] of [["Left", 1], ["Right", -1]] as const) {
      this.aimBone(`${pref}Arm`, `${pref}ForeArm`, abajo.clone().addScaledVector(lado, s * (0.2 + 0.012 * aire)));
      this.aimBone(`${pref}ForeArm`, `${pref}Hand`, abajo.clone().addScaledVector(lado, s * 0.09));
    }
  }

  /** Posición de un hueso en el espacio local del contenedor del actor */
  boneRigPos(name: string, out = new THREE.Vector3()) {
    const b = this.bones.get(name);
    if (!b) return out.set(0, 0, 0);
    b.getWorldPosition(out);
    this.container.worldToLocal(out);
    return out;
  }

  /** Posición de un hueso en el espacio del padre del contenedor (grupo del personaje, sin su yaw/posición).
   *  No depende de que el contenedor esté ya montado en la escena. */
  boneParentPos(name: string, out = new THREE.Vector3()) {
    this.boneRigPos(name, out);
    this.container.updateMatrix();
    return out.applyMatrix4(this.container.matrix);
  }

  /** Posición de un hueso en el espacio del mundo (matrices al día tras apply / aimBone) */
  boneWorldPos(name: string, out = new THREE.Vector3()) {
    const b = this.bones.get(name);
    if (!b) return out.set(0, 0, 0);
    b.updateWorldMatrix(true, false);
    return b.getWorldPosition(out);
  }

  /** Orienta un hueso (en el mundo) para que el vector hueso → hueso hijo apunte en `dir` (espacio mundo).
   *  Se usa para poses sencillas por código (p. ej. sujetar la camiseta con las dos manos) sobre
   *  una animación Mixamo de base. El siguiente apply() vuelve a fijar la pose del clip. */
  aimBone(boneName: string, childName: string, dir: THREE.Vector3) {
    const bone = this.bones.get(boneName);
    const child = this.bones.get(childName);
    if (!bone || !child || !bone.parent) return;
    const cur = this.boneWorldPos(childName, new THREE.Vector3()).sub(this.boneWorldPos(boneName, new THREE.Vector3()));
    if (cur.lengthSq() < 1e-8) return;
    cur.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
    const wq = bone.getWorldQuaternion(new THREE.Quaternion());
    const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(pq.invert().multiply(q.multiply(wq)));
    bone.updateMatrixWorld(true);
  }

  /** Aplica la animación en el frame f (frame absoluto del vídeo) con configuración por clip */
  apply(f: number, clipName: string, opts: {
    startFrame: number;        // frame donde empieza este clip
    containerPos?: (f: number) => THREE.Vector3; // posición del contenedor (para clips con root motion: null/constante)
    containerRot?: (f: number) => THREE.Euler;   // rotación del contenedor
    gaze?: Gaze;               // mirada opcional
    expr?: "triste" | "concentrado" | "alegre" | "celebracion";
    center?: boolean;          // cancelar desplazamiento horizontal del root motion (catálogo)
    /** "entero": de pie natural por código; "piernas": conserva el clip de cintura para arriba */
    dePie?: "entero" | "piernas";
  }) {
    if (!this.visible) return;

    const localT = (f - opts.startFrame) / 30; // tiempo local en segundos
    this.setClip(clipName, localT);
    if (opts.dePie) this.ponerDePie(opts.dePie, localT);

    const c = this.container;
    if (opts.containerPos) c.position.copy(opts.containerPos(f));
    if (opts.containerRot) c.rotation.copy(opts.containerRot(f));

    c.updateMatrixWorld(true);
    const v = this.pelvisJoint.getWorldPosition(new THREE.Vector3());
    if (opts.center) {
      // mantener la pelvis centrada aunque el clip tenga root motion
      // (en el espacio del padre del contenedor, para poder colocar el actor dentro de un grupo)
      const p = v.clone();
      if (c.parent) { c.parent.updateMatrixWorld(true); c.parent.worldToLocal(p); }
      c.position.x -= p.x;
      c.position.z -= p.z;
      c.updateMatrixWorld(true);
      v.set(0, v.y, 0);
    }
    this.shadow.x = v.x; this.shadow.z = v.z;
  }

  /** Gira cuello y cabeza respecto al cuerpo (tras apply) alrededor del eje vertical de la escena.
   *  Se usa para que la mirada (`mira_a`) se note: el cuerpo gira una parte y la cabeza el resto. */
  girarCabeza(yaw: number) {
    if (!yaw) return;
    this.container.updateMatrixWorld(true);
    const up = new THREE.Vector3(0, 1, 0);
    const rotar = (nombre: string, angulo: number) => {
      const bone = this.bones.get(nombre);
      if (!bone || !bone.parent) return;
      bone.parent.updateMatrixWorld(true);
      const qp = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const qw = new THREE.Quaternion().setFromAxisAngle(up, angulo);
      const ql = qp.clone().invert().multiply(qw).multiply(qp);
      bone.quaternion.premultiply(ql);
      bone.updateMatrixWorld(true);
    };
    rotar("Neck", yaw * 0.4);
    rotar("Head", yaw * 0.6);
  }
}

type BibEntryExt = { espejoDe?: string };

/** Genera el clip espejo (izquierda-derecha): intercambia huesos L/R y refleja en el eje X */
const mirrorClip = (clip: THREE.AnimationClip, refPrefix: string): THREE.AnimationClip => {
  const swap = (bone: string) =>
    bone.startsWith("Left") ? "Right" + bone.slice(4) : bone.startsWith("Right") ? "Left" + bone.slice(5) : bone;
  const tracks = clip.tracks.map((tr) => {
    const [node, ...rest] = tr.name.split(".");
    const bone = refPrefix && node.startsWith(refPrefix) ? node.slice(refPrefix.length) : node;
    const prop = rest.join(".");
    const t = tr.clone();
    t.name = refPrefix + swap(bone) + "." + prop;
    const v = t.values;
    if (prop === "quaternion") {
      for (let i = 0; i < v.length; i += 4) { v[i + 1] = -v[i + 1]; v[i + 2] = -v[i + 2]; }
    } else if (prop === "position") {
      for (let i = 0; i < v.length; i += 3) { v[i] = -v[i]; }
    }
    return t;
  });
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
};

const caches = new Map<string, Promise<{ actor: MixamoActor; rig: Rig }>>();

export type ActorLook = { cfg?: MunecoConfig; expr?: Expr; gaze?: Gaze };

/** Carga los FBX de la biblioteca (todos, o solo los nombres indicados) una sola vez y devuelve actor + rig.
 *  Con `look` se construye el muñeco V4 con la configuración de un personaje del reparto (por defecto, protagonista). */
export const loadMixamoLibrary = async (onlyNames?: string[], look?: ActorLook) => {
  const key = (onlyNames ? [...onlyNames].sort().join("|") : "__all__") + "@" + (look?.cfg?.nombre ?? "protagonista") + ":" + (look?.cfg?.ropa?.colorTorso ?? "") + ":" + (look?.expr ?? "alegre");
  let cache = caches.get(key) || null;
  if (!cache) {
    cache = (async () => {
      const baseEntries = onlyNames
        ? animEntries.filter(e => onlyNames.includes(e.nombre))
        : animEntries;
      if (onlyNames) {
        const missing = onlyNames.filter(n => !baseEntries.some(e => e.nombre === n));
        if (missing.length) throw new Error(`Animaciones no encontradas en biblioteca: ${missing.join(", ")}`);
      }
      // incluir siempre el clip origen de las variantes espejo
      const entries = [...baseEntries];
      for (const e of baseEntries) {
        const src = (e as BibEntryExt).espejoDe;
        if (src && !entries.some(x => x.nombre === src)) {
          const se = animEntries.find(x => x.nombre === src);
          if (se) entries.push(se);
        }
      }
      // Cargar FBX únicos (solo animaciones reales); correr_1 siempre como esqueleto de referencia
      const uniqueFiles = [...new Set(entries.map(e => e.archivo as string))];
      if (!uniqueFiles.includes("correr_1.fbx")) uniqueFiles.unshift("correr_1.fbx");
      const loaded = await Promise.all(
        uniqueFiles.map(f => fetchFbx(f).then(g => ({ file: f, group: g })))
      );

      // Usar el primero como esqueleto de referencia (correr_1 suele ser bueno)
      const refEntry = loaded.find(l => l.file === "correr_1.fbx") || loaded[0];
      const refSkeleton = refEntry.group;

      // Prefijo de huesos del esqueleto de referencia (p.ej. "mixamorig" vs "mixamorig5")
      let refPrefix = "";
      refSkeleton.traverse((o) => {
        if (!refPrefix && (o as THREE.Bone).isBone) {
          const m = o.name.match(/^mixamorig\d*[:_]?/i);
          if (m) refPrefix = m[0];
        }
      });

      // Extraer clips de todos y normalizar nombres de pista al esqueleto de referencia
      const clips = new Map<string, THREE.AnimationClip>();
      for (const { file, group } of loaded) {
        const entry = entries.find(e => e.archivo === file && !(e as BibEntryExt).espejoDe)
          || bibliotecaData.find(e => e.archivo === file && !(e as BibEntryExt).espejoDe);
        const raw = group.animations.find(a => a.tracks.length > 0 && a.duration > 0);
        if (entry && raw) {
          const tracks = raw.tracks.map((tr) => {
            const [node, ...rest] = tr.name.split(".");
            const t = tr.clone();
            t.name = refPrefix + clean(node) + "." + rest.join(".");
            return t;
          });
          clips.set(entry.nombre, new THREE.AnimationClip(raw.name, raw.duration, tracks));
        }
      }
      // variantes espejo derivadas de su clip origen
      for (const e of entries) {
        const srcName = (e as BibEntryExt).espejoDe;
        if (!srcName) continue;
        const src = clips.get(srcName);
        if (!src) throw new Error(`Animación espejo '${e.nombre}': falta el clip origen '${srcName}'`);
        clips.set(e.nombre, mirrorClip(src, refPrefix));
      }

      // Construir rig V4 (protagonista o personaje del reparto)
      const rig = look?.cfg
        ? buildMuneco(look.cfg, look.expr ?? "alegre", look.gaze ?? { x: 0, y: -0.003 })
        : buildV4(look?.expr ?? "alegre", look?.gaze ?? { x: 0, y: -0.003 });

      const actor = new MixamoActor(refSkeleton, clips, rig);
      return { actor, rig };
    })();
    cache.catch(() => { caches.delete(key); });
    caches.set(key, cache);
  }
  return cache;
};

/** Helper: busca entrada en biblioteca */
export const getBiblio = (nombre: string): BiblioEntry | undefined =>
  bibliotecaData.find(e => e.nombre === nombre);