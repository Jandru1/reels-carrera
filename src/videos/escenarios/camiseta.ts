// Camiseta blanca de fútbol con el 16 (prop de código, sin logos ni escudos) y pose de sujetarla con las dos manos.
// - buildCamiseta16(): camiseta plana, de frente hacia +Z, origen en la línea de los hombros (cuello),
//   cuerpo hasta y = -0.62. Pensada para colocarse en el espacio local del personaje.
//   Diseño reconocible: blanca, cuello redondo con ribete azul marino, mangas cortas con puño azul marino,
//   bajo con ribete azul marino y el 16 grande (H = 0,20) centrado en el pecho.
// - sostenerCamiseta(): sobre un clip Mixamo sentado, orienta los brazos por código para que las manos
//   sujeten las esquinas superiores (hombros) de la camiseta a la altura del pecho, de modo que el cuello
//   de la camiseta quede por debajo de la barbilla y la cara se vea entera. Coloca el prop entre las manos.
import * as THREE from "three";
import type { MixamoActor } from "../mixamoLib";
import { geoDigito } from "../variantes/muneco";

export const BLANCO_CAMISETA = "#f7f5ef";
const NAVY = "#14213d";
const NAVY_OSCURO = "#0b1428";

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** Tela algo curvada: el centro queda un poco por delante de los lados (eje z del prop). */
const curv = (x: number) => -0.5 * x * x;
/** Cara delantera de la tela tras el extruido (antes de curvarla). */
const Z_TELA = 0.013;

export const buildCamiseta16 = (club?: { color: string; ribete: string }): THREE.Group => {
  const g = new THREE.Group();
  g.name = "camiseta16";
  const mTela = new THREE.MeshStandardMaterial({ color: club?.color ?? BLANCO_CAMISETA, roughness: 0.86, metalness: 0 });
  const mNavy = new THREE.MeshStandardMaterial({ color: club?.ribete ?? NAVY, roughness: 0.6, metalness: 0 });
  const mDentro = new THREE.MeshStandardMaterial({ color: NAVY_OSCURO, roughness: 0.95 });

  // silueta (vista de frente): cuello redondo hundido, hombros, mangas cortas, costados y bajo recto
  const s = new THREE.Shape();
  s.moveTo(-0.108, 0.0);
  s.quadraticCurveTo(0, -0.048, 0.108, 0.0); // borde del cuello redondo
  s.lineTo(0.205, -0.022); // hombro
  s.lineTo(0.385, -0.105); // manga: esquina exterior arriba
  s.lineTo(0.375, -0.258); // manga: esquina exterior abajo (boca de la manga)
  s.lineTo(0.238, -0.198); // axila
  s.lineTo(0.256, -0.47); // costado
  s.lineTo(0.262, -0.612); // bajo
  s.lineTo(-0.262, -0.612);
  s.lineTo(-0.256, -0.47);
  s.lineTo(-0.238, -0.198);
  s.lineTo(-0.375, -0.258);
  s.lineTo(-0.385, -0.105);
  s.lineTo(-0.205, -0.022);
  s.closePath();
  const panel = new THREE.ExtrudeGeometry(s, {
    depth: 0.016, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 8,
  });
  panel.computeBoundingBox();
  panel.translate(0, 0, -panel.boundingBox!.max.z + Z_TELA);
  bendZ(panel);
  g.add(new THREE.Mesh(panel, mTela));

  // hueco oscuro del cuello (se ve el interior de la camiseta)
  const hueco = new THREE.Mesh(new THREE.CircleGeometry(0.052, 28), mDentro);
  hueco.scale.set(1, 0.45, 1);
  hueco.position.set(0, -0.03, Z_TELA + 0.002);
  g.add(hueco);

  // ribete del cuello (azul marino): sigue la curva del escote
  const cuello: Array<[number, number]> = [[-0.112, 0.002], [-0.064, -0.026], [0, -0.044], [0.064, -0.026], [0.112, 0.002]];
  g.add(new THREE.Mesh(
    tube(cuello.map(([x, y]) => new THREE.Vector3(x, y, Z_TELA + curv(x) + 0.004)), 0.0135),
    mNavy,
  ));

  // número 16 grande (azul marino) centrado en el pecho
  const H = 0.21;
  const w = H * 0.46;
  const dx = w + 0.04;
  const yN = -0.21;
  // la camiseta de un club nuevo va todavía sin dorsal
  (club ? "" : "16").split("").forEach((ch, i) => {
    const off = (i - 0.5) * dx;
    for (const geo of geoDigito(parseInt(ch, 10), H)) {
      geo.translate(off, yN, Z_TELA + 0.006);
      bendZ(geo);
      g.add(new THREE.Mesh(geo, mNavy));
    }
  });

  // ribete del bajo
  const bajo: Array<[number, number]> = [[-0.262, -0.606], [-0.13, -0.610], [0, -0.611], [0.13, -0.610], [0.262, -0.606]];
  g.add(new THREE.Mesh(tube(bajo.map(([x, y]) => new THREE.Vector3(x, y, Z_TELA + curv(x) + 0.004)), 0.0125), mNavy));

  // puños azul marino en la boca de cada manga
  for (const sx of [1, -1]) {
    const a = new THREE.Vector3(sx * 0.378, -0.262, Z_TELA + curv(sx * 0.378) + 0.004);
    const b = new THREE.Vector3(sx * 0.234, -0.2, Z_TELA + curv(sx * 0.234) + 0.004);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(dir.length() + 0.02, 0.03, 0.024), mNavy);
    cuff.position.copy(mid);
    cuff.rotation.z = Math.atan2(dir.y, dir.x);
    g.add(cuff);
  }
  return g;
};

const tube = (pts: THREE.Vector3[], r: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false);

/** Curva la geometría en z para que siga la forma de la tela (geometría ya trasladada a su sitio). */
const bendZ = (geo: THREE.BufferGeometry) => {
  const p = geo.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + curv(p.getX(i)));
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
};

/**
 * Pone los brazos del actor a sujetar la camiseta por los hombros, a la altura del pecho, y coloca `prop` entre
 * las manos. Llamar DESPUÉS de actor.apply() y actor.girarCabeza() y antes de dibujar.
 * `frame` = fotograma del plano: los primeros 0,6 s la camiseta sube desde la mesa hasta el pecho.
 */
export const sostenerCamiseta = (actor: MixamoActor, prop: THREE.Object3D, frame: number, yaw = 0) => {
  const up = new THREE.Vector3(0, 1, 0);
  // frente del personaje (su cara mira a -Z local con yaw 0)
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  // derecha del personaje mirando de frente (en pantalla, el lado derecho del espectador)
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();

  const lift = smooth((frame + 2) / 18);
  // centro del pecho: punto medio entre los dos hombros (huesos del brazo)
  const hombroL = actor.boneWorldPos("LeftArm", new THREE.Vector3());
  const hombroR = actor.boneWorldPos("RightArm", new THREE.Vector3());
  const centro = hombroL.clone().add(hombroR).multiplyScalar(0.5);
  // lado de cada brazo según dónde está su mano ahora
  const lPos = actor.boneWorldPos("LeftHand", new THREE.Vector3());
  const rPos = actor.boneWorldPos("RightHand", new THREE.Vector3());
  const sL = lPos.clone().sub(rPos).dot(right) >= 0 ? 1 : -1;

  // las manos sujetan las esquinas de los hombros de la camiseta, a ±0,16 m del centro y delante del pecho
  const manoOut = 0.175 + 0.04 * (1 - lift);
  const manoUp = 0.03 - 0.11 * (1 - lift);
  const manoFwd = 0.3 - 0.12 * (1 - lift);
  // IK de dos huesos: hombro -> codo -> mano exactamente en el objetivo (el codo se abre hacia fuera y abajo)
  const brazo = (upper: string, fore: string, hand: string, s: number) => {
    const S = actor.boneWorldPos(upper, new THREE.Vector3());
    const E0 = actor.boneWorldPos(fore, new THREE.Vector3());
    const H0 = actor.boneWorldPos(hand, new THREE.Vector3());
    const L1 = S.distanceTo(E0);
    const L2 = E0.distanceTo(H0);
    const sway = Math.sin(frame * 0.085 + (s > 0 ? 0 : 0.7)) * 0.01 * lift;
    const T = centro.clone()
      .addScaledVector(right, s * manoOut)
      .addScaledVector(up, manoUp + sway)
      .addScaledVector(fwd, manoFwd);
    const toT = T.clone().sub(S);
    const d = Math.min(L1 + L2 - 0.005, Math.max(Math.abs(L1 - L2) + 0.005, toT.length()));
    const u = toT.clone().normalize();
    const pole = up.clone().multiplyScalar(-1).addScaledVector(right, s * 0.5);
    const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    const cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const E = S.clone().addScaledVector(u, L1 * cosA).addScaledVector(p, L1 * sinA);
    actor.aimBone(upper, fore, E.sub(S).normalize());
    const Ereal = actor.boneWorldPos(fore, new THREE.Vector3());
    const Treal = S.clone().addScaledVector(u, d);
    actor.aimBone(fore, hand, Treal.sub(Ereal).normalize());
  };
  brazo("LeftArm", "LeftForeArm", "LeftHand", sL);
  brazo("RightArm", "RightForeArm", "RightHand", -sL);

  // colocar el prop entre las dos manos (espacio local del grupo del personaje, sin yaw)
  const l = actor.boneParentPos("LeftHand", new THREE.Vector3());
  const r = actor.boneParentPos("RightHand", new THREE.Vector3());
  const mid = l.clone().add(r).multiplyScalar(0.5);
  const v = r.clone().sub(l); // de una mano a la otra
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
  // camiseta de jugador (~0,54 m de ancho, 0,43 m de alto): los hombros del prop (±0,205) quedan bajo las manos
  const esc = 0.7;
  prop.scale.setScalar(esc);
  // la tela queda delante de las manos (que sujetan las esquinas desde detrás) y un poco por encima
  prop.position.copy(mid).addScaledVector(bz, 0.05).addScaledVector(by, 0.065);
};
