// Línea de tiempo común a B1 y B2 (240 f = 8 s a 30 fps):
//   0-89   carrera con balón, perfil, cámara lateral que sigue al jugador (0-119: sigue corriendo hasta el chute)
//   90-149 chute a portería en tres cuartos (impacto en f=133)
//   150-179 viñeta estática (destello blanco de 2 f al entrar y al salir)
//   180-198 el balón entra en la red
//   199-239 celebración
// El balón y la cámara son idénticos en las dos versiones; solo cambia cómo se anima el muñeco.
import * as THREE from "three";

export const FPS = 30;
export const TOTAL = 240;
export const SHOT = { RUN: 0, KICK: 90, PANEL: 133, GOAL: 163, CELEB: 182 } as const;
export const KICK_F = 133; // fotograma de impacto: el pie (punta) toca el balón en el clip chutar F14 (120 + 13)
export const CLIP_START = 120; // fotograma en que empieza el clip chutar (B2) / la carrera de aproximación final (B1)
export const CLIP_CONTACT = 14; // F15 (1-based) del clip chutar = índice 14
export const ENTRY_F = 166; // el balón cruza la línea de gol (3 f tras SHOT.GOAL=163, igual que antes era 183=180+3)
export const PANEL_FLASH = [133, 134, 161, 162]; // destellos blancos de 2 f en entrada (133-134) y salida (161-162) del panel

// ---- geometría de la escena (1 unidad = 1 m; el muñeco V4 mide ~1,8) ----
export const GOAL_X = 20;
export const GOAL_HALF = 3.66;
export const GOAL_H = 2.44;
export const GOAL_BACK_TOP = 21.5; // la red llega hasta aquí arriba
export const GOAL_BACK_BOT = 21.9; // y hasta aquí en el suelo
export const BALL_R = 0.11;
export const K_SCALE = 0.95; // escala de los desplazamientos del esqueleto Mixamo (B2) para que las piezas V4 encajen

// el jugador corre a lo largo de +X. En el chute mira casi a +X, girado 0,1 rad hacia la cámara (-Z)
export const FACE_RUN = Math.PI / 2;
export const FACE_KICK = Math.PI / 2 - 0.1;
export const FACE_CELEB = 2.85;
export const FWD: [number, number] = [Math.sin(FACE_KICK), Math.cos(FACE_KICK)]; // (0.995, 0.0998)
export const KICK = { x: 9.9, z: 0.49 }; // centro del balón en el momento del chute
export const BALL_LOCAL_Z = 1.80 * K_SCALE; // distancia del balón al origen del clip chutar (z local, punta del pie en F14 ~1,72-1,76)
export const P0 = { x: KICK.x - BALL_LOCAL_Z * FWD[0], z: KICK.z - BALL_LOCAL_Z * FWD[1] }; // inicio de la aproximación final (f=120)
export const CELEB = { x: 10.6, z: 1.0 };
export const E = { x: GOAL_X + 0.02, y: 1.88, z: 1.5 }; // punto de entrada en la portería
export const RUN_V = 5.0; // m/s durante la carrera (f 0-120): velocidad medida del apoyo del pie en correr.fbx (~5,0 m/s)
export const RUN_X0 = P0.x - RUN_V * 4;
// ciclo de zancada del clip correr (0,6333 s = 19 f): 2 zancadas = 1 ciclo completo
export const RUN_CYCLE_F = 19;
export const RUN_TAP_F = 4; // fase del ciclo en que la bota izquierda llega más adelante (punta V4 a +0,462 m del cuerpo)
export const DRIB_MIN = 0.50; // distancia mínima balón-cuerpo (m), justo en el toque
export const DRIB_AMP = 0.06; // avance extra que gana el balón tras el toque; velocidad media = RUN_V

const fr = (f: number) => f / FPS;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** avance del jugador (m) desde P0 en el chute: acelera-plantilla en 131 y frena hasta parar en 155 */
export const kickAdv = (f: number) => {
  const v0 = 2.55;
  const v = (t: number) => (t < 131 ? v0 : v0 * Math.max(0, 1 - (t - 131) / 24));
  let s = 0;
  const n = 400;
  for (let i = 0; i < n; i++) s += v(120 + ((f - 120) * (i + 0.5)) / n) * ((f - 120) / n / FPS);
  return s;
};
const ADV_FRAMES: number[] = Array.from({ length: 400 }, (_, i) => kickAdv(120 + i / 30));

/** posición del jugador en el plano (x, z) (igual en B1 y B2 dentro de cada plano) */
export const actorAt = (f: number) => {
  if (f <= CLIP_START) return { x: RUN_X0 + RUN_V * fr(f), z: P0.z };
  const s = ADV_FRAMES[Math.min(399, Math.max(0, Math.round((f - 120) * 30)))];
  return { x: P0.x + FWD[0] * s, z: P0.z + FWD[1] * s };
};

// ---- balón: simulación determinista fotograma a fotograma ----
export type BallState = { x: number; y: number; z: number; rz: number };
const ballPts: BallState[] = [];
{
  const T = (ENTRY_F - KICK_F) / FPS;
  const vx = (E.x - KICK.x) / T, vz = (E.z - KICK.z) / T;
  const vy0 = (E.y - BALL_R + 0.5 * 9.8 * T * T) / T;
  const vEntryY = vy0 - 9.8 * T;
  let x = E.x, y = E.y, z = E.z, ux = vx, uy = vEntryY, uz = vz, rest = false;
  const dt = 1 / FPS;
  let roll = 0, prevBx = 0;
  for (let f = 0; f < TOTAL; f++) {
    if (f < SHOT.KICK) {
      // conducción: el balón va 0,50-0,56 m por delante del cuerpo y recibe un toque del pie
      // cada ciclo completo (dos zancadas, cuando la bota izquierda llega a su punto más adelante).
      // Tras el toque gana algo de velocidad y se adelanta; luego frena hasta que el pie lo alcanza.
      // Velocidad media del balón = RUN_V (misma que el jugador).
      const r = RUN_X0 + RUN_V * fr(f);
      const p = (((f - RUN_TAP_F) / RUN_CYCLE_F) % 1 + 1) % 1;
      const bx = r + DRIB_MIN + DRIB_AMP * Math.sin(Math.PI * p);
      if (f > 0) roll -= (bx - prevBx) / BALL_R;
      prevBx = bx;
      const hop = 0.04 * (1 - p) * (1 - p) * Math.abs(Math.sin(2 * Math.PI * p));
      ballPts.push({ x: bx, y: BALL_R + hop, z: P0.z + 0.02 * Math.sin(Math.PI * p), rz: roll });
    } else if (f <= KICK_F) {
      // fase de chute: el balón está en el punto de chute hasta el impacto
      ballPts.push({ x: KICK.x, y: BALL_R, z: KICK.z, rz: roll });
    } else if (f < SHOT.PANEL) {
      // después del impacto hasta la viñeta: el balón vuela pero se ve en cámara
      // mantener el balón visible en la cámara frontal (un poco más alto y centrado)
      const t = (f - KICK_F) / FPS;
      const bx = KICK.x + vx * t;
      const by = BALL_R + vy0 * t - 4.9 * t * t;
      const bz = KICK.z + vz * t;
      ballPts.push({ x: bx, y: Math.max(by, BALL_R + 0.15), z: bz, rz: -(vx * t) / BALL_R * 0.3 });
    } else if (f < ENTRY_F) {
      const t = (f - KICK_F) / FPS;
      ballPts.push({ x: KICK.x + vx * t, y: BALL_R + vy0 * t - 4.9 * t * t, z: KICK.z + vz * t, rz: -(vx * t) / BALL_R * 0.3 });
    } else {
      if (f > ENTRY_F && !rest) {
        // dentro de la red: frena en seco, cae y bota
        ux *= Math.exp(-dt / 0.045); uz *= Math.exp(-dt / 0.1); uy -= 6.0 * dt;
        x += ux * dt; y += uy * dt; z += uz * dt;
        if (y < BALL_R) {
          y = BALL_R;
          if (Math.abs(uy) > 0.9) { uy = -uy * 0.32; ux *= 0.4; uz *= 0.5; } else { uy = 0; ux = 0; uz = 0; rest = true; }
        }
      }
      ballPts.push({ x, y, z, rz: -2.2 - 0.6 * (f - ENTRY_F) / 30 });
    }
  }
}
export const ballAt = (f: number): BallState => ballPts[Math.min(TOTAL - 1, Math.max(0, f))];

/** abombamiento de la red (m) tras el impacto del balón: empuja, rebota y se amortigua */
export const NET_RIPPLE: number[] = Array.from({ length: TOTAL }, (_, f) => {
  const t = (f - ENTRY_F) / FPS;
  if (t < 0 || f >= SHOT.CELEB) return 0;
  return 0.34 * (1 - Math.exp(-t / 0.035)) * Math.exp(-t / 0.2) * Math.cos((2 * Math.PI * t) / 0.19);
});

// ---- cámara: 4 planos con transición suave perfil -> frontal ----
export type Cam = { pos: [number, number, number]; look: [number, number, number]; fov: number };
export const camAt = (f: number): Cam => {
  if (f < SHOT.KICK) {
    const a = actorAt(f);
    const w = (2 * Math.PI * f) / 60;
    return { pos: [a.x + 0.85 + 0.1 * Math.sin(w), 1.12 + 0.04 * Math.sin(w * 0.8 + 1), -4.3], look: [a.x + 0.3, 0.92, a.z], fov: 42 };
  }
  if (f < SHOT.PANEL) {
    // transición suave 90-100: interpola entre cámara lateral y cámara 3/4 frontal
    const a = actorAt(f);
    const t = f <= 100 ? (f - SHOT.KICK) / 10 : 1; // 10 frames de transición
    const sidePos: [number, number, number] = [a.x + 0.85, 1.12, -4.3];
    const sideLook: [number, number, number] = [a.x + 0.3, 0.92, a.z];
    const frontPos: [number, number, number] = [a.x + 4.4, 1.36, a.z - 3.0];
    const frontLook: [number, number, number] = [a.x + 0.45, 1.02, a.z + 0.1];
    const pos = [
      sidePos[0] + (frontPos[0] - sidePos[0]) * t,
      sidePos[1] + (frontPos[1] - sidePos[1]) * t,
      sidePos[2] + (frontPos[2] - sidePos[2]) * t,
    ] as [number, number, number];
    const look = [
      sideLook[0] + (frontLook[0] - sideLook[0]) * t,
      sideLook[1] + (frontLook[1] - sideLook[1]) * t,
      sideLook[2] + (frontLook[2] - sideLook[2]) * t,
    ] as [number, number, number];
    return { pos, look, fov: 42 };
  }
  if (f < SHOT.CELEB) {
    const t = clamp01((f - SHOT.GOAL) / 19);
    return { pos: [15.9 + 0.3 * t, 1.52, -3.05], look: [20.75, 1.32, 1.3], fov: 40 };
  }
  const t = clamp01((f - SHOT.CELEB) / 41);
  return { pos: [11.95 - 0.3 * t, 1.26, -3.5 + 0.15 * t], look: [CELEB.x - 0.05, 1.1, CELEB.z], fov: 42 };
};

export const camApply = (cam: THREE.PerspectiveCamera, f: number) => {
  const c = camAt(f);
  cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(c.look[0], c.look[1], c.look[2]);
  if (Math.abs(cam.fov - c.fov) > 1e-4) cam.fov = c.fov;
  cam.updateProjectionMatrix();
  cam.near = 0.1; cam.far = 900;
};
