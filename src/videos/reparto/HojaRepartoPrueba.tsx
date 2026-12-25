// Hoja de reparto (imagen fija 1080x1920): todos los personajes de cuerpo entero, de frente, con su nombre.
// Cada personaje se construye desde su JSON en assets/reparto/<nombre>.json con buildMuneco (muñeco V4 configurable).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Expr, MunecoConfig } from "../variantes/muneco";
import { buildMunecoPrueba as buildMuneco } from "../variantes/muneco_prueba";
import tu from "../../../assets/reparto/tu.json";
import hermanoMadrid from "../../../assets/reparto/hermano_madrid.json";
import hermanoCalle from "../../../assets/reparto/hermano_calle.json";
import ojeador1 from "../../../assets/reparto/ojeador1.json";
import ojeador2 from "../../../assets/reparto/ojeador2.json";
import entrenador from "../../../assets/reparto/entrenador.json";
import padre from "../../../assets/reparto/padre.json";
import madre from "../../../assets/reparto/madre.json";
import rival from "../../../assets/reparto/rival.json";
import portero from "../../../assets/reparto/portero.json";

export const W = 1080, H = 1920;
const PXU = 200;
const FOV = 20;
const CAM_D = H / PXU / (2 * Math.tan((FOV * Math.PI) / 360));
const px2w = (px: number) => (px - W / 2) / PXU;
const py2w = (px: number) => (H / 2 - px) / PXU;

type Item = { cfg: MunecoConfig; label: string; expr: Expr; col: number; row: number };
const ROWS = 4, ROW_TOP = 100, ROW_H = 455, BASE_OFF = 385;
const COLS = [180, 540, 900];

const ITEMS: Item[] = [
  { cfg: tu as MunecoConfig, label: "TÚ", expr: "alegre", col: 0, row: 0 },
  { cfg: hermanoMadrid as MunecoConfig, label: "TU HERMANO · MADRID", expr: "ambicion", col: 1, row: 0 },
  { cfg: hermanoCalle as MunecoConfig, label: "TU HERMANO · CALLE", expr: "triste", col: 2, row: 0 },
  { cfg: ojeador1 as MunecoConfig, label: "OJEADOR 1", expr: "preocupacion", col: 0, row: 1 },
  { cfg: ojeador2 as MunecoConfig, label: "OJEADOR 2", expr: "sorpresa", col: 1, row: 1 },
  { cfg: entrenador as MunecoConfig, label: "ENTRENADOR", expr: "enfado", col: 2, row: 1 },
  { cfg: padre as MunecoConfig, label: "TU PADRE", expr: "neutral", col: 0, row: 2 },
  { cfg: madre as MunecoConfig, label: "TU MADRE", expr: "ilusion", col: 1, row: 2 },
  { cfg: rival as MunecoConfig, label: "RIVAL", expr: "chuleria", col: 2, row: 2 },
  { cfg: portero as MunecoConfig, label: "PORTERO", expr: "concentrado", col: 1, row: 3 },
];

const CamRig: React.FC = () => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV; cam.near = 1; cam.far = 200;
    cam.position.set(0, 0, CAM_D); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera]);
  return null;
};

const Lights: React.FC = () => (
  <>
    <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.25]} />
    <directionalLight position={[-3.2, 7.5, 9]} intensity={2.3} color="#fff3e0" />
    <directionalLight position={[6.5, 1.5, 8]} intensity={0.85} color="#d9e4ff" />
    <directionalLight position={[3, 6, -9]} intensity={1.7} color="#ffffff" />
    <directionalLight position={[-5, 3, -7]} intensity={0.9} color="#ffe9d2" />
  </>
);

type Placed = { root: THREE.Object3D; label: string; col: number; row: number; wpx: number; basePx: number };

export const HojaRepartoPrueba: React.FC = () => {
  const placed = useMemo<Placed[]>(() => {
    return ITEMS.map((it) => {
      const rig = buildMuneco(it.cfg, it.expr);
      const obj = rig.root;
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const basePx = ROW_TOP + it.row * ROW_H + BASE_OFF;
      const cx = (box.min.x + box.max.x) / 2;
      obj.position.set(px2w(COLS[it.col]) - cx, py2w(basePx) - box.min.y, 0);
      obj.updateMatrixWorld(true);
      box.setFromObject(obj);
      return { root: obj, label: it.label, col: it.col, row: it.row, wpx: (box.max.x - box.min.x) * PXU, basePx };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #f6f3ee 0%, #efeae2 55%, #e6e0d6 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 26% at 50% 20%, rgba(255,255,255,0.75), rgba(255,255,255,0) 70%)" }} />
      {placed.map((p, i) => (
        <div key={i} style={{ position: "absolute", left: COLS[p.col] - p.wpx * 0.62, width: p.wpx * 1.24, top: p.basePx - 13, height: 30, background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(48,36,30,0.36) 0%, rgba(48,36,30,0.18) 45%, rgba(48,36,30,0) 72%)", borderRadius: "50%" }} />
      ))}
      {Array.from({ length: ROWS - 1 }, (_, k) => k + 1).map((r) => (
        <div key={r} style={{ position: "absolute", left: 56, width: W - 112, top: ROW_TOP + r * ROW_H - 28, height: 1, background: "rgba(36,23,38,0.13)" }} />
      ))}

      <AbsoluteFill>
        <ThreeCanvas width={W} height={H} dpr={2} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }} camera={{ fov: FOV, position: [0, 0, CAM_D], near: 1, far: 200 }}>
          <CamRig />
          <Lights />
          {placed.map((p) => <primitive key={p.label} object={p.root} />)}
        </ThreeCanvas>
      </AbsoluteFill>

      <div style={{ position: "absolute", top: 22, width: W, textAlign: "center", fontSize: 36, fontWeight: 800, letterSpacing: 0.6, color: "#241726" }}>REPARTO CON LA MEJORA · PRUEBA</div>
      <div style={{ position: "absolute", top: 63, width: W, textAlign: "center", fontSize: 18, fontWeight: 500, color: "rgba(36,23,38,0.6)" }}>pendiente de aprobar · los vídeos aún no la usan</div>

      {placed.map((p) => (
        <div key={p.label} style={{ position: "absolute", left: COLS[p.col] - 170, width: 340, top: p.basePx + 6, textAlign: "center", fontSize: 19, fontWeight: 800, letterSpacing: 1.4, color: "#241726" }}>{p.label}</div>
      ))}
    </AbsoluteFill>
  );
};
