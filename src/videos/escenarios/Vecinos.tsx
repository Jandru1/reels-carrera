// Público sencillo de la grada: muñecos V4 sentados (assets/reparto/vecinos.json) y carteles de "reservado".
// Los sitios los dan los encuadres (`vecinos`: [fila, x]; `carteles`: x en la primera fila).
import React, { useMemo } from "react";
import * as THREE from "three";
import vecinosJson from "../../../assets/reparto/vecinos.json";
import { MunecoConfig } from "../variantes/muneco";
import { cv, mat, tex } from "./comun";
import { GRADA } from "./GradaPueblo";
import { PersonajeSentado } from "./personajes";

const VECINOS = vecinosJson as unknown as MunecoConfig[];
/** cadera del muñeco sentado: algo por detrás del borde del escalón y sobre la losa */
const sitio = (fila: number) => ({ z: GRADA.zFrente + 0.11 + fila * GRADA.fondoFila, asiento: GRADA.altoFila * (fila + 1) + 0.06 });

const Cartel: React.FC<{ x: number }> = ({ x }) => {
  const mapa = useMemo(() => {
    const [c, g] = cv(512, 320);
    g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = "#c8352e"; g.lineWidth = 26; g.strokeRect(13, 13, 486, 294);
    g.fillStyle = "#1b1b1f"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 80px Arial, sans-serif"; g.fillText("RESERVADO", 256, 166, 450);
    return tex(c);
  }, []);
  const { z, asiento } = sitio(0);
  return (
    <group position={[x, asiento, z - 0.1]}>
      <mesh position={[0, 0.2, 0]} material={mat("#fbfaf5", 0.8)}><boxGeometry args={[0.6, 0.38, 0.03]} /></mesh>
      <mesh position={[0, 0.2, -0.017]} rotation={[0, Math.PI, 0]} material={new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false })}>
        <planeGeometry args={[0.6, 0.375]} />
      </mesh>
    </group>
  );
};

export const Vecinos: React.FC<{ sitios?: [number, number][]; carteles?: number[]; frame: number }> = ({ sitios = [], carteles = [], frame }) => {
  if (sitios.length > VECINOS.length) throw new Error(`Vecinos: ${sitios.length} sitios y solo hay ${VECINOS.length} vecinos`);
  return (
    <>
      {sitios.map(([fila, x], i) => (
        <PersonajeSentado key={i} cfg={VECINOS[i]} clip="sentado" expr={i % 3 ? "ilusion" : "alegre"}
          position={[x, 0, sitio(fila).z]} seatTop={sitio(fila).asiento} frame={frame + i * 23} />
      ))}
      {carteles.map((x) => <Cartel key={x} x={x} />)}
    </>
  );
};
