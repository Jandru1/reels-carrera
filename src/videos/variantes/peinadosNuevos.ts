// PRUEBA (sin aprobar): un peinado "plastilina" para cada personaje del reparto.
import * as THREE from "three";
import { RigBuilder, ellipsoid, smooth } from "./rig";
import { melena, peloNuevo, rizos, type Flujo } from "./caraNueva";

type Medidas = { RX: number; RY: number; RZ: number; CY: number; CZ: number };
/** nacimiento del pelo: altura en la frente, en las sienes (entradas) y cuánto baja hacia la nuca */
const nace = (frente: number, sien = 0.05, nuca = 0.13, entradas = 0) => (p: number) => {
  const a = Math.abs(p);
  return frente + entradas * (smooth(0.2, 0.65, a) - smooth(0.65, 1.15, a)) - sien * smooth(0.4, 1.15, a) - nuca * smooth(1.4, 2.8, a);
};
const f = (dir: Flujo["dir"], largo: number, alza: number, tupe: number, n: number, grueso: number, extra: Partial<Flujo> = {}): Flujo =>
  ({ dir, largo, alza, tupe, n, grueso, ...extra });

export const peinadoNuevo = (
  b: RigBuilder, head: THREE.Object3D, nombre: string, estilo: string, color: string,
  mix: (a: string, b: string, t: number) => string, { RX, RY, RZ, CY, CZ }: Medidas,
) => {
  const claro = mix(color, nombre === "tu" ? "#fff0b8" : "#e8d2b0", nombre === "tu" ? 0.3 : 0.18);
  const pelo = (linea: (p: number) => number, flujo: Flujo) => peloNuevo(b, head, color, claro, RX, RY, RZ, CY, CZ, linea, flujo);
  if (nombre === "tu") return pelo(nace(0.104, 0.055, 0.125), f([0.8, 0.2, 0.55], 0.11, 0.007, 0.006, 130, 0.0135, { puntas: true }));
  if (nombre === "padre") return pelo(nace(0.104), f([-0.9, 0.05, 0.35], 0.085, 0.005, 0.006, 170, 0.0105));
  // tu hermano: mechones largos y alborotados hacia arriba y atrás
  if (nombre.startsWith("hermano")) return pelo(nace(0.112, 0.06, 0.12), f([-0.35, 0.55, -0.55], 0.12, 0.014, 0.02, 120, 0.014));
  switch (estilo) {
    case "rapado": return pelo(nace(0.095, 0.06), f([0, 0, 1], 0.014, 0.001, 0, 520, 0.0036));
    case "rizado": return rizos(b, head, color, claro, RX, RY, RZ, CY, CZ, nace(0.1, 0.04));
    case "tupe": return pelo(nace(0.104), f([0, 0.35, -1], 0.11, 0.008, 0.034, 150, 0.013));
    case "entradas": return pelo(nace(0.1, 0.035, 0.12, 0.045), f([0.35, 0.1, -1], 0.085, 0.003, 0, 190, 0.0115));
    case "raya_lado": return pelo(nace(0.094), f([1, 0, 0], 0.085, 0.004, 0.006, 170, 0.0105, { raya: -0.3 }));
    case "flequillo": return pelo(nace(0.078, 0.02), f([0.2, -0.6, 1], 0.085, 0.006, 0, 170, 0.0115));
    case "media_melena":
      pelo(nace(0.095, 0.05, 0.12), f([0.55, -0.75, 0.15], 0.12, 0.006, 0.01, 150, 0.0135));
      return melena(b, head, color, claro, RX, RY, RZ, CY, CZ);
    case "recogido":
      pelo(nace(0.09, 0.05, 0.2), f([0, -0.2, -1], 0.13, 0.002, 0, 150, 0.011));
      b.add(head, ellipsoid(0.066, 0.058, 0.064), color, [0, CY + 0.13, -0.18]);
      return;
    default: return pelo(nace(0.088, 0.05), f([0.25, -0.15, 1], 0.055, 0.004, 0.004, 240, 0.0085)); // corto
  }
};
