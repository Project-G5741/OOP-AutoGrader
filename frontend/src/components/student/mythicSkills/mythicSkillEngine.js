import { SKILL_LOOKUP } from './mythicSkillsConfig';
import {
  clamp,
  clamp01,
  createRng,
  cubicBezier,
  easeOutCubic,
  pickRandomViewportTarget,
  randRange,
} from './mythicSkillMath';
/* ============================================================================
 * Instance Creation
 * ========================================================================== */

export function createSkillInstance(skillId, opts = {}) {
  const meta = SKILL_LOOKUP[skillId] || SKILL_LOOKUP.van_kiem;
  const vw = Math.max(320, Number(opts.viewW) || 1280);
  const vh = Math.max(320, Number(opts.viewH) || 720);
  const ox = clamp(Number(opts.originX) || vw * 0.35, 90, vw - 90);
  const oy = clamp(Number(opts.originY) || vh * 0.45, 110, vh - 110);
  const reducedMotion = Boolean(opts.reducedMotion);
  const rng = createRng(opts.seed);

  const hasExplicitTarget = Number.isFinite(opts.targetX) && Number.isFinite(opts.targetY);
  const picked = hasExplicitTarget
    ? { x: Number(opts.targetX), y: Number(opts.targetY) }
    : pickRandomViewportTarget(ox, oy, vw, vh, rng);
  const tx = clamp(picked.x, 120, Math.max(160, vw - 120));
  const ty = clamp(picked.y, 120, Math.max(150, vh - 130));

  const inst = {
    skillId: meta.id,
    elapsed: 0,
    duration: meta.duration,
    ox,
    oy,
    tx,
    ty,
    viewW: vw,
    viewH: vh,
    shakeX: 0,
    shakeY: 0,
    reducedMotion,
    choresTriggered: false,
    cleaveDashStarted: false,
  };

  if (meta.id === 'van_kiem') {
    const clusters = [{ x: tx, y: ty }];
    if (rng() < 0.5) {
      clusters.push(pickRandomViewportTarget(tx, ty, vw, vh, rng));
    }
    inst.clusters = clusters;
    inst.haloTilt = randRange(rng, -0.4, 0.4);
    inst.haloScale = randRange(rng, 0.86, 1.16);
    inst.finisherTilt = randRange(rng, -0.22, 0.22);
    inst.swords = Array.from({ length: 36 }, (_, i) => {
      const ring = i < 16 ? 0 : 1;
      const idxInRing = ring === 0 ? i : i - 16;
      const ringTotal = ring === 0 ? 16 : 20;
      const haloAng =
        -Math.PI * 0.92 +
        (idxInRing / (ringTotal - 1)) * Math.PI * 1.84 +
        randRange(rng, -0.09, 0.09);
      const haloR = (ring === 0 ? 78 : 112) * inst.haloScale + randRange(rng, -8, 10);
      const targetCluster = clusters[i % clusters.length];
      const spreadX = randRange(rng, -115, 115);
      const spreadY = randRange(rng, -65, 65);
      const arcBias = randRange(rng, -160, 160);
      return {
        i,
        haloAng,
        haloR,
        launchAt: 0.62 + i * 0.042,
        flightDur: randRange(rng, 0.32, 0.5),
        endX: clamp(targetCluster.x + spreadX, 90, vw - 90),
        endY: clamp(targetCluster.y + spreadY, 120, vh - 100),
        arcBias,
        x: ox,
        y: oy,
        ang: 0,
        trail: [],
        impactTriggered: false,
      };
    });
    inst.impacts = [];
  } else if (meta.id === 'nhat_kiem') {
    inst.slashCx = hasExplicitTarget ? tx : randRange(rng, vw * 0.22, vw * 0.78);
    inst.slashCy = hasExplicitTarget ? ty : randRange(rng, vh * 0.22, vh * 0.72);
    inst.slashAngle = randRange(rng, -Math.PI * 0.85, Math.PI * 0.85);
    inst.curveDrop = (rng() < 0.5 ? -1 : 1) * randRange(rng, 45, 92);
    inst.qiLines = Array.from({ length: 28 }, (_, i) => ({
      ang: (Math.PI * 2 * i) / 28 + randRange(rng, -0.14, 0.14),
      dist: randRange(rng, 165, 360),
      len: randRange(rng, 26, 62),
      gold: i % 2 === 0,
    }));
    inst.cracks = Array.from({ length: 14 }, (_, i) => {
      const frac = 0.08 + (i / 13) * 0.84;
      const side = rng() < 0.5 ? 1 : -1;
      const segs = Array.from({ length: 4 }, (__, k) => ({
        along: (k + 1) * randRange(rng, 22, 52),
        perp: side * ((k + 1) * 16 + randRange(rng, -10, 20)),
      }));
      return { frac, side, segs };
    });
    inst.shards = Array.from({ length: 48 }, (_, i) => ({
      frac: rng(),
      vx: randRange(rng, -125, 125),
      vy: randRange(rng, -125, 125),
      rot: rng() * Math.PI * 2,
      vRot: randRange(rng, -4.5, 4.5),
      sz: randRange(rng, 4, 13),
      gold: i % 3 !== 0,
    }));
  } else if (meta.id === 'mua_ten_lua') {
    inst.lockTargets = [
      { x: tx, y: ty },
      pickRandomViewportTarget(tx, ty, vw, vh, rng),
      pickRandomViewportTarget(ox, oy, vw, vh, rng),
    ];
    inst.missiles = Array.from({ length: 28 }, (_, i) => {
      const tgt = inst.lockTargets[i % inst.lockTargets.length];
      const side = i % 2 === 0 ? -1 : 1;
      const arcH = randRange(rng, 110, 290);
      const sideSpread = side * randRange(rng, 85, 260);
      return {
        launchAt: 0.22 + i * 0.055,
        flightDur: randRange(rng, 0.5, 0.72),
        c1x: ox + sideSpread * 0.55,
        c1y: oy - arcH,
        c2x: tgt.x + sideSpread,
        c2y: tgt.y - arcH * 0.45,
        endX: clamp(tgt.x + randRange(rng, -85, 85), 90, vw - 90),
        endY: clamp(tgt.y + randRange(rng, -65, 65), 120, vh - 100),
        x: ox,
        y: oy,
        ang: 0,
        trail: [],
        detonated: false,
      };
    });
    inst.detonations = [];
  } else if (meta.id === 'phao_quy_dao') {
    inst.satX = clamp(tx + randRange(rng, -240, 240), 120, Math.max(120, vw - 120));
    inst.satY = randRange(rng, 52, 125);
    inst.helicalRings = Array.from({ length: 8 }, (_, i) => ({
      offset: i / 8,
      orange: i % 2 === 0,
    }));
    inst.arcs = Array.from({ length: 12 }, (_, i) => ({
      ang: (Math.PI * 2 * i) / 12 + randRange(rng, -0.15, 0.15),
      seed: i * 17.3 + rng() * 100,
    }));
  } else if (meta.id === 'bach_hoa') {
    inst.swirlSign = rng() < 0.5 ? -1 : 1;
    inst.windRot = randRange(rng, -0.8, 0.8);
    inst.petals = Array.from({ length: 54 }, (_, i) => {
      const palette = ['#f472b6', '#fbcfe8', '#fef08a', '#34d399'];
      return {
        spawnAt: rng() * 0.65,
        orbAng: rng() * Math.PI * 2,
        orbSpeed: inst.swirlSign * randRange(rng, 3.2, 5.8),
        radMin: randRange(rng, 40, 105),
        radMax: randRange(rng, 160, 480),
        driftX: (tx - ox) * randRange(rng, 0.4, 1.3),
        driftY: (ty - oy) * randRange(rng, 0.35, 1.15) + randRange(rng, -110, 110),
        rot: rng() * Math.PI * 2,
        spin: randRange(rng, -4.5, 4.5),
        size: randRange(rng, 6.5, 14),
        color: palette[i % palette.length],
        isStar: i % 5 === 0,
      };
    });
  } else if (meta.id === 'linh_lan_thanh_vuc') {
    inst.baseRot = rng() * Math.PI * 2;
    inst.tiltRad = randRange(rng, -0.22, 0.22);
    inst.lanterns = Array.from({ length: 8 }, (_, i) => ({
      ang: inst.baseRot + (Math.PI * 2 * i) / 8,
      radius: randRange(rng, 126, 152),
      delay: i * 0.06,
    }));
    inst.motes = Array.from({ length: 40 }, (_, i) => ({
      xOff: randRange(rng, -165, 165),
      yOff: randRange(rng, -45, 45),
      speed: randRange(rng, 55, 140),
      size: randRange(rng, 2.8, 7.0),
      gold: i % 3 === 0,
      emerald: i % 3 === 1,
    }));
  } else if (meta.id === 'thoi_khong_ngung_dong') {
    inst.handOffset = rng() * Math.PI * 2;
    inst.gearOrbit = rng() * Math.PI * 2;
    inst.crystals = Array.from({ length: 32 }, (_, i) => ({
      ang: (Math.PI * 2 * i) / 32 + randRange(rng, -0.08, 0.08),
      dist: randRange(rng, 80, 340),
      size: randRange(rng, 5, 12),
      rot: rng() * Math.PI,
      purple: i % 2 === 0,
    }));
  } else if (meta.id === 'thien_ha_tinh_vuc') {
    inst.ringTilts = [
      randRange(rng, -0.85, 0.85),
      randRange(rng, -0.85, 0.85),
      randRange(rng, -0.85, 0.85),
    ];
    inst.stars = Array.from({ length: 44 }, (_, i) => ({
      ang: (Math.PI * 2 * i) / 44 + randRange(rng, -0.18, 0.18),
      startDist: randRange(rng, 160, 400),
      speed: randRange(rng, 2.2, 4.0),
      size: randRange(rng, 3.4, 8.0),
      burstAng: rng() * Math.PI * 2,
      burstSpd: randRange(rng, 140, 360),
      tint: i % 3 === 0 ? '#c084fc' : i % 3 === 1 ? '#fbbf24' : '#38bdf8',
    }));
  }

  return inst;
}

/* ============================================================================
 * Per-Frame Simulation Step
 * ========================================================================== */

export function stepSkillInstance(inst, dt, pet, viewW, viewH) {
  if (!inst) return false;
  const safeDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
  inst.elapsed += safeDt;
  const vw = Math.max(320, Number(viewW) || inst.viewW || 1280);
  const vh = Math.max(320, Number(viewH) || inst.viewH || 720);
  inst.viewW = vw;
  inst.viewH = vh;

  const t = inst.elapsed;
  const meta = SKILL_LOOKUP[inst.skillId];

  // Trigger mascot cast expression once at launch
  if (pet && !inst.choresTriggered) {
    inst.choresTriggered = true;
    pet.reactIdx = meta?.reactCell ?? 8;
    pet.reactTimer = Math.min(1.4, inst.duration * 0.5);
  }

  let shakeAmp = 0;

  if (inst.skillId === 'van_kiem') {
    const px = pet ? pet.x : inst.ox;
    const py = pet ? pet.y : inst.oy;

    for (const sw of inst.swords) {
      if (t < sw.launchAt) {
        const appear = clamp01((t - sw.i * 0.016) / 0.24);
        const hx = px + Math.cos(sw.haloAng) * sw.haloR * easeOutCubic(appear);
        const hy = py - 14 + Math.sin(sw.haloAng) * (sw.haloR * 0.65) * easeOutCubic(appear);
        sw.x = hx;
        sw.y = hy;
        sw.ang = Math.atan2(sw.endY - hy, sw.endX - hx);
      } else {
        const u = clamp01((t - sw.launchAt) / sw.flightDur);
        const sx = px + Math.cos(sw.haloAng) * sw.haloR;
        const sy = py - 14 + Math.sin(sw.haloAng) * (sw.haloR * 0.65);
        const mx = (sx + sw.endX) * 0.5;
        const my = (sy + sw.endY) * 0.5 + sw.arcBias;
        const inv = 1 - u;
        const nx = inv * inv * sx + 2 * inv * u * mx + u * u * sw.endX;
        const ny = inv * inv * sy + 2 * inv * u * my + u * u * sw.endY;
        if (u < 1) {
          sw.ang = Math.atan2(ny - sw.y, nx - sw.x) || sw.ang;
          sw.x = nx;
          sw.y = ny;
          sw.trail.push({ x: nx, y: ny });
          if (sw.trail.length > 10) sw.trail.shift();
        } else {
          sw.x = sw.endX;
          sw.y = sw.endY;
          if (!sw.impactTriggered) {
            sw.impactTriggered = true;
            inst.impacts.push({ x: sw.endX, y: sw.endY, at: t });
          }
        }
      }
    }

    if (t >= 2.25 && t <= 2.65) {
      shakeAmp = (1 - (t - 2.25) / 0.4) * 5.2;
    } else if (t >= 0.7 && t <= 2.15) {
      shakeAmp = 1.6;
    }
  } else if (inst.skillId === 'nhat_kiem') {
    // Gentle dash glide along slash axis during 0.72..1.15s
    if (pet && t >= 0.72 && t <= 1.15) {
      if (!inst.cleaveDashStarted) {
        inst.cleaveDashStarted = true;
        pet.dashTimer = 0.45;
      }
      const dashTargetX = clamp(inst.slashCx + Math.cos(inst.slashAngle) * 110, 120, vw - 120);
      const dashTargetY = clamp(inst.slashCy + Math.sin(inst.slashAngle) * 85, 135, vh - 135);
      const lerpFactor = 1 - Math.exp(-8 * safeDt);
      pet.x += (dashTargetX - pet.x) * lerpFactor;
      pet.y += (dashTargetY - pet.y) * lerpFactor;
    }
    if (t >= 0.72 && t <= 1.25) {
      shakeAmp = (1 - (t - 0.72) / 0.53) * 6.5;
    }
  } else if (inst.skillId === 'mua_ten_lua') {
    const px = pet ? pet.x : inst.ox;
    const py = pet ? pet.y - 10 : inst.oy - 10;

    for (const ms of inst.missiles) {
      if (t < ms.launchAt) {
        ms.x = px;
        ms.y = py;
      } else {
        const u = clamp01((t - ms.launchAt) / ms.flightDur);
        const nx = cubicBezier(px, ms.c1x, ms.c2x, ms.endX, u);
        const ny = cubicBezier(py, ms.c1y, ms.c2y, ms.endY, u);
        if (u < 1) {
          ms.ang = Math.atan2(ny - ms.y, nx - ms.x) || ms.ang;
          ms.x = nx;
          ms.y = ny;
          ms.trail.push({ x: nx, y: ny });
          if (ms.trail.length > 12) ms.trail.shift();
        } else if (!ms.detonated) {
          ms.detonated = true;
          inst.detonations.push({ x: ms.endX, y: ms.endY, at: t });
        }
      }
    }

    if (t >= 2.05 && t <= 2.55) {
      shakeAmp = (1 - (t - 2.05) / 0.5) * 4.8;
    } else if (t >= 0.85 && t <= 2.0) {
      shakeAmp = 1.8;
    }
  } else if (inst.skillId === 'phao_quy_dao') {
    if (t >= 0.68 && t <= 1.85) {
      shakeAmp = 4.2 * clamp01((1.85 - t) / 0.5 + 0.35);
    }
  } else if (inst.skillId === 'linh_lan_thanh_vuc') {
    if (t >= 1.55 && t <= 1.95) {
      shakeAmp = (1 - (t - 1.55) / 0.4) * 2.2;
    }
  } else if (inst.skillId === 'thoi_khong_ngung_dong') {
    if (t >= 1.05 && t <= 1.35) {
      shakeAmp = (1 - (t - 1.05) / 0.3) * 3.5;
    } else if (t >= 2.15 && t <= 2.45) {
      shakeAmp = (1 - (t - 2.15) / 0.3) * 4.5;
    }
  } else if (inst.skillId === 'thien_ha_tinh_vuc') {
    if (t >= 1.65 && t <= 2.25) {
      shakeAmp = (1 - (t - 1.65) / 0.6) * 6.0;
    }
  }

  if (inst.reducedMotion || shakeAmp <= 0.05) {
    inst.shakeX = 0;
    inst.shakeY = 0;
  } else {
    inst.shakeX = clamp(Math.sin(t * 68) * shakeAmp, -7, 7);
    inst.shakeY = clamp(Math.cos(t * 83) * shakeAmp, -7, 7);
  }

  return inst.elapsed < inst.duration;
}

export { drawSkillInstance } from './mythicSkillDraw';
