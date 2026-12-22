import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/**
 * Prueba de estilo B: ilustración 2D con IA (novela gráfica) animada.
 * 3 planos con Ken Burns (zoom/pan lento), parallax de polvo y luz, transición de empuje con blur.
 */

const W = 1080;
const H = 1920;
const ENTER = 12; // frames de transición de entrada
const EXIT = 12; // frames de salida de la escena que se va

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type ShotCfg = {
  src: string;
  from: number;
  dur: number;
  dir: 1 | -1 | 0; // dirección de entrada (1 = desde la derecha)
  s0: number;
  s1: number;
  origin: string;
  panX0: number;
  panY0: number;
  panX1: number;
  panY1: number;
  easeIn?: boolean;
};

const Shot: React.FC<{cfg: ShotCfg; isFirst?: boolean}> = ({cfg, isFirst}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {dur, dir, s0, s1, origin} = cfg;

  // --- Ken Burns: progreso 0..1 con easing suave (más movimiento al principio) ---
  // pequeño "respiro" de cámara para que nunca quede congelado
  const p = interpolate(f, [0, dur - 1], [0, 1], clamp);
  const eased = cfg.easeIn
    ? Easing.out(Easing.cubic)(Math.min(1, p * 1.15))
    : Easing.inOut(Easing.sin)(p);
  const scale = s0 + (s1 - s0) * eased;
  const panX = cfg.panX0 + (cfg.panX1 - cfg.panX0) * eased;
  const panY = cfg.panY0 + (cfg.panY1 - cfg.panY0) * eased;
  const t = f / fps;
  const breatheX = Math.sin(t * 0.9) * 4;
  const breatheY = Math.cos(t * 0.7) * 5;

  // --- Transición de entrada: el plano llega empujando desde un lado con blur ---
  let enterX = 0;
  let enterBlur = 0;
  let enterScale = 1;
  if (dir !== 0) {
    const inP = interpolate(f, [0, ENTER], [0, 1], clamp);
    const e = Easing.out(Easing.cubic)(inP);
    enterX = (1 - e) * W * dir * 0.9;
    enterBlur = (1 - e) * 16;
    enterScale = 1 + (1 - e) * 0.06;
  }

  // --- Transición de salida: este plano se queda atrás mientras llega el siguiente ---
  let exitX = 0;
  let exitScale = 1;
  let exitDark = 0;
  if (f > dur - EXIT) {
    const outP = interpolate(f, [dur - EXIT, dur], [0, 1], clamp);
    const e = Easing.in(Easing.cubic)(outP);
    const nextDir = cfg.dir === 0 ? 1 : -cfg.dir;
    exitX = e * W * 0.22 * nextDir * -1;
    exitScale = 1 - e * 0.06;
    exitDark = e * 0.35;
  }

  // Fundido inicial desde destello cálido en el primer plano
  const warmIn = isFirst ? interpolate(f, [0, 10], [0.85, 0], clamp) : 0;

  const totalScale = scale * enterScale * exitScale;
  const tx = panX + breatheX + enterX + exitX;
  const ty = panY + breatheY;
  const blur = enterBlur > 0.05 ? `blur(${enterBlur.toFixed(2)}px)` : undefined;

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#1a0d12'}}>
      <Img
        src={staticFile(cfg.src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${totalScale.toFixed(4)})`,
          transformOrigin: origin,
          filter: blur,
          willChange: 'transform',
        }}
      />
      {/* Oscurecimiento de la escena que se queda atrás */}
      <AbsoluteFill style={{backgroundColor: `rgba(26,10,20,${exitDark.toFixed(3)})`}} />
      {/* Destello cálido de apertura */}
      {warmIn > 0 ? (
        <AbsoluteFill style={{backgroundColor: `rgba(255,214,150,${warmIn.toFixed(3)})`}} />
      ) : null}
    </AbsoluteFill>
  );
};

/** Capa de motas de polvo dorado: determinista y compartida entre planos (continúa a través de los cortes). */
const DustLayer: React.FC<{
  globalFrame: number;
  count: number;
  seed: string;
  speed: number;
  sizeMin: number;
  sizeMax: number;
  opacity: number;
  blurPx: number;
}> = ({globalFrame, count, seed, speed, sizeMin, sizeMax, opacity, blurPx}) => {
  const t = globalFrame / 30;
  const motes: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const r0 = random(`${seed}-x-${i}`);
    const r1 = random(`${seed}-y-${i}`);
    const r2 = random(`${seed}-s-${i}`);
    const r3 = random(`${seed}-v-${i}`);
    const r4 = random(`${seed}-o-${i}`);
    const size = sizeMin + (sizeMax - sizeMin) * r2;
    const vx = (r3 - 0.3) * 70 * speed;
    const vy = -(18 + r4 * 46) * speed;
    const x = (((r0 * (W + 80) + vx * t) % (W + 80)) + (W + 80)) % (W + 80) - 40;
    const y = (((r1 * (H + 80) + vy * t) % (H + 80)) + (H + 80)) % (H + 80) - 40;
    const twinkle = 0.65 + 0.35 * Math.sin(t * (1.2 + r4 * 2.4) + r3 * 6.28);
    const o = opacity * (0.35 + 0.65 * r4) * twinkle;
    motes.push(
      <div
        key={i}
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255,232,180,1) 0%, rgba(255,196,110,0.75) 45%, rgba(255,170,80,0) 72%)',
          opacity: o,
          filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
        }}
      />,
    );
  }
  return <AbsoluteFill style={{pointerEvents: 'none'}}>{motes}</AbsoluteFill>;
};

/** Fuga de luz cálida que se desplaza despacio (capa de parallax atmosférico). */
const LightLeak: React.FC<{globalFrame: number}> = ({globalFrame}) => {
  const t = globalFrame / 30;
  const x = 75 + Math.sin(t * 0.45) * 14; // %
  const y = 22 + Math.cos(t * 0.33) * 6;
  const o = 0.34 + 0.1 * Math.sin(t * 1.3);
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: `${x - 45}%`,
          top: `${y - 30}%`,
          width: '90%',
          height: '60%',
          background:
            'radial-gradient(ellipse at center, rgba(255,196,120,0.9) 0%, rgba(255,150,80,0.45) 35%, rgba(255,120,60,0) 70%)',
          opacity: o,
          filter: 'blur(10px)',
        }}
      />
    </AbsoluteFill>
  );
};

export const PruebaB: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  // Grano de película sutil: la semilla cambia con el frame (determinista)
  const grainSeed = frame % 24;

  const shots: ShotCfg[] = [
    {
      src: 'prueba_B/02_plano_general.png',
      from: 0,
      dur: 112,
      dir: 0,
      s0: 1.06,
      s1: 1.19,
      origin: '50% 52%',
      panX0: 6,
      panY0: 30,
      panX1: -10,
      panY1: -46,
      easeIn: true,
    },
    {
      src: 'prueba_B/03_ojeadores.png',
      from: 100,
      dur: 112,
      dir: 1,
      s0: 1.07,
      s1: 1.2,
      origin: '48% 46%',
      panX0: 26,
      panY0: 18,
      panX1: -22,
      panY1: -34,
    },
    {
      src: 'prueba_B/04_primer_plano.png',
      from: 200,
      dur: 100,
      dir: 1,
      s0: 1.06,
      s1: 1.22,
      origin: '47% 36%',
      panX0: 14,
      panY0: 16,
      panX1: -8,
      panY1: -26,
    },
  ];

  // Fuerza bruta de seguridad de duración total
  const total = durationInFrames;

  return (
    <AbsoluteFill style={{backgroundColor: '#1a0d12'}}>
      {shots.map((cfg, i) => (
        <Sequence key={cfg.src} from={cfg.from} durationInFrames={Math.min(cfg.dur, total - cfg.from)}>
          <Shot cfg={cfg} isFirst={i === 0} />
        </Sequence>
      ))}

      {/* Parallax atmosférico: polvo lejano (lento), fuga de luz, polvo cercano (rápido y desenfocado) */}
      <DustLayer
        globalFrame={frame}
        count={26}
        seed="far"
        speed={0.55}
        sizeMin={3}
        sizeMax={8}
        opacity={0.5}
        blurPx={1.2}
      />
      <LightLeak globalFrame={frame} />
      <DustLayer
        globalFrame={frame}
        count={12}
        seed="near"
        speed={1.6}
        sizeMin={12}
        sizeMax={30}
        opacity={0.42}
        blurPx={5}
      />

      {/* Viñeta cálida */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 78% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(38,12,24,0.5) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Grano de película */}
      <AbsoluteFill style={{opacity: 0.07, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <filter id="grainB">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={grainSeed} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width={W} height={H} filter="url(#grainB)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
