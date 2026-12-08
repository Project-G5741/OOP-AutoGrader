/**
 * Genshin-inspired 4-point concave Primogem Star SVG (flat vector planes, crisp at any scale).
 */
export function PrimogemStar({
  size = 16,
  color = '#F59E0B',
  coreColor = '#FFFBEB',
  className = '',
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 select-none ${className}`}
    >
      <path
        d="M12 1C12.7 7.9 16.1 11.3 23 12C16.1 12.7 12.7 16.1 12 23C11.3 16.1 7.9 12.7 1 12C7.9 11.3 11.3 7.9 12 1Z"
        fill={color}
      />
      <path
        d="M12 5.5C12.4 9.4 14.6 11.6 18.5 12C14.6 12.4 12.4 14.6 12 18.5C11.6 14.6 9.4 12.4 5.5 12C9.4 11.6 11.6 9.4 12 5.5Z"
        fill={coreColor}
        opacity="0.76"
      />
    </svg>
  );
}

/**
 * Handcrafted 3D-faceted Cosmic Crystal SVG matching the reference celestial gem.
 * Uses pure geometric light-plane facets and concentric aura rings.
 */
export function CosmicCrystalGem({ size = 80, className = '', glow = true }) {
  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      <svg
        width={size}
        height={Math.round(size * 1.18)}
        viewBox="0 0 120 142"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative overflow-visible"
        aria-hidden="true"
      >
        {glow && (
          <g pointerEvents="none">
            <ellipse cx="60" cy="68" rx="54" ry="62" fill="#FDE68A" opacity="0.18" />
            <ellipse cx="60" cy="68" rx="42" ry="50" fill="#FBBF24" opacity="0.26" />
            <ellipse cx="60" cy="68" rx="30" ry="38" fill="#FEF3C7" opacity="0.36" />
          </g>
        )}

        {/* Crown (Upper Pyramid Facets) */}
        <polygon points="60,6 31,34 48,40" fill="#FFFBEB" />
        <polygon points="60,6 48,40 60,36" fill="#FEF3C7" />
        <polygon points="60,6 60,36 73,40" fill="#FEF08A" />
        <polygon points="60,6 73,40 89,34" fill="#FDE047" />

        {/* Upper Girdle Wing Facets */}
        <polygon points="31,34 17,56 38,56 48,40" fill="#FDE68A" />
        <polygon points="48,40 38,56 60,52 60,36" fill="#FFFBEB" />
        <polygon points="60,36 60,52 82,56 73,40" fill="#FCD34D" />
        <polygon points="73,40 82,56 103,56 89,34" fill="#FBBF24" />

        {/* Central Waist Facets */}
        <polygon points="17,56 26,82 43,78 38,56" fill="#FBBF24" />
        <polygon points="38,56 43,78 60,82 60,52" fill="#FCD34D" />
        <polygon points="60,52 60,82 77,78 82,56" fill="#F59E0B" />
        <polygon points="82,56 77,78 94,82 103,56" fill="#D97706" />

        {/* Lower Pavilion Point Facets */}
        <polygon points="26,82 60,134 43,78" fill="#D97706" />
        <polygon points="43,78 60,134 60,82" fill="#F59E0B" />
        <polygon points="60,82 60,134 77,78" fill="#D97706" />
        <polygon points="77,78 60,134 94,82" fill="#B45309" />

        {/* Crisp Facet Edge Highlights */}
        <g stroke="#FFFDF5" strokeWidth="1" strokeLinejoin="round" opacity="0.74">
          <polygon points="60,6 89,34 103,56 94,82 60,134 26,82 17,56 31,34" fill="none" strokeWidth="1.4" />
          <path d="M60,6 L48,40 L38,56 L43,78 L60,134" />
          <path d="M60,6 L73,40 L82,56 L77,78 L60,134" />
          <path d="M60,6 L60,134" opacity="0.55" />
          <path d="M31,34 L48,40 L60,36 L73,40 L89,34" />
          <path d="M17,56 L38,56 L60,52 L82,56 L103,56" />
          <path d="M26,82 L43,78 L60,82 L77,78 L94,82" />
        </g>

        {/* Signature Specular Star Glints */}
        <g pointerEvents="none">
          <circle cx="71" cy="39" r="5" fill="#FFFFFF" opacity="0.58" />
          <path
            d="M71,24 L72.5,37.5 L86,39 L72.5,40.5 L71,54 L69.5,40.5 L56,39 L69.5,37.5 Z"
            fill="#FFFFFF"
          />
          <path
            d="M42,55 L42.8,59.2 L47,60 L42.8,60.8 L42,65 L41.2,60.8 L37,60 L41.2,59.2 Z"
            fill="#FFFBEB"
            opacity="0.9"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * 3D Tilted Isometric Embossed Star-Medallion Coin (with extruded 3D cylinder rim,
 * fluted edge ribs, cast ground shadow, and 4-plane 3D faceted center jewel).
 */
export function AstralPointEmblem({ points = 20, size = 64 }) {
  const isGold = points >= 150;
  const isMid = points >= 60 && points < 150;

  const sideDark = isGold ? '#92400E' : isMid ? '#075985' : '#9A6B16';
  const sideMid = isGold ? '#B45309' : isMid ? '#0284C7' : '#C8922A';
  const rimTop = isGold ? '#FBBF24' : isMid ? '#7DD3FC' : '#FDE68A';
  const wellFill = isGold ? '#FEF3C7' : isMid ? '#E0F2FE' : '#FFF8E7';
  const jewelTop = isGold ? '#FFFBEB' : '#F0F9FF';
  const jewelLeft = isGold ? '#FDE047' : isMid ? '#38BDF8' : '#60A5FA';
  const jewelRight = isGold ? '#D97706' : isMid ? '#0284C7' : '#2563EB';
  const jewelBot = isGold ? '#B45309' : isMid ? '#0369A1' : '#1D4ED8';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className="shrink-0 select-none overflow-visible"
    >
      {/* Soft Ground Cast Shadow */}
      <ellipse cx="48" cy="80" rx="28" ry="8" fill="#5C3D14" opacity="0.22" />
      {/* Warm Halo Behind Coin */}
      <circle cx="48" cy="44" r="36" fill={rimTop} opacity="0.24" />

      {/* Tilted 3D Coin Group */}
      <g transform="translate(48 45) rotate(-11)">
        {/* Extruded 3D Metallic Rim Wall (Thickness) */}
        <path
          d="M-31,0 L-31,9 A31,25 0 0,0 31,9 L31,0 Z"
          fill={sideDark}
        />
        <path
          d="M-23,6 L-23,14 A31,25 0 0,0 18,13 L18,5 Z"
          fill={sideMid}
        />
        {/* Fluted 3D Coin Edge Notches */}
        {[-22, -13, -4, 5, 14, 23].map((nx) => (
          <line
            key={nx}
            x1={nx}
            y1="14"
            x2={nx}
            y2="22"
            stroke="#FFFBEB"
            strokeWidth="1.1"
            opacity="0.4"
          />
        ))}

        {/* Top Bevelled Metallic Coin Face */}
        <ellipse cx="0" cy="0" rx="31" ry="25" fill={rimTop} stroke="#FFFDF7" strokeWidth="1.5" />
        {/* Recessed Inner Dish */}
        <ellipse cx="0" cy="1" rx="24" ry="19" fill={sideMid} opacity="0.35" />
        <ellipse cx="0" cy="-0.5" rx="23.5" ry="18.5" fill={wellFill} stroke="#FFFFFF" strokeWidth="1.2" />

        {/* 3D 4-Faceted Embossed Primogem Star Relief Popping Out */}
        <polygon points="0,-16 -6,-2 0,0" fill={jewelTop} />
        <polygon points="0,-16 6,-2 0,0" fill={jewelLeft} />
        <polygon points="20,0 5,-4 0,0" fill={jewelLeft} />
        <polygon points="20,0 5,4 0,0" fill={jewelRight} />
        <polygon points="-20,0 -5,-4 0,0" fill={jewelTop} />
        <polygon points="-20,0 -5,4 0,0" fill={jewelLeft} />
        <polygon points="0,16 -6,2 0,0" fill={jewelRight} />
        <polygon points="0,16 6,2 0,0" fill={jewelBot} />

        {/* Specular Ridge Lines & Glint */}
        <path d="M0,-16 L0,16 M-20,0 L20,0" stroke="#FFFFFF" strokeWidth="1" opacity="0.8" />
        <circle cx="-11" cy="-9" r="2.5" fill="#FFFFFF" opacity="0.92" />
      </g>

      {/* Floating 3D Sparkles */}
      <path d="M76,16 L77.2,21.8 L83,23 L77.2,24.2 L76,30 L74.8,24.2 L69,23 L74.8,21.8 Z" fill="#F59E0B" />
      <circle cx="20" cy="24" r="2.2" fill="#FFFBEB" />
    </svg>
  );
}
