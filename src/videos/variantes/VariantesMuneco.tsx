// Hojas de aprobación (imagen fija 1080x1920): el protagonista (16 años, rubio, camiseta blanca con cuello granate,
// pantalón corto azul, medias blancas y zapatillas negras) en variantes de más a menos caricaturesca.
// Cada variante se ve de frente y de perfil. Todo es geometría three.js construida por código; nada animado.
// 1 unidad de escena = 100 px de la hoja; cámara a 54,4 unidades con fov 20º (casi ortográfica).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Rig, timed } from "./rig";
import { buildV1 } from "./v1Juguete";
import { buildV2 } from "./v2Intermedia";
import { buildV3 } from "./v3Indie";
import { buildV4 } from "./v4RealIntermedia";
import { buildV5 } from "./v5RealIndie";

export const W = 1080, H = 1920;
const PXU = 100;
const FOV = 20;
const CAM_D = H / PXU / (2 * Math.tan((FOV * Math.PI) / 360));
const COL_FRONT = 296, COL_PROFILE = 776;
const px2w = (px: number) => (px - W / 2) / PXU;
const py2w = (py: number) => (H / 2 - py) / PXU;
const fmt = (ms: number) => `${ms.toFixed(ms < 10 ? 1 : 0).replace(".", ",")} ms`;

type Variant = { key: string; tag: string; name: string; sub: string; build: () => Rig };
type SheetCfg = { title: string; sub: string; variants: Variant[]; head: number; rowH: number; baseOff: number; figH: number };

const SHEET_3: SheetCfg = {
  title: "EL PROTAGONISTA · TRES VARIANTES DEL MUÑECO 3D",
  sub: "16 años · rubio · camiseta blanca con cuello granate · pantalón corto azul · medias blancas · zapatillas negras",
  variants: [
    { key: "v1", tag: "V1", name: "JUGUETE", sub: "tipo Wii Sports · cabeza grande y redonda (~2,8 cabezas) · formas muy simples · articulaciones de bola a la vista", build: buildV1 },
    { key: "v2", tag: "V2", name: "INTERMEDIA", sub: "cabeza más pequeña (~4,4 cabezas) · cuerpo atlético con forma · cejas, nariz y orejas sencillas", build: buildV2 },
    { key: "v3", tag: "V3", name: "ESTILIZADA · INDIE", sub: "casi realista (~6,8 cabezas) · hombros, cintura y piernas con forma · sin detalle realista", build: buildV3 },
  ],
  head: 122, rowH: 594, baseOff: 452, figH: 452,
};

const SHEET_PLUS: SheetCfg = {
  title: "EL PROTAGONISTA · VERSIONES MEJORADAS (V4 · V5)",
  sub: "16 años · rubio · camiseta blanca con cuello granate · pantalón corto azul · medias blancas · zapatillas negras",
  variants: [
    { key: "v4", tag: "V4", name: "INTERMEDIA + REALISTA", sub: "base V2 (~4,6 cabezas) · pelo peinado de lado · cara expresiva · articulaciones integradas · pantalón casi hasta la rodilla", build: buildV4 },
    { key: "v5", tag: "V5", name: "INDIE + REALISTA", sub: "base V3 (~6,8 cabezas) · pelo peinado de lado · cara expresiva · cuerpo uniforme sin bolas · pantalón casi hasta la rodilla", build: buildV5 },
  ],
  head: 130, rowH: 730, baseOff: 600, figH: 600,
};

type Placed = { rig: Rig; front: { root: THREE.Object3D; w: number }; profile: { root: THREE.Object3D; w: number } };

const CamRig: React.FC = () => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV; cam.near = 1; cam.far = 200;
    cam.position.set(0, 0, CAM_D); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera]);
  return null;
};

const Lights: React.FC = () => (
  <>
    <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.25]} />
    <directionalLight position={[-3.2, 7.5, 9]} intensity={2.3} color="#fff3e0" />
    <directionalLight position={[6.5, 1.5, 8]} intensity={0.85} color="#d9e4ff" />
    <directionalLight position={[3, 6, -9]} intensity={1.7} color="#ffffff" />
    <directionalLight position={[-5, 3, -7]} intensity={0.9} color="#ffe9d2" />
  </>
);

const Scene: React.FC<{ placed: Placed[] }> = ({ placed }) => (
  <>
    <CamRig />
    <Lights />
    {placed.map((p) => (
      <React.Fragment key={p.rig.root.name || p.front.root.uuid}>
        <primitive object={p.front.root} />
        <primitive object={p.profile.root} />
      </React.Fragment>
    ))}
  </>
);

const Caption: React.FC<{ x: number; y: number; text: string }> = ({ x, y, text }) => (
  <div style={{ position: "absolute", left: x - 100, width: 200, top: y, textAlign: "center", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 3.2, color: "rgba(36,23,38,0.5)" }}>{text}</div>
);

const Sheet: React.FC<{ cfg: SheetCfg }> = ({ cfg }) => {
  const [times, setTimes] = useState<Record<string, number>>({});
  const rowTop = (r: number) => cfg.head + r * cfg.rowH;
  const targetH = cfg.figH / PXU;
  const placed = useMemo<Placed[]>(() => {
    const log: Record<string, number> = {};
    const built = cfg.variants.map((v) => ({ v, rig: timed(v.key, v.build, log) }));
    setTimes(log);
    const place = (obj: THREE.Object3D, row: number, colX: number, angleY: number) => {
      obj.rotation.set(0, angleY, 0);
      // de perfil: pies paralelos (sin el giro hacia fuera) para que las zapatillas no se crucen en la vista lateral
      if (angleY !== 0) obj.traverse((o) => { if (o.name.startsWith("ankle")) o.rotation.y = 0; });
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      obj.scale.setScalar(targetH / (box.max.y - box.min.y));
      obj.updateMatrixWorld(true);
      box.setFromObject(obj);
      const cx = (box.min.x + box.max.x) / 2;
      obj.position.set(px2w(colX) - cx, py2w(rowTop(row) + cfg.baseOff) - box.min.y, 0);
      obj.updateMatrixWorld(true);
      box.setFromObject(obj);
      return box.max.x - box.min.x;
    };
    return built.map(({ v, rig }, i) => {
      rig.root.name = v.key + "_frente";
      const prof = rig.root.clone(true);
      prof.name = v.key + "_perfil";
      const wf = place(rig.root, i, COL_FRONT, 0);
      const wp = place(prof, i, COL_PROFILE, Math.PI / 2);
      return { rig, front: { root: rig.root, w: wf }, profile: { root: prof, w: wp } };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const n = cfg.variants.length;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #f6f3ee 0%, #efeae2 55%, #e6e0d6 100%)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 26% at 50% 22%, rgba(255,255,255,0.75), rgba(255,255,255,0) 70%)" }} />
      {placed.map((p, i) => [p.front, p.profile].map((f, j) => {
        const colX = j === 0 ? COL_FRONT : COL_PROFILE;
        const wpx = f.w * PXU;
        return (
          <div key={i + "_" + j} style={{ position: "absolute", left: colX - wpx * 0.62, width: wpx * 1.24, top: rowTop(i) + cfg.baseOff - 13, height: 30, background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(48,36,30,0.36) 0%, rgba(48,36,30,0.18) 45%, rgba(48,36,30,0) 72%)", borderRadius: "50%" }} />
        );
      }))}
      {Array.from({ length: n - 1 }, (_, k) => k + 1).map((r) => (
        <div key={r} style={{ position: "absolute", left: 56, width: W - 112, top: rowTop(r) - 24, height: 1, background: "rgba(36,23,38,0.13)" }} />
      ))}

      <AbsoluteFill>
        <ThreeCanvas width={W} height={H} dpr={2} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }} camera={{ fov: FOV, position: [0, 0, CAM_D], near: 1, far: 200 }}>
          <Scene placed={placed} />
        </ThreeCanvas>
      </AbsoluteFill>

      <div style={{ position: "absolute", top: 40, width: W, textAlign: "center", fontSize: 35, fontWeight: 800, letterSpacing: 0.4, color: "#241726" }}>{cfg.title}</div>
      <div style={{ position: "absolute", top: 92, width: W, textAlign: "center", fontSize: 18.5, fontWeight: 500, color: "rgba(36,23,38,0.62)" }}>{cfg.sub}</div>

      {cfg.variants.map((v, r) => {
        const top = rowTop(r);
        const ms = times[v.key];
        return (
          <React.Fragment key={v.key}>
            <Caption x={COL_FRONT} y={top + cfg.baseOff + 4} text="FRENTE" />
            <Caption x={COL_PROFILE} y={top + cfg.baseOff + 4} text="PERFIL" />
            <div style={{ position: "absolute", left: 56, top: top + cfg.baseOff + 38, display: "flex", alignItems: "center", gap: 14, whiteSpace: "nowrap" }}>
              <div style={{ padding: "4px 12px 4px 13px", borderRadius: 8, background: "#241726", color: "#f7f2e8", fontSize: 21, fontWeight: 800, letterSpacing: 1.5 }}>{v.tag}</div>
              <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: 0.8, color: "#241726" }}>{v.name}</div>
            </div>
            <div style={{ position: "absolute", left: 56, top: top + cfg.baseOff + 80, fontSize: 18, fontWeight: 500, color: "rgba(36,23,38,0.66)", whiteSpace: "nowrap" }}>{v.sub}</div>
            <div style={{ position: "absolute", right: 56, top: top + cfg.baseOff + 42, fontSize: 17, fontWeight: 600, color: "rgba(36,23,38,0.5)", fontVariantNumeric: "tabular-nums" }}>{ms !== undefined ? `geometría generada en ${fmt(ms)}` : ""}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

export const VariantesMuneco: React.FC = () => <Sheet cfg={SHEET_3} />;
export const VariantesMunecoPlus: React.FC = () => <Sheet cfg={SHEET_PLUS} />;
