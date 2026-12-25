// Hoja de aprobación (imagen fija 1080x1920) de la ronda 2 de retoques del episodio 0:
//  1) Plano 2 · CampoPueblo.tu_balon: tú solo conduciendo el balón en el campo del pueblo.
//  2) Plano 5 · GradaPueblo.tu_primer_plano: primer plano del rostro enfadado (cara `enfado` retocada).
//  3) Cómo empieza el plano 5 (a 3 m, la cámara se acerca despacio).
//  4) Plano 4 · GradaPueblo.tu_final: tú solo en la grada (la escena que sustituye a "Juegas en el equipo de tu pueblo").
import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CampoPueblo } from "./CampoPueblo";
import { GradaPueblo } from "./GradaPueblo";
import { LuzPersonaje, PersonajeAnimado, SOL_ESCENARIO } from "./personajes";
import { Expr, MunecoConfig } from "../variantes/muneco";
import { Balon } from "../motor/MotorGuion";
import tuCfg from "../../../assets/reparto/tu.json";

const W = 1080, H = 1920;
const M = 20;
const BIG_W = (W - 2 * M - 14) / 2; // 513
const BIG_H = Math.round(BIG_W * 16 / 9); // 912
const ROW1_Y = 150;
const SM_W = 349, SM_H = Math.round(SM_W * 16 / 9); // 620
const ROW2_Y = ROW1_Y + BIG_H + 14;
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
  cam: Cam; exp?: number;
  children?: React.ReactNode;
};
const Celda: React.FC<CeldaProps> = ({ x, y, w, h, titulo, sub, cam, exp = 1.12, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 18, overflow: "hidden", background: "#12172a", boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
    <ThreeCanvas width={w} height={h} dpr={2} gl={{ ...GL, toneMappingExposure: exp }} camera={{ fov: cam.fov, near: 0.05, far: 700, position: cam.pos }}>
      <Camara pos={cam.pos} aim={cam.aim} fov={cam.fov} />
      {children}
    </ThreeCanvas>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "42px 14px 10px", background: "linear-gradient(180deg, rgba(8,8,14,0) 0%, rgba(8,8,14,0.78) 55%, rgba(8,8,14,0.9) 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ fontSize: w < 400 ? 15 : 19, fontWeight: 800, letterSpacing: 1.1, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}>{titulo}</div>
      <div style={{ fontSize: w < 400 ? 11 : 13, fontWeight: 500, color: "rgba(255,255,255,0.82)", marginTop: 2 }}>{sub}</div>
    </div>
  </div>
);

const TU = tuCfg as unknown as MunecoConfig;
const SOL_CAMPO = SOL_ESCENARIO.CampoPueblo;
const SOL_GRADA = SOL_ESCENARIO.GradaPueblo;

// ---- plano 2: CampoPueblo.tu_balon en el segundo 0,8 (tu corriendo con el balón delante del pie) ----
const P2_TU: [number, number, number] = [7.39, 0, -1.0];
const P2_CAM: Cam = { pos: [8.09, 1.5, -4.9], aim: [7.39, 1.0, -1.0], fov: 45 };
const P2_BALON: [number, number, number] = [7.845, 0.11, -1.0];

// ---- plano 5: GradaPueblo.tu_primer_plano ----
const P5_TU: [number, number, number] = [-2.0, 0, 8.5];
const P5_AIM: [number, number, number] = [-2.0, 1.55, 8.5];
const P5_CAM_INI: Cam = { pos: [-2.0, 1.56, 5.5], aim: P5_AIM, fov: 28 }; // t = 0,1 s (a 3 m)
const P5_CAM_FIN: Cam = { pos: [-2.025, 1.566, 7.03], aim: P5_AIM, fov: 24.08 }; // t = 4,2 s (acercamiento, zoom 1,4)

// ---- plano 4: GradaPueblo.tu_final al final del descenso de esquina ----
const P4_CAM: Cam = { pos: [-2.0, 1.5, 4.2], aim: [-2.0, 1.05, 8.5], fov: 42 };

const Tu: React.FC<{ clip: string; expr: Expr; pos: [number, number, number]; yaw: number; frame: number; cam: Cam; sol: [number, number] }> =
  ({ clip, expr, pos, yaw, frame, cam, sol }) => (
    <>
      <LuzPersonaje position={pos} yaw={yaw} camara={cam.pos} haciaSol={sol} />
      <PersonajeAnimado cfg={TU} clip={clip} expr={expr} position={pos} yaw={yaw} frame={frame} />
    </>
  );

export const HojaEpisodio0Ronda2: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0e1220", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
    <div style={{ position: "absolute", left: M, top: 20 }}>
      <div style={{ fontSize: 34, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>PIEZAS NUEVAS · EPISODIO 0 · RONDA 2</div>
      <div style={{ fontSize: 18, color: "#ffd24a", marginTop: 6, fontWeight: 600 }}>Tú solo con el balón (plano 2) · primer plano enfadado (plano 5) · "El más talentoso de la familia"</div>
      <div style={{ fontSize: 14, color: "rgba(255,255,255,0.65)", marginTop: 4 }}>Pendiente de tu aprobación antes de renderizar el episodio</div>
    </div>

    <Celda x={M} y={ROW1_Y} w={BIG_W} h={BIG_H} titulo="PLANO 2 · Tú solo con el balón"
      sub='"Y tú sigues aquí": conduces el balón en el campo del pueblo; la cámara te sigue en tres cuartos; banquillo y conos al fondo'
      cam={P2_CAM}>
      <CampoPueblo hora="atardecer" publico={false} mostrarBalon={false} diaPartido />
      <Tu clip="correr_2_alta_calidad" expr="alegre" pos={P2_TU} yaw={-1.5708} frame={24} cam={P2_CAM} sol={SOL_CAMPO} />
      <Balon pos={P2_BALON} rot={[0.6, 0.3, 0.2]} />
    </Celda>

    <Celda x={M + BIG_W + 14} y={ROW1_Y} w={BIG_W} h={BIG_H} titulo="PLANO 5 · Primer plano enfadado"
      sub='"Muchísimo más pequeño que tus ambiciones": rostro completo, cejas fruncidas, ojos entrecerrados, labios apretados (final del acercamiento)'
      cam={P5_CAM_FIN} exp={0.6}>
      <GradaPueblo hora="atardecer" publico={false} mostrarBalon={false} />
      <Tu clip="hablar_1" expr="enfado" pos={P5_TU} yaw={0} frame={126} cam={P5_CAM_FIN} sol={SOL_GRADA} />
    </Celda>

    <Celda x={M} y={ROW2_Y} w={SM_W} h={SM_H} titulo="PLANO 5 · cómo empieza"
      sub="a 3 m de tu cara; la cámara se acerca despacio hasta 2,1 m" cam={P5_CAM_INI} exp={0.6}>
      <GradaPueblo hora="atardecer" publico={false} mostrarBalon={false} />
      <Tu clip="hablar_1" expr="enfado" pos={P5_TU} yaw={0} frame={3} cam={P5_CAM_INI} sol={SOL_GRADA} />
    </Celda>

    <Celda x={M + SM_W + 14} y={ROW2_Y} w={SM_W} h={SM_H} titulo="PLANO 4 · Tú solo en la grada"
      sub='"Tú tienes dieciséis. Juegas en el equipo de tu pueblo": sustituye a la carrera de los tres' cam={P4_CAM}>
      <GradaPueblo hora="atardecer" publico={false} mostrarBalon={false} />
      <Tu clip="quieto_ofensivo" expr="ambicion" pos={P5_TU} yaw={0} frame={30} cam={P4_CAM} sol={SOL_GRADA} />
    </Celda>

    <div style={{ position: "absolute", left: M + 2 * (SM_W + 14), top: ROW2_Y + 6, width: W - M - (M + 2 * (SM_W + 14)) }}>
      <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: 1.1, color: "#fff", marginBottom: 8 }}>QUÉ CAMBIA</div>
      {[
        ["Plano 2", "fuera los tres personajes; tú solo con el balón."],
        ["Plano 3", 'narración: "Veintiún años. El más talentoso de la familia."'],
        ["Plano 4", "tú solo en la grada (misma escena del plano final)."],
        ["Plano 5", "primer plano: ceño fruncido y cara enfadada."],
      ].map(([k, v]) => (
        <div key={k} style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#ffd24a" }}>{k}</div>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: "rgba(255,255,255,0.82)", lineHeight: 1.35 }}>{v}</div>
        </div>
      ))}
    </div>

    <div style={{ position: "absolute", left: M, top: ROW2_Y + SM_H + 14, width: W - 2 * M, fontSize: 13, color: "rgba(255,255,255,0.6)" }}>
      Cara `enfado` retocada: cejas más fruncidas y arruga del ceño, ojos más estrechos y ladeados hacia la nariz, labios apretados con las comisuras caídas.
    </div>
  </AbsoluteFill>
);
