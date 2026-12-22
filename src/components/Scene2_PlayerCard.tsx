import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

interface Scene2_PlayerCardProps {
  from: number;
  durationInFrames: number;
  playerName: string;
  age: number;
  club: string;
  division: string;
  overall: number;
  accentColor: string;
}

export const Scene2_PlayerCard: React.FC<Scene2_PlayerCardProps> = ({
  from,
  durationInFrames,
  playerName,
  age,
  club,
  division,
  overall,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - from;

  // Animación de entrada de la carta
  const cardScale = spring({
    frame: localFrame,
    fps,
    config: { damping: 200, stiffness: 180, mass: 1 },
  });

  const cardOpacity = interpolate(localFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardY = interpolate(localFrame, [0, 15], [60, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Animación de la valoración (contador)
  const overallValue = interpolate(localFrame, [20, 50], [0, overall], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Entrada escalonada de info del jugador
  const nameOpacity = interpolate(localFrame, [30, 45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const infoOpacity = interpolate(localFrame, [40, 55], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const badgeOpacity = interpolate(localFrame, [50, 65], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Brillo sweep en la carta
  const shinePos = interpolate(localFrame % 120, [0, 120], [-150, 150], {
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
        padding: '60px',
        boxSizing: 'border-box',
      }}
    >
      {/* Carta del jugador */}
      <div
        style={{
          opacity: cardOpacity,
          transform: `translateY(${cardY}px) scale(${cardScale})`,
          position: 'relative',
          width: '90%',
          maxWidth: '720px',
          aspectRatio: '340 / 480',
          borderRadius: '24px',
          background: `linear-gradient(145deg, #141414 0%, #0d0d0d 50%, #0a0a0a 100%)`,
          border: `2px solid ${accentColor}40`,
          boxShadow: `
            0 0 60px ${accentColor}20,
            0 20px 40px rgba(0,0,0,0.6),
            inset 0 1px 0 ${accentColor}20,
            inset 0 -1px 0 #00000080
          `,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Brillo sweep */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: `${shinePos}%`,
            width: '60%',
            height: '100%',
            background: `linear-gradient(90deg, transparent, ${accentColor}15, transparent)`,
            transform: 'skewX(-20deg)',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        />

        {/* Header de la carta - Valoración */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            padding: '32px 24px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
            }}
          >
            {/* Valoración principal */}
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  width: '110px',
                  height: '110px',
                  borderRadius: '50%',
                  border: `4px solid ${accentColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'radial-gradient(circle at 30% 30%, #1a1a1a, #0a0a0a)',
                  boxShadow: `
                    0 0 30px ${accentColor}40,
                    inset 0 2px 0 ${accentColor}40,
                    inset 0 -2px 0 #00000080
                  `,
                }}
              >
                <span
                  style={{
                    fontSize: '42px',
                    fontWeight: 900,
                    color: accentColor,
                    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    textShadow: `0 0 20px ${accentColor}, 0 2px 10px rgba(0,0,0,0.8)`,
                  }}
                >
                  {Math.round(overallValue)}
                </span>
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: '-8px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  padding: '4px 16px',
                  background: accentColor,
                  color: '#0a0a0a',
                  fontSize: '14px',
                  fontWeight: 800,
                  borderRadius: '20px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                OVR
              </div>
            </div>

            {/* Info del jugador */}
            <div
              style={{
                textAlign: 'left',
                opacity: nameOpacity,
                transform: `translateX(${interpolate(localFrame, [30, 45], [30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
              }}
            >
              <h2
                style={{
                  margin: '0 0 8px',
                  fontSize: 'clamp(28px, 3.5vw, 36px)',
                  fontWeight: 900,
                  color: '#ffffff',
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  letterSpacing: '-0.01em',
                  textTransform: 'uppercase',
                }}
              >
                {playerName}
              </h2>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  opacity: infoOpacity,
                }}
              >
                <span
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#ffffff',
                    background: 'rgba(255,255,255,0.08)',
                    padding: '6px 14px',
                    borderRadius: '10px',
                    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                >
                  {age} años
                </span>
                <span
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    color: accentColor,
                    background: `${accentColor}15`,
                    padding: '6px 14px',
                    borderRadius: '10px',
                    border: `1px solid ${accentColor}40`,
                    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                >
                  DEL
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Club y división */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            padding: '0 24px 16px',
            opacity: infoOpacity,
            borderTop: `1px solid ${accentColor}20`,
            marginTop: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ textAlign: 'left' }}>
              <p
                style={{
                  margin: '0 0 4px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#ffffff80',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                Club
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '22px',
                  fontWeight: 800,
                  color: '#ffffff',
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                {club}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p
                style={{
                  margin: '0 0 4px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#ffffff80',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                División
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '22px',
                  fontWeight: 800,
                  color: accentColor,
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                {division}
              </p>
            </div>
          </div>
        </div>

        {/* Badge de potencial / estilo broadcast */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            padding: '16px 24px 32px',
            opacity: badgeOpacity,
            transform: `translateY(${interpolate(localFrame, [50, 65], [20, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              background: `linear-gradient(90deg, ${accentColor}10, ${accentColor}05, ${accentColor}10)`,
              border: `1px solid ${accentColor}30`,
              borderRadius: '16px',
              padding: '16px 24px',
            }}
          >
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: accentColor,
                boxShadow: `0 0 12px ${accentColor}, 0 0 24px ${accentColor}`,
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
            <span
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: accentColor,
                fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                letterSpacing: '0.05em',
              }}
            >
              PROMESA DE LA CANTERA · POTENCIAL ALTO
            </span>
          </div>
          <style jsx>{`
            @keyframes pulse {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.5; transform: scale(1.2); }
            }
          `}</style>
        </div>

        {/* Elementos decorativos broadcast - esquinas */}
        <div
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            width: '60px',
            height: '60px',
            borderTop: `3px solid ${accentColor}`,
            borderLeft: `3px solid ${accentColor}`,
            borderRadius: '12px 0 0 0',
            opacity: 0.6,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            width: '60px',
            height: '60px',
            borderTop: `3px solid ${accentColor}`,
            borderRight: `3px solid ${accentColor}`,
            borderRadius: '0 12px 0 0',
            opacity: 0.6,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '20px',
            width: '60px',
            height: '60px',
            borderBottom: `3px solid ${accentColor}`,
            borderLeft: `3px solid ${accentColor}`,
            borderRadius: '0 0 0 12px',
            opacity: 0.6,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            width: '60px',
            height: '60px',
            borderBottom: `3px solid ${accentColor}`,
            borderRight: `3px solid ${accentColor}`,
            borderRadius: '0 0 12px 0',
            opacity: 0.6,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      </div>

      {/* Partículas flotantes */}
      <FloatingParticles frame={localFrame} accentColor={accentColor} />
    </div>
  );
};

const FloatingParticles: React.FC<{ frame: number; accentColor: string }> = ({
  frame,
  accentColor,
}) => {
  const particles = Array.from({ length: 8 }, (_, i) => {
    const seed = i * 200 + frame * 0.5;
    const x = 150 + (Math.sin(seed * 0.01) * 300 + 380);
    const y = 400 + (Math.cos(seed * 0.013) * 200);
    const size = 3 + Math.sin(seed * 0.02) * 2;
    const opacity = 0.2 + Math.sin(seed * 0.015) * 0.15;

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
          boxShadow: `0 0 ${size * 2}px ${accentColor}`,
        }}
      />
    );
  });

  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>{particles}</div>;
};