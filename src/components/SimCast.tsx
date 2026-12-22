// SimFinal cast sheet (still): the two brothers of the video drawn full body with the v3 rig (simFinal/toonV2),
// athletic proportions: brother (all white + gold) and you (blaugrana stripes), front view + two action poses.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen } from "../videos/simFinal/toon";
import { drawFigureV2, FigureSpec } from "../videos/simFinal/toonV2";

const KIT_BARCA = { kind: "kit" as const, shirt: "#23408f", stripes: "#a51d3c", trim: "#a51d3c", shorts: "#1f3a8a", shortsTrim: "#a51d3c", socks: "#1f3a8a", socksTrim: "#a51d3c", boots: "#1a1c24", sole: "#e9e4d8" };
const KIT_MADRID = { kind: "kit" as const, shirt: "#f7f5ef", trim: "#d9b45a", shorts: "#f1eee4", shortsTrim: "#d9b45a", socks: "#f5f2ea", socksTrim: "#d9b45a", boots: "#1a1c24", sole: "#e9e4d8", number: "9" };
const YOU: FigureSpec = { build: "teen", skin: "#f8d5b0", hair: "crop", hairCol: "#e6bf62", hairShade: "#a97a36", hairLit: "#f6da92", iris: "#4f74c4", expr: "confident", outfit: KIT_BARCA };
const BRO: FigureSpec = { build: "athletic", skin: "#f3cba2", hair: "tousled", hairCol: "#3a2a22", hairShade: "#1f1614", hairLit: "#6a4e3c", iris: "#4a3226", expr: "smirk", stubble: true, outfit: KIT_MADRID };

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};

export const drawSimCast = (g: CanvasRenderingContext2D, W: number, H: number) => {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#f7efdd"); bg.addColorStop(1, "#ecdcc0");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(140,110,80,0.10)";
  for (let y = 40; y < H; y += 40) for (let x = 40; x < W; x += 40) g.fillRect(x, y, 2, 2);
  g.fillStyle = "#241726"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = "800 44px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  g.fillText("LOS DOS HERMANOS · VÍDEO DEL BERNABÉU", W / 2, 92);
  g.font = "600 23px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.fillStyle = "#6a4a3a";
  g.fillText("estilo v3 · cuerpo atlético en V · brazos largos hasta medio muslo · piernas largas con gemelos", W / 2, 128);

  const cell = (x: number, y: number, w: number, h: number) => {
    g.save(); g.shadowColor = "rgba(60,36,40,0.22)"; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fillStyle = "#fbf6ea"; roundRect(g, x, y, w, h, 26); g.fill(); g.restore();
    const fx = x + w / 2, fy = y + h - 46;
    const sg = g.createRadialGradient(fx, fy, 6, fx, fy, w * 0.36);
    sg.addColorStop(0, "rgba(70,44,50,0.32)"); sg.addColorStop(1, "rgba(70,44,50,0)");
    g.save(); g.translate(fx, fy); g.scale(1, 0.16); g.translate(-fx, -fy); g.fillStyle = sg; g.beginPath(); g.arc(fx, fy, w * 0.36, 0, Math.PI * 2); g.fill(); g.restore();
  };
  const fig = (spec: FigureSpec, x: number, y: number, k: number) => {
    g.save(); g.translate(x, y); g.scale(k, k);
    drawFigureV2(new Pen(g), spec);
    g.restore();
  };
  // full-body front figures
  cell(30, 150, 500, 860); cell(550, 150, 500, 860);
  fig(BRO, 30, 150 + 76, 0.80);
  fig(YOU, 550, 150 + 76, 0.80);
  g.fillStyle = "#241726"; g.font = "800 30px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  g.fillText("TU HERMANO · 21 años", 280, 1044);
  g.fillText("TÚ · 16 años", 800, 1044);
  g.font = "600 21px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.fillStyle = "#6a4a3a";
  g.fillText("moreno · camiseta blanca con ribetes dorados", 280, 1072);
  g.fillText("rubio · azulgrana a rayas", 800, 1072);
  // action poses
  cell(30, 1094, 500, 430); cell(550, 1094, 500, 430);
  fig({ ...BRO, expr: "grin", pose: { kick: 0.9, tilt: -7, armL: 0.35, armR: 0.45 } }, 30 + 50, 1094 + 18, 0.40);
  fig({ ...YOU, expr: "stern", pose: { run: 0.25, tilt: 2 } }, 550 + 50, 1094 + 18, 0.40);
  g.fillStyle = "#241726"; g.font = "800 24px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  g.fillText("CHUTANDO", 280, 1506);
  g.fillText("CORRIENDO", 800, 1506);
  // close-up heads
  cell(30, 1564, 1020, 326);
  g.save(); g.beginPath(); roundRect(g, 30, 1564, 1020, 326, 26); g.clip();
  g.save(); g.translate(285 - 300 * 1.5, 1742 - 228.6 * 1.5); g.scale(1.5, 1.5); drawFigureV2(new Pen(g), BRO); g.restore();
  g.save(); g.translate(800 - 300 * 1.5, 1742 - 247.7 * 1.5); g.scale(1.5, 1.5); drawFigureV2(new Pen(g), YOU); g.restore();
  g.restore();
  g.fillStyle = "#241726"; g.font = "800 20px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  g.fillText("CARAS AL TAMAÑO QUE SE VERÁN EN EL PRIMER PLANO", W / 2, 1540);
};

export const SimCast: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d"); if (g) drawSimCast(g, cv.width, cv.height);
  }, []);
  return (
    <AbsoluteFill style={{ backgroundColor: "#f3e8d4" }}>
      <canvas ref={ref} width={1080} height={1920} style={{ width: 1080, height: 1920 }} />
    </AbsoluteFill>
  );
};
