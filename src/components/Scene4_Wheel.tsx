import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

interface Scene4_WheelProps {
  from: number;
  durationInFrames: number;
  wheelYes: number;
  wheelNo: number;
  accentColor: string;
}

export const Scene4_Wheel: React.FC<Scene4_WheelProps> = ({
  from,
  durationInFrames,
  wheelYes,
  wheelNo,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - from;

  // Fases de la animación
  const introDuration = 30;      // 0-30: Entrada pregunta
  const spinDuration = 60;       // 30-90: Giro de la ruleta
  const settleDuration = 15;     // 90-105: Se detiene en SÍ
  const resultDuration = 15;     // 105-120: Muestra resultado

  // Pregunta
  const questionOpacity = interpolate(localFrame, [0, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const questionY = interpolate(localFrame, [0, 20], [40, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Ruleta - rotación
  const spinProgress = interpolate(localFrame, [introDuration, introDuration + spinDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Easing personalizado para el giro (desaceleración)
  const easedSpin = 1 - Math.pow(1 - spinProgress, 3.5);
  const totalRotations = 4.5; // 4.5 vueltas completas
  const targetAngle = (wheelYes / 100) * 360 - 90; // Posición final en SÍ (65%), -90 para empezar arriba
  const currentRotation = easedSpin * totalRotations * 360;

  // Suavizado final
  const finalAngle = interpolate(localFrame, [introDuration + spinDuration, introDuration + spinDuration + settleDuration], [currentRotation, targetAngle], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const displayAngle = spinProgress > 0 ? finalAngle : 0;

  // Segmentos SÍ/NO
  const yesOpacity = interpolate(localFrame, [introDuration + spinDuration + settleDuration, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const noOpacity = interpolate(localFrame, [introDuration + spinDuration + settleDuration, durationInFrames], [0, 0.3], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Resultado final
  const resultScale = spring({
    frame: localFrame - (introDuration + spinDuration + settleDuration),
    fps,
    config: { damping: 120, stiffness: 180, mass: 1 },
  });

  const resultOpacity = interpolate(localFrame, [introDuration + spinDuration + settleDuration, durationInFrames], [0, 1], {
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
      {/* Partículas de fondo */}
      <WheelBackgroundParticles frame={localFrame} accentColor={accentColor} />

      {/* Pregunta */}
      <div
        style={{
          opacity: questionOpacity,
          transform: `translateY(${questionY}px)`,
          textAlign: 'center',
          marginBottom: '30px',
          position: 'relative',
          zIndex: 20,
        }}
      >
        <h2
          style={{
            margin: '0 0 16px',
            fontSize: 'clamp(28px, 3.5vw, 40px)',
            fontWeight: 900,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '-0.01em',
            textTransform: 'uppercase',
            textShadow: `0 0 30px ${accentColor}40`,
          }}
        >
          ¿DEBUT COMO TITULAR?
        </h2>
        <div
          style={{
            width: '80px',
            height: '3px',
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
            margin: '0 auto',
            borderRadius: '2px',
          }}
        />
      </div>

      {/* Ruleta */}
      <div
        style={{
          position: 'relative',
          zIndex: 15,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Contenedor de la ruleta - usando SVG para los segmentos */}
        <div
          style={{
            position: 'relative',
            width: '380px',
            height: '380px',
          }}
        >
          {/* Sombra exterior */}
          <div
            style={{
              position: 'absolute',
              inset: '-20px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${accentColor}20 0%, transparent 70%)`,
              filter: 'blur(30px)',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />

          {/* Ruleta giratoria - SVG */}
          <svg
            width="380"
            height="380"
            style={{
              position: 'relative',
              transform: `rotate(${displayAngle}deg)`,
              transformOrigin: 'center',
              transition: 'transform 0.033s linear',
              zIndex: 5,
            }}
          >
            <defs>
              <radialGradient id="grad-yes" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.9" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.5" />
              </radialGradient>
              <radialGradient id="grad-no" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ff3550" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ff3550" stopOpacity="0.5" />
              </radialGradient>
            </defs>

            {/* Segmento SÍ (65%) */}
            <WheelSegmentSVG
              startAngle={-90}
              endAngle={-90 + wheelYes * 3.6}
              fill="url(#grad-yes)"
              label={`${wheelYes}% SÍ`}
              opacity={yesOpacity}
              radius={190}
              centerX={190}
              centerY={190}
            />

            {/* Segmento NO (35%) */}
            <WheelSegmentSVG
              startAngle={-90 + wheelYes * 3.6}
              endAngle={270}
              fill="url(#grad-no)"
              label={`${wheelNo}% NO`}
              opacity={noOpacity}
              radius={190}
              centerX={190}
              centerY={190}
            />
          </svg>

          {/* Borde de la ruleta */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: `4px solid ${accentColor}60`,
              boxShadow: `
                inset 0 2px 0 ${accentColor}30,
                inset 0 -2px 0 #00000080,
                0 0 40px ${accentColor}20
              `,
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />

          {/* Marcas radiales */}
          {Array.from({ length: 20 }, (_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: '2px',
                height: '160px',
                background: `linear-gradient(180deg, ${accentColor}40, transparent)`,
                transformOrigin: 'bottom center',
                transform: `translate(-50%, -100%) rotate(${i * 18}deg)`,
                pointerEvents: 'none',
                zIndex: 10,
              }}
            />
          ))}

          {/* Flecha indicadora fija (arriba) */}
          <div
            style={{
              position: 'absolute',
              top: '-25px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '18px solid transparent',
              borderRight: '18px solid transparent',
              borderBottom: '30px solid ' + accentColor,
              filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))',
              zIndex: 20,
            }}
          />

          {/* Centro de la ruleta */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              background: `radial-gradient(circle at 30% 30%, #1a1a1a, #0a0a0a)`,
              border: `3px solid ${accentColor}`,
              boxShadow: `
                0 0 20px ${accentColor}40,
                inset 0 2px 0 ${accentColor}40,
                inset 0 -2px 0 #00000080
              `,
              zIndex: 15,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontSize: '18px',
                fontWeight: 900,
                color: accentColor,
                fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                letterSpacing: '0.1em',
              }}
            >
              OVR
            </span>
          </div>
        </div>

        {/* Leyenda de probabilidades */}
        <div
          style={{
            display: 'flex',
            gap: '40px',
            marginTop: '30px',
            opacity: interpolate(localFrame, [introDuration, introDuration + 20], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <ProbabilityBadge
            label="SÍ"
            value={wheelYes}
            color={accentColor}
            isWinner={true}
            accentColor={accentColor}
          />
          <ProbabilityBadge
            label="NO"
            value={wheelNo}
            color={'#ff3550'}
            isWinner={false}
            accentColor={'#ff3550'}
          />
        </div>
      </div>

      {/* Resultado final */}
      <div
        style={{
          position: 'relative',
          zIndex: 20,
          marginTop: '40px',
          opacity: resultOpacity,
          transform: `scale(${resultScale})`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '16px',
            background: `linear-gradient(135deg, ${accentColor}15, ${accentColor}05)`,
            border: `2px solid ${accentColor}40`,
            borderRadius: '20px',
            padding: '20px 40px',
          }}
        >
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: accentColor,
              boxShadow: `0 0 20px ${accentColor}, 0 0 40px ${accentColor}`,
              animation: 'pulse 1s ease-in-out infinite',
            }}
          />
          <span
            style={{
              fontSize: 'clamp(28px, 3.5vw, 36px)',
              fontWeight: 900,
              color: accentColor,
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            ¡DEBUT CONFIRMADO!
          </span>
        </div>
        <style jsx>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.6; transform: scale(1.1); }
          }
        `}</style>
      </div>
    </div>
  );
};

interface WheelSegmentSVGProps {
  startAngle: number;
  endAngle: number;
  fill: string;
  label: string;
  opacity: number;
  radius: number;
  centerX: number;
  centerY: number;
}

const WheelSegmentSVG: React.FC<WheelSegmentSVGProps> = ({
  startAngle,
  endAngle,
  fill,
  label,
  opacity,
  radius,
  centerX,
  centerY,
}) => {
  const angleDiff = endAngle - startAngle;
  const midAngle = startAngle + angleDiff / 2;

  // Convert to radians
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;

  // Path points
  const startX = centerX + Math.cos(startRad) * radius;
  const startY = centerY + Math.sin(startRad) * radius;
  const endX = centerX + Math.cos(endRad) * radius;
  const endY = centerY + Math.sin(endRad) * radius;

  const largeArcFlag = angleDiff > 180 ? 1 : 0;

  // Path data for the segment
  const pathData = `M ${centerX} ${centerY} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY} Z`;

  // Label position
  const labelRadius = radius * 0.65;
  const labelRad = (midAngle * Math.PI) / 180;
  const labelX = centerX + Math.cos(labelRad) * labelRadius;
  const labelY = centerY + Math.sin(labelRad) * labelRadius;

  return (
    <g style={{ opacity }} filter="drop-shadow(0 4px 8px rgba(0,0,0,0.4))">
      <path d={pathData} fill={fill} />
      {angleDiff > 30 && (
        <text
          x={labelX}
          y={labelY + 6}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontSize: '20px',
            fontWeight: 900,
            fill: '#ffffff',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            textShadow: '0 2px 8px rgba(0,0,0,0.8)',
            pointerEvents: 'none',
          }}
        >
          {label}
        </text>
      )}
    </g>
  );
};

interface ProbabilityBadgeProps {
  label: string;
  value: number;
  color: string;
  isWinner: boolean;
  accentColor: string;
}

const ProbabilityBadge: React.FC<ProbabilityBadgeProps> = ({
  label,
  value,
  color,
  isWinner,
  accentColor,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
        padding: '16px 28px',
        background: isWinner
          ? `linear-gradient(135deg, ${color}20, ${color}10)`
          : 'rgba(255,255,255,0.05)',
        border: isWinner ? `2px solid ${color}60` : '1px solid rgba(255,255,255,0.1)',
        borderRadius: '16px',
        minWidth: '100px',
      }}
    >
      <span
        style={{
          fontSize: '28px',
          fontWeight: 900,
          color: color,
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          textShadow: isWinner ? `0 0 20px ${color}60` : 'none',
        }}
      >
        {value}%
      </span>
      <span
        style={{
          fontSize: '14px',
          fontWeight: 700,
          color: isWinner ? color : '#ffffff80',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </span>
      {isWinner && (
        <div
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: color,
            boxShadow: `0 0 12px ${color}, 0 0 24px ${color}`,
            animation: 'pulse 1s ease-in-out infinite',
          }}
        />
      )}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.3); }
        }
      `}</style>
    </div>
  );
};

const WheelBackgroundParticles: React.FC<{ frame: number; accentColor: string }> = ({
  frame,
  accentColor,
}) => {
  const particles = Array.from({ length: 15 }, (_, i) => {
    const seed = i * 300 + frame * 0.8;
    const angle = (seed * 0.01) % (Math.PI * 2);
    const radius = 200 + Math.sin(seed * 0.02) * 150;
    const x = 540 + Math.cos(angle) * radius;
    const y = 960 + Math.sin(angle) * radius;
    const size = 2 + Math.abs(Math.sin(seed * 0.015)) * 4;
    const opacity = 0.1 + Math.abs(Math.sin(seed * 0.01)) * 0.2;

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
          background: i % 3 === 0 ? accentColor : (i % 3 === 1 ? '#ff6b35' : '#35aaff'),
          opacity,
          pointerEvents: 'none',
          boxShadow: `0 0 ${size * 3}px currentColor`,
        }}
      />
    );
  });

  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>{particles}</div>;
};