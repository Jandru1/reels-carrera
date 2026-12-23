// Utilidades compartidas por los escenarios reutilizables (fase 3, parte 2).
// Todo es geometría y texturas procedurales por código (canvas): nada de imágenes de IA.
import * as THREE from "three";

export type Hora = "atardecer" | "noche";
export type EscenarioProps = {
  hora?: Hora; // atardecer | noche (por defecto atardecer)
  publico?: boolean; // con o sin público (por defecto false)
};

export const cv = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

export const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
};

export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
/** Material mate reutilizable por color */
export const mat = (col: string | number, rough = 0.8, metal = 0) => {
  const k = `${col}|${rough}|${metal}`;
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: col as any, roughness: rough, metalness: metal }); mats.set(k, m); }
  return m;
};
export const emat = (col: string | number) => new THREE.MeshBasicMaterial({ color: col as any, toneMapped: false });

/** Cielo de fondo (esfera con degradado según la hora) */
export const skySphere = (hora: Hora) => {
  const noche = hora === "noche";
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: noche
        ? `varying vec3 vDir; void main(){ float h = normalize(vDir).y;
            vec3 hor = vec3(0.22, 0.30, 0.55); vec3 mid = vec3(0.09, 0.13, 0.32); vec3 top = vec3(0.02, 0.04, 0.11); vec3 low = vec3(0.05, 0.07, 0.15);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, h)); c = mix(c, top, smoothstep(0.12, 0.65, h)); c = mix(low, c, smoothstep(-0.08, 0.0, h));
            gl_FragColor = vec4(c, 1.0); }`
        : `varying vec3 vDir; void main(){ float h = normalize(vDir).y;
            vec3 hor = vec3(1.0, 0.66, 0.36); vec3 mid = vec3(0.86, 0.43, 0.40); vec3 top = vec3(0.19, 0.25, 0.52); vec3 low = vec3(0.60, 0.38, 0.30);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.17, h)); c = mix(c, top, smoothstep(0.1, 0.62, h)); c = mix(low, c, smoothstep(-0.07, 0.0, h));
            gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  m.renderOrder = -10;
  return m;
};

/** Fondo plano con degradado para ventanas (atardecer / noche) */
export const ventanaCanvas = (hora: Hora) => {
  const [c, g] = cv(256, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (hora === "noche") {
    gr.addColorStop(0, "#0b1430"); gr.addColorStop(0.6, "#25376e"); gr.addColorStop(1, "#4a5c94");
  } else {
    gr.addColorStop(0, "#3a4c8c"); gr.addColorStop(0.45, "#d9735a"); gr.addColorStop(0.72, "#ffc27a"); gr.addColorStop(1, "#ffdca0");
  }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  if (hora === "noche") {
    const r = rng(3);
    g.fillStyle = "#fff";
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * 256, r() * 150, 2, 2); }
    g.globalAlpha = 1;
    g.fillStyle = "#dfe8ff"; g.beginPath(); g.arc(190, 60, 16, 0, Math.PI * 2); g.fill();
  } else {
    const sunG = g.createRadialGradient(170, 150, 4, 170, 150, 60);
    sunG.addColorStop(0, "rgba(255,248,220,0.95)"); sunG.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = sunG; g.fillRect(0, 0, 256, 256);
  }
  // tejados lejanos
  g.fillStyle = hora === "noche" ? "#121a33" : "#5b3a3c";
  for (let i = 0; i < 7; i++) { const h = 18 + ((i * 37) % 26); g.fillRect(i * 36, 256 - h - 18, 40, h + 18); }
  return c;
};

/** Figura sencilla de público (juguete barato para gradas llenas) */
export const crowdColors = ["#e8e4dc", "#c94a3a", "#3c5fa8", "#e2b646", "#4c8a6a", "#d17a3a", "#8a5bb0", "#e7a3b0", "#3b4256", "#f0d9b5"];

