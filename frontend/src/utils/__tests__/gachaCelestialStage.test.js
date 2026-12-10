import { describe, expect, it, beforeEach } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  SUMMARY_AUTO_RETURN_SECONDS,
  getItemRarityKey,
  getRarityTheme,
  resolvePostRollPhase,
  shouldRunSummaryAutoReturn,
  sortPullsForGenshinSummary,
} from '../../components/student/GachaCelestialStage';
import {
  GACHA_AUTO_SKIP_PREF_KEY,
  readGachaAutoSkipPref,
  writeGachaAutoSkipPref,
} from '../../components/student/MascotGachaModal';
import { clamp01 } from '../../components/student/GachaThreeScene';
import * as THREE from 'three';

describe('GachaCelestialStage rarity & Genshin summary helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('resolves post-roll phase to summary when Auto Skip is enabled and meteor otherwise', () => {
    expect(resolvePostRollPhase(false)).toBe('meteor');
    expect(resolvePostRollPhase(true)).toBe('summary');
  });

  it('defaults summary auto-return to 3s and gates countdown strictly on Auto Skip without suppression, blocks, or cancellation', () => {
    expect(SUMMARY_AUTO_RETURN_SECONDS).toBe(3);
    expect(shouldRunSummaryAutoReturn({ autoSkip: true })).toBe(true);
    expect(shouldRunSummaryAutoReturn({ autoSkip: false })).toBe(false);
    expect(shouldRunSummaryAutoReturn({ autoSkip: true, suppressed: true })).toBe(false);
    expect(shouldRunSummaryAutoReturn({ autoSkip: true, blocked: true })).toBe(false);
    expect(shouldRunSummaryAutoReturn({ autoSkip: true, cancelled: true })).toBe(false);
  });

  it('persists and reads the Auto Skip preference safely via localStorage', () => {
    expect(readGachaAutoSkipPref()).toBe(false);

    writeGachaAutoSkipPref(true);
    expect(localStorage.getItem(GACHA_AUTO_SKIP_PREF_KEY)).toBe('true');
    expect(readGachaAutoSkipPref()).toBe(true);

    writeGachaAutoSkipPref(false);
    expect(localStorage.getItem(GACHA_AUTO_SKIP_PREF_KEY)).toBe('false');
    expect(readGachaAutoSkipPref()).toBe(false);

    localStorage.setItem(GACHA_AUTO_SKIP_PREF_KEY, 'unexpected');
    expect(readGachaAutoSkipPref()).toBe(false);
  });
  it('maps crystal, mascots, and point outcomes to distinct rarity keys and star ratings', () => {
    expect(getItemRarityKey({ type: 'crystal', rarity: 'crystal' })).toBe('crystal');
    expect(getRarityTheme({ type: 'crystal', rarity: 'crystal' }).stars).toBe(5);

    expect(getItemRarityKey({ type: 'mascot', rarity: 'legendary', mascotId: 'zerotwo' })).toBe('legendary');
    expect(getRarityTheme('legendary').stars).toBe(5);

    expect(getItemRarityKey({ type: 'mascot', rarity: 'epic', mascotId: 'thanh_long' })).toBe('epic');
    expect(getRarityTheme('epic').stars).toBe(4);

    expect(getItemRarityKey({ type: 'mascot', rarity: 'rare', mascotId: 'shiba' })).toBe('rare');
    expect(getItemRarityKey({ type: 'points', rarity: 'point', pointsRefund: 20 })).toBe('point');
    expect(getRarityTheme('point').stars).toBe(3);
  });

  it('sorts 10-pull summary with Crystal and Mascots ahead of points, preserving higher points first', () => {
    const pulls = [
      { item: { id: 'points_5', type: 'points', rarity: 'point', pointsRefund: 5 } },
      { item: { id: 'mascot_cat', type: 'mascot', rarity: 'rare', mascotId: 'cat' } },
      { item: { id: 'points_300', type: 'points', rarity: 'point', pointsRefund: 300 } },
      { item: { id: 'crystal', type: 'crystal', rarity: 'crystal', crystalAmount: 1 } },
      { item: { id: 'mascot_thanh_long', type: 'mascot', rarity: 'epic', mascotId: 'thanh_long' } },
    ];

    const sorted = sortPullsForGenshinSummary(pulls);
    expect(sorted.map((entry) => entry.pull.item.id)).toEqual([
      'crystal',
      'mascot_thanh_long',
      'mascot_cat',
      'points_300',
      'points_5',
    ]);
    expect(sorted[0].originalIndex).toBe(3);
  });

  it('clamps out-of-range rAF timestamps so CatmullRomCurve3 never throws on negative elapsed time', () => {
    expect(clamp01(-0.008)).toBe(0);
    expect(clamp01(NaN)).toBe(0);
    expect(clamp01(1.25)).toBe(1);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(19, 10.5, -34),
      new THREE.Vector3(9.5, 4.8, -16),
      new THREE.Vector3(3.2, 1.4, -5.5),
      new THREE.Vector3(0, 0, 0),
    ]);

    for (const raw of [-0.25, -0.002, 0, 0.34, 0.999, 1, 1.12]) {
      const safeU = clamp01(raw);
      expect(() => curve.getPointAt(safeU)).not.toThrow();
      expect(() => curve.getTangentAt(safeU)).not.toThrow();
    }
  });

  it('enforces zero CSS and SVG color-ramps inside Gacha components', () => {
    const files = [
      'src/components/student/MascotGachaModal.jsx',
      'src/components/student/GachaCelestialStage.jsx',
      'src/components/student/GachaThreeScene.jsx',
      ...readdirSync(resolve(process.cwd(), 'src/components/student/gachaCelestial')).map(
        (name) => `src/components/student/gachaCelestial/${name}`,
      ),
      ...readdirSync(resolve(process.cwd(), 'src/components/student/gachaThree')).map(
        (name) => `src/components/student/gachaThree/${name}`,
      ),
    ];
    const forbidden = /(linear-gradient|radial-gradient|conic-gradient|bg-gradient-|linearGradient|radialGradient)/;

    for (const rel of files) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf8');
      expect(src, `${rel} contains forbidden CSS/SVG ramp`).not.toMatch(forbidden);
    }
  });

  it('imports FastForward in meteor and single-reveal stages used after a roll', () => {
    const stages = [
      'src/components/student/gachaCelestial/GenshinMeteorCutscene.jsx',
      'src/components/student/gachaCelestial/GenshinSingleRevealStage.jsx',
    ];
    for (const rel of stages) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf8');
      expect(src, `${rel} uses FastForward`).toMatch(/<FastForward\b/);
      expect(
        src,
        `${rel} must import FastForward from lucide-react (missing import blanks Crystal Wheel after roll)`,
      ).toMatch(/import\s*\{[^}]*\bFastForward\b[^}]*\}\s*from\s*['"]lucide-react['"]/);
    }
  });

  it('imports createCrystalGemGeometry in the meteor WebGL scene used after a roll', () => {
    const rel = 'src/components/student/gachaThree/GachaThreeMeteorScene.jsx';
    const src = readFileSync(resolve(process.cwd(), rel), 'utf8');
    expect(src, `${rel} uses createCrystalGemGeometry`).toMatch(/\bcreateCrystalGemGeometry\s*\(/);
    expect(
      src,
      `${rel} must import createCrystalGemGeometry (missing import crashes meteor setup after roll)`,
    ).toMatch(
      /import\s*\{[^}]*\bcreateCrystalGemGeometry\b[^}]*\}\s*from\s*['"]\.\/gachaThreeShared['"]/,
    );
  });
});
