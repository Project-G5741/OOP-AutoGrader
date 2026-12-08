/**
 * Shared Celestia Cloud & Golden Sunbeam Backdrop Layer used across ALL phases
 * (`idle`, `meteor`, `reveal`, `summary`) so the modal's warm cream-gold frame
 * and the celestial stage harmonize seamlessly with zero dark-black clash.
 */
export function CelestiaStageBackdrop({ veilColor = 'rgba(72, 54, 110, 0.24)' }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#6A5A8E]" aria-hidden="true">
      <svg
        viewBox="0 0 1000 540"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <rect width="1000" height="540" fill="#6D5D8C" />
        <polygon points="340,0 660,0 840,540 160,540" fill="#FDE68A" opacity="0.34" />
        <polygon points="415,0 585,0 710,540 290,540" fill="#FFFBEB" opacity="0.46" />
        <ellipse cx="500" cy="390" rx="280" ry="90" fill="#FDE68A" opacity="0.46" />
        <ellipse cx="130" cy="430" rx="240" ry="130" fill="#FCECD2" opacity="0.9" />
        <ellipse cx="870" cy="430" rx="240" ry="130" fill="#FCECD2" opacity="0.9" />
        <ellipse cx="500" cy="500" rx="520" ry="110" fill="#FDF4E3" />
      </svg>

      <img
        src="/gacha/celestial-stage-bg.webp"
        alt=""
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="absolute inset-0 h-full w-full object-cover object-[center_64%]"
      />

      {veilColor && (
        <div className="absolute inset-0" style={{ backgroundColor: veilColor }} />
      )}

      {/* Subtle Golden Inner Sanctuary Frame Filigree */}
      <svg
        viewBox="0 0 1000 520"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <path d="M12,12 L12,508 M988,12 L988,508" stroke="#E5B962" strokeWidth="1.8" opacity="0.65" />
        <path d="M12,472 L12,508 L54,508" fill="none" stroke="#DDA94B" strokeWidth="2.8" />
        <path d="M988,472 L988,508 L946,508" fill="none" stroke="#DDA94B" strokeWidth="2.8" />
      </svg>
    </div>
  );
}
