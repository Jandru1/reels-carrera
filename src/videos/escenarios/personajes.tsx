// Personajes del reparto (muñeco V4) colocados en los escenarios:
//  - MunecoDePie: pose de reposo estática (buildMuneco), para planos fijos.
//  - PersonajeSentado: animación Mixamo de estar sentado (biblioteca) con la cadera ajustada al asiento.
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender } from "remotion";
import { useFrame } from "@react-three/fiber";
import { buildMuneco, Expr, MunecoConfig } from "../variantes/muneco";
import { MixamoActor, loadMixamoLibrary } from "../mixamoLib";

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

export type PiesPose = { left: THREE.Vector3; right: THREE.Vector3 };

/** Posición de los pies en el espacio local del grupo del personaje (pies = tobillos) */
const leerPies = (actor: MixamoActor): PiesPose => ({
  left: actor.boneParentPos("LeftFoot"),
  right: actor.boneParentPos("RightFoot"),
});

/** Personaje de pie con un clip de la biblioteca Mixamo (bucle o acción única). */
export const PersonajeAnimado: React.FC<{
  cfg: MunecoConfig; clip: string; expr?: Expr;
  position: [number, number, number]; yaw?: number; cabezaYaw?: number; frame?: number; escala?: number;
  /** Devuelve las posiciones de los pies (en local del personaje) para el frame actual y los de muestra */
  onPies?: (frame: number, pies: PiesPose) => void;
  framesMuestra?: number[];
  /** aviso al padre cuando el actor termina de cargar (para recalcular el balón en el mismo render) */
  onListo?: () => void;
}> = ({ cfg, clip, expr = "alegre", position, yaw = 0, cabezaYaw = 0, frame = 0, escala = 1, onPies, framesMuestra, onListo }) => {
  const [handle] = useState(() => delayRender(`Mixamo ${cfg.nombre} · ${clip}`));
  const [actor, setActor] = useState<MixamoActor | null>(null);

  useEffect(() => {
    let alive = true;
    loadMixamoLibrary([clip], { cfg, expr })
      .then(({ actor }) => { if (alive) { setActor(actor); onListo?.(); } })
      .catch((e) => {
        console.error("PersonajeAnimado load error", e);
        if (alive) cancelRender(new Error(`Escenarios: fallo al cargar '${clip}' de ${cfg.nombre}: ${e instanceof Error ? e.message : String(e)}`));
      });
    return () => { alive = false; };
  }, [cfg, clip, expr, onListo]);

  if (actor) {
    const opts = {
      startFrame: 0,
      containerPos: () => new THREE.Vector3(0, -0.040 / escala, 0),
      containerRot: () => new THREE.Euler(0, Math.PI, 0),
      center: true,
      expr,
      gaze: { x: 0, y: -0.003 },
    };
    actor.apply(frame, clip, opts);
    actor.container.visible = true;
    if (onPies) {
      onPies(frame, leerPies(actor));
      for (const sf of framesMuestra ?? []) {
        if (sf === frame) continue;
        actor.apply(sf, clip, opts);
        onPies(sf, leerPies(actor));
      }
      actor.apply(frame, clip, opts);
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
}> = ({ cfg, clip, expr = "alegre", position, yaw = 0, cabezaYaw = 0, seatTop, frame = 0, escala = 1, onListo }) => {
  const [handle] = useState(() => delayRender(`Mixamo ${cfg.nombre} · ${clip}`));
  const [actor, setActor] = useState<MixamoActor | null>(null);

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
