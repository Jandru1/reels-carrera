// Minicatálogo de animaciones REVISADAS (solo las cambiadas)
// Muestra cada animación ~2s con su nombre encima
import React, { useEffect, useLayoutEffect, useRef, useState, useMemo, useCallback } from "react";
import { AbsoluteFill, useCurrentFrame, continueRender, delayRender, cancelRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { MixamoActor, loadMixamoLibrary } from "./mixamoLib";
import bibliotecaData from "../../assets/mixamo/biblioteca.json";

const FPS = 30;
const SECS_PER_ANIM = 2;
const FRAMES_PER_ANIM = SECS_PER_ANIM * FPS;

// Solo las animaciones que cambiaron (nombres nuevos + modificadas)
const CHANGED_NAMES = [
  "toques_balon_1",
  "toques_balon_2",
  "toques_balon_3",
  "toques_balon_4",
  "toques_balon_espejo",
  "regate_ruleta",
  "recibir_entrada",
  "sentado",
  "desplazamiento_lateral_derecha",
  "desplazamiento_lateral_izquierda",
  "pateo_hacia_arriba",
  "pateo_lugar_1",
  "pateo_lugar_2",
];

const changedData = bibliotecaData.filter(e => CHANGED_NAMES.includes(e.nombre));
const TOTAL_ANIMS = changedData.length;
const TOTAL_FRAMES = TOTAL_ANIMS * FRAMES_PER_ANIM;

const YOFF = -0.040;
const CAM = { fov: 42, near: 0.1, far: 900, position: [0, 1.2, -5] as [number, number, number] };
const GL = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 };

const Ground: React.FC = () => {
  const geo = useMemo(() => new THREE.PlaneGeometry(40, 40), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: 0x2a4a2a, roughness: 1 }), []);
  return <primitive object={new THREE.Mesh(geo, mat)} dispose={null} position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} />;
};

const Lights: React.FC = () => (
  <>
    <hemisphereLight intensity={1} groundColor={0x3a3a4a} skyColor={0xffeedd} />
    <directionalLight position={[10, 15, 10]} intensity={2} castShadow />
    <ambientLight intensity={0.5} />
  </>
);

const Label: React.FC<{ text: string }> = ({ text }) => (
  <AbsoluteFill
    style={{
      display: "flex",
      justifyContent: "flex-start",
      alignItems: "center",
      paddingTop: 80,
      textAlign: "center",
      fontFamily: "monospace",
      fontSize: 36,
      color: "#fff",
      textShadow: "2px 2px 4px #000",
      pointerEvents: "none",
    }}
  >
    {text}
  </AbsoluteFill>
);

const CameraAim: React.FC = () => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.lookAt(0, 0.85, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
};

const Ready: React.FC<{ onReady: () => void }> = ({ onReady }) => {
  const done = useRef(false);
  useFrame(() => { if (!done.current) { done.current = true; onReady(); } });
  return null;
};

export const CatalogoRevisado: React.FC = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Carga biblioteca Mixamo revisada"));
  const [world, setWorld] = useState<{ actor: MixamoActor; rig: any } | null>(null);

  useEffect(() => {
    let alive = true;
    loadMixamoLibrary()
      .then(({ actor, rig }) => {
        if (alive) setWorld({ actor, rig });
      })
      .catch((e) => {
        console.error("CatalogoRevisado load error", e);
        // Un error NUNCA debe generar un vídeo: abortar el render con error claro
        if (alive) cancelRender(new Error(`CatalogoRevisado: fallo al cargar animaciones Mixamo: ${e instanceof Error ? e.message : String(e)}`));
      });
    return () => { alive = false; };
  }, [handle]);

  const release = useCallback(() => continueRender(handle), [handle]);

  const animIndex = Math.min(Math.floor(frame / FRAMES_PER_ANIM), TOTAL_ANIMS - 1);
  const localFrame = frame % FRAMES_PER_ANIM;
  const entry = changedData[animIndex];
  const clipName = entry.nombre;

  return (
    <AbsoluteFill style={{ backgroundColor: "#1a1a2e" }}>
      {world && (
        <ThreeCanvas width={1080} height={1920} camera={CAM} gl={GL}>
          <Ground />
          <Lights />
          <CameraAim />
          <ActorView actor={world.actor} clipName={clipName} localFrame={localFrame} entry={entry} />
          <Ready onReady={release} />
        </ThreeCanvas>
      )}
      <Label text={`${clipName}  (${entry.tipo === "bucle" ? "bucle" : "única"})  ${entry.duracion}s  ${entry.no_usar ? "⚠ NO USAR" : ""}`} />
      <AbsoluteFill
        style={{
          bottom: 60,
          left: 60,
          right: 60,
          height: 4,
          backgroundColor: "#333",
          position: "absolute",
          pointerEvents: "none",
        }}
      >
        <AbsoluteFill
          style={{
            width: `${((animIndex + localFrame / FRAMES_PER_ANIM) / TOTAL_ANIMS) * 100}%`,
            height: "100%",
            backgroundColor: "#a8ff00",
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          bottom: 30,
          left: 60,
          fontFamily: "monospace",
          fontSize: 20,
          color: "#888",
          pointerEvents: "none",
        }}
      >
        {animIndex + 1} / {TOTAL_ANIMS}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

type ActorViewProps = {
  actor: MixamoActor;
  clipName: string;
  localFrame: number;
  entry: typeof bibliotecaData[0];
};

const ActorView: React.FC<ActorViewProps> = ({ actor, clipName, localFrame, entry }) => {
  const { scene } = useThree();
  useMemo(() => { scene.fog = new THREE.Fog(0x1a1a2e, 10, 50); }, [scene]);

  actor.apply(localFrame, clipName, {
    startFrame: 0,
    containerPos: () => new THREE.Vector3(0, YOFF, 0),
    containerRot: () => new THREE.Euler(0, Math.PI, 0),
    center: true,
    gaze: { x: 0, y: -0.003 },
    expr: entry.nombre.includes("lamentarse") ? "triste" : entry.nombre.includes("celebrar") ? "celebracion" : "alegre",
  });
  if (actor.visible) actor.container.visible = true;
  return <primitive object={actor.container} dispose={null} />;
};

export const CATALOGO_REVISADO_META = { durationInFrames: TOTAL_FRAMES, fps: FPS, width: 1080, height: 1920 };