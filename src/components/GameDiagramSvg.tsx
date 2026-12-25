import { getFlatTopHexVertices } from '../lib/deckMath';
import {
  GAME_DIAGRAMS,
  type DiagramHexKind,
  type GameDiagramId,
} from '../lib/gameDiagrams';

interface GameDiagramSvgProps {
  gameId: GameDiagramId;
  className?: string;
}

const HEX_STYLE_MAP: Record<
  DiagramHexKind,
  { fill: string; stroke: string; strokeWidth: number; dash?: string; textColor: string }
> = {
  card: {
    fill: '#FDFCF9',
    stroke: '#3B443E',
    strokeWidth: 1.15,
    textColor: '#1C1917',
  },
  foliage: {
    fill: '#E5DAC4',
    stroke: '#7A6E5B',
    strokeWidth: 1.35,
    textColor: '#4B4234',
  },
  active: {
    fill: '#DCECE2',
    stroke: '#173B2B',
    strokeWidth: 1.6,
    textColor: '#173B2B',
  },
  terracottaCard: {
    fill: '#F7E7E0',
    stroke: '#B44B2F',
    strokeWidth: 1.45,
    textColor: '#8B2E2B',
  },
  empty: {
    fill: '#FAF8F4',
    stroke: '#8C857B',
    strokeWidth: 1.05,
    dash: '2.5 2',
    textColor: '#78716C',
  },
  emptyAlert: {
    fill: '#FDF1ED',
    stroke: '#B44B2F',
    strokeWidth: 1.35,
    dash: '2.5 2',
    textColor: '#B44B2F',
  },
  decay: {
    fill: '#6E6962',
    stroke: '#44403C',
    strokeWidth: 1.15,
    textColor: '#F5F1E7',
  },
  ring0: {
    fill: '#CBE2D4',
    stroke: '#173B2B',
    strokeWidth: 1.25,
    textColor: '#173B2B',
  },
  ring1: {
    fill: '#F5F1E7',
    stroke: '#44403C',
    strokeWidth: 0.95,
    textColor: '#44403C',
  },
  ring2: {
    fill: '#FAF8F4',
    stroke: '#9C9488',
    strokeWidth: 0.85,
    dash: '2 1.6',
    textColor: '#78716C',
  },
};

function pointsToString(pts: Array<{ x: number; y: number }>): string {
  return pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

function buildArrowHeadPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size = 4.2,
): string {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const spread = 0.45;
  const p1x = x2 - size * Math.cos(angle - spread);
  const p1y = y2 - size * Math.sin(angle - spread);
  const p2x = x2 - size * Math.cos(angle + spread);
  const p2y = y2 - size * Math.sin(angle + spread);
  return `${x2.toFixed(2)},${y2.toFixed(2)} ${p1x.toFixed(2)},${p1y.toFixed(2)} ${p2x.toFixed(2)},${p2y.toFixed(2)}`;
}

export function GameDiagramSvg({ gameId, className = 'w-full h-auto block' }: GameDiagramSvgProps) {
  const spec = GAME_DIAGRAMS[gameId];

  return (
    <svg
      viewBox={`0 0 ${spec.width} ${spec.height}`}
      className={className}
      role="img"
      aria-label={spec.ariaLabel}
      data-testid={`game-diagram-${gameId}`}
    >
      {/* Subtle botanical card frame background */}
      <rect
        x="0.5"
        y="0.5"
        width={spec.width - 1}
        height={spec.height - 1}
        rx="5"
        fill="#F4F1EA"
        stroke="#E4DFD3"
        strokeWidth="0.9"
      />

      {/* Optional panel dividers */}
      {spec.dividers?.map((d, idx) => (
        <line
          key={`div-${idx}`}
          x1={d.x1}
          y1={d.y1}
          x2={d.x2}
          y2={d.y2}
          stroke="#DDD7C9"
          strokeWidth="0.9"
          strokeDasharray="2.5 2.5"
        />
      ))}

      {/* Hexagonal tiles */}
      {spec.hexes.map((hex, idx) => {
        const style = HEX_STYLE_MAP[hex.kind];
        const outer = getFlatTopHexVertices(hex.r, hex.cx, hex.cy);
        const inner = getFlatTopHexVertices(hex.r * 0.85, hex.cx, hex.cy);
        const centerHub = getFlatTopHexVertices(hex.r * 0.16, hex.cx, hex.cy);

        return (
          <g key={`hex-${idx}`}>
            <polygon
              points={pointsToString(outer)}
              fill={style.fill}
              stroke={style.stroke}
              strokeWidth={style.strokeWidth}
              strokeDasharray={style.dash}
              strokeLinejoin="round"
            />

            {/* Autumn decay inner border hairline */}
            {hex.kind === 'decay' && (
              <polygon
                points={pointsToString(inner)}
                fill="none"
                stroke="#ADA69C"
                strokeWidth="0.7"
                strokeLinejoin="round"
              />
            )}

            {/* Subtle 1/6 radial wedge lines on standard/active card tiles */}
            {hex.showWedges && (
              <g stroke="#CFC8B8" strokeWidth="0.45" strokeDasharray="1.5 1.5">
                {outer.map((v, vi) => (
                  <line
                    key={vi}
                    x1={hex.cx.toFixed(2)}
                    y1={hex.cy.toFixed(2)}
                    x2={(hex.cx + (v.x - hex.cx) * 0.88).toFixed(2)}
                    y2={(hex.cy + (v.y - hex.cy) * 0.88).toFixed(2)}
                  />
                ))}
                <polygon
                  points={pointsToString(centerHub)}
                  fill={style.fill}
                  stroke="#CFC8B8"
                  strokeWidth="0.5"
                />
              </g>
            )}

            {/* Optional center label & sublabel */}
            {hex.label && (
              <text
                x={hex.cx}
                y={hex.sublabel ? hex.cy - hex.r * 0.1 : hex.cy + 0.3}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.min(7.8, Math.max(5.2, hex.r * 0.44))}
                fontWeight={700}
                fontFamily="'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif"
                fill={style.textColor}
              >
                {hex.label}
              </text>
            )}
            {hex.sublabel && (
              <text
                x={hex.cx}
                y={hex.cy + hex.r * 0.33}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.min(4.8, Math.max(3.6, hex.r * 0.25))}
                fontWeight={700}
                fontFamily="'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif"
                fill={style.textColor}
                opacity={0.85}
              >
                {hex.sublabel}
              </text>
            )}
          </g>
        );
      })}

      {/* Highlighted matching seams */}
      {spec.seams.map((s, idx) => {
        const isPrimary = s.emphasis === 'primary';
        const isDashed = s.emphasis === 'dashed';
        return (
          <g key={`seam-${idx}`}>
            <line
              x1={s.x1.toFixed(2)}
              y1={s.y1.toFixed(2)}
              x2={s.x2.toFixed(2)}
              y2={s.y2.toFixed(2)}
              stroke={isPrimary ? '#173B2B' : isDashed ? '#2B4C7E' : '#5F826E'}
              strokeWidth={isPrimary ? 2.6 : 1.4}
              strokeDasharray={isDashed ? '2.2 1.8' : undefined}
              strokeLinecap="round"
            />
            {s.showMatchDots && (
              <>
                <circle
                  cx={(s.mx - s.nx * 3.1).toFixed(2)}
                  cy={(s.my - s.ny * 3.1).toFixed(2)}
                  r="1.65"
                  fill="#C4841D"
                  stroke="#FAF8F4"
                  strokeWidth="0.55"
                />
                <circle
                  cx={(s.mx + s.nx * 3.1).toFixed(2)}
                  cy={(s.my + s.ny * 3.1).toFixed(2)}
                  r="1.65"
                  fill="#C4841D"
                  stroke="#FAF8F4"
                  strokeWidth="0.55"
                />
              </>
            )}
          </g>
        );
      })}

      {/* Tabletop tokens & markers */}
      {spec.tokens.map((t, idx) => {
        const outer = getFlatTopHexVertices(t.r, t.cx, t.cy);
        const inner = getFlatTopHexVertices(t.r * 0.78, t.cx, t.cy);
        return (
          <g key={`tok-${idx}`} opacity={t.dimmed ? 0.65 : 1}>
            <polygon
              points={pointsToString(outer)}
              fill={t.fill}
              stroke="#292524"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            <polygon
              points={pointsToString(inner)}
              fill="none"
              stroke={t.stroke}
              strokeWidth="0.65"
              strokeLinejoin="round"
            />
            {t.label && (
              <text
                x={t.cx}
                y={t.cy + 0.3}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.max(4.6, t.r * 0.6)}
                fontWeight={700}
                fontFamily="'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif"
                fill={t.textColor}
              >
                {t.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Directional arrows */}
      {spec.arrows.map((a, idx) => {
        const refX = a.qx ?? a.x1;
        const refY = a.qy ?? a.y1;
        const d =
          a.qx !== undefined && a.qy !== undefined
            ? `M ${a.x1.toFixed(2)} ${a.y1.toFixed(2)} Q ${a.qx.toFixed(2)} ${a.qy.toFixed(2)} ${a.x2.toFixed(2)} ${a.y2.toFixed(2)}`
            : `M ${a.x1.toFixed(2)} ${a.y1.toFixed(2)} L ${a.x2.toFixed(2)} ${a.y2.toFixed(2)}`;
        return (
          <g key={`arr-${idx}`}>
            <path
              d={d}
              fill="none"
              stroke={a.color}
              strokeWidth="1.25"
              strokeDasharray={a.dashed ? '2.4 2' : undefined}
              strokeLinecap="round"
            />
            <polygon
              points={buildArrowHeadPoints(refX, refY, a.x2, a.y2, 4.2)}
              fill={a.color}
            />
          </g>
        );
      })}

      {/* Editorial callout annotations */}
      {spec.texts.map((t, idx) => (
        <text
          key={`txt-${idx}`}
          x={t.x}
          y={t.y}
          textAnchor={t.align ?? 'start'}
          fontSize={t.size}
          fontWeight={t.bold ? 700 : 500}
          fontFamily="'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif"
          fill={t.color}
        >
          {t.text}
        </text>
      ))}
    </svg>
  );
}
