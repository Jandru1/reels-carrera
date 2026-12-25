// Hoja de prueba ANTES / DESPUÉS de «tú» y «tu hermano» (imagen fija 1080x1920). No la usan los vídeos.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { buildMuneco, Expr, MunecoConfig } from "../variantes/muneco";
import { buildMunecoPrueba } from "../variantes/muneco_prueba";
import tu from "../../../assets/reparto/tu.json";
import hermano from "../../../assets/reparto/hermano_madrid.json";

const W = 1080, H = 1920, COL = 270;
type Vista = "cuerpo" | "cara" | "mano";
type Celda = { cfg: MunecoConfig; nuevo: boolean; expr: Expr; vista: Vista; col: number; y: number; h: number; giro?: number };

const TU = tu as MunecoConfig, HE = hermano as MunecoConfig;
const celdas: Celda[] = [];
const PAR: Array<[MunecoConfig, boolean]> = [[TU, false], [TU, true], [HE, false], [HE, true]];
[TU, HE].forEach((cfg, f) => {
  [0, -0.6, -1.5708, 3.14159].forEach((giro, col) => celdas.push({ cfg, nuevo: true, expr: "neutral", vista: "cara", col, y: 200 + f * 420, h: 380, giro }));
});

const montar = (c: Celda) => {
  const rig = (c.nuevo ? buildMunecoPrueba : buildMuneco)(c.cfg, c.expr);
  const giro = c.giro ?? 0;
  rig.root.rotation.y = giro;
  rig.root.updateMatrixWorld(true);
  const foco = new THREE.Vector3();
  let px: number; // píxeles por metro
  if (c.vista === "cara") { rig.joints.head.localToWorld(foco.set(0, 0.215, 0)); px = 510; }
  else if (c.vista === "mano") { rig.joints.wristL.localToWorld(foco.set(0, -0.075, 0)); px = 1150; }
  else { foco.set(0, 0.98 * c.cfg.altura, 0); px = 225; }
  const cx = c.col * COL + COL / 2, cy = c.y + c.h / 2;
  const g = new THREE.Group();
  g.add(rig.root);
  g.scale.setScalar(px);
  g.position.set(cx - W / 2 - foco.x * px, H / 2 - cy - foco.y * px, -foco.z * px);
  // recorte a la celda
  const planos = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -(c.col * COL + 6 - W / 2)),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), (c.col + 1) * COL - 6 - W / 2),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), H / 2 - c.y),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -(H / 2 - c.y - c.h)),
  ];
  rig.root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m) m.clippingPlanes = planos;
  });
  return g;
};

const Texto: React.FC<{ y: number; x?: number; w?: number; t: string; s?: number; o?: number }> = ({ y, x = 0, w = W, t, s = 24, o = 1 }) => (
  <div style={{ position: "absolute", top: y, left: x, width: w, textAlign: "center", fontSize: s, fontWeight: 800, letterSpacing: 1, color: "#241726", opacity: o }}>{t}</div>
);

export const HojaPelo: React.FC = () => {
  const objetos = useMemo(() => celdas.map(montar), []);
  return (
    <AbsoluteFill style={{ background: "#efeae2", fontFamily: "Helvetica, Arial, sans-serif" }}>
      {celdas.map((c, i) => (
        <div key={i} style={{ position: "absolute", left: c.col * COL + 6, top: c.y, width: COL - 12, height: c.h, borderRadius: 16, background: c.nuevo ? "#fdfbf6" : "#e2dbd0" }} />
      ))}
      <ThreeCanvas orthographic width={W} height={H} dpr={2}
        gl={{ antialias: true, alpha: true, localClippingEnabled: true, toneMapping: THREE.NeutralToneMapping }}
        camera={{ position: [0, 0, 3000], near: 1, far: 8000, zoom: 1 }}>
        <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.25]} />
        <directionalLight position={[-3.2, 7.5, 9]} intensity={2.3} color="#fff3e0" />
        <directionalLight position={[6.5, 1.5, 8]} intensity={0.85} color="#d9e4ff" />
        <directionalLight position={[3, 6, -9]} intensity={1.7} />
        <directionalLight position={[-5, 3, -7]} intensity={0.9} color="#ffe9d2" />
        {objetos.map((o, i) => <primitive key={i} object={o} />)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
