// Motor de guiones (fase 4): lee un guion JSON (ver guiones/FORMATO.md) y monta el episodio completo:
// escenarios reutilizables + personajes del reparto con animaciones Mixamo de la biblioteca, encuadres
// con nombre definidos en assets/escenarios/encuadres.json (el guion no lleva coordenadas), cámara con
// movimiento (fijo, travelling lateral, acercamiento, seguimiento, giro alrededor), balón interactivo
// (al pie siguiendo la animación o chute a portería), viñetas de cómic generadas del propio 3D,
// subtítulos palabra a palabra con franja oscura, música con ducking y efectos de sonido.
// La voz se genera antes con scripts/generar_voz.py (lo hace scripts/motor_guion.py).
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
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
const SANS = "'Helvetica Neue', Arial, sans-serif";
const SANS_BLACK = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
const FUENTE_SERIF = "Instrument Serif";

// Fuente serif cursiva (OFL, public/fonts/InstrumentSerif-Italic.ttf) para la palabra clave de los subtítulos
if (typeof document !== "undefined") {
  try {
    const handle = delayRender("Cargando fuente Instrument Serif");
    const face = new FontFace(FUENTE_SERIF, `url(${staticFile("fonts/InstrumentSerif-Italic.ttf")}) format("truetype")`, {
      style: "italic", weight: "400",
    });
    face.load()
      .then((f) => { document.fonts.add(f); continueRender(handle); })
      .catch(() => continueRender(handle));
  } catch {
    // sin FontFace se usa Georgia como respaldo
  }
}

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
  /** palabra clave para el subtítulo animado (si falta, el motor elige la más importante de cada frase) */
  palabra_clave?: string;
  palabras_clave?: string[];
};

export type MotorDecision = {
  A: string;
  B: string;
  duracion?: number; // 3-4 s (por defecto 3.5)
  riesgo?: { A?: number; B?: number };
  efectos?: { A?: Record<string, number>; B?: Record<string, number> };
  miniatura_A?: { de_plano: number; en: number };
  miniatura_B?: { de_plano: number; en: number };
  /** rutas (relativas a public/) de las miniaturas generadas por scripts/motor_guion.py */
  imagen_A?: string;
  imagen_B?: string;
};

export type MotorRuleta = {
  titulo?: string;
  opciones: { texto: string; probabilidad: number }[];
  resultado: string;
  duracion?: number;
  narrador?: string;
};

export type MotorGuion = {
  formato?: string;
  titulo: string;
  episodio?: number;
  duracion_objetivo: number;
  voz: string;
  gancho: { que_se_ve: string; que_se_dice: string };
  musica: string;
  resultado_anterior?: string | null;
  ruleta?: MotorRuleta | null;
  planos: MotorPlano[];
  decision?: MotorDecision | null;
};

export type VozPalabra = { word: string; start: number; end: number; sentence: number };

export type VozPlano = {
  audio: string; // ruta relativa a public/
  words: VozPalabra[];
};

export type MotorIntro = { texto: string; duracion: number; audio: string; words: VozPalabra[] };
export type MotorRuletaProp = MotorRuleta & { duracion: number; audio?: string; words?: VozPalabra[] };

export type MotorGuionProps = {
  guion: MotorGuion;
  voces: VozPlano[];
  intro?: MotorIntro | null;
  ruleta?: MotorRuletaProp | null;
};

/** Duración total del episodio: resumen inicial + ruleta + planos + pantalla A/B. */
export const duracionTotalFrames = (props: MotorGuionProps): number => {
  const introF = props.intro ? Math.max(1, Math.round(props.intro.duracion * FPS)) : 0;
  const rulF = props.ruleta ? Math.max(1, Math.round((props.ruleta.duracion ?? 3) * FPS)) : 0;
  const planF = props.guion.planos.reduce((a, p) => a + Math.max(1, Math.round(p.duracion * FPS)), 0);
  const dec = props.guion.decision;
  const decF = dec ? Math.max(1, Math.round((dec.duracion ?? 3.5) * FPS)) : 0;
  return Math.max(1, introF + rulF + planF + decF);
};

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

type PalabraGlobal = { word: string; start: number; end: number; sentence: string; clave: boolean };

const STOPWORDS = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "a", "en", "y", "e", "o", "u",
  "que", "por", "para", "con", "sin", "se", "su", "sus", "tu", "tus", "mi", "mis", "es", "son", "fue", "ha",
  "han", "lo", "le", "les", "me", "te", "nos", "no", "si", "mas", "pero", "como", "ya", "muy", "esto", "esta",
  "este", "eso", "esa", "ese", "hay", "van", "va", "todo", "toda", "tambien", "aqui", "alli", "ahora",
]);

const normalizar = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]/g, "");

/** Marca la palabra clave de cada frase: la indicada en el guion (palabra_clave/palabras_clave) o,
 *  si no la hay, la más importante (la más larga que no sea una palabra vacía; a igual longitud, la última). */
const marcarClaves = (palabras: VozPalabra[], marcas: string[], prefijo: string): PalabraGlobal[] => {
  const normMarcas = marcas.map(normalizar).filter(Boolean);
  const grupos = new Map<number, VozPalabra[]>();
  palabras.forEach((w) => {
    const g = grupos.get(w.sentence) ?? [];
    g.push(w);
    grupos.set(w.sentence, g);
  });
  const claves = new Set<number>();
  for (const [, g] of grupos) {
    let idx = -1;
    for (const m of normMarcas) {
      idx = g.findIndex((w) => normalizar(w.word) === m);
      if (idx >= 0) break;
    }
    if (idx < 0) {
      let mejor = -1, mejorScore = -1;
      g.forEach((w, i) => {
        const n = normalizar(w.word);
        if (!n || STOPWORDS.has(n) || n.length < 3) return;
        if (n.length >= mejorScore) { mejorScore = n.length; mejor = i; }
      });
      if (mejor < 0) g.forEach((w, i) => { const n = normalizar(w.word); if (n.length >= mejorScore) { mejorScore = n.length; mejor = i; } });
      idx = mejor;
    }
    if (idx >= 0) claves.add(palabras.indexOf(g[idx]));
  }
  return palabras.map((w, k) => ({ ...w, sentence: `${prefijo}-${w.sentence}`, clave: claves.has(k) }));
};

const Subtitulos: React.FC<{ words: PalabraGlobal[] }> = ({ words }) => {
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
  // pequeña animación de entrada de la palabra clave al aparecer la frase
  const desdeInicioFrase = frame - frase[0].start * FPS;
  const popClave = spring({ frame: desdeInicioFrase, fps: FPS, config: { damping: 9, stiffness: 190, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 120, paddingLeft: 36, paddingRight: 36 }}>
      <div
        style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", gap: "0 15px", maxWidth: 960,
          textAlign: "center", fontFamily: SANS, fontSize: 56, lineHeight: 1.12,
          fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase",
          padding: "14px 30px 16px", borderRadius: 24,
          backgroundColor: "rgba(10, 8, 16, 0.68)",
          border: "2px solid rgba(255,255,255,0.10)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          textShadow: "0 4px 14px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.95)",
          WebkitTextStroke: "1.5px rgba(0,0,0,0.55)",
        }}
      >
        {frase.map((w, i) => {
          const pasado = i < activeInFrase;
          const actual = i === activeInFrase;
          if (w.clave) {
            const limpia = w.word.replace(/[.,!?;:…]+$/g, "") || w.word;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 90,
                  lineHeight: 0.9, textTransform: "none", letterSpacing: 0, WebkitTextStroke: "0",
                  color: actual ? "#ffe08a" : pasado ? "#ffd166" : "rgba(255,224,138,0.78)",
                  transform: `scale(${(0.5 + 0.5 * popClave) * (actual ? 1.07 : 1)}) rotate(${(1 - popClave) * -12}deg)`,
                  transformOrigin: "50% 75%",
                  textShadow: "0 6px 18px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.95)",
                  padding: "0 5px 0 3px", marginTop: -6,
                }}
              >
                {limpia}
              </span>
            );
          }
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

/** Etiqueta discreta de serie en la esquina superior: "MODO CARRERA · EP. N". */
const EtiquetaSerie: React.FC<{ episodio: number }> = ({ episodio }) => (
  <div
    style={{
      position: "absolute", top: 42, left: 34, zIndex: 60, display: "flex", alignItems: "center", gap: 11,
      padding: "10px 20px 10px 15px", borderRadius: 999, backgroundColor: "rgba(10,8,16,0.60)",
      border: "1.5px solid rgba(255,255,255,0.18)", fontFamily: SANS, color: "rgba(255,255,255,0.88)",
      fontSize: 24, fontWeight: 700, letterSpacing: 2.4, textTransform: "uppercase",
      textShadow: "0 2px 8px rgba(0,0,0,0.7)", whiteSpace: "nowrap",
    }}
  >
    <span style={{ width: 11, height: 11, borderRadius: 99, backgroundColor: "#ffd166", boxShadow: "0 0 12px rgba(255,209,102,0.85)" }} />
    MODO CARRERA · EP. {episodio}
  </div>
);

/** Resumen inicial (1-1,5 s): texto grande con la voz del narrador. */
const Intro: React.FC<{ intro: MotorIntro; frames: number }> = ({ intro, frames }) => {
  const frame = useCurrentFrame();
  const u = frame / Math.max(1, frames - 1);
  const ent = spring({ frame, fps: FPS, config: { damping: 11, stiffness: 170, mass: 0.7 } });
  // sin desvanecer del todo: el corte al primer plano lo hace la secuencia
  const salida = interpolate(frame, [frames - 3, frames - 1], [1, 0.82], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const texto = intro.texto;
  const fs = texto.length <= 22 ? 112 : texto.length <= 36 ? 90 : 72;
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(160deg, #24153a 0%, #40216a 48%, #1c1230 100%)",
        overflow: "hidden", alignItems: "center", justifyContent: "center", padding: 70,
      }}
    >
      <div style={{
        position: "absolute", width: 1250, height: 1250, borderRadius: "50%",
        left: -260 + u * 260, top: -320 + Math.sin(u * Math.PI) * 120,
        background: "radial-gradient(circle, rgba(255,196,84,0.24) 0%, rgba(255,196,84,0) 62%)",
      }} />
      <div style={{
        position: "absolute", width: 950, height: 950, borderRadius: "50%",
        right: -300 - u * 100, bottom: -280 + u * 180,
        background: "radial-gradient(circle, rgba(128,96,255,0.24) 0%, rgba(128,96,255,0) 65%)",
      }} />
      <div style={{ zIndex: 2, textAlign: "center", maxWidth: 960, opacity: salida, transform: `scale(${0.86 + 0.14 * ent}) translateY(${(1 - ent) * 40}px)` }}>
        <div style={{ fontFamily: SANS, fontSize: 31, fontWeight: 800, letterSpacing: 7, color: "#ffd166", textTransform: "uppercase", marginBottom: 26 }}>
          Resultado anterior
        </div>
        <div style={{
          fontFamily: SANS_BLACK, fontSize: fs, lineHeight: 1.05, fontWeight: 900, color: "#ffffff",
          textShadow: "0 10px 34px rgba(0,0,0,0.65)", textTransform: "uppercase", letterSpacing: -0.5,
        }}>
          {texto}
        </div>
        <div style={{ margin: "44px auto 0", height: 10, width: 540, borderRadius: 99, background: "rgba(255,255,255,0.14)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(1, u * 1.04) * 100}%`, background: "linear-gradient(90deg, #ffd166, #ff8a3d)" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PALETA_RULETA = ["#22c55e", "#ef4444", "#3b82f6", "#a855f7"];

/** Ruleta determinista: gira y se para en la opción marcada por "ruleta.resultado" del guion. */
const Ruleta: React.FC<{ ruleta: MotorRuletaProp; frames: number }> = ({ ruleta, frames }) => {
  const frame = useCurrentFrame();
  const opciones = ruleta.opciones;
  let acc = 0;
  const wedges = opciones.map((o, i) => {
    const a0 = acc * 3.6;
    acc += o.probabilidad;
    const a1 = acc * 3.6;
    return { texto: o.texto, prob: o.probabilidad, a0, a1, mid: (a0 + a1) / 2, color: PALETA_RULETA[i % PALETA_RULETA.length] };
  });
  const ganadora = wedges.find((w) => w.texto === ruleta.resultado) ?? wedges[0];
  const TURNOS = 5;
  // la ruleta gira en sentido horario; la aguja está arriba (0°): el centro de la ganadora debe quedar arriba
  const objetivoRot = TURNOS * 360 + ((360 - (ganadora.mid % 360)) % 360);
  const spinEnd = Math.max(1, Math.round(frames * 0.72));
  const p = Math.max(0, Math.min(1, frame / spinEnd));
  const ease = 1 - Math.pow(1 - p, 3.2);
  let rot = ease * objetivoRot;
  if (frame > spinEnd) {
    const f2 = frame - spinEnd;
    rot += 3.4 * Math.sin(f2 * 0.55) * Math.exp(-f2 / 7);
  }
  const parada = frame >= spinEnd;
  const pop = spring({ frame: frame - spinEnd, fps: FPS, config: { damping: 10, stiffness: 170, mass: 0.7 } });
  const entrada = spring({ frame, fps: FPS, config: { damping: 14, stiffness: 140, mass: 0.9 } });
  const u = frame / Math.max(1, frames - 1);
  const R = 370, cx = 500, cy = 500;
  const pt = (ang: number, r: number): [number, number] => {
    const a = ((ang - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const fsOp = opciones.length <= 2 ? 50 : opciones.length === 3 ? 42 : 34;
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(165deg, #150e20 0%, #2c1748 50%, #120b18 100%)",
        overflow: "hidden", alignItems: "center", paddingTop: 250,
      }}
    >
      <div style={{
        position: "absolute", width: 1200, height: 1200, borderRadius: "50%",
        left: -250 + u * 200, top: -350 + u * 150,
        background: "radial-gradient(circle, rgba(255,196,84,0.22) 0%, rgba(255,196,84,0) 62%)",
      }} />
      <div style={{
        position: "absolute", width: 900, height: 900, borderRadius: "50%",
        right: -280 - u * 120, bottom: -280 + u * 200,
        background: "radial-gradient(circle, rgba(128,96,255,0.24) 0%, rgba(128,96,255,0) 65%)",
      }} />
      <div style={{ zIndex: 2, textAlign: "center", transform: `scale(${0.88 + 0.12 * entrada})`, opacity: Math.min(1, entrada * 1.5) }}>
        <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, letterSpacing: 6, color: "#ffd166", textTransform: "uppercase", marginBottom: 12 }}>
          La ruleta decide
        </div>
        <div style={{
          fontFamily: SANS_BLACK, fontSize: 60, fontWeight: 900, color: "#fff", textTransform: "uppercase",
          lineHeight: 1.05, maxWidth: 920, textShadow: "0 6px 24px rgba(0,0,0,0.6)",
        }}>
          {ruleta.titulo ?? "¿Qué pasa?"}
        </div>
      </div>
      <div style={{ position: "relative", width: 820, height: 820, marginTop: 26, zIndex: 2 }}>
        <svg viewBox="0 0 1000 1000" width={820} height={820}
          style={{ transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 24px 50px rgba(0,0,0,0.55))" }}>
          {wedges.map((w, i) => {
            const [x0, y0] = pt(w.a0, R);
            const [x1, y1] = pt(w.a1, R);
            const large = w.a1 - w.a0 > 180 ? 1 : 0;
            const gana = parada && w.texto === ruleta.resultado;
            return (
              <g key={i}>
                <path
                  d={`M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`}
                  fill={w.color} stroke={gana ? "#ffffff" : "rgba(10,8,16,0.55)"} strokeWidth={gana ? 10 : 6}
                />
                <g transform={`rotate(${w.mid} ${cx} ${cy})`}>
                  <text x={cx} y={cy - R * 0.6} textAnchor="middle" style={{ fontFamily: SANS, fontWeight: 900, fontSize: fsOp }} fill="#ffffff">
                    {w.texto}
                  </text>
                  <text x={cx} y={cy - R * 0.6 + fsOp * 0.95} textAnchor="middle" style={{ fontFamily: SANS, fontWeight: 800, fontSize: fsOp * 0.72 }} fill="rgba(255,255,255,0.9)">
                    {Math.round(w.prob)} %
                  </text>
                </g>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r={104} fill="#140d1e" stroke="#ffd166" strokeWidth={10} />
          <text x={cx} y={cy + 12} textAnchor="middle" style={{ fontFamily: SANS, fontWeight: 900, fontSize: 34, letterSpacing: 4 }} fill="#ffd166">
            RULETA
          </text>
        </svg>
        <svg viewBox="0 0 1000 1000" width={820} height={820} style={{ position: "absolute", left: 0, top: 0 }}>
          <polygon points="500,70 450,204 550,204" fill="#ffd166" stroke="#140d1e" strokeWidth={10} strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ marginTop: 22, height: 130, zIndex: 2, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {parada && (
          <div style={{
            transform: `scale(${pop})`, opacity: Math.min(1, (frame - spinEnd) / 4 + 0.2),
            fontFamily: SANS_BLACK, fontWeight: 900, fontSize: 72, color: "#fff", padding: "16px 50px", borderRadius: 999,
            background: "rgba(10,8,16,0.74)", border: `5px solid ${ganadora.color}`, boxShadow: `0 0 44px ${ganadora.color}88`,
            textTransform: "uppercase", letterSpacing: 1, whiteSpace: "nowrap",
          }}>
            {ganadora.texto}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Pantalla A/B final: dos tarjetas apiladas con miniatura 3D, letra en círculo (A verde, B rojo) y CTA. */
const Decision: React.FC<{ decision: MotorDecision; frames: number }> = ({ decision, frames }) => {
  const frame = useCurrentFrame();
  const u = frame / Math.max(1, frames - 1);
  const head = spring({ frame: frame + 4, fps: FPS, config: { damping: 14, stiffness: 160, mass: 0.8 } });
  const ctaIn = spring({ frame: frame - 30, fps: FPS, config: { damping: 9, stiffness: 190, mass: 0.6 } });
  const ctaPulso = 1 + 0.045 * Math.sin(Math.max(0, frame - 30) * 0.24);
  if (!decision.imagen_A || !decision.imagen_B) {
    throw new Error("Decisión sin miniaturas generadas: el motor debe crear miniatura_A/B antes de renderizar");
  }
  const tarjetas = [
    { letra: "A", texto: decision.A, imagen: decision.imagen_A, color: "#22c55e", glow: "34,197,94", desde: -130, delay: 0 },
    { letra: "B", texto: decision.B, imagen: decision.imagen_B, color: "#ef4444", glow: "239,68,68", desde: 130, delay: 9 },
  ];
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(170deg, #22143a 0%, #3a1e63 52%, #1c1230 100%)",
        overflow: "hidden", alignItems: "center", paddingTop: 130,
      }}
    >
      <div style={{
        position: "absolute", width: 1300, height: 1300, borderRadius: "50%",
        left: -300 + u * 420, top: -420 + Math.sin(u * Math.PI) * 120,
        background: "radial-gradient(circle, rgba(255,196,84,0.30) 0%, rgba(255,196,84,0) 62%)",
      }} />
      <div style={{
        position: "absolute", width: 1100, height: 1100, borderRadius: "50%",
        right: -320 - u * 120, bottom: -360 + u * 320,
        background: "radial-gradient(circle, rgba(150,118,255,0.32) 0%, rgba(150,118,255,0) 65%)",
      }} />
      <div style={{ zIndex: 2, textAlign: "center", opacity: Math.min(1, 0.55 + head * 0.45), transform: `translateY(${(1 - head) * 30}px)` }}>
        <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, letterSpacing: 7, color: "#ffd166", textTransform: "uppercase", marginBottom: 8 }}>
          Decisión final
        </div>
        <div style={{ fontFamily: SANS_BLACK, fontSize: 78, fontWeight: 900, color: "#fff", textTransform: "uppercase", lineHeight: 1, letterSpacing: 0.5 }}>
          ¿Qué eliges?
        </div>
      </div>
      <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 32, zIndex: 2 }}>
        {tarjetas.map((t) => {
          const s = spring({ frame: frame - t.delay, fps: FPS, config: { damping: 14, stiffness: 150, mass: 0.8 } });
          const flota = frame > t.delay + 10 ? Math.sin((frame - t.delay) * 0.085) * 6 : 0;
          const fs = t.texto.length > 26 ? 40 : t.texto.length > 18 ? 46 : 52;
          return (
            <div
              key={t.letra}
              style={{
                width: 950, height: 560, display: "flex", borderRadius: 40, overflow: "hidden",
                background: "linear-gradient(135deg, #261c36 0%, #16101f 100%)",
                border: `5px solid ${t.color}`,
                boxShadow: `0 18px 50px rgba(0,0,0,0.55), 0 0 46px rgba(${t.glow},0.35)`,
                transform: `translateX(${(1 - s) * t.desde}px) translateY(${flota}px) scale(${0.86 + 0.14 * s})`,
                opacity: Math.min(1, s * 1.7),
              }}
            >
              <div style={{ width: 372, height: 560, padding: 24, boxSizing: "border-box", flexShrink: 0 }}>
                <div style={{ width: "100%", height: "100%", borderRadius: 26, overflow: "hidden", position: "relative", background: "#000" }}>
                  <Img
                    src={staticFile(t.imagen)}
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 36%", transform: `scale(${1.06 + 0.12 * u})` }}
                  />
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
                </div>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, padding: "20px 34px 20px 6px" }}>
                <div style={{
                  width: 162, height: 162, borderRadius: 999, background: t.color, display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: SANS_BLACK, fontWeight: 900, fontSize: 114, color: "#fff", lineHeight: 1, paddingBottom: 10,
                  border: "5px solid rgba(255,255,255,0.92)", boxShadow: `0 12px 34px rgba(${t.glow},0.5)`,
                }}>
                  {t.letra}
                </div>
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: fs, color: "#fff", textAlign: "center", lineHeight: 1.14, letterSpacing: 0.3 }}>
                  {t.texto}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 40, zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{
          position: "relative", overflow: "hidden",
          transform: `scale(${(0.6 + 0.4 * ctaIn) * ctaPulso})`, opacity: Math.min(1, ctaIn * 1.5),
          fontFamily: SANS_BLACK, fontWeight: 900, fontSize: 68, color: "#140d1e", background: "#ffffff",
          padding: "24px 58px", borderRadius: 999, boxShadow: "0 14px 40px rgba(0,0,0,0.5)", letterSpacing: 0.5, whiteSpace: "nowrap",
        }}>
          Comenta <span style={{ color: "#16a34a" }}>A</span> o <span style={{ color: "#dc2626" }}>B</span>
        </div>
        <div style={{
          opacity: Math.min(1, ctaIn), fontFamily: SANS, fontSize: 30, fontWeight: 700, letterSpacing: 3,
          color: "rgba(255,255,255,0.72)", textTransform: "uppercase",
        }}>
          Vota en comentarios · 24 h
        </div>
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

export const MotorGuion: React.FC<MotorGuionProps> = ({ guion, voces, intro, ruleta }) => {
  const introFrames = intro ? Math.max(1, Math.round(intro.duracion * FPS)) : 0;
  const ruletaFrames = ruleta ? Math.max(1, Math.round(ruleta.duracion * FPS)) : 0;
  const framesPorPlano = guion.planos.map((p) => Math.max(1, Math.round(p.duracion * FPS)));
  const decision = guion.decision ?? null;
  const decisionFrames = decision ? Math.max(1, Math.round((decision.duracion ?? 3.5) * FPS)) : 0;
  const inicioRuleta = introFrames;
  const inicioPlanos = introFrames + ruletaFrames;
  const inicios: number[] = [];
  let acc = inicioPlanos;
  for (const f of framesPorPlano) { inicios.push(acc); acc += f; }
  const inicioDecision = acc;

  // Palabras globales (tiempo absoluto en segundos) para subtítulos y ducking
  const words = React.useMemo(() => {
    const out: PalabraGlobal[] = [];
    if (ruleta && ruleta.words && ruleta.words.length) {
      const ini = inicioRuleta / FPS;
      for (const w of marcarClaves(ruleta.words, [], "r")) out.push({ ...w, start: ini + w.start, end: ini + w.end });
    }
    voces.forEach((v, i) => {
      const ini = inicios[i] / FPS;
      const p = guion.planos[i];
      const marcas = [p.palabra_clave ?? "", ...(p.palabras_clave ?? [])].filter((m) => m && m.trim());
      for (const w of marcarClaves(v.words, marcas, `p${i}`)) out.push({ ...w, start: ini + w.start, end: ini + w.end });
    });
    return out.sort((a, b) => a.start - b.start);
  }, [voces, guion, ruleta, inicioRuleta, inicioPlanos]);

  const spans = React.useMemo(() => {
    const out: [number, number][] = [];
    if (intro && intro.words.length) {
      out.push([intro.words[0].start, intro.words[intro.words.length - 1].end]);
    }
    if (ruleta && ruleta.words && ruleta.words.length) {
      const o = inicioRuleta / FPS;
      out.push([o + ruleta.words[0].start, o + ruleta.words[ruleta.words.length - 1].end]);
    }
    voces.forEach((v, i) => {
      if (!v.words.length) return;
      const o = inicios[i] / FPS;
      out.push([o + v.words[0].start, o + v.words[v.words.length - 1].end]);
    });
    return out;
  }, [intro, ruleta, voces, inicioRuleta, inicioPlanos]);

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
      {intro && (
        <Sequence from={0} durationInFrames={introFrames}>
          <Intro intro={intro} frames={introFrames} />
          {intro.audio && <Audio src={staticFile(intro.audio)} volume={1} />}
        </Sequence>
      )}
      {ruleta && (
        <Sequence from={inicioRuleta} durationInFrames={ruletaFrames}>
          <Ruleta ruleta={ruleta} frames={ruletaFrames} />
          {ruleta.audio && <Audio src={staticFile(ruleta.audio)} volume={1} />}
        </Sequence>
      )}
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
      {decision && (
        <Sequence from={inicioDecision} durationInFrames={decisionFrames}>
          <Decision decision={decision} frames={decisionFrames} />
        </Sequence>
      )}
      <Subtitulos words={words} />
      <EtiquetaSerie episodio={guion.episodio ?? 0} />
      {musicFile && <Audio src={staticFile(musicFile)} loop volume={musicVolume} />}
    </AbsoluteFill>
  );
};

export const MOTOR_DEFAULT_PROPS: MotorGuionProps = {
  guion: {
    formato: "reel-carrera-guion/1",
    titulo: "Motor",
    episodio: 0,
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
