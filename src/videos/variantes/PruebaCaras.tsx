// PRUEBA (sin aprobar): hoja para comparar el muñeco actual con la versión "plastilina". vista: caras | cuerpo | expresiones
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import tu from "../../../assets/reparto/tu.json";
import padre from "../../../assets/reparto/padre.json";
import { buildMuneco, type Expr, type MunecoConfig } from "./muneco";
import { EstiloComic } from "../motor/EstiloComic";

const TU = tu as unknown as MunecoConfig, PADRE = padre as unknown as MunecoConfig;
const FOV = 16;

const Cam: React.FC<{ alto: number }> = ({ alto }) => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV; cam.near = 0.1; cam.far = 50;
    cam.position.set(0, 0, alto / 2 / Math.tan((FOV * Math.PI) / 360));
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }, [camera, alto]);
  return null;
};

type Celda = { cfg: MunecoConfig; expr?: Expr; suave?: boolean; texto: string };
const Muneco: React.FC<Celda & { w: number; h: number; cuerpo?: boolean }> = ({ cfg, expr = "neutral", suave, texto, w, h, cuerpo }) => {
  const root = useMemo(() => {
    const rig = buildMuneco(cfg, expr);
    rig.root.position.y = cuerpo ? -0.98 : -1.5 * cfg.altura;
    rig.root.rotation.y = cuerpo ? 0.35 : 0.2;
    return rig.root;
  }, [cfg, expr, cuerpo]);
  return (
    <div style={{ width: w, height: h, position: "relative", overflow: "hidden" }}>
      <ThreeCanvas width={w} height={h} dpr={2} gl={{ antialias: true, alpha: true }}>
        <Cam alto={cuerpo ? 2.18 : 0.8} />
        <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.25]} />
        <directionalLight position={[-4, 6, 8]} intensity={2.3} color="#fff3e0" />
        <directionalLight position={[6, 1.5, 7]} intensity={0.8} color="#d9e4ff" />
        <primitive object={root} />
        <EstiloComic suave={suave} />
      </ThreeCanvas>
      <div style={{ position: "absolute", bottom: 8, width: w, textAlign: "center", fontSize: 30, fontWeight: 800, color: "#241726" }}>{texto}</div>
    </div>
  );
};

const n = (c: MunecoConfig, extra: Partial<MunecoConfig> = {}): MunecoConfig => ({ ...c, nuevo: true, ...extra });
const NUEVO_TU = n(TU), NUEVO_PADRE = n(PADRE), BARBUDO = n(PADRE, { barba: "completa", barbaColor: "#5a4a3c" });

export const PruebaCaras: React.FC<{ vista?: string }> = ({ vista = "caras" }) => {
  const filas: Celda[][] = vista === "cuerpo"
    ? [[{ cfg: TU, texto: "AHORA" }, { cfg: NUEVO_TU, suave: true, texto: "NUEVO" }], [{ cfg: PADRE, texto: "AHORA" }, { cfg: NUEVO_PADRE, suave: true, texto: "NUEVO" }]]
    : vista === "expresiones"
      ? ([["neutral", "alegre"], ["triste", "enfado"], ["sorpresa", "preocupacion"]] as Expr[][]).map((f) => f.map((e) => ({ cfg: NUEVO_TU, expr: e, suave: true, texto: e.toUpperCase() })))
      : [
          [{ cfg: TU, texto: "AHORA" }, { cfg: NUEVO_TU, suave: true, texto: "NUEVO" }],
          [{ cfg: PADRE, texto: "AHORA" }, { cfg: NUEVO_PADRE, suave: true, texto: "NUEVO · barba corta" }],
          [{ cfg: NUEVO_TU, texto: "Nuevo, contorno de ahora" }, { cfg: BARBUDO, suave: true, texto: "Ejemplo de barba larga" }],
        ];
  const h = Math.floor(1920 / filas.length);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #f3d9b5, #e8b98a)", fontFamily: "Helvetica, Arial, sans-serif" }}>
      {filas.map((f, i) => (
        <div key={i} style={{ display: "flex", borderBottom: "4px solid #fff" }}>
          {f.map((c, j) => <Muneco key={`${vista}${i}${j}`} {...c} w={540} h={h} cuerpo={vista === "cuerpo"} />)}
        </div>
      ))}
    </AbsoluteFill>
  );
};
