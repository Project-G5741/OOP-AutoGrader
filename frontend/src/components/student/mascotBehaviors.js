import { MASCOT_PROFILES } from './mascotProfiles';

export { MASCOT_PROFILES };

export function getMascotProfile(id) {
  if (!id) return MASCOT_PROFILES.fox;
  const raw = String(id).trim();
  const lower = raw.toLowerCase();
  const normalized = lower.replace(/-/g, '_');
  return MASCOT_PROFILES[raw] || MASCOT_PROFILES[lower] || MASCOT_PROFILES[normalized] || MASCOT_PROFILES.fox;
}

export function getRandomDialogue(mascotId, eventType) {
  const profile = getMascotProfile(mascotId);
  const own = profile.dialogues?.[eventType];
  const list = own && own.length > 0 ? own : (MASCOT_PROFILES.fox.dialogues[eventType] || []);
  if (list.length === 0) return 'Keep up the great work!';
  return list[Math.floor(Math.random() * list.length)];
}
