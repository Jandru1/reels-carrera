// Caras vivas (personajes nuevos): expresión que cambia dentro del plano, parpadeo y boca al hablar.
import React from "react";
import { useFrame } from "@react-three/fiber";
import type { NombreCara } from "../variantes/caraNueva";

export type CambioCara = { en: number; expresion: NombreCara };
export type GestoPersonaje = { nombre: string; expresion?: string; caras?: CambioCara[]; habla?: Array<[number, number]> };

const semilla = (s: string) => Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
// parpadeo de 5 fotogramas cada 2-3 s, a destiempo entre personajes
const PARPADEO = [0.5, 1, 1, 0.6, 0.25];
const BOCA = [0.2, 0.7, 1, 0.5, 0.1, 0.6, 0.9, 0.3, 0.8, 0.45, 0.1, 0.55];

export const Caras: React.FC<{ personajes: GestoPersonaje[]; frame: number; fps: number }> = ({ personajes, frame, fps }) => {
  useFrame(({ scene }) => {
    scene.traverse((o) => {
      const cara = o.userData.cara as { quien: string; pinta: (e?: NombreCara, p?: number, h?: number) => void } | undefined;
      if (!cara) return;
      const p = personajes.find((q) => q.nombre === cara.quien);
      const t = frame / fps, n = semilla(cara.quien);
      const cambio = p?.caras?.filter((c) => t >= c.en).pop();
      const ciclo = 66 + (n % 30), k = (frame + (n % ciclo)) % ciclo;
      const habla = p?.habla?.some(([a, b]) => t >= a && t <= b) ? BOCA[Math.floor((frame + n) / 3) % BOCA.length] : 0;
      cara.pinta((cambio?.expresion ?? p?.expresion) as NombreCara | undefined, PARPADEO[k] ?? 0, habla);
    });
  });
  return null;
};
