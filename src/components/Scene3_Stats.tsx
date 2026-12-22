import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

interface StatItem {
  label: string;
  value: number;
  key: string;
  color: string;
}

interface Scene3_StatsProps {
  from: number;
  durationInFrames: number;
  stats: {
    pace: number;
    shooting: number;
    passing: number;
    dribbling: number;
    physical: number;
  };
  accentColor: string;
}

const STATS_CONFIG: StatItem[] = [
  { label: 'RITMO', key: 'pace', color: '#ff6b35' },
  { label: 'TIRO', key: 'shooting', color: '#ff356b' },
  { label: 'PASE', key: 'passing', color: '#35aaff' },
  { label: 'REGATE', key: 'dribbling', color: '#35ff6b' },
  { label: 'FÍSICO', key: 'physical', color: '#ffaa35' },
];

export const Scene3_Stats: React.FC<Scene3_StatsProps> = ({
  from,
  durationInFrames,
  stats,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - from;

  // Animación escalonada de cada barra
  const statBars = STATS_CONFIG.map((stat, index) => {
    const delay = index * 12; // 12 frames de retraso entre cada barra
    const startFrame = 10 + delay;
    const endFrame = startFrame + 35;

    const barWidth = interpolate(localFrame, [startFrame, endFrame], [0, stats[stat.key as keyof typeof stats]], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const labelOpacity = interpolate(localFrame, [startFrame - 5, startFrame + 10], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const valueOpacity = interpolate(localFrame, [endFrame - 10, endFrame + 5], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const valueScale = spring({
      frame: localFrame - endFrame + 10,
      fps,
      config: { damping: 150, stiffness: 180, mass: 0.8 },
    });

    return { ...stat, barWidth, labelOpacity, valueOpacity, valueScale };
  });

  // Título de la escena
  const titleOpacity = interpolate(localFrame, [0, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleY = interpolate(localFrame, [0, 20], [30, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Fondo de grid broadcast
  const gridOpacity = interpolate(localFrame, [0, 30], [0, 0.15], {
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
        padding: '80px 60px',
        boxSizing: 'border-box',
      }}
    >
      {/* Grid de fondo estilo broadcast */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: gridOpacity,
          pointerEvents: 'none',
          backgroundImage: `
            linear-gradient(${accentColor}15 1px, transparent 1px),
            linear-gradient(90deg, ${accentColor}15 1px, transparent 1px)
          `,
          backgroundSize: '80px 80px',
        }}
      />

      {/* Título */}
      <div
        style={{
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
          textAlign: 'center',
          marginBottom: '40px',
          position: 'relative',
          zIndex: 10,
        }}
      >
        <h2
          style={{
            margin: '0 0 12px',
            fontSize: 'clamp(36px, 4.5vw, 52px)',
            fontWeight: 900,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '-0.02em',
            textTransform: 'uppercase',
            textShadow: `0 0 30px ${accentColor}40`,
          }}
        >
          ATRIBUTOS
        </h2>
        <div
          style={{
            width: '100px',
            height: '3px',
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
            margin: '0 auto',
            borderRadius: '2px',
          }}
        />
      </div>

      {/* Contenedor de barras */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '780px',
          display: 'flex',
          flexDirection: 'column',
          gap: '28px',
        }}
      >
        {statBars.map(({ label, key, color, barWidth, labelOpacity, valueOpacity, valueScale }) => (
          <StatBar
            key={key}
            label={label}
            value={stats[key as keyof typeof stats]}
            barWidth={barWidth}
            labelOpacity={labelOpacity}
            valueOpacity={valueOpacity}
            valueScale={valueScale}
            color={color}
            accentColor={accentColor}
          />
        ))}
      </div>

      {/* Valoración media al final */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          marginTop: '40px',
          opacity: interpolate(localFrame, [70, 85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
          transform: `translateY(${interpolate(localFrame, [70, 85], [20, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
        }}
      >
        <AverageRating stats={stats} accentColor={accentColor} />
      </div>
    </div>
  );
};

interface StatBarProps {
  label: string;
  value: number;
  barWidth: number;
  labelOpacity: number;
  valueOpacity: number;
  valueScale: number;
  color: string;
  accentColor: string;
}

const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  barWidth,
  labelOpacity,
  valueOpacity,
  valueScale,
  color,
  accentColor,
}) => {
  // Ancho máximo de la barra (porcentaje del contenedor)
  const maxWidth = 78; // %

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
      }}
    >
      {/* Etiqueta */}
      <div
        style={{
          width: '120px',
          flexShrink: 0,
          opacity: labelOpacity,
          textAlign: 'right',
          paddingRight: '16px',
        }}
      >
        <span
          style={{
            fontSize: 'clamp(16px, 2vw, 20px)',
            fontWeight: 800,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            textShadow: '0 2px 8px rgba(0,0,0,0.5)',
          }}
        >
          {label}
        </span>
      </div>

      {/* Barra de progreso */}
      <div
        style={{
          flex: 1,
          height: '36px',
          background: 'rgba(0,0,0,0.6)',
          borderRadius: '18px',
          border: `1px solid ${color}40`,
          overflow: 'hidden',
          position: 'relative',
          boxShadow: `
            inset 0 2px 8px rgba(0,0,0,0.5),
            0 0 0 1px ${color}20
          `,
        }}
      >
        {/* Fondo de la barra con gradiente */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            width: `${Math.min(barWidth / 100 * maxWidth, maxWidth)}%`,
            background: `linear-gradient(90deg, ${color}80, ${color}, ${color}CC)`,
            borderRadius: '17px',
            boxShadow: `
              0 0 20px ${color}60,
              inset 0 1px 0 ${color}80
            `,
            transition: 'width 0.1s linear',
          }}
        />

        {/* Brillo en la barra */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 50%, rgba(0,0,0,0.1) 100%)',
            borderRadius: '17px',
            pointerEvents: 'none',
          }}
        />

        {/* Marcas de 25, 50, 75 */}
        {[25, 50, 75].map((mark) => (
          <div
            key={mark}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${(mark / 100) * maxWidth}%`,
              width: '1px',
              background: 'rgba(255,255,255,0.15)',
              pointerEvents: 'none',
            }}
          />
        ))}
      </div>

      {/* Valor numérico */}
      <div
        style={{
          width: '70px',
          flexShrink: 0,
          opacity: valueOpacity,
          transform: `scale(${valueScale})`,
          transformOrigin: 'center left',
          textAlign: 'left',
        }}
      >
        <span
          style={{
            fontSize: 'clamp(22px, 2.8vw, 28px)',
            fontWeight: 900,
            color: color,
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            textShadow: `0 0 15px ${color}60, 0 2px 8px rgba(0,0,0,0.5)`,
          }}
        >
          {Math.round(value)}
        </span>
      </div>
    </div>
  );
};

interface AverageRatingProps {
  stats: {
    pace: number;
    shooting: number;
    passing: number;
    dribbling: number;
    physical: number;
  };
  accentColor: string;
}

const AverageRating: React.FC<AverageRatingProps> = ({ stats, accentColor }) => {
  const values = Object.values(stats);
  const average = values.reduce((a, b) => a + b, 0) / values.length;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '24px',
        background: `linear-gradient(90deg, ${accentColor}10, ${accentColor}05, ${accentColor}10)`,
        border: `1px solid ${accentColor}30`,
        borderRadius: '16px',
        padding: '20px 40px',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <p
          style={{
            margin: '0 0 4px',
            fontSize: '14px',
            fontWeight: 600,
            color: '#ffffff80',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
        >
          MEDIA GENERAL
        </p>
        <p
          style={{
            margin: 0,
            fontSize: '42px',
            fontWeight: 900,
            color: accentColor,
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            textShadow: `0 0 30px ${accentColor}60`,
          }}
        >
          {average.toFixed(1)}
        </p>
      </div>

      <div
        style={{
          width: '2px',
          height: '50px',
          background: `linear-gradient(180deg, transparent, ${accentColor}, transparent)`,
        }}
      />

      <div style={{ textAlign: 'center' }}>
        <p
          style={{
            margin: '0 0 4px',
            fontSize: '14px',
            fontWeight: 600,
            color: '#ffffff80',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
        >
          FORTALEZA
        </p>
        <p
          style={{
            margin: 0,
            fontSize: '42px',
            fontWeight: 900,
            color: '#ff6b35',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            textShadow: '0 0 30px #ff6b3560',
          }}
        >
          RITMO
        </p>
      </div>
    </div>
  );
};