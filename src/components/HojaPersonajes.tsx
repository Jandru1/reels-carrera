// Character sheet v2 (still image only): draws the four cast figures with the upgraded toon style on a canvas.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { drawSheet } from "../videos/pruebaC/toonV2";

export const HojaPersonajes: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (g) drawSheet(g, cv.width, cv.height);
  }, []);
  return (
    <AbsoluteFill style={{ backgroundColor: "#f3e8d4" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ width: 1080, height: 1920 }} />
    </AbsoluteFill>
  );
};
