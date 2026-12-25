// Hoja de aprobación (imagen fija 1080x1920) de las piezas nuevas del episodio 0:
//  1) Sala de prensa (plano medio) con hermano_prensa sentado, cara sonriente y la camiseta blanca del 16.
//  2) Sala de prensa (primer plano, cámara más atrás).
//  3) Campo: calentamiento (tú, dos compañeros, rival, banquillo, conos, bolsas, nevera).
//  4) Campo: carrera lateral con un compañero y un rival de fondo.
//  5) Casa familiar en ángulo de tres cuartos con la tele emitiendo la presentación.
//  6) La propia imagen de televisión de la presentación (composición TelePrensa).
import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { SalaPrensa, SALA_PRENSA } from "./SalaPrensa";
import { CasaFamiliar } from "./CasaFamiliar";
import { CampoPueblo } from "./CampoPueblo";
import { LuzPersonaje, PersonajeAnimado, PersonajeSentado, SOL_ESCENARIO } from "./personajes";
import { Expr, MunecoConfig } from "../variantes/muneco";
import hermanoPrensa from "../../../assets/reparto/hermano_prensa.json";
import padreCfg from "../../../assets/reparto/padre.json";
import madreCfg from "../../../assets/reparto/madre.json";
import tuCfg from "../../../assets/reparto/tu.json";
import companero1Cfg from "../../../assets/reparto/companero1.json";
import companero2Cfg from "../../../assets/reparto/companero2.json";
import rivalCfg from "../../../assets/reparto/rival.json";

const W = 1080, H = 1920;
const M = 20;
const CELL_W = (W - 2 * M - 14) / 2;
const ROW1_Y = 140, ROW1_H = 430;
const ROW2_Y = ROW1_Y + ROW1_H + 12, ROW2_H = 430;
const ROW3_Y = ROW2_Y + ROW2_H + 12, ROW3_H = 470;
const ROW4_Y = ROW3_Y + ROW3_H + 12, ROW4_W = 340, ROW4_H = Math.round(ROW4_W * 9 / 16);
const GL = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 };

type Cam = { pos: [number, number, number]; aim: [number, number, number]; fov: number };

const Camara: React.FC<Cam> = ({ pos, aim, fov }) => {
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
  cam?: Cam;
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
      <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: 1.1, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}>{titulo}</div>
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
      <PersonajeSentado cfg={cfg} clip="sentado_hablar_2" expr="sonrisa" position={pos} yaw={0}
        seatTop={Silla.asiento} frame={30} sostiene="camiseta16" />
    </>
  );
};

type Pers = { cfg: MunecoConfig; clip: string; expr: Expr; pos: [number, number, number]; yaw: number; sol: [number, number]; cam: [number, number, number] };
const Personas: React.FC<{ lista: Pers[]; frame?: number }> = ({ lista, frame = 30 }) => (
  <>
    {lista.map((p, i) => (
      <React.Fragment key={i}>
        <LuzPersonaje position={p.pos} yaw={p.yaw} camara={p.cam} haciaSol={p.sol} />
        <PersonajeAnimado cfg={p.cfg} clip={p.clip} expr={p.expr} position={p.pos} yaw={p.yaw} frame={frame} />
      </React.Fragment>
    ))}
  </>
);

const CAM_MEDIO: [number, number, number] = [0, 1.42, -2.0];
const CAM_PRIMER: [number, number, number] = [0.12, 1.38, -1.5];
const CAM_SOFA: [number, number, number] = [0.95, 1.7, -1.2];
const CAM_SOFA_AIM: [number, number, number] = [-0.83, 1.15, 0.41];
const CAM_CALENT: [number, number, number] = [2.2, 1.75, 6.4];
const CAM_CARRERA: [number, number, number] = [6.8, 1.55, -5.6];
// rumbo del sofá hacia la tele (encuadre sofa_mirando_tele_prensa)
const yawHacia = (desde: [number, number, number], hacia: [number, number, number]) => Math.atan2(-(hacia[0] - desde[0]), -(hacia[2] - desde[2]));
const PADRE_POS: [number, number, number] = [-0.456, 0, 0.681];
const MADRE_POS: [number, number, number] = [-0.662, 0, 1.454];
const TELE_AIM: [number, number, number] = [-2.45, 1.3, 0.56];

const TU = tuCfg as unknown as MunecoConfig;
const C1 = companero1Cfg as unknown as MunecoConfig;
const C2 = companero2Cfg as unknown as MunecoConfig;
const RIVAL = rivalCfg as unknown as MunecoConfig;
const SOL_CAMPO = SOL_ESCENARIO.CampoPueblo;

// mismas posiciones que los encuadres: CampoPueblo.calentamiento (tu 4.27/8.84, companero2 trotando 4.65/10.61 -> 5.3/11.35, rival 7.8/11.4)
const CALENTAMIENTO: Pers[] = [
  { cfg: TU, clip: "desplazamiento_lateral_derecha", expr: "concentrado", pos: [4.27, 0, 8.84], yaw: 0.55, sol: SOL_CAMPO, cam: CAM_CALENT },
  { cfg: C2, clip: "trotar_adelante", expr: "alegre", pos: [4.97, 0, 10.98], yaw: -2.42, sol: SOL_CAMPO, cam: CAM_CALENT },
  { cfg: RIVAL, clip: "desplazamiento_lateral_izquierda", expr: "chuleria", pos: [7.8, 0, 11.4], yaw: yawHacia([7.8, 0, 11.4], [4.27, 0, 8.84]), sol: SOL_CAMPO, cam: CAM_CALENT },
];

// mismas posiciones que CampoPueblo.carrera_lateral (cámara de seguimiento: empieza en tu + (0.8, 1.55, -4.6))
const CARRERA: Pers[] = [
  { cfg: TU, clip: "correr_2_alta_calidad", expr: "ambicion", pos: [6, 0, -1], yaw: -1.5708, sol: SOL_CAMPO, cam: CAM_CARRERA },
  { cfg: C1, clip: "trotar_adelante", expr: "neutral", pos: [4.4, 0, 1.4], yaw: -1.5708, sol: SOL_CAMPO, cam: CAM_CARRERA },
  { cfg: RIVAL, clip: "trotar_adelante", expr: "chuleria", pos: [6.45, 0, 1.7], yaw: -1.5708, sol: SOL_CAMPO, cam: CAM_CARRERA },
];

export const HojaEpisodio0Piezas: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0e1220", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
    <div style={{ position: "absolute", left: M, top: 20 }}>
      <div style={{ fontSize: 34, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>PIEZAS NUEVAS · EPISODIO 0</div>
      <div style={{ fontSize: 18, color: "#ffd24a", marginTop: 6, fontWeight: 600 }}>Camiseta del 16 y cara sonriente · día de partido (compañeros, rival, banquillo) · casa en ángulo</div>
      <div style={{ fontSize: 14, color: "rgba(255,255,255,0.65)", marginTop: 4 }}>Pendiente de tu aprobación antes de usarlas en el episodio</div>
    </div>

    <Celda x={M} y={ROW1_Y} w={CELL_W} h={ROW1_H} titulo="SALA DE PRENSA · plano medio"
      sub="camiseta de fútbol con cuello, mangas y el 16 grande al pecho; cara sonriente" cam={{ pos: CAM_MEDIO, aim: [0, 1.0, 0.45], fov: 36 }}>
      <SalaPrensa />
      <Hermano cam={CAM_MEDIO} />
    </Celda>

    <Celda x={M + CELL_W + 14} y={ROW1_Y} w={CELL_W} h={ROW1_H} titulo="SALA DE PRENSA · primer plano"
      sub="cámara más atrás: cara y camiseta a la altura del pecho, sin tapar la boca" cam={{ pos: CAM_PRIMER, aim: [0, 1.08, 0.5], fov: 34 }}>
      <SalaPrensa />
      <Hermano cam={CAM_PRIMER} />
    </Celda>

    <Celda x={M} y={ROW2_Y} w={CELL_W} h={ROW2_H} titulo="DÍA DE PARTIDO · calentamiento"
      sub="tú (desplazándose), un compañero trotando hacia el banquillo, rival de rojo y banquillo con petos, botellas, bolsas y conos" cam={{ pos: CAM_CALENT, aim: [6.6, 1.0, 11.6], fov: 48 }}>
      <CampoPueblo hora="atardecer" publico={false} mostrarBalon={false} diaPartido />
      <Personas lista={CALENTAMIENTO} />
    </Celda>

    <Celda x={M + CELL_W + 14} y={ROW2_Y} w={CELL_W} h={ROW2_H} titulo="CARRERA LATERAL · con compañero y rival"
      sub="de fondo corren un compañero y un rival (en el vídeo van con el balón conducido con toques)" cam={{ pos: CAM_CARRERA, aim: [6.0, 1.0, -1.0], fov: 45 }}>
      <CampoPueblo hora="atardecer" publico={false} mostrarBalon={false} />
      <Personas lista={CARRERA} />
    </Celda>

    <Celda x={M} y={ROW3_Y} w={W - 2 * M} h={ROW3_H} titulo="CASA · tus padres ven la presentación en la tele"
      sub="ángulo de tres cuartos: se ve la tele encendida con la rueda de prensa y a tus padres mirándola" cam={{ pos: CAM_SOFA, aim: CAM_SOFA_AIM, fov: 72 }}>
      <CasaFamiliar hora="atardecer" tele="prensa" />
      <LuzPersonaje position={PADRE_POS} yaw={yawHacia(PADRE_POS, TELE_AIM)} camara={CAM_SOFA} haciaSol={SOL_ESCENARIO.CasaFamiliar} />
      <PersonajeSentado cfg={padreCfg as unknown as MunecoConfig} clip="sentado" expr="ilusion" position={PADRE_POS}
        yaw={yawHacia(PADRE_POS, TELE_AIM)} seatTop={0.4} frame={30} />
      <LuzPersonaje position={MADRE_POS} yaw={yawHacia(MADRE_POS, TELE_AIM)} camara={CAM_SOFA} haciaSol={SOL_ESCENARIO.CasaFamiliar} />
      <PersonajeSentado cfg={madreCfg as unknown as MunecoConfig} clip="sentado" expr="alegre" position={MADRE_POS}
        yaw={yawHacia(MADRE_POS, TELE_AIM)} seatTop={0.4} frame={30} />
    </Celda>

    <div style={{ position: "absolute", left: M, top: ROW4_Y, width: ROW4_W, height: ROW4_H, borderRadius: 14, overflow: "hidden", background: "#12172a", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
      <Img src={staticFile("motor/tele_prensa.png")} style={{ width: ROW4_W, height: ROW4_H, objectFit: "cover" }} />
    </div>
    <div style={{ position: "absolute", left: M + ROW4_W + 16, top: ROW4_Y + 14, width: W - 2 * M - ROW4_W - 16 }}>
      <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: 1.2, color: "#fff" }}>LO QUE SE VE EN LA TELE (16:9)</div>
      <div style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.78)", marginTop: 6 }}>la misma camiseta del 16 y la cara sonriente en la rueda de prensa; rótulos del canal por código, sin logos ni escudos reales</div>
    </div>
  </AbsoluteFill>
);
