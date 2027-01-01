// PRUEBA (sin aprobar): nube de tierra de dibujos al chutar. Se activa con "polvo": true en el guion.
import React from "react";

type V = [number, number, number];
const FPS = 30;
const VIDA = 14; // fotogramas

/** una nube: varias bolas que se abren, suben un poco y encogen */
export const Nube: React.FC<{ pos: V; edad: number; tam?: number; semilla?: number }> = ({ pos, edad, tam = 1, semilla = 0 }) => {
  const k = edad / VIDA;
  if (k < 0 || k >= 1) return null;
  const abre = 1 - (1 - k) * (1 - k);
  const crece = Math.min(1, 0.35 + k * 2);
  const opacidad = 0.9 * (1 - k * k);
  // translúcidas: así no llevan línea de contorno y se leen como polvo, no como piedras
  return (
    <group>
      {Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.399 + semilla * 2.4;
        const d = tam * (0.05 + 0.42 * abre) * (0.35 + 0.65 * ((i * 7 + semilla) % 11) / 10);
        const r = tam * crece * (0.07 + 0.045 * (i % 3));
        return (
          <mesh key={i} position={[pos[0] + Math.cos(a) * d, r * 0.45 + 0.1 * abre * tam * (i % 3), pos[2] + Math.sin(a) * d]} scale={[r, r * 0.6, r]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshBasicMaterial color={i % 2 ? "#e6c99c" : "#d6b584"} transparent opacity={opacidad} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};
