// Escenario: casa familiar (salón sencillo con sofá, mesa y televisión para ver jugar a tu hermano).
// Parámetros: hora ("atardecer" | "noche": luz de la ventana y lámpara) y publico (sin efecto: es un interior).
import React, { useMemo } from "react";
import * as THREE from "three";
import { cv, EscenarioProps, emat, mat, rng, tex, ventanaCanvas } from "./comun";

export const SOFA = (() => {
  const x = -0.05, z = 1.42, yaw = 0.52, seatTop = 0.44;
  const dx = 0.56;
  return {
    x, z, yaw, seatTop,
    asientos: [
      { x: x - dx * Math.cos(yaw), z: z + dx * Math.sin(yaw) },
      { x: x + dx * Math.cos(yaw), z: z - dx * Math.sin(yaw) },
    ],
  };
})();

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

const alfombraCanvas = () => {
  const [c, g] = cv(256, 256);
  g.fillStyle = "#8f3f3a"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#e2c58f"; g.lineWidth = 8; g.strokeRect(14, 14, 228, 228);
  g.strokeStyle = "#3f5568"; g.lineWidth = 4; g.strokeRect(34, 34, 188, 188);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    g.fillStyle = (i + j) % 2 ? "#c9a26a" : "#5b6f80";
    g.beginPath(); g.arc(64 + i * 32, 64 + j * 32, 6, 0, Math.PI * 2); g.fill();
  }
  return c;
};

const teleCanvas = () => {
  const [c, g] = cv(512, 288);
  // --- retransmisión: césped con franjas, línea de área y grada desenfocada ---
  g.fillStyle = "#2f7a3c"; g.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#3a8f49" : "#2c7238"; g.fillRect(i * 51.2, 70, 51.2, 218); }
  // grada y focos al fondo (bandas y puntos desenfocados)
  const gr = g.createLinearGradient(0, 0, 0, 80);
  gr.addColorStop(0, "#1b2338"); gr.addColorStop(1, "#33405e");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 78);
  const r = rng(11);
  for (let i = 0; i < 150; i++) {
    g.fillStyle = ["#f4f1e8", "#c23b3b", "#d4af37", "#6e84a8", "#e8d9c0", "#253a5c"][Math.floor(r() * 6)];
    g.globalAlpha = 0.55 + r() * 0.35;
    g.beginPath(); g.arc(r() * 512, 8 + r() * 62, 3 + r() * 3, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // focos
  for (const fx of [60, 452]) {
    const fg = g.createRadialGradient(fx, 12, 0, fx, 12, 70);
    fg.addColorStop(0, "rgba(255,250,225,0.95)"); fg.addColorStop(1, "rgba(255,250,225,0)");
    g.fillStyle = fg; g.fillRect(fx - 70, 0, 140, 90);
  }
  // líneas del campo
  g.strokeStyle = "rgba(248,248,242,0.9)"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 92); g.lineTo(512, 78); g.stroke();
  g.beginPath(); g.ellipse(255, 190, 84, 36, 0, 0, Math.PI * 2); g.stroke();
  g.strokeRect(-10, 120, 118, 168); g.strokeRect(404, 112, 118, 176);

  // --- tu hermano jugando (muñeco V4 de cerca): camiseta blanca con dorado y 9 ---
  const piel = "#f8d5b0", blanco = "#f7f5ef", oro = "#d4af37", pelo = "#4b3324", tinta = "#2a1f26";
  const pie = (x: number, y: number, rot: number, largo = 72) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    // pierna: muslo blanco (pantalón), medias blancas con banda dorada y bota clara
    g.fillStyle = blanco; g.fillRect(-14, 0, 28, 26); // pantalón
    g.fillStyle = oro; g.fillRect(-14, 22, 28, 5);
    g.fillStyle = piel; g.fillRect(-10, 26, 20, 12); // rodilla
    g.fillStyle = blanco; g.fillRect(-10, 34, 20, largo - 34); // media
    g.fillStyle = oro; g.fillRect(-10, 40, 20, 5);
    g.fillStyle = "#f0ece2"; g.beginPath(); g.ellipse(2, largo, 16, 9, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = tinta; g.lineWidth = 2.5; g.stroke();
    g.restore();
  };
  // pierna de apoyo (izquierda en pantalla) y pierna que golpea (derecha)
  pie(250, 176, 0.12, 78);
  pie(318, 168, -0.62, 74);
  // pantalón blanco con franja dorada
  g.fillStyle = blanco; g.beginPath();
  g.moveTo(242, 140); g.lineTo(330, 134); g.lineTo(340, 176); g.lineTo(292, 180); g.lineTo(282, 162); g.lineTo(262, 182); g.lineTo(236, 174);
  g.closePath(); g.fill();
  g.fillStyle = oro; g.fillRect(306, 140, 7, 38);
  g.strokeStyle = tinta; g.lineWidth = 3; g.stroke();
  // brazo de apoyo hacia atrás (manga corta blanca + piel)
  g.save(); g.translate(252, 106); g.rotate(0.85);
  g.fillStyle = blanco; g.fillRect(-10, 0, 20, 26);
  g.fillStyle = piel; g.fillRect(-8, 26, 16, 36);
  g.beginPath(); g.arc(0, 66, 10, 0, Math.PI * 2); g.fill();
  g.strokeStyle = tinta; g.lineWidth = 2.5; g.stroke();
  g.restore();
  // brazo adelantado (señalando/golpeando)
  g.save(); g.translate(336, 104); g.rotate(-1.15);
  g.fillStyle = blanco; g.fillRect(-10, 0, 20, 24);
  g.fillStyle = piel; g.fillRect(-8, 24, 16, 34);
  g.beginPath(); g.arc(0, 62, 10, 0, Math.PI * 2); g.fill();
  g.strokeStyle = tinta; g.lineWidth = 2.5; g.stroke();
  g.restore();
  // torso: camiseta blanca con costura dorada y dorsal 9
  g.fillStyle = blanco; g.beginPath();
  g.moveTo(238, 100); g.quadraticCurveTo(292, 82, 346, 98);
  g.lineTo(342, 144); g.quadraticCurveTo(292, 152, 240, 144);
  g.closePath(); g.fill();
  g.fillStyle = oro; g.fillRect(238, 96, 12, 48); g.fillRect(334, 96, 12, 48);
  g.fillStyle = oro; g.font = "900 34px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("9", 292, 121);
  g.strokeStyle = tinta; g.lineWidth = 3; g.stroke();
  // cuello y cabeza (pelo oscuro despeinado)
  g.fillStyle = piel; g.fillRect(278, 86, 28, 18);
  g.beginPath(); g.arc(298, 62, 28, 0, Math.PI * 2); g.fill();
  g.fillStyle = pelo; g.beginPath();
  g.arc(298, 52, 29, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(322, 58); g.lineTo(312, 44); g.lineTo(296, 40); g.lineTo(284, 48); g.lineTo(274, 58);
  g.closePath(); g.fill();
  g.fillStyle = tinta; g.beginPath(); g.arc(289, 64, 3.2, 0, Math.PI * 2); g.arc(307, 64, 3.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = tinta; g.lineWidth = 2.2; g.beginPath(); g.arc(298, 73, 7, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.strokeStyle = tinta; g.lineWidth = 2.5; g.beginPath(); g.arc(298, 62, 28, 0, Math.PI * 2); g.stroke();
  // balón junto al pie que golpea
  g.fillStyle = "#f3f0e6"; g.beginPath(); g.arc(356, 240, 17, 0, Math.PI * 2); g.fill();
  g.strokeStyle = tinta; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = "#232838";
  for (const [bx, by] of [[350, 234], [362, 240], [352, 248]] as const) { g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); g.fill(); }
  // --- grafismos de retransmisión (sin escudos ni nombres de marca) ---
  g.fillStyle = "rgba(10,14,24,0.88)"; g.fillRect(14, 10, 150, 32);
  g.fillStyle = "#f7f5ef"; g.fillRect(24, 18, 16, 16); g.fillStyle = oro; g.fillRect(128, 18, 16, 16);
  g.fillStyle = "#fff"; g.font = "bold 21px Arial, sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText("1 - 0", 60, 35);
  g.fillStyle = "rgba(10,14,24,0.82)"; g.fillRect(392, 10, 106, 26);
  g.fillStyle = "#ff4d4d"; g.beginPath(); g.arc(408, 23, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff"; g.font = "bold 14px Arial, sans-serif"; g.fillText("EN DIRECTO", 420, 28);
  g.fillStyle = "rgba(10,14,24,0.72)"; g.fillRect(0, 262, 512, 26);
  g.fillStyle = "#ffd24a"; g.font = "bold 14px Arial, sans-serif"; g.fillText("LIGA · JORNADA 12", 16, 280);
  return c;
};

export const CasaFamiliar: React.FC<EscenarioProps> = ({ hora = "atardecer" }) => {
  const noche = hora === "noche";
  const floorTex = useMemo(() => tex(maderaCanvas(), 4, 4), []);
  const rugTex = useMemo(() => tex(alfombraCanvas()), []);
  const tvTex = useMemo(() => tex(teleCanvas()), []);
  const winTex = useMemo(() => tex(ventanaCanvas(hora)), [hora]);
  const W = 6, D = 5, H = 2.8;

  const sofaCol = "#6e8494", sofaLight = "#8198a8", wood = "#8a5f3a";
  const tvAngle = 2.05;
  const tvPos: [number, number, number] = [-2.5, 0, 0.55];

  return (
    <group>
      {/* ---- estructura de la habitación ---- */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 })}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#e9e3d8", 0.95)}>
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* pared del fondo (z = +D/2) */}
      <mesh position={[0, H / 2, D / 2]} material={mat("#d9c7ad", 0.95)}>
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

      {/* ---- ventana con la hora del día ---- */}
      <group position={[0.45, 1.98, D / 2 - 0.02]}>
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

      {/* ---- cuadro y estantería sencilla en la pared ---- */}
      <mesh position={[-1.55, 2.02, D / 2 - 0.03]} material={mat("#7a5a3a", 0.7)}><boxGeometry args={[0.75, 0.55, 0.04]} /></mesh>
      <mesh position={[-1.55, 2.02, D / 2 - 0.055]} material={mat("#cfe0e6", 0.8)}><boxGeometry args={[0.61, 0.41, 0.01]} /></mesh>
      <mesh position={[-1.55, 2.02, D / 2 - 0.06]} material={mat("#5e86a8", 0.8)}><boxGeometry args={[0.35, 0.2, 0.01]} /></mesh>

      {/* ---- sofá (mirando hacia -z, al fondo del salón) ---- */}
      <group position={[SOFA.x, 0, SOFA.z]} rotation={[0, SOFA.yaw, 0]}>
        <mesh position={[0, 0.2, 0]} material={mat(sofaCol, 0.9)}><boxGeometry args={[2.3, 0.36, 0.85]} /></mesh>
        <mesh position={[0, 0.61, 0.36]} material={mat(sofaCol, 0.9)}><boxGeometry args={[2.3, 0.82, 0.26]} /></mesh>
        {[-1.05, 1.05].map((x) => (
          <mesh key={x} position={[x, 0.56, 0]} material={mat(sofaCol, 0.9)}><boxGeometry args={[0.2, 0.36, 0.85]} /></mesh>
        ))}
        {[-0.56, 0.56].map((x) => (
          <mesh key={x} position={[x, 0.44, -0.02]} material={mat(sofaLight, 0.95)}><boxGeometry args={[1.0, 0.16, 0.78]} /></mesh>
        ))}
        {/* cojines decorativos */}
        <mesh position={[-0.95, 0.72, 0.2]} rotation={[0.25, 0.3, 0.1]} material={mat("#d9a441", 0.9)}><boxGeometry args={[0.38, 0.38, 0.12]} /></mesh>
        <mesh position={[0.98, 0.72, 0.2]} rotation={[0.25, -0.3, -0.1]} material={mat("#b3574a", 0.9)}><boxGeometry args={[0.38, 0.38, 0.12]} /></mesh>
        {[-1.0, 1.0].map((x) => <mesh key={x} position={[x, 0.025, -0.35]} material={mat("#3a2c22", 0.8)}><boxGeometry args={[0.1, 0.05, 0.1]} /></mesh>)}
      </group>

      {/* ---- alfombra y mesa de centro ---- */}
      <mesh position={[-0.05, 0.012, 0.3]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 })}>
        <planeGeometry args={[3.4, 2.2]} />
      </mesh>
      <group position={[-0.05, 0, 0.35]}>
        <mesh position={[0, 0.4, 0]} material={mat(wood, 0.65)}><boxGeometry args={[1.15, 0.07, 0.58]} /></mesh>
        {[-0.48, 0.48].map((x) => [-0.22, 0.22].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.2, z]} material={mat("#6a4528", 0.75)}><boxGeometry args={[0.07, 0.4, 0.07]} /></mesh>
        )))}
        {/* bol de palomitas y dos vasos */}
        <mesh position={[-0.25, 0.5, 0.02]} material={mat("#d94f3d", 0.8)}><cylinderGeometry args={[0.12, 0.09, 0.16, 18]} /></mesh>
        <mesh position={[-0.25, 0.59, 0.02]} material={mat("#ffe49a", 0.9)}><sphereGeometry args={[0.09, 14, 10]} /></mesh>
        {[0.15, 0.34].map((x, i) => (
          <mesh key={i} position={[x, 0.47, -0.05]} material={mat("#cfe0e6", 0.5)}><cylinderGeometry args={[0.045, 0.04, 0.13, 14]} /></mesh>
        ))}
      </group>

      {/* ---- televisión (a la izquierda, orientada hacia el sofá y la cámara) ---- */}
      <group position={tvPos} rotation={[0, tvAngle, 0]}>
        <mesh position={[0, 0.25, 0]} material={mat("#4a3527", 0.7)}><boxGeometry args={[1.3, 0.5, 0.42]} /></mesh>
        <mesh position={[0, 0.2, 0.215]} material={mat("#6a4c36", 0.7)}><boxGeometry args={[1.12, 0.34, 0.02]} /></mesh>
        <mesh position={[0, 1.38, 0]} material={mat("#16181e", 0.45)}><boxGeometry args={[1.52, 0.9, 0.08]} /></mesh>
        <mesh position={[0, 1.38, 0.045]} material={new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })}>
          <planeGeometry args={[1.4, 0.79]} />
        </mesh>
        <mesh position={[0, 0.86, 0]} material={mat("#22252c", 0.6)}><boxGeometry args={[0.3, 0.08, 0.18]} /></mesh>
        <mesh position={[0, 0.79, 0]} material={mat("#22252c", 0.6)}><boxGeometry args={[0.5, 0.05, 0.3]} /></mesh>
      </group>

      {/* ---- lámpara de pie ---- */}
      <group position={[2.55, 0, 0.55]}>
        <mesh position={[0, 0.03, 0]} material={mat("#3e3a35", 0.6, 0.4)}><cylinderGeometry args={[0.2, 0.22, 0.06, 20]} /></mesh>
        <mesh position={[0, 0.8, 0]} material={mat("#5a4a36", 0.5, 0.4)}><cylinderGeometry args={[0.03, 0.03, 1.55, 12]} /></mesh>
        <mesh position={[0, 1.65, 0]} material={emat(noche ? "#ffe0a0" : "#fff0cf")}><cylinderGeometry args={[0.2, 0.28, 0.34, 20, 1, true]} /></mesh>
      </group>

      {/* ---- luces según la hora ---- */}
      {noche ? (
        <>
          <hemisphereLight args={["#8b9bd0", "#4a4458", 1.0]} />
          <directionalLight position={[0.8, 2.6, -3.2]} intensity={1.75} color="#e6ebff" />
          <pointLight position={[-1.55, 1.45, 0.05]} intensity={3.2} distance={7} color="#c4f0e2" />
          <pointLight position={[2.4, 1.5, 0.5]} intensity={4.0} distance={8} color="#ffbe78" />
          <directionalLight position={[2.6, 2.0, 2.3]} intensity={0.5} color="#8fa6e8" />
        </>
      ) : (
        <>
          <hemisphereLight args={["#fff1de", "#8a7060", 1.15]} />
          <directionalLight position={[0.8, 2.6, -3.2]} intensity={1.9} color="#fff0dc" />
          <directionalLight position={[2.6, 2.0, 2.3]} intensity={1.4} color="#ffb478" />
          <pointLight position={[2.4, 1.5, 0.5]} intensity={1.0} distance={5} color="#ffd296" />
        </>
      )}
    </group>
  );
};
