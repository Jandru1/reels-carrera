// Hoja de escenarios (imagen fija 1080x1920): los 5 escenarios reutilizables con personajes del reparto.
// Cada celda es un ThreeCanvas independiente con su escenario y su cámara; todo por código (sin imágenes de IA).
import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CampoPueblo } from "./CampoPueblo";
import { GradaPueblo, asientoGrada } from "./GradaPueblo";
import { CasaFamiliar, SOFA } from "./CasaFamiliar";
import { Vestuario } from "./Vestuario";
import { EstadioGrande } from "./EstadioGrande";
import { MunecoDePie, PersonajeSentado } from "./personajes";
import { Hora } from "./comun";
import { MunecoConfig } from "../variantes/muneco";
import tu from "../../../assets/reparto/tu.json";
import hermanoMadrid from "../../../assets/reparto/hermano_madrid.json";
import ojeador1 from "../../../assets/reparto/ojeador1.json";
import ojeador2 from "../../../assets/reparto/ojeador2.json";
import padre from "../../../assets/reparto/padre.json";
import madre from "../../../assets/reparto/madre.json";

const W = 1080, H = 1920;
const CELL_W = (W - 40 - 14) / 2; // 513
const ROW_H = 560;
const HEADER = 96;
const ROW_Y = [HEADER, HEADER + ROW_H + 14, HEADER + 2 * (ROW_H + 14)];
const GL = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 };

const Camara: React.FC<{ pos: [number, number, number]; aim: [number, number, number]; fov: number }> = ({ pos, aim, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = fov; c.near = 0.05; c.far = 700;
    c.position.set(pos[0], pos[1], pos[2]);
    c.up.set(0, 1, 0);
    c.lookAt(aim[0], aim[1], aim[2]);
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
  }, [camera, pos, aim, fov]);
  return null;
};

type CeldaProps = {
  x: number; y: number; w: number; h: number;
  titulo: string; sub: string; hora: Hora; publico: boolean;
  cam: { pos: [number, number, number]; aim: [number, number, number]; fov: number };
  children: React.ReactNode;
};

const Celda: React.FC<CeldaProps> = ({ x, y, w, h, titulo, sub, hora, publico, cam, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 18, overflow: "hidden", background: hora === "noche" ? "#0b1224" : "#2a2436", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
    <ThreeCanvas width={w} height={h} dpr={2} gl={GL} camera={{ fov: cam.fov, near: 0.05, far: 700, position: cam.pos }}>
      <Camara pos={cam.pos} aim={cam.aim} fov={cam.fov} />
      {children}
    </ThreeCanvas>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "42px 14px 10px", background: "linear-gradient(180deg, rgba(8,8,14,0) 0%, rgba(8,8,14,0.78) 55%, rgba(8,8,14,0.9) 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1.2, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}>{titulo}</div>
      <div style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.82)", marginTop: 2 }}>{sub}</div>
    </div>
    <div style={{ position: "absolute", left: 12, top: 10, padding: "4px 9px", borderRadius: 8, background: "rgba(8,8,14,0.55)", color: "#fff", fontSize: 12, fontWeight: 700, letterSpacing: 0.6 }}>
      {hora} · {publico ? "con público" : "sin público"}
    </div>
  </div>
);

const Balon: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh material={new THREE.MeshStandardMaterial({ color: 0xf3f1e8, roughness: 0.45 })}><sphereGeometry args={[0.11, 24, 18]} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2;
      const x = Math.sin(a) * 0.108, z = Math.cos(a) * 0.108;
      return <mesh key={i} position={[x, 0.02 * (i % 2), z]} rotation={[0, a, 0]} material={new THREE.MeshStandardMaterial({ color: 0x22242b, roughness: 0.5 })}><boxGeometry args={[0.055, 0.055, 0.012]} /></mesh>;
    })}
  </group>
);

export const HojaEscenarios: React.FC = () => {
  const cfgTu = tu as MunecoConfig;
  const cfgHermano = hermanoMadrid as MunecoConfig;
  const cfgOj1 = ojeador1 as MunecoConfig;
  const cfgOj2 = ojeador2 as MunecoConfig;
  const cfgPadre = padre as MunecoConfig;
  const cfgMadre = madre as MunecoConfig;
  const a0 = asientoGrada(0, -0.85);
  const a1 = asientoGrada(1, 0.55);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #f6f3ee 0%, #efe9e0 60%, #e5dfd5 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ position: "absolute", top: 22, width: W, textAlign: "center", fontSize: 36, fontWeight: 800, letterSpacing: 0.6, color: "#241726" }}>HOJA DE ESCENARIOS · REUTILIZABLES</div>
      <div style={{ position: "absolute", top: 62, width: W, textAlign: "center", fontSize: 17, fontWeight: 500, color: "rgba(36,23,38,0.6)" }}>fase 3 · parte 2 · geometría por código · parámetros: hora del día y público · pendiente de revisar</div>

      {/* 1 · campo del pueblo */}
      <Celda x={20} y={ROW_Y[0]} w={CELL_W} h={ROW_H} titulo="CAMPO DEL PUEBLO" sub="tierra, portería y pueblo al atardecer" hora="atardecer" publico={false}
        cam={{ pos: [14.5, 2.4, -13], aim: [19, 1.2, 1], fov: 46 }}>
        <CampoPueblo hora="atardecer" publico={false} />
      </Celda>

      {/* 2 · grada del pueblo con ojeadores sentados */}
      <Celda x={20 + CELL_W + 14} y={ROW_Y[0]} w={CELL_W} h={ROW_H} titulo="GRADA DE PIEDRA" sub="ojeadores sentados · sentado_hablar_2 y sentado" hora="atardecer" publico={false}
        cam={{ pos: [0.35, 1.85, 9.6], aim: [-0.1, 1.15, 15.9], fov: 42 }}>
        <GradaPueblo hora="atardecer" publico={false} />
        <PersonajeSentado cfg={cfgOj1} clip="sentado_hablar_2" expr="concentrado" position={[a0.x, 0, a0.z]} seatTop={a0.seatTop} frame={20} />
        <PersonajeSentado cfg={cfgOj2} clip="sentado" expr="preocupacion" position={[a1.x, 0, a1.z]} seatTop={a1.seatTop} frame={40} />
      </Celda>

      {/* 3 · casa familiar con los padres en el sofá */}
      <Celda x={20} y={ROW_Y[1]} w={CELL_W} h={ROW_H} titulo="CASA FAMILIAR" sub="tus padres en el sofá viendo la tele · sentado y sentado_aplaudir" hora="noche" publico={false}
        cam={{ pos: [1.25, 1.6, -4.55], aim: [-0.35, 1.0, 0.55], fov: 45 }}>
        <CasaFamiliar hora="noche" />
        <PersonajeSentado cfg={cfgPadre} clip="sentado" expr="neutral" position={[SOFA.asientos[0].x, 0, SOFA.asientos[0].z]} yaw={SOFA.yaw} seatTop={SOFA.seatTop} frame={30} />
        <PersonajeSentado cfg={cfgMadre} clip="sentado_aplaudir" expr="ilusion" position={[SOFA.asientos[1].x, 0, SOFA.asientos[1].z]} yaw={SOFA.yaw} seatTop={SOFA.seatTop} frame={26} />
      </Celda>

      {/* 4 · vestuario con tú de pie */}
      <Celda x={20 + CELL_W + 14} y={ROW_Y[1]} w={CELL_W} h={ROW_H} titulo="VESTUARIO" sub="bancos, taquillas y perchas con camisetas · tú" hora="noche" publico={false}
        cam={{ pos: [0.8, 1.5, -3.85], aim: [0.35, 1.02, 0.55], fov: 46 }}>
        <Vestuario hora="noche" />
        <MunecoDePie cfg={cfgTu} expr="alegre" position={[0.45, 0, -0.35]} yaw={Math.PI + 0.14} />
      </Celda>

      {/* 5 · estadio grande nocturno con tu hermano */}
      <Celda x={20} y={ROW_Y[2]} w={W - 40} h={ROW_H} titulo="ESTADIO GRANDE" sub="noche · gradas llenas y focos · tu hermano con la equipación del Madrid" hora="noche" publico={true}
        cam={{ pos: [0.2, 1.3, -8.8], aim: [0, 3.2, 6], fov: 50 }}>
        <EstadioGrande hora="noche" publico={true} />
        <MunecoDePie cfg={cfgHermano} expr="ambicion" position={[0.45, 0, -2.7]} yaw={Math.PI + 0.12} escala={1.0} />
        <Balon pos={[0.95, 0.11, -2.95]} />
      </Celda>

      <div style={{ position: "absolute", top: ROW_Y[2] + ROW_H + 16, width: W, textAlign: "center", fontSize: 15, fontWeight: 600, color: "rgba(36,23,38,0.55)" }}>
        5 escenarios reutilizables · parámetros hora (atardecer/noche) y público · personajes sentados con animaciones Mixamo de la biblioteca
      </div>
    </AbsoluteFill>
  );
};
