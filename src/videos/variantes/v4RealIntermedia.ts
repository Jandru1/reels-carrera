// VARIANTE 4 · intermedia mejorada (base V2). Muñeco V4 configurable: buildV4 mantiene el protagonista
// por defecto (compatibilidad) y buildMuneco permite cualquier personaje del reparto con parámetros.
import { Rig } from "./rig";
import { buildMuneco, Expr, Gaze, MunecoConfig, PROTAGONISTA } from "./muneco";

export type { Expr, Gaze, MunecoConfig };
export const EXPRS: Expr[] = ["triste", "concentrado", "alegre", "celebracion"];

export const buildV4 = (expr: Expr = "alegre", gaze: Gaze = {}): Rig => buildMuneco(PROTAGONISTA, expr, gaze);
export { buildMuneco, PROTAGONISTA };
