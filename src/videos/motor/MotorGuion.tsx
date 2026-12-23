// Motor de guiones (fase 4): lee un guion JSON (ver guiones/FORMATO.md) y monta el episodio completo:
// escenarios reutilizables + personajes del reparto con animaciones Mixamo de la biblioteca, cámara con
// movimiento (fijo, travelling lateral, acercamiento, seguimiento, giro alrededor), viñetas de cómic
// estáticas, subtítulos palabra a palabra, música con ducking y efectos de sonido.
// La voz se genera antes con scripts/generar_voz.py (lo hace scripts/motor_guion.py).
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CampoPueblo } from "../escenarios/CampoPueblo";
import { GradaPueblo } from "../escenarios/GradaPueblo";
import { CasaFamiliar } from "../escenarios/CasaFamiliar";
import { Vestuario } from "../escenarios/Vestuario";
import { EstadioGrande } from "../escenarios/EstadioGrande";
import { PersonajeAnimado, PersonajeSentado } from "../escenarios/personajes";
import { Expr, MunecoConfig } from "../variantes/muneco";
import tu from "../../../assets/reparto/tu.json";
import hermanoMadrid from "../../../assets/reparto/hermano_madrid.json";
import hermanoCalle from "../../../assets/reparto/hermano_calle.json";
import ojeador1 from "../../../assets/reparto/ojeador1.json";
import ojeador2 from "../../../assets/reparto/ojeador2.json";
import padre from "../../../assets/reparto/padre.json";
import madre from "../../../assets/reparto/madre.json";
import entrenador from "../../../assets/reparto/entrenador.json";
import portero from "../../../assets/reparto/portero.json";
import rival from "../../../assets/reparto/rival.json";

export const FPS = 30;
const W = 1080, H = 1920;
const GL = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 };

export type Vec3 = [number, number, number];

export type MotorPersonaje = {
  nombre: string;
  posicion: Vec3;
  yaw?: number;
  animacion: string;
  expresion?: Expr;
  asiento?: number;
  hasta?: Vec3;
};

export type MotorSfx = { nombre: string; en?: number; volumen?: number };

export type MotorPlano = {
  duracion: number;
  escenario: { nombre: string; hora?: "atardecer" | "noche"; publico?: boolean };
  camara: string;
  camara_parametros?: { distancia?: number; zoom?: number; barrido?: number };
  encuadre?: { posicion: Vec3; objetivo: Vec3; fov?: number };
  personajes: MotorPersonaje[];
  narrador?: string;
  sfx?: MotorSfx[];
  vineta?: string | null;
  balon?: Vec3;
};

export type MotorGuion = {
  formato?: string;
  titulo: string;
  duracion_objetivo: number;
  voz: string;
  gancho: { que_se_ve: string; que_se_dice: string };
  musica: string;
  planos: MotorPlano[];
  decision?: { A: string; B: string } | null;
};

export type VozPlano = {
  audio: string; // ruta relativa a public/
  words: { word: string; start: number; end: number; sentence: number }[];
};

export type MotorGuionProps = { guion: MotorGuion; voces: VozPlano[] };

const REPARTO: Record<string, MunecoConfig> = {
  tu: tu as MunecoConfig,
  hermano_madrid: hermanoMadrid as MunecoConfig,
  hermano_calle: hermanoCalle as MunecoConfig,
  ojeador1: ojeador1 as MunecoConfig,
  ojeador2: ojeador2 as MunecoConfig,
  padre: padre as MunecoConfig,
  madre: madre as MunecoConfig,
  entrenador: entrenador as MunecoConfig,
  portero: portero as MunecoConfig,
  rival: rival as MunecoConfig,
};

const SENTADO = new Set([
  "sentado", "sentado_hablar", "sentado_hablar_2", "sentado_hablar_2_espejo",
  "sentado_aplaudir", "sentado_celebrar", "sentado_gritar",
]);

const ESCENAS: Record<string, React.FC<{ hora?: "atardecer" | "noche"; publico?: boolean }>> = {
  CampoPueblo,
  GradaPueblo,
  CasaFamiliar,
  Vestuario,
  EstadioGrande,
};

type Encuadre = { posicion: Vec3; objetivo: Vec3; fov: number };
const ENCUADRES: Record<string, Encuadre> = {
  CampoPueblo: { posicion: [14.5, 2.4, -13], objetivo: [19, 1.2, 1], fov: 46 },
  GradaPueblo: { posicion: [0.35, 1.85, 9.6], objetivo: [-0.1, 1.15, 15.9], fov: 42 },
  CasaFamiliar: { posicion: [1.25, 1.6, -4.55], objetivo: [-0.35, 1.0, 0.55], fov: 45 },
  Vestuario: { posicion: [0.8, 1.5, -3.85], objetivo: [0.35, 1.02, 0.55], fov: 46 },
  EstadioGrande: { posicion: [0.2, 1.3, -8.8], objetivo: [0, 3.2, 6], fov: 50 },
};

const SFX_AUDIO: Record<string, { file: string; vol: number }> = {
  chute: { file: "audio/sfx_chute.wav", vol: 0.55 },
  red: { file: "audio/sfx_red.wav", vol: 0.8 },
  destello: { file: "audio/sfx_destello.wav", vol: 0.35 },
};

const MUSICA_AUDIO: Record<string, string> = {
  musica_tension: "audio/musica_tension.wav",
};

const smoothstep = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

const posEnPlano = (p: MotorPersonaje, u: number): Vec3 => {
  if (!p.hasta) return p.posicion;
  const k = smoothstep(u);
  return [
    p.posicion[0] + (p.hasta[0] - p.posicion[0]) * k,
    p.posicion[1] + (p.hasta[1] - p.posicion[1]) * k,
    p.posicion[2] + (p.hasta[2] - p.posicion[2]) * k,
  ];
};

const Camara: React.FC<{ shot: MotorPlano; u: number; delta: [number, number]; enc: Encuadre }> = ({ shot, u, delta, enc }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const pos = new THREE.Vector3(...enc.posicion);
  const aim = new THREE.Vector3(...enc.objetivo);
  const p = shot.camara_parametros ?? {};

  if (shot.camara === "travelling lateral") {
    const dir = aim.clone().sub(pos).normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const off = right.multiplyScalar((p.distancia ?? 2.5) * (u - 0.5));
    pos.add(off);
    aim.add(off);
  } else if (shot.camara === "acercamiento") {
    const k = 1 / (p.zoom ?? 1.25);
    const f = 1 - (1 - k) * u;
    pos.sub(aim).multiplyScalar(f).add(aim);
  } else if (shot.camara === "giro alrededor") {
    const dx = pos.x - aim.x, dz = pos.z - aim.z;
    const r = Math.hypot(dx, dz);
    const a0 = Math.atan2(dx, dz);
    const a = a0 + (p.barrido ?? 0.7) * (u - 0.5);
    pos.set(aim.x + r * Math.sin(a), pos.y, aim.z + r * Math.cos(a));
  } else if (shot.camara === "seguimiento") {
    pos.x += delta[0];
    pos.z += delta[1];
    aim.x += delta[0];
    aim.z += delta[1];
  }
  // "fijo": sin cambios

  cam.fov = enc.fov;
  cam.near = 0.05;
  cam.far = 700;
  cam.position.copy(pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(aim);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  return null;
};

const Balon: React.FC<{ pos: Vec3; frame: number }> = ({ pos, frame }) => (
  <group position={pos} rotation={[0, frame * 0.14, 0]}>
    <mesh material={new THREE.MeshStandardMaterial({ color: 0xf3f1e8, roughness: 0.45 })}>
      <sphereGeometry args={[0.11, 24, 18]} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.108, 0.02 * (i % 2), Math.cos(a) * 0.108]} rotation={[0, a, 0]}
          material={new THREE.MeshStandardMaterial({ color: 0x22242b, roughness: 0.5 })}>
          <boxGeometry args={[0.055, 0.055, 0.012]} />
        </mesh>
      );
    })}
  </group>
);

const Escena3D: React.FC<{ shot: MotorPlano; frames: number }> = ({ shot, frames }) => {
  const frame = useCurrentFrame();
  const u = frames > 1 ? smoothstep(frame / (frames - 1)) : 1;
  const Esc = ESCENAS[shot.escenario.nombre];
  if (!Esc) throw new Error(`Escenario desconocido en el motor: ${shot.escenario.nombre}`);
  const enc: Encuadre = {
    posicion: shot.encuadre?.posicion ?? ENCUADRES[shot.escenario.nombre].posicion,
    objetivo: shot.encuadre?.objetivo ?? ENCUADRES[shot.escenario.nombre].objetivo,
    fov: shot.encuadre?.fov ?? ENCUADRES[shot.escenario.nombre].fov,
  };
  const first = shot.personajes[0];
  const delta: [number, number] = [0, 0];
  if (first) {
    const cur = posEnPlano(first, u);
    delta[0] = cur[0] - first.posicion[0];
    delta[1] = cur[2] - first.posicion[2];
  }
  return (
    <ThreeCanvas width={W} height={H} camera={{ fov: enc.fov, near: 0.05, far: 700, position: enc.posicion }} gl={GL}>
      <Esc hora={shot.escenario.hora} publico={shot.escenario.publico} />
      <Camara shot={shot} u={u} delta={delta} enc={enc} />
      {shot.personajes.map((p, i) => {
        const cfg = REPARTO[p.nombre];
        if (!cfg) throw new Error(`Personaje desconocido en el motor: ${p.nombre}`);
        const pos = posEnPlano(p, u);
        if (SENTADO.has(p.animacion)) {
          return (
            <PersonajeSentado key={i} cfg={cfg} clip={p.animacion as any} expr={p.expresion}
              position={pos} yaw={p.yaw ?? 0} seatTop={p.asiento ?? 0.42} frame={frame} />
          );
        }
        return (
          <PersonajeAnimado key={i} cfg={cfg} clip={p.animacion} expr={p.expresion}
            position={pos} yaw={p.yaw ?? 0} frame={frame} />
        );
      })}
      {shot.balon && <Balon pos={shot.balon} frame={frame} />}
    </ThreeCanvas>
  );
};

const Vineta: React.FC<{ imagen: string; frames: number }> = ({ imagen, frames }) => {
  const frame = useCurrentFrame();
  const u = frames > 1 ? frame / (frames - 1) : 0;
  const scale = 1.05 + 0.1 * u;
  const tx = (u - 0.5) * 14;
  const flash = frame <= 1 || frame >= frames - 2;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <Img
        src={staticFile(imagen)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `translateX(${tx}px) scale(${scale})` }}
      />
      {flash && <AbsoluteFill style={{ backgroundColor: "#fff" }} />}
    </AbsoluteFill>
  );
};

const Subtitulos: React.FC<{ words: { word: string; start: number; end: number; sentence: string }[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (!words.length) return null;
  let active = -1;
  for (let i = 0; i < words.length; i++) if (t >= words[i].start) active = i;
  if (active < 0) return null;
  if (t > words[words.length - 1].end + 0.25) return null;
  const sid = words[active].sentence;
  const frase = words.filter((w) => w.sentence === sid);
  const activeInFrase = frase.findIndex((w) => w === words[active]);
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 130 }}>
      <div
        style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 16px", maxWidth: 950,
          textAlign: "center", fontFamily: "'Helvetica Neue', Arial, sans-serif", fontSize: 68, lineHeight: 1.15,
          fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase",
          textShadow: "0 4px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)",
        }}
      >
        {frase.map((w, i) => {
          const pasado = i < activeInFrase;
          const actual = i === activeInFrase;
          return (
            <span
              key={i}
              style={{
                color: actual ? "#ffffff" : pasado ? "#9a9a9a" : "rgba(255,255,255,0.32)",
                fontWeight: actual ? 900 : 800,
                transform: actual ? "scale(1.06)" : "scale(1)",
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const MotorGuion: React.FC<MotorGuionProps> = ({ guion, voces }) => {
  const framesPorPlano = guion.planos.map((p) => Math.max(1, Math.round(p.duracion * FPS)));
  const inicios: number[] = [];
  let acc = 0;
  for (const f of framesPorPlano) { inicios.push(acc); acc += f; }

  // Palabras globales (tiempo absoluto en segundos) para subtítulos y ducking
  const words = React.useMemo(() => {
    const out: { word: string; start: number; end: number; sentence: string }[] = [];
    voces.forEach((v, i) => {
      const ini = inicios[i] / FPS;
      for (const w of v.words) {
        out.push({ word: w.word, start: ini + w.start, end: ini + w.end, sentence: `${i}-${w.sentence}` });
      }
    });
    return out;
  }, [voces, guion]);

  const spans = React.useMemo(() => {
    const out: [number, number][] = [];
    voces.forEach((v, i) => {
      if (!v.words.length) return;
      const ini = inicios[i] / FPS;
      out.push([ini + v.words[0].start, ini + v.words[v.words.length - 1].end]);
    });
    return out;
  }, [voces, guion]);

  const musicVolume = (f: number) => {
    const t = f / FPS;
    const DUCK = 0.16, FREE = 0.38, T = 0.25;
    let v = FREE;
    for (const [a, b] of spans) {
      if (t >= a && t <= b) v = Math.min(v, DUCK);
      else if (t >= a - T && t < a) v = Math.min(v, DUCK + (FREE - DUCK) * ((t - (a - T)) / T));
      else if (t > b && t <= b + T) v = Math.min(v, DUCK + (FREE - DUCK) * ((t - b) / T));
    }
    return v;
  };

  const musicFile = MUSICA_AUDIO[guion.musica];

  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      {guion.planos.map((shot, i) => {
        const frames = framesPorPlano[i];
        const voz = voces[i];
        return (
          <Sequence key={i} from={inicios[i]} durationInFrames={frames}>
            {shot.vineta ? <Vineta imagen={shot.vineta} frames={frames} /> : <Escena3D shot={shot} frames={frames} />}
            {voz && voz.audio && <Audio src={staticFile(voz.audio)} volume={1} />}
            {(shot.sfx ?? []).map((s, k) => {
              const def = SFX_AUDIO[s.nombre];
              if (!def) throw new Error(`Efecto desconocido en el motor: ${s.nombre}`);
              const from = Math.round((s.en ?? 0) * FPS);
              return (
                <Sequence key={k} from={from} durationInFrames={30}>
                  <Audio src={staticFile(def.file)} volume={s.volumen ?? def.vol} />
                </Sequence>
              );
            })}
          </Sequence>
        );
      })}
      <Subtitulos words={words} />
      {musicFile && <Audio src={staticFile(musicFile)} loop volume={musicVolume} />}
    </AbsoluteFill>
  );
};

export const MOTOR_DEFAULT_PROPS: MotorGuionProps = {
  guion: {
    formato: "reel-carrera-guion/1",
    titulo: "Motor",
    duracion_objetivo: 2,
    voz: "config/voz.json",
    gancho: { que_se_ve: "", que_se_dice: "" },
    musica: "musica_tension",
    planos: [
      {
        duracion: 2,
        escenario: { nombre: "CampoPueblo", hora: "atardecer", publico: false },
        camara: "fijo",
        personajes: [],
        sfx: [],
      },
    ],
    decision: null,
  },
  voces: [],
};
