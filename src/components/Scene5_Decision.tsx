import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

interface Scene5_DecisionProps {
  from: number;
  durationInFrames: number;
  accentColor: string;
}

export const Scene5_Decision: React.FC<Scene5_DecisionProps> = ({
  from,
  durationInFrames,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - from;

  // Fases de animación
  const titlePhase = 20;
  const cardAPhase = 30;
  const cardBPhase = 40;
  const ctaPhase = 55;

  // Título
  const titleOpacity = interpolate(localFrame, [0, titlePhase], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleY = interpolate(localFrame, [0, titlePhase], [40, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Tarjeta A - entrada escalonada
  const cardAOpacity = interpolate(localFrame, [cardAPhase, cardAPhase + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardAY = interpolate(localFrame, [cardAPhase, cardAPhase + 20], [50, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardAScale = spring({
    frame: localFrame - cardAPhase,
    fps,
    config: { damping: 180, stiffness: 200, mass: 1 },
  });

  // Tarjeta B - entrada escalonada
  const cardBOpacity = interpolate(localFrame, [cardBPhase, cardBPhase + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardBY = interpolate(localFrame, [cardBPhase, cardBPhase + 20], [50, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardBScale = spring({
    frame: localFrame - cardBPhase,
    fps,
    config: { damping: 180, stiffness: 200, mass: 1 },
  });

  // CTA final
  const ctaOpacity = interpolate(localFrame, [ctaPhase, ctaPhase + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ctaY = interpolate(localFrame, [ctaPhase, ctaPhase + 20], [30, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ctaScale = spring({
    frame: localFrame - ctaPhase,
    fps,
    config: { damping: 150, stiffness: 180, mass: 0.8 },
  });

  // Brillo sweep en las tarjetas
  const shinePos = interpolate(localFrame % 100, [0, 100], [-150, 150], {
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
        padding: '60px 40px',
        boxSizing: 'border-box',
      }}
    >
      {/* Partículas de fondo */}
      <DecisionBackgroundParticles frame={localFrame} accentColor={accentColor} />

      {/* Título */}
      <div
        style={{
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
          textAlign: 'center',
          marginBottom: '30px',
          position: 'relative',
          zIndex: 15,
        }}
      >
        <h2
          style={{
            margin: '0 0 12px',
            fontSize: 'clamp(28px, 3.5vw, 38px)',
            fontWeight: 900,
            color: '#ffffff',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '-0.01em',
            textTransform: 'uppercase',
            textShadow: `0 0 30px ${accentColor}40`,
          }}
        >
          LA DECISIÓN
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

      {/* Tarjetas de decisión */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          width: '100%',
          maxWidth: '780px',
          position: 'relative',
          zIndex: 15,
        }}
      >
        {/* Opción A */}
        <DecisionCard
          option="A"
          title="ACEPTAR CESIÓN"
          subtitle="Club de Segunda División"
          description="Minutos garantizados, desarrollo acelerado, exposición en categoría superior"
          accentColor={accentColor}
          iconColor="#35aaff"
          opacity={cardAOpacity}
          yOffset={cardAY}
          scale={cardAScale}
          shinePos={shinePos}
          isRecommended={true}
        />

        {/* Opción B */}
        <DecisionCard
          option="B"
          title="QUEDARSE Y PELEAR"
          subtitle="CD Atlético Riberas (3ª División)"
          description="Riesgo de banquillo, pero fidelidad al club y oportunidad de debut histórico"
          accentColor={accentColor}
          iconColor="#ffaa35"
          opacity={cardBOpacity}
          yOffset={cardBY}
          scale={cardBScale}
          shinePos={shinePos}
          isRecommended={false}
        />
      </div>

      {/* Call to Action */}
      <div
        style={{
          opacity: ctaOpacity,
          transform: `translateY(${ctaY}px) scale(${ctaScale})`,
          textAlign: 'center',
          marginTop: '40px',
          position: 'relative',
          zIndex: 15,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            background: `linear-gradient(135deg, ${accentColor}15, ${accentColor}05)`,
            border: `2px solid ${accentColor}50`,
            borderRadius: '24px',
            padding: '24px 48px',
            boxShadow: `0 0 60px ${accentColor}20, 0 20px 40px rgba(0,0,0,0.4)`,
          }}
        >
          <span
            style={{
              fontSize: 'clamp(20px, 2.5vw, 28px)',
              fontWeight: 900,
              color: accentColor,
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              textShadow: `0 0 20px ${accentColor}60`,
            }}
          >
            Comenta A o B
          </span>
          <div
            style={{
              display: 'flex',
              gap: '24px',
              opacity: 0.8,
            }}
          >
            <CTAButton letter="A" color="#35aaff" accentColor="#35aaff" />
            <CTAButton letter="B" color="#ffaa35" accentColor="#ffaa35" />
          </div>
        </div>

        {/* Hashtags / marca */}
        <div
          style={{
            marginTop: '24px',
            display: 'flex',
            gap: '16px',
            opacity: 0.6,
          }}
        >
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#ffffff60',
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '0.05em',
            }}
          >
            #ModoCarrera
          </span>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#ffffff60',
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '0.05em',
            }}
          >
            #LeoMarín
          </span>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: accentColor,
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '0.05em',
            }}
          >
            @futbol_carrera
          </span>
        </div>
      </div>
    </div>
  );
};

interface DecisionCardProps {
  option: string;
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;
  iconColor: string;
  opacity: number;
  yOffset: number;
  scale: number;
  shinePos: number;
  isRecommended: boolean;
}

const DecisionCard: React.FC<DecisionCardProps> = ({
  option,
  title,
  subtitle,
  description,
  accentColor,
  iconColor,
  opacity,
  yOffset,
  scale,
  shinePos,
  isRecommended,
}) => {
  return (
    <div
      style={{
        opacity,
        transform: `translateY(${yOffset}px) scale(${scale})`,
        position: 'relative',
        width: '100%',
        background: `linear-gradient(145deg, #141414 0%, #0d0d0d 50%, #0a0a0a 100%)`,
        border: isRecommended
          ? `2px solid ${accentColor}60`
          : '1px solid rgba(255,255,255,0.08)',
        borderRadius: '20px',
        boxShadow: isRecommended
          ? `0 0 40px ${accentColor}20, 0 15px 30px rgba(0,0,0,0.5), inset 0 1px 0 ${accentColor}15`
          : '0 10px 25px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.03)',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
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
          background: `linear-gradient(90deg, transparent, ${accentColor}10, transparent)`,
          transform: 'skewX(-20deg)',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />

      {/* Badge de recomendación */}
      {isRecommended && (
        <div
          style={{
            position: 'absolute',
            top: '-12px',
            right: '24px',
            zIndex: 10,
            background: `linear-gradient(135deg, ${accentColor}, ${accentColor}CC)`,
            color: '#0a0a0a',
            padding: '6px 16px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: 800,
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            boxShadow: `0 4px 20px ${accentColor}50`,
            animation: 'pulse 2s ease-in-out infinite',
          }}
        >
          RECOMENDADA
        </div>
      )}

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 4px 20px ${accentColor}50; }
          50% { box-shadow: 0 4px 30px ${accentColor}80, 0 0 40px ${accentColor}60; }
        }
      `}</style>

      {/* Contenido de la tarjeta */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          padding: '28px 32px',
          display: 'flex',
          gap: '24px',
        }}
      >
        {/* Letra de la opción */}
        <div
          style={{
            flexShrink: 0,
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: `linear-gradient(135deg, ${iconColor}20, ${iconColor}05)`,
            border: `2px solid ${iconColor}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 0 20px ${iconColor}30, inset 0 1px 0 ${iconColor}20`,
          }}
        >
          <span
            style={{
              fontSize: '28px',
              fontWeight: 900,
              color: iconColor,
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              textShadow: `0 0 15px ${iconColor}60`,
            }}
          >
            {option}
          </span>
        </div>

        {/* Textos */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px' }}>
          <h3
            style={{
              margin: 0,
              fontSize: 'clamp(20px, 2.5vw, 26px)',
              fontWeight: 900,
              color: '#ffffff',
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '-0.01em',
              textTransform: 'uppercase',
            }}
          >
            {title}
          </h3>
          <p
            style={{
              margin: 0,
              fontSize: '15px',
              fontWeight: 600,
              color: iconColor,
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              letterSpacing: '0.02em',
            }}
          >
            {subtitle}
          </p>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '14px',
              fontWeight: 400,
              color: '#ffffff90',
              fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              lineHeight: 1.4,
            }}
          >
            {description}
          </p>
        </div>

        {/* Flecha indicadora */}
        <div
          style={{
            flexShrink: 0,
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: `rgba(255,255,255,0.05)`,
            border: `1px solid rgba(255,255,255,0.1)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff60',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </div>
      </div>

      {/* Esquinas decorativas broadcast */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          width: '40px',
          height: '40px',
          borderTop: `2px solid ${isRecommended ? accentColor : 'rgba(255,255,255,0.2)'}`,
          borderLeft: `2px solid ${isRecommended ? accentColor : 'rgba(255,255,255,0.2)'}`,
          borderRadius: '12px 0 0 0',
          opacity: isRecommended ? 0.8 : 0.4,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          width: '40px',
          height: '40px',
          borderBottom: `2px solid ${isRecommended ? accentColor : 'rgba(255,255,255,0.2)'}`,
          borderRight: `2px solid ${isRecommended ? accentColor : 'rgba(255,255,255,0.2)'}`,
          borderRadius: '0 0 12px 0',
          opacity: isRecommended ? 0.8 : 0.4,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      />
    </div>
  );
};

interface CTAButtonProps {
  letter: string;
  color: string;
  accentColor: string;
}

const CTAButton: React.FC<CTAButtonProps> = ({ letter, color, accentColor }) => {
  return (
    <div
      style={{
        width: '56px',
        height: '56px',
        borderRadius: '16px',
        background: `linear-gradient(135deg, ${color}20, ${color}05)`,
        border: `2px solid ${color}50`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 0 20px ${color}30, inset 0 1px 0 ${color}20`,
        cursor: 'pointer',
      }}
    >
      <span
        style={{
          fontSize: '22px',
          fontWeight: 900,
          color: color,
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          textShadow: `0 0 15px ${color}60`,
        }}
      >
        {letter}
      </span>
    </div>
  );
};

const DecisionBackgroundParticles: React.FC<{ frame: number; accentColor: string }> = ({
  frame,
  accentColor,
}) => {
  const particles = Array.from({ length: 10 }, (_, i) => {
    const seed = i * 250 + frame * 0.4;
    const x = 100 + (Math.sin(seed * 0.008) * 400 + 440);
    const y = 200 + (Math.cos(seed * 0.01) * 500);
    const size = 2 + Math.abs(Math.sin(seed * 0.015)) * 3;
    const opacity = 0.1 + Math.abs(Math.sin(seed * 0.012)) * 0.15;
    const colors = [accentColor, '#35aaff', '#ffaa35', '#ff6b35'];
    const color = colors[i % colors.length];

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
          background: color,
          opacity,
          pointerEvents: 'none',
          boxShadow: `0 0 ${size * 3}px ${color}`,
        }}
      />
    );
  });

  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>{particles}</div>;
};