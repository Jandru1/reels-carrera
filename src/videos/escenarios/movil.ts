// Móvil en la mano (personaje sentado): lo mira con la cabeza baja, sujeto con la izquierda. Con `gesto`,
// la mano derecha hace un "bah, me da igual" sin levantar la vista. Pose por código sobre el clip sentado.
import * as THREE from "three";
import type { MixamoActor } from "../mixamoLib";

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export const buildMovil = (): THREE.Group => {
  const g = new THREE.Group();
  const caja = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.018), new THREE.MeshStandardMaterial({ color: "#171b26", roughness: 0.4 }));
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.176), new THREE.MeshBasicMaterial({ color: "#a9e4ff", toneMapped: false }));
  pantalla.position.z = -0.0095; // mira hacia la cara del que lo sujeta
  pantalla.rotation.y = Math.PI;
  const camara = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), new THREE.MeshBasicMaterial({ color: "#5b6478" }));
  camara.position.set(0.028, 0.07, 0.0095);
  g.add(caja, pantalla, camara);
  return g;
};

export const sostenerMovil = (actor: MixamoActor, prop: THREE.Object3D, frame: number, gesto: boolean) => {
  const up = new THREE.Vector3(0, 1, 0);
  // el frente se toma del grupo real (en el primer fotograma el muñeco aún no está colgado de él)
  const giro = actor.container.parent ? actor.container.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(giro);
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
  const centro = actor.boneWorldPos("LeftArm", new THREE.Vector3())
    .add(actor.boneWorldPos("RightArm", new THREE.Vector3())).multiplyScalar(0.5);
  const lado = actor.boneWorldPos("LeftArm", new THREE.Vector3()).sub(centro).dot(right) >= 0 ? 1 : -1;

  // cabeza inclinada hacia la pantalla
  actor.aimBone("Neck", "Head", up.clone().addScaledVector(fwd, 0.55).normalize());

  const brazo = (upper: string, fore: string, hand: string, T: THREE.Vector3, s: number) => {
    const S = actor.boneWorldPos(upper, new THREE.Vector3());
    const L1 = S.distanceTo(actor.boneWorldPos(fore, new THREE.Vector3()));
    const L2 = actor.boneWorldPos(fore, new THREE.Vector3()).distanceTo(actor.boneWorldPos(hand, new THREE.Vector3()));
    const toT = T.clone().sub(S);
    const d = Math.min(L1 + L2 - 0.005, Math.max(Math.abs(L1 - L2) + 0.005, toT.length()));
    const u = toT.normalize();
    const pole = up.clone().multiplyScalar(-1).addScaledVector(right, s * 0.6);
    const p = pole.addScaledVector(u, -pole.dot(u)).normalize();
    const cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
    const E = S.clone().addScaledVector(u, L1 * cosA).addScaledVector(p, L1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
    actor.aimBone(upper, fore, E.sub(S).normalize());
    actor.aimBone(fore, hand, S.clone().addScaledVector(u, d).sub(actor.boneWorldPos(fore, new THREE.Vector3())).normalize());
  };
  const punto = (x: number, y: number, z: number) =>
    centro.clone().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(fwd, z);

  brazo("LeftArm", "LeftForeArm", "LeftHand", punto(lado * 0.07, -0.13, 0.3), lado);
  // gesto entre 0,9 s y 2,9 s: la mano sube, barre hacia fuera dos veces y baja
  const sube = gesto ? smooth((frame - 24) / 12) * (1 - smooth((frame - 78) / 14)) : 0;
  const barrido = sube * Math.sin(Math.max(0, frame - 34) * 0.32);
  const reposo = punto(-lado * 0.13, -0.3, 0.22);
  const alto = punto(-lado * (0.19 + 0.08 * barrido), 0.05 + 0.04 * Math.abs(barrido), 0.33);
  brazo("RightArm", "RightForeArm", "RightHand", reposo.lerp(alto, sube), -lado);

  const mano = actor.boneParentPos("LeftHand", new THREE.Vector3());
  // en el espacio local del grupo (sin yaw) la cara mira a -Z
  prop.position.copy(mano).add(new THREE.Vector3(0, 0.08, -0.04));
  prop.rotation.set(-0.45, 0, 0);
};
