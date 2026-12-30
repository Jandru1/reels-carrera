// Caras vivas (personajes nuevos): expresión que cambia dentro del plano, parpadeo y boca al hablar.
import React from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { NombreCara } from "../variantes/caraNueva";

export type CambioCara = { en: number; expresion: NombreCara };
export type GestoPersonaje = { nombre: string; expresion?: string; caras?: CambioCara[]; habla?: Array<[number, number]>; vista?: string };

const semilla = (s: string) => Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
const GIRO_MAX = 0.75; // radianes: la cabeza no se retuerce más que esto

// gira la cabeza hacia lo que se mira; parte siempre de su postura original, así no se acumula
const apuntar = (cabeza: THREE.Object3D, objetivo: THREE.Vector3) => {
  const q0 = (cabeza.userData.q0 ||= cabeza.quaternion.clone()) as THREE.Quaternion;
  cabeza.quaternion.copy(q0);
  cabeza.updateMatrixWorld(true);
  const wq = cabeza.getWorldQuaternion(new THREE.Quaternion());
  const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(wq);
  const hacia = objetivo.clone().sub(cabeza.localToWorld(new THREE.Vector3(0, 0.18, 0))).normalize();
  const giro = new THREE.Quaternion().setFromUnitVectors(frente, hacia);
  const angulo = frente.angleTo(hacia);
  if (angulo > GIRO_MAX) giro.slerp(new THREE.Quaternion(), 1 - GIRO_MAX / angulo);
  const pq = cabeza.parent!.getWorldQuaternion(new THREE.Quaternion());
  cabeza.quaternion.copy(pq.invert().multiply(giro.multiply(wq)));
  cabeza.updateMatrixWorld(true);
};

// parpadeo de 5 fotogramas cada 2-3 s, a destiempo entre personajes
const PARPADEO = [0.5, 1, 1, 0.6, 0.25];
const BOCA = [0.2, 0.7, 1, 0.5, 0.1, 0.6, 0.9, 0.3, 0.8, 0.45, 0.1, 0.55];

export const Caras: React.FC<{ personajes: GestoPersonaje[]; frame: number; fps: number; camara: [number, number, number] }> = ({ personajes, frame, fps, camara }) => {
  useFrame(({ scene }) => {
    // forzado: las piezas colgadas de los huesos no se recalculan solas y saldrían en el centro del escenario
    scene.updateMatrixWorld(true);
    const carasVivas = new Map<string, THREE.Object3D>();
    scene.traverse((o) => { if (o.userData.cara) carasVivas.set(o.userData.cara.quien, o); });
    scene.traverse((o) => {
      const cara = o.userData.cara as { quien: string; pinta: (e?: NombreCara, p?: number, h?: number) => void } | undefined;
      if (!cara) return;
      const p = personajes.find((q) => q.nombre === cara.quien);
      const t = frame / fps, n = semilla(cara.quien);
      // "frente:<nombre>": agacha la cabeza hasta juntar la frente con la del otro, con los ojos cerrados (despedida)
      const enFrente = !!p?.vista?.startsWith("frente:");
      if (p?.vista && o.parent) {
        const mira = p.vista.replace("frente:", "");
        const otro = carasVivas.get(mira);
        if (mira !== "camara" && !personajes.some((q) => q.nombre === mira)) throw new Error(`Caras: vista desconocida '${mira}'`);
        // el otro personaje puede no haber terminado de cargar: se apunta en el fotograma siguiente
        if (mira === "camara" || otro) apuntar(o.parent, otro ? otro.localToWorld(new THREE.Vector3(0, 0.18, 0)).add(new THREE.Vector3(0, enFrente ? -0.34 : 0, 0)) : new THREE.Vector3(...camara));
      }
      const cambio = p?.caras?.filter((c) => t >= c.en).pop();
      const ciclo = 66 + (n % 30), k = (frame + (n % ciclo)) % ciclo;
      const habla = p?.habla?.some(([a, b]) => t >= a && t <= b) ? BOCA[Math.floor((frame + n) / 3) % BOCA.length] : 0;
      cara.pinta((cambio?.expresion ?? p?.expresion) as NombreCara | undefined, enFrente && t > 0.7 ? 1 : PARPADEO[k] ?? 0, habla);
    });
  });
  return null;
};
