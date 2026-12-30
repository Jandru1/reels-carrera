// Escenario: casa familiar (salón con sofá, mesa baja, tele para ver jugar a tu hermano, lámpara,
// cuadro y planta). Muebles reales CC0 de KayKit Furniture Bits (glTF, sin contorno de tinta) con
// escala calibrada contra el muñeco (1,78 m): el sofá mide 2,4 m de ancho y su asiento queda a 0,40 m
// del suelo, la altura exacta a la que el muñeco sentado apoya los pies en el suelo.
// Parámetros: hora ("atardecer" | "noche": luz de la ventana y lámpara) y publico (sin efecto).
import React, { useEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile, getInputProps } from "remotion";
import * as THREE from "three";
import { cv, EscenarioProps, emat, mat, rng, tex, ventanaCanvas } from "./comun";
import { Mueble } from "./muebles";

// ---- colocación del sofá y de la tele (una sola fuente para el escenario y los encuadres) ----
// El sofá (KayKit couch_pillows, frente hacia +Z del modelo) está girado para mirar a la tele.
const SOFA_POS = { x: -0.25, z: 1.15 };
const TV_POS: [number, number, number] = [-2.5, 0, 0.55];
const dirSofaTele = (() => {
  const dx = TV_POS[0] - SOFA_POS.x, dz = TV_POS[2] - SOFA_POS.z;
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l] as const;
})();
export const SOFA = (() => {
  const escala = 0.8;
  const x = SOFA_POS.x, z = SOFA_POS.z, seatTop = 0.4;
  // yaw del muñeco mirando a la tele (su frente es -sin/-cos) y giro del mueble (su frente es +sin/+cos)
  const yaw = Math.atan2(-dirSofaTele[0], -dirSofaTele[1]);
  const yawMueble = Math.atan2(dirSofaTele[0], dirSofaTele[1]);
  // plazas: en el modelo (unidades KayKit × escala) la pelvis va en x = ±0,50 y z = 0,45, en el borde
  // delantero del cojín (el asiento es muy hondo: así las piernas cuelgan por delante y los pies
  // llegan al suelo sin clavarse en el cojín)
  const plaza = (lx: number, lz: number) => ({
    x: x + (lx * Math.cos(yawMueble) + lz * Math.sin(yawMueble)) * escala,
    z: z + (-lx * Math.sin(yawMueble) + lz * Math.cos(yawMueble)) * escala,
  });
  return {
    x, z, yaw, yawMueble, escala, seatTop,
    asientos: [plaza(0.5, 0.45), plaza(-0.5, 0.45)], // [0] a la derecha del que se sienta (madre), [1] padre
  };
})();
export const TV_YAW = Math.atan2(-dirSofaTele[0], -dirSofaTele[1]); // la pantalla mira hacia el sofá

// Retransmisión de la tele. Dos programas posibles (`tele` en el encuadre):
//  - "partido": render real del estadio grande con tu hermano jugando (public/motor/tele_estadio.png,
//    composición TeleEstadio) más un marcador sencillo encima (2 - 0, 67', EN DIRECTO, LIGA · JORNADA 12).
//  - "prensa": la rueda de prensa de presentación de tu hermano (public/motor/tele_prensa.png, composición
//    TelePrensa), que ya trae sus propios rótulos.
export type TelePrograma = "partido" | "prensa";
const teleCanvas = (img: HTMLImageElement, tipo: TelePrograma) => {
  const [c, g] = cv(1024, 576);
  if (tipo === "prensa") {
    // la rueda de prensa tiene fondo azul muy oscuro y el plano de la tele salía oscuro (aviso de luminancia):
    // se levantan los tonos oscuros sin quemar los blancos, como una pantalla encendida
    g.drawImage(img, 0, 0, 1024, 576);
    const d = g.getImageData(0, 0, 1024, 576);
    const px = d.data;
    const k = 0.16;
    for (let i = 0; i < px.length; i += 4) {
      px[i] = px[i] * (1 - k) + 255 * k;
      px[i + 1] = px[i + 1] * (1 - k) + 255 * k;
      px[i + 2] = px[i + 2] * (1 - k) + 255 * k;
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  g.drawImage(img, 0, 0, 1024, 576);
  // marcador arriba a la izquierda: escudo blanco (local), escudo dorado (visitante) y 2 - 0
  g.fillStyle = "rgba(10,14,24,0.88)"; g.fillRect(28, 20, 300, 62);
  g.fillStyle = "#f7f5ef"; g.fillRect(46, 34, 34, 34);
  g.fillStyle = "#d4af37"; g.fillRect(276, 34, 34, 34);
  g.fillStyle = "#fff"; g.font = "bold 42px Arial, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("2 - 0", 104, 53);
  g.fillStyle = "#ffd24a"; g.font = "bold 24px Arial, sans-serif"; g.fillText("67'", 190, 54);
  // EN DIRECTO arriba a la derecha
  g.fillStyle = "rgba(10,14,24,0.82)"; g.fillRect(786, 20, 210, 52);
  g.fillStyle = "#ff4d4d"; g.beginPath(); g.arc(814, 46, 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff"; g.font = "bold 28px Arial, sans-serif"; g.fillText("EN DIRECTO", 836, 47);
  // banda inferior
  g.fillStyle = "rgba(10,14,24,0.72)"; g.fillRect(0, 524, 1024, 52);
  g.fillStyle = "#ffd24a"; g.font = "bold 28px Arial, sans-serif"; g.textAlign = "left"; g.fillText("LIGA · JORNADA 12", 32, 551);
  return c;
};

const K = "muebles/kaykit/";

export const CasaFamiliar: React.FC<EscenarioProps & { tele?: TelePrograma }> = ({ hora = "atardecer", tele = "partido" }) => {
  const noche = hora === "noche";
  const floorTex = useMemo(() => tex(maderaCanvas(), 4, 4), []);
  // textura de la tele: se carga el render del programa antes de dibujar (error claro si falta)
  // con personajes nuevos, la rueda de prensa usa su propia imagen (composición TelePrensa con el mismo campo en --props)
  const nuevos = (getInputProps() as { guion?: { personajes_nuevos?: boolean } }).guion?.personajes_nuevos;
  const archivo = tele === "prensa" ? `motor/${nuevos ? "nuevo_" : ""}tele_prensa.png` : "motor/tele_estadio.png";
  const [tvTex, setTvTex] = useState<THREE.Texture | null>(null);
  const [tvHandle] = useState(() => delayRender(`CasaFamiliar: tele (${archivo})`));
  useEffect(() => {
    let alive = true;
    setTvTex(null);
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const t = tex(teleCanvas(img, tele));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1);
      setTvTex(t);
      continueRender(tvHandle);
    };
    img.onerror = () => {
      if (alive) cancelRender(new Error(`CasaFamiliar: no se pudo cargar public/${archivo}`));
    };
    img.src = staticFile(archivo);
    return () => { alive = false; };
  }, [archivo, tele, tvHandle]);
  const winTex = useMemo(() => tex(ventanaCanvas(hora)), [hora]);
  const W = 6, D = 5, H = 2.8;

  return (
    <group>
      {/* ---- estructura de la habitación ---- */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 })}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={emat(noche ? "#5d5650" : "#c9bba3")}>
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* pared del fondo (z = +D/2) */}
      <mesh position={[0, H / 2, D / 2]} rotation={[0, Math.PI, 0]} material={mat("#d9c7ad", 0.95)}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[0, 0.45, D / 2 - 0.01]} material={mat("#b99a76", 0.9)}>
        <boxGeometry args={[W, 0.06, 0.02]} />
      </mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mat("#d2bfa4", 0.95)}>
        <planeGeometry args={[D, H]} />
      </mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={mat("#cfbba0", 0.95)}>
        <planeGeometry args={[D, H]} />
      </mesh>

      {/* ---- puerta de casa (pared derecha) ---- */}
      <group position={[W / 2 - 0.03, 0, -1.1]}>
        <mesh position={[0, 1.07, 0]} material={mat("#f2ece2", 0.6)}><boxGeometry args={[0.05, 2.14, 1.1]} /></mesh>
        <mesh position={[-0.02, 1.04, 0]} material={mat("#8a5a36", 0.7)}><boxGeometry args={[0.05, 2.06, 0.94]} /></mesh>
        {[1.52, 0.62].map((y) => (
          <mesh key={y} position={[-0.047, y, 0]} material={mat("#7a4d2d", 0.7)}><boxGeometry args={[0.012, 0.7, 0.66]} /></mesh>
        ))}
        <mesh position={[-0.08, 1.05, 0.34]} material={mat("#d9b35a", 0.35, 0.7)}><sphereGeometry args={[0.045, 14, 10]} /></mesh>
      </group>

      {/* ---- ventana con la hora del día ---- */}
      <group position={[0.45, 1.98, D / 2 - 0.02]} rotation={[0, Math.PI, 0]}>
        <mesh material={new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false })}>
          <planeGeometry args={[1.1, 1.05]} />
        </mesh>
        {[[0, 0.64, 1.24, 0.09], [0, -0.64, 1.24, 0.09], [-0.56, 0, 0.09, 1.27], [0.56, 0, 0.09, 1.27], [0, 0, 0.05, 1.25], [0, 0, 1.1, 0.05]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.03]} material={mat("#f2ece2", 0.6)}><boxGeometry args={[w, h, 0.07]} /></mesh>
        ))}
        {/* cortinas */}
        {[-0.72, 0.72].map((x, i) => (
          <mesh key={i} position={[x, 0, 0.08]} material={mat("#b3574a", 0.9)}><boxGeometry args={[0.26, 1.5, 0.06]} /></mesh>
        ))}
      </group>

      {/* ---- cuadro en la pared del fondo (KayKit, colgado con anclaje "centro") ---- */}
      <Mueble archivo={`${K}pictureframe_large_A.gltf`} posicion={[1.85, 2.02, D / 2 - 0.1]} yaw={Math.PI} escala={0.72} anclaje="centro" sombra={false} />
      {/* estante pequeño de pared a la derecha del cuadro */}
      <Mueble archivo={`${K}shelf_A_small.gltf`} posicion={[1.85, 1.32, D / 2 - 0.1]} yaw={Math.PI} escala={0.8} anclaje="centro" sombra={false} />

      {/* ---- sofá (KayKit couch_pillows con cojines), girado hacia la tele ---- */}
      <Mueble archivo={`${K}couch_pillows.gltf`} posicion={[SOFA.x, 0, SOFA.z]} yaw={SOFA.yawMueble} escala={SOFA.escala} />


      {/* ---- mesa baja (KayKit table_low) delante del sofá, con palomitas y vasos ---- */}
      <group position={[-1.7, 0, 0.82]} rotation={[0, SOFA.yawMueble, 0]}>
        <Mueble archivo={`${K}table_low.gltf`} escala={0.55} />
        {/* bol de palomitas y dos vasos sobre la mesa (tablero a 0,5 × 0,55 = 0,275 m) */}
        <mesh position={[-0.3, 0.275 + 0.07, 0.05]} material={mat("#d94f3d", 0.8)}><cylinderGeometry args={[0.12, 0.09, 0.16, 18]} /></mesh>
        <mesh position={[-0.3, 0.275 + 0.16, 0.05]} material={mat("#ffe49a", 0.9)}><sphereGeometry args={[0.09, 14, 10]} /></mesh>
        {[0.18, 0.4].map((x, i) => (
          <mesh key={i} position={[x, 0.275 + 0.065, -0.08]} material={mat("#cfe0e6", 0.5)}><cylinderGeometry args={[0.045, 0.04, 0.13, 14]} /></mesh>
        ))}
      </group>

      {/* ---- televisión (KayKit cabinet_medium + pantalla con el partido de tu hermano) ---- */}
      <group position={TV_POS} rotation={[0, TV_YAW, 0]}>
        <Mueble archivo={`${K}cabinet_medium.gltf`} escala={0.8} />
        <mesh position={[0, 1.3, 0.02]} material={mat("#16181e", 0.45)}><boxGeometry args={[1.42, 0.84, 0.08]} /></mesh>
        {tvTex && (
          <mesh position={[0, 1.3, 0.065]} material={new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })}>
            <planeGeometry args={[1.32, 0.74]} />
          </mesh>
        )}
      </group>

      {/* ---- lámpara de pie (KayKit) con bombilla encendida de noche ---- */}
      <group position={[2.55, 0, 0.35]}>
        <Mueble archivo={`${K}lamp_standing.gltf`} escala={0.62} />
        {noche && <mesh position={[0, 1.42, 0]} material={emat("#ffe0a0")}><sphereGeometry args={[0.09, 12, 10]} /></mesh>}
      </group>

      {/* ---- planta en maceta (KayKit) junto a la pared del fondo ---- */}
      <Mueble archivo={`${K}cactus_medium_A.gltf`} posicion={[2.45, 0, 2.05]} yaw={-0.6} escala={0.8} />
      {/* libros apilados en el suelo junto al sofá */}
      <Mueble archivo={`${K}book_set.gltf`} posicion={[0.85, 0, 1.95]} yaw={0.5} escala={0.7} />

      {/* ---- luces según la hora ---- */}
      {noche ? (
        <>
          <hemisphereLight args={["#8b9bd0", "#4a4458", 1.0]} />
          <directionalLight position={[0.8, 2.6, -3.2]} intensity={1.75} color="#e6ebff" />
          <pointLight position={[-1.55, 1.45, 0.05]} intensity={3.2} distance={7} color="#c4f0e2" />
          <pointLight position={[2.45, 1.42, 0.35]} intensity={4.0} distance={8} color="#ffbe78" />
          <directionalLight position={[2.6, 2.0, 2.3]} intensity={0.5} color="#8fa6e8" />
        </>
      ) : (
        <>
          <hemisphereLight args={["#fff1de", "#8a7060", 1.15]} />
          <directionalLight position={[0.8, 2.6, -3.2]} intensity={1.9} color="#fff0dc" />
          <directionalLight position={[2.6, 2.0, 2.3]} intensity={1.4} color="#ffb478" />
          <pointLight position={[2.45, 1.5, 0.35]} intensity={1.0} distance={5} color="#ffd296" />
        </>
      )}
    </group>
  );
};

const maderaCanvas = () => {
  const [c, g] = cv(256, 256);
  const r = rng(5);
  g.fillStyle = "#9a6f48"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#a67a52" : "#8f6540";
    g.fillRect(0, i * 32, 256, 30);
    g.fillStyle = "rgba(60,38,20,0.35)"; g.fillRect(0, i * 32 + 30, 256, 2);
  }
  g.globalAlpha = 0.12; g.strokeStyle = "#5a3c22";
  for (let i = 0; i < 50; i++) { const y = r() * 256; g.beginPath(); g.moveTo(r() * 256, y); g.lineTo(r() * 256, y + (r() - 0.5) * 6); g.stroke(); }
  g.globalAlpha = 1;
  return c;
};
