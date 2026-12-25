// Piezas nuevas de la PRUEBA de muñeco: mechón de pelo afilado y mano con dedos.
import * as THREE from "three";
import { RigBuilder, ellipsoid } from "./rig";

type V3 = [number, number, number];

/** Mechón: tubo que sigue una curva, aplastado y afilado en las dos puntas (sobre todo en la final). */
export const mecha = (pts: V3[], ancho: number, grosor: number) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const N = 28, M = 18;
  const pos: number[] = [], idx: number[] = [];
  const centro = new THREE.Vector3(0, 0.175, 0); // centro de la cabeza: el mechón se aplasta contra el cráneo
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPointAt(t), tg = curve.getTangentAt(t).normalize();
    const out = p.clone().sub(centro);
    out.addScaledVector(tg, -out.dot(tg)).normalize();
    const side = new THREE.Vector3().crossVectors(tg, out).normalize();
    // perfil: arranca ancho (0,55), engorda al primer tercio y acaba en punta
    const k = t < 0.3 ? 0.55 + 0.45 * Math.sin((t / 0.3) * Math.PI / 2) : Math.max(0.02, Math.cos(((t - 0.3) / 0.7) * Math.PI / 2) ** 0.85);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2;
      const v = p.clone().addScaledVector(side, Math.cos(a) * ancho * k).addScaledVector(out, Math.sin(a) * grosor * k);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M;
    idx.push(a, b, d, a, d, c);
  }
  const p0 = pos.length / 3; const s = curve.getPointAt(0); pos.push(s.x, s.y, s.z);
  const p1 = p0 + 1; const e = curve.getPointAt(1); pos.push(e.x, e.y, e.z);
  for (let j = 0; j < M; j++) {
    const jn = (j + 1) % M;
    idx.push(p0, jn, j);
    idx.push(p1, N * M + j, N * M + jn);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const capsula = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 14).translate(0, -len / 2, 0);

/** Mano: palma, cuatro dedos un poco curvados y pulgar separado. La palma mira al cuerpo (-s en X). */
export const mano = (b: RigBuilder, wr: THREE.Object3D, s: 1 | -1, color: string, k = 1) => {
  const g = new THREE.Group();
  g.scale.setScalar(k);
  g.rotation.y = -0.55 * s; // el dorso se ve algo de frente
  wr.add(g);
  b.add(g, ellipsoid(0.027, 0.045, 0.047), color, [0, -0.046, 0.004]);
  b.add(g, ellipsoid(0.03, 0.028, 0.034), color, [0, -0.014, 0.0]);
  // meñique → índice, de atrás hacia delante
  const dedos: Array<[number, number, number]> = [[-0.031, 0.036, 0.0118], [-0.01, 0.047, 0.0128], [0.012, 0.05, 0.0132], [0.034, 0.044, 0.0128]];
  for (const [z, len, r] of dedos) {
    const d = new THREE.Group();
    d.position.set(0, -0.074, z);
    d.rotation.z = -0.1 * s;
    g.add(d);
    b.add(d, capsula(r, len * 0.55), color);
    const punta = new THREE.Group();
    punta.position.set(0, -len * 0.55, 0);
    punta.rotation.z = -0.42 * s;
    d.add(punta);
    b.add(punta, capsula(r * 0.92, len * 0.45), color);
  }
  const pul = new THREE.Group();
  pul.position.set(-0.008 * s, -0.03, 0.036);
  pul.rotation.set(-0.62, 0, -0.12 * s);
  g.add(pul);
  b.add(pul, capsula(0.0152, 0.046), color);
};
