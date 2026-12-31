// Tarjeta de jugador en pantalla: cara, media y club. El guion la pide por plano:
//   "tarjeta": { "quien": "tu", "media": 52 }
// Las caras son retratos del propio muñeco (public/tarjeta/, se generan con src/perfil "Retrato").
import React from "react";
import { Img, getInputProps, spring, staticFile, useCurrentFrame } from "remotion";

export type MotorTarjeta = { quien: "tu" | "hermano"; media: number; detalle?: string; atributos?: Record<string, number> };

const TINTA = "#171019";
const FUENTE = "'Avenir Next Condensed', 'Arial Narrow', Impact, sans-serif";
const JUGADORES = {
  tu: { nombre: "TÚ", detalle: "16 años · sin equipo", fondo: ["#2a7de8", "#1c66cc"], banda: "#171019", letra: "#ffffff" },
  hermano: { nombre: "TU HERMANO", detalle: "21 años · Real Madrid", fondo: ["#fbf8ee", "#e9dfbd"], banda: "#d4af37", letra: "#171019" },
};

const rotulo: React.CSSProperties = {
  fontFamily: FUENTE, fontWeight: 900, color: "#fff", textTransform: "uppercase", textAlign: "center",
  WebkitTextStroke: `12px ${TINTA}`, paintOrder: "stroke fill", lineHeight: 1,
};

export const Tarjeta: React.FC<{ tarjeta: MotorTarjeta }> = ({ tarjeta }) => {
  const frame = useCurrentFrame();
  const j = JUGADORES[tarjeta.quien];
  const ent = spring({ frame: frame - 4, fps: 30, config: { damping: 12, stiffness: 160, mass: 0.7 } });
  // el número sube hasta la media en algo menos de un segundo
  const u = Math.max(0, Math.min(1, (frame - 6) / 20));
  const media = Math.round(tarjeta.media * (1 - Math.pow(1 - u, 2)));
  return (
    <div
      style={{
        position: "absolute", left: 46, top: tarjeta.atributos ? 1090 : 1178, width: 430, height: tarjeta.atributos ? 710 : 590, overflow: "hidden",
        border: `10px solid ${TINTA}`, borderRadius: 34, boxShadow: `14px 16px 0 ${TINTA}`,
        background: `repeating-conic-gradient(from 0deg at 50% 45%, ${j.fondo[0]} 0deg 9deg, ${j.fondo[1]} 9deg 18deg)`,
        opacity: Math.min(1, ent * 2), transformOrigin: "0 0", transform: `scale(0.74) translateY(${(1 - ent) * 220}px) rotate(${-3 - (1 - ent) * 8}deg)`,
      }}
    >
      <Img src={staticFile(`tarjeta/${(getInputProps() as { guion?: { personajes_nuevos?: boolean } }).guion?.personajes_nuevos ? "nuevo_" : ""}${tarjeta.quien}.png`)} style={{ position: "absolute", left: 72, top: 104, width: 350, height: 350 }} />
      <div style={{ position: "absolute", left: 24, top: 18 }}>
        <div style={{ ...rotulo, fontSize: 150 }}>{media}</div>
        <div style={{ ...rotulo, fontSize: 40, letterSpacing: 2, WebkitTextStroke: `8px ${TINTA}` }}>Media</div>
      </div>
      {tarjeta.atributos && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, height: 122, background: "#ffffff", borderTop: `8px solid ${TINTA}`, display: "flex", justifyContent: "space-around", alignItems: "center", fontFamily: FUENTE, fontWeight: 900, color: TINTA, textTransform: "uppercase", lineHeight: 1 }}>
          {Object.entries(tarjeta.atributos).map(([nombre, valor]) => (
            <div key={nombre} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 68 }}>{Math.round(valor * (1 - Math.pow(1 - u, 2)))}</div>
              <div style={{ fontSize: 34 }}>{nombre}</div>
            </div>
          ))}
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, background: j.banda, borderTop: `8px solid ${TINTA}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: FUENTE, fontWeight: 900, color: j.letra, textTransform: "uppercase" }}>
        <div style={{ fontSize: tarjeta.quien === "tu" ? 78 : 62, lineHeight: 1 }}>{j.nombre}</div>
        <div style={{ fontSize: (tarjeta.detalle ?? j.detalle).length > 24 ? 27 : 32, lineHeight: 1, whiteSpace: "nowrap" }}>{tarjeta.detalle ?? j.detalle}</div>
      </div>
    </div>
  );
};
