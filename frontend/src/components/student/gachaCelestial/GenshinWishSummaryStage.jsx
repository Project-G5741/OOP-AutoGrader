import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Coins } from 'lucide-react';
import { formatNumber } from '../../../utils/formatters';
import { Mascot } from '../MascotSprite';
import { mascotArt } from '../studentMascots';
import { AutoSkipToggleButton } from './AutoSkipToggleButton';
import { CelestiaStageBackdrop } from './CelestiaStageBackdrop';
import { AstralPointEmblem, CosmicCrystalGem, PrimogemStar } from './CosmicGems';
import { Plaque3DTilt } from './Plaque3DTilt';
import {
  SUMMARY_AUTO_RETURN_SECONDS,
  getItemRarityKey,
  getRarityTheme,
  shouldRunSummaryAutoReturn,
  sortPullsForGenshinSummary,
} from './gachaRarityTheme';

/**
 * STAGE 3 OF WISH: Harmonious Celestia Stage + 3D Flipping Bevelled Wish Plaques!
 * Eliminates the clashing dark-navy box and upgrades every reward card with 3D flip
 * entrance, 3D bevel lip depth, foil specular sweep, and pointer-driven 3D tilt.
 */
export function GenshinWishSummaryStage({
  pulls,
  rollSeq = 0,
  pityCount,
  pityHard,
  tickets,
  costSingle,
  costMulti,
  onInspectPull,
  onReturnIdle,
  onClose,
  onRollAgain,
  rolling,
  autoSkip = false,
  onToggleAutoSkip,
  autoReturnSuppressed = false,
  autoReturnBlocked = false,
  autoReturnSeconds = SUMMARY_AUTO_RETURN_SECONDS,
}) {
  const prefersReducedMotion = useReducedMotion();
  const sortedPulls = useMemo(() => sortPullsForGenshinSummary(pulls), [pulls]);

  const onReturnIdleRef = useRef(onReturnIdle);
  const countdownArmedAtRef = useRef(Date.now());
  const prevRollSeqRef = useRef(rollSeq);
  const prevAutoSkipRef = useRef(autoSkip);
  const [countdownCancelled, setCountdownCancelled] = useState(false);
  const [countdownRunId, setCountdownRunId] = useState(0);
  const [countdownRemaining, setCountdownRemaining] = useState(null);

  useEffect(() => {
    onReturnIdleRef.current = onReturnIdle;
  }, [onReturnIdle]);

  useEffect(() => {
    if (rollSeq !== prevRollSeqRef.current) {
      prevRollSeqRef.current = rollSeq;
      setCountdownCancelled(false);
      setCountdownRunId((n) => n + 1);
      countdownArmedAtRef.current = Date.now();
    }
  }, [rollSeq]);

  useEffect(() => {
    if (autoSkip && !prevAutoSkipRef.current) {
      setCountdownCancelled(false);
      setCountdownRunId((n) => n + 1);
      countdownArmedAtRef.current = Date.now();
    }
    prevAutoSkipRef.current = autoSkip;
  }, [autoSkip]);

  const countdownActive = shouldRunSummaryAutoReturn({
    autoSkip,
    suppressed: autoReturnSuppressed,
    blocked: autoReturnBlocked || rolling,
    cancelled: countdownCancelled,
  });

  const cancelCountdown = () => {
    setCountdownCancelled(true);
  };

  const handlePlaquePointerInteract = () => {
    if (!countdownActive) return;
    if (Date.now() - countdownArmedAtRef.current < 250) return;
    setCountdownCancelled(true);
  };

  useEffect(() => {
    if (!countdownActive) {
      setCountdownRemaining(null);
      return undefined;
    }

    let left = autoReturnSeconds;
    setCountdownRemaining(left);
    countdownArmedAtRef.current = Date.now();

    const timerId = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timerId);
        setCountdownRemaining(0);
        onReturnIdleRef.current?.();
        return;
      }
      setCountdownRemaining(left);
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [countdownActive, rollSeq, countdownRunId, autoReturnSeconds]);

  useEffect(() => {
    if (!countdownActive) return undefined;
    const onKeyDown = () => {
      setCountdownCancelled(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [countdownActive]);

  const totalRefunded = pulls.reduce((sum, p) => sum + (p.item?.pointsRefund || 0), 0);
  const crystalsWon = pulls.filter((p) => p.item?.type === 'crystal').length;
  const mascotsWon = pulls.filter((p) => p.item?.type === 'mascot');
  const rollCount = pulls.length || 1;
  const rollAgainCost = rollCount === 1 ? costSingle : costMulti;

  return (
    <div
      onPointerDown={cancelCountdown}
      style={{ perspective: '1200px' }}
      className="relative mx-3 my-2.5 flex min-h-[430px] flex-1 flex-col justify-between overflow-hidden rounded-[24px] border-2 border-[#E2B45B] px-4 py-3.5 shadow-[0_12px_32px_rgba(120,72,16,0.16)] sm:mx-5 sm:my-3 sm:min-h-[445px] sm:px-6"
    >
      {/* Unified Celestia Clouds & Warm Lavender-Gold Sky (Matches Header & Footer!) */}
      <CelestiaStageBackdrop veilColor="rgba(68, 52, 102, 0.18)" />

      {/* Top Harmonious Champagne-Ivory Summary Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6C785] bg-[#FFFBF2]/92 px-4 py-2 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <PrimogemStar size={18} color="#D97706" />
          <h4 className="text-sm font-extrabold tracking-tight text-[#2B180A] sm:text-base">
            Wish Summary ({rollCount} {rollCount === 1 ? 'Summon' : 'Summons'})
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {crystalsWon > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FEF08A] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[#78350F]">
              <CosmicCrystalGem size={14} glow={false} />
              <span>+{crystalsWon} Crystal</span>
            </span>
          )}
          {mascotsWon.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C084FC] bg-[#F3E8FF] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[#6B21A8]">
              <Award className="h-3.5 w-3.5" />
              <span>+{mascotsWon.length} Mascot</span>
            </span>
          )}
          {totalRefunded > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E5C585] bg-[#F8EAD0] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[#5C3A16]">
              <Coins className="h-3.5 w-3.5 text-[#C97A16]" />
              <span>+{formatNumber(totalRefunded)} pts</span>
            </span>
          )}
          <span className="rounded-full border border-[#E5CCA1] bg-[#FFFDF7] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#5C4028]">
            Pity: {Math.min(pityCount, pityHard)} / {pityHard}
          </span>
        </div>
      </div>

      {/* Center 3D Flipping Bevelled Wish Plaques */}
      <div className="relative z-20 my-auto py-4">
        {rollCount === 1 ? (
          (() => {
            const single = sortedPulls[0];
            const item = single.pull.item;
            const theme = getRarityTheme(item);
            const isCrystal = item.type === 'crystal';
            const isMascot = item.type === 'mascot' && Boolean(item.mascotId);
            const isSpecial = getItemRarityKey(item) !== 'point';
            const art = isMascot ? mascotArt(item.mascotId) : null;

            return (
              <motion.div
                key={`single-${rollSeq}-${item.id}`}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, rotateY: -95, rotateX: 16, scale: 0.85 }
                }
                animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                style={{ transformStyle: 'preserve-3d' }}
              >
                <Plaque3DTilt
                  onClick={() => {
                    cancelCountdown();
                    if (isSpecial) onInspectPull?.(single.originalIndex);
                  }}
                  onPointerInteract={handlePlaquePointerInteract}
                  style={{
                    backgroundColor: theme.stripBg,
                    borderColor: theme.stripBorder,
                    color: theme.stripText,
                    boxShadow: `0 8px 0 ${theme.stripLip}, 0 18px 34px ${theme.stripGlow}`,
                  }}
                  className={`mx-auto flex w-full max-w-[250px] flex-col items-center rounded-3xl border-2 p-5 text-center ${
                    isSpecial ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {Array.from({ length: theme.stars }).map((_, sIdx) => (
                      <PrimogemStar key={sIdx} size={15} color={theme.starColor} />
                    ))}
                  </div>
                  <div
                    style={{ transform: 'translateZ(20px)' }}
                    className="my-2.5 flex h-28 w-28 items-center justify-center"
                  >
                    {isCrystal ? (
                      <CosmicCrystalGem size={96} glow />
                    ) : isMascot ? (
                      <Mascot
                        size={104}
                        label={`${item.name} mascot`}
                        directions={art.directions}
                        reactions={art.reactions}
                        tier={art.tier}
                      />
                    ) : (
                      <AstralPointEmblem points={item.pointsRefund || 20} size={96} />
                    )}
                  </div>
                  <span className="text-base font-extrabold">{item.name}</span>
                  <span
                    style={{
                      backgroundColor: theme.stripAccent,
                      color: theme.stripText,
                    }}
                    className="mt-1 rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                  >
                    {item.tierName}
                  </span>
                </Plaque3DTilt>
              </motion.div>
            );
          })()
        ) : (
          /* 10-Pull 3D Flipping Bevelled Celestial Plaques */
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:grid-cols-10">
            {sortedPulls.map(({ pull, originalIndex }, idx) => {
              const item = pull.item;
              const rarityKey = getItemRarityKey(item);
              const theme = getRarityTheme(rarityKey);
              const isCrystal = item.type === 'crystal';
              const isMascot = item.type === 'mascot' && Boolean(item.mascotId);
              const isSpecial = rarityKey !== 'point';
              const art = isMascot ? mascotArt(item.mascotId) : null;

              return (
                <motion.div
                  key={`${rollSeq}-${originalIndex}-${item.id}`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, rotateY: -96, rotateX: 20, y: 28, scale: 0.84 }
                  }
                  animate={{ opacity: 1, rotateY: 0, rotateX: 0, y: 0, scale: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 260,
                    damping: 20,
                    delay: prefersReducedMotion ? 0 : idx * 0.06,
                  }}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <Plaque3DTilt
                    onClick={() => {
                      cancelCountdown();
                      if (isSpecial) onInspectPull?.(originalIndex);
                    }}
                    onPointerInteract={handlePlaquePointerInteract}
                    title={isSpecial ? `Inspect ${item.name} in 3D` : item.name}
                    style={{
                      backgroundColor: theme.stripBg,
                      borderColor: theme.stripBorder,
                      color: theme.stripText,
                      boxShadow: `0 6px 0 ${theme.stripLip}, 0 12px 24px ${theme.stripGlow}`,
                    }}
                    className={`group relative flex min-h-[222px] flex-col items-center justify-between overflow-visible rounded-2xl border-2 px-1.5 py-2.5 text-center ${
                      isSpecial ? 'cursor-pointer' : ''
                    }`}
                  >
                    {/* Inner Hairline Golden Arch Inset */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[3px] rounded-xl border border-[#F3DFB4]/80"
                    />

                    {/* Specular Foil Sweep Across Plaque On Deal */}
                    {!prefersReducedMotion && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                      >
                        <motion.span
                          initial={{ x: '-140%' }}
                          animate={{ x: '240%' }}
                          transition={{
                            duration: 0.85,
                            delay: idx * 0.06 + 0.18,
                            ease: 'easeInOut',
                          }}
                          className="block h-full w-10 -skew-x-12 bg-white/55"
                        />
                      </span>
                    )}

                    {/* Tall Genshin Rarity Light Spire Above & Below High-Rarity Plaques */}
                    {isSpecial && (
                      <>
                        <svg
                          viewBox="0 0 24 28"
                          className="pointer-events-none absolute -top-6 left-1/2 h-6 w-5 -translate-x-1/2 overflow-visible"
                          aria-hidden="true"
                        >
                          <polygon points="12,0 18,28 6,28" fill={theme.beamColor} opacity="0.82" />
                          <polygon points="12,4 14.5,28 9.5,28" fill="#FFFFFF" opacity="0.9" />
                        </svg>
                        <svg
                          viewBox="0 0 24 28"
                          className="pointer-events-none absolute -bottom-6 left-1/2 h-6 w-5 -translate-x-1/2 overflow-visible"
                          aria-hidden="true"
                        >
                          <polygon points="6,0 18,0 12,28" fill={theme.beamColor} opacity="0.82" />
                          <polygon points="9.5,0 14.5,0 12,24" fill="#FFFFFF" opacity="0.9" />
                        </svg>
                      </>
                    )}

                    {/* Top Crest / NEW Tag */}
                    <div className="relative z-10 flex min-h-[18px] items-center justify-center">
                      {isCrystal ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                          <PrimogemStar size={8} color="#FFFBEB" />
                          <span>GEM</span>
                        </span>
                      ) : isMascot ? (
                        <span className="rounded-full bg-[#10B981] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                          NEW
                        </span>
                      ) : (
                        <PrimogemStar size={11} color="#D9A94E" />
                      )}
                    </div>

                    {/* Center 3D Raised Item Artwork */}
                    <div
                      style={{ transform: 'translateZ(16px)' }}
                      className="relative z-10 my-1 flex h-16 w-16 items-center justify-center"
                    >
                      {isCrystal ? (
                        <CosmicCrystalGem size={54} glow />
                      ) : isMascot ? (
                        <Mascot
                          size={60}
                          label={`${item.name} mascot`}
                          directions={art.directions}
                          reactions={art.reactions}
                          interactive={false}
                        />
                      ) : (
                        <AstralPointEmblem points={item.pointsRefund || 20} size={58} />
                      )}
                    </div>

                    {/* Rarity Stars */}
                    <div className="relative z-10 flex items-center justify-center gap-0.5">
                      {Array.from({ length: theme.stars }).map((_, sIdx) => (
                        <PrimogemStar key={sIdx} size={9} color={theme.starColor} />
                      ))}
                    </div>

                    {/* Bottom Name & Value Plate */}
                    <div
                      style={{ backgroundColor: theme.stripAccent }}
                      className="relative z-10 mt-1.5 w-full rounded-xl border border-black/5 px-1 py-1.5"
                    >
                      <span className="block truncate text-[11px] font-extrabold tabular-nums leading-tight">
                        {isCrystal
                          ? 'Crystal'
                          : isMascot
                            ? item.name
                            : `+${item.pointsRefund}`}
                      </span>
                      <span className="block text-[9px] font-bold uppercase tracking-wider opacity-75">
                        {isCrystal ? '+1 Gem' : isMascot ? item.rarity : 'Points'}
                      </span>
                    </div>
                  </Plaque3DTilt>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Harmonious Celestia Action Bar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 pt-2"
      >
        <div>
          {onToggleAutoSkip && (
            <AutoSkipToggleButton enabled={autoSkip} onToggle={onToggleAutoSkip} />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onReturnIdle}
            aria-label={
              countdownRemaining > 0
                ? `Banner (returning in ${countdownRemaining}s)`
                : 'Banner'
            }
            className="relative inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-full border-2 border-[#DFB66C] bg-[#FFFBF0] px-5 text-xs font-extrabold text-[#3B2313] shadow-sm transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
          >
            {countdownRemaining > 0 && (
              <motion.span
                key={`auto-return-bar-${rollSeq}-${countdownRunId}`}
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={prefersReducedMotion ? undefined : { scaleX: 0 }}
                transition={{ duration: autoReturnSeconds, ease: 'linear' }}
                style={{ transformOrigin: 'left center' }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#F59E0B]"
              />
            )}
            <span className="relative">Banner</span>
            {countdownRemaining > 0 && (
              <span className="relative rounded-full bg-[#FEF08A] px-1.5 py-0.5 text-[10px] font-black tabular-nums text-[#78350F]">
                {countdownRemaining}s
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-10 cursor-pointer rounded-full border border-[#DFB66C] bg-[#F7E7CA]/95 px-5 text-xs font-extrabold text-[#4A2E14] shadow-sm transition-colors hover:bg-[#FFFBF0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
          >
            Done
          </button>

          <button
            type="button"
            disabled={rolling}
            onClick={() => {
              cancelCountdown();
              onRollAgain(rollCount);
            }}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-2 border-[#FDE68A] bg-[#F59E0B] px-6 text-xs font-extrabold text-white shadow-[0_6px_18px_rgba(245,158,11,0.38)] transition-colors hover:bg-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#92400E] disabled:opacity-60"
          >
            <span>Roll again ({rollCount}x)</span>
            <span className="rounded-full bg-[#78350F]/45 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#FEF9C3]">
              {tickets >= rollCount
                ? `${rollCount} Ticket${rollCount > 1 ? 's' : ''}`
                : `${formatNumber(rollAgainCost)} pts`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
