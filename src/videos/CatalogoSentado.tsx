// Minicatálogo de animaciones de estar sentado (muñeco sobre un banco sencillo)
// Muestra cada animación 2,4 s con su nombre encima y una vista 3/4 para comprobar
// que la cadera encaja con el asiento.
import React, { useEffect, useLayoutEffect, useRef, useState, useMemo, useCallback } from "react";
import { AbsoluteFill, useCurrentFrame, continueRender, delayRender, cancelRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { MixamoActor, loadMixamoLibrary } from "./mixamoLib";
import bibliotecaData from "../../assets/mixamo/biblioteca.json";

const FPS = 30;
const SECS_PER_ANIM = 2.4;
const FRAMES_PER_ANIM = SECS_PER_ANIM * FPS;

// Solo las animaciones nuevas de estar sentado / sentarse / levantarse
const NAMES = [
  "sentado",
  "sentarse",
  "levantarse_silla",
  "sentado_aplaudir",
  "sentado_hablar",
  "sentado_hablar_2",
  "sentado_hablar_2_espejo",
  "sentado_celebrar",
  "sentado_gritar",
];

const sentadoData = NAMES.map((n) => {
  const e = bibliotecaData.find((x) => x.nombre === n);
  if (!e) throw new Error(`CatalogoSentado: falta '${n}' en biblioteca.json`);
  return e;
});
const TOTAL_ANIMS = sentadoData.length;
const TOTAL_FRAMES = TOTAL_ANIMS * FRAMES_PER_ANIM;

const YOFF = -0.040;
const K = 0.95 * 0.01; // cm -> m (mismo factor que MixamoActor)
// Altura de la superficie del asiento: la pelvis sentada queda ~0,42 m sobre el suelo
const SEAT_H = 0.40;
const SEAT_T = 0.055;
const SEAT_W = 0.95;
const SEAT_D = 0.44;

// Desplazamiento del contenedor para que la pelvis quede sobre el banco cuando está sentado
// (Stand To Sit termina con la pelvis en z local -43,9 cm; Sit To Stand empieza en +1,3 cm)
const ROOT_OFFSET_Z: Record<string, number> = {
  sentarse: -43.9 * K,
  levantarse_silla: 1.3 * K,
};

// Cámara por tipo de clip: más cerca para las de estar sentado, más lejos para las transiciones (incluyen de pie)
const CAM_SIT = { fov: 38, near: 0.1, far: 900, position: [1.6, 1.05, -2.8] as [number, number, number], aimY: 0.66 };
const CAM_TRANS = { fov: 38, near: 0.1, far: 900, position: [2.6, 1.35, -3.9] as [number, number, number], aimY: 0.82 };
// Desfase de inicio (frames) para los bucles largos: elegir un tramo con gestos visibles
const START_OFFSET: Record<string, number> = {
  sentado: 60,
  sentado_hablar: 180,
  sentado_hablar_2: 72,
  sentado_hablar_2_espejo: 72,
};
const GL = { antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 };

const Ground: React.FC = () => {
  const geo = useMemo(() => new THREE.PlaneGeometry(40, 40), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: 0x2a4a2a, roughness: 1 }), []);
  return <primitive object={new THREE.Mesh(geo, mat)} dispose={null} position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} />;
};

const Bench: React.FC = () => {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.8 }), []);
  const legMat = useMemo(() => new THREE.MeshStandardMaterial({ color: 0x6b4525, roughness: 0.85 }), []);
  const legH = SEAT_H + 0.04 - SEAT_T;
  return (
    <group>
      <mesh position={[0, SEAT_H - SEAT_T / 2, 0]} material={wood}>
        <boxGeometry args={[SEAT_W, SEAT_T, SEAT_D]} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx * 0.4, -0.04 + legH / 2, sz * 0.15]} material={legMat}>
            <boxGeometry args={[0.06, legH, 0.06]} />
          </mesh>
        ))
      )}
    </group>
  );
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

const CameraAim: React.FC<{ clipName: string }> = ({ clipName }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = clipName in ROOT_OFFSET_Z ? CAM_TRANS : CAM_SIT;
    camera.position.set(c.position[0], c.position[1], c.position[2]);
    (camera as THREE.PerspectiveCamera).fov = c.fov;
    camera.lookAt(0, c.aimY, 0);
    camera.updateProjectionMatrix();
  }, [camera, clipName]);
  return null;
};

const Ready: React.FC<{ onReady: () => void }> = ({ onReady }) => {
  const done = useRef(false);
  useFrame(() => { if (!done.current) { done.current = true; onReady(); } });
  return null;
};

export const CatalogoSentado: React.FC = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Carga biblioteca Mixamo sentado"));
  const [world, setWorld] = useState<{ actor: MixamoActor; rig: any } | null>(null);

  useEffect(() => {
    let alive = true;
    loadMixamoLibrary(NAMES)
      .then(({ actor, rig }) => {
        if (alive) setWorld({ actor, rig });
      })
      .catch((e) => {
        console.error("CatalogoSentado load error", e);
        // Un error NUNCA debe generar un vídeo: abortar el render con error claro
        if (alive) cancelRender(new Error(`CatalogoSentado: fallo al cargar animaciones Mixamo: ${e instanceof Error ? e.message : String(e)}`));
      });
    return () => { alive = false; };
  }, [handle]);

  const release = useCallback(() => continueRender(handle), [handle]);

  const animIndex = Math.min(Math.floor(frame / FRAMES_PER_ANIM), TOTAL_ANIMS - 1);
  const localFrame = frame % FRAMES_PER_ANIM;
  const entry = sentadoData[animIndex];
  const clipName = entry.nombre;

  return (
    <AbsoluteFill style={{ backgroundColor: "#1a1a2e" }}>
      {world && (
        <ThreeCanvas width={1080} height={1920} camera={{ fov: CAM_SIT.fov, near: CAM_SIT.near, far: CAM_SIT.far, position: CAM_SIT.position }} gl={GL}>
          <Ground />
          <Bench />
          <Lights />
          <CameraAim clipName={clipName} />
          <ActorView actor={world.actor} clipName={clipName} localFrame={localFrame} entry={entry} />
          <Ready onReady={release} />
        </ThreeCanvas>
      )}
      <Label text={`${clipName}  (${entry.enBucle ? "bucle" : "única"})  ${entry.duracion}s`} />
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

  const isTransition = clipName in ROOT_OFFSET_Z;
  const zoff = ROOT_OFFSET_Z[clipName] ?? 0;

  const tFrame = localFrame + (START_OFFSET[clipName] ?? 0);
  actor.apply(tFrame, clipName, {
    startFrame: 0,
    containerPos: () => new THREE.Vector3(0, YOFF, isTransition ? zoff : 0),
    containerRot: () => new THREE.Euler(0, Math.PI, 0),
    center: !isTransition,
    gaze: { x: 0, y: -0.003 },
    expr: entry.nombre.includes("celebrar") || entry.nombre.includes("gritar") || entry.nombre.includes("aplaudir")
      ? "celebracion"
      : "alegre",
  });
  if (actor.visible) actor.container.visible = true;
  return <primitive object={actor.container} dispose={null} />;
};

export const CATALOGO_SENTADO_META = { durationInFrames: TOTAL_FRAMES, fps: FPS, width: 1080, height: 1920 };
