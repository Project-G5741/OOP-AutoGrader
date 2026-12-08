import { HelpCircle, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

/**
 * Ornate upward-curving Celestial Arch Overlay at the top of the stage.
 */
export function CelestialArchTopBar({
  pityCount,
  pityHard,
  softPityStart,
  onOpenOdds,
}) {
  const clampedPity = Math.min(pityCount, pityHard);
  const pct = Math.min(100, (clampedPity / Math.max(1, pityHard)) * 100);
  const isSoftPity = pityCount >= softPityStart;

  return (
    <div className="relative z-20 w-full select-none">
      <svg
        viewBox="0 0 1000 72"
        preserveAspectRatio="none"
        className="pointer-events-none block h-[54px] w-full sm:h-[62px]"
        aria-hidden="true"
      >
        <path
          d="M0,0 L1000,0 L1000,66 C875,62 765,44 650,20 C560,2 440,2 350,20 C235,44 125,62 0,66 Z"
          fill="#FDF6E7"
        />
        <path
          d="M0,66 C125,62 235,44 350,20 C440,2 560,2 650,20 C765,44 875,62 1000,66"
          fill="none"
          stroke="#DDA94B"
          strokeWidth="3"
        />
        <path
          d="M0,69 C125,65 235,47 350,23 C440,5 560,5 650,23 C765,47 875,65 1000,69"
          fill="none"
          stroke="#FFFDF7"
          strokeWidth="1.2"
          opacity="0.85"
        />
      </svg>

      <div className="absolute left-4 top-1.5 z-10 flex flex-col gap-1 sm:left-6 sm:top-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#B7791F]" />
          <span className="font-medium text-[#5C4028]">Crystal guarantee (Hard Pity):</span>
          <span className="font-extrabold tabular-nums text-[#2D1B0D]">
            {clampedPity} / {pityHard}
          </span>
          {isSoftPity && (
            <span className="rounded-full border border-[#E6B450] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
              Soft Pity
            </span>
          )}
        </div>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-[#EFE2C6] sm:w-48">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: isSoftPity ? '#D97706' : '#E5A93B' }}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>

      <div className="absolute right-4 top-2 z-10 sm:right-6 sm:top-2.5">
        <button
          type="button"
          onClick={onOpenOdds}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold text-[#B4690E] transition-colors hover:bg-[#F5E6C8]/70 hover:text-[#8C4D06] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Rates &amp; Rules</span>
        </button>
      </div>
    </div>
  );
}
