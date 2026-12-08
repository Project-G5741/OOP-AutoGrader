import { useState } from 'react';
import { Coins, Ticket } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { formatNumber } from '../../../utils/formatters';
import { AutoSkipToggleButton } from './AutoSkipToggleButton';
import { CelestiaStageBackdrop } from './CelestiaStageBackdrop';
import { CosmicCrystalGem, PrimogemStar } from './CosmicGems';

const IDLE_SPARKLES = [
  { left: '10%', top: '28%', size: 18, delay: 0.1, dur: 3.1 },
  { left: '21%', top: '19%', size: 11, delay: 0.8, dur: 2.6 },
  { left: '29%', top: '38%', size: 13, delay: 1.5, dur: 3.4 },
  { left: '38%', top: '14%', size: 10, delay: 0.4, dur: 2.8 },
  { left: '63%', top: '15%', size: 11, delay: 1.1, dur: 3.0 },
  { left: '75%', top: '27%', size: 20, delay: 0.3, dur: 3.3 },
  { left: '87%', top: '32%', size: 13, delay: 1.7, dur: 2.7 },
  { left: '69%', top: '47%', size: 12, delay: 0.9, dur: 3.5 },
  { left: '24%', top: '57%', size: 12, delay: 1.3, dur: 2.9 },
  { left: '81%', top: '61%', size: 14, delay: 0.6, dur: 3.2 },
];

const ALTAR_RISING_MOTES = [
  { left: '43%', delay: 0, dur: 3.8, size: 5 },
  { left: '47%', delay: 0.9, dur: 4.2, size: 4 },
  { left: '50%', delay: 1.7, dur: 3.5, size: 6 },
  { left: '53%', delay: 0.5, dur: 4.0, size: 4 },
  { left: '57%', delay: 1.3, dur: 3.7, size: 5 },
];

/**
 * IDLE STAGE: Matches the uploaded reference image with live floating crystals,
 * tilted orbital golden rings, rising altar stardust, ornate plaque, and summon pills.
 */
export function CelestialIdleBannerStage({
  tickets,
  costSingle,
  costMulti,
  onRollOnce,
  onRollTen,
  rolling,
  autoSkip = false,
  onToggleAutoSkip,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [pulseKey, setPulseKey] = useState(0);

  return (
    <div className="relative flex min-h-[430px] w-full flex-1 flex-col justify-between overflow-hidden px-4 pb-5 pt-2 sm:min-h-[450px] sm:px-8">
      <CelestiaStageBackdrop veilColor={null} />

      {/* Animated Celestial God-Rays, Rising Stardust, Twinkling Stars & Side Crystals */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        <motion.svg
          viewBox="0 0 1000 520"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          animate={prefersReducedMotion ? undefined : { opacity: [0.5, 0.88, 0.5] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <polygon points="445,0 485,0 410,410 335,410" fill="#FFFBEB" opacity="0.2" />
          <polygon points="488,0 518,0 535,410 465,410" fill="#FFFBEB" opacity="0.26" />
          <polygon points="522,0 562,0 665,410 590,410" fill="#FFFBEB" opacity="0.18" />
        </motion.svg>

        {!prefersReducedMotion &&
          ALTAR_RISING_MOTES.map((mote, idx) => (
            <motion.span
              key={idx}
              style={{
                left: mote.left,
                bottom: '26%',
                width: mote.size,
                height: mote.size,
              }}
              animate={{
                y: [0, -170],
                opacity: [0, 0.9, 0],
                scale: [0.6, 1.15, 0.4],
              }}
              transition={{
                duration: mote.dur,
                delay: mote.delay,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              className="absolute rounded-full bg-[#FFFBEB] shadow-[0_0_8px_#FDE047]"
            />
          ))}

        {IDLE_SPARKLES.map((sp, i) => (
          <motion.div
            key={i}
            style={{ left: sp.left, top: sp.top }}
            className="absolute"
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    opacity: [0.35, 1, 0.35],
                    scale: [0.82, 1.18, 0.82],
                  }
            }
            transition={{
              duration: sp.dur,
              delay: sp.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <PrimogemStar size={sp.size} color="#FFFBEB" coreColor="#FDE047" />
          </motion.div>
        ))}

        <motion.div
          className="absolute left-[11%] top-[27%] hidden sm:block"
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [-7, 7, -7], rotate: [-6, -2, -6] }
          }
          transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <CosmicCrystalGem size={44} glow />
        </motion.div>

        <motion.div
          className="absolute right-[11%] top-[38%] hidden sm:block"
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [6, -7, 6], rotate: [7, 3, 7] }
          }
          transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut' }}
        >
          <CosmicCrystalGem size={38} glow />
        </motion.div>
      </div>

      {/* Centerpiece Floating Cosmic Crystal, Tilted Orbital Rings & Ornate Plaque */}
      <div className="relative z-20 my-auto flex flex-col items-center justify-center pt-1">
        <div className="relative flex h-52 w-80 items-center justify-center sm:h-56 sm:w-96">
          <motion.svg
            viewBox="0 0 240 240"
            className="pointer-events-none absolute h-48 w-48"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 38, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="92"
              fill="none"
              stroke="#FFFBEB"
              strokeWidth="1.1"
              strokeDasharray="5 7"
              opacity="0.52"
            />
            <polygon
              points="120,34 142,98 206,120 142,142 120,206 98,142 34,120 98,98"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="0.9"
              opacity="0.38"
            />
          </motion.svg>

          <svg
            viewBox="0 0 420 240"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <g transform="translate(210 118) rotate(-14)">
              <ellipse
                cx="0"
                cy="0"
                rx="168"
                ry="44"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="2.4"
                opacity="0.82"
              />
              <motion.ellipse
                cx="0"
                cy="0"
                rx="168"
                ry="44"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeDasharray="44 190"
                animate={prefersReducedMotion ? undefined : { strokeDashoffset: [0, -468] }}
                transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
              />
            </g>
            <g transform="translate(210 116) rotate(-7)">
              <ellipse
                cx="0"
                cy="0"
                rx="124"
                ry="30"
                fill="none"
                stroke="#FFFBEB"
                strokeWidth="2"
                opacity="0.85"
              />
              <motion.ellipse
                cx="0"
                cy="0"
                rx="124"
                ry="30"
                fill="none"
                stroke="#FDE047"
                strokeWidth="2"
                strokeDasharray="32 160"
                animate={prefersReducedMotion ? undefined : { strokeDashoffset: [0, 384] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'linear' }}
              />
            </g>
            <ellipse cx="210" cy="196" rx="92" ry="15" fill="#F59E0B" opacity="0.28" />
            <ellipse cx="210" cy="196" rx="64" ry="9" fill="#FEF08A" opacity="0.54" />
          </svg>

          <AnimatePresence>
            {pulseKey > 0 && (
              <motion.div
                key={pulseKey}
                initial={{ scale: 0.55, opacity: 0.85 }}
                animate={{ scale: 2.1, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: 'easeOut' }}
                className="pointer-events-none absolute h-28 w-28 rounded-full border-2 border-[#FFFBEB]"
              />
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            onClick={() => setPulseKey((k) => k + 1)}
            aria-label="Resonate Cosmic Crystal"
            whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [-8, 5, -8],
                  }
            }
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 cursor-pointer rounded-full p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <CosmicCrystalGem size={120} glow />
          </motion.button>
        </div>

        <div className="relative z-20 -mt-2 flex items-center justify-center">
          <div className="relative flex items-center gap-3 rounded-2xl border-2 border-[#E4BA69] bg-[#FFF8E8] px-6 py-2 shadow-[0_6px_20px_rgba(146,84,14,0.18)] sm:px-8">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[3px] rounded-xl border border-[#F3DCAA]"
            />
            <PrimogemStar size={16} color="#E5A530" coreColor="#FFFBEB" />
            <h3 className="relative text-sm font-extrabold tracking-[0.09em] text-[#432812] sm:text-base">
              COSMIC CRYSTAL SUMMON
            </h3>
            <PrimogemStar size={16} color="#E5A530" coreColor="#FFFBEB" />
          </div>
        </div>
      </div>

      {/* Dual Genshin Wish Pill Buttons + Auto Skip Toggle */}
      <div className="relative z-20 mt-4 flex flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <motion.button
          type="button"
          disabled={rolling}
          onClick={onRollOnce}
          whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.015 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
          className="group relative flex min-h-[60px] min-w-[215px] cursor-pointer flex-col items-center justify-center rounded-full border-2 border-[#DFB66C] bg-[#FFFBF0] px-7 py-2.5 shadow-[0_8px_20px_rgba(120,72,16,0.14)] transition-colors hover:border-[#C9963B] hover:bg-[#FFFDF7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[235px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-full border border-[#F3DFB4]"
          />
          <PrimogemStar
            size={12}
            color="#E5B962"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-75 transition-transform group-hover:scale-125"
          />
          <PrimogemStar
            size={12}
            color="#E5B962"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 opacity-75 transition-transform group-hover:scale-125"
          />
          <span className="relative text-base font-extrabold text-[#3B2313]">Roll once</span>
          <span className="relative mt-0.5 flex items-center gap-1.5 text-xs font-bold">
            {tickets >= 1 ? (
              <>
                <Ticket className="h-3.5 w-3.5 text-[#D97706]" />
                <span className="tabular-nums text-[#8C5311]">1 Roll Ticket</span>
              </>
            ) : (
              <>
                <Coins className="h-3.5 w-3.5 text-[#D97706]" />
                <span className="tabular-nums text-[#8C5311]">{formatNumber(costSingle)} pts</span>
              </>
            )}
          </span>
        </motion.button>

        <motion.button
          type="button"
          disabled={rolling}
          onClick={onRollTen}
          whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
          className="group relative flex min-h-[60px] min-w-[235px] cursor-pointer flex-col items-center justify-center rounded-full border-2 border-[#FDE68A] bg-[#F59E0B] px-8 py-2.5 text-white shadow-[0_10px_28px_rgba(245,158,11,0.44)] transition-colors hover:bg-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#92400E] disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[255px]"
        >
          {!prefersReducedMotion && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            >
              <motion.span
                animate={{ x: ['-140%', '260%'] }}
                transition={{ duration: 3.4, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
                className="block h-full w-16 -skew-x-12 bg-white/25"
              />
            </span>
          )}

          <svg
            viewBox="0 0 260 68"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M28,8 L232,8 C244,8 250,18 250,28 C190,22 70,22 10,28 C10,18 16,8 28,8 Z"
              fill="#FBBF24"
              opacity="0.5"
            />
            <ellipse
              cx="130"
              cy="34"
              rx="132"
              ry="31"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="1.5"
              strokeDasharray="48 36"
              opacity="0.88"
            />
          </svg>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-full border border-[#FEF08A]/75"
          />

          <span className="absolute -top-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-[#FDE68A] bg-[#854D0E] px-3 py-0.5 text-[10px] font-extrabold tracking-wide text-[#FEF9C3] shadow-sm">
            <PrimogemStar size={9} color="#FDE047" />
            <span>{tickets >= 10 ? 'Best Value' : 'Best Value · 10% Off'}</span>
            <PrimogemStar size={9} color="#FDE047" />
          </span>

          <PrimogemStar
            size={14}
            color="#FFFBEB"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 transition-transform group-hover:rotate-45 group-hover:scale-125"
          />
          <PrimogemStar
            size={14}
            color="#FFFBEB"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 transition-transform group-hover:-rotate-45 group-hover:scale-125"
          />

          <span className="relative text-base font-extrabold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(120,53,15,0.45)]">
            Roll 10 times
          </span>
          <span className="relative mt-0.5 flex items-center gap-1.5 text-xs font-bold text-[#FFFBEB]">
            {tickets >= 10 ? (
              <>
                <Ticket className="h-3.5 w-3.5 text-[#FEF08A]" />
                <span className="tabular-nums">10 Roll Tickets</span>
              </>
            ) : (
              <>
                <Coins className="h-3.5 w-3.5 text-[#FEF08A]" />
                <span className="tabular-nums">
                  {formatNumber(costMulti)} pts{' '}
                  <span className="line-through opacity-75">{formatNumber(costSingle * 10)}</span>
                </span>
              </>
            )}
          </span>
        </motion.button>
        </div>

        {onToggleAutoSkip && (
          <AutoSkipToggleButton enabled={autoSkip} onToggle={onToggleAutoSkip} />
        )}
      </div>
    </div>
  );
}
