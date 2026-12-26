import { useId } from 'react';
import {
  HEX_EDGES_GEOMETRY,
  getFlatTopHexVertices,
  mirrorHexEdgesForBack,
  wrapWedgeLabel,
  type HexCard,
} from '../lib/deckMath';
import type { CardTheme } from '../themes';

export type HexCardFace = 'front' | 'back';

export interface HexCardGroupProps {
  card: HexCard;
  theme: CardTheme;
  /** Render the Bloom front (default) or the horizontally-mirrored Foliage back. */
  face?: HexCardFace;
  /** Clockwise 60-degree rotation increments (0..5) for snapping cards on a hex table. */
  rotationSteps?: number;
  /** Optional edge indices (0..5, in the rendered face's edge numbering) to highlight. */
  highlightedEdges?: number[];
  showWedgeDividers?: boolean;
  showCutBorder?: boolean;
  /** When true on a back face, omits perimeter border frames so a continuous bleed layer handles 1–3 mm printer alignment drift cleanly. */
  borderlessBleed?: boolean;
}

export interface HexCardSvgProps extends HexCardGroupProps {
  className?: string;
}

const R = 100;
const INNER_R = 94;
const BACK_SECOND_INNER_R = 90.8;
const CENTER_HEX_R = 14;
const IMAGE_SIZE = 54;
const IMAGE_CENTER_DIST = 54.5;

// Dual wedge edge labels (upright wedge local coords, flat outer edge at bottom y = +86.6):
// Left dashed divider runs from (0,0) to (-0.5*r, +0.866*r). Rotating by -60° (textAnchor="start")
// places the upper part of the letters toward the left dashed line and bottom/baseline toward the drawing.
// Right dashed divider runs from (0,0) to (+0.5*r, +0.866*r). Rotating by +60° (textAnchor="end")
// places the upper part of the letters toward the right dashed line and bottom/baseline toward the drawing.
const SQRT3 = Math.sqrt(3);
const SQRT3_HALF = SQRT3 / 2;
const LABEL_START_R = 88.8;
const LABEL_BASELINE_OFFSET = 3.35;
const WEDGE_LABEL_FONT_SIZE = 3.1;
const WEDGE_LABEL_LINE_HEIGHT = 3.6;
const WEDGE_LABEL_LINE2_INSET = WEDGE_LABEL_LINE_HEIGHT / SQRT3;
const WEDGE_LABEL_FONT_FAMILY = "'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif";
const LEFT_LABEL_X = -0.5 * LABEL_START_R + SQRT3_HALF * LABEL_BASELINE_OFFSET;
const LEFT_LABEL_Y = SQRT3_HALF * LABEL_START_R + 0.5 * LABEL_BASELINE_OFFSET;
const RIGHT_LABEL_X = 0.5 * LABEL_START_R - SQRT3_HALF * LABEL_BASELINE_OFFSET;
const RIGHT_LABEL_Y = SQRT3_HALF * LABEL_START_R + 0.5 * LABEL_BASELINE_OFFSET;
const FRONT_LABEL_COLOR = '#57514A';
const BACK_LABEL_COLOR = '#524B41';

const BORDER_WIDTH = 1.8;
const BORDER_INSET_R = R - BORDER_WIDTH / SQRT3;
const OUTER_VERTICES = getFlatTopHexVertices(R, 0, 0);
const BORDER_INSET_VERTICES = getFlatTopHexVertices(BORDER_INSET_R, 0, 0);
const INNER_VERTICES = getFlatTopHexVertices(INNER_R, 0, 0);
const BLEED_DIVIDER_VERTICES = getFlatTopHexVertices(89, 0, 0);
const BLEED_ARTWORK_SCALE = 0.94;
const BACK_SECOND_INNER_VERTICES = getFlatTopHexVertices(BACK_SECOND_INNER_R, 0, 0);
const CENTER_VERTICES = getFlatTopHexVertices(CENTER_HEX_R, 0, 0);
const OUTER_POINTS_STR = OUTER_VERTICES.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
const BORDER_INSET_POINTS_STR = BORDER_INSET_VERTICES.map(
  (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`,
).join(' ');
const INNER_POINTS_STR = INNER_VERTICES.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
const BACK_SECOND_INNER_POINTS_STR = BACK_SECOND_INNER_VERTICES.map(
  (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`,
).join(' ');
const CENTER_POINTS_STR = CENTER_VERTICES.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

/**
 * Pure SVG <g> centered at (0, 0) with circumradius R = 100.
 * Supports both the Bloom Front (crisp ivory + flowers) and Foliage Back (warm herbarium
 * parchment + horizontally mirrored leaf artwork), with subtle English + Latin names along the
 * left and right dashed wedge dividers.
 */
export function HexCardGroup({
  card,
  theme,
  face = 'front',
  rotationSteps = 0,
  highlightedEdges = [],
  showWedgeDividers = true,
  showCutBorder = true,
  borderlessBleed = false,
}: HexCardGroupProps) {
  const uid = useId().replace(/:/g, '');
  const isBack = face === 'back';
  const isBorderlessBack = isBack && borderlessBleed;
  const cardRotateDeg = (((rotationSteps % 6) + 6) % 6) * 60;
  const highlightedSet = new Set(highlightedEdges);
  const activeEdges = isBack ? mirrorHexEdgesForBack(card.edges) : card.edges;

  const bgFill = isBack ? theme.cardBackBackground : theme.cardBackground;
  const borderStroke = isBack ? theme.cardBackBorderColor : theme.cardBorderColor;
  const dividerStroke = isBack ? theme.cardBackWedgeDividerColor : theme.wedgeDividerColor;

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
        {/* Card face fill (ivory front vs warm herbarium parchment back) */}
        <polygon points={OUTER_POINTS_STR} fill={bgFill} stroke="none" />

        {/* Inner-aligned outer border: flush inside R=100 so outer edges are 1x and touching honeycomb seams are exact 2x */}
        {showCutBorder && !isBorderlessBack && (
          <polygon
            points={BORDER_INSET_POINTS_STR}
            fill="none"
            stroke={borderStroke}
            strokeWidth={BORDER_WIDTH}
            strokeLinejoin="miter"
          />
        )}

        {/* Delicate inner framing hairline (omitted on borderless forgiving backs so 1–3 mm printer shift never clips a frame) */}
        {!isBorderlessBack && (
          <polygon
            points={INNER_POINTS_STR}
            fill="none"
            stroke={isBack ? theme.cardBackInnerStrokeColor : dividerStroke}
            strokeWidth={isBack ? 1.0 : 0.85}
            strokeLinejoin="round"
          />
        )}
        {isBack && !isBorderlessBack && (
          <polygon
            points={BACK_SECOND_INNER_POINTS_STR}
            fill="none"
            stroke={dividerStroke}
            strokeWidth={0.55}
            strokeLinejoin="round"
          />
        )}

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
                fillOpacity={0.12}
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

        <g transform={isBorderlessBack ? `scale(${BLEED_ARTWORK_SCALE})` : undefined}>
          {/* 1/6 sector radial dividers */}
          {showWedgeDividers && (
            <g stroke={dividerStroke} strokeWidth={0.8} strokeDasharray="2.5 2.5">
              {(isBorderlessBack ? BLEED_DIVIDER_VERTICES : INNER_VERTICES).map((v, idx) => (
                <line key={idx} x1="0" y1="0" x2={v.x.toFixed(2)} y2={v.y.toFixed(2)} />
              ))}
            </g>
          )}

          {/* Six botanical symbols & dual rotated edge labels (Common left, Latin right) */}
          <g clipPath={`url(#${uid}-hex-clip)`}>
            {HEX_EDGES_GEOMETRY.map((edge) => {
              const symbolId = activeEdges[edge.edgeIndex];
              const symbol = theme.symbols[symbolId];
              if (!symbol) return null;

              const commonLines = wrapWedgeLabel(symbol.name);
              const latinLines = wrapWedgeLabel(symbol.latinName);
              const labelColor = isBack ? BACK_LABEL_COLOR : FRONT_LABEL_COLOR;

              return (
                <g key={edge.edgeIndex} clipPath={`url(#${uid}-wedge-${edge.edgeIndex})`}>
                  <g transform={`rotate(${edge.imageRotationDeg})`}>
                    <image
                      href={isBack ? symbol.leafImageUrl : symbol.imageUrl}
                      x={-IMAGE_SIZE / 2}
                      y={IMAGE_CENTER_DIST - IMAGE_SIZE / 2}
                      width={IMAGE_SIZE}
                      height={IMAGE_SIZE}
                      preserveAspectRatio="xMidYMax meet"
                    />
                    {/* Left edge: Common name (top to dashed line, bottom to drawing; wraps into corner) */}
                    <text
                      transform={`translate(${LEFT_LABEL_X.toFixed(2)}, ${LEFT_LABEL_Y.toFixed(2)}) rotate(-60)`}
                      fontSize={WEDGE_LABEL_FONT_SIZE}
                      fontWeight={400}
                      fontStyle="normal"
                      fontFamily={WEDGE_LABEL_FONT_FAMILY}
                      fill={labelColor}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {commonLines.map((line, lineIdx) => (
                        <tspan
                          key={lineIdx}
                          x={(lineIdx * WEDGE_LABEL_LINE2_INSET).toFixed(2)}
                          y={(lineIdx * WEDGE_LABEL_LINE_HEIGHT).toFixed(2)}
                        >
                          {line}
                        </tspan>
                      ))}
                    </text>
                    {/* Right edge: Latin scientific name (exact same size/weight/font, italic) */}
                    <text
                      transform={`translate(${RIGHT_LABEL_X.toFixed(2)}, ${RIGHT_LABEL_Y.toFixed(2)}) rotate(60)`}
                      fontSize={WEDGE_LABEL_FONT_SIZE}
                      fontWeight={400}
                      fontStyle="italic"
                      fontFamily={WEDGE_LABEL_FONT_FAMILY}
                      fill={labelColor}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      {latinLines.map((line, lineIdx) => (
                        <tspan
                          key={lineIdx}
                          x={(-lineIdx * WEDGE_LABEL_LINE2_INSET).toFixed(2)}
                          y={(lineIdx * WEDGE_LABEL_LINE_HEIGHT).toFixed(2)}
                        >
                          {line}
                        </tspan>
                      ))}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>

          {/* Central dashed hexagon hub */}
          <polygon
            points={CENTER_POINTS_STR}
            fill={bgFill}
            stroke={isBack ? theme.cardBackInnerStrokeColor : dividerStroke}
            strokeWidth={0.95}
            strokeDasharray="2.5 2.5"
            strokeLinejoin="round"
          />
          {isBack && (
            <circle cx="0" cy="0" r="2.2" fill={theme.cardBackInnerStrokeColor} fillOpacity={0.7} />
          )}
        </g>
      </g>
    </g>
  );
}

export function HexCardSvg({ className = 'w-full h-auto', ...props }: HexCardSvgProps) {
  const { card, theme, face = 'front' } = props;
  const activeEdges = face === 'back' ? mirrorHexEdgesForBack(card.edges) : card.edges;
  return (
    <svg
      viewBox="-105 -92 210 184"
      className={className}
      role="img"
      aria-label={`Hexagonal card #${card.cardNumber} ${face === 'back' ? 'foliage back' : 'bloom front'} with ${activeEdges.map((id) => theme.symbols[id]?.name ?? '').join(', ')}`}
    >
      <HexCardGroup {...props} />
    </svg>
  );
}
