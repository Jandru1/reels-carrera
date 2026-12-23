// Escenario: estadio grande (césped, gradas, focos; sin nombres ni escudos reales).
// Parámetros: hora ("noche" por defecto | "atardecer") y publico (gradas llenas o vacías).
import React, { useMemo } from "react";
import * as THREE from "three";
import { crowdColors, cv, EscenarioProps, emat, mat, rng, skySphere, tex } from "./comun";

const cespedCanvas = () => {
  const W = 1024, H = 666;
  const [c, g] = cv(W, H);
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#2f7d3c" : "#297236"; g.fillRect((i * W) / 10, 0, W / 10 + 1, H); }
  const r = rng(8);
  g.globalAlpha = 0.08;
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "#4f9c58" : "#1d5629"; g.fillRect(r() * W, r() * H, 2 + r() * 5, 2 + r() * 3); }
  g.globalAlpha = 1;
  const line = (x0: number, y0: number, x1: number, y1: number) => { g.strokeStyle = "rgba(248,248,242,0.92)"; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  g.strokeRect(34, 34, W - 68, H - 68);
  line(W / 2, 34, W / 2, H - 34);
  g.beginPath(); g.ellipse(W / 2, H / 2, 78, 78, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(W / 2, H / 2, 5, 0, Math.PI * 2); g.fillStyle = "#f8f8f2"; g.fill();
  g.strokeRect(34, H / 2 - 170, 120, 340); g.strokeRect(W - 154, H / 2 - 170, 120, 340);
  g.strokeRect(34, H / 2 - 72, 46, 144); g.strokeRect(W - 80, H / 2 - 72, 46, 144);
  return c;
};

const glowCanvas = () => {
  const [c, g] = cv(256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(240,246,255,0.95)"); gr.addColorStop(0.3, "rgba(200,220,255,0.5)"); gr.addColorStop(1, "rgba(160,190,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return c;
};

export const EstadioGrande: React.FC<EscenarioProps> = ({ hora = "noche", publico = true }) => {
  const noche = hora === "noche";
  const pitchTex = useMemo(() => tex(cespedCanvas()), []);
  const glowTex = useMemo(() => tex(glowCanvas()), []);
  const sky = useMemo(() => skySphere(hora), [hora]);

  const filas = 10, fondo = 0.85, alto = 0.55;
  const crowd = useMemo(() => {
    if (!publico) return null;
    type P = { x: number; y: number; z: number; col: string };
    const pts: P[] = [];
    const r = rng(77);
    const push = (x: number, y: number, z: number) => {
      if (r() < 0.08) return;
      pts.push({ x: x + (r() - 0.5) * 0.16, y, z: z + (r() - 0.5) * 0.12, col: crowdColors[Math.floor(r() * crowdColors.length)] });
    };
    // grada del fondo (+z)
    for (let f = 0; f < filas; f++) {
      for (let x = -24; x <= 24; x += 0.58) push(x, 1.0 + f * alto + 0.33, 13.7 + f * fondo);
    }
    // gradas laterales
    for (const s of [-1, 1]) {
      for (let f = 0; f < filas; f++) {
        for (let z = -13; z <= 13; z += 0.58) push(s * (20.6 + f * fondo), 1.0 + f * alto + 0.33, z);
      }
    }
    const geo = new THREE.BoxGeometry(0.34, 0.44, 0.28);
    const material = new THREE.MeshStandardMaterial({ roughness: 1 });
    const mesh = new THREE.InstancedMesh(geo, material, pts.length);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    pts.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z);
      mesh.setMatrixAt(i, m);
      col.set(p.col).multiplyScalar(0.72 + 0.22 * r()); mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }, [publico]);

  const stands = useMemo(() => {
    const g = new THREE.Group();
    const concrete = mat("#3f4658", 0.92);
    const trim = mat("#2a4f96", 0.85);
    const rail = mat("#cfd6e2", 0.5, 0.4);
    for (let f = 0; f < filas; f++) {
      const y = 1.0 + f * alto;
      // fondo
      const b = new THREE.Mesh(new THREE.BoxGeometry(50, alto, fondo), concrete);
      b.position.set(0, y - alto / 2, 13.7 + f * fondo); g.add(b);
      // laterales
      for (const s of [-1, 1]) {
        const sb = new THREE.Mesh(new THREE.BoxGeometry(fondo, alto, 28), concrete);
        sb.position.set(s * (20.6 + f * fondo), y - alto / 2, 0); g.add(sb);
      }
    }
    // muros frontales de las gradas
    const wallF = new THREE.Mesh(new THREE.BoxGeometry(50, 1.0, 0.25), trim);
    wallF.position.set(0, 0.5, 13.25); g.add(wallF);
    for (const s of [-1, 1]) {
      const wallS = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 28), trim);
      wallS.position.set(s * 20.15, 0.5, 0); g.add(wallS);
    }
    // barandillas y techo de la grada del fondo
    const roof = new THREE.Mesh(new THREE.BoxGeometry(52, 0.35, 10), mat("#262c3c", 0.8));
    roof.position.set(0, 8.6, 21.5); g.add(roof);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(52, 0.4, 0.3), mat("#3a4b78", 0.7));
    fascia.position.set(0, 8.15, 16.6); g.add(fascia);
    for (const s of [-1, 1]) {
      const sr = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 30), mat("#262c3c", 0.8));
      sr.position.set(s * 26.5, 8.6, 0); g.add(sr);
    }
    const railing = new THREE.Mesh(new THREE.BoxGeometry(50, 0.08, 0.08), rail);
    railing.position.set(0, 1.25, 16.7); g.add(railing);
    // vallas publicitarias genéricas (colores planos, sin marcas)
    const adCols = ["#2a4f96", "#f0ede4", "#2a4f96", "#c9a13b"];
    for (let i = 0; i < 10; i++) {
      const ad = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.75, 0.12), mat(adCols[i % adCols.length], 0.6));
      ad.position.set(-22 + i * 4.9, 0.4, 12.75); g.add(ad);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const ad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 4.9), mat(adCols[(i + 1) % adCols.length], 0.6));
        ad.position.set(s * 19.65, 0.4, -10 + i * 5); g.add(ad);
      }
    }
    return g;
  }, [noche]);

  const torres: Array<[number, number]> = [[-11.5, 13.1], [11.5, 13.1], [-20, 2], [20, 2]];
  const beam = noche ? 1 : 0.55;

  return (
    <group>
      <primitive object={sky} dispose={null} />
      {/* césped */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.85 })}>
        <planeGeometry args={[40, 26]} />
      </mesh>
      {/* césped exterior */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={mat("#1f4a28", 0.95)}>
        <planeGeometry args={[90, 90]} />
      </mesh>
      <primitive object={stands} dispose={null} />
      {crowd && <primitive object={crowd} dispose={null} />}

      {/* torres de focos */}
      {torres.map(([x, z], i) => {
        const toCenter = new THREE.Vector3(-x, 0, -z).normalize();
        const yaw = Math.atan2(toCenter.x, toCenter.z);
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 7.5, 0]} material={mat("#5b6375", 0.5, 0.5)}><cylinderGeometry args={[0.2, 0.3, 15, 10]} /></mesh>
            <group position={[0, 14.6, 0]} rotation={[0.6, yaw, 0]}>
              <mesh material={mat("#2c3242", 0.6)}><boxGeometry args={[4.4, 2.4, 0.35]} /></mesh>
              {[-1.6, -0.55, 0.55, 1.6].map((bx) => [-0.55, 0.55].map((by) => (
                <mesh key={`${bx}-${by}`} position={[bx, by, 0.19]} material={emat("#f4f8ff")}><boxGeometry args={[0.9, 0.8, 0.06]} /></mesh>
              )))}
              <mesh position={[0, 0, 1.4]} material={new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: beam, toneMapped: false })}>
                <planeGeometry args={[12, 9]} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* ---- luces ---- */}
      <hemisphereLight args={noche ? ["#8ea4e0", "#2c3148", 0.9] : ["#ffd7b0", "#4a3f48", 1.0]} />
      <ambientLight intensity={noche ? 0.45 : 0.5} color={noche ? "#5d70b0" : "#8a7890"} />
      {/* focos: luz principal fría desde arriba y relleno cálido delante del personaje */}
      <directionalLight position={[0, 24, 10]} intensity={noche ? 2.3 : 1.4} color="#eef4ff" />
      <directionalLight position={[-18, 18, 8]} intensity={noche ? 1.3 : 0.9} color="#dbe6ff" />
      <directionalLight position={[18, 18, 8]} intensity={noche ? 1.3 : 0.9} color="#dbe6ff" />
      <directionalLight position={[0.5, 5, -9]} intensity={noche ? 1.9 : 1.5} color={noche ? "#fff3e2" : "#ffe3c4"} />
    </group>
  );
};
