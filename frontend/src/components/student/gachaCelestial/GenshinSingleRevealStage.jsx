import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronRight, FastForward } from 'lucide-react';
import { GachaThreeRevealStage } from '../GachaThreeScene';
import { Mascot } from '../MascotSprite';
import { mascotArt } from '../studentMascots';
import { AutoSkipToggleButton } from './AutoSkipToggleButton';
import { CelestiaStageBackdrop } from './CelestiaStageBackdrop';
import { AstralPointEmblem, CosmicCrystalGem, PrimogemStar } from './CosmicGems';
import { getItemRarityKey, getRarityTheme } from './gachaRarityTheme';

/**
 * STAGE 2 OF WISH: 3D WebGL Pedestal + 3D Gyroscopic Rings + 3D Spinning Gem/Coin/Mascot!
 */
export function GenshinSingleRevealStage({
  pull,
  index,
  total,
  onAdvance,
  onSkipAll,
  autoSkip = false,
  onToggleAutoSkip,
}) {
  const prefersReducedMotion = useReducedMotion();
  const item = pull?.item;
  const rarityKey = getItemRarityKey(item);
  const theme = getRarityTheme(rarityKey);
  const isCrystal = item?.type === 'crystal';
  const isMascot = item?.type === 'mascot' && Boolean(item?.mascotId);
  const itemMode = isCrystal ? 'crystal' : isMascot ? 'mascot' : 'points';

  const [awakened, setAwakened] = useState(() => !isMascot || Boolean(prefersReducedMotion));

  useEffect(() => {
    if (!isMascot || prefersReducedMotion) {
      setAwakened(true);
      return undefined;
    }
    setAwakened(false);
    const timer = window.setTimeout(() => {
      setAwakened(true);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [index, item?.id, isMascot, prefersReducedMotion]);

  const handleStageClick = () => {
    if (!awakened) {
      setAwakened(true);
      return;
    }
    onAdvance?.();
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') {
        event.preventDefault();
        if (!awakened) setAwakened(true);
        else onAdvance?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [awakened, onAdvance]);

  const art = isMascot ? mascotArt(item.mascotId) : null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleStageClick}
      aria-label="Reveal next reward"
      style={{ perspective: '1200px' }}
      className="relative mx-3 my-2.5 flex min-h-[430px] flex-1 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[24px] border-2 border-[#E2B45B] px-5 py-4 select-none shadow-[0_12px_32px_rgba(120,72,16,0.18)] focus:outline-none sm:mx-5 sm:my-3 sm:min-h-[445px]"
    >
      {/* Unified Celestia Clouds & Warm Sunbeam Backdrop */}
      <CelestiaStageBackdrop veilColor={theme.veil} />

      {/* Live Three.js 3D Pedestal, 3D Gyroscopic Rings & Real-Time 3D Crystal / 3D Star-Coin! */}
      {!prefersReducedMotion && (
        <GachaThreeRevealStage
          key={`three-${index}-${item?.id}`}
          rarityKey={rarityKey}
          itemMode={itemMode}
          pointsAmount={item?.pointsRefund || 20}
        />
      )}

      {/* Top Counter & Skip Pill */}
      <div
        className="relative z-30 flex w-full items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          {total > 1 && (
            <span className="rounded-full border border-[#E5C17B] bg-[#FFFBF0]/90 px-3 py-1 text-xs font-extrabold tabular-nums text-[#3B2313] shadow-sm">
              {index + 1} / {total}
            </span>
          )}
          {pull?.wasPity && (
            <span className="rounded-full border border-[#FDE047] bg-[#854D0E] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FEF9C3]">
              Guaranteed Pity
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onToggleAutoSkip && (
            <AutoSkipToggleButton enabled={autoSkip} onToggle={onToggleAutoSkip} />
          )}
          <button
            type="button"
            onClick={onSkipAll}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5C17B] bg-[#FFFBF0]/90 px-3.5 py-1.5 text-xs font-extrabold text-[#3B2313] shadow-sm transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
          >
            <span>{total > 1 ? 'Skip' : 'Summary'}</span>
            <FastForward className="h-3.5 w-3.5 text-[#D97706]" />
          </button>
        </div>
      </div>

      {/* Center 3D Flip-Out Hero Display & Ornate Celestia Callout Plaque */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`reveal-card-${index}-${item?.id}`}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, rotateY: -155, rotateX: 22, scale: 0.35, y: 18 }
          }
          animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -10 }}
          transition={{ type: 'spring', stiffness: 230, damping: 20 }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative z-20 mt-auto flex flex-col items-center"
        >
          {/* Mascot Sprite (or Reduced-Motion Fallback for Crystal / Points) */}
          <div
            onClick={(e) => {
              if (isMascot && awakened) e.stopPropagation();
            }}
            className="flex min-h-[185px] items-center justify-center"
          >
            {isMascot ? (
              <div
                className={`rounded-full p-2 transition-all duration-300 ${
                  !awakened
                    ? 'brightness-0 contrast-200 drop-shadow-[0_0_24px_rgba(253,224,71,0.95)]'
                    : 'drop-shadow-[0_14px_24px_rgba(67,40,18,0.38)]'
                }`}
              >
                <Mascot
                  size={162}
                  label={`${item.name} mascot`}
                  directions={art.directions}
                  reactions={art.reactions}
                  tier={art.tier}
                  trackPointer
                />
              </div>
            ) : prefersReducedMotion ? (
              isCrystal ? (
                <CosmicCrystalGem size={136} glow />
              ) : (
                <AstralPointEmblem points={item?.pointsRefund || 20} size={124} />
              )
            ) : (
              /* Spacer letting the live 3D spinning Three.js Crystal / 3D Coin take center stage */
              <div className="h-44 w-44" aria-hidden="true" />
            )}
          </div>

          {/* Harmonious Celestia Parchment & Gold 3D Callout Plaque */}
          <div
            style={{
              borderColor: theme.stripBorder,
              boxShadow: `0 6px 0 ${theme.stripLip}, 0 14px 28px rgba(67,40,18,0.28)`,
            }}
            className="mt-1 flex flex-col items-center rounded-2xl border-2 bg-[#FFFBF2]/95 px-7 py-2.5 text-center backdrop-blur-sm"
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span
                style={{
                  backgroundColor: theme.badgeBg,
                  borderColor: theme.badgeBorder,
                  color: theme.badgeText,
                }}
                className="rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest"
              >
                {item?.tierName || theme.label}
              </span>
              {isMascot && (
                <span className="rounded-full border border-[#FDE047] bg-[#F59E0B] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  NEW UNLOCK
                </span>
              )}
            </div>

            <h3 className="mt-1 text-xl font-black tracking-wide text-[#2D1B0D] sm:text-2xl">
              {item?.name}
            </h3>

            <div className="mt-1 flex items-center justify-center gap-1">
              {Array.from({ length: theme.stars }).map((_, starIdx) => (
                <motion.span
                  key={starIdx}
                  initial={prefersReducedMotion ? false : { scale: 0, rotate: -40, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 15,
                    delay: starIdx * 0.065,
                  }}
                >
                  <PrimogemStar size={17} color={theme.starColor} coreColor="#FFFBEB" />
                </motion.span>
              ))}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Bottom Advance Prompt Pill */}
      <div className="relative z-20 mt-3 flex items-center gap-1 rounded-full border border-[#E5CCA1] bg-[#FFFBF0]/88 px-4 py-1 text-xs font-bold text-[#5C3A16] shadow-sm">
        <span>
          {index + 1 < total ? 'Click anywhere for next drop' : 'Click anywhere to view summary'}
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-[#D97706]" />
      </div>
    </div>
  );
}
