// Escenario: campo del pueblo (adaptado del campo de la prueba B como componente reutilizable).
// Parámetros: hora ("atardecer" | "noche") y publico (espectadores sencillos en la banda).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Field } from "../pruebaB3D/scene";
import { crowdColors, EscenarioProps, Hora, mat, rng } from "./comun";

export type CampoPuebloProps = EscenarioProps & {
  /** false: oculta el balón propio del campo (el motor pone el suyo si hay interacción) */
  mostrarBalon?: boolean;
  /** abombamiento de la red tras el gol (0 = reposo) */
  red?: number;
};

export const CampoPueblo: React.FC<CampoPuebloProps> = ({ hora = "atardecer", publico = false, mostrarBalon = true, red = 0 }) => {
  const field = useMemo(() => new Field({ hora }), [hora]);
  const { scene } = useThree();
  useMemo(() => {
    scene.fog = new THREE.Fog(field.fogColor, field.fogNear, field.fogFar);
  }, [scene, field]);
  field.ball.visible = mostrarBalon;
  field.ballShadow.visible = mostrarBalon;
  field.setNet(red, 1.6, 1.5);

  const crowd = useMemo(() => {
    if (!publico) return null;
    const g = new THREE.Group();
    const r = rng(41);
    for (let i = 0; i < 16; i++) {
      const x = -11 + i * 1.45 + (r() - 0.5) * 0.5;
      const z = 14.7 + (r() - 0.5) * 0.5;
      const col = crowdColors[Math.floor(r() * crowdColors.length)];
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.55, 4, 10), mat(col, 0.9));
      body.position.set(x, 0.78, z); g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mat("#ecc4a0", 0.7));
      head.position.set(x, 1.38, z); g.add(head);
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8), mat("#3a3f52", 0.9));
        leg.position.set(x + s * 0.09, 0.3, z); g.add(leg);
      }
    }
    return g;
  }, [publico]);

  return (
    <group>
      <primitive object={field.root} dispose={null} />
      {crowd && <primitive object={crowd} dispose={null} />}
    </group>
  );
};
