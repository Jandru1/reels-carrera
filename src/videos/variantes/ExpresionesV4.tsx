// Hoja de aprobación de las expresiones faciales del muñeco V4 (imagen fija 1080x1920).
// buildV4("triste" | "concentrado" | "alegre" | "celebracion"): 2x2 bustos grandes de frente + fila inferior en tres cuartos.
// Todo es geometría three.js por código (sin imágenes de IA); cada celda tiene su propio ThreeCanvas.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildV4, Expr } from "./v4RealIntermedia";

export const W = 1080, H = 1920;
const FOV = 16;
const TARGET_Y = 1.455; // centro del busto (de la barbilla al pelo)
const DIST = 0.385 / Math.tan((FOV * Math.PI) / 360); // ~2,74 m: alto visible ~0,77 m

const INFO: Record<Expr, { name: string; desc: string }> = {
  triste: { name: "TRISTE", desc: "cejas con el interior alzado y el exterior caído · mirada baja · lágrima en el pico del ojo · boca con las comisuras caídas y puchero" },
  concentrado: { name: "CONCENTRADO", desc: "cejas fruncidas hacia dentro y muy bajas · arrugas entre las cejas · ojos entrecerrados · boca apretada y firme" },
  alegre: { name: "ALEGRE", desc: "ojos muy abiertos con brillos · cejas arqueadas (una más alta) · sonrisa abierta con dientes" },
  celebracion: { name: "CELEBRACIÓN", desc: "ojos cerrados en arco (pestañas ∩) · cejas muy alzadas · boca muy abierta rugiendo: dientes arriba y abajo, lengua" },
  neutral: { name: "NEUTRAL", desc: "cejas relajadas · ojos abiertos · boca cerrada con sonrisa leve y labios suaves" },
  ambicion: { name: "AMBICIÓN", desc: "cejas bajas y decididas · ojos entrecerrados · media sonrisa cerrada con la comisura alzada" },
  preocupacion: { name: "PREOCUPACIÓN", desc: "cejas con el interior alzado · ojos muy abiertos · boca pequeña tensa y entreabierta" },
  sorpresa: { name: "SORPRESA", desc: "cejas muy altas y arqueadas · ojos muy abiertos · boca redonda en O" },
  enfado: { name: "ENFADO", desc: "cejas muy fruncidas hacia dentro · ojos entrecerrados · labios apretados con comisuras muy caídas" },
  ilusion: { name: "ILUSIÓN", desc: "cejas arqueadas · ojos brillantes · sonrisa amplia cerrada" },
  chuleria: { name: "CHULERÍA", desc: "una ceja alzada · ojos relajados · sonrisa de medio lado" },
};

const Cam: React.FC = () => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV; cam.near = 0.1; cam.far = 50;
    cam.position.set(0, 0, DIST); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera]);
  return null;
};

const Bust: React.FC<{ expr: Expr; yaw: number; w: number; h: number }> = ({ expr, yaw, w, h }) => {
  const root = useMemo(() => {
    const rig = buildV4(expr);
    rig.root.rotation.y = yaw;
    rig.root.position.y = -TARGET_Y;
    rig.root.updateMatrixWorld(true);
    return rig.root;
  }, [expr, yaw]);
  return (
    <ThreeCanvas
      width={w} height={h} dpr={2}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }}
      camera={{ fov: FOV, position: [0, 0, DIST], near: 0.1, far: 50 }}
    >
      <Cam />
      <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.25]} />
      <directionalLight position={[-3.2, 7.5, 9]} intensity={2.3} color="#fff3e0" />
      <directionalLight position={[6.5, 1.5, 8]} intensity={0.85} color="#d9e4ff" />
      <directionalLight position={[3, 6, -9]} intensity={1.7} color="#ffffff" />
      <directionalLight position={[-5, 3, -7]} intensity={0.9} color="#ffe9d2" />
      <primitive object={root} />
    </ThreeCanvas>
  );
};

const BIG_W = 540, BIG_H = 470;
const ROWS_Y = [136, 716];
const SMALL_W = 270, SMALL_H = 352, SMALL_Y = 1340;

export const ExpresionesV4: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, #f6f3ee 0%, #efeae2 55%, #e6e0d6 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 26% at 50% 22%, rgba(255,255,255,0.75), rgba(255,255,255,0) 70%)" }} />
    <div style={{ position: "absolute", top: 34, width: W, textAlign: "center", fontSize: 35, fontWeight: 800, letterSpacing: 0.4, color: "#241726" }}>EL PROTAGONISTA V4 · EXPRESIONES FACIALES</div>
    <div style={{ position: "absolute", top: 84, width: W, textAlign: "center", fontSize: 18, fontWeight: 500, color: "rgba(36,23,38,0.62)" }}>
      buildV4(expresión) · triste · concentrado · alegre · celebración (ojos cerrados rugiendo) · 100 % geometría por código
    </div>

    {(["triste", "concentrado", "alegre", "celebracion"] as Expr[]).map((e, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = col * BIG_W, y = ROWS_Y[row];
      const info = INFO[e];
      return (
        <React.Fragment key={e}>
          <div style={{ position: "absolute", left: x + 10, top: y, width: BIG_W - 20, height: BIG_H, borderRadius: 22, background: "linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,255,255,0.18))", boxShadow: "inset 0 0 0 1px rgba(36,23,38,0.08)" }} />
          <div style={{ position: "absolute", left: x, top: y }}>
            <Bust expr={e} yaw={0} w={BIG_W} h={BIG_H} />
          </div>
          <div style={{ position: "absolute", left: x, width: BIG_W, top: y + BIG_H + 4, display: "flex", justifyContent: "center" }}>
            <div style={{ padding: "5px 14px 5px 15px", borderRadius: 8, background: "#241726", color: "#f7f2e8", fontSize: 23, fontWeight: 800, letterSpacing: 2.5 }}>{info.name}</div>
          </div>
          <div style={{ position: "absolute", left: x + 30, width: BIG_W - 60, top: y + BIG_H + 46, textAlign: "center", fontSize: 15.5, lineHeight: "20px", fontWeight: 500, color: "rgba(36,23,38,0.68)" }}>{info.desc}</div>
        </React.Fragment>
      );
    })}

    <div style={{ position: "absolute", left: 56, width: W - 112, top: 1310, height: 1, background: "rgba(36,23,38,0.13)" }} />
    {(["triste", "concentrado", "alegre", "celebracion"] as Expr[]).map((e, i) => (
      <React.Fragment key={e}>
        <div style={{ position: "absolute", left: i * SMALL_W, top: SMALL_Y - 14 }}>
          <Bust expr={e} yaw={0.62} w={SMALL_W} h={SMALL_H} />
        </div>
        <div style={{ position: "absolute", left: i * SMALL_W, width: SMALL_W, top: SMALL_Y + SMALL_H + 2, textAlign: "center", fontSize: 15, fontWeight: 700, letterSpacing: 1.6, color: "rgba(36,23,38,0.6)", whiteSpace: "nowrap" }}>{INFO[e].name} · 3/4</div>
      </React.Fragment>
    ))}
    <div style={{ position: "absolute", top: 1810, width: W, textAlign: "center", fontSize: 16.5, fontWeight: 500, color: "rgba(36,23,38,0.55)" }}>
      Ojos, párpados, cejas, brillos, nariz y boca generados por código · el resto del muñeco no cambia · sin imágenes de IA
    </div>
  </AbsoluteFill>
);
