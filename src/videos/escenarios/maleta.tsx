// Maleta de viaje (prop de código): caja redondeada con correas, cantoneras y asa. Origen en el suelo.
import React from "react";
import { mat } from "./comun";

export const Maleta: React.FC<{ posicion: [number, number, number]; yaw?: number }> = ({ posicion, yaw = 0 }) => (
  <group position={posicion} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.25, 0]} material={mat("#2b5c8a", 0.7)}><boxGeometry args={[0.6, 0.44, 0.24]} /></mesh>
    {[-0.17, 0.17].map((x) => (
      <mesh key={x} position={[x, 0.25, 0]} material={mat("#e0a53a", 0.7)}><boxGeometry args={[0.07, 0.455, 0.255]} /></mesh>
    ))}
    <mesh position={[0, 0.49, 0]} material={mat("#1b1c22", 0.6)}><torusGeometry args={[0.1, 0.022, 10, 20, Math.PI]} /></mesh>
    {[-0.24, 0.24].map((x) => (
      <mesh key={x} position={[x, 0.025, 0]} material={mat("#1b1c22", 0.6)}><boxGeometry args={[0.08, 0.05, 0.18]} /></mesh>
    ))}
  </group>
);
