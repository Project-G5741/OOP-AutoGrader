export function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}

export function clamp01(v) {
  return clamp(v, 0, 1);
}

export function easeOutCubic(t) {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

export function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2;
}

export function cubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

export function hash01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createRng(seedInput) {
  let state = Number.isFinite(seedInput)
    ? (Math.floor(seedInput) >>> 0) || 1
    : (((Math.random() * 0xffffffff) ^ ((Math.random() * 0xffffffff) << 1)) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pickRandomViewportTarget(ox, oy, viewW, viewH, rng = Math.random) {
  const vw = Math.max(320, Number(viewW) || 1280);
  const vh = Math.max(320, Number(viewH) || 720);
  const padX = Math.min(150, vw * 0.14);
  const padTop = Math.min(125, vh * 0.16);
  const padBot = Math.min(135, vh * 0.18);
  const minX = padX;
  const maxX = Math.max(minX + 40, vw - padX);
  const minY = padTop;
  const maxY = Math.max(minY + 40, vh - padBot);
  const minDist = Math.min(200, vw * 0.16);
  const dockGuardX = Math.min(540, vw * 0.56);
  const dockGuardY = vh - 115;

  let best = null;
  let bestDist = -1;

  for (let i = 0; i < 8; i += 1) {
    const cx = clamp(minX + rng() * (maxX - minX), minX, maxX);
    const cy = clamp(minY + rng() * (maxY - minY), minY, maxY);
    const inDockZone = cx < dockGuardX && cy > dockGuardY;
    const dist = Math.hypot(cx - ox, cy - oy);
    if (!inDockZone && dist >= minDist) {
      return { x: cx, y: cy };
    }
    const score = inDockZone ? dist * 0.35 : dist;
    if (score > bestDist) {
      bestDist = score;
      best = { x: cx, y: cy };
    }
  }

  return best || {
    x: clamp(vw * 0.5, minX, maxX),
    y: clamp(vh * 0.45, minY, maxY),
  };
}
