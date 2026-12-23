// Escenario: vestuario (bancos, taquillas y perchas con camisetas).
// Parámetros: hora ("atardecer" | "noche": luz de fluorescentes y ventana alta) y publico (sin efecto: es un interior).
import React, { useMemo } from "react";
import * as THREE from "three";
import { cv, EscenarioProps, emat, mat, rng, tex, ventanaCanvas } from "./comun";

export const VESTUARIO = { bancoZ: 1.05, bancoTop: 0.42 };

const sueloCanvas = () => {
  const [c, g] = cv(256, 256);
  const r = rng(29);
  g.fillStyle = "#6f7c86"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = 104 + Math.floor(r() * 26);
    g.fillStyle = `rgb(${v},${v + 14},${v + 24})`;
    g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
    g.globalAlpha = 0.12; g.fillStyle = "#fff";
    g.fillRect(i * 64 + 6, j * 64 + 6, 20, 4);
    g.globalAlpha = 1;
  }
  return c;
};

const taquilla = (i: number) => {
  const doors = ["#ece6d8", "#2f56a0", "#ece6d8", "#9c2f38", "#2f56a0", "#ece6d8"];
  return doors[i % doors.length];
};

export const Vestuario: React.FC<EscenarioProps & { mostrarBalon?: boolean }> = ({ hora = "atardecer", mostrarBalon = true }) => {
  const noche = hora === "noche";
  const sueloTex = useMemo(() => tex(sueloCanvas(), 5, 4), []);
  const winTex = useMemo(() => tex(ventanaCanvas(hora)), [hora]);
  const W = 6, D = 4.4, H = 2.8;
  const wood = "#a87842", woodDark = "#7c5630", metal = "#8d949e";

  return (
    <group>
      {/* ---- suelo, techo y paredes ---- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ map: sueloTex, roughness: 0.55 })}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#d8d6cf", 0.95)}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh position={[0, H / 2, D / 2]} material={mat("#e6e3da", 0.95)}><planeGeometry args={[W, H]} /></mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mat("#dedbd2", 0.95)}><planeGeometry args={[D, H]} /></mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={mat("#dbd8cf", 0.95)}><planeGeometry args={[D, H]} /></mesh>
      {/* zócalo azulado en las paredes */}
      <mesh position={[0, 0.6, D / 2 - 0.01]} material={mat("#8ea5b8", 0.85)}><boxGeometry args={[W, 1.2, 0.02]} /></mesh>
      <mesh position={[-W / 2 + 0.01, 0.6, 0]} rotation={[0, Math.PI / 2, 0]} material={mat("#8ea5b8", 0.85)}><boxGeometry args={[D, 1.2, 0.02]} /></mesh>
      <mesh position={[W / 2 - 0.01, 0.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={mat("#8ea5b8", 0.85)}><boxGeometry args={[D, 1.2, 0.02]} /></mesh>

      {/* ---- ventana alta con la hora del día (pared izquierda) ---- */}
      <group position={[-W / 2 + 0.04, 2.2, -0.3]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false })}><planeGeometry args={[1.5, 0.62]} /></mesh>
        {[[0, 0.34, 1.56, 0.06], [0, -0.34, 1.56, 0.06], [-0.78, 0, 0.06, 0.7], [0.78, 0, 0.06, 0.7], [0, 0, 0.04, 0.62]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.03]} material={mat("#f1efe8", 0.6)}><boxGeometry args={[w, h, 0.06]} /></mesh>
        ))}
      </group>

      {/* ---- fila de taquillas (pared del fondo) ---- */}
      {Array.from({ length: 6 }, (_, i) => {
        const x = -2.45 + i * 0.61;
        const open = i === 2;
        const doorCol = taquilla(i);
        return (
          <group key={i} position={[x, 0, 1.95]}>
            <mesh position={[0, 1.1, 0]} material={mat("#8c7054", 0.8)}><boxGeometry args={[0.58, 1.95, 0.42]} /></mesh>
            {!open && (
              <mesh position={[0, 1.1, -0.22]} material={mat(doorCol, 0.6)}><boxGeometry args={[0.52, 1.82, 0.035]} /></mesh>
            )}
            {open && (
              <>
                {/* interior oscuro y puerta abierta */}
                <mesh position={[0, 1.1, -0.19]} material={mat("#2c2a2b", 0.95)}><boxGeometry args={[0.5, 1.78, 0.03]} /></mesh>
                <group position={[0.26, 1.1, -0.22]} rotation={[0, -1.15, 0]}>
                  <mesh position={[-0.26, 0, 0]} material={mat(doorCol, 0.6)}><boxGeometry args={[0.52, 1.82, 0.035]} /></mesh>
                </group>
                {/* camiseta colgada dentro */}
                <mesh position={[0, 1.42, -0.3]} material={mat("#f2efe7", 0.85)}><boxGeometry args={[0.36, 0.46, 0.06]} /></mesh>
                <mesh position={[0, 1.6, -0.3]} material={mat("#9c2f38", 0.85)}><boxGeometry args={[0.37, 0.08, 0.07]} /></mesh>
              </>
            )}
            {/* rejillas, tirador y placa */}
            {[1.62, 1.72, 1.82].map((y, k) => (
              <mesh key={k} position={[0, y, -0.245]} material={mat("#2b2d33", 0.7)}><boxGeometry args={[0.3, 0.03, 0.01]} /></mesh>
            ))}
            <mesh position={[0.17, 1.15, -0.25]} material={mat(metal, 0.35, 0.7)}><boxGeometry args={[0.035, 0.16, 0.03]} /></mesh>
            <mesh position={[0, 1.98, -0.24]} material={mat("#f2efe7", 0.7)}><boxGeometry args={[0.22, 0.07, 0.02]} /></mesh>
          </group>
        );
      })}
      {/* banco de tacos sobre las taquillas */}
      <mesh position={[-0.95, 2.2, 1.92]} material={mat(woodDark, 0.75)}><boxGeometry args={[3.5, 0.05, 0.44]} /></mesh>

      {/* ---- perchas con camisetas (pared derecha del fondo) ---- */}
      <mesh position={[2.15, 2.02, D / 2 - 0.06]} material={mat(metal, 0.4, 0.7)}><boxGeometry args={[0.95, 0.04, 0.04]} /></mesh>
      {[{ x: 1.82, c: "#f2efe7", c2: "#2f56a0", n: 7 }, { x: 2.15, c: "#2f56a0", c2: "#ece6d8", n: 4 }, { x: 2.48, c: "#9c2f38", c2: "#ece6d8", n: 10 }].map((s, i) => (
        <group key={i} position={[s.x, 1.55, D / 2 - 0.16]}>
          <mesh position={[0, 0.4, 0]} material={mat(metal, 0.35, 0.7)}><torusGeometry args={[0.09, 0.012, 8, 20, Math.PI]} /></mesh>
          <mesh position={[0, 0.18, 0]} material={mat(s.c, 0.9)}><boxGeometry args={[0.42, 0.52, 0.07]} /></mesh>
          <mesh position={[0, 0.18, -0.04]} material={mat(s.c2, 0.9)}><boxGeometry args={[0.44, 0.07, 0.065]} /></mesh>
          {[-0.16, 0.16].map((sx) => (
            <mesh key={sx} position={[sx, 0.27, 0]} material={mat(s.c, 0.9)}><boxGeometry args={[0.13, 0.2, 0.08]} /></mesh>
          ))}
          <mesh position={[0, 0.24, -0.045]} material={mat("#26272c", 0.8)}><boxGeometry args={[0.12, 0.11, 0.01]} /></mesh>
          <mesh position={[0.015, 0.24, -0.05]} material={emat(s.c2)}><boxGeometry args={[0.03, 0.06, 0.012]} /></mesh>
        </group>
      ))}
      {/* estante superior con balones y botas */}
      <mesh position={[2.15, 2.28, D / 2 - 0.22]} material={mat(woodDark, 0.75)}><boxGeometry args={[1.2, 0.05, 0.4]} /></mesh>
      {[1.78, 2.16].map((x, i) => (
        <mesh key={i} position={[x, 2.42, D / 2 - 0.22]} material={mat("#e9e5da", 0.5)}><sphereGeometry args={[0.11, 18, 14]} /></mesh>
      ))}
      {[2.44, 2.58].map((x, i) => (
        <mesh key={i} position={[x, 2.35, D / 2 - 0.2]} rotation={[0, 0.5, 0]} material={mat(i ? "#1e2028" : "#e7e2d6", 0.6)}><boxGeometry args={[0.13, 0.1, 0.27]} /></mesh>
      ))}
      {/* toalla colgada */}
      <mesh position={[1.4, 1.6, D / 2 - 0.05]} material={mat("#e7e4da", 0.95)}><boxGeometry args={[0.36, 0.62, 0.05]} /></mesh>

      {/* ---- bancos de madera ---- */}
      <group position={[0, 0, VESTUARIO.bancoZ]}>
        <mesh position={[0, VESTUARIO.bancoTop - 0.03, 0]} material={mat(wood, 0.7)}><boxGeometry args={[4.4, 0.06, 0.4]} /></mesh>
        <mesh position={[0, VESTUARIO.bancoTop - 0.06, 0]} material={mat(woodDark, 0.8)}><boxGeometry args={[4.4, 0.04, 0.32]} /></mesh>
        {[-1.9, -0.65, 0.65, 1.9].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.19, 0]} material={mat(metal, 0.45, 0.5)}><boxGeometry args={[0.05, 0.38, 0.34]} /></mesh>
            <mesh position={[x, 0.02, 0]} material={mat(metal, 0.45, 0.5)}><boxGeometry args={[0.12, 0.04, 0.38]} /></mesh>
          </group>
        ))}
      </group>
      {/* toallas dobladas y botas sobre el banco */}
      <mesh position={[-1.75, VESTUARIO.bancoTop + 0.04, VESTUARIO.bancoZ]} material={mat("#2f56a0", 0.95)}><boxGeometry args={[0.42, 0.08, 0.3]} /></mesh>
      <mesh position={[-1.75, VESTUARIO.bancoTop + 0.11, VESTUARIO.bancoZ]} material={mat("#f1eee6", 0.95)}><boxGeometry args={[0.4, 0.06, 0.28]} /></mesh>
      {[-0.2, 0.08].map((x, i) => (
        <mesh key={i} position={[1.45 + x, VESTUARIO.bancoTop + 0.07, VESTUARIO.bancoZ - 0.02]} rotation={[0, 0.2, 0]} material={mat("#1d1f26", 0.55)}><boxGeometry args={[0.12, 0.14, 0.28]} /></mesh>
      ))}
      {/* balón en el suelo */}
      {mostrarBalon && <>
        <mesh position={[1.9, 0.11, 0.25]} material={mat("#f1eee4", 0.45)}><sphereGeometry args={[0.11, 20, 16]} /></mesh>
        {[0.11, -0.09, 0.05].map((r, i) => (
          <mesh key={i} position={[1.9 + Math.cos(i * 2.1) * 0.055, 0.11 + Math.sin(i * 1.4) * 0.06, 0.25 - 0.085 - i * 0.008]} rotation={[i, i * 0.7, 0]} material={mat("#22242b", 0.5)}><boxGeometry args={[0.05, 0.05, 0.012]} /></mesh>
        ))}
      </>}

      {/* ---- fluorescentes del techo ---- */}
      {[-1.4, 0.2, 1.6].map((z, i) => (
        <group key={i} position={[0, H - 0.04, z]}>
          <mesh material={emat(noche ? "#f4f8ff" : "#fffaf0")}><boxGeometry args={[2.6, 0.05, 0.16]} /></mesh>
          <mesh position={[0, 0.02, 0]} material={mat("#c9ccd2", 0.5)}><boxGeometry args={[2.7, 0.03, 0.22]} /></mesh>
        </group>
      ))}

      {/* ---- luces ---- */}
      {noche ? (
        <>
          <hemisphereLight args={["#d8e2ff", "#4a5068", 1.05]} />
          <pointLight position={[0, 2.5, 0.3]} intensity={9} distance={10} decay={1.6} color="#eaf1ff" />
          <pointLight position={[0, 2.4, 1.6]} intensity={5} distance={8} decay={1.6} color="#f2f6ff" />
          <directionalLight position={[1.4, 2.4, -3.4]} intensity={1.9} color="#eef2ff" />
          <directionalLight position={[-2.8, 2.2, -0.3]} intensity={0.7} color="#8fa6e8" />
        </>
      ) : (
        <>
          <hemisphereLight args={["#fff4e6", "#7d7268", 1.1]} />
          <pointLight position={[0, 2.5, 0.3]} intensity={7} distance={10} decay={1.6} color="#fff3dd" />
          <directionalLight position={[1.4, 2.4, -3.4]} intensity={1.9} color="#fff2e2" />
          <directionalLight position={[-2.8, 2.2, -0.3]} intensity={1.3} color="#ffb478" />
        </>
      )}
    </group>
  );
};
