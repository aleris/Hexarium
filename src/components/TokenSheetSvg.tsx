import { useMemo } from 'react';
import { getFlatTopHexVertices } from '../lib/deckMath';
import {
  TOKEN_BACK_BLEED_MM,
  buildTokenSheetLayout,
  computeHexBleedRadius,
  mapFrontPointToBack,
  type BackFlipMode,
  type PaperSpec,
  type TokenEmblem,
} from '../lib/printLayout';

interface TokenSheetSvgProps {
  paper: PaperSpec;
  marginMm: number;
  showCutMarks: boolean;
  side?: 'front' | 'back';
  backFlipMode?: BackFlipMode;
  forgivingBackBleed?: boolean;
}

function renderTokenEmblem(emblem: TokenEmblem, cx: number, cy: number, r: number, color: string) {
  switch (emblem) {
    case 'clover': {
      // 4-petal botanical clover emblem
      const d = r * 0.22;
      const pr = r * 0.19;
      return (
        <g fill={color}>
          <circle cx={cx} cy={cy - d} r={pr} />
          <circle cx={cx} cy={cy + d} r={pr} />
          <circle cx={cx - d} cy={cy} r={pr} />
          <circle cx={cx + d} cy={cy} r={pr} />
          <circle cx={cx} cy={cy} r={pr * 0.55} />
        </g>
      );
    }
    case 'sun': {
      // 6-point floral starburst emblem
      const pts: string[] = [];
      for (let i = 0; i < 12; i++) {
        const rad = i % 2 === 0 ? r * 0.44 : r * 0.2;
        const angle = (i * 30 - 90) * (Math.PI / 180);
        pts.push(`${(cx + Math.cos(angle) * rad).toFixed(2)},${(cy + Math.sin(angle) * rad).toFixed(2)}`);
      }
      return <polygon points={pts.join(' ')} fill={color} />;
    }
    case 'diamond': {
      // Crisp 4-point botanical diamond emblem
      const rx = r * 0.36;
      const ry = r * 0.44;
      const pts = [
        `${cx.toFixed(2)},${(cy - ry).toFixed(2)}`,
        `${(cx + rx).toFixed(2)},${cy.toFixed(2)}`,
        `${cx.toFixed(2)},${(cy + ry).toFixed(2)}`,
        `${(cx - rx).toFixed(2)},${cy.toFixed(2)}`,
      ].join(' ');
      return (
        <g>
          <polygon points={pts} fill={color} />
          <circle cx={cx} cy={cy} r={r * 0.12} fill="#2B4C7E" />
        </g>
      );
    }
    case 'acorn': {
      // Botanical acorn / seed silhouette
      return (
        <g fill={color}>
          <rect
            x={(cx - r * 0.34).toFixed(2)}
            y={(cy - r * 0.28).toFixed(2)}
            width={(r * 0.68).toFixed(2)}
            height={(r * 0.22).toFixed(2)}
            rx={(r * 0.1).toFixed(2)}
          />
          <rect
            x={(cx - r * 0.05).toFixed(2)}
            y={(cy - r * 0.42).toFixed(2)}
            width={(r * 0.1).toFixed(2)}
            height={(r * 0.18).toFixed(2)}
            rx={(r * 0.04).toFixed(2)}
          />
          <path
            d={`M ${(cx - r * 0.27).toFixed(2)} ${(cy - r * 0.03).toFixed(2)} L ${(cx + r * 0.27).toFixed(2)} ${(cy - r * 0.03).toFixed(2)} C ${(cx + r * 0.27).toFixed(2)} ${(cy + r * 0.26).toFixed(2)}, ${(cx + r * 0.12).toFixed(2)} ${(cy + r * 0.38).toFixed(2)}, ${cx.toFixed(2)} ${(cy + r * 0.43).toFixed(2)} C ${(cx - r * 0.12).toFixed(2)} ${(cy + r * 0.38).toFixed(2)}, ${(cx - r * 0.27).toFixed(2)} ${(cy + r * 0.26).toFixed(2)}, ${(cx - r * 0.27).toFixed(2)} ${(cy - r * 0.03).toFixed(2)} Z`}
          />
        </g>
      );
    }
    default:
      return null;
  }
}

export function TokenSheetSvg({
  paper,
  marginMm,
  showCutMarks,
  side = 'front',
  backFlipMode = 'long-edge',
  forgivingBackBleed = false,
}: TokenSheetSvgProps) {
  const layout = useMemo(() => buildTokenSheetLayout(paper, marginMm), [paper, marginMm]);
  const isBack = side === 'back';
  const isShortEdgeBack = isBack && backFlipMode === 'short-edge';
  const useBleed = isBack && forgivingBackBleed;

  return (
    <svg
      viewBox={`0 0 ${paper.widthMm} ${paper.heightMm}`}
      className="w-full h-auto block"
      data-testid={isBack ? 'tokens-back-sheet-preview' : 'tokens-sheet-preview'}
      role="img"
      aria-label={
        isBack
          ? isShortEdgeBack
            ? 'Printable game tokens back sheet with 88 hex tokens pre-flipped 180 degrees for same-position manual reload'
            : 'Printable game tokens back sheet with 88 horizontally mirrored hex tokens matching the front artwork'
          : 'Printable game tokens sheet with 48 player territory tokens, 36 point chits, and 4 special mode markers'
      }
    >
      {/* Printable sheet header */}
      <text
        x={marginMm}
        y={7.2}
        fontSize="2.7"
        fill="#78716C"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {isBack
          ? isShortEdgeBack
            ? 'Hexarium · Game Tokens Backs (180° Flipped · 88 Hex Tokens)'
            : 'Hexarium · Game Tokens Backs (88 Hex Tokens)'
          : 'Hexarium · Game Tokens Sheet (88 Hex Tokens)'}
      </text>

      {/* Section headings (shown on front sheet only so backs stay clean near cut seams) */}
      {!isBack &&
        layout.headers.map((h, idx) => (
          <g key={idx}>
            <text
              x={h.x}
              y={h.y}
              fontSize="2.9"
              fontWeight="600"
              fill="#1C1917"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {h.title}
            </text>
            {h.subtitle && (
              <text
                x={paper.widthMm - h.x}
                y={h.y}
                textAnchor="end"
                fontSize="2.35"
                fill="#78716C"
                fontFamily="JetBrains Mono, monospace"
              >
                {h.subtitle}
              </text>
            )}
          </g>
        ))}

      {/* All 88 hexagonal tokens (mapped for short-edge 180° reload or long-edge duplex alignment) */}
      {layout.tokens.map((t) => {
        const mapped = isBack
          ? mapFrontPointToBack(t.cx, t.cy, paper, backFlipMode)
          : { cx: t.cx, cy: t.cy, rotate180: false };
        const { cx, cy, rotate180 } = mapped;
        const fillRadius = useBleed
          ? computeHexBleedRadius(t.radius, TOKEN_BACK_BLEED_MM)
          : t.radius;
        const outer = getFlatTopHexVertices(fillRadius, cx, cy);
        const inner = getFlatTopHexVertices(t.radius * 0.84, cx, cy);
        const outerStr = outer.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
        const innerStr = inner.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

        return (
          <g key={t.id}>
            <polygon
              points={outerStr}
              fill={t.fillColor}
              stroke={useBleed ? 'none' : '#2A312D'}
              strokeWidth={useBleed ? 0 : 0.26}
              strokeLinejoin="round"
            />
            {!useBleed && (
              <polygon
                points={innerStr}
                fill="none"
                stroke={t.innerBorderColor}
                strokeWidth="0.3"
                strokeDasharray={t.category === 'score' ? '1.1 0.9' : undefined}
                strokeLinejoin="round"
              />
            )}

            <g transform={rotate180 ? `rotate(180 ${cx.toFixed(2)} ${cy.toFixed(2)})` : undefined}>
              {t.emblem !== 'none' && renderTokenEmblem(t.emblem, cx, cy, t.radius, t.textColor)}

              {t.label && (
                <text
                  x={cx}
                  y={
                    t.sublabel
                      ? cy - (t.category === 'special' ? t.radius * 0.11 : t.radius * 0.08)
                      : cy + 0.4
                  }
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={t.textColor}
                  fontSize={t.category === 'special' ? t.radius * 0.25 : t.radius * 0.56}
                  fontWeight="700"
                  fontFamily="Fraunces, Georgia, serif"
                >
                  {t.label}
                </text>
              )}

              {t.sublabel && (
                <text
                  x={cx}
                  y={cy + (t.category === 'special' ? t.radius * 0.25 : t.radius * 0.34)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={t.textColor}
                  fillOpacity={0.88}
                  fontSize={t.category === 'special' ? t.radius * 0.17 : t.radius * 0.22}
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {t.sublabel}
                </text>
              )}
            </g>

            {showCutMarks &&
              !useBleed &&
              outer.map((v, vi) => {
                const dx = v.x - cx;
                const dy = v.y - cy;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                return (
                  <line
                    key={vi}
                    x1={v.x + ux * 0.35}
                    y1={v.y + uy * 0.35}
                    x2={v.x + ux * 1.1}
                    y2={v.y + uy * 1.1}
                    stroke="#A8A29E"
                    strokeWidth="0.16"
                  />
                );
              })}
          </g>
        );
      })}
    </svg>
  );
}
