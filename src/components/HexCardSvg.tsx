import { useId } from 'react';
import {
  HEX_EDGES_GEOMETRY,
  getFlatTopHexVertices,
  type HexCard,
} from '../lib/deckMath';
import type { CardTheme } from '../themes';

export interface HexCardGroupProps {
  card: HexCard;
  theme: CardTheme;
  /** Clockwise 60-degree rotation increments (0..5) for snapping cards on a hex table. */
  rotationSteps?: number;
  /** Optional edge indices (0..5, in card's native edge numbering) to highlight. */
  highlightedEdges?: number[];
  showWedgeDividers?: boolean;
  showCutBorder?: boolean;
}

export interface HexCardSvgProps extends HexCardGroupProps {
  className?: string;
}

const R = 100;
const INNER_R = 94;
const CENTER_HEX_R = 14;
const IMAGE_SIZE = 46;
const IMAGE_CENTER_DIST = 58.5;

// Flower label along each wedge's left dashed divider (in upright wedge local coords):
// Left divider runs from (0,0) to (-0.5*r, +0.866*r).
// Rotating text by -60° aligns top of letters toward the dashed line (padding ~1.5u)
// and bottom/baseline toward the flower image.
const SQRT3_HALF = Math.sqrt(3) / 2;
const LABEL_START_R = 85;
const LABEL_BASELINE_OFFSET = 5.6;
const LABEL_FONT_SIZE = 5.8;
const LABEL_X = -0.5 * LABEL_START_R + SQRT3_HALF * LABEL_BASELINE_OFFSET;
const LABEL_Y = SQRT3_HALF * LABEL_START_R + 0.5 * LABEL_BASELINE_OFFSET;
const LABEL_COLOR = '#44403C';

const OUTER_VERTICES = getFlatTopHexVertices(R, 0, 0);
const INNER_VERTICES = getFlatTopHexVertices(INNER_R, 0, 0);
const CENTER_VERTICES = getFlatTopHexVertices(CENTER_HEX_R, 0, 0);
const OUTER_POINTS_STR = OUTER_VERTICES.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
const INNER_POINTS_STR = INNER_VERTICES.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
const CENTER_POINTS_STR = CENTER_VERTICES.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

/**
 * Pure SVG <g> centered at (0, 0) with circumradius R = 100.
 * Safe to compose directly inside multi-card SVGs (Edge-Link Verifier, Print Sheet Preview, Rules Diagrams)
 * using transform="translate(cx, cy) scale(r / 100)" with zero nested-SVG viewport clipping.
 */
export function HexCardGroup({
  card,
  theme,
  rotationSteps = 0,
  highlightedEdges = [],
  showWedgeDividers = true,
  showCutBorder = true,
}: HexCardGroupProps) {
  const uid = useId().replace(/:/g, '');
  const cardRotateDeg = (((rotationSteps % 6) + 6) % 6) * 60;
  const highlightedSet = new Set(highlightedEdges);

  return (
    <g>
      <defs>
        <clipPath id={`${uid}-hex-clip`}>
          <polygon points={INNER_POINTS_STR} />
        </clipPath>
        {HEX_EDGES_GEOMETRY.map((edge) => {
          const p1x = (edge.vStartUnit.x * INNER_R).toFixed(2);
          const p1y = (edge.vStartUnit.y * INNER_R).toFixed(2);
          const p2x = (edge.vEndUnit.x * INNER_R).toFixed(2);
          const p2y = (edge.vEndUnit.y * INNER_R).toFixed(2);
          return (
            <clipPath key={edge.edgeIndex} id={`${uid}-wedge-${edge.edgeIndex}`}>
              <polygon points={`0,0 ${p1x},${p1y} ${p2x},${p2y}`} />
            </clipPath>
          );
        })}
      </defs>

      <g transform={cardRotateDeg !== 0 ? `rotate(${cardRotateDeg})` : undefined}>
        {/* Neutral warm card stock base */}
        <polygon
          points={OUTER_POINTS_STR}
          fill={theme.cardBackground}
          stroke={showCutBorder ? theme.cardBorderColor : 'none'}
          strokeWidth={showCutBorder ? 1.8 : 0}
          strokeLinejoin="round"
        />

        {/* Delicate inner framing hairline */}
        <polygon
          points={INNER_POINTS_STR}
          fill="none"
          stroke={theme.wedgeDividerColor}
          strokeWidth={0.85}
          strokeLinejoin="round"
        />

        {/* Highlighted wedge tints */}
        {HEX_EDGES_GEOMETRY.map((edge) => {
          if (!highlightedSet.has(edge.edgeIndex)) return null;
          const p1x = (edge.vStartUnit.x * INNER_R).toFixed(2);
          const p1y = (edge.vStartUnit.y * INNER_R).toFixed(2);
          const p2x = (edge.vEndUnit.x * INNER_R).toFixed(2);
          const p2y = (edge.vEndUnit.y * INNER_R).toFixed(2);
          return (
            <g key={`hl-${edge.edgeIndex}`}>
              <polygon
                points={`0,0 ${p1x},${p1y} ${p2x},${p2y}`}
                fill={theme.accentColor}
                fillOpacity={0.11}
              />
              <line
                x1={(edge.vStartUnit.x * R).toFixed(2)}
                y1={(edge.vStartUnit.y * R).toFixed(2)}
                x2={(edge.vEndUnit.x * R).toFixed(2)}
                y2={(edge.vEndUnit.y * R).toFixed(2)}
                stroke={theme.accentColor}
                strokeWidth={3.6}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* 1/6 sector radial dividers */}
        {showWedgeDividers && (
          <g stroke={theme.wedgeDividerColor} strokeWidth={0.8} strokeDasharray="2.5 2.5">
            {INNER_VERTICES.map((v, idx) => (
              <line key={idx} x1="0" y1="0" x2={v.x.toFixed(2)} y2={v.y.toFixed(2)} />
            ))}
          </g>
        )}

        {/* Six botanical symbols & rotated edge labels, each strictly inside its 1/6 wedge */}
        <g clipPath={`url(#${uid}-hex-clip)`}>
          {HEX_EDGES_GEOMETRY.map((edge) => {
            const symbolId = card.edges[edge.edgeIndex];
            const symbol = theme.symbols[symbolId];
            if (!symbol) return null;

            return (
              <g key={edge.edgeIndex} clipPath={`url(#${uid}-wedge-${edge.edgeIndex})`}>
                <g transform={`rotate(${edge.imageRotationDeg})`}>
                  <image
                    href={symbol.imageUrl}
                    x={-IMAGE_SIZE / 2}
                    y={IMAGE_CENTER_DIST - IMAGE_SIZE / 2}
                    width={IMAGE_SIZE}
                    height={IMAGE_SIZE}
                    preserveAspectRatio="xMidYMax meet"
                  />
                  <text
                    x={0}
                    y={0}
                    transform={`translate(${LABEL_X.toFixed(2)}, ${LABEL_Y.toFixed(2)}) rotate(-60)`}
                    fontSize={LABEL_FONT_SIZE}
                    fontWeight={500}
                    fontFamily="'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif"
                    fill={LABEL_COLOR}
                    textAnchor="start"
                    dominantBaseline="alphabetic"
                  >
                    {symbol.name}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {/* Central dashed hexagon hub */}
        <polygon
          points={CENTER_POINTS_STR}
          fill={theme.cardBackground}
          stroke={theme.wedgeDividerColor}
          strokeWidth={0.95}
          strokeDasharray="2.5 2.5"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

export function HexCardSvg({ className = 'w-full h-auto', ...props }: HexCardSvgProps) {
  const { card, theme } = props;
  return (
    <svg
      viewBox="-105 -92 210 184"
      className={className}
      role="img"
      aria-label={`Hexagonal card #${card.cardNumber} (${card.placementType === 'rearranged' ? 'rearranged variant' : 'base card'}) with ${card.edges.map((id) => theme.symbols[id]?.name ?? '').join(', ')}`}
    >
      <HexCardGroup {...props} />
    </svg>
  );
}
