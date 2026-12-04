import type { Project } from '@/data/site';

type BlueprintSvgProps = {
  project: Project;
  compact?: boolean;
};

export function BlueprintSvg({ project, compact = false }: BlueprintSvgProps) {
  const accent = project.slug === 'panel-telemetri-layanan' ? 'var(--c-signal)' : 'var(--c-accent)';
  const uid = `bp-${project.index}`;

  return (
    <div className={`blueprint${compact ? ' blueprint--compact' : ''}`}>
      <div className="blueprint__bar">
        <span className="blueprint__code">
          {`SCHEMATIC ${project.index} // CONCEPTUAL`}
        </span>
        <span className="blueprint__stamp">PLACEHOLDER SLOT</span>
      </div>

      <svg
        className="blueprint__svg"
        viewBox="0 0 460 250"
        role="img"
        aria-label={`Conceptual schematic for ${project.title}`}
      >
        <defs>
          <pattern
            id={`${uid}-grid`}
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="var(--c-line)"
              strokeWidth="0.8"
            />
          </pattern>
        </defs>

        <rect width="460" height="250" fill={`url(#${uid}-grid)`} />
        <rect
          x="10"
          y="10"
          width="440"
          height="230"
          fill="none"
          stroke="var(--c-line-strong)"
          strokeWidth="1"
        />

        {/* Corner registration ticks */}
        <path
          d="M6 10 H14 M10 6 V14 M446 10 H454 M450 6 V14 M6 240 H14 M10 236 V244 M446 240 H454 M450 236 V244"
          stroke={accent}
          strokeWidth="1.2"
        />

        {project.slug === 'platform-web-terpadu' && (
          <g>
            {/* Three-layer App Router & JSON Contract schematic */}
            <rect x="30" y="34" width="160" height="176" fill="var(--c-surface-2)" stroke="var(--c-line-strong)" />
            <line x1="30" y1="54" x2="190" y2="54" stroke="var(--c-line)" />
            <circle cx="42" cy="44" r="2.5" fill={accent} />
            <circle cx="51" cy="44" r="2.5" fill="var(--c-muted)" />
            <rect x="44" y="68" width="132" height="24" fill="none" stroke={accent} strokeDasharray="3 2" />
            <text x="52" y="84" fill="var(--c-fg)" fontSize="10" fontFamily="var(--f-mono)">
              NEXT // APP ROUTE
            </text>
            <rect x="44" y="104" width="60" height="44" fill="var(--c-surface)" stroke="var(--c-line)" />
            <rect x="116" y="104" width="60" height="44" fill="var(--c-surface)" stroke="var(--c-line)" />
            <rect x="44" y="160" width="132" height="34" fill="var(--c-surface)" stroke="var(--c-line)" />
            <path d="M54 176 H148" stroke="var(--c-muted)" strokeWidth="2" />

            {/* Contract connectors */}
            <path d="M190 80 H264" stroke={accent} strokeWidth="1.5" />
            <path d="M190 126 H264" stroke="var(--c-signal)" strokeWidth="1.2" strokeDasharray="4 3" />
            <path d="M190 176 H264" stroke="var(--c-muted)" strokeWidth="1.2" />
            <circle cx="228" cy="80" r="3.5" fill={accent} className="bp-pulse" />
            <circle cx="242" cy="126" r="3" fill="var(--c-signal)" />

            {/* Schema + DB Nodes */}
            <rect x="264" y="42" width="164" height="58" fill="var(--c-surface-2)" stroke={accent} />
            <text x="276" y="64" fill={accent} fontSize="10" fontFamily="var(--f-mono)">
              01 // SCHEMA VALIDATION
            </text>
            <text x="276" y="84" fill="var(--c-muted)" fontSize="10" fontFamily="var(--f-mono)">
              CONTRACTS + TYPES
            </text>

            <rect x="264" y="114" width="164" height="44" fill="var(--c-surface-2)" stroke="var(--c-line-strong)" />
            <text x="276" y="140" fill="var(--c-fg)" fontSize="10" fontFamily="var(--f-mono)">
              02 // API MUTATION
            </text>

            <rect x="264" y="170" width="164" height="40" fill="var(--c-surface)" stroke="var(--c-line)" />
            <text x="276" y="194" fill="var(--c-muted)" fontSize="10" fontFamily="var(--f-mono)">
              03 // LOCAL STORE
            </text>
          </g>
        )}

        {project.slug === 'panel-telemetri-layanan' && (
          <g>
            {/* Telemetry Time-Series & Queue Matrix */}
            <rect x="30" y="34" width="400" height="78" fill="var(--c-surface-2)" stroke="var(--c-line-strong)" />
            <polyline
              points="46,96 86,82 126,88 166,60 206,72 246,48 286,66 326,52 366,64 410,44"
              fill="none"
              stroke="var(--c-signal)"
              strokeWidth="2"
            />
            {[64, 92, 120, 148, 176, 204, 232, 260, 288, 316, 344, 372, 400].map((x, idx) => {
              const h = 14 + ((idx * 17) % 34);
              return (
                <rect
                  key={x}
                  x={x - 6}
                  y={102 - h}
                  width="8"
                  height={h}
                  fill={idx % 4 === 0 ? 'var(--c-accent)' : 'var(--c-line-strong)'}
                  opacity="0.75"
                />
              );
            })}
            <text x="44" y="50" fill="var(--c-signal)" fontSize="10" fontFamily="var(--f-mono)">
              TELEMETRY // EVENT FLOW
            </text>

            {/* Three queue lanes */}
            {[0, 1, 2].map((row) => {
              const y = 128 + row * 32;
              return (
                <g key={row}>
                  <rect x="30" y={y} width="400" height="24" fill="var(--c-surface-2)" stroke="var(--c-line)" />
                  <rect x="42" y={y + 8} width="8" height="8" fill={row === 0 ? 'var(--c-signal)' : 'var(--c-accent)'} />
                  <text x="60" y={y + 15} fill="var(--c-fg)" fontSize="10" fontFamily="var(--f-mono)">
                    {`CHANNEL 0${row + 1} // QUEUE STATUS MONITORED`}
                  </text>
                  <line x1="330" y1={y + 12} x2="416" y2={y + 12} stroke="var(--c-signal)" strokeWidth="2" strokeDasharray="16 6" />
                </g>
              );
            })}
          </g>
        )}

        {project.slug === 'pipeline-publikasi-editorial' && (
          <g>
            {/* Editorial Build DAG schematic */}
            <rect x="30" y="54" width="110" height="114" fill="var(--c-surface-2)" stroke="var(--c-line-strong)" />
            <text x="42" y="76" fill={accent} fontSize="10" fontFamily="var(--f-mono)">
              STEP 01
            </text>
            <text x="42" y="96" fill="var(--c-fg)" fontSize="11" fontFamily="var(--f-mono)">
              MDX SOURCE
            </text>
            <line x1="42" y1="114" x2="124" y2="114" stroke="var(--c-line)" />
            <line x1="42" y1="128" x2="108" y2="128" stroke="var(--c-muted)" strokeWidth="2" />
            <line x1="42" y1="142" x2="118" y2="142" stroke="var(--c-line)" />

            <path d="M140 110 H175" stroke={accent} strokeWidth="1.6" />
            <circle cx="158" cy="110" r="3" fill={accent} />

            <rect x="175" y="54" width="110" height="114" fill="var(--c-surface-2)" stroke={accent} />
            <text x="187" y="76" fill={accent} fontSize="10" fontFamily="var(--f-mono)">
              STEP 02
            </text>
            <text x="187" y="96" fill="var(--c-fg)" fontSize="11" fontFamily="var(--f-mono)">
              AST VALIDATION
            </text>
            <rect x="184" y="116" width="92" height="36" fill="var(--c-surface)" stroke="var(--c-signal)" strokeDasharray="3 2" />
            <text x="192" y="138" fill="var(--c-signal)" fontSize="9" fontFamily="var(--f-mono)">
              0 WARN // LINT
            </text>

            <path d="M285 110 H320" stroke="var(--c-signal)" strokeWidth="1.6" />

            <rect x="320" y="54" width="110" height="114" fill="var(--c-surface-2)" stroke="var(--c-line-strong)" />
            <text x="332" y="76" fill="var(--c-signal)" fontSize="10" fontFamily="var(--f-mono)">
              STEP 03
            </text>
            <text x="332" y="96" fill="var(--c-fg)" fontSize="11" fontFamily="var(--f-mono)">
              STATIC EXPORT
            </text>
            <rect x="332" y="118" width="84" height="12" fill={accent} opacity="0.85" />
            <rect x="332" y="138" width="60" height="12" fill="var(--c-signal)" opacity="0.7" />

            {/* Bundle bar footer */}
            <rect x="30" y="184" width="400" height="28" fill="var(--c-surface)" stroke="var(--c-line)" />
            <text x="42" y="202" fill="var(--c-muted)" fontSize="10" fontFamily="var(--f-mono)">
              BUNDLE BUDGET // LOCAL FONTS + JS CONTROLLED
            </text>
          </g>
        )}
      </svg>

      {!compact && (
        <div className="blueprint__flow" aria-label="Conceptual data flow">
          {project.stateFlow.map((node, i) => (
            <span key={node} className="blueprint__node">
              <span className="blueprint__node-idx">0{i + 1}</span>
              <span>{node}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
