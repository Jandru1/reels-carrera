// Personajes del reparto (muñeco V4) colocados en los escenarios:
//  - MunecoDePie: pose de reposo estática (buildMuneco), para planos fijos.
//  - PersonajeSentado: animación Mixamo de estar sentado (biblioteca) con la cadera ajustada al asiento.
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender } from "remotion";
import { useFrame } from "@react-three/fiber";
import { buildMuneco, Expr, MunecoConfig } from "../variantes/muneco";
import { MixamoActor, loadMixamoLibrary } from "../mixamoLib";
import { buildCamiseta16, sostenerCamiseta } from "./camiseta";
import { buildMovil, sostenerMovil } from "./movil";

export type ClipSentado =
  | "sentado" | "sentado_hablar" | "sentado_hablar_2" | "sentado_hablar_2_espejo"
  | "sentado_aplaudir" | "sentado_celebrar" | "sentado_gritar";

// Mismo anclaje que CatalogoSentado: con asiento de 0,40 m la pelvis apoya justo sobre él
export const SEAT_REF = 0.40;
const YOFF = -0.040;
// Desfase de inicio para los bucles largos (tramo con gestos visibles)
const START_OFFSET: Record<string, number> = {
  sentado: 60,
  sentado_hablar: 180,
  sentado_hablar_2: 72,
  sentado_hablar_2_espejo: 72,
  sentado_gritar: 30,
};

export const MunecoDePie: React.FC<{
  cfg: MunecoConfig; expr?: Expr; position?: [number, number, number]; yaw?: number; escala?: number;
}> = ({ cfg, expr = "alegre", position = [0, 0, 0], yaw = 0, escala = 1 }) => {
  const root = useMemo(() => buildMuneco(cfg, expr).root, [cfg, expr]);
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={escala}>
      <primitive object={root} dispose={null} />
    </group>
  );
};

const Ready: React.FC<{ onReady: () => void }> = ({ onReady }) => {
  const done = useRef(false);
  useFrame(() => { if (!done.current) { done.current = true; onReady(); } });
  return null;
};

// ---- Luz de personaje (idea 6): borde cálido por el lado del sol, borde frío por el lado opuesto y
// un pequeño resplandor interior en la cabeza. No cambia la cara ni la geometría del muñeco. ----
// Dirección horizontal (x, z) hacia la luz principal de cada escenario (la del sol / ventana cálida).
export const SOL_ESCENARIO: Record<string, [number, number]> = {
  CampoPueblo: [0.14, 0.99],
  CampoClub: [0.14, 0.99],
  GradaPueblo: [0.14, 0.99],
  CasaFamiliar: [0.75, 0.66],
  Vestuario: [-0.99, -0.11],
  EstadioGrande: [0.06, -1.0],
  SalaPrensa: [-0.71, -0.71],
};

export const LuzPersonaje: React.FC<{
  position: [number, number, number];
  /** yaw del personaje (para saber hacia dónde está su cara) */
  yaw?: number;
  /** dirección horizontal (x, z) hacia el sol en el mundo */
  haciaSol?: [number, number];
  /** posición de la cámara del plano: el borde va por detrás del personaje para no ensuciar la cara */
  camara?: [number, number, number];
  escala?: number;
  /** 0 = sin luz, 1 = normal */
  fuerza?: number;
}> = ({ position, yaw = 0, haciaSol = [0.6, 0.8], camara, escala = 1, fuerza = 1 }) => {
  const rim = useRef<THREE.SpotLight>(null);
  const kicker = useRef<THREE.SpotLight>(null);
  const tgtRim = useMemo(() => new THREE.Object3D(), []);
  const tgtKicker = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (rim.current) rim.current.target = tgtRim;
    if (kicker.current) kicker.current.target = tgtKicker;
  }, [tgtRim, tgtKicker]);
  const l = Math.hypot(haciaSol[0], haciaSol[1]) || 1;
  const sx = haciaSol[0] / l, sz = haciaSol[1] / l;
  const e = escala;
  const cy = 1.22 * e; // pecho / cuello
  // eje personaje → cámara en horizontal
  let cx = camara ? camara[0] - position[0] : 0;
  let cz = camara ? camara[2] - position[2] : 1;
  const cl = Math.hypot(cx, cz) || 1;
  cx /= cl; cz /= cl;
  // lado del sol respecto a ese eje (producto cruzado en el plano xz)
  const lado = cx * sz - cz * sx >= 0 ? 1 : -1;
  // detrás del personaje (opuesto a la cámara), girado 66° hacia el lado del sol (cálido) o al contrario (frío)
  const gira = (ang: number) => {
    const bx = -cx, bz = -cz, c = Math.cos(ang), s = Math.sin(ang);
    return [bx * c + bz * s, -bx * s + bz * c] as const;
  };
  const [rx, rz] = gira(1.15 * lado);
  const [kx, kz] = gira(-1.15 * lado);
  // resplandor interior suave: una luz muy débil delante de la cara
  const fwd = [-Math.sin(yaw), -Math.cos(yaw)] as const;
  return (
    <group position={position}>
      <primitive object={tgtRim} position={[0, cy + 0.12 * e, 0]} />
      <primitive object={tgtKicker} position={[0, cy + 0.22 * e, 0]} />
      {/* rim cálido desde el lado del sol (detrás y arriba) */}
      <spotLight ref={rim} position={[rx * 1.45 * e, cy + 0.62 * e, rz * 1.45 * e]} color="#ffd8a8"
        intensity={2.6 * fuerza * e * e} distance={5 * e} angle={0.62} penumbra={0.9} decay={1.5} />
      {/* kicker frío por el lado opuesto (también detrás) */}
      <spotLight ref={kicker} position={[kx * 1.35 * e, cy + 0.3 * e, kz * 1.35 * e]} color="#8fb4ff"
        intensity={1.1 * fuerza * e * e} distance={4.5 * e} angle={0.62} penumbra={0.9} decay={1.5} />
      {/* resplandor interior: luz cálida muy tenue delante de la cara */}
      <pointLight position={[fwd[0] * 0.42 * e, 1.48 * e, fwd[1] * 0.42 * e]} color="#ffe2bd"
        intensity={0.03 * fuerza * e * e} distance={0.9 * e} decay={2} />
    </group>
  );
};

export type PiesPose = { left: THREE.Vector3; right: THREE.Vector3 };

/** Posición de los pies en el espacio local del grupo del personaje (pies = tobillos) */
const leerPies = (actor: MixamoActor): PiesPose => ({
  left: actor.boneParentPos("LeftFoot"),
  right: actor.boneParentPos("RightFoot"),
});

/** Posturas de pie por código sobre un clip de la biblioteca (ver MixamoActor.ponerDePie). */
export const DE_PIE: Record<string, { clip: string; dePie: "entero" | "piernas" }> = {
  de_pie: { clip: "quieto_2", dePie: "entero" },
  de_pie_hablando: { clip: "hablar_1", dePie: "piernas" },
};

/** Personaje de pie con un clip de la biblioteca Mixamo (bucle o acción única). */
export const PersonajeAnimado: React.FC<{
  cfg: MunecoConfig; clip: string; expr?: Expr;
  position: [number, number, number]; yaw?: number; cabezaYaw?: number; frame?: number; escala?: number;
  /** Devuelve las posiciones de los pies (en local del personaje) para el frame actual y los de muestra */
  onPies?: (frame: number, pies: PiesPose) => void;
  framesMuestra?: number[];
  /** aviso al padre cuando el actor termina de cargar (para recalcular el balón en el mismo render) */
  onListo?: () => void;
  /** segunda animación que arranca en el frame `desde`, fundida con la primera */
  luego?: { clip: string; desde: number };
}> = ({ cfg, clip: nombreClip, expr = "alegre", position, yaw = 0, cabezaYaw = 0, frame = 0, escala = 1, onPies, framesMuestra, onListo, luego }) => {
  const clip = DE_PIE[nombreClip]?.clip ?? nombreClip;
  const [handle] = useState(() => delayRender(`Mixamo ${cfg.nombre} · ${clip}`));
  const [actor, setActor] = useState<MixamoActor | null>(null);

  useEffect(() => {
    let alive = true;
    loadMixamoLibrary(luego ? [clip, luego.clip] : [clip], { cfg, expr })
      .then(({ actor }) => { if (alive) { setActor(actor); onListo?.(); } })
      .catch((e) => {
        console.error("PersonajeAnimado load error", e);
        if (alive) cancelRender(new Error(`Escenarios: fallo al cargar '${clip}' de ${cfg.nombre}: ${e instanceof Error ? e.message : String(e)}`));
      });
    return () => { alive = false; };
  }, [cfg, clip, luego?.clip, expr, onListo]);

  if (actor) {
    const opts = {
      startFrame: 0,
      containerPos: () => new THREE.Vector3(0, -0.040 / escala, 0),
      containerRot: () => new THREE.Euler(0, Math.PI, 0),
      center: true,
      expr,
      gaze: { x: 0, y: -0.003 },
      dePie: DE_PIE[nombreClip]?.dePie,
    };
    const posar = () => {
      actor.apply(frame, clip, opts);
      if (!luego || frame < luego.desde) return;
      const peso = Math.min(1, (frame - luego.desde + 1) / 8);
      const antes = new Map<string, THREE.Quaternion>();
      if (peso < 1) actor.bones.forEach((b, n) => antes.set(n, b.quaternion.clone()));
      actor.apply(frame, luego.clip, { ...opts, dePie: undefined, startFrame: luego.desde });
      if (peso < 1) actor.bones.forEach((b, n) => { const a = antes.get(n); if (a) b.quaternion.slerp(a, 1 - peso); });
    };
    posar();
    actor.container.visible = true;
    if (onPies) {
      onPies(frame, leerPies(actor));
      for (const sf of framesMuestra ?? []) {
        if (sf === frame) continue;
        actor.apply(sf, clip, opts);
        onPies(sf, leerPies(actor));
      }
      posar();
    }
    actor.girarCabeza(cabezaYaw);
  }

  return (
    <group position={position} rotation={[0, yaw, 0]} scale={escala}>
      {actor && (
        <>
          <primitive object={actor.container} dispose={null} />
          <Ready onReady={() => continueRender(handle)} />
        </>
      )}
    </group>
  );
};

/** Personaje sentado con un clip de la biblioteca Mixamo. `seatTop` = altura de la superficie del asiento. */
export const PersonajeSentado: React.FC<{
  cfg: MunecoConfig; clip: ClipSentado; expr?: Expr;
  position: [number, number, number]; yaw?: number; cabezaYaw?: number; seatTop: number; frame?: number; escala?: number; onListo?: () => void;
  /** Objeto que sujeta con las dos manos delante del pecho (pose de brazos por código sobre el clip) */
  sostiene?: "camiseta16" | "movil" | "movil_pasa";
}> = ({ cfg, clip, expr = "alegre", position, yaw = 0, cabezaYaw = 0, seatTop, frame = 0, escala = 1, onListo, sostiene }) => {
  const [handle] = useState(() => delayRender(`Mixamo ${cfg.nombre} · ${clip}`));
  const [actor, setActor] = useState<MixamoActor | null>(null);
  const prop = useMemo(() => (sostiene === "camiseta16" ? buildCamiseta16() : sostiene ? buildMovil() : null), [sostiene]);

  useEffect(() => {
    let alive = true;
    loadMixamoLibrary([clip], { cfg, expr })
      .then(({ actor }) => { if (alive) { setActor(actor); onListo?.(); } })
      .catch((e) => {
        console.error("PersonajeSentado load error", e);
        if (alive) cancelRender(new Error(`Escenarios: fallo al cargar '${clip}' de ${cfg.nombre}: ${e instanceof Error ? e.message : String(e)}`));
      });
    return () => { alive = false; };
  }, [cfg, clip, expr, onListo]);

  // Aplicar pose antes de dibujar
  if (actor) {
    const tFrame = frame + (START_OFFSET[clip] ?? 0);
    const yOff = YOFF + (seatTop - SEAT_REF) * escala;
    actor.apply(tFrame, clip, {
      startFrame: 0,
      containerPos: () => new THREE.Vector3(0, yOff / escala, 0),
      containerRot: () => new THREE.Euler(0, Math.PI, 0),
      center: true,
      expr,
      gaze: { x: 0, y: -0.003 },
    });
    actor.container.visible = true;
    actor.girarCabeza(cabezaYaw);
    if (prop && sostiene === "camiseta16") sostenerCamiseta(actor, prop, frame, yaw);
    else if (prop) sostenerMovil(actor, prop, frame, sostiene === "movil_pasa");
  }

  return (
    <group position={position} rotation={[0, yaw, 0]} scale={escala}>
      {actor && (
        <>
          <primitive object={actor.container} dispose={null} />
          {prop && <primitive object={prop} dispose={null} />}
          <Ready onReady={() => continueRender(handle)} />
        </>
      )}
    </group>
  );
};
