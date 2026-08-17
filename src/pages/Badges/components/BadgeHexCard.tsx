interface Props {
  icon: string;
  size?: number;
  glowColor?: string;
  opacity?: number;
  className?: string;
}

export default function BadgeHexCard({ icon, size = 80, glowColor = '#c8ff00', opacity = 1, className = '' }: Props) {
  return (
    <div
      className={`badge-hex-wrap ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        opacity,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <defs>
          <filter id={`hex-glow-${glowColor.replace('#', '')}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <polygon
          points="50,2 95,26 95,74 50,98 5,74 5,26"
          fill="rgba(255,255,255,0.04)"
          stroke={glowColor}
          strokeWidth="1.5"
          style={{ filter: `drop-shadow(0 0 6px ${glowColor}55)` }}
        />
      </svg>
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize: size * 0.38,
          lineHeight: 1,
          userSelect: 'none',
        }}
        role="img"
      >
        {icon}
      </span>
    </div>
  );
}
