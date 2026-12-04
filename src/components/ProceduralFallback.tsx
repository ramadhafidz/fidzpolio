type ProceduralFallbackProps = {
  variant?: 'signal' | 'telemetry' | 'pipeline';
  alt?: string;
};

export function ProceduralFallback({
  variant = 'signal',
  alt = '',
}: ProceduralFallbackProps) {
  const accent = variant === 'telemetry' ? '#4CE8D0' : '#FF5126';
  const secondary = variant === 'telemetry' ? '#FF5126' : '#4CE8D0';

  return (
    <div
      className="gl-fallback"
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        className="gl-fallback__svg"
      >
        <defs>
          <pattern
            id={`pf-grid-${variant}`}
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(244, 240, 232, 0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="640" height="360" fill="#0B0D12" />
        <rect width="640" height="360" fill={`url(#pf-grid-${variant})`} />
        <path
          d="M 0 210 C 140 130, 260 270, 410 175 C 510 112, 580 155, 640 132"
          fill="none"
          stroke={accent}
          strokeOpacity="0.48"
          strokeWidth="2"
        />
        <path
          d="M 0 250 C 180 185, 310 295, 480 215 C 555 180, 605 200, 640 190"
          fill="none"
          stroke={secondary}
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />
        <circle cx="480" cy="215" r="4" fill={secondary} opacity="0.8" />
        <circle cx="195" cy="182" r="4" fill={accent} opacity="0.8" />
      </svg>
    </div>
  );
}
