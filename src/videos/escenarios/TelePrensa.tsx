// Retransmisión de la televisión de casa (imagen fija 1280x720, 16:9): la rueda de prensa de
// presentación de tu hermano en la sala de prensa, con rótulos de canal (sin logos ni escudos reales).
// Se usa como textura de la pantalla de la tele en CasaFamiliar (public/motor/tele_prensa.png).
import React, { useEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps } from "remotion";
import { Caras } from "../motor/Caras";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { SalaPrensa, SALA_PRENSA } from "./SalaPrensa";
import { PersonajeSentado } from "./personajes";
import { MunecoConfig } from "../variantes/muneco";
import hermanoPrensa from "../../../assets/reparto/hermano_prensa.json";
import { TELE_W as W, TELE_H as H } from "./TeleEstadio";

const CAM_POS: [number, number, number] = [0.55, 1.45, -2.45];
const CAM_AIM: [number, number, number] = [-0.02, 1.0, 0.5];
const FOV = 25;

const Cam: React.FC = () => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV; cam.near = 0.05; cam.far = 200;
    cam.position.set(...CAM_POS); cam.up.set(0, 1, 0);
    cam.lookAt(new THREE.Vector3(...CAM_AIM));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera]);
  return null;
};

export const TelePrensa: React.FC = () => {
  const cfg = hermanoPrensa as unknown as MunecoConfig;
  const s = SALA_PRENSA.silla;
  return (
    <AbsoluteFill style={{ backgroundColor: "#05070d" }}>
      <ThreeCanvas width={W} height={H} dpr={1} camera={{ fov: FOV, position: CAM_POS, near: 0.05, far: 200 }}>
        <Cam />
        <SalaPrensa />
        <PersonajeSentado cfg={cfg} clip="sentado_hablar_2" expr="sonrisa" position={[s.x, 0, s.z]} yaw={0}
          seatTop={s.asiento} frame={30} sostiene="camiseta16" />
        {/* personajes nuevos: ojos abiertos y mirando a la cámara de la tele */}
        {(getInputProps() as { guion?: { personajes_nuevos?: boolean } }).guion?.personajes_nuevos && (
          <Caras personajes={[{ nombre: "hermano_prensa", expresion: "sonrisa", vista: "camara" }]} frame={20} fps={30} camara={CAM_POS} />
        )}
      </ThreeCanvas>
      {/* rótulos del canal (por código, sin logos) */}
      <div style={{ position: "absolute", left: 28, top: 24, display: "flex", alignItems: "center", gap: 12, padding: "10px 20px 10px 16px", background: "rgba(10,14,24,0.86)", borderRadius: 6, fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
        <div style={{ width: 18, height: 18, borderRadius: 9, background: "#ff4d4d" }} />
        <div style={{ color: "#fff", fontWeight: 800, fontSize: 26, letterSpacing: 1.5 }}>EN DIRECTO</div>
      </div>
      <div style={{ position: "absolute", right: 28, top: 24, padding: "10px 20px", background: "rgba(10,14,24,0.86)", borderRadius: 6, color: "#ffd24a", fontWeight: 800, fontSize: 24, letterSpacing: 1.2, fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
        PRESENTACIÓN
      </div>
      {/* banda inferior */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 74, background: "linear-gradient(90deg, rgba(20,33,61,0.96) 0%, rgba(20,33,61,0.9) 60%, rgba(10,14,24,0.78) 100%)", display: "flex", alignItems: "center", padding: "0 36px", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
        <div style={{ width: 8, height: 42, background: "#d4af37", marginRight: 18 }} />
        <div style={{ color: "#fff", fontWeight: 800, fontSize: 32, letterSpacing: 1 }}>RUEDA DE PRENSA · PRESENTACIÓN DEL JUGADOR</div>
      </div>
    </AbsoluteFill>
  );
};
