// Público sencillo de la grada: muñecos V4 sentados (assets/escenarios/vecinos.json).
// Los sitios los dan los encuadres (`vecinos`: [fila, x]).
import React from "react";
import vecinosJson from "../../../assets/escenarios/vecinos.json";
import { MunecoConfig } from "../variantes/muneco";
import { GRADA } from "./GradaPueblo";
import { PersonajeSentado } from "./personajes";

const VECINOS = vecinosJson as unknown as MunecoConfig[];
/** cadera del muñeco sentado: algo por detrás del borde del escalón y sobre la losa */
const sitio = (fila: number) => ({ z: GRADA.zFrente + 0.11 + fila * GRADA.fondoFila, asiento: GRADA.altoFila * (fila + 1) + 0.06 });

export const Vecinos: React.FC<{ sitios?: [number, number][]; frame: number }> = ({ sitios = [], frame }) => {
  if (sitios.length > VECINOS.length) throw new Error(`Vecinos: ${sitios.length} sitios y solo hay ${VECINOS.length} vecinos`);
  return (
    <>
      {sitios.map(([fila, x], i) => (
        <PersonajeSentado key={i} cfg={VECINOS[i]} clip="sentado" expr={i % 3 ? "ilusion" : "alegre"}
          position={[x, 0, sitio(fila).z]} seatTop={sitio(fila).asiento} frame={frame + i * 23} />
      ))}
    </>
  );
};
