import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FastForward } from 'lucide-react';
import { GachaThreeMeteorScene } from '../GachaThreeScene';
import { AutoSkipToggleButton } from './AutoSkipToggleButton';
import { CelestiaStageBackdrop } from './CelestiaStageBackdrop';
import { PrimogemStar } from './CosmicGems';
import { getRarityTheme } from './gachaRarityTheme';

/**
 * STAGE 1 OF WISH: Real-Time 3D WebGL Meteor & 3D Armillary Core Shatter!
 * Blended over the warm Celestia twilight-cloud backdrop so colors stay 100% harmonious.
 */
export function GenshinMeteorCutscene({
  highestRarityKey = 'point',
  pullCount = 1,
  onComplete,
  onSkip,
  autoSkip = false,
  onToggleAutoSkip,
}) {
  const prefersReducedMotion = useReducedMotion();
  const rarityTheme = getRarityTheme(highestRarityKey);
  const [ignitedUI, setIgnitedUI] = useState(false);
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current?.();
  };

  useEffect(() => {
    completedRef.current = false;
    if (prefersReducedMotion) {
      const quickTimer = window.setTimeout(finishOnce, 420);
      return () => window.clearTimeout(quickTimer);
    }
    setIgnitedUI(false);
    const igniteTimer = window.setTimeout(() => setIgnitedUI(true), 820);
    // Wall-clock failsafe so backgrounded tabs or throttled rAF can never stall the cutscene
    const safetyTimer = window.setTimeout(finishOnce, 2750);
    return () => {
      window.clearTimeout(igniteTimer);
      window.clearTimeout(safetyTimer);
    };
  }, [highestRarityKey, pullCount, prefersReducedMotion]);

  return (
    <div className="relative mx-3 my-2.5 flex min-h-[430px] flex-1 items-center justify-center overflow-hidden rounded-[24px] border-2 border-[#E2B45B] shadow-[0_12px_32px_rgba(120,72,16,0.18)] sm:mx-5 sm:my-3 sm:min-h-[445px]">
      {/* Harmonious Celestia Twilight-Gold Cloud Backdrop */}
      <CelestiaStageBackdrop veilColor="rgba(52, 38, 86, 0.48)" />

      {/* Real-Time Three.js 3D Meteor, 3D Gyroscopic Gate & 3D Crystal Shatter */}
      {!prefersReducedMotion && (
        <GachaThreeMeteorScene
          highestRarityKey={highestRarityKey}
          pullCount={pullCount}
          onComplete={finishOnce}
        />
      )}

      {/* Top-Right Auto Skip & Skip Pills */}
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        {onToggleAutoSkip && (
          <AutoSkipToggleButton
            enabled={autoSkip}
            onToggle={onToggleAutoSkip}
            className="shadow-md backdrop-blur-sm"
          />
        )}
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5C17B] bg-[#FFFBF0]/90 px-3.5 py-1.5 text-xs font-extrabold text-[#3B2313] shadow-md backdrop-blur-sm transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
        >
          <span>Skip</span>
          <FastForward className="h-3.5 w-3.5 text-[#D97706]" />
        </button>
      </div>

      {/* Bottom Harmonious Parchment Callout Pill */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
        <motion.div
          animate={ignitedUI ? { scale: [0.92, 1.07, 1] } : { scale: 1 }}
          transition={{ duration: 0.35 }}
          className="flex items-center gap-2 rounded-full border-2 border-[#E4BA69] bg-[#FFF8E8]/92 px-5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#432812] shadow-lg backdrop-blur-sm"
        >
          <PrimogemStar size={13} color={rarityTheme.starColor} />
          <span>
            {ignitedUI
              ? rarityTheme.meteorCallout
              : pullCount > 1
                ? '10x Celestial Summon'
                : 'Celestial Summon'}
          </span>
          <PrimogemStar size={13} color={rarityTheme.starColor} />
        </motion.div>
      </div>
    </div>
  );
}
