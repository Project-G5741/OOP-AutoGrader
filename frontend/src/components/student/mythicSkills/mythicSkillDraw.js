import {
  clamp,
  clamp01,
  easeInOutQuad,
  easeOutCubic,
  hash01,
} from './mythicSkillMath';
import {
  drawBlossomPetal,
  drawFormationRing3D,
  drawFourPointStar,
  drawGearWheel,
  drawPolygonRing,
  drawSpiritSword,
  drawTaperedTrail,
} from './mythicSkillPrimitives';

/* ============================================================================
 * Per-Skill Back / Front Renderers
 * ========================================================================== */

function drawVanKiem(ctx, inst, pass, pet) {
  const t = inst.elapsed;
  const px = pet ? pet.x : inst.ox;
  const py = pet ? pet.y : inst.oy;
  const { tx, ty, duration } = inst;
  const fadeOut = clamp01((duration - t) / 0.45);
  const haloTilt = inst.haloTilt || 0;
  const finisherTilt = inst.finisherTilt || 0;

  if (pass === 'back') {
    const formOpen = easeOutCubic(clamp01(t / 0.45));
    const formAlpha = formOpen * clamp01((2.5 - t) / 0.5);
    if (formAlpha > 0.01) {
      drawFormationRing3D(ctx, px, py - 12, 138 * formOpen, 138 * formOpen, haloTilt, t * 1.4, 8, '#fbbf24', '#a855f7', formAlpha * 0.85);
      drawFormationRing3D(ctx, px, py - 12, 92 * formOpen, 92 * formOpen, haloTilt, -t * 2.1, 6, '#f59e0b', '#c084fc', formAlpha * 0.65);
    }

    const sealAlpha = clamp01(t / 0.4) * fadeOut;
    if (sealAlpha > 0.01) {
      const seals = inst.clusters || [{ x: tx, y: ty }];
      for (const cl of seals) {
        drawFormationRing3D(ctx, cl.x, cl.y + 28, 128, 42, 0, -t * 1.2, 8, '#a855f7', '#fbbf24', sealAlpha * 0.78);
      }
    }
    return;
  }

  // Front pass: flying spirit swords + trails + impacts
  for (const sw of inst.swords) {
    if (t < sw.i * 0.016) continue;
    const appear = clamp01((t - sw.i * 0.016) / 0.2);
    const flightDone = sw.impactTriggered ? clamp01((t - (sw.launchAt + sw.flightDur)) / 0.85) : 0;
    const swAlpha = appear * (1 - flightDone) * fadeOut;
    if (swAlpha <= 0.01) continue;

    if (t >= sw.launchAt && !sw.impactTriggered) {
      drawTaperedTrail(ctx, sw.trail, 8, sw.i % 2 ? '#a855f7' : '#fbbf24', '#ffffff', swAlpha * 0.85);
    }
    drawSpiritSword(
      ctx,
      sw.x,
      sw.y,
      sw.ang,
      0.88 + (sw.i % 3) * 0.1,
      sw.i % 2 === 0 ? '#fbbf24' : '#f59e0b',
      '#a855f7',
      '#fef08a',
      swAlpha,
    );
  }

  for (const imp of inst.impacts) {
    const age = t - imp.at;
    if (age < 0 || age > 0.55) continue;
    const u = age / 0.55;
    const rad = 14 + easeOutCubic(u) * 44;
    const a = (1 - u) * fadeOut;
    ctx.save();
    ctx.translate(imp.x, imp.y + 8);
    ctx.scale(1, 0.36);
    ctx.globalAlpha = a * 0.82;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawFourPointStar(ctx, imp.x, imp.y, (1 - u) * 16 + 4, '#ffffff', a);
  }

  // Sovereign Heaven Sword finisher (2.15..3.20s)
  if (t >= 2.1) {
    const dropU = clamp01((t - 2.1) / 0.26);
    const localY = -340 + easeOutCubic(dropU) * 340;
    const finAlpha = clamp01((t - 2.1) / 0.12) * fadeOut;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(finisherTilt);
    if (dropU < 1) {
      ctx.globalAlpha = finAlpha * 0.45;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-10, localY - 180, 20, 180);
      ctx.globalAlpha = finAlpha * 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, localY - 160, 6, 160);
    }
    drawSpiritSword(ctx, 0, localY - 24, Math.PI * 0.5, 3.2, '#fde047', '#a855f7', '#fbbf24', finAlpha);
    ctx.restore();

    if (t >= 2.34) {
      const waveAge = t - 2.34;
      for (let w = 0; w < 3; w += 1) {
        const wu = clamp01((waveAge - w * 0.1) / 0.65);
        if (wu <= 0 || wu >= 1) continue;
        const r = 34 + easeOutCubic(wu) * (175 + w * 45);
        drawFormationRing3D(
          ctx,
          tx,
          ty + 26,
          r,
          r * 0.34,
          0,
          t * (w % 2 === 0 ? 1.5 : -1.5),
          8,
          w === 0 ? '#ffffff' : '#fbbf24',
          '#a855f7',
          (1 - wu) * fadeOut,
        );
      }
      if (waveAge < 0.7) {
        const blastU = waveAge / 0.7;
        for (let k = 0; k < 20; k += 1) {
          const ka = (Math.PI * 2 * k) / 20;
          const dist = 25 + easeOutCubic(blastU) * (90 + (k % 3) * 45);
          drawFourPointStar(
            ctx,
            tx + Math.cos(ka) * dist,
            ty + Math.sin(ka) * dist * 0.55,
            (1 - blastU) * 14 + 3,
            k % 2 === 0 ? '#fbbf24' : '#c084fc',
            (1 - blastU) * fadeOut,
          );
        }
      }
    }
  }
}

function drawNhatKiem(ctx, inst, pass, pet, viewW, viewH) {
  const t = inst.elapsed;
  const px = pet ? pet.x : inst.ox;
  const py = pet ? pet.y : inst.oy;
  const cx = inst.slashCx;
  const cy = inst.slashCy;
  const span = Math.hypot(viewW, viewH) * 0.95;
  const fadeOut = clamp01((inst.duration - t) / 0.45);

  if (pass === 'back') {
    if (!inst.reducedMotion) {
      const dim = t < 0.72
        ? clamp01(t / 0.4) * 0.24
        : t < 1.55
        ? 0.24
        : 0.24 * clamp01((2.3 - t) / 0.75);
      if (dim > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(2, 6, 23, ${dim.toFixed(3)})`;
        ctx.fillRect(-12, -12, viewW + 24, viewH + 24);
        ctx.restore();
      }
    }

    // Charge phase (0.0..0.74s): inward converging qi threads
    if (t < 0.78) {
      const u = clamp01(t / 0.72);
      const easeU = easeInOutQuad(u);
      const qiAlpha = clamp01((0.78 - t) / 0.14);
      ctx.save();
      for (const q of inst.qiLines) {
        const dNow = q.dist * (1 - easeU);
        const x1 = px + Math.cos(q.ang) * (dNow + q.len);
        const y1 = py + Math.sin(q.ang) * (dNow + q.len);
        const x2 = px + Math.cos(q.ang) * dNow;
        const y2 = py + Math.sin(q.ang) * dNow;
        ctx.globalAlpha = qiAlpha * 0.75;
        ctx.strokeStyle = q.gold ? '#fbbf24' : '#a855f7';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
      drawFormationRing3D(ctx, px, py, 95 * (1 - easeU * 0.65), 95 * (1 - easeU * 0.65), 0, t * 4, 8, '#fbbf24', '#a855f7', qiAlpha * 0.85);
    }
    return;
  }

  // Front pass: glint + corner-to-corner dimension slash + fracture shards
  if (t >= 0.45 && t < 0.76) {
    const glU = clamp01((t - 0.45) / 0.25);
    drawFourPointStar(ctx, px, py - 8, 22 + glU * 26, '#ffffff', 0.95);
    drawFourPointStar(ctx, px, py - 8, 36 + glU * 34, '#fbbf24', 0.55);
  }

  if (t >= 0.72 && t <= 1.65) {
    const slashU = clamp01((t - 0.72) / 0.18);
    const slashOut = t > 1.05 ? clamp01((1.65 - t) / 0.6) : 1;
    const curSpan = span * easeOutCubic(slashU);
    const curveDrop = inst.curveDrop || 75;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(inst.slashAngle);

    // Outer violet slash crescent polygon
    ctx.globalAlpha = slashOut * 0.72;
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.moveTo(-curSpan, 0);
    ctx.quadraticCurveTo(0, curveDrop - 42 * slashOut, curSpan, 0);
    ctx.quadraticCurveTo(0, curveDrop + 42 * slashOut, -curSpan, 0);
    ctx.closePath();
    ctx.fill();

    // Mid gold crescent
    ctx.globalAlpha = slashOut * 0.9;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-curSpan * 0.96, 0);
    ctx.quadraticCurveTo(0, curveDrop - 22 * slashOut, curSpan * 0.96, 0);
    ctx.quadraticCurveTo(0, curveDrop + 22 * slashOut, -curSpan * 0.96, 0);
    ctx.closePath();
    ctx.fill();

    // Pure white razor core
    ctx.globalAlpha = slashOut;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-curSpan * 0.92, 0);
    ctx.quadraticCurveTo(0, curveDrop - 8 * slashOut, curSpan * 0.92, 0);
    ctx.quadraticCurveTo(0, curveDrop + 8 * slashOut, -curSpan * 0.92, 0);
    ctx.closePath();
    ctx.fill();

    // Spatial fracture void-lightning cracks
    ctx.globalAlpha = slashOut * 0.85;
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.0;
    for (const c of inst.cracks) {
      if (c.frac > slashU) continue;
      const sx = -span + c.frac * span * 2;
      const sy = curveDrop * 0.5 * (1 - (c.frac * 2 - 1) ** 2);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      for (const seg of c.segs) {
        ctx.lineTo(sx + seg.along, sy + seg.perp);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating dimension shards after cleave (1.15..2.80s)
  if (t >= 1.15) {
    const shAge = t - 1.15;
    const cosA = Math.cos(inst.slashAngle);
    const sinA = Math.sin(inst.slashAngle);
    for (const sh of inst.shards) {
      const localX = -span * 0.85 + sh.frac * span * 1.7;
      const sx = cx + localX * cosA + sh.vx * shAge * 0.65;
      const sy = cy + localX * sinA + sh.vy * shAge * 0.65;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sh.rot + sh.vRot * shAge);
      ctx.globalAlpha = fadeOut * 0.85;
      ctx.fillStyle = sh.gold ? '#fbbf24' : '#c084fc';
      ctx.beginPath();
      ctx.moveTo(0, -sh.sz);
      ctx.lineTo(sh.sz * 0.42, 0);
      ctx.lineTo(0, sh.sz);
      ctx.lineTo(-sh.sz * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawMuaTenLua(ctx, inst, pass) {
  const t = inst.elapsed;
  const { tx, ty, duration } = inst;
  const targets = inst.lockTargets || [{ x: tx, y: ty }];
  const fadeOut = clamp01((duration - t) / 0.45);

  if (pass === 'back') {
    const lockAlpha = clamp01(t / 0.25) * fadeOut;
    if (lockAlpha <= 0.01) return;

    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let k = 0; k < targets.length; k += 1) {
      const tgt = targets[k];
      const scale = k === 0 ? 1 : 0.78;
      drawPolygonRing(ctx, tgt.x, tgt.y, 94 * scale, 6, t * 1.1 + k, '#22d3ee', 2.2, lockAlpha * 0.78);
      drawPolygonRing(ctx, tgt.x, tgt.y, 64 * scale, 6, -t * 1.7 + k, '#fb923c', 2.0, lockAlpha * 0.85);
      drawPolygonRing(ctx, tgt.x, tgt.y, 32 * scale, 6, t * 2.5 + k, '#ffffff', 1.6, lockAlpha * 0.7);

      ctx.save();
      ctx.globalAlpha = lockAlpha * 0.9;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      const b = 108 * scale;
      const leg = 18 * scale;
      for (const [cxS, cyS] of corners) {
        const bx = tgt.x + cxS * b;
        const by = tgt.y + cyS * b;
        ctx.beginPath();
        ctx.moveTo(bx - cxS * leg, by);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx, by - cyS * leg);
        ctx.stroke();
      }
      ctx.restore();
    }
    return;
  }

  for (const ms of inst.missiles) {
    if (t < ms.launchAt || ms.detonated) continue;
    drawTaperedTrail(ctx, ms.trail, 7, '#22d3ee', '#ffffff', 0.9 * fadeOut);

    ctx.save();
    ctx.translate(ms.x, ms.y);
    ctx.rotate(ms.ang);
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-4, -3.6);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-4, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-13, -3);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-13, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const det of inst.detonations) {
    const age = t - det.at;
    if (age < 0 || age > 0.55) continue;
    const u = age / 0.55;
    const rad = 14 + easeOutCubic(u) * 56;
    const a = (1 - u) * fadeOut;
    drawPolygonRing(ctx, det.x, det.y, rad, 6, det.at * 2 + u, '#fb923c', 2.6, a * 0.9, a * 0.16);
    drawPolygonRing(ctx, det.x, det.y, rad * 0.65, 6, -u, '#22d3ee', 2.0, a * 0.85);
    drawFourPointStar(ctx, det.x, det.y, (1 - u) * 18 + 3, '#ffffff', a);
  }

  // Final EMP Hex Pulse across all locked zones
  if (t >= 2.05) {
    for (let k = 0; k < targets.length; k += 1) {
      const tgt = targets[k];
      const u = clamp01((t - (2.05 + k * 0.12)) / 0.7);
      if (u <= 0 || u >= 1) continue;
      const r = 36 + easeOutCubic(u) * (k === 0 ? 210 : 155);
      drawPolygonRing(ctx, tgt.x, tgt.y, r, 6, t * 0.8 + k, '#22d3ee', 3.4, (1 - u) * fadeOut, (1 - u) * 0.08);
      drawPolygonRing(ctx, tgt.x, tgt.y, r * 0.75, 6, -t * 0.8 + k, '#fb923c', 2.4, (1 - u) * fadeOut);
    }
  }
}

function drawPhaoQuyDao(ctx, inst, pass, pet) {
  const t = inst.elapsed;
  const px = pet ? pet.x : inst.ox;
  const py = pet ? pet.y : inst.oy;
  const { tx, ty, duration } = inst;
  const satX = Number.isFinite(inst.satX) ? inst.satX : tx;
  const satY = Number.isFinite(inst.satY) ? inst.satY : 74;
  const dx = tx - satX;
  const dy = ty - satY;
  const beamLen = Math.max(40, Math.hypot(dx, dy));
  const beamAng = Math.atan2(dy, dx);
  const satTilt = clamp(Math.atan2(dx, Math.max(40, dy)) * 0.28, -0.35, 0.35);
  const fadeOut = clamp01((duration - t) / 0.45);

  if (pass === 'back') {
    const satAlpha = clamp01(t / 0.35) * fadeOut;
    if (satAlpha > 0.01) {
      drawFormationRing3D(ctx, satX, satY, 108, 34, satTilt, t * 1.8, 6, '#22d3ee', '#fb923c', satAlpha * 0.88);
      drawFormationRing3D(ctx, satX, satY, 64, 20, satTilt, -t * 2.5, 6, '#ffffff', '#22d3ee', satAlpha * 0.75);
      // Chest reactor charge ring around mascot
      if (t < 1.9) {
        drawPolygonRing(ctx, px, py - 8, 52 + Math.sin(t * 14) * 6, 6, t * 2.2, '#22d3ee', 2.4, satAlpha * 0.82);
      }
    }
    return;
  }

  // Telegraph laser sight (0.0..0.68s)
  if (t < 0.72) {
    const sigA = clamp01(t / 0.2) * (1 - clamp01((t - 0.65) / 0.07));
    ctx.save();
    ctx.globalAlpha = sigA * 0.78;
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.0;
    ctx.setLineDash?.([8, 6]);
    ctx.beginPath();
    ctx.moveTo(satX, satY);
    ctx.lineTo(tx, ty);
    ctx.moveTo(px, py - 10);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash?.([]);
    ctx.restore();
  }

  // Angled Orbital Ion Pillar + Railgun Lance (0.68..2.05s)
  if (t >= 0.65 && t <= 2.15) {
    const onU = clamp01((t - 0.65) / 0.14);
    const offU = t > 1.75 ? clamp01((2.15 - t) / 0.4) : 1;
    const beamS = easeOutCubic(onU) * offU;

    ctx.save();
    ctx.translate(satX, satY);
    ctx.rotate(beamAng);
    // Outer pillar
    ctx.globalAlpha = beamS * 0.36;
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(0, -46 * beamS, beamLen, 92 * beamS);
    // Mid pillar
    ctx.globalAlpha = beamS * 0.78;
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, -26 * beamS, beamLen, 52 * beamS);
    // White core
    ctx.globalAlpha = beamS * 0.96;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -10 * beamS, beamLen, 20 * beamS);
    ctx.restore();

    ctx.save();
    // Angled lance from Chien Than chest to target
    ctx.lineCap = 'round';
    ctx.globalAlpha = beamS * 0.45;
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 24 * beamS;
    ctx.beginPath();
    ctx.moveTo(px, py - 10);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.globalAlpha = beamS * 0.92;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7 * beamS;
    ctx.beginPath();
    ctx.moveTo(px, py - 10);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.restore();

    // 8 descending helical plasma rings along the angled orbital beam
    for (const hr of inst.helicalRings) {
      const p = (t * 1.45 + hr.offset) % 1;
      const rx = satX + dx * p;
      const ry = satY + dy * p;
      drawFormationRing3D(
        ctx,
        rx,
        ry,
        62 * beamS,
        18 * beamS,
        beamAng - Math.PI * 0.5,
        t * 3,
        6,
        hr.orange ? '#fb923c' : '#22d3ee',
        '#ffffff',
        beamS * 0.85,
      );
    }

    drawFormationRing3D(ctx, tx, ty + 16, 130 * beamS, 42 * beamS, 0, -t * 3, 6, '#fb923c', '#22d3ee', beamS * 0.92);
  }

  // Discharge electric arcs (1.75..2.80s)
  if (t >= 1.75) {
    const disU = clamp01((t - 1.75) / 1.0);
    const disA = (1 - disU) * fadeOut;
    ctx.save();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = disA * 0.9;
    for (const arc of inst.arcs) {
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      for (let s = 1; s <= 4; s += 1) {
        const len = s * (32 + disU * 34);
        const jitter = (hash01(arc.seed + s + Math.floor(t * 18)) - 0.5) * 28;
        ctx.lineTo(tx + Math.cos(arc.ang) * len + jitter, ty + Math.sin(arc.ang) * len + jitter);
      }
      ctx.stroke();
    }
    ctx.restore();
    drawPolygonRing(ctx, tx, ty, 36 + easeOutCubic(disU) * 160, 6, t * 2, '#fb923c', 2.8, disA);
  }
}

function drawBachHoa(ctx, inst, pass, pet) {
  const t = inst.elapsed;
  const px = pet ? pet.x : inst.ox;
  const py = pet ? pet.y : inst.oy;
  const { duration } = inst;
  const fadeOut = clamp01((duration - t) / 0.5);
  const fadeIn = clamp01(t / 0.35);

  if (pass === 'back') {
    const ribAlpha = fadeIn * fadeOut * 0.72;
    if (ribAlpha <= 0.01) return;

    const swirlSign = inst.swirlSign || 1;
    const windRot = inst.windRot || 0;
    for (let r = 0; r < 2; r += 1) {
      const pts = [];
      const phase = r * Math.PI + t * 2.8 * swirlSign;
      for (let s = 0; s <= 22; s += 1) {
        const u = s / 22;
        const rad = 42 + u * 210;
        const ang = windRot + phase + u * Math.PI * 2.2 * swirlSign;
        pts.push({
          x: px + (inst.tx - px) * u * 0.65 + Math.cos(ang) * rad,
          y: py + (inst.ty - py) * u * 0.45 + Math.sin(ang) * (rad * 0.46),
        });
      }
      drawTaperedTrail(ctx, pts, 14, r === 0 ? '#34d399' : '#f472b6', '#ffffff', ribAlpha);
    }
    return;
  }

  for (const pt of inst.petals) {
    if (t < pt.spawnAt) continue;
    const localT = t - pt.spawnAt;
    const lifeU = clamp01(localT / (duration - pt.spawnAt));
    const r = pt.radMin + (pt.radMax - pt.radMin) * easeOutCubic(lifeU);
    const ang = pt.orbAng + localT * pt.orbSpeed;
    const x = px + pt.driftX * lifeU + Math.cos(ang) * r;
    const y = py + pt.driftY * lifeU + Math.sin(ang) * (r * 0.52);
    const alpha = clamp01(localT / 0.25) * fadeOut;

    if (pt.isStar) {
      drawFourPointStar(ctx, x, y, pt.size * 0.8, '#fef08a', alpha * 0.9);
    } else {
      drawBlossomPetal(ctx, x, y, pt.rot + localT * pt.spin, pt.size, pt.color, '#ffffff', alpha * 0.94);
    }
  }
}

function drawLinhLanThanhVuc(ctx, inst, pass) {
  const t = inst.elapsed;
  const { tx, ty, duration } = inst;
  const fadeOut = clamp01((duration - t) / 0.5);
  const openU = easeOutCubic(clamp01(t / 0.55));

  if (pass === 'back') {
    const a = openU * fadeOut;
    if (a <= 0.01) return;

    const tiltRad = inst.tiltRad || 0;
    const baseRot = inst.baseRot || 0;
    drawFormationRing3D(ctx, tx, ty + 24, 156 * openU, 54 * openU, tiltRad, baseRot + t * 0.9, 12, '#34d399', '#f472b6', a * 0.88);
    drawFormationRing3D(ctx, tx, ty + 24, 108 * openU, 38 * openU, tiltRad, baseRot - t * 1.4, 8, '#fbbf24', '#34d399', a * 0.78);

    // Blooming 12-petal sacred lotus geometry at ground center
    ctx.save();
    ctx.translate(tx, ty + 24);
    ctx.rotate(tiltRad);
    ctx.scale(1, 0.36);
    ctx.rotate(baseRot + t * 0.55);
    for (let p = 0; p < 12; p += 1) {
      const ang = (Math.PI * 2 * p) / 12;
      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = a * 0.42;
      ctx.fillStyle = p % 2 === 0 ? '#34d399' : '#f472b6';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(32 * openU, -28 * openU, 118 * openU, 0);
      ctx.quadraticCurveTo(32 * openU, 28 * openU, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Front pass: 8 descending luminous lily-bell lanterns + 40 rising starlight motes
  for (const lt of inst.lanterns) {
    const dropU = easeOutCubic(clamp01((t - lt.delay) / 0.65));
    const lx = tx + Math.cos(lt.ang + t * 0.35) * lt.radius;
    const ly = ty - 220 + dropU * 205 + Math.sin(t * 3 + lt.ang) * 7;
    const la = clamp01((t - lt.delay) / 0.25) * fadeOut;
    if (la <= 0.01) continue;

    ctx.save();
    ctx.translate(lx, ly);
    // Bell-flower aura
    ctx.globalAlpha = la * 0.32;
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    // Bell cap
    ctx.globalAlpha = la * 0.95;
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.bezierCurveTo(13, -10, 14, 4, 11, 10);
    ctx.lineTo(4, 7);
    ctx.lineTo(0, 12);
    ctx.lineTo(-4, 7);
    ctx.lineTo(-11, 10);
    ctx.bezierCurveTo(-14, 4, -13, -10, 0, -13);
    ctx.closePath();
    ctx.fill();
    // Golden stamen core
    drawFourPointStar(ctx, 0, 11, 6.5, '#fbbf24', la);
    ctx.restore();
  }

  // Rising starlight motes
  for (const m of inst.motes) {
    const my = ty + 35 - ((t * m.speed) % 210);
    const mx = tx + m.xOff;
    const color = m.gold ? '#fbbf24' : m.emerald ? '#34d399' : '#f472b6';
    drawFourPointStar(ctx, mx, my, m.size, color, fadeOut * 0.82);
  }
}

function drawThoiKhongNgungDong(ctx, inst, pass) {
  const t = inst.elapsed;
  const { tx, ty, duration } = inst;
  const fadeOut = clamp01((duration - t) / 0.45);
  const frozen = t >= 1.05 && t < 2.15;

  // Spin clock quickly before 1.05s, snap-freeze during 1.05..2.15s, resume gently on shatter
  const baseOffset = inst.handOffset || 0;
  const gearOrbit = inst.gearOrbit || 0;
  const clockTime = baseOffset + (t < 1.05 ? t * 4.5 : t < 2.15 ? 1.05 * 4.5 : 1.05 * 4.5 + (t - 2.15) * 1.4);

  if (pass === 'back') {
    const clockAlpha = clamp01(t / 0.35) * fadeOut;
    if (clockAlpha <= 0.01) return;

    const scale = easeOutCubic(clamp01(t / 0.45));
    const r = 112 * scale;
    drawFormationRing3D(ctx, tx, ty, r, r, 0, clockTime * 0.25, 12, '#c084fc', '#fbbf24', clockAlpha * 0.85);
    drawGearWheel(ctx, tx + Math.cos(gearOrbit + 2.4) * r * 0.54, ty + Math.sin(gearOrbit + 2.4) * r * 0.54, 34 * scale, 10, clockTime, '#fbbf24', clockAlpha * 0.65);
    drawGearWheel(ctx, tx + Math.cos(gearOrbit - 0.6) * r * 0.54, ty + Math.sin(gearOrbit - 0.6) * r * 0.54, 28 * scale, 8, -clockTime * 1.3, '#c084fc', clockAlpha * 0.65);
    drawGearWheel(ctx, tx, ty, 44 * scale, 12, clockTime * 0.7, '#e9d5ff', clockAlpha * 0.55);

    // 12 Hour tick marks & frozen/spinning hands
    ctx.save();
    ctx.translate(tx, ty);
    ctx.globalAlpha = clockAlpha * 0.9;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    for (let h = 0; h < 12; h += 1) {
      const ha = (Math.PI * 2 * h) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ha) * (r * 0.74), Math.sin(ha) * (r * 0.74));
      ctx.lineTo(Math.cos(ha) * (r * 0.84), Math.sin(ha) * (r * 0.84));
      ctx.stroke();
    }
    // Minute & Hour hands
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(clockTime * 2.4) * (r * 0.68), Math.sin(clockTime * 2.4) * (r * 0.68));
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(clockTime * 0.35) * (r * 0.45), Math.sin(clockTime * 0.35) * (r * 0.45));
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Time-stop shockwave pulse at 1.05s
  if (t >= 1.02 && t <= 1.65) {
    const u = (t - 1.02) / 0.63;
    drawPolygonRing(ctx, tx, ty, 32 + easeOutCubic(u) * 280, 12, t * 0.4, '#c084fc', 3.4, (1 - u) * fadeOut);
  }

  // Suspended chrono-crystals hanging motionless during freeze then shattering outward
  const shatterT = t > 2.15 ? t - 2.15 : 0;
  for (const cr of inst.crystals) {
    const d = cr.dist + (shatterT > 0 ? easeOutCubic(clamp01(shatterT / 0.75)) * 210 : 0);
    const aNow = frozen ? cr.ang : cr.ang + (t < 1.05 ? t * 0.75 : 1.05 * 0.75);
    const x = tx + Math.cos(aNow) * d;
    const y = ty + Math.sin(aNow) * d * 0.72;
    const alpha = clamp01(t / 0.4) * fadeOut;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(frozen ? cr.rot : cr.rot + t * 1.8);
    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = cr.purple ? '#c084fc' : '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, -cr.size);
    ctx.lineTo(cr.size * 0.55, 0);
    ctx.lineTo(0, cr.size);
    ctx.lineTo(-cr.size * 0.55, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawThienHaTinhVuc(ctx, inst, pass) {
  const t = inst.elapsed;
  const { tx, ty, duration } = inst;
  const fadeOut = clamp01((duration - t) / 0.5);
  const collapseEnd = 1.65;

  if (pass === 'back') {
    const openU = easeOutCubic(clamp01(t / 0.45));
    const a = openU * fadeOut;
    if (a <= 0.01) return;

    // Central celestial singularity core disc (solid concentric circles, zero gradients)
    const coreScale = t < collapseEnd
      ? 0.65 + (t / collapseEnd) * 0.55
      : Math.max(0.15, 1.2 - ((t - collapseEnd) / 0.35) * 0.9);
    ctx.save();
    ctx.globalAlpha = a * 0.65;
    ctx.fillStyle = '#3b0764';
    ctx.beginPath();
    ctx.arc(tx, ty, 38 * coreScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.arc(tx, ty, 24 * coreScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(tx, ty, 28 * coreScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3 Gyroscopic 3D Armillary Rings
    const tilts = inst.ringTilts || [0.28, -0.42, 0.95];
    drawFormationRing3D(ctx, tx, ty, 138 * openU, 46 * openU, tilts[0], t * 1.4, 8, '#c084fc', '#fbbf24', a * 0.86);
    drawFormationRing3D(ctx, tx, ty, 118 * openU, 40 * openU, tilts[1], -t * 1.9, 6, '#fbbf24', '#38bdf8', a * 0.86);
    drawFormationRing3D(ctx, tx, ty, 94 * openU, 32 * openU, tilts[2], t * 2.4, 6, '#38bdf8', '#c084fc', a * 0.78);
    return;
  }

  // Front pass: constellation spiral collapsing into supernova
  if (t < collapseEnd) {
    const u = clamp01(t / collapseEnd);
    const collapseU = easeInOutQuad(u);
    const pts = [];
    for (const st of inst.stars) {
      const dist = Math.max(12, st.startDist * (1 - collapseU * 0.88));
      const ang = st.ang + t * st.speed;
      const sx = tx + Math.cos(ang) * dist;
      const sy = ty + Math.sin(ang) * dist * 0.68;
      pts.push({ x: sx, y: sy, size: st.size, tint: st.tint });
    }

    // Constellation web lines
    ctx.save();
    ctx.globalAlpha = 0.45 * fadeOut;
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const p1 = pts[i];
      const p2 = pts[(i + 3) % pts.length];
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
    ctx.stroke();
    ctx.restore();

    for (const p of pts) {
      drawFourPointStar(ctx, p.x, p.y, p.size, p.tint, fadeOut * 0.95);
    }
  } else {
    const blastT = t - collapseEnd;
    const blastU = clamp01(blastT / 0.9);
    const burstR = easeOutCubic(blastU) * 230;
    drawPolygonRing(ctx, tx, ty, burstR, 12, t * 1.2, '#fbbf24', 3.4, (1 - blastU) * fadeOut, (1 - blastU) * 0.14);
    drawPolygonRing(ctx, tx, ty, burstR * 0.72, 12, -t * 1.5, '#c084fc', 2.6, (1 - blastU) * fadeOut);
    drawFourPointStar(ctx, tx, ty, (1 - blastU) * 62 + 10, '#ffffff', (1 - blastU) * fadeOut);

    for (const st of inst.stars) {
      const d = 14 + easeOutCubic(blastU) * st.burstSpd;
      const sx = tx + Math.cos(st.burstAng) * d;
      const sy = ty + Math.sin(st.burstAng) * d * 0.72;
      drawFourPointStar(ctx, sx, sy, st.size * (1 - blastU * 0.4), st.tint, (1 - blastU) * fadeOut);
    }
  }
}

export function drawSkillInstance(ctx, inst, pass, pet, viewW, viewH) {
  if (!ctx || !inst) return;
  const vw = Math.max(320, Number(viewW) || inst.viewW || 1280);
  const vh = Math.max(320, Number(viewH) || inst.viewH || 720);

  switch (inst.skillId) {
    case 'van_kiem':
      drawVanKiem(ctx, inst, pass, pet);
      break;
    case 'nhat_kiem':
      drawNhatKiem(ctx, inst, pass, pet, vw, vh);
      break;
    case 'mua_ten_lua':
      drawMuaTenLua(ctx, inst, pass);
      break;
    case 'phao_quy_dao':
      drawPhaoQuyDao(ctx, inst, pass, pet, vw, vh);
      break;
    case 'bach_hoa':
      drawBachHoa(ctx, inst, pass, pet);
      break;
    case 'linh_lan_thanh_vuc':
      drawLinhLanThanhVuc(ctx, inst, pass);
      break;
    case 'thoi_khong_ngung_dong':
      drawThoiKhongNgungDong(ctx, inst, pass);
      break;
    case 'thien_ha_tinh_vuc':
      drawThienHaTinhVuc(ctx, inst, pass);
      break;
    default:
      break;
  }
}
