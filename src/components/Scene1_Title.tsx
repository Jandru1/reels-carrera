import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

interface Scene1_TitleProps {
  from: number;
  durationInFrames: number;
  accentColor: string;
}

export const Scene1_Title: React.FC<Scene1_TitleProps> = ({
  from,
  durationInFrames,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - from;

  // Entrada del texto principal
  const titleOpacity = interpolate(localFrame, [0, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleScale = spring({
    frame: localFrame,
    fps,
    config: { damping: 180, stiffness: 200, mass: 1 },
  });

  // Entrada del subtítulo (retrasado)
  const subtitleOpacity = interpolate(localFrame, [15, 35], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const subtitleY = interpolate(localFrame, [15, 35], [40, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Línea decorativa animada
  const lineWidth = interpolate(localFrame, [10, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (localFrame < 0 || localFrame >= durationInFrames) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '80px',
        boxSizing: 'border-box',
      }}
    >
      {/* Línea superior decorativa */}
      <div
        style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: `translateX(-50%) scaleX(${lineWidth})`,
          transformOrigin: 'center',
          width: '60%',
          height: '3px',
          background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
          borderRadius: '2px',
        }}
      />

      {/* Título principal */}
      <div
        style={{
          opacity: titleOpacity,
          transform: `scale(${titleScale})`,
          textAlign: 'center',
          zIndex: 10,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(64px, 8vw, 96px)',
            fontWeight: 900,
            lineHeight: 1.1,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '-0.02em',
            textTransform: 'uppercase',
            textShadow: `0 0 40px ${accentColor}40, 0 4px 20px rgba(0,0,0,0.5)`,
          }}
        >
          MODO CARRERA
        </h1>

        {/* Línea divisoria */}
        <div
          style={{
            width: '120px',
            height: '4px',
            background: accentColor,
            margin: '24px auto 0',
            borderRadius: '2px',
            boxShadow: `0 0 20px ${accentColor}`,
          }}
        />

        <h2
          style={{
            margin: '24px 0 0',
            fontSize: 'clamp(32px, 4vw, 48px)',
            fontWeight: 600,
            color: accentColor,
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            opacity: subtitleOpacity,
            transform: `translateY(${subtitleY}px)`,
          }}
        >
          Capítulo 1
        </h2>
      </div>

      {/* Línea inferior decorativa */}
      <div
        style={{
          position: 'absolute',
          bottom: '20%',
          left: '50%',
          transform: `translateX(-50%) scaleX(${lineWidth})`,
          transformOrigin: 'center',
          width: '60%',
          height: '3px',
          background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
          borderRadius: '2px',
        }}
      />

      {/* Partículas de fondo sutiles */}
      <BackgroundParticles frame={localFrame} accentColor={accentColor} />
    </div>
  );
};

// Partículas de fondo sutiles estilo broadcast
const BackgroundParticles: React.FC<{ frame: number; accentColor: string }> = ({
  frame,
  accentColor,
}) => {
  const particles = Array.from({ length: 12 }, (_, i) => {
    const seed = i * 137.5;
    const speed = 0.3 + (i % 3) * 0.15;
    const y = ((frame * speed + seed * 10) % 1920) - 100;
    const x = (seed * 7.3) % 1080;
    const size = 2 + (i % 3);
    const opacity = 0.15 + (i % 4) * 0.1;

    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: `${x}px`,
          top: `${y}px`,
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          background: accentColor,
          opacity,
          pointerEvents: 'none',
        }}
      />
    );
  });

  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>{particles}</div>;
};