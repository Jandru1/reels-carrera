// Hoja de aprobación (imagen fija 1080x1920) de las piezas nuevas del episodio 0:
//  1) Sala de prensa (plano medio) con hermano_prensa sentado y la camiseta blanca del 16.
//  2) Sala de prensa (primer plano).
//  3) Casa familiar con la tele emitiendo la presentación (public/motor/tele_prensa.png).
//  4) La propia imagen de televisión de la presentación (composición TelePrensa).
import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { SalaPrensa, SALA_PRENSA } from "./SalaPrensa";
import { CasaFamiliar } from "./CasaFamiliar";
import { LuzPersonaje, PersonajeSentado, SOL_ESCENARIO } from "./personajes";
import { MunecoConfig } from "../variantes/muneco";
import hermanoPrensa from "../../../assets/reparto/hermano_prensa.json";
import padreCfg from "../../../assets/reparto/padre.json";
import madreCfg from "../../../assets/reparto/madre.json";

const W = 1080, H = 1920;
const M = 20;
const CELL_W = (W - 2 * M - 14) / 2;
const ROW1_Y = 148, ROW1_H = 540;
const ROW2_Y = ROW1_Y + ROW1_H + 14, ROW2_H = 540;
const ROW3_Y = ROW2_Y + ROW2_H + 14, ROW3_W = W - 2 * M, ROW3_H = Math.round(ROW3_W * 9 / 16);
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
  x: number; y: number; w: number; h: number; titulo: string; sub: string;
  cam?: { pos: [number, number, number]; aim: [number, number, number]; fov: number };
  children?: React.ReactNode;
};
const Celda: React.FC<CeldaProps> = ({ x, y, w, h, titulo, sub, cam, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 18, overflow: "hidden", background: "#12172a", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
    {cam && (
      <ThreeCanvas width={w} height={h} dpr={2} gl={GL} camera={{ fov: cam.fov, near: 0.05, far: 700, position: cam.pos }}>
        <Camara pos={cam.pos} aim={cam.aim} fov={cam.fov} />
        {children}
      </ThreeCanvas>
    )}
    {!cam && children}
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "42px 14px 10px", background: "linear-gradient(180deg, rgba(8,8,14,0) 0%, rgba(8,8,14,0.78) 55%, rgba(8,8,14,0.9) 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1.2, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}>{titulo}</div>
      <div style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.82)", marginTop: 2 }}>{sub}</div>
    </div>
  </div>
);

const Silla = SALA_PRENSA.silla;

const Hermano: React.FC<{ cam: [number, number, number] }> = ({ cam }) => {
  const cfg = hermanoPrensa as unknown as MunecoConfig;
  const pos: [number, number, number] = [Silla.x, 0, Silla.z];
  return (
    <>
      <LuzPersonaje position={pos} yaw={0} camara={cam} haciaSol={SOL_ESCENARIO.SalaPrensa} />
      <PersonajeSentado cfg={cfg} clip="sentado_hablar_2" expr="alegre" position={pos} yaw={0}
        seatTop={Silla.asiento} frame={30} sostiene="camiseta16" />
    </>
  );
};

const CAM_MEDIO: [number, number, number] = [0, 1.42, -2.0];
const CAM_PRIMER: [number, number, number] = [0.1, 1.36, -1.05];
const CAM_TELE: [number, number, number] = [1.04, 1.38, 1.5];
const CAM_SOFA: [number, number, number] = [-2.8, 1.5, -3.38];
// rumbo del sofá hacia la tele (encuadre sofa_mirando_tele_prensa)
const yawHacia = (desde: [number, number, number], hacia: [number, number, number]) => Math.atan2(-(hacia[0] - desde[0]), -(hacia[2] - desde[2]));
const PADRE_POS: [number, number, number] = [-0.456, 0, 0.681];
const MADRE_POS: [number, number, number] = [-0.662, 0, 1.454];
const TELE_AIM: [number, number, number] = [-2.45, 1.3, 0.56];

export const HojaEpisodio0Piezas: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0e1220", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
    <div style={{ position: "absolute", left: M, top: 24 }}>
      <div style={{ fontSize: 38, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>PIEZAS NUEVAS · EPISODIO 0</div>
      <div style={{ fontSize: 20, color: "#ffd24a", marginTop: 8, fontWeight: 600 }}>Sala de prensa · tu hermano con la camiseta del 16 · la tele con la presentación</div>
      <div style={{ fontSize: 16, color: "rgba(255,255,255,0.65)", marginTop: 4 }}>Pendiente de tu aprobación antes de usarlas en el episodio</div>
    </div>

    <Celda x={M} y={ROW1_Y} w={CELL_W} h={ROW1_H} titulo="SALA DE PRENSA · plano medio"
      sub="hermano_prensa sentado, levantando la camiseta con el 16" cam={{ pos: CAM_MEDIO, aim: [0, 1.0, 0.45], fov: 36 }}>
      <SalaPrensa />
      <Hermano cam={CAM_MEDIO} />
    </Celda>

    <Celda x={M + CELL_W + 14} y={ROW1_Y} w={CELL_W} h={ROW1_H} titulo="SALA DE PRENSA · primer plano"
      sub="cara + camiseta blanca con el 16 en el pecho" cam={{ pos: CAM_PRIMER, aim: [0, 1.1, 0.52], fov: 34 }}>
      <SalaPrensa />
      <Hermano cam={CAM_PRIMER} />
    </Celda>

    <Celda x={M} y={ROW2_Y} w={W - 2 * M} h={ROW2_H} titulo="CASA · tus padres ven la presentación en la tele"
      sub="salón al atardecer; la tele emite la rueda de prensa de tu hermano" cam={{ pos: CAM_SOFA, aim: [-0.56, 0.92, 1.07], fov: 52 }}>
      <CasaFamiliar hora="atardecer" tele="prensa" />
      <LuzPersonaje position={PADRE_POS} yaw={yawHacia(PADRE_POS, TELE_AIM)} camara={CAM_SOFA} haciaSol={SOL_ESCENARIO.CasaFamiliar} />
      <PersonajeSentado cfg={padreCfg as unknown as MunecoConfig} clip="sentado" expr="ilusion" position={PADRE_POS}
        yaw={yawHacia(PADRE_POS, TELE_AIM)} seatTop={0.4} frame={30} />
      <LuzPersonaje position={MADRE_POS} yaw={yawHacia(MADRE_POS, TELE_AIM)} camara={CAM_SOFA} haciaSol={SOL_ESCENARIO.CasaFamiliar} />
      <PersonajeSentado cfg={madreCfg as unknown as MunecoConfig} clip="sentado" expr="alegre" position={MADRE_POS}
        yaw={yawHacia(MADRE_POS, TELE_AIM)} seatTop={0.4} frame={30} />
    </Celda>

    <div style={{ position: "absolute", left: M, top: ROW3_Y, width: ROW3_W, height: ROW3_H, borderRadius: 18, overflow: "hidden", background: "#12172a", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
      <Img src={staticFile("motor/tele_prensa.png")} style={{ width: ROW3_W, height: ROW3_H, objectFit: "cover" }} />
    </div>
    <div style={{ position: "absolute", left: M + 4, top: ROW3_Y + ROW3_H + 8, fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1.2, color: "#fff" }}>LO QUE SE VE EN LA TELE (16:9)</div>
      <div style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.78)", marginTop: 2 }}>rótulos del canal por código, sin logos ni escudos reales</div>
    </div>
  </AbsoluteFill>
);
