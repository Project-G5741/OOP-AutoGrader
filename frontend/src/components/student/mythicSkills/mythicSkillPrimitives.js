import { clamp01 } from './mythicSkillMath';

/* ============================================================================
 * Crisp Gradient-Free Vector Primitives
 * ========================================================================== */

export function drawFourPointStar(ctx, x, y, r, color, alpha) {
  const a = clamp01(alpha);
  if (a <= 0.01 || r <= 0.2) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const ang = (i * Math.PI) / 4;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPolygonRing(ctx, cx, cy, radius, sides, rotRad, color, lineWidth, alpha, fillAlpha = 0) {
  const a = clamp01(alpha);
  if (a <= 0.01 || radius <= 0.5) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const ang = (Math.PI * 2 * i) / sides;
    const px = Math.cos(ang) * radius;
    const py = Math.sin(ang) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fillAlpha > 0) {
    ctx.globalAlpha = clamp01(fillAlpha);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.globalAlpha = a;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export function drawSpiritSword(ctx, x, y, angle, scale, bladeColor, auraColor, guardColor, alpha) {
  const a = clamp01(alpha);
  if (a <= 0.01 || scale <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Outer qi aura diamond
  ctx.globalAlpha = a * 0.34;
  ctx.fillStyle = auraColor;
  ctx.beginPath();
  ctx.moveTo(40, 0);
  ctx.lineTo(-4, -9.5);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-4, 9.5);
  ctx.closePath();
  ctx.fill();

  // Blade body
  ctx.globalAlpha = a;
  ctx.fillStyle = bladeColor;
  ctx.beginPath();
  ctx.moveTo(35, 0);
  ctx.lineTo(-6, -4.8);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-6, 4.8);
  ctx.closePath();
  ctx.fill();

  // Bright central spine fuller
  ctx.globalAlpha = a * 0.96;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(31, 0);
  ctx.lineTo(-7, 0);
  ctx.stroke();

  // Winged crossguard
  ctx.fillStyle = guardColor;
  ctx.beginPath();
  ctx.moveTo(-5, -10.5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 10.5);
  ctx.lineTo(-9.5, 4);
  ctx.lineTo(-9.5, -4);
  ctx.closePath();
  ctx.fill();

  // Hilt & pommel gem
  ctx.fillStyle = auraColor;
  ctx.fillRect(-19, -1.7, 10.5, 3.4);
  ctx.fillStyle = bladeColor;
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(-22, -3.2);
  ctx.lineTo(-25, 0);
  ctx.lineTo(-22, 3.2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawFormationRing3D(ctx, cx, cy, rx, ry, tiltRad, spinRad, points, primaryColor, secondaryColor, alpha) {
  const a = clamp01(alpha);
  if (a <= 0.01 || rx <= 1 || ry <= 1) return;
  const squashY = ry / rx;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  ctx.scale(1, squashY);

  // Outer aura ring
  ctx.globalAlpha = a * 0.35;
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp double rims
  ctx.globalAlpha = a;
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = a * 0.72;
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // Inscribed star polygon
  ctx.save();
  ctx.rotate(spinRad);
  const step = Math.max(2, Math.floor(points / 2) - 1);
  ctx.globalAlpha = a * 0.85;
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < points; i += 1) {
    const a1 = (Math.PI * 2 * i) / points;
    const a2 = (Math.PI * 2 * ((i + step) % points)) / points;
    ctx.moveTo(Math.cos(a1) * rx * 0.84, Math.sin(a1) * rx * 0.84);
    ctx.lineTo(Math.cos(a2) * rx * 0.84, Math.sin(a2) * rx * 0.84);
  }
  ctx.stroke();

  // Perimeter rune diamonds
  for (let i = 0; i < points; i += 1) {
    const ang = (Math.PI * 2 * i) / points;
    const px = Math.cos(ang) * rx * 0.92;
    const py = Math.sin(ang) * rx * 0.92;
    ctx.fillStyle = i % 2 === 0 ? primaryColor : '#ffffff';
    ctx.globalAlpha = a * 0.9;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(ang) * 4, py + Math.sin(ang) * 4);
    ctx.lineTo(px + Math.cos(ang + Math.PI / 2) * 3, py + Math.sin(ang + Math.PI / 2) * 3);
    ctx.lineTo(px - Math.cos(ang) * 4, py - Math.sin(ang) * 4);
    ctx.lineTo(px - Math.cos(ang + Math.PI / 2) * 3, py - Math.sin(ang + Math.PI / 2) * 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

export function drawTaperedTrail(ctx, pts, maxWidth, outerColor, coreColor, alpha) {
  if (!pts || pts.length < 2) return;
  const a = clamp01(alpha);
  if (a <= 0.01) return;

  const left = [];
  const right = [];
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.max(0.001, Math.hypot(tx, ty));
    const nx = -ty / len;
    const ny = tx / len;
    const w = maxWidth * 0.5 * ((i + 1) / pts.length);
    left.push({ x: p.x + nx * w, y: p.y + ny * w });
    right.push({ x: p.x - nx * w, y: p.y - ny * w });
  }

  ctx.save();
  ctx.globalAlpha = a * 0.55;
  ctx.fillStyle = outerColor;
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length; i += 1) ctx.lineTo(left[i].x, left[i].y);
  for (let i = right.length - 1; i >= 0; i -= 1) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = a * 0.92;
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(1.2, maxWidth * 0.28);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

export function drawBlossomPetal(ctx, x, y, rot, size, petalColor, coreColor, alpha) {
  const a = clamp01(alpha);
  if (a <= 0.01 || size <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = a;
  ctx.fillStyle = petalColor;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.2);
  ctx.bezierCurveTo(size * 0.85, -size * 0.9, size * 0.9, size * 0.35, size * 0.18, size * 0.85);
  ctx.lineTo(0, size * 0.58);
  ctx.lineTo(-size * 0.18, size * 0.85);
  ctx.bezierCurveTo(-size * 0.9, size * 0.35, -size * 0.85, -size * 0.9, 0, -size * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = a * 0.72;
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(0.8, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, size * 0.48);
  ctx.stroke();
  ctx.restore();
}

export function drawGearWheel(ctx, cx, cy, radius, teeth, rotRad, color, alpha) {
  const a = clamp01(alpha);
  if (a <= 0.01) return;
  const inner = radius * 0.82;
  const hub = radius * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  ctx.globalAlpha = a;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < teeth; i += 1) {
    const a0 = (Math.PI * 2 * i) / teeth;
    const a1 = a0 + (Math.PI * 2 * 0.24) / teeth;
    const a2 = a0 + (Math.PI * 2 * 0.52) / teeth;
    const a3 = a0 + (Math.PI * 2 * 0.76) / teeth;
    if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
    ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
    ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, hub, 0, Math.PI * 2);
  ctx.stroke();

  for (let s = 0; s < 4; s += 1) {
    const sa = (Math.PI * s) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * hub, Math.sin(sa) * hub);
    ctx.lineTo(Math.cos(sa) * inner, Math.sin(sa) * inner);
    ctx.stroke();
  }
  ctx.restore();
}
