// Prueba de la opción B: muñeco V4 (mismo en las dos versiones) dentro de la escena 3D del campo al atardecer.
// PruebaB1 = animación por código (animB1.ts) · PruebaB2 = clips de Mixamo por FBXLoader (animB2.ts).
// Balón, cámara y red son idénticos en las dos versiones (timeline.ts / scene.ts).
// Viñeta (Panel): fotograma 133 del render 3D pasado a cómic con scripts/vineta_comic.py.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Field } from "./scene";
import { ActorB1 } from "./animB1";
import { ActorB2, loadB2 } from "./animB2";
import { TOTAL, FPS, SHOT, PANEL_FLASH, camApply, ballAt, NET_RIPPLE } from "./timeline";

type Actor = { root?: THREE.Group; apply(f: number): void; shadow: { x: number; z: number }; visible: boolean };

const World: React.FC<{ field: Field; actor: Actor }> = ({ field, actor }) => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();
  useMemo(() => { scene.fog = new THREE.Fog(0xee9c6c, 32, 230); }, [scene]);
  camApply(camera as THREE.PerspectiveCamera, frame);
  field.updateBall(ballAt(frame));
  field.setNet(NET_RIPPLE[frame], 1.6, 1.5);
  actor.apply(frame);
  if (actor.visible) field.updateActorShadow(actor.shadow.x, actor.shadow.z, 0);
  return <primitive object={field.root} dispose={null} />;
};

// Viñeta de cómic generada por código (scripts/vineta_comic.py) a partir del fotograma 133 del propio render 3D
// (momento del chute): mismo muñeco V4, con tinta, trama de puntos, líneas de velocidad y marco.
const Panel: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Img src={staticFile("prueba_B3D/05_vineta_chute_comic.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      {PANEL_FLASH.includes(frame) && <AbsoluteFill style={{ backgroundColor: "#fff" }} />}
    </AbsoluteFill>
  );
};

const GL = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 };
const CAM = { fov: 42, near: 0.1, far: 900, position: [0, 1.2, -5] as [number, number, number] };

export const PruebaB1: React.FC = () => {
  const frame = useCurrentFrame();
  const [world] = useState(() => {
    const field = new Field();
    const actor = new ActorB1();
    field.root.add(actor.root);
    return { field, actor };
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      <ThreeCanvas width={1080} height={1920} camera={CAM} gl={GL}>
        <World field={world.field} actor={world.actor} />
      </ThreeCanvas>
      {frame >= SHOT.PANEL && frame < SHOT.GOAL && <Panel />}
    </AbsoluteFill>
  );
};

const Ready: React.FC<{ onReady: () => void }> = ({ onReady }) => {
  const done = useRef(false);
  useFrame(() => { if (!done.current) { done.current = true; onReady(); } });
  return null;
};

export const PruebaB2: React.FC = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("FBX Mixamo (correr, chutar, celebrar)"));
  const [world, setWorld] = useState<{ field: Field; actor: ActorB2 } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    loadB2()
      .then((actor) => {
        const field = new Field();
        field.root.add(actor.container);
        if (alive) setWorld({ field, actor });
      })
      .catch((e) => { console.error("B2 load error", e); if (alive) { setErr(String(e)); continueRender(handle); } });
    return () => { alive = false; };
  }, [handle]);
  const release = useCallback(() => continueRender(handle), [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      {world && (
        <ThreeCanvas width={1080} height={1920} camera={CAM} gl={GL}>
          <World field={world.field} actor={world.actor} />
          <Ready onReady={release} />
        </ThreeCanvas>
      )}
      {err && <AbsoluteFill style={{ color: "#fff", fontSize: 36, padding: 40, fontFamily: "monospace" }}>{err}</AbsoluteFill>}
      {frame >= SHOT.PANEL && frame < SHOT.GOAL && <Panel />}
    </AbsoluteFill>
  );
};

export const B3D_META = { durationInFrames: TOTAL, fps: FPS };
