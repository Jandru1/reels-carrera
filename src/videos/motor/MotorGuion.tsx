// Motor de guiones (fase 4): lee un guion JSON (ver guiones/FORMATO.md) y monta el episodio completo:
// escenarios reutilizables + personajes del reparto con animaciones Mixamo de la biblioteca, encuadres
// con nombre definidos en assets/escenarios/encuadres.json (el guion no lleva coordenadas), cámara con
// movimiento (fijo, travelling lateral, acercamiento, seguimiento, giro alrededor), balón interactivo
// (al pie siguiendo la animación o chute a portería), viñetas de cómic generadas del propio 3D,
// subtítulos palabra a palabra con franja oscura, música con ducking y efectos de sonido.
// La voz se genera antes con scripts/generar_voz.py (lo hace scripts/motor_guion.py).
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Caras, type CambioCara } from "./Caras";
import { EstiloComic } from "./EstiloComic";
import { MotorTarjeta, Tarjeta } from "./Tarjeta";
import { useThree } from "@react-three/fiber";
import { CampoPueblo } from "../escenarios/CampoPueblo";
import { GradaPueblo } from "../escenarios/GradaPueblo";
import { Vecinos } from "../escenarios/Vecinos";
import { CasaFamiliar, TelePrograma } from "../escenarios/CasaFamiliar";
import { SalaPrensa } from "../escenarios/SalaPrensa";
import { Vestuario } from "../escenarios/Vestuario";
import { EstadioGrande } from "../escenarios/EstadioGrande";
import { LuzPersonaje, PersonajeAnimado, PersonajeSentado, PiesPose, SOL_ESCENARIO } from "../escenarios/personajes";
import { Mejoras, hayMejoras } from "./Mejoras";
import { Nube } from "./Polvo";
import { Expr, MunecoConfig } from "../variantes/muneco";
import encuadresJson from "../../../assets/escenarios/encuadres.json";
import tu from "../../../assets/reparto/tu.json";
import hermanoMadrid from "../../../assets/reparto/hermano_madrid.json";
import hermanoCalle from "../../../assets/reparto/hermano_calle.json";
import hermanoPrensa from "../../../assets/reparto/hermano_prensa.json";
import ojeador1 from "../../../assets/reparto/ojeador1.json";
import ojeador2 from "../../../assets/reparto/ojeador2.json";
import padre from "../../../assets/reparto/padre.json";
import madre from "../../../assets/reparto/madre.json";
import entrenador from "../../../assets/reparto/entrenador.json";
import portero from "../../../assets/reparto/portero.json";
import rival from "../../../assets/reparto/rival.json";
import companero1 from "../../../assets/reparto/companero1.json";
import companero2 from "../../../assets/reparto/companero2.json";
import delantero from "../../../assets/reparto/delantero.json";
import equipaciones from "../../../assets/equipaciones.json";
import { Maleta } from "../escenarios/maleta";
import { buildCamiseta16 } from "../escenarios/camiseta";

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
  /** club cuya ropa lleva en este plano (assets/equipaciones.json) */
  equipacion?: Club;
  /** nombre de una mirada del encuadre con nombre (p. ej. "tele" o "campo") */
  mira_a?: string;
  /** segunda animación a partir del segundo `en`; `yaw` = hacia dónde se gira al empezarla */
  luego?: { animacion: string; en: number; yaw?: number };
  /** segundo a partir del cual la animación se queda quieta en esa pose */
  congelar?: number;
  /** personajes nuevos: cambios de cara dentro del plano y tramos en los que mueve la boca (segundos) */
  caras?: CambioCara[];
  habla?: Array<[number, number]>;
  /** hacia dónde apunta la cabeza: "camara" o el nombre de otro personaje */
  vista?: string;
  /** objeto que sujeta con las dos manos delante del pecho (solo personajes sentados) */
  sostiene?: "camiseta16" | "movil" | "movil_pasa";
};

export type MotorSfx = { nombre: string; en?: number; volumen?: number };

export type MotorVinetaComic = { tipo: "comic"; de_plano: number; en: number; imagen?: string };

export type MotorPlano = {
  duracion: number;
  escenario?: { nombre: string; hora?: "atardecer" | "noche"; publico?: boolean };
  camara?: string;
  camara_parametros?: { distancia?: number; zoom?: number; barrido?: number; altura?: number; aleja?: number; balanceo?: number };
  /** nombre del encuadre con nombre: "<Escenario>.<slot>" (sin coordenadas en el guion) */
  encuadre?: string;
  personajes?: MotorPersonaje[];
  narrador?: string;
  sfx?: MotorSfx[];
  vineta?: MotorVinetaComic | null;
  /** interacción del balón: "pie" (pegado al pie) o "chute" (sale disparado al contacto). Sin valor = sin balón */
  balon?: "pie" | "chute" | null;
  /** continúa el chute del plano anterior desde el contacto (sin repetir el chute): "gol" entra en la portería,
   *  "fallo" se va fuera. Solo en el plano siguiente a la ruleta; exige el mismo encuadre y la misma animación */
  continua_chute?: "gol" | "fallo";
  /** palabra clave para el subtítulo animado (si falta, el motor elige la más importante de cada frase) */
  palabra_clave?: string;
  palabras_clave?: string[];
  /** exposición de la luz de este plano (1.12 por defecto); baja para primeros planos contra el sol */
  exposicion?: number;
  /** camiseta del club colgada (solo Vestuario) */
  camiseta_club?: Club;
  /** tarjeta de jugador superpuesta (cara, media y club) */
  tarjeta?: MotorTarjeta;
  /** cambio de encuadre a mitad del plano (mismo escenario): segundo `en` */
  corte?: { en: number; encuadre: string };
};

export type MotorDecision = {
  A: string;
  B: string;
  /** tercera opción (excepcional, p. ej. la posición) */
  C?: string;
  detalle_C?: string[];
  miniatura_C?: { de_plano: number; en: number };
  imagen_C?: string;
  /** pregunta que dice el narrador en la pantalla A/B (p. ej. "¿Qué haces con los ojeadores?") */
  pregunta: string;
  duracion?: number; // 3-4 s (por defecto 3.5)
  riesgo?: { A?: number; B?: number };
  /** datos clave bajo cada opción (1-2 líneas cortas) */
  detalle_A?: string[];
  detalle_B?: string[];
  efectos?: { A?: Record<string, number>; B?: Record<string, number> };
  miniatura_A?: { de_plano: number; en: number };
  miniatura_B?: { de_plano: number; en: number };
  /** rutas (relativas a public/) de las miniaturas generadas por scripts/motor_guion.py */
  imagen_A?: string;
  imagen_B?: string;
};

/** Pantalla final de cierre (episodios sin votación): texto grande y texto pequeño sobre el
 *  último plano congelado y desenfocado, locutados por el narrador. */
export type MotorCierre = {
  /** texto grande en pantalla (p. ej. "Tu carrera empieza en el episodio 1") */
  grande: string;
  /** texto pequeño en pantalla (p. ej. "Síguenos: tú decides cada paso en los comentarios") */
  pequeno: string;
  /** 2-3 s (por defecto 2.5) */
  duracion?: number;
  /** lo que dice el narrador; si falta, lee grande y pequeño */
  narrador?: string;
};

export type MotorRuleta = {
  titulo?: string;
  opciones: { texto: string; probabilidad: number }[];
  resultado: string;
  /** número de plano (1-based) tras el que se muestra la ruleta: va después de la acción que decide */
  despues_de_plano: number;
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
  /** cierre final sin votación; excluyente con 'decision' */
  cierre?: MotorCierre | null;
  /** true en guiones de prueba: la etiqueta de serie muestra "MODO CARRERA · PRUEBA" */
  prueba?: boolean;
};

export type VozPalabra = { word: string; start: number; end: number; sentence: number };

export type VozPlano = {
  audio: string; // ruta relativa a public/
  words: VozPalabra[];
};

export type MotorIntro = { texto: string; duracion: number; audio: string; words: VozPalabra[] };
export type MotorRuletaProp = MotorRuleta & { duracion: number; audio?: string; words?: VozPalabra[] };
export type MotorDecisionVoz = { audio?: string; words?: VozPalabra[]; texto?: string } | null;

export type MotorGuionProps = {
  guion: MotorGuion;
  voces: VozPlano[];
  intro?: MotorIntro | null;
  ruleta?: MotorRuletaProp | null;
  /** voz de la pregunta de la pantalla A/B o del cierre */
  decision?: MotorDecisionVoz;
  /** voz de la pantalla de cierre */
  cierre?: MotorDecisionVoz;
};

/** Duración total del episodio: resumen inicial (sobre el primer plano) + planos + ruleta + pantalla A/B o cierre. */
export const duracionTotalFrames = (props: MotorGuionProps): number => {
  const introF = props.intro ? Math.max(1, Math.round(props.intro.duracion * FPS)) : 0;
  const rulF = props.ruleta ? Math.max(1, Math.round((props.ruleta.duracion ?? 3) * FPS)) : 0;
  const planF = props.guion.planos.reduce((a, p) => a + Math.max(1, Math.round(p.duracion * FPS)), 0);
  const dec = props.guion.decision;
  const decF = dec ? Math.max(1, Math.round((dec.duracion ?? 3.5) * FPS)) : 0;
  const cie = props.guion.cierre;
  const cieF = cie ? Math.max(1, Math.round((cie.duracion ?? 2.5) * FPS)) : 0;
  return Math.max(1, introF + planF + rulF + decF + cieF);
};

const REPARTO: Record<string, MunecoConfig> = {
  tu: tu as MunecoConfig,
  hermano_madrid: hermanoMadrid as MunecoConfig,
  hermano_calle: hermanoCalle as MunecoConfig,
  hermano_prensa: hermanoPrensa as MunecoConfig,
  ojeador1: ojeador1 as MunecoConfig,
  ojeador2: ojeador2 as MunecoConfig,
  padre: padre as MunecoConfig,
  madre: madre as MunecoConfig,
  entrenador: entrenador as MunecoConfig,
  portero: portero as MunecoConfig,
  rival: rival as MunecoConfig,
  companero1: companero1 as MunecoConfig,
  companero2: companero2 as MunecoConfig,
  delantero: delantero as MunecoConfig,
};

export type Club = keyof typeof equipaciones;
// mismo objeto para la misma pareja personaje+club (los efectos de carga dependen de la referencia)
const CON_EQUIPACION = new Map<string, MunecoConfig>();
const vestir = (nombre: string, club?: Club): MunecoConfig | undefined => {
  const base = REPARTO[nombre];
  if (!base || !club) return base;
  const eq = equipaciones[club];
  if (!eq) throw new Error(`Equipación desconocida: ${club}`);
  const clave = `${nombre}:${club}`;
  if (!CON_EQUIPACION.has(clave)) CON_EQUIPACION.set(clave, { ...base, ropa: { ...base.ropa, ...eq } });
  return CON_EQUIPACION.get(clave);
};

/** Camiseta del club nuevo colgada de una percha, mirando a la cámara y con un leve balanceo */
const CamisetaClub: React.FC<{ club: Club; frame: number }> = ({ club, frame }) => {
  const obj = React.useMemo(() => buildCamiseta16({ color: equipaciones[club].colorTorso, ribete: equipaciones[club].colorTorso2 }), [club]);
  return (
    <group position={[0, 1.62, 0.55]} rotation={[0, Math.PI + 0.09 * Math.sin(frame * 0.07), 0.025 * Math.sin(frame * 0.09)]}>
      <mesh position={[0, 0.09, 0]}><torusGeometry args={[0.07, 0.012, 8, 20, Math.PI * 1.4]} /><meshStandardMaterial color="#9aa0aa" metalness={0.7} roughness={0.35} /></mesh>
      <primitive object={obj} dispose={null} />
      <pointLight position={[0.3, 0.1, 0.8]} intensity={1.2} distance={3} color="#fff2dc" />
    </group>
  );
};

const SENTADO = new Set([
  "sentado", "sentado_hablar", "sentado_hablar_2", "sentado_hablar_2_espejo",
  "sentado_aplaudir", "sentado_celebrar", "sentado_gritar",
]);

/** `lineal`: avanza a velocidad constante (para que los pasos no patinen). `desfase`: fotogramas de adelanto de la animación */
type Slot = { posicion: Vec3; hasta?: Vec3; yaw?: number; asiento?: number; lineal?: boolean; desfase?: number };
type BalonDef = { modo: "pie" | "chute" | "ambos"; desde: string; contacto?: number; vuelo?: number; objetivo?: Vec3; /** pie que golpea (si falta, el más adelantado) */ pie?: "left" | "right" };
type EncuadreDef = {
  descripcion?: string;
  posicion: Vec3;
  objetivo: Vec3;
  fov: number;
  personajes?: Record<string, Slot>;
  miradas?: Record<string, Vec3>;
  balon?: BalonDef;
  /** añade al campo los detalles de día de partido (banquillo, botellas, petos, conos) */
  diaPartido?: boolean;
  /** vecinos sentados en la grada ([fila, x]) */
  vecinos?: [number, number][];
  /** programa que se ve en la tele de casa ("partido" por defecto, "prensa" = presentación) */
  tele?: TelePrograma;
  /** maleta en el suelo: [x, y, z, yaw] */
  maleta?: [number, number, number, number];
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

type P = { posicion: Vec3; hasta?: Vec3; yaw: number; asiento?: number; lineal?: boolean; desfase?: number };
const posEnPlano = (p: P, u: number): Vec3 => {
  if (!p.hasta) return p.posicion;
  // `u` llega ya suavizado: en los movimientos lineales se deshace el suavizado
  const k = p.lineal ? 0.5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, u))) / 3) : smoothstep(u);
  return [
    p.posicion[0] + (p.hasta[0] - p.posicion[0]) * k,
    p.posicion[1] + (p.hasta[1] - p.posicion[1]) * k,
    p.posicion[2] + (p.hasta[2] - p.posicion[2]) * k,
  ];
};

const yawHacia = (desde: Vec3, hacia: Vec3) => Math.atan2(-(hacia[0] - desde[0]), -(hacia[2] - desde[2]));

type Resuelto = {
  nombre: string; equipacion?: Club; animacion: string; expresion?: Expr; sostiene?: "camiseta16" | "movil" | "movil_pasa";
  luego?: MotorPersonaje["luego"]; congelar?: number;
  posicion: Vec3; hasta?: Vec3; yaw: number; asiento?: number;
};

// mirada: el personaje entero se orienta hacia donde mira (sin girar la cabeza aparte)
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
      nombre: c.nombre, equipacion: c.equipacion, animacion: c.animacion, expresion: c.expresion, sostiene: c.sostiene, luego: c.luego, congelar: c.congelar,
      posicion: slot.posicion, hasta: slot.hasta, yaw, asiento: slot.asiento, lineal: slot.lineal, desfase: slot.desfase,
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
  if (!b || (b.modo !== "chute" && b.modo !== "ambos")) return 0;
  const contactFrame = Math.round((b.contacto ?? 0.467) * FPS);
  const vueloF = Math.round((b.vuelo ?? 1.1) * FPS);
  const t2 = (frame - contactFrame - vueloF) / FPS;
  if (t2 < 0) return 0;
  return 0.34 * (1 - Math.exp(-t2 / 0.035)) * Math.exp(-t2 / 0.2) * Math.cos((2 * Math.PI * t2) / 0.19);
};

const rotY = (v: THREE.Vector3, a: number) => {
  const c = Math.cos(a), s = Math.sin(a);
  return new THREE.Vector3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

const Camara: React.FC<{
  /** u = avance suavizado (smoothstep) 0..1; t = avance lineal 0..1 (para movimientos "secos" y látigo) */
  shot: MotorPlano; u: number; t: number; enc: EncuadreDef; personajes: Resuelto[];
}> = ({ shot, u, t, enc, personajes }) => {
  const { camera, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  // exposición por plano (si el guion no la indica, la de siempre)
  gl.toneMappingExposure = shot.exposicion ?? GL.toneMappingExposure;
  const pos = new THREE.Vector3(...enc.posicion);
  const aim = new THREE.Vector3(...enc.objetivo);
  const p = shot.camara_parametros ?? {};
  let fov = enc.fov;
  let balanceo = 0; // giro (roll) de la cámara en radianes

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
  } else if (shot.camara === "descenso_esquina") {
    // empieza alta y girada hacia una esquina, y desciende describiendo un arco hasta el encuadre final
    const k = 1 - u;
    const barrido = p.barrido ?? 0.55;
    const altura = p.altura ?? 1.15;
    const aleja = p.aleja ?? 0.14;
    const rel = pos.clone().sub(aim);
    const r = Math.hypot(rel.x, rel.z);
    const a = Math.atan2(rel.x, rel.z) + barrido * k;
    const rr = r * (1 + aleja * k);
    pos.set(aim.x + rr * Math.sin(a), pos.y + altura * k, aim.z + rr * Math.cos(a));
  } else if (shot.camara === "paneo") {
    // la cámara se queda y la mirada barre en horizontal de un lado a otro
    const barrido = p.barrido ?? 0.22;
    const rel = aim.clone().sub(pos);
    const r = rotY(rel, (u - 0.5) * barrido);
    aim.copy(pos).add(r);
  } else if (shot.camara === "zoom_vertiginoso") {
    // efecto vértigo: la cámara retrocede mientras el campo de visión se cierra (el sujeto mantiene tamaño)
    const aleja = p.aleja ?? 0.5;
    const k = 1 + aleja * u;
    pos.sub(aim).multiplyScalar(k).add(aim);
    fov = (2 * Math.atan(Math.tan((enc.fov * Math.PI) / 360) / k) * 180) / Math.PI;
  } else if (shot.camara === "latigo") {
    // látigo: giro rapidísimo a mitad del plano con un ligero balanceo de cámara
    const barrido = p.barrido ?? 0.85;
    const e = smoothstep(clamp01((t - 0.15) / 0.5));
    const rel = aim.clone().sub(pos);
    aim.copy(pos).add(rotY(rel, -barrido * (1 - e)));
    balanceo = (p.balanceo ?? 0.07) * Math.sin(Math.PI * e);
  } else if (shot.camara === "sobre_hombra") {
    // por encima del hombro del primer personaje, mirando al segundo (o al objetivo del encuadre)
    const first = personajes[0];
    if (first) {
      const base = posEnPlano(first, u);
      const fwd = new THREE.Vector2(-Math.sin(first.yaw), -Math.cos(first.yaw));
      const right = new THREE.Vector2(-fwd.y, fwd.x);
      const atras = 1.35 + 0.1 * u, lado = (p.barrido ?? 0.42) * (1 - 0.2 * (u - 0.5));
      pos.set(base[0] - fwd.x * atras + right.x * lado, base[1] + 1.56, base[2] - fwd.y * atras + right.y * lado);
      const second = personajes[1];
      if (second) {
        const b2 = posEnPlano(second, u);
        aim.set(b2[0], b2[1] + 1.32, b2[2]);
      }
      fov = enc.fov * 0.92;
    }
  } else if (shot.camara === "zoom_seco") {
    // zoom seco: acercamiento brusco al principio y luego quieto
    const z = Math.max(1.05, p.zoom ?? 1.5);
    const e = smoothstep(clamp01(t / 0.22));
    const f = 1 / (1 + (z - 1) * e);
    pos.sub(aim).multiplyScalar(f).add(aim);
    balanceo = 0.018 * Math.exp(-Math.pow((t - 0.18) / 0.06, 2)); // pequeña sacudida del golpe
  } else {
    // "fijo": deriva casi imperceptible para que el plano nunca quede congelado
    const dir = aim.clone().sub(pos).normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    pos.add(right.multiplyScalar(0.05 * (u - 0.5)));
    pos.y += 0.012 * (u - 0.5);
    pos.sub(aim).multiplyScalar(1 - 0.02 * u).add(aim);
  }

  cam.fov = fov;
  cam.near = 0.05;
  cam.far = 700;
  cam.position.copy(pos);
  if (balanceo !== 0) {
    const dir = aim.clone().sub(pos).normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    cam.up.set(0, 1, 0).multiplyScalar(Math.cos(balanceo)).add(right.multiplyScalar(Math.sin(balanceo))).normalize();
  } else {
    cam.up.set(0, 1, 0);
  }
  cam.lookAt(aim);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  return null;
};

export const Balon: React.FC<{ pos: Vec3; rot: Vec3 }> = ({ pos, rot }) => (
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

// objetivo del balón cuando el chute se va fuera: pasa por fuera del palo derecho (z > GOAL_HALF)
const FALLO_OBJETIVO: Vec3 = [20.5, 1.7, 5.0];

/** Un único balón por plano, solo si el guion define interacción. Se renderiza después de los personajes. */
const PelotaMotor: React.FC<{ shot: MotorPlano; enc: EncuadreDef; personajes: Resuelto[]; frame: number; frames: number; u: number }> =
  ({ shot, enc, personajes, frame, frames, u }) => {
    if (!shot.balon) return null;
    const cfg = enc.balon;
    const esPie = shot.balon === "pie";
    if (!cfg || (cfg.modo !== shot.balon && cfg.modo !== "ambos")) return null;
    const p = personajes.find((c) => c.nombre === cfg.desde);
    if (!p) return null;
    const pies = POSE.actual[p.nombre];
    if (!pies && !shot.continua_chute) return null;
    const pos = posEnPlano(p, u);
    const yaw = p.yaw;
    const fwdX = -Math.sin(yaw), fwdZ = -Math.cos(yaw);

    if (esPie) {
      if (!pies) return null;
      const largo = p.hasta ? Math.hypot(p.hasta[0] - p.posicion[0], p.hasta[2] - p.posicion[2]) : 0;
      if (largo > 0.05) {
        // conducción: el balón se adelanta con cada toque y lo alcanza (periodo 0,72 s); rueda en el suelo
        const T = 0.72;
        const gapAt = (f: number) => {
          const ph = (((f / FPS) / T) % 1 + 1) % 1;
          const k = ph < 0.28 ? smoothstep(ph / 0.28) : 1 - smoothstep((ph - 0.28) / 0.72);
          return { g: 0.24 + 0.62 * k, hop: ph < 0.28 ? 0.045 * Math.sin((Math.PI * ph) / 0.28) : 0 };
        };
        const ballAt = (f: number): Vec3 => {
          const uf = frames > 1 ? smoothstep(Math.max(0, Math.min(frames - 1, f)) / (frames - 1)) : 0;
          const pp = posEnPlano(p, uf);
          const { g, hop } = gapAt(f);
          return [pp[0] + fwdX * g, 0.11 + hop, pp[2] + fwdZ * g];
        };
        const bp = ballAt(frame);
        let dist = 0;
        let prev = ballAt(0);
        for (let k = 1; k <= frame; k++) {
          const cur = ballAt(k);
          dist += Math.hypot(cur[0] - prev[0], cur[2] - prev[2]);
          prev = cur;
        }
        const axis = new THREE.Vector3(-fwdZ, 0, fwdX).normalize();
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(axis, dist / 0.11));
        return <Balon pos={bp} rot={[e.x, e.y, e.z]} />;
      }
      // parado: balón en el suelo, delante del pie adelantado
      const lead = pieAdelantado(pies, pos, yaw);
      const w = pieMundo(lead, yaw, pos, new THREE.Vector3());
      return <Balon pos={[w.x + fwdX * 0.17, 0.11, w.z + fwdZ * 0.17]} rot={[0, 0, 0]} />;
    }

    // chute: punto de golpeo calculado con la pose del fotograma de contacto (determinista por fotograma)
    const contacto = cfg.contacto ?? 0.467;
    const vuelo = cfg.vuelo ?? 1.1;
    const contactFrame = Math.max(0, Math.round(contacto * FPS));
    const muestra = POSE.muestras[p.nombre]?.[contactFrame];
    if (!muestra) return null;
    // en un plano que continúa el chute el plano anterior acabó en su último fotograma (u = 1)
    const uContacto = shot.continua_chute || frames <= 1 ? 1 : smoothstep(contactFrame / (frames - 1));
    const posContacto = posEnPlano(p, uContacto);
    const lead = cfg.pie ? muestra[cfg.pie] : pieAdelantado(muestra, posContacto, yaw);
    const wc = pieMundo(lead, yaw, posContacto, new THREE.Vector3());
    const K: Vec3 = [wc.x + fwdX * 0.17, 0.11, wc.z + fwdZ * 0.17];

    const T = Math.max(0.1, vuelo);
    const gol = shot.continua_chute !== "fallo";
    const E = shot.continua_chute && !gol ? FALLO_OBJETIVO : (cfg.objetivo ?? [20.02, 1.88, 1.5]);
    // en el plano de continuación el contacto fue el último fotograma del plano anterior: el vuelo sigue desde ahí
    const t = shot.continua_chute ? (frame + 1) / FPS : (frame - contactFrame) / FPS;
    if (!shot.continua_chute && frame <= contactFrame) return <Balon pos={K} rot={[0, 0, 0]} />;
    const nube = hayPolvo() && shot.escenario?.nombre === "CampoPueblo" && !shot.continua_chute
      ? <Nube pos={K} edad={frame - contactFrame} tam={2.1} /> : null;
    if (t < T) {
      const uu = t / T;
      const x = K[0] + (E[0] - K[0]) * uu;
      const z = K[2] + (E[2] - K[2]) * uu;
      const vy0 = (E[1] - 0.11 + 0.5 * 9.8 * T * T) / T;
      const y = Math.max(0.11, 0.11 + vy0 * t - 4.9 * t * t);
      return <>{nube}<Balon pos={[x, y, z]} rot={[0, 0, -t * 16]} /></>;
    }
    const t2 = t - T;
    if (!gol) {
      // fallo: el balón sigue de largo por fuera de la portería y cae al campo
      const avance = 1.7 * (1 - Math.exp(-t2 / 0.45));
      const y = Math.max(0.11, E[1] - 5.2 * t2 - 4.9 * t2 * t2);
      return <Balon pos={[E[0] + avance, y, E[2] + 0.8 * avance]} rot={[0, 0, -T * 16 - t2 * 5]} />;
    }
    const s = 1 - Math.exp(-t2 / 0.09);
    const x = E[0] + 0.42 * s;
    const z = E[2] + 0.08 * s;
    const y = Math.max(0.11, E[1] * Math.exp(-t2 / 0.26) + 0.05 * Math.abs(Math.sin(t2 * 13)) * Math.exp(-t2 / 0.3));
    return <Balon pos={[x, y, z]} rot={[0, 0, -T * 16 - t2 * 4]} />;
  };

const hayPolvo = () => !!(getInputProps() as { guion?: { polvo?: boolean } }).guion?.polvo;

const Escena3DBase: React.FC<{
  shot: MotorPlano; frames: number; frameOverride?: number; offset?: number;
  /** plano anterior (para continuar el chute sin repetirlo) */
  prev?: MotorPlano | null;
}> = ({ shot, frames, frameOverride, offset = 0, prev = null }) => {
  const cf = useCurrentFrame();
  const frame = frameOverride ?? cf;
  const frameClamp = Math.max(0, Math.min(frames - 1, frame));
  const tLin = frames > 1 ? frameClamp / (frames - 1) : 1;
  const u = smoothstep(tLin);
  // fotograma de la acción del plano: con resumen inicial, el plano empieza en offset (los primeros
  // fotogramas son el pre-roll que se ve detrás del texto)
  const fa = frameClamp - offset;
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
  const contactFrame = Math.max(0, Math.round((enc.balon?.contacto ?? 0.467) * FPS));
  let framesMuestra: number[] | undefined;
  let muestraPara: string | undefined;
  if (shot.balon && (enc.balon?.modo === shot.balon || enc.balon?.modo === "ambos")) {
    muestraPara = enc.balon.desde;
    if (shot.balon === "chute") framesMuestra = [contactFrame];
  }
  // un plano que continúa el chute sigue el clip del muñeco desde el fotograma siguiente al contacto
  const animacionPrevia = muestraPara && prev ? prev.personajes?.find((c) => c.nombre === muestraPara)?.animacion : undefined;
  const red = shot.balon === "chute" && shot.continua_chute !== "fallo"
    ? redChute(enc, shot.continua_chute ? contactFrame + 1 + fa : fa)
    : 0;

  return (
    <>
    <ThreeCanvas width={W} height={H} camera={{ fov: enc.fov, near: 0.05, far: 700, position: enc.posicion }} gl={GL}>
      {escNom === "CampoPueblo" && <CampoPueblo hora={shot.escenario?.hora} publico={shot.escenario?.publico} mostrarBalon={false} red={red} diaPartido={enc.diaPartido} />}
      {escNom === "CampoClub" && <CampoPueblo club hora={shot.escenario?.hora} mostrarBalon={false} red={red} diaPartido={enc.diaPartido} />}
      {escNom === "GradaPueblo" && <GradaPueblo hora={shot.escenario?.hora} publico={shot.escenario?.publico} mostrarBalon={false} red={red} diaPartido={enc.diaPartido} />}
      {escNom === "GradaPueblo" && <Vecinos sitios={enc.vecinos} frame={fa} />}
      {escNom === "CasaFamiliar" && <CasaFamiliar hora={shot.escenario?.hora} publico={shot.escenario?.publico} tele={enc.tele} />}
      {escNom === "SalaPrensa" && <SalaPrensa hora={shot.escenario?.hora} publico={shot.escenario?.publico} />}
      {escNom === "Vestuario" && <Vestuario hora={shot.escenario?.hora} publico={shot.escenario?.publico} mostrarBalon={false} />}
      {escNom === "EstadioGrande" && <EstadioGrande hora={shot.escenario?.hora} publico={shot.escenario?.publico} />}
      <Camara shot={shot} u={u} t={tLin} enc={enc} personajes={personajes} />
      {enc.maleta && <Maleta posicion={[enc.maleta[0], enc.maleta[1], enc.maleta[2]]} yaw={enc.maleta[3]} />}
      {shot.camiseta_club && <CamisetaClub club={shot.camiseta_club} frame={fa} />}
      {personajes.map((p, i) => {
        const cfg = vestir(p.nombre, p.equipacion);
        if (!cfg) throw new Error(`Personaje desconocido en el motor: ${p.nombre}`);
        const pos = posEnPlano(p, u);
        const continuaClip = !!shot.continua_chute && p.nombre === muestraPara && animacionPrevia === p.animacion;
        const fBase = fa + (continuaClip ? contactFrame + 1 : 0);
        const fPersonaje = p.congelar != null ? Math.min(fBase, Math.round(p.congelar * FPS)) : fBase;
        const desde = p.luego ? Math.round(p.luego.en * FPS) : 0;
        const giro = p.luego?.yaw != null ? Math.max(0, Math.min(1, (fa - desde) / 10)) : 0;
        const yawBase = p.yaw ?? 0;
        const delta = p.luego?.yaw != null ? Math.atan2(Math.sin(p.luego.yaw - yawBase), Math.cos(p.luego.yaw - yawBase)) : 0;
        const conPies = p.nombre === muestraPara;
        const onPies = conPies
          ? (f: number, pies: PiesPose) => {
              if (f === fPersonaje) POSE.actual[p.nombre] = pies;
              (POSE.muestras[p.nombre] ||= {})[f] = pies;
            }
          : undefined;
        const luz = <LuzPersonaje position={pos} yaw={p.yaw} camara={enc.posicion} haciaSol={SOL_ESCENARIO[escNom] ?? [0.6, 0.8]} />;
        if (SENTADO.has(p.animacion)) {
          return (
            <React.Fragment key={i}>
              {luz}
              <PersonajeSentado cfg={cfg} clip={p.animacion as any} expr={p.expresion}
                position={pos} yaw={p.yaw} seatTop={p.asiento ?? 0.42} frame={fPersonaje} sostiene={p.sostiene} />
            </React.Fragment>
          );
        }
        return (
          <React.Fragment key={i}>
            {luz}
            <PersonajeAnimado cfg={cfg} clip={p.animacion} expr={p.expresion}
              position={pos} yaw={yawBase + delta * giro} luego={p.luego ? { clip: p.luego.animacion, desde } : undefined}
              frame={fPersonaje + (p.desfase ?? 0)} onPies={onPies} framesMuestra={framesMuestra} onListo={onListo} />
          </React.Fragment>
        );
      })}
      <PelotaMotor shot={shot} enc={enc} personajes={personajes} frame={fa} frames={frames} u={u} />
      {hayMejoras() && (escNom === "CampoPueblo" || escNom === "CampoClub") && <Mejoras foco={enc.objetivo} />}
      <Caras personajes={shot.personajes ?? []} frame={fa} fps={FPS} camara={enc.posicion} />
      <EstiloComic foco={shot.balon ? undefined : enc.objetivo} suave={!!(getInputProps() as { guion?: { personajes_nuevos?: boolean } }).guion?.personajes_nuevos} />
    </ThreeCanvas>
    </>
  );
};

/** Aplica el corte a mitad de plano (si lo hay) antes de dibujar */
const Escena3D: React.FC<React.ComponentProps<typeof Escena3DBase>> = (props) => {
  const cf = useCurrentFrame();
  const { shot, frameOverride, offset = 0 } = props;
  const fa = (frameOverride ?? cf) - offset;
  const cortado = !!shot.corte && fa >= Math.round(shot.corte.en * FPS);
  return <Escena3DBase {...props} shot={cortado ? { ...shot, encuadre: shot.corte!.encuadre } : shot} />;
};

const ESCENAS: Record<string, React.FC<{ hora?: "atardecer" | "noche"; publico?: boolean }>> = {
  CampoPueblo,
  CampoClub: CampoPueblo,
  GradaPueblo,
  CasaFamiliar,
  Vestuario,
  EstadioGrande,
  SalaPrensa,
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

const normalizar = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]/g, "");

/** Marca la palabra clave SOLO donde la indica el guion (palabra_clave / palabras_clave).
 *  Sin elección automática: las palabras que el guion no marca no se destacan. */
const marcarClaves = (palabras: VozPalabra[], marcas: string[], prefijo: string): PalabraGlobal[] => {
  const normMarcas = new Set(marcas.map(normalizar).filter(Boolean));
  return palabras.map((w) => ({
    ...w,
    sentence: `${prefijo}-${w.sentence}`,
    clave: normMarcas.has(normalizar(w.word)),
  }));
};

const Subtitulos: React.FC<{ words: PalabraGlobal[]; oculto: boolean }> = ({ words, oculto }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (oculto || !words.length) return null;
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
  const ALTO_LINEA = 66;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 120, paddingLeft: 36, paddingRight: 36 }}>
      <div
        style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "10px 15px", maxWidth: 960,
          textAlign: "center", fontFamily: SANS, fontSize: 56, lineHeight: 1,
          fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase",
          padding: "18px 30px 18px", borderRadius: 24,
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
              <span key={i} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", height: ALTO_LINEA, lineHeight: 1 }}>
                <span
                  style={{
                    display: "inline-block", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 86,
                    lineHeight: 1, textTransform: "none", letterSpacing: 0, WebkitTextStroke: "0",
                    color: actual ? "#ffe08a" : pasado ? "#ffd166" : "rgba(255,224,138,0.78)",
                    transform: `scale(${(0.9 + 0.1 * popClave) * (actual ? 1.06 : 1)}) rotate(${(1 - popClave) * -4}deg)`,
                    transformOrigin: "50% 50%",
                    textShadow: "0 6px 18px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.95)",
                    padding: "0 4px",
                  }}
                >
                  {limpia}
                </span>
              </span>
            );
          }
          return (
            <span
              key={i}
              style={{
                display: "inline-flex", alignItems: "center", height: ALTO_LINEA, lineHeight: 1,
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

/** Plano 3D congelado y desenfocado (fondo de la ruleta y de la pantalla A/B). */
const FondoPlano: React.FC<{
  shot: MotorPlano; frames: number; frameOverride?: number; offset?: number; prev?: MotorPlano | null;
  blur?: number; brillo?: number; escala?: number;
}> = ({ shot, frames, frameOverride, offset = 0, prev = null, blur = 16, brillo = 0.5, escala = 1.12 }) => {
  const img = shot.vineta?.imagen;
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#140c16" }}>
      <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(${brillo}) saturate(1.05)`, transform: `scale(${escala})` }}>
        {shot.vineta
          ? (img ? <Img src={staticFile(img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null)
          : <Escena3D shot={shot} frames={frames} frameOverride={frameOverride ?? frames - 1} offset={offset} prev={prev} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Etiqueta discreta de serie en la esquina superior: "MODO CARRERA · EP. N" o "MODO CARRERA · PRUEBA". */
const EtiquetaSerie: React.FC<{ episodio: number; prueba?: boolean }> = ({ episodio, prueba = false }) => (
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
    MODO CARRERA · {prueba ? "PRUEBA" : `EP. ${episodio}`}
  </div>
);

/** Resumen inicial (máx. 1,5 s): texto grande superpuesto al primer plano, que ya está en movimiento. */
const Intro: React.FC<{ intro: MotorIntro; frames: number }> = ({ intro, frames }) => {
  const frame = useCurrentFrame();
  const u = frame / Math.max(1, frames - 1);
  const ent = spring({ frame, fps: FPS, config: { damping: 12, stiffness: 180, mass: 0.7 } });
  const salida = interpolate(frame, [frames - 3, frames - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const texto = intro.texto;
  const fs = texto.length <= 22 ? 108 : texto.length <= 34 ? 84 : texto.length <= 48 ? 68 : 56;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 60, opacity: salida }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,8,16,0.10) 0%, rgba(10,8,16,0.66) 38%, rgba(10,8,16,0.66) 62%, rgba(10,8,16,0.10) 100%)" }} />
      <div style={{
        position: "absolute", width: 1200, height: 1200, borderRadius: "50%",
        left: -300 + u * 900, top: -420 + Math.sin(u * Math.PI) * 160,
        background: "radial-gradient(circle, rgba(255,209,102,0.20) 0%, rgba(255,209,102,0) 62%)",
      }} />
      <div style={{ zIndex: 2, textAlign: "center", maxWidth: 980, transform: `scale(${(0.84 + 0.16 * ent) * (1 + 0.05 * u)}) translateY(${(1 - ent) * 34}px)` }}>
        <div style={{
          display: "inline-block", fontFamily: SANS, fontSize: 30, fontWeight: 800, letterSpacing: 7, color: "#ffd166",
          textTransform: "uppercase", marginBottom: 22, padding: "10px 26px", borderRadius: 999,
          backgroundColor: "rgba(10,8,16,0.72)", border: "2px solid rgba(255,209,102,0.5)",
        }}>
          Resultado anterior
        </div>
        <div style={{
          fontFamily: SANS_BLACK, fontSize: fs, lineHeight: 1.06, fontWeight: 900, color: "#ffffff",
          textShadow: "0 10px 34px rgba(0,0,0,0.9), 0 3px 8px rgba(0,0,0,0.95)", textTransform: "uppercase", letterSpacing: -0.5,
        }}>
          {texto}
        </div>
        <div style={{ margin: "34px auto 0", height: 10, width: 520, borderRadius: 99, background: "rgba(255,255,255,0.24)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(1, u * 1.04) * 100}%`, background: "linear-gradient(90deg, #ffd166, #ff8a3d)" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PALETA_RULETA = ["#22c55e", "#ef4444", "#3b82f6", "#a855f7"];

/** Ruleta determinista sobre la escena congelada y desenfocada: tics que se frenan, golpe al parar
 *  y resultado grande con destello. Gira y se para en la opción marcada por "ruleta.resultado". */
const Ruleta: React.FC<{ ruleta: MotorRuletaProp; frames: number; fondo: React.ReactNode }> = ({ ruleta, frames, fondo }) => {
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
  // parada en un punto interior aleatorio de la opción ganadora (estable para el mismo guion), con margen
  // respecto a los bordes para que la aguja no quede clavada en la línea ni siempre en el centro
  const semilla = `${ruleta.titulo ?? ""}|${opciones.map((o) => `${o.texto}:${o.probabilidad}`).join("|")}|${ruleta.resultado}`;
  let hash = 2166136261;
  for (let i = 0; i < semilla.length; i++) hash = Math.imul(hash ^ semilla.charCodeAt(i), 16777619);
  const azar = ((hash >>> 0) % 10000) / 10000;
  const ancho = ganadora.a1 - ganadora.a0;
  const margen = Math.max(4, ancho * 0.12);
  const punto = ganadora.a0 + margen + azar * Math.max(0, ancho - 2 * margen);
  // la ruleta gira en sentido horario; la aguja está arriba (0°): el punto de parada debe quedar arriba
  const objetivoRot = TURNOS * 360 + ((360 - (punto % 360)) % 360);
  const spinEnd = Math.max(1, Math.round(frames * 0.72));
  const rotAt = (f: number) => {
    const p = Math.max(0, Math.min(1, f / spinEnd));
    const ease = 1 - Math.pow(1 - p, 3.2);
    let r = ease * objetivoRot;
    if (f > spinEnd) r += 3.4 * Math.sin((f - spinEnd) * 0.55) * Math.exp(-(f - spinEnd) / 7);
    return r;
  };
  const rot = rotAt(frame);
  const parada = frame >= spinEnd;
  const pop = spring({ frame: frame - spinEnd, fps: FPS, config: { damping: 10, stiffness: 170, mass: 0.7 } });
  const entrada = spring({ frame, fps: FPS, config: { damping: 14, stiffness: 140, mass: 0.9 } });
  // tics: cada vez que un clavo (cada 22,5°) cruza la aguja; al frenar, se espacian solos
  const ticks = React.useMemo(() => {
    const PASO = 22.5;
    const out: number[] = [];
    let prev = 0;
    for (let f = 1; f <= spinEnd; f++) {
      const p = f / spinEnd;
      const r = (1 - Math.pow(1 - p, 3.2)) * objetivoRot;
      if (Math.floor((prev + 0.01) / PASO) !== Math.floor((r + 0.01) / PASO)) out.push(f);
      prev = r;
    }
    return out;
  }, [spinEnd, objetivoRot]);
  const flash = parada ? interpolate(frame - spinEnd, [0, 2, 9], [0.95, 0.7, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const R = 370, cx = 500, cy = 500;
  const pt = (ang: number, r: number): [number, number] => {
    const a = ((ang - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const fsRes = ganadora.texto.length > 12 ? 78 : ganadora.texto.length > 8 ? 94 : 116;
  return (
    <AbsoluteFill style={{ overflow: "hidden", alignItems: "center", paddingTop: 150 }}>
      {fondo}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(10,8,16,0.18) 0%, rgba(10,8,16,0.60) 72%)" }} />
      {ticks.map((f, i) => (
        <Sequence key={i} from={f} durationInFrames={3}>
          <Audio src={staticFile("audio/sfx_tic.wav")} volume={0.21} />
        </Sequence>
      ))}
      {parada && (
        <Sequence from={spinEnd} durationInFrames={21}>
          <Audio src={staticFile("audio/sfx_ruleta_parada.wav")} volume={0.45} />
        </Sequence>
      )}
      <div style={{ zIndex: 2, textAlign: "center", transform: `scale(${0.88 + 0.12 * entrada})`, opacity: Math.min(1, entrada * 1.5) }}>
        <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, letterSpacing: 6, color: "#ffd166", textTransform: "uppercase", marginBottom: 10, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
          La ruleta decide
        </div>
        <div style={{
          fontFamily: SANS_BLACK, fontSize: 58, fontWeight: 900, color: "#fff", textTransform: "uppercase",
          lineHeight: 1.05, maxWidth: 920, textShadow: "0 6px 24px rgba(0,0,0,0.9), 0 2px 6px rgba(0,0,0,0.9)",
        }}>
          {ruleta.titulo ?? "¿Qué pasa?"}
        </div>
      </div>
      <div style={{ position: "relative", width: 780, height: 780, marginTop: 18, zIndex: 2 }}>
        <svg viewBox="0 0 1000 1000" width={780} height={780}
          style={{ transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 24px 50px rgba(0,0,0,0.7))" }}>
          {wedges.map((w, i) => {
            const [x0, y0] = pt(w.a0, R);
            const [x1, y1] = pt(w.a1, R);
            const large = w.a1 - w.a0 > 180 ? 1 : 0;
            const gana = parada && w.texto === ruleta.resultado;
            return (
              <path
                key={i}
                d={`M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`}
                fill={w.color} stroke={gana ? "#ffffff" : "rgba(10,8,16,0.65)"} strokeWidth={gana ? 12 : 7}
              />
            );
          })}
        </svg>
        {/* etiquetas de las zonas, centro y aguja: siempre UPRIGHT (nunca del revés) y sin girar */}
        <svg viewBox="0 0 1000 1000" width={780} height={780} style={{ position: "absolute", left: 0, top: 0 }}>
          {wedges.map((w, i) => {
            const a = ((w.mid + rot - 90) * Math.PI) / 180;
            const lx = cx + R * 0.60 * Math.cos(a);
            const ly = cy + R * 0.60 * Math.sin(a);
            const ancho = Math.max(126, Math.min(240, w.texto.length * 30 + 44));
            return (
              <g key={i}>
                <rect x={lx - ancho / 2} y={ly - 40} width={ancho} height={80} rx={18}
                  fill="rgba(10,8,16,0.70)" stroke="rgba(255,255,255,0.30)" strokeWidth={2} />
                <text x={lx} y={ly - 7} textAnchor="middle" dominantBaseline="middle"
                  style={{ fontFamily: SANS, fontWeight: 900, fontSize: 40 }} fill="#ffffff"
                  stroke="#140d1e" strokeWidth={7} paintOrder="stroke">
                  {w.texto}
                </text>
                <text x={lx} y={ly + 24} textAnchor="middle" dominantBaseline="middle"
                  style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26 }} fill="#ffd166"
                  stroke="#140d1e" strokeWidth={5} paintOrder="stroke">
                  {Math.round(w.prob)} %
                </text>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r={112} fill="#140d1e" stroke="#ffd166" strokeWidth={10} />
          <text x={cx} y={cy + 11} textAnchor="middle" style={{ fontFamily: SANS, fontWeight: 900, fontSize: 34, letterSpacing: 4 }} fill="#ffd166">
            RULETA
          </text>
          <polygon points="500,52 444,190 556,190" fill="#ffd166" stroke="#140d1e" strokeWidth={12} strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ marginTop: 10, height: 180, zIndex: 2, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {parada && (
          <div style={{
            transform: `scale(${pop})`, opacity: Math.min(1, (frame - spinEnd) / 4 + 0.2),
            fontFamily: SANS_BLACK, fontWeight: 900, fontSize: fsRes, color: "#fff", padding: "18px 58px 22px", borderRadius: 34,
            background: "rgba(10,8,16,0.80)", border: `7px solid ${ganadora.color}`,
            boxShadow: `0 0 70px ${ganadora.color}, 0 16px 44px rgba(0,0,0,0.6)`,
            textTransform: "uppercase", letterSpacing: 2, whiteSpace: "nowrap",
            textShadow: "0 6px 20px rgba(0,0,0,0.9)",
          }}>
            {ganadora.texto}
          </div>
        )}
      </div>
      {flash > 0 && <AbsoluteFill style={{ backgroundColor: "#fff", opacity: flash, zIndex: 5, pointerEvents: "none" }} />}
    </AbsoluteFill>
  );
};

/** Pantalla A/B final: pregunta locutada, último plano desenfocado de fondo, tarjetas apiladas
 *  con miniatura 3D y animación continua suave, letra en círculo (A verde, B rojo) y CTA. */
const Decision: React.FC<{
  decision: MotorDecision; frames: number; fondoShot: MotorPlano; fondoFrames: number;
  fondoOffset?: number; fondoPrev?: MotorPlano | null;
}> = ({ decision, frames, fondoShot, fondoFrames, fondoOffset = 0, fondoPrev = null }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const u = frame / Math.max(1, frames - 1);
  const head = spring({ frame: frame + 4, fps: FPS, config: { damping: 14, stiffness: 160, mass: 0.8 } });
  const ctaIn = spring({ frame: frame - 30, fps: FPS, config: { damping: 9, stiffness: 190, mass: 0.6 } });
  const ctaPulso = 1 + 0.045 * Math.sin(Math.max(0, frame - 30) * 0.24);
  const tres = !!decision.C;
  const altoTarjeta = tres ? 380 : 560;
  if (!decision.imagen_A || !decision.imagen_B || (tres && !decision.imagen_C)) {
    throw new Error("Decisión sin miniaturas generadas: el motor debe crear miniatura_A/B antes de renderizar");
  }
  const tarjetas = [
    { letra: "A", texto: decision.A, detalle: decision.detalle_A, imagen: decision.imagen_A, color: "#22c55e", glow: "34,197,94", desde: -130, delay: 0, fase: 0 },
    { letra: "B", texto: decision.B, detalle: decision.detalle_B, imagen: decision.imagen_B, color: "#ef4444", glow: "239,68,68", desde: 130, delay: 9, fase: 1.7 },
    ...(tres ? [{ letra: "C", texto: decision.C!, detalle: decision.detalle_C, imagen: decision.imagen_C!, color: "#3b82f6", glow: "59,130,246", desde: -130, delay: 18, fase: 3.1 }] : []),
  ];
  const fsp = decision.pregunta.length <= 18 ? 74 : decision.pregunta.length <= 30 ? 60 : decision.pregunta.length <= 42 ? 50 : 44;
  return (
    <AbsoluteFill style={{ overflow: "hidden", alignItems: "center", paddingTop: 120 }}>
      <AbsoluteFill style={{ transform: `scale(${1.0 + 0.05 * u})` }}>
        <FondoPlano shot={fondoShot} frames={fondoFrames} frameOverride={fondoFrames - 1} offset={fondoOffset} prev={fondoPrev} blur={18} brillo={0.6} escala={1.12} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(14,10,22,0.64) 0%, rgba(14,10,22,0.40) 45%, rgba(14,10,22,0.70) 100%)" }} />
      <div style={{ zIndex: 2, textAlign: "center", opacity: Math.min(1, 0.55 + head * 0.45), transform: `translateY(${(1 - head) * 30}px)`, maxWidth: 980, paddingLeft: 30, paddingRight: 30 }}>
        <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, letterSpacing: 7, color: "#ffd166", textTransform: "uppercase", marginBottom: 10, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
          Decisión final
        </div>
        <div style={{ fontFamily: SANS_BLACK, fontSize: fsp, fontWeight: 900, color: "#fff", textTransform: "uppercase", lineHeight: 1.04, letterSpacing: 0.4, textShadow: "0 8px 26px rgba(0,0,0,0.9), 0 2px 6px rgba(0,0,0,0.9)" }}>
          {decision.pregunta}
        </div>
      </div>
      <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: tres ? 22 : 30, zIndex: 2 }}>
        {tarjetas.map((tc) => {
          const s = spring({ frame: frame - tc.delay, fps: FPS, config: { damping: 14, stiffness: 150, mass: 0.8 } });
          const tt = Math.max(0, t - tc.delay / FPS);
          const flota = Math.sin(tt * 2.1 + tc.fase) * 8;
          const balanceo = Math.sin(tt * 1.55 + tc.fase + 0.8) * 0.85;
          const respira = 1 + 0.012 * Math.sin(tt * 1.9 + tc.fase);
          const pulso = 0.35 + 0.18 * Math.sin(tt * 2.3 + tc.fase);
          const fs = tc.texto.length > 26 ? 40 : tc.texto.length > 18 ? 46 : 52;
          return (
            <div
              key={tc.letra}
              style={{
                width: 950, height: altoTarjeta, display: "flex", borderRadius: 40, overflow: "hidden",
                background: "linear-gradient(135deg, #261c36 0%, #16101f 100%)",
                border: `5px solid ${tc.color}`,
                boxShadow: `0 18px 50px rgba(0,0,0,0.55), 0 0 ${40 + 14 * Math.sin(tt * 2.3 + tc.fase)}px rgba(${tc.glow},${pulso})`,
                transform: `translateX(${(1 - s) * tc.desde}px) translateY(${flota}px) rotate(${balanceo}deg) scale(${(0.86 + 0.14 * s) * respira})`,
                opacity: Math.min(1, s * 1.7),
              }}
            >
              <div style={{ width: 372, height: altoTarjeta, padding: tres ? 18 : 24, boxSizing: "border-box", flexShrink: 0 }}>
                <div style={{ width: "100%", height: "100%", borderRadius: 26, overflow: "hidden", position: "relative", background: "#000" }}>
                  <Img
                    src={staticFile(tc.imagen)}
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 36%", transform: `scale(${1.06 + 0.12 * u})` }}
                  />
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
                </div>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: "20px 30px 20px 6px" }}>
                <div style={{
                  width: tres ? 140 : 162, height: tres ? 140 : 162, borderRadius: 999, background: tc.color, display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: SANS_BLACK, fontWeight: 900, fontSize: tres ? 98 : 114, color: "#fff", lineHeight: 1, paddingBottom: 10,
                  border: "5px solid rgba(255,255,255,0.92)", boxShadow: `0 12px 34px rgba(${tc.glow},0.5)`,
                }}>
                  {tc.letra}
                </div>
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: fs, color: "#fff", textAlign: "center", lineHeight: 1.14, letterSpacing: 0.3 }}>
                  {tc.texto}
                </div>
                {tc.detalle?.map((d, k) => (
                  <div key={k} style={{
                    fontFamily: SANS, fontWeight: 800, fontSize: 38, lineHeight: 1.12, textAlign: "center", color: "#fff",
                    background: `rgba(${tc.glow},0.28)`, border: `3px solid ${tc.color}`, borderRadius: 18, padding: "12px 16px", alignSelf: "stretch",
                  }}>
                    {d}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: tres ? 26 : 36, zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{
          position: "relative", overflow: "hidden",
          transform: `scale(${(0.6 + 0.4 * ctaIn) * ctaPulso})`, opacity: Math.min(1, ctaIn * 1.5),
          fontFamily: SANS_BLACK, fontWeight: 900, fontSize: 68, color: "#140d1e", background: "#ffffff",
          padding: "24px 58px", borderRadius: 999, boxShadow: "0 14px 40px rgba(0,0,0,0.5)", letterSpacing: 0.5, whiteSpace: "nowrap",
        }}>
          Comenta <span style={{ color: "#16a34a" }}>A</span>{tres ? ", " : " o "}<span style={{ color: "#dc2626" }}>B</span>{tres && <> o <span style={{ color: "#2563eb" }}>C</span></>}
        </div>
        <div style={{
          opacity: Math.min(1, ctaIn), fontFamily: SANS, fontSize: 30, fontWeight: 700, letterSpacing: 3,
          color: "rgba(255,255,255,0.78)", textTransform: "uppercase",
        }}>
          Vota en comentarios · 24 h
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Pantalla de cierre (episodios sin votación): último plano congelado y desenfocado con zoom lento,
 *  un texto grande y otro pequeño, ambos locutados por el narrador. */
const Cierre: React.FC<{
  cierre: MotorCierre; frames: number; fondoShot: MotorPlano; fondoFrames: number;
  fondoOffset?: number; fondoPrev?: MotorPlano | null;
}> = ({ cierre, frames, fondoShot, fondoFrames, fondoOffset = 0, fondoPrev = null }) => {
  const frame = useCurrentFrame();
  const u = frame / Math.max(1, frames - 1);
  const head = spring({ frame: frame + 2, fps: FPS, config: { damping: 14, stiffness: 170, mass: 0.8 } });
  const sub = spring({ frame: frame - 12, fps: FPS, config: { damping: 13, stiffness: 160, mass: 0.7 } });
  const flota = Math.sin(frame * 0.11) * 7;
  const pulso = 1 + 0.025 * Math.sin(frame * 0.17);
  const fg = cierre.grande.length <= 24 ? 104 : cierre.grande.length <= 40 ? 84 : cierre.grande.length <= 60 ? 68 : 56;
  const fp = cierre.pequeno.length <= 46 ? 42 : cierre.pequeno.length <= 70 ? 36 : 30;
  return (
    <AbsoluteFill style={{ overflow: "hidden", alignItems: "center", justifyContent: "center", padding: 70 }}>
      <AbsoluteFill style={{ transform: `scale(${1.0 + 0.06 * u})` }}>
        {/* fondo más claro que antes (0.42): la pantalla de cierre salía casi negra (media 35/255) */}
        <FondoPlano shot={fondoShot} frames={fondoFrames} frameOverride={fondoFrames - 1} offset={fondoOffset} prev={fondoPrev} blur={18} brillo={0.66} escala={1.12} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(14,10,22,0.60) 0%, rgba(14,10,22,0.38) 45%, rgba(14,10,22,0.66) 100%)" }} />
      <div style={{
        position: "absolute", width: 1200, height: 1200, borderRadius: "50%", zIndex: 1,
        left: -300 + u * 900, top: -420 + Math.sin(u * Math.PI) * 160,
        background: "radial-gradient(circle, rgba(255,209,102,0.22) 0%, rgba(255,209,102,0) 62%)",
      }} />
      <div style={{ zIndex: 2, textAlign: "center", maxWidth: 960 }}>
        <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, letterSpacing: 7, color: "#ffd166", textTransform: "uppercase", marginBottom: 28, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
          Modo Carrera
        </div>
        <div style={{
          opacity: Math.min(1, 0.35 + head * 0.65),
          transform: `translateY(${(1 - head) * 36 + flota}px) scale(${(0.9 + 0.1 * head) * pulso})`,
          fontFamily: SANS_BLACK, fontWeight: 900, fontSize: fg, color: "#fff", textTransform: "uppercase",
          lineHeight: 1.04, letterSpacing: 0.4, textShadow: "0 8px 26px rgba(0,0,0,0.9), 0 2px 6px rgba(0,0,0,0.9)",
        }}>
          {cierre.grande}
        </div>
        <div style={{
          opacity: Math.min(1, sub),
          transform: `translateY(${(1 - sub) * 26}px)`,
          marginTop: 42, display: "inline-block",
          fontFamily: SANS, fontWeight: 800, fontSize: fp, color: "#fff", lineHeight: 1.25, letterSpacing: 0.5,
          padding: "22px 36px", borderRadius: 28,
          background: "rgba(10,8,16,0.72)", border: "2px solid rgba(255,209,102,0.45)",
          textShadow: "0 3px 12px rgba(0,0,0,0.9)",
        }}>
          {cierre.pequeno}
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
  const prev = plano > 1 ? guion.planos[plano - 2] : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      <Escena3D shot={shot} frames={frames} frameOverride={frame} prev={prev} />
    </AbsoluteFill>
  );
};

export const MotorGuion: React.FC<MotorGuionProps> = ({ guion, voces, intro, ruleta, decision: decisionVoz, cierre: cierreVoz }) => {
  const frameGlobal = useCurrentFrame();
  const introFrames = intro ? Math.max(1, Math.round(intro.duracion * FPS)) : 0;
  const ruletaFrames = ruleta ? Math.max(1, Math.round(ruleta.duracion * FPS)) : 0;
  const planos = guion.planos;
  const framesPorPlano = planos.map((p) => Math.max(1, Math.round(p.duracion * FPS)));
  const decision = guion.decision ?? null;
  const decisionFrames = decision ? Math.max(1, Math.round((decision.duracion ?? 3.5) * FPS)) : 0;
  const cierre = guion.cierre ?? null;
  const cierreFrames = cierre ? Math.max(1, Math.round((cierre.duracion ?? 2.5) * FPS)) : 0;
  const ruletaTras = ruleta ? ruleta.despues_de_plano : -1;

  // Línea de tiempo: el resumen inicial (intro) se superpone a los primeros fotogramas del plano 1,
  // así el plano ya está en movimiento detrás del texto; la ruleta va tras el plano que la decide.
  const inicioVisual: number[] = [];
  const visualFrames: number[] = [];
  const inicioVoz: number[] = [];
  let ruletaStart = -1;
  let cursor = 0;
  planos.forEach((_, i) => {
    inicioVisual[i] = cursor;
    visualFrames[i] = framesPorPlano[i] + (i === 0 ? introFrames : 0);
    inicioVoz[i] = cursor + (i === 0 ? introFrames : 0);
    cursor += visualFrames[i];
    if (ruleta && ruletaTras === i + 1) {
      ruletaStart = cursor;
      cursor += ruletaFrames;
    }
  });
  const inicioDecision = cursor;
  const inicioCierre = cursor;

  // Palabras globales (tiempo absoluto en segundos) para los subtítulos
  const words = React.useMemo(() => {
    const out: PalabraGlobal[] = [];
    voces.forEach((v, i) => {
      const ini = inicioVoz[i] / FPS;
      const p = planos[i];
      const marcas = [p.palabra_clave ?? "", ...(p.palabras_clave ?? [])].filter((m) => m && m.trim());
      for (const w of marcarClaves(v.words, marcas, `p${i}`)) out.push({ ...w, start: ini + w.start, end: ini + w.end });
    });
    return out.sort((a, b) => a.start - b.start);
  }, [voces, planos, inicioVoz.join(",")]);

  // Intervalos de voz (para bajar la música mientras habla el narrador)
  const spans = React.useMemo(() => {
    const out: [number, number][] = [];
    if (intro && intro.words.length) {
      out.push([intro.words[0].start, intro.words[intro.words.length - 1].end]);
    }
    if (ruleta && ruleta.words && ruleta.words.length) {
      const o = ruletaStart / FPS;
      out.push([o + ruleta.words[0].start, o + ruleta.words[ruleta.words.length - 1].end]);
    }
    voces.forEach((v, i) => {
      if (!v.words.length) return;
      const o = inicioVoz[i] / FPS;
      out.push([o + v.words[0].start, o + v.words[v.words.length - 1].end]);
    });
    return out;
  }, [intro, ruleta, voces, inicioVoz.join(","), ruletaStart]);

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
  // Sin subtítulos sobre otros textos de pantalla: resumen inicial, ruleta, pantalla A/B y cierre
  const ocultarSubs =
    (!!intro && frameGlobal < introFrames) ||
    (!!ruleta && ruletaStart >= 0 && frameGlobal >= ruletaStart && frameGlobal < ruletaStart + ruletaFrames) ||
    (!!decision && frameGlobal >= inicioDecision) ||
    (!!cierre && frameGlobal >= inicioCierre);
  const primerPlano = planos[0];
  const ultimoPlano = planos[planos.length - 1];
  const ruletaFondoIndice = ruleta ? ruletaTras - 1 : 0;
  const decisionVozAudio = decisionVoz?.audio ?? "";
  const cierreVozAudio = cierreVoz?.audio ?? "";

  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      {planos.map((shot, i) => {
        const frames = framesPorPlano[i];
        const voz = voces[i];
        const esVineta = shot.vineta != null;
        const conIntro = i === 0 && introFrames > 0;
        const capasAudio = (
          <>
            {voz && voz.audio && <Audio src={staticFile(voz.audio)} volume={1} />}
            {(shot.sfx ?? []).map((s, k) => {
              const def = SFX_AUDIO[s.nombre];
              if (!def) throw new Error(`Efecto desconocido en el motor: ${s.nombre}`);
              const from = Math.round((s.en ?? 0) * FPS);
              return (
                <Sequence key={k} from={from} durationInFrames={90}>
                  <Audio
                    src={staticFile(def.file)}
                    volume={
                      // el narrador manda: aplausos y ambiente casi desaparecen mientras habla
                      s.nombre === "aplauso" || s.nombre === "ambiente_tele"
                        ? (f: number) => {
                            const tg = (inicioVisual[i] + from + f) / FPS;
                            const habla = spans.some(([a, b]) => tg >= a - 0.2 && tg <= b + 0.2);
                            return (s.volumen ?? def.vol) * (habla ? 0.12 : 0.6);
                          }
                        : s.volumen ?? def.vol
                    }
                  />
                </Sequence>
              );
            })}
          </>
        );
        return (
          <Sequence key={i} from={inicioVisual[i]} durationInFrames={visualFrames[i]}>
            {esVineta
              ? <Vineta imagen={shot.vineta?.imagen ?? ""} frames={frames} />
              : <Escena3D shot={shot} frames={visualFrames[i]} offset={conIntro ? introFrames : 0} prev={i > 0 ? planos[i - 1] : null} />}
            {shot.tarjeta && <Tarjeta tarjeta={shot.tarjeta} />}
            {conIntro
              ? <Sequence from={introFrames} durationInFrames={frames}>{capasAudio}</Sequence>
              : capasAudio}
          </Sequence>
        );
      })}
      {ruleta && ruletaStart >= 0 && (
        <Sequence from={ruletaStart} durationInFrames={ruletaFrames}>
          <Ruleta
            ruleta={ruleta}
            frames={ruletaFrames}
            fondo={
              <FondoPlano
                shot={planos[ruletaFondoIndice]}
                frames={visualFrames[ruletaFondoIndice]}
                frameOverride={visualFrames[ruletaFondoIndice] - 1}
                offset={ruletaFondoIndice === 0 ? introFrames : 0}
                prev={ruletaFondoIndice > 0 ? planos[ruletaFondoIndice - 1] : null}
                blur={11} brillo={0.62} escala={1.14}
              />
            }
          />
          {ruleta.audio && <Audio src={staticFile(ruleta.audio)} volume={1} />}
        </Sequence>
      )}
      {decision && (
        <Sequence from={inicioDecision} durationInFrames={decisionFrames}>
          <Decision
            decision={decision}
            frames={decisionFrames}
            fondoShot={ultimoPlano}
            fondoFrames={visualFrames[planos.length - 1]}
            fondoOffset={planos.length === 1 ? introFrames : 0}
            fondoPrev={planos.length > 1 ? planos[planos.length - 2] : null}
          />
          {decisionVozAudio && <Audio src={staticFile(decisionVozAudio)} volume={1} />}
        </Sequence>
      )}
      {cierre && (
        <Sequence from={inicioCierre} durationInFrames={cierreFrames}>
          <Cierre
            cierre={cierre}
            frames={cierreFrames}
            fondoShot={ultimoPlano}
            fondoFrames={visualFrames[planos.length - 1]}
            fondoOffset={planos.length === 1 ? introFrames : 0}
            fondoPrev={planos.length > 1 ? planos[planos.length - 2] : null}
          />
          {cierreVozAudio && <Audio src={staticFile(cierreVozAudio)} volume={1} />}
        </Sequence>
      )}
      {intro && (
        <Sequence from={0} durationInFrames={introFrames}>
          <Intro intro={intro} frames={introFrames} />
          {intro.audio && <Audio src={staticFile(intro.audio)} volume={1} />}
        </Sequence>
      )}
      <Subtitulos words={words} oculto={ocultarSubs} />
      <EtiquetaSerie episodio={guion.episodio ?? 0} prueba={guion.prueba ?? false} />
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
    cierre: null,
    prueba: false,
  },
  voces: [],
};
