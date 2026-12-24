// Camiseta blanca con el 16 (prop de código, sin logos ni escudos) y pose de sujetarla con las dos manos.
// - buildCamiseta16(): camiseta plana, de frente hacia +Z, origen en el borde superior (hombros),
//   cuerpo hasta y = -0.62. Pensada para colocarse en el espacio local del personaje.
// - sostenerCamiseta(): sobre un clip Mixamo sentado, orienta los brazos por código para que las manos
//   sujeten los hombros de la camiseta delante del pecho (con un pequeño gesto de levantarla al inicio)
//   y coloca el prop entre las dos manos.
import * as THREE from "three";
import type { MixamoActor } from "../mixamoLib";
import { geoDigito } from "../variantes/muneco";

export const BLANCO_CAMISETA = "#f7f5ef";
const ORO = "#d4af37";
const NAVY = "#14213d";

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** Tela algo curvada: el centro queda un poco por delante de los lados (eje z del prop). */
const curv = (x: number) => -0.26 * x * x;

export const buildCamiseta16 = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "camiseta16";
  const mTela = new THREE.MeshStandardMaterial({ color: BLANCO_CAMISETA, roughness: 0.86, metalness: 0 });
  const mOro = new THREE.MeshStandardMaterial({ color: ORO, roughness: 0.5, metalness: 0.15 });
  const mNavy = new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.6, metalness: 0 });

  // silueta (vista de frente): cuello hundido, hombros, mangas cortas, costados y bajo redondeado
  const s = new THREE.Shape();
  s.moveTo(-0.20, 0.0);
  s.quadraticCurveTo(0, -0.04, 0.20, 0.0); // borde del cuello
  s.lineTo(0.255, -0.05); // hombro
  s.lineTo(0.36, -0.165); // punta de la manga
  s.lineTo(0.245, -0.205); // axila
  s.lineTo(0.262, -0.5); // costado
  s.quadraticCurveTo(0.268, -0.612, 0.19, -0.618); // bajo redondeado
  s.lineTo(-0.19, -0.618);
  s.quadraticCurveTo(-0.268, -0.612, -0.262, -0.5);
  s.lineTo(-0.245, -0.205);
  s.lineTo(-0.36, -0.165);
  s.lineTo(-0.255, -0.05);
  s.closePath();
  const panel = new THREE.ExtrudeGeometry(s, {
    depth: 0.016, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 6,
  });
  panel.computeBoundingBox();
  // la cara delantera de la tela queda en z = +0.013
  panel.translate(0, 0, -panel.boundingBox!.max.z + 0.013);
  bendZ(panel);
  g.add(new THREE.Mesh(panel, mTela));

  // número 16 en el pecho (azul marino), centrado en y = -0.15
  const H = 0.14;
  const w = H * 0.46;
  const dx = w + 0.03;
  const yN = -0.045;
  "16".split("").forEach((ch, i) => {
    const off = (i - 0.5) * dx;
    for (const geo of geoDigito(parseInt(ch, 10), H)) {
      geo.translate(off, yN, 0.018);
      bendZ(geo);
      g.add(new THREE.Mesh(geo, mNavy));
    }
  });

  // cuello: aro dorado y hueco oscuro
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.013, 10, 36), mOro);
  aro.scale.set(1, 0.7, 1);
  aro.position.set(0, -0.02, 0.019);
  g.add(aro);
  const hueco = new THREE.Mesh(new THREE.CircleGeometry(0.056, 28), new THREE.MeshStandardMaterial({ color: "#0d1730", roughness: 0.95 }));
  hueco.scale.set(1, 0.62, 1);
  hueco.position.set(0, -0.02, 0.0155);
  g.add(hueco);

  // dobladillo dorado del bajo
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = -0.19 + (0.38 * i) / 10;
    pts.push(new THREE.Vector3(x, -0.6, 0.014 + curv(x) + 0.002));
  }
  const bajo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0085, 8, false), mOro);
  g.add(bajo);

  // puños dorados de las mangas
  for (const sx of [1, -1]) {
    const cg = new THREE.BoxGeometry(0.155, 0.02, 0.02);
    cg.rotateZ(-sx * 0.86);
    cg.translate(sx * 0.305, -0.106, 0.014);
    bendZ(cg);
    g.add(new THREE.Mesh(cg, mOro));
  }
  return g;
};

/** Curva la geometría en z para que siga la forma de la tela (geometría ya trasladada a su sitio). */
const bendZ = (geo: THREE.BufferGeometry) => {
  const p = geo.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + curv(p.getX(i)));
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
};

/**
 * Pone los brazos del actor a sujetar la camiseta delante del pecho y coloca `prop` entre las manos.
 * Llamar DESPUÉS de actor.apply() y actor.girarCabeza() y antes de dibujar.
 * `frame` = fotograma del plano: los primeros 0,6 s la camiseta sube desde la mesa hasta el pecho.
 */
export const sostenerCamiseta = (actor: MixamoActor, prop: THREE.Object3D, frame: number, yaw = 0) => {
  const up = new THREE.Vector3(0, 1, 0);
  // frente del personaje (su cara mira a -Z local con yaw 0)
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  // derecha del personaje mirando de frente (en pantalla, el lado derecho del espectador)
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();

  const lift = smooth((frame + 2) / 18);
  // lado de cada brazo según dónde está su mano ahora
  const lPos = actor.boneWorldPos("LeftHand", new THREE.Vector3());
  const rPos = actor.boneWorldPos("RightHand", new THREE.Vector3());
  const sL = lPos.clone().sub(rPos).dot(right) >= 0 ? 1 : -1;

  const brazo = (upper: string, fore: string, hand: string, s: number) => {
    const hombro = actor.boneWorldPos(upper, new THREE.Vector3());
    const sway = Math.sin(frame * 0.085 + (s > 0 ? 0 : 0.7)) * 0.01 * lift;
    // brazo superior: hacia delante, algo hacia fuera y casi horizontal
    const dirUp = fwd.clone().multiplyScalar(0.97)
      .addScaledVector(right, s * 0.2)
      .addScaledVector(up, -0.04 - 0.3 * (1 - lift))
      .normalize();
    actor.aimBone(upper, fore, dirUp);
    const codo = actor.boneWorldPos(fore, new THREE.Vector3());
    // antebrazo: la mano sube hasta el hombro de la camiseta
    const mano = hombro.clone()
      .addScaledVector(right, s * 0.015)
      .addScaledVector(up, 0.085 - 0.1 * (1 - lift) + sway)
      .addScaledVector(fwd, 0.43 - 0.2 * (1 - lift));
    actor.aimBone(fore, hand, mano.sub(codo).normalize());
  };
  brazo("LeftArm", "LeftForeArm", "LeftHand", sL);
  brazo("RightArm", "RightForeArm", "RightHand", -sL);

  // colocar el prop entre las dos manos (espacio local del grupo del personaje, sin yaw ni escala)
  const l = actor.boneParentPos("LeftHand", new THREE.Vector3());
  const r = actor.boneParentPos("RightHand", new THREE.Vector3());
  const mid = l.clone().add(r).multiplyScalar(0.5);
  const v = r.clone().sub(l); // de una mano a la otra
  const dist = Math.max(0.2, v.length());
  const down = new THREE.Vector3(0, -1, 0);
  // abajo de la camiseta, perpendicular a la línea entre manos
  const d = down.clone().addScaledVector(v, -down.dot(v) / Math.max(1e-6, v.lengthSq())).normalize();
  let n = new THREE.Vector3().crossVectors(d, v).normalize();
  // la cara delantera del prop (+Z) mira hacia la cámara, que está delante del personaje (local -Z)
  if (n.z > 0) n.negate();
  const by = d.clone().negate();
  const bz = n;
  const bx = new THREE.Vector3().crossVectors(by, bz).normalize();
  prop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, by, bz));
  // los hombros del prop (x = ±0.20) quedan bajo las manos
  const esc = Math.min(1.3, Math.max(0.9, dist / 0.4));
  prop.scale.setScalar(esc);
  prop.position.copy(mid).addScaledVector(bz, 0.012).addScaledVector(by, 0.03);
};
