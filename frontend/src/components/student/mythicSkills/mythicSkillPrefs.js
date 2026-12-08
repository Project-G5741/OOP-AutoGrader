import { clamp01 } from './mythicSkillMath';

export const MYTHIC_SKILL_PREF_KEY = 'oop_mythic_skill_prefs';

export const AUTO_SKILL_INTERVALS = [
  { id: 'fast', label: '8s', minSec: 6, maxSec: 10 },
  { id: 'normal', label: '15s', minSec: 12, maxSec: 18 },
  { id: 'relaxed', label: '30s', minSec: 24, maxSec: 36 },
];

export const DEFAULT_MYTHIC_SKILL_PREFS = {
  autoCast: true,
  intervalId: 'normal',
  screenShake: true,
};

export function normalizeMythicSkillPrefs(raw) {
  const intervalId = AUTO_SKILL_INTERVALS.some((o) => o.id === raw?.intervalId)
    ? raw.intervalId
    : DEFAULT_MYTHIC_SKILL_PREFS.intervalId;
  return {
    autoCast: typeof raw?.autoCast === 'boolean' ? raw.autoCast : DEFAULT_MYTHIC_SKILL_PREFS.autoCast,
    intervalId,
    screenShake: typeof raw?.screenShake === 'boolean' ? raw.screenShake : DEFAULT_MYTHIC_SKILL_PREFS.screenShake,
  };
}

export function readMythicSkillPrefs(storage = globalThis?.localStorage) {
  try {
    if (!storage || typeof storage.getItem !== 'function') {
      return { ...DEFAULT_MYTHIC_SKILL_PREFS };
    }
    const raw = storage.getItem(MYTHIC_SKILL_PREF_KEY);
    if (!raw) return { ...DEFAULT_MYTHIC_SKILL_PREFS };
    return normalizeMythicSkillPrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_MYTHIC_SKILL_PREFS };
  }
}

export function writeMythicSkillPrefs(prefs, storage = globalThis?.localStorage) {
  const normalized = normalizeMythicSkillPrefs(prefs);
  try {
    if (storage && typeof storage.setItem === 'function') {
      storage.setItem(MYTHIC_SKILL_PREF_KEY, JSON.stringify(normalized));
    }
  } catch {
    /* ignore quota or private mode storage failures */
  }
  return normalized;
}

export function sampleAutoSkillDelay(intervalId, rng = Math.random) {
  const entry = AUTO_SKILL_INTERVALS.find((o) => o.id === intervalId) || AUTO_SKILL_INTERVALS[1];
  const r = clamp01(typeof rng === 'function' ? rng() : Math.random());
  return entry.minSec + r * (entry.maxSec - entry.minSec);
}

export function pickNextAutoSkill(skills, lastSkillId = null, sameCount = 0, rng = Math.random) {
  if (!Array.isArray(skills) || skills.length === 0) return null;
  if (skills.length === 1) return skills[0];
  if (lastSkillId && sameCount >= 2) {
    return skills.find((s) => s.id !== lastSkillId) || skills[0];
  }
  const r = clamp01(typeof rng === 'function' ? rng() : Math.random());
  return r < 0.58 ? skills[0] : skills[1];
}
