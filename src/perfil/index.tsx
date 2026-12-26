// Foto de perfil y plantilla de portada de Instagram. Punto de entrada propio para no tocar Root.tsx.
//   npx remotion still src/perfil/index.tsx FotoPerfil out/perfil/foto_perfil.png
//   npx remotion still src/perfil/index.tsx Portada out/perfil/portada_ejemplo.png --props='{"ep":2,"pregunta":"...","a":"...","b":"..."}'
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Still, registerRoot } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EstiloComic } from "../videos/motor/EstiloComic";
import { buildMuneco, MunecoConfig, PROTAGONISTA } from "../videos/variantes/muneco";
import hermano from "../../assets/reparto/hermano_madrid.json";

const TINTA = "#171019", COLOR_A = "#1f9e52", COLOR_B = "#e8344e";
const FUENTE = "'Avenir Next Condensed', 'Arial Narrow', Impact, sans-serif";

// Rótulo en la espalda, pegado a la camiseta (el protagonista no tiene nombre: es "TÚ")
const rotulo = (texto: string) => {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const x = c.getContext("2d")!;
  x.font = `900 210px ${FUENTE}`;
  x.textAlign = "center"; x.textBaseline = "middle";
  x.lineJoin = "round"; x.lineWidth = 22; x.strokeStyle = TINTA;
  x.strokeText(texto, 256, 140);
  x.fillStyle = "#a51d3c";
  x.fillText(texto, 256, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const Jugador: React.FC<{ altura: number; base: number; giro: number }> = ({ altura, base, giro }) => {
  const obj = useMemo(() => {
    const root = buildMuneco(PROTAGONISTA, "concentrado").root;
    const grupo = new THREE.Group();
    grupo.add(root);
    grupo.updateMatrixWorld(true);
    // la espalda se busca con un rayo desde atrás, a la altura de los omóplatos
    const caja = new THREE.Box3().setFromObject(root);
    const alto = caja.max.y - caja.min.y;
    const y = caja.min.y + alto * 0.63;
    const rayo = new THREE.Raycaster(new THREE.Vector3(0, y, -10), new THREE.Vector3(0, 0, 1));
    const golpe = rayo.intersectObject(root, true)[0];
    if (!golpe) throw new Error("No se encuentra la espalda del muñeco");
    const ancho = alto * 0.165;
    const geo = new THREE.PlaneGeometry(ancho, ancho / 2, 24, 1);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setZ(i, -((p.getX(i) / ancho) ** 2) * ancho * 0.2); // sigue la curva de la espalda
    const plano = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rotulo("TÚ"), alphaTest: 0.5 }));
    plano.position.set(0, y, golpe.point.z - alto * 0.006);
    plano.rotation.y = Math.PI;
    grupo.add(plano);
    const k = altura / alto;
    grupo.scale.setScalar(k);
    grupo.rotation.y = giro;
    grupo.position.y = base - caja.min.y * k;
    return grupo;
  }, [altura, base, giro]);
  return <primitive object={obj} />;
};

const Camara: React.FC = () => {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 0, 24);
    camera.lookAt(0, 0, 0);
  }, [camera]);
  return null;
};

// 1 unidad de escena = 100 px
const Escena: React.FC<{ w: number; h: number; altura: number; base: number; giro: number }> = ({ w, h, ...j }) => (
  <ThreeCanvas width={w} height={h} dpr={2} gl={{ antialias: true, alpha: true }}
    camera={{ fov: (2 * Math.atan(h / 200 / 24) * 180) / Math.PI, position: [0, 0, 24], near: 1, far: 200 }}>
    <Camara />
    <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.6]} />
    <directionalLight position={[-4, 6, 9]} intensity={2.2} color="#fff3e0" />
    <directionalLight position={[6, 3, -8]} intensity={1.8} color="#ffffff" />
    <Jugador {...j} />
    <EstiloComic />
  </ThreeCanvas>
);

// pares de tonos del fondo de rayos; el pelo es rubio, así que se evitan los amarillos
const FONDOS = { azul: ["#2a7de8", "#1c66cc"], verde: ["#2fae5a", "#23944a"], morado: ["#7a4be0", "#6537c4"] };
const rayos = (nombre: keyof typeof FONDOS) =>
  `repeating-conic-gradient(from 0deg at 50% 50%, ${FONDOS[nombre][0]} 0deg 9deg, ${FONDOS[nombre][1]} 9deg 18deg)`;

const FotoPerfil: React.FC<{ fondo: keyof typeof FONDOS }> = ({ fondo }) => (
  <AbsoluteFill style={{ background: rayos(fondo) }}>
    {/* plano de busto: Instagram recorta en círculo */}
    <Escena w={1080} h={1080} altura={19.5} base={-14.6} giro={Math.PI - 0.14} />
  </AbsoluteFill>
);

type PortadaProps = { ep: number; pregunta: string; a: string; b: string };

const texto: React.CSSProperties = {
  fontFamily: FUENTE, fontWeight: 900, color: "#fff", textTransform: "uppercase", textAlign: "center",
  WebkitTextStroke: `14px ${TINTA}`, paintOrder: "stroke fill",
};

const Opcion: React.FC<{ letra: string; texto: string; color: string; izq: number }> = ({ letra, texto: t, color, izq }) => (
  <div style={{ position: "absolute", left: izq, top: 1380, width: 476, height: 250, background: color, border: `10px solid ${TINTA}`, borderRadius: 28, boxShadow: `10px 12px 0 ${TINTA}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
    <div style={{ ...texto, fontSize: 104, lineHeight: 1 }}>{letra}</div>
    <div style={{ ...texto, fontSize: 54, lineHeight: 1.05, WebkitTextStroke: `9px ${TINTA}`, padding: "0 16px" }}>{t}</div>
  </div>
);

// Todo lo importante queda dentro del recorte central de la cuadrícula del perfil (1080x1440: y de 240 a 1680)
const Portada: React.FC<PortadaProps> = ({ ep, pregunta, a, b }) => (
  <AbsoluteFill style={{ background: rayos("azul") }}>
    <Escena w={1080} h={1920} altura={11.2} base={-7.3} giro={Math.PI - 0.14} />
    <div style={{ ...texto, position: "absolute", top: 270, left: 70, background: TINTA, fontSize: 70, padding: "6px 30px", borderRadius: 18, WebkitTextStroke: "0" }}>EP. {ep}</div>
    <div style={{ ...texto, position: "absolute", top: 385, left: 50, width: 980, fontSize: 118, lineHeight: 1.02 }}>{pregunta}</div>
    <Opcion letra="A" texto={a} color={COLOR_A} izq={48} />
    <Opcion letra="B" texto={b} color={COLOR_B} izq={556} />
  </AbsoluteFill>
);

// Retrato de cabeza y hombros (fondo transparente) para la tarjeta de jugador del motor:
//   npx remotion still src/perfil/index.tsx Retrato public/tarjeta/tu.png --props='{"quien":"tu"}'
const RETRATOS = { tu: PROTAGONISTA, hermano: hermano as unknown as MunecoConfig };

const Cabeza: React.FC<{ quien: keyof typeof RETRATOS }> = ({ quien }) => {
  const obj = useMemo(() => {
    const root = buildMuneco(RETRATOS[quien], "neutral").root;
    const grupo = new THREE.Group();
    grupo.add(root);
    grupo.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(root);
    const k = 17 / (caja.max.y - caja.min.y);
    grupo.scale.setScalar(k);
    grupo.rotation.y = -0.18;
    grupo.position.y = 3.05 - caja.max.y * k; // la coronilla queda cerca del borde superior
    return grupo;
  }, [quien]);
  return <primitive object={obj} />;
};

const Retrato: React.FC<{ quien: keyof typeof RETRATOS }> = ({ quien }) => (
  <AbsoluteFill>
    <ThreeCanvas width={600} height={600} dpr={2} gl={{ antialias: true, alpha: true }}
      camera={{ fov: (2 * Math.atan(3.2 / 24) * 180) / Math.PI, position: [0, 0, 24], near: 1, far: 200 }}>
      <Camara />
      <hemisphereLight args={["#fffaf1", "#b7b0a6", 1.6]} />
      <directionalLight position={[-4, 6, 9]} intensity={2.2} color="#fff3e0" />
      <directionalLight position={[6, 3, -8]} intensity={1.8} color="#ffffff" />
      <Cabeza quien={quien} />
      <EstiloComic />
    </ThreeCanvas>
  </AbsoluteFill>
);

const Root: React.FC = () => (
  <>
    <Still id="Retrato" component={Retrato} width={600} height={600} defaultProps={{ quien: "tu" as const }} />
    <Still id="FotoPerfil" component={FotoPerfil} width={1080} height={1080} defaultProps={{ fondo: "azul" as const }} />
    <Still id="Portada" component={Portada} width={1080} height={1920}
      defaultProps={{ ep: 1, pregunta: "¿Qué harías tú?", a: "Arriesgar", b: "Esperar" }} />
  </>
);

registerRoot(Root);
