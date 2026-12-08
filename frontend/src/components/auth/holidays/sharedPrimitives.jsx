import React from 'react';

/**
 * 2D Vietnamese Landscape Illustration Primitives.
 * Crafted exclusively with organic cubic/quadratic Bezier paths (<path d="M... C... S... Q..." />),
 * variable-weight 2D ink/brush linework, layered atmospheric perspective, and traditional
 * Vietnamese architectural & botanical motifs.
 * Zero blocky primitive shapes.
 */

/**
 * Soft atmospheric light aura rendered with organic layered path contours.
 */
export function AtmosphericAura({ cx, cy, r, color = '#FBBF24', intensity = 1 }) {
  const mkCirclePath = (rad) =>
    `M ${cx - rad},${cy} a ${rad},${rad} 0 1,0 ${rad * 2},0 a ${rad},${rad} 0 1,0 ${-rad * 2},0 Z`;
  return (
    <g pointerEvents="none">
      <path d={mkCirclePath(r * 2.1)} fill={color} opacity={0.045 * intensity} />
      <path d={mkCirclePath(r * 1.6)} fill={color} opacity={0.08 * intensity} />
      <path d={mkCirclePath(r * 1.22)} fill={color} opacity={0.14 * intensity} />
      <path d={mkCirclePath(r)} fill={color} opacity={0.24 * intensity} />
    </g>
  );
}

/**
 * Hand-drawn 2D Lotus Bloom, Bud & Swaying Pad (Hoa Sen & Lá Sen 2D).
 */
export function PaintedLotus2D({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Swaying undulating lotus leaf pad (Lá sen uốn lượn) */}
      <path
        d="M-62,22 C-54,10 -28,6 0,8 C28,6 54,10 62,22 C52,34 26,38 0,36 C-26,38 -52,34 -62,22 Z"
        fill="#15803D"
      />
      <path
        d="M-54,20 C-36,12 -14,14 0,22 C14,14 36,12 54,20"
        fill="none"
        stroke="#4ADE80"
        strokeWidth="1.5"
        opacity="0.6"
      />
      {/* Graceful curved stems */}
      <path
        d="M0,26 C-4,4 -4,-16 0,-36 M-28,28 C-36,6 -44,-14 -48,-32"
        fill="none"
        stroke="#166534"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Lotus bud on left stem */}
      <g transform="translate(-48, -32) rotate(-14)">
        <path
          d="M0,-22 C10,-12 12,4 0,12 C-12,4 -10,-12 0,-22 Z"
          fill="#F472B6"
        />
        <path
          d="M0,-22 C5,-12 6,2 0,10"
          fill="none"
          stroke="#FCE7F3"
          strokeWidth="1.4"
        />
      </g>
      {/* Full blooming 2D Lotus with layered organic petals & vein lines */}
      <g transform="translate(0, -36)">
        <path d="M-36,12 C-46,-6 -26,-22 -12,-26 C-16,-6 -20,8 -36,12 Z" fill="#EC4899" />
        <path d="M36,12 C46,-6 26,-22 12,-26 C16,-6 20,8 36,12 Z" fill="#EC4899" />
        <path d="M-26,14 C-32,-12 -14,-32 0,-36 C-6,-12 -10,6 -26,14 Z" fill="#F472B6" />
        <path d="M26,14 C32,-12 14,-32 0,-36 C6,-12 10,6 26,14 Z" fill="#F472B6" />
        <path d="M0,-42 C14,-26 16,2 0,16 C-16,2 -14,-26 0,-42 Z" fill="#F9A8D4" />
        {/* Delicate petal brush-stroke outlines & veins */}
        <path
          d="M0,-40 C6,-24 6,0 0,14 M-18,-22 C-14,-8 -12,4 -6,12 M18,-22 C14,-8 12,4 6,12"
          fill="none"
          stroke="#FDF2F8"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* Golden stamen crown */}
        <path d="M-10,6 Q0,1 10,6 Q0,11 -10,6 Z" fill="#FACC15" />
      </g>
    </g>
  );
}

/**
 * Hand-drawn 2D Blossom Branch (Cành Mai / Cành Đào / Phượng Vĩ vẽ tay 2D)
 */
export function PaintedBlossomCluster({
  x,
  y,
  scale = 1,
  petalColor = '#FACC15',
  innerColor = '#D97706',
  stamenColor = '#FEF08A',
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path
            d="M0,-2 C-9,-8 -11,-22 0,-26 C11,-22 9,-8 0,-2 Z"
            fill={petalColor}
          />
          <path
            d="M0,-4 C-3,-12 -3,-20 0,-24"
            fill="none"
            stroke={stamenColor}
            strokeWidth="1.1"
            opacity="0.65"
          />
        </g>
      ))}
      {/* Delicate hand-drawn stamens */}
      {[18, 90, 162, 234, 306].map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path d="M0,0 L0,-11" stroke={innerColor} strokeWidth="1.2" />
          <path d="M-1.5,-11 a1.5,1.5 0 1,0 3,0 a1.5,1.5 0 1,0 -3,0" fill={stamenColor} />
        </g>
      ))}
      <path d="M-3.5,0 a3.5,3.5 0 1,0 7,0 a3.5,3.5 0 1,0 -7,0" fill={innerColor} />
    </g>
  );
}

/**
 * Traditional Hội An Diamond / Garlic Silk Lantern (Đèn Lồng Hội An 2D).
 */
export function HoiAnLantern2D({
  x,
  y,
  scale = 1,
  color = '#DC2626',
  ribColor = '#7F1D1D',
  glowColor = '#FDE047',
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <AtmosphericAura cx={0} cy={38} r={34} color="#F59E0B" intensity={0.95} />
      <path d="M0,0 L0,16" stroke="#78350F" strokeWidth="2.2" />
      {/* Diamond curved silk body */}
      <path
        d="M0,16 C22,18 32,28 32,38 C32,48 22,58 0,60 C-22,58 -32,48 -32,38 C-32,28 -22,18 0,16 Z"
        fill={color}
      />
      {/* Inner warm candle core */}
      <path
        d="M0,24 C12,25 16,32 16,38 C16,44 12,51 0,52 C-12,51 -16,44 -16,38 C-16,32 -12,25 0,24 Z"
        fill={glowColor}
        opacity="0.48"
      />
      {/* Curved bamboo ribs */}
      <path
        d="M0,16 C14,22 20,30 20,38 C20,46 14,54 0,60 M0,16 C-14,22 -20,30 -20,38 C-20,46 -14,54 0,60 M0,16 L0,60"
        fill="none"
        stroke={ribColor}
        strokeWidth="1.6"
        opacity="0.75"
      />
      {/* Top & bottom wooden collars */}
      <path d="M-10,14 C-4,13 4,13 10,14 L11,18 C4,19 -4,19 -11,18 Z" fill="#F59E0B" />
      <path d="M-9,58 C-4,57 4,57 9,58 L10,62 C4,63 -4,63 -10,62 Z" fill="#F59E0B" />
      {/* Flowing silk tassel */}
      <path
        d="M0,62 C-1,72 -3,82 -5,92 M0,62 C0,73 0,84 0,94 M0,62 C1,72 3,82 5,92"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Deterministic atmospheric particle engine using 2D organic brush-stroke glyphs.
 */
function buildParticles(count = 28) {
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i * 9301 + 49297) % 233280;
    const r1 = ((i * 37 + 11) % 100) / 100;
    const r2 = ((i * 73 + 19) % 100) / 100;
    const r3 = (seed % 100) / 100;
    items.push({
      id: i,
      left: `${(r1 * 96 + 2).toFixed(1)}%`,
      delay: `${(-r2 * 15).toFixed(2)}s`,
      duration: `${(8.5 + r3 * 8).toFixed(2)}s`,
      size: Math.round(12 + (i % 4) * 4),
      swayClass: i % 2 === 0 ? 'holiday-sway-left' : 'holiday-sway-right',
      slot: i % 3,
    });
  }
  return items;
}

const PARTICLES = buildParticles(28);

function render2DParticleGlyph(type, size, color) {
  if (type === 'snow') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12,2 L12,22 M3.5,7 L20.5,17 M3.5,17 L20.5,7 M12,5 L9,8 M12,5 L15,8 M12,19 L9,16 M12,19 L15,16"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (type === 'spooky') {
    return (
      <svg width={size + 8} height={size} viewBox="0 0 32 20" aria-hidden="true">
        <path
          d="M16,8 C12,1 5,1 1,6 C6,7 8,10 9,14 C12,10 14,11 16,15 C18,11 20,10 23,14 C24,10 26,7 31,6 C27,1 20,1 16,8 Z"
          fill={color}
        />
      </svg>
    );
  }
  if (type === 'lanterns') {
    return (
      <svg width={size + 4} height={size + 6} viewBox="0 0 24 28" aria-hidden="true">
        <path
          d="M6,5 C9,3 15,3 18,5 L16,21 C14,23 10,23 8,21 Z"
          fill={color}
        />
        <path d="M9,9 C11,8 13,8 15,9 L14,19 C13,20 11,20 10,19 Z" fill="#FEF08A" opacity="0.82" />
      </svg>
    );
  }
  if (type === 'paper-planes') {
    return (
      <svg width={size + 6} height={size + 4} viewBox="0 0 28 24" aria-hidden="true">
        <path d="M2,11 L26,3 L17,21 L12,14 Z" fill="#FFFFFF" stroke={color} strokeWidth="1.2" />
        <path d="M26,3 L12,14 L12,19 L15,16" fill={color} opacity="0.55" />
      </svg>
    );
  }
  if (type === 'stars') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12,2 L14.8,8.8 L22,9.3 L16.5,14 L18.2,21 L12,17.2 L5.8,21 L7.5,14 L2,9.3 L9.2,8.8 Z"
          fill={color}
        />
      </svg>
    );
  }
  // Organic 2D flower petal / autumn leaf stroke
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12,2 C18,6 20,14 12,22 C4,14 6,6 12,2 Z"
        fill={color}
      />
      <path d="M12,5 C13,10 13,15 12,20" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}

export function HolidayParticleLayer({
  type = 'blossom',
  colors = ['#F59E0B', '#FB7185', '#FDE68A'],
  rising = false,
}) {
  return (
    <div className="holiday-particles-layer" aria-hidden="true">
      {PARTICLES.map((p) => (
        <div
          key={p.id}
          className={`holiday-particle ${rising ? 'holiday-particle--rise' : 'holiday-particle--fall'}`}
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          <div className={p.swayClass}>
            {render2DParticleGlyph(type, p.size, colors[p.slot % colors.length])}
          </div>
        </div>
      ))}
    </div>
  );
}
