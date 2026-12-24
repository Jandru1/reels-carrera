// Retransmisión de la televisión de casa (imagen fija 1280x720, 16:9): render real del estadio grande
// de noche con tu hermano jugando (muñeco V4 + animación Mixamo del catálogo) y el balón a sus pies.
// Se usa como textura de la pantalla de la tele en CasaFamiliar (public/motor/tele_estadio.png).
import React, { useEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EstadioGrande } from "./EstadioGrande";
import { PersonajeAnimado } from "./personajes";
import { MunecoConfig } from "../variantes/muneco";
import hermanoMadrid from "../../../assets/reparto/hermano_madrid.json";

export const TELE_W = 1280, TELE_H = 720;
const CAM_POS: [number, number, number] = [-1.4, 2.35, -7.2];
const CAM_AIM: [number, number, number] = [0.35, 1.05, -1.9];
const FOV = 34;

const Cam: React.FC = () => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV; cam.near = 0.1; cam.far = 400;
    cam.position.set(...CAM_POS); cam.up.set(0, 1, 0);
    cam.lookAt(new THREE.Vector3(...CAM_AIM));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera]);
  return null;
};

const Balon: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh material={new THREE.MeshStandardMaterial({ color: 0xf3f1e8, roughness: 0.45 })}><sphereGeometry args={[0.11, 24, 18]} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.108, 0.02 * (i % 2), Math.cos(a) * 0.108]} rotation={[0, a, 0]}
          material={new THREE.MeshStandardMaterial({ color: 0x22242b, roughness: 0.5 })}>
          <boxGeometry args={[0.055, 0.055, 0.012]} />
        </mesh>
      );
    })}
  </group>
);

export const TeleEstadio: React.FC = () => {
  const cfg = hermanoMadrid as unknown as MunecoConfig;
  return (
    <AbsoluteFill style={{ backgroundColor: "#05070d" }}>
      <ThreeCanvas width={TELE_W} height={TELE_H} dpr={1} camera={{ fov: FOV, position: CAM_POS, near: 0.1, far: 400 }}>
        <Cam />
        <EstadioGrande hora="noche" publico={true} />
        <PersonajeAnimado cfg={cfg} clip="correr_2_alta_calidad" expr="ambicion" position={[0.25, 0, -1.9]} yaw={-1.95} frame={14} />
        <Balon pos={[0.95, 0.11, -1.35]} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
