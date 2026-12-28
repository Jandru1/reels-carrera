// Mejoras en prueba (guion con "mejoras": true): sombras del sol, maleza y piedras repetidas, y color de atardecer.
// Apagado por defecto: los vídeos ya aprobados no cambian.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps } from "remotion";
import { useFrame } from "@react-three/fiber";

export const hayMejoras = () => !!(getInputProps() as { guion?: { mejoras?: boolean } }).guion?.mejoras;

const azar = (semilla: number) => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;

/** muchas copias de una misma pieza (instancing) repartidas por el campo y sus alrededores */
const repartir = (geo: THREE.BufferGeometry, color: string, n: number, semilla: number,
  sitio: (r: () => number) => [number, number], tam: [number, number]) => {
  const malla = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color, transparent: true, side: THREE.DoubleSide }), n);
  const r = azar(semilla), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const [x, z] = sitio(r), s = tam[0] + r() * (tam[1] - tam[0]);
    o.position.set(x, 0, z); o.rotation.set(0, r() * Math.PI * 2, 0); o.scale.setScalar(s); o.updateMatrix();
    malla.setMatrixAt(i, o.matrix);
  }
  malla.castShadow = true;
  malla.frustumCulled = false;
  return malla;
};

const mata = () => {
  const p: number[] = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2, cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5;
    p.push(cx * 0.5 - cz * 0.22, 0, cz * 0.5 + cx * 0.22, cx * 0.5 + cz * 0.22, 0, cz * 0.5 - cx * 0.22, cx * 1.3, 0.75 + (k % 3) * 0.2, cz * 1.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...p, ...p.flatMap((_, i) => (i % 9 ? [] : [...p.slice(i + 3, i + 6), ...p.slice(i, i + 3), ...p.slice(i + 6, i + 9)]))], 3));
  g.computeVertexNormals();
  return g;
};

/** fuera de las líneas: detrás de la portería (x > 21) y en las bandas (|z| > 9) */
const margen = (r: () => number): [number, number] =>
  r() < 0.45 ? [21.5 + r() * 14, -16 + r() * 32] : [-18 + r() * 44, (r() < 0.5 ? -1 : 1) * (9 + r() * 9)];

export const Mejoras: React.FC<{ campo: boolean; foco: [number, number, number] }> = ({ campo, foco }) => {
  const extra = useMemo(() => {
    if (!campo) return null;
    const g = new THREE.Group();
    g.add(repartir(mata(), "#a7a548", 520, 11, margen, [0.18, 0.44]));
    g.add(repartir(mata(), "#d1ae52", 340, 23, margen, [0.14, 0.3]));
    g.add(repartir(new THREE.DodecahedronGeometry(1, 0), "#b9a084", 500, 37, (r) => [-6 + r() * 30, -12 + r() * 24], [0.015, 0.05]));
    return g;
  }, [campo]);

  useFrame(({ gl, scene }) => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    let sol: THREE.DirectionalLight | undefined;
    scene.traverse((o) => {
      const l = o as THREE.DirectionalLight;
      if (l.isDirectionalLight && (l.userData.sol || (!sol && l.position.z > 50))) sol = l;
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
      const mm = m.material as THREE.MeshStandardMaterial;
      if (mm.transparent || (mm as unknown as THREE.ShaderMaterial).isShaderMaterial) return;
      const g = m.geometry as THREE.PlaneGeometry;
      const suelo = g.type === "PlaneGeometry" && g.parameters.width > 15;
      m.receiveShadow = suelo;
      m.castShadow = !suelo;
    });
    if (sol) {
      sol.userData.sol = true;
      const centro = new THREE.Vector3(foco[0], 0, foco[2]);
      // sol bajo de atardecer, de lado, para que las sombras se alarguen y se vean
      sol.position.copy(centro).add(new THREE.Vector3(9, 11, 17));
      sol.target.position.copy(centro);
      sol.target.updateMatrixWorld();
      sol.castShadow = true;
      sol.shadow.mapSize.set(4096, 4096);
      const c = sol.shadow.camera;
      c.left = c.bottom = -18; c.right = c.top = 18; c.near = 1; c.far = 70;
      c.updateProjectionMatrix();
      sol.shadow.bias = -0.0004;
      sol.shadow.normalBias = 0.02;
    }
  });
  return extra && <primitive object={extra} dispose={null} />;
};

/** color de atardecer: resplandor del sol arriba, bordes algo más oscuros y sombras un poco azules */
export const Color: React.FC<{ exterior: boolean }> = ({ exterior }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {exterior && <AbsoluteFill style={{ mixBlendMode: "screen", background: "radial-gradient(ellipse 75% 30% at 82% 34%, rgba(255,196,110,0.42), rgba(255,160,90,0) 70%)" }} />}
    <AbsoluteFill style={{ mixBlendMode: "soft-light", background: "linear-gradient(180deg, rgba(255,150,60,0.55) 0%, rgba(255,190,110,0.25) 50%, rgba(60,70,150,0.45) 100%)" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(30,10,40,0.34) 100%)" }} />
  </AbsoluteFill>
);
