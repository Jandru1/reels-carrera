// Hoja de aprobación de TODAS las expresiones faciales del muñeco V4 (imagen fija 1080x1920).
// buildV4(expresión): bustos grandes de frente de las 12 emociones del protagonista ("tú").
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
  alegre: { name: "ALEGRE", desc: "ojos muy abiertos con brillos · cejas arqueadas (una más alta) · sonrisa abierta con dientes y labios suaves" },
  celebracion: { name: "CELEBRACIÓN", desc: "ojos cerrados en arco (pestañas ∩) · cejas muy alzadas · boca muy abierta rugiendo: dientes arriba y abajo, lengua y labios suaves sin contorno" },
  neutral: { name: "NEUTRAL", desc: "cejas relajadas · ojos abiertos · boca cerrada con sonrisa leve y labios suaves" },
  ambicion: { name: "AMBICIÓN", desc: "cejas bajas y decididas · ojos entrecerrados · media sonrisa cerrada con la comisura alzada" },
  ilusion: { name: "ILUSIÓN", desc: "cejas arqueadas · ojos brillantes · sonrisa amplia cerrada" },
  concentrado: { name: "CONCENTRADO", desc: "cejas fruncidas hacia dentro y muy bajas · arrugas entre las cejas · ojos entrecerrados · boca apretada y firme" },
  triste: { name: "TRISTE", desc: "cejas con el interior alzado y el exterior caído · mirada baja · lágrima en el pico del ojo · comisuras caídas y puchero" },
  preocupacion: { name: "PREOCUPACIÓN", desc: "cejas con el interior alzado · ojos muy abiertos · boca pequeña tensa y entreabierta" },
  sorpresa: { name: "SORPRESA", desc: "cejas muy altas y arqueadas · ojos muy abiertos · boca redonda en O" },
  enfado: { name: "ENFADO", desc: "cejas muy fruncidas hacia dentro · ojos entrecerrados · labios apretados con comisuras muy caídas" },
  chuleria: { name: "CHULERÍA", desc: "una ceja alzada · ojos relajados · sonrisa de medio lado" },
  sonrisa: { name: "SONRISA", desc: "cejas altas, arqueadas y finas (nada fruncidas) · ojos cerrados en arco de felicidad · sonrisa enorme con dientes y mejillas alzadas" },
};

const ORDEN: Expr[] = ["alegre", "sonrisa", "celebracion", "neutral", "ambicion", "ilusion", "concentrado", "triste", "preocupacion", "sorpresa", "enfado", "chuleria"];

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

const Bust: React.FC<{ expr: Expr; w: number; h: number }> = ({ expr, w, h }) => {
  const root = useMemo(() => {
    const rig = buildV4(expr);
    rig.root.position.y = -TARGET_Y;
    rig.root.updateMatrixWorld(true);
    return rig.root;
  }, [expr]);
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
      <directionalLight position={[4.5, 3, -7]} intensity={0.9} color="#ffe9d2" />
      <primitive object={root} />
    </ThreeCanvas>
  );
};

const CELL_W = 360, CELL_H = 415, BUST_H = 300, GRID_Y = 104;

export const ExpresionesV4: React.FC = () => {
  const filas: Expr[][] = [ORDEN.slice(0, 3), ORDEN.slice(3, 6), ORDEN.slice(6, 9), ORDEN.slice(9)];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #f6f3ee 0%, #efeae2 55%, #e6e0d6 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 22% at 50% 14%, rgba(255,255,255,0.75), rgba(255,255,255,0) 70%)" }} />
      <div style={{ position: "absolute", top: 26, width: W, textAlign: "center", fontSize: 34, fontWeight: 800, letterSpacing: 0.4, color: "#241726" }}>EL PROTAGONISTA V4 · TODAS LAS EXPRESIONES</div>
      <div style={{ position: "absolute", top: 70, width: W, textAlign: "center", fontSize: 16.5, fontWeight: 500, color: "rgba(36,23,38,0.62)" }}>
        12 emociones de «tú» · buildV4(expresión) · de frente · 100 % geometría por código, sin imágenes de IA
      </div>

      {filas.map((fila, r) => {
        const x0 = (W - fila.length * CELL_W) / 2;
        return fila.map((e, i) => {
          const x = x0 + i * CELL_W, y = GRID_Y + r * CELL_H;
          const info = INFO[e];
          return (
            <React.Fragment key={e}>
              <div style={{ position: "absolute", left: x + 8, top: y, width: CELL_W - 16, height: CELL_H - 14, borderRadius: 20, background: "linear-gradient(180deg, rgba(255,255,255,0.6), rgba(255,255,255,0.2))", boxShadow: "inset 0 0 0 1px rgba(36,23,38,0.08)" }} />
              <div style={{ position: "absolute", left: x, top: y }}>
                <Bust expr={e} w={CELL_W} h={BUST_H} />
              </div>
              <div style={{ position: "absolute", left: x + 8, width: CELL_W - 16, top: y + BUST_H - 8, display: "flex", justifyContent: "center" }}>
                <div style={{ padding: "4px 12px 4px 13px", borderRadius: 7, background: "#241726", color: "#f7f2e8", fontSize: 18, fontWeight: 800, letterSpacing: 2 }}>{info.name}</div>
              </div>
              <div style={{ position: "absolute", left: x + 22, width: CELL_W - 44, top: y + BUST_H + 28, textAlign: "center", fontSize: 12.5, lineHeight: "16px", fontWeight: 500, color: "rgba(36,23,38,0.7)" }}>{info.desc}</div>
            </React.Fragment>
          );
        });
      })}

      <div style={{ position: "absolute", top: 1790, width: W, textAlign: "center", fontSize: 15.5, lineHeight: "21px", fontWeight: 500, color: "rgba(36,23,38,0.58)" }}>
        Ojos, párpados, cejas, brillos, nariz y boca generados por código · labios suaves sin contorno marrón
      </div>
    </AbsoluteFill>
  );
};
