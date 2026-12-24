// Escenario: sala de prensa (presentación de tu hermano). Habitación sobria de moqueta azul grisácea,
// pared del fondo azul marino con rayas diagonales tenues y zócalo blanco, techo con paneles de luz.
// Mesa larga con mantel blanco roto (2,84 × 0,74 m, tablero a 0,75 m), 4 micrófonos de mesa sin logos,
// 2 botellas de agua, silla del protagonista en z = 0,55 (asiento a 0,45 m) y silla vacía a un lado.
// Todo por código; sin escudos ni logos reales. Parámetros: hora (sin efecto), publico (sin efecto).
import React, { useMemo } from "react";
import * as THREE from "three";
import { cv, EscenarioProps, emat, mat, rng, tex } from "./comun";

// colocación (una sola fuente para el escenario y los encuadres)
export const SALA_PRENSA = {
  W: 8, D: 6.5, H: 3.1,
  mesa: { x: 0, z: -0.3, ancho: 2.84, fondo: 0.74, alto: 0.75 }, // el tablero va de z = -0.67 a z = 0.07
  silla: { x: 0, z: 0.55, asiento: 0.45 }, // donde se sienta tu hermano (mira hacia -Z, a cámara)
};

const paredCanvas = () => {
  const [c, g] = cv(1024, 512);
  g.fillStyle = "#14213d"; g.fillRect(0, 0, 1024, 512);
  // rayas diagonales tenues
  g.strokeStyle = "#1d3159"; g.lineWidth = 26;
  for (let i = -10; i < 30; i++) {
    g.beginPath(); g.moveTo(i * 90, 512); g.lineTo(i * 90 + 360, 0); g.stroke();
  }
  // degradado suave hacia abajo y zócalo blanco
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(8,12,26,0.35)"); gr.addColorStop(0.5, "rgba(8,12,26,0)"); gr.addColorStop(1, "rgba(8,12,26,0.18)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#e9e7e1"; g.fillRect(0, 482, 1024, 30);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 478, 1024, 4);
  return c;
};

const moquetaCanvas = () => {
  const [c, g] = cv(256, 256);
  const r = rng(11);
  g.fillStyle = "#2b3244"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = r();
    g.fillStyle = v > 0.5 ? "rgba(70,82,112,0.35)" : "rgba(20,25,40,0.35)";
    g.fillRect(r() * 256, r() * 256, 2, 2);
  }
  return c;
};

const Microfono: React.FC<{ x: number; z: number; yaw?: number }> = ({ x, z, yaw = 0 }) => {
  const L = 0.3, tilt = 1.0; // inclinado hacia el que habla (+Z local)
  const d = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt));
  const base = new THREE.Vector3(0, 0, 0);
  const fin = base.clone().addScaledVector(d, L);
  const cuerpo = base.clone().addScaledVector(d, L * 0.5);
  const banda = base.clone().addScaledVector(d, L - 0.075);
  return (
    <group position={[x, SALA_PRENSA.mesa.alto + 0.012, z]} rotation={[0, yaw, 0]}>
      {/* base */}
      <mesh material={mat("#1b1e27", 0.5, 0.3)}><cylinderGeometry args={[0.06, 0.065, 0.018, 20]} /></mesh>
      {/* varilla */}
      <mesh position={cuerpo.toArray()} rotation={[tilt, 0, 0]} material={mat("#2a2d36", 0.45, 0.5)}>
        <cylinderGeometry args={[0.009, 0.011, L, 10]} />
      </mesh>
      {/* espuma */}
      <mesh position={fin.toArray()} material={mat("#343844", 0.95)}><sphereGeometry args={[0.045, 16, 12]} /></mesh>
      {/* banda blanca */}
      <mesh position={banda.toArray()} rotation={[tilt, 0, 0]} material={mat("#f1efe9", 0.8)}>
        <cylinderGeometry args={[0.03, 0.03, 0.014, 14]} />
      </mesh>
    </group>
  );
};

const Botella: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group position={[x, SALA_PRENSA.mesa.alto + 0.012, z]}>
    <mesh material={new THREE.MeshStandardMaterial({ color: "#cfe3ee", roughness: 0.25, transparent: true, opacity: 0.82 })}>
      <cylinderGeometry args={[0.034, 0.036, 0.2, 16]} />
    </mesh>
    <mesh position={[0, 0.115, 0]} material={mat("#f4f6fa", 0.5)}><cylinderGeometry args={[0.02, 0.022, 0.035, 14]} /></mesh>
  </group>
);

const Silla: React.FC<{ x: number; z: number; yaw?: number }> = ({ x, z, yaw = 0 }) => (
  <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
    {/* asiento */}
    <mesh position={[0, 0.42, 0]} material={mat("#232735", 0.85)}><boxGeometry args={[0.46, 0.06, 0.44]} /></mesh>
    {/* respaldo */}
    <mesh position={[0, 0.72, 0.22]} material={mat("#232735", 0.85)}><boxGeometry args={[0.44, 0.5, 0.05]} /></mesh>
    {/* patas */}
    {[[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]].map(([px, pz], i) => (
      <mesh key={i} position={[px, 0.2, pz]} material={mat("#3a3f4f", 0.5, 0.4)}><cylinderGeometry args={[0.016, 0.016, 0.4, 8]} /></mesh>
    ))}
  </group>
);

export const SalaPrensa: React.FC<EscenarioProps> = () => {
  const { W, D, H, mesa } = SALA_PRENSA;
  const paredTex = useMemo(() => tex(paredCanvas()), []);
  const moqTex = useMemo(() => tex(moquetaCanvas(), 8, 6), []);
  const MARMOL = "#f1efe9";
  return (
    <group>
      {/* ---- moqueta, techo y paredes ---- */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ map: moqTex, roughness: 0.95 })}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#141b2e", 0.9)}>
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* pared del fondo (detrás de tu hermano, z = +D/2) con rayas y zócalo */}
      <mesh position={[0, H / 2, D / 2]} rotation={[0, Math.PI, 0]} material={new THREE.MeshStandardMaterial({ map: paredTex, roughness: 0.9 })}>
        <planeGeometry args={[W, H]} />
      </mesh>
      {/* pared frontal y laterales */}
      <mesh position={[0, H / 2, -D / 2]} rotation={[0, 0, 0]} material={mat("#0f1830", 0.9)}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mat("#101a33", 0.9)}>
        <planeGeometry args={[D, H]} />
      </mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={mat("#101a33", 0.9)}>
        <planeGeometry args={[D, H]} />
      </mesh>
      {/* paneles de luz del techo */}
      {[[-1.7, 0], [0.2, 0], [2.1, 0]].map(([z], i) => (
        <mesh key={i} position={[0, H - 0.015, z]} rotation={[Math.PI / 2, 0, 0]} material={emat("#eef2ff")}>
          <planeGeometry args={[0.55, 1.5]} />
        </mesh>
      ))}

      {/* ---- mesa con mantel ---- */}
      <group position={[mesa.x, 0, mesa.z]}>
        {/* patas oscuras (apenas se ven) */}
        {[[-1.3, -0.28], [1.3, -0.28], [-1.3, 0.28], [1.3, 0.28]].map(([px, pz], i) => (
          <mesh key={i} position={[px, 0.36, pz]} material={mat("#1a1d26", 0.6)}><boxGeometry args={[0.06, 0.72, 0.06]} /></mesh>
        ))}
        {/* tablero cubierto por el mantel */}
        <mesh position={[0, mesa.alto - 0.01, 0]} material={mat(MARMOL, 0.85)}><boxGeometry args={[mesa.ancho, 0.02, mesa.fondo]} /></mesh>
        {/* caída delantera del mantel (hacia cámara, z = -fondo/2) */}
        <mesh position={[0, mesa.alto - 0.13, -mesa.fondo / 2 - 0.004]} material={mat(MARMOL, 0.88)}><boxGeometry args={[mesa.ancho, 0.28, 0.012]} /></mesh>
        {/* caídas laterales */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (mesa.ancho / 2 + 0.004), mesa.alto - 0.13, 0]} material={mat(MARMOL, 0.88)}><boxGeometry args={[0.012, 0.28, mesa.fondo]} /></mesh>
        ))}
        {/* tarjeta blanca en blanco sobre la mesa */}
        <mesh position={[-0.82, mesa.alto + 0.016, -0.2]} rotation={[-0.15, 0.08, 0]} material={mat("#fbfaf6", 0.7)}><boxGeometry args={[0.26, 0.006, 0.11]} /></mesh>
      </group>
      {/* micrófonos (sin logos) */}
      <Microfono x={-0.19} z={-0.5} yaw={0.12} />
      <Microfono x={0.17} z={-0.54} yaw={-0.1} />
      <Microfono x={-0.55} z={-0.4} yaw={0.35} />
      <Microfono x={0.52} z={-0.38} yaw={-0.3} />
      {/* botellas de agua */}
      <Botella x={-1.0} z={-0.42} />
      <Botella x={0.98} z={-0.42} />

      {/* sillas */}
      <Silla x={SALA_PRENSA.silla.x} z={SALA_PRENSA.silla.z} />

      {/* ---- luces ---- */}
      <hemisphereLight args={["#dfe6ff", "#3a3f52", 0.85]} />
      {/* foco principal cálido desde delante a la izquierda */}
      <directionalLight position={[-2.4, 2.9, -2.4]} intensity={2.1} color="#fff0dc" />
      {/* relleno frío desde la derecha */}
      <directionalLight position={[2.8, 2.0, -1.6]} intensity={0.85} color="#8fa6e8" />
      {/* contraluz cálido desde detrás y arriba */}
      <directionalLight position={[1.2, 3.0, 3.2]} intensity={1.1} color="#ffe2b8" />
      {/* luz cenital sobre la mesa */}
      <pointLight position={[0, 2.55, 0.1]} intensity={2.2} distance={8} color="#fff4e2" />
    </group>
  );
};
