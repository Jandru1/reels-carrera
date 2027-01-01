// Nube de tierra de dibujos al chutar. Se activa con "polvo": true en el guion.
import React from "react";
import * as THREE from "three";

type V = [number, number, number];
const FPS = 30;
const VIDA = 14; // fotogramas

let tex: THREE.CanvasTexture | undefined;
const borron = () => {
  if (tex) return tex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (tex = new THREE.CanvasTexture(c));
};

/** una nube: varias bolas que se abren, suben un poco y encogen */
export const Nube: React.FC<{ pos: V; edad: number; tam?: number; semilla?: number }> = ({ pos, edad, tam = 1, semilla = 0 }) => {
  const k = edad / VIDA;
  if (k < 0 || k >= 1) return null;
  const abre = 1 - (1 - k) * (1 - k);
  const crece = Math.min(1, 0.35 + k * 2);
  // manchas difuminadas y translúcidas: sin borde ni línea de contorno, se leen como polvo y no como piedras
  const opacidad = 0.55 * (1 - k * k);
  return (
    <group>
      {Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.399 + semilla * 2.4;
        const d = tam * (0.05 + 0.42 * abre) * (0.35 + 0.65 * ((i * 7 + semilla) % 11) / 10);
        const r = tam * crece * (0.07 + 0.045 * (i % 3));
        return (
          <sprite key={i} position={[pos[0] + Math.cos(a) * d, r * 0.8 + 0.1 * abre * tam * (i % 3), pos[2] + Math.sin(a) * d]} scale={[r * 3.2, r * 2.4, 1]}>
            <spriteMaterial map={borron()} color={i % 2 ? "#e6c99c" : "#d6b584"} transparent opacity={opacidad} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};
