// Motor de guiones (fase 4): lee un guion JSON (ver guiones/FORMATO.md) y monta el episodio completo:
// escenarios reutilizables + personajes del reparto con animaciones Mixamo de la biblioteca, encuadres
// con nombre definidos en assets/escenarios/encuadres.json (el guion no lleva coordenadas), cámara con
// movimiento (fijo, travelling lateral, acercamiento, seguimiento, giro alrededor), balón interactivo
// (al pie siguiendo la animación o chute a portería), viñetas de cómic generadas del propio 3D,
// subtítulos palabra a palabra con franja oscura, música con ducking y efectos de sonido.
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
import { PersonajeAnimado, PersonajeSentado, PiesPose } from "../escenarios/personajes";
import { Expr, MunecoConfig } from "../variantes/muneco";
import encuadresJson from "../../../assets/escenarios/encuadres.json";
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
  animacion: string;
  expresion?: Expr;
  /** nombre de una mirada del encuadre con nombre (p. ej. "tele" o "campo") */
  mira_a?: string;
};

export type MotorSfx = { nombre: string; en?: number; volumen?: number };

export type MotorVinetaComic = { tipo: "comic"; de_plano: number; en: number; imagen?: string };

export type MotorPlano = {
  duracion: number;
  escenario?: { nombre: string; hora?: "atardecer" | "noche"; publico?: boolean };
  camara?: string;
  camara_parametros?: { distancia?: number; zoom?: number; barrido?: number };
  /** nombre del encuadre con nombre: "<Escenario>.<slot>" (sin coordenadas en el guion) */
  encuadre?: string;
  personajes?: MotorPersonaje[];
  narrador?: string;
  sfx?: MotorSfx[];
  vineta?: MotorVinetaComic | null;
  /** interacción del balón: "pie" (pegado al pie) o "chute" (sale disparado al contacto). Sin valor = sin balón */
  balon?: "pie" | "chute" | null;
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

type Slot = { posicion: Vec3; hasta?: Vec3; yaw?: number; asiento?: number };
type BalonDef = { modo: "pie" | "chute"; desde: string; contacto?: number; vuelo?: number; objetivo?: Vec3 };
type EncuadreDef = {
  descripcion?: string;
  posicion: Vec3;
  objetivo: Vec3;
  fov: number;
  personajes?: Record<string, Slot>;
  miradas?: Record<string, Vec3>;
  balon?: BalonDef;
};
const ENCUADRES = encuadresJson as unknown as Record<string, Record<string, EncuadreDef>>;

export const encuadreDef = (escenario: string, nombre: string): EncuadreDef | null =>
  ENCUADRES[escenario]?.[nombre] ?? null;

const SFX_AUDIO: Record<string, { file: string; vol: number }> = {
  chute: { file: "audio/sfx_chute.wav", vol: 0.55 },
  red: { file: "audio/sfx_red.wav", vol: 0.8 },
  destello: { file: "audio/sfx_destello.wav", vol: 0.35 },
  aplauso: { file: "audio/sfx_aplauso.wav", vol: 0.5 },
  ambiente_tele: { file: "audio/sfx_ambiente_tele.wav", vol: 0.45 },
};

const MUSICA_AUDIO: Record<string, string> = {
  musica_tension: "audio/musica_tension.wav",
};

const smoothstep = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

type P = { posicion: Vec3; hasta?: Vec3; yaw: number; asiento?: number };
const posEnPlano = (p: P, u: number): Vec3 => {
  if (!p.hasta) return p.posicion;
  const k = smoothstep(u);
  return [
    p.posicion[0] + (p.hasta[0] - p.posicion[0]) * k,
    p.posicion[1] + (p.hasta[1] - p.posicion[1]) * k,
    p.posicion[2] + (p.hasta[2] - p.posicion[2]) * k,
  ];
};

const yawHacia = (desde: Vec3, hacia: Vec3) => Math.atan2(-(hacia[0] - desde[0]), -(hacia[2] - desde[2]));

type Resuelto = {
  nombre: string; animacion: string; expresion?: Expr;
  posicion: Vec3; hasta?: Vec3; yaw: number; asiento?: number;
};

const resolverPersonajes = (shot: MotorPlano, enc: EncuadreDef): Resuelto[] =>
  (shot.personajes ?? []).map((c) => {
    const slot = enc.personajes?.[c.nombre];
    if (!slot) throw new Error(`Encuadre ${shot.encuadre}: no hay posición para '${c.nombre}'`);
    let yaw = slot.yaw ?? 0;
    if (c.mira_a) {
      // mirada: nombre del encuadre ("campo", "tele", "grada"), "camara" o el nombre de otro personaje del plano
      let obj: Vec3 | undefined = enc.miradas?.[c.mira_a];
      if (!obj && c.mira_a === "camara") obj = enc.posicion;
      if (!obj) {
        const otro = (shot.personajes ?? []).find((o) => o.nombre !== c.nombre && o.nombre === c.mira_a);
        if (otro) obj = enc.personajes?.[otro.nombre]?.posicion;
      }
      if (!obj) throw new Error(`Encuadre ${shot.encuadre}: mirada desconocida '${c.mira_a}'`);
      yaw = yawHacia(slot.posicion, obj);
    }
    return {
      nombre: c.nombre, animacion: c.animacion, expresion: c.expresion,
      posicion: slot.posicion, hasta: slot.hasta, yaw, asiento: slot.asiento,
    };
  });

// ---- registro de pies por fotograma (para anclar el balón al pie) ----
const POSE: { actual: Record<string, PiesPose>; muestras: Record<string, Record<number, PiesPose>> } = {
  actual: {},
  muestras: {},
};

const rotarY = (v: THREE.Vector3, yaw: number) =>
  new THREE.Vector3(v.x * Math.cos(yaw) + v.z * Math.sin(yaw), v.y, -v.x * Math.sin(yaw) + v.z * Math.cos(yaw));

const pieMundo = (local: THREE.Vector3, yaw: number, pos: Vec3, out: THREE.Vector3) => {
  const r = rotarY(local, yaw);
  return out.set(r.x + pos[0], r.y + pos[1], r.z + pos[2]);
};

const pieAdelantado = (pies: PiesPose, pos: Vec3, yaw: number) => {
  const fwd = new THREE.Vector2(-Math.sin(yaw), -Math.cos(yaw));
  const proj = (l: THREE.Vector3) => {
    const w = pieMundo(l, yaw, pos, new THREE.Vector3());
    return (w.x - pos[0]) * fwd.x + (w.z - pos[2]) * fwd.y;
  };
  return proj(pies.right) >= proj(pies.left) ? pies.right : pies.left;
};

const redChute = (enc: EncuadreDef, frame: number) => {
  const b = enc.balon;
  if (!b || b.modo !== "chute") return 0;
  const contactFrame = Math.round((b.contacto ?? 0.467) * FPS);
  const vueloF = Math.round((b.vuelo ?? 1.1) * FPS);
  const t2 = (frame - contactFrame - vueloF) / FPS;
  if (t2 < 0) return 0;
  return 0.34 * (1 - Math.exp(-t2 / 0.035)) * Math.exp(-t2 / 0.2) * Math.cos((2 * Math.PI * t2) / 0.19);
};

const Camara: React.FC<{
  shot: MotorPlano; u: number; enc: EncuadreDef; personajes: Resuelto[];
}> = ({ shot, u, enc, personajes }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const pos = new THREE.Vector3(...enc.posicion);
  const aim = new THREE.Vector3(...enc.objetivo);
  const p = shot.camara_parametros ?? {};
  let fov = enc.fov;

  if (shot.camara === "travelling lateral") {
    const dir = aim.clone().sub(pos).normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const off = right.multiplyScalar((p.distancia ?? 2.5) * (u - 0.5));
    pos.add(off);
    aim.add(off);
  } else if (shot.camara === "acercamiento") {
    const z = Math.max(1.05, p.zoom ?? 1.4);
    const k = 1 / z;
    const f = 1 - (1 - k) * u;
    pos.sub(aim).multiplyScalar(f).add(aim);
    // el acercamiento también cierra el fov para que se note claramente
    fov = enc.fov * (1 - 0.14 * u);
  } else if (shot.camara === "giro alrededor") {
    const dx = pos.x - aim.x, dz = pos.z - aim.z;
    const r = Math.hypot(dx, dz);
    const a0 = Math.atan2(dx, dz);
    const a = a0 + (p.barrido ?? 0.7) * (u - 0.5);
    pos.set(aim.x + r * Math.sin(a), pos.y, aim.z + r * Math.cos(a));
  } else if (shot.camara === "seguimiento") {
    // sigue al primer personaje: la cámara mantiene su desplazamiento respecto a él y apunta a su torso
    const first = personajes[0];
    if (first) {
      const cur = posEnPlano(first, u);
      const offX = enc.posicion[0] - first.posicion[0];
      const offZ = enc.posicion[2] - first.posicion[2];
      pos.set(cur[0] + offX, enc.posicion[1], cur[2] + offZ);
      aim.set(cur[0], cur[1] + 1.0, cur[2]);
    }
  }
  // "fijo": sin cambios

  cam.fov = fov;
  cam.near = 0.05;
  cam.far = 700;
  cam.position.copy(pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(aim);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  return null;
};

const Balon: React.FC<{ pos: Vec3; rot: Vec3 }> = ({ pos, rot }) => (
  <group position={pos} rotation={rot}>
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

/** Un único balón por plano, solo si el guion define interacción. Se renderiza después de los personajes. */
const PelotaMotor: React.FC<{ shot: MotorPlano; enc: EncuadreDef; personajes: Resuelto[]; frame: number; frames: number; u: number }> =
  ({ shot, enc, personajes, frame, frames, u }) => {
    if (!shot.balon) return null;
    const cfg = enc.balon;
    if (!cfg || cfg.modo !== shot.balon) return null;
    const p = personajes.find((c) => c.nombre === cfg.desde);
    if (!p) return null;
    const pies = POSE.actual[p.nombre];
    if (!pies) return null;
    const pos = posEnPlano(p, u);
    const yaw = p.yaw;
    const fwdX = -Math.sin(yaw), fwdZ = -Math.cos(yaw);

    if (cfg.modo === "pie") {
      const lead = pieAdelantado(pies, pos, yaw);
      const w = pieMundo(lead, yaw, pos, new THREE.Vector3());
      const bx = w.x + fwdX * 0.2, bz = w.z + fwdZ * 0.2;
      return <Balon pos={[bx, 0.11, bz]} rot={[frame * 0.1, 0, -(frame * 0.42)]} />;
    }

    // chute: punto de golpeo calculado con la pose del fotograma de contacto (determinista por fotograma)
    const contacto = cfg.contacto ?? 0.467;
    const vuelo = cfg.vuelo ?? 1.1;
    const E = cfg.objetivo ?? [20.02, 1.88, 1.5];
    const contactFrame = Math.max(0, Math.round(contacto * FPS));
    const muestra = POSE.muestras[p.nombre]?.[contactFrame];
    if (!muestra) return null;
    const uContacto = frames > 1 ? smoothstep(contactFrame / (frames - 1)) : 1;
    const posContacto = posEnPlano(p, uContacto);
    const lead = pieAdelantado(muestra, posContacto, yaw);
    const wc = pieMundo(lead, yaw, posContacto, new THREE.Vector3());
    const K: Vec3 = [wc.x + fwdX * 0.17, 0.11, wc.z + fwdZ * 0.17];

    if (frame <= contactFrame) return <Balon pos={K} rot={[0, 0, 0]} />;
    const T = Math.max(0.1, vuelo);
    const t = (frame - contactFrame) / FPS;
    if (t < T) {
      const uu = t / T;
      const x = K[0] + (E[0] - K[0]) * uu;
      const z = K[2] + (E[2] - K[2]) * uu;
      const vy0 = (E[1] - 0.11 + 0.5 * 9.8 * T * T) / T;
      const y = Math.max(0.11, 0.11 + vy0 * t - 4.9 * t * t);
      return <Balon pos={[x, y, z]} rot={[0, 0, -t * 16]} />;
    }
    const t2 = t - T;
    const s = 1 - Math.exp(-t2 / 0.09);
    const x = E[0] + 0.42 * s;
    const z = E[2] + 0.08 * s;
    const y = Math.max(0.11, E[1] * Math.exp(-t2 / 0.26) + 0.05 * Math.abs(Math.sin(t2 * 13)) * Math.exp(-t2 / 0.3));
    return <Balon pos={[x, y, z]} rot={[0, 0, -T * 16 - t2 * 4]} />;
  };

const Escena3D: React.FC<{ shot: MotorPlano; frames: number; frameOverride?: number }> = ({ shot, frames, frameOverride }) => {
  const cf = useCurrentFrame();
  const frame = frameOverride ?? cf;
  const frameClamp = Math.max(0, Math.min(frames - 1, frame));
  const u = frames > 1 ? smoothstep(frameClamp / (frames - 1)) : 1;
  const escNom = shot.escenario?.nombre;
  const Esc = escNom ? ESCENAS[escNom] : null;
  if (!escNom || !Esc) throw new Error(`Escenario desconocido en el motor: ${escNom}`);
  if (!shot.encuadre) throw new Error("Plano sin encuadre con nombre");
  const [escBase, encNombre] = shot.encuadre.split(".");
  if (escBase !== escNom) throw new Error(`El encuadre ${shot.encuadre} no pertenece al escenario ${escNom}`);
  const enc = encuadreDef(escNom, encNombre);
  if (!enc) throw new Error(`Encuadre desconocido en el motor: ${shot.encuadre}`);
  const [, setListos] = React.useState(0);
  const onListo = React.useCallback(() => setListos((v) => v + 1), []);
  const personajes = resolverPersonajes(shot, enc);
  POSE.actual = {};
  POSE.muestras = {};

  // fotograma de contacto (para muestrear la pose del pie que golpea al balón)
  let framesMuestra: number[] | undefined;
  let muestraPara: string | undefined;
  if (shot.balon && enc.balon?.modo === shot.balon) {
    muestraPara = enc.balon.desde;
    if (shot.balon === "chute") {
      framesMuestra = [Math.max(0, Math.round((enc.balon.contacto ?? 0.467) * FPS))];
    }
  }
  const red = shot.balon === "chute" ? redChute(enc, frameClamp) : 0;

  return (
    <ThreeCanvas width={W} height={H} camera={{ fov: enc.fov, near: 0.05, far: 700, position: enc.posicion }} gl={GL}>
      {escNom === "CampoPueblo" && <CampoPueblo hora={shot.escenario?.hora} publico={shot.escenario?.publico} mostrarBalon={false} red={red} />}
      {escNom === "GradaPueblo" && <GradaPueblo hora={shot.escenario?.hora} publico={shot.escenario?.publico} mostrarBalon={false} red={red} />}
      {escNom === "CasaFamiliar" && <CasaFamiliar hora={shot.escenario?.hora} publico={shot.escenario?.publico} />}
      {escNom === "Vestuario" && <Vestuario hora={shot.escenario?.hora} publico={shot.escenario?.publico} mostrarBalon={false} />}
      {escNom === "EstadioGrande" && <EstadioGrande hora={shot.escenario?.hora} publico={shot.escenario?.publico} />}
      <Camara shot={shot} u={u} enc={enc} personajes={personajes} />
      {personajes.map((p, i) => {
        const cfg = REPARTO[p.nombre];
        if (!cfg) throw new Error(`Personaje desconocido en el motor: ${p.nombre}`);
        const pos = posEnPlano(p, u);
        const conPies = p.nombre === muestraPara;
        const onPies = conPies
          ? (f: number, pies: PiesPose) => {
              if (f === frameClamp) POSE.actual[p.nombre] = pies;
              else (POSE.muestras[p.nombre] ||= {})[f] = pies;
            }
          : undefined;
        if (SENTADO.has(p.animacion)) {
          return (
            <PersonajeSentado key={i} cfg={cfg} clip={p.animacion as any} expr={p.expresion}
              position={pos} yaw={p.yaw} seatTop={p.asiento ?? 0.42} frame={frameClamp} />
          );
        }
        return (
          <PersonajeAnimado key={i} cfg={cfg} clip={p.animacion} expr={p.expresion}
            position={pos} yaw={p.yaw} frame={frameClamp} onPies={onPies} framesMuestra={framesMuestra} onListo={onListo} />
        );
      })}
      <PelotaMotor shot={shot} enc={enc} personajes={personajes} frame={frameClamp} frames={frames} u={u} />
    </ThreeCanvas>
  );
};

const ESCENAS: Record<string, React.FC<{ hora?: "atardecer" | "noche"; publico?: boolean }>> = {
  CampoPueblo,
  GradaPueblo,
  CasaFamiliar,
  Vestuario,
  EstadioGrande,
};

const Vineta: React.FC<{ imagen: string; frames: number }> = ({ imagen, frames }) => {
  const frame = useCurrentFrame();
  const u = frames > 1 ? frame / (frames - 1) : 0;
  const scale = 1.04 + 0.09 * u;
  const tx = (u - 0.5) * 14;
  const flash = frame <= 1 || frame >= frames - 2;
  if (!imagen) throw new Error("Viñeta sin imagen generada: el motor debe crear la viñeta de cómic antes de renderizar");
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
  const sid = words[active].sentence;
  const frase = words.filter((w) => w.sentence === sid);
  // Ocultar en cuanto termina esta frase (no arrastrarla sobre planos mudos ni el plano siguiente)
  if (t > frase[frase.length - 1].end + 0.25) return null;
  const activeInFrase = frase.findIndex((w) => w === words[active]);
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 120, paddingLeft: 36, paddingRight: 36 }}>
      <div
        style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 16px", maxWidth: 960,
          textAlign: "center", fontFamily: "'Helvetica Neue', Arial, sans-serif", fontSize: 66, lineHeight: 1.16,
          fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase",
          padding: "16px 30px 18px", borderRadius: 22,
          backgroundColor: "rgba(10, 8, 16, 0.66)",
          border: "2px solid rgba(255,255,255,0.10)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          textShadow: "0 4px 14px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.95)",
          WebkitTextStroke: "1.5px rgba(0,0,0,0.55)",
        }}
      >
        {frase.map((w, i) => {
          const pasado = i < activeInFrase;
          const actual = i === activeInFrase;
          return (
            <span
              key={i}
              style={{
                color: actual ? "#ffffff" : pasado ? "#b9b9b9" : "rgba(255,255,255,0.42)",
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

/** Cuadro estático de un plano 3D (para generar las viñetas de cómic del propio 3D actual). */
export const MotorGuionCuadro: React.FC<{ guion: MotorGuion; plano: number; tiempo: number }> = ({ guion, plano, tiempo }) => {
  const shot = guion.planos[plano - 1];
  if (!shot || shot.vineta) throw new Error(`MotorGuionCuadro: el plano ${plano} no es un plano 3D`);
  const frames = Math.max(1, Math.round(shot.duracion * FPS));
  const frame = Math.max(0, Math.min(frames - 1, Math.round(tiempo * FPS)));
  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      <Escena3D shot={shot} frames={frames} frameOverride={frame} />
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
        const esVineta = shot.vineta != null;
        return (
          <Sequence key={i} from={inicios[i]} durationInFrames={frames}>
            {esVineta ? <Vineta imagen={shot.vineta?.imagen ?? ""} frames={frames} /> : <Escena3D shot={shot} frames={frames} />}
            {voz && voz.audio && <Audio src={staticFile(voz.audio)} volume={1} />}
            {(shot.sfx ?? []).map((s, k) => {
              const def = SFX_AUDIO[s.nombre];
              if (!def) throw new Error(`Efecto desconocido en el motor: ${s.nombre}`);
              const from = Math.round((s.en ?? 0) * FPS);
              return (
                <Sequence key={k} from={from} durationInFrames={90}>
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
        encuadre: "CampoPueblo.carrera_lateral",
        personajes: [{ nombre: "tu", animacion: "correr_2_alta_calidad", expresion: "concentrado" }],
        sfx: [],
      },
    ],
    decision: null,
  },
  voces: [],
};
