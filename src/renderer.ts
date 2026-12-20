import { getSprite, SpriteKey } from './sprites';
import {
  AsteroidHazard,
  Bullet,
  CoinDrop,
  Enemy,
  FloatingText,
  GAME_HEIGHT,
  GAME_WIDTH,
  LaserHazard,
  Particle,
  Player,
  PlayerBeam,
  PowerUp,
  ShipId,
  Shockwave,
  StageDefinition,
  Star,
} from './types';

interface BgRock {
  x: number;
  y: number;
  r: number;
  speed: number;
  rot: number;
  sides: number[];
}

const BG_ROCKS: BgRock[] = Array.from({ length: 7 }, (_, i) => ({
  x: ((i * 83 + 45) % (GAME_WIDTH - 40)) + 20,
  y: (i * 120) % (GAME_HEIGHT + 160),
  r: 12 + (i % 4) * 8,
  speed: 22 + (i % 3) * 12,
  rot: i * 0.9,
  sides: [0.85, 1.06, 0.78, 1.12, 0.9, 1.04, 0.82],
}));

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  stars: Star[],
  time: number,
  bgOffset: number,
  stage: StageDefinition
): void {
  const t = stage.theme;
  const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  grad.addColorStop(0, t.skyTop);
  grad.addColorStop(0.5, t.skyMid);
  grad.addColorStop(1, t.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  const planetY = ((bgOffset * 0.075) % (GAME_HEIGHT + 520)) - 220;
  const planetX = stage.id === 5 || stage.id === 10 ? GAME_WIDTH * 0.5 : GAME_WIDTH * 0.24;
  const planetR = stage.id === 5 ? 115 : stage.id === 10 ? 130 : 170;

  if (stage.id === 5) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const disc = ctx.createRadialGradient(planetX, planetY, planetR * 0.55, planetX, planetY, planetR * 1.65);
    disc.addColorStop(0, 'rgba(0,0,0,0)');
    disc.addColorStop(0.38, 'rgba(250, 204, 21, 0.55)');
    disc.addColorStop(0.62, 'rgba(217, 70, 239, 0.35)');
    disc.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR * 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#020006';
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (stage.id === 10) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(planetX, planetY, 18, planetX, planetY, planetR * 1.8);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    halo.addColorStop(0.25, 'rgba(254, 240, 138, 0.52)');
    halo.addColorStop(0.55, 'rgba(129, 140, 248, 0.34)');
    halo.addColorStop(0.8, 'rgba(232, 121, 249, 0.18)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(planetX, planetY);
    ctx.rotate(time * 0.25);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, planetR * 1.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    const atmo = ctx.createRadialGradient(planetX, planetY, planetR * 0.82, planetX, planetY, planetR * 1.24);
    atmo.addColorStop(0, t.atmoColor);
    atmo.addColorStop(0.55, t.nebulaColor);
    atmo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR * 1.24, 0, Math.PI * 2);
    ctx.fill();

    const pGrad = ctx.createRadialGradient(planetX + 55, planetY - 58, 16, planetX, planetY, planetR);
    pGrad.addColorStop(0, t.planetLight);
    pGrad.addColorStop(0.45, t.planetMid);
    pGrad.addColorStop(0.88, '#0b1022');
    pGrad.addColorStop(1, '#040610');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
    ctx.beginPath();
    ctx.arc(planetX + 34, planetY - 22, 20, 0, Math.PI * 2);
    ctx.arc(planetX - 40, planetY + 34, 28, 0, Math.PI * 2);
    ctx.arc(planetX + 12, planetY + 55, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const nebY = ((bgOffset * 0.24) % (GAME_HEIGHT + 360)) - 180;
  const neb1 = ctx.createRadialGradient(GAME_WIDTH * 0.8, nebY, 10, GAME_WIDTH * 0.8, nebY, 210);
  neb1.addColorStop(0, t.nebulaColor);
  neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#1e293b';
  for (const a of BG_ROCKS) {
    const ay = ((a.y + bgOffset * (a.speed / 90)) % (GAME_HEIGHT + 160)) - 80;
    ctx.save();
    ctx.translate(a.x, ay);
    ctx.rotate(a.rot + time * 0.1);
    ctx.beginPath();
    const n = a.sides.length;
    for (let j = 0; j < n; j++) {
      const ang = (Math.PI * 2 * j) / n;
      const rad = a.r * a.sides[j];
      if (j === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Fast starfield (no per-star gradient allocation!)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of stars) {
    if (s.speed > 130) {
      ctx.fillStyle = `rgba(186, 230, 253, ${s.alpha * 0.55})`;
      ctx.fillRect(s.x, s.y - 18, s.size * 0.8, 18);
    } else {
      ctx.fillStyle = `rgba(224, 242, 254, ${s.alpha * 0.85})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
  }
  ctx.restore();
}

/**
 * True continuous, unbroken sweeping main laser beam anchored directly to the player's ship!
 * Never splits into staircase segments when moving left or right, and runs at blazing 60fps.
 */
export function drawPlayerBeam(
  ctx: CanvasRenderingContext2D,
  beam: PlayerBeam,
  time: number
): void {
  const { x, y, width, shipId, impactYs } = beam;
  const pulse = 0.9 + Math.sin(time * 36) * 0.1;
  const halfW = width * 0.5 * pulse;

  const palettes: Record<ShipId, { outer: string; mid: string; core: string; ring: string }> = {
    falcon: {
      outer: 'rgba(14, 165, 233, 0.34)',
      mid: 'rgba(56, 189, 248, 0.72)',
      core: '#ffffff',
      ring: '#7dd3fc',
    },
    raptor: {
      outer: 'rgba(239, 68, 68, 0.36)',
      mid: 'rgba(250, 204, 21, 0.78)',
      core: '#fffbeb',
      ring: '#fb923c',
    },
    phantom: {
      outer: 'rgba(168, 85, 247, 0.38)',
      mid: 'rgba(34, 211, 238, 0.78)',
      core: '#ffffff',
      ring: '#e879f9',
    },
    valkyrie: {
      outer: 'rgba(217, 70, 239, 0.42)',
      mid: 'rgba(251, 191, 36, 0.82)',
      core: '#ffffff',
      ring: '#f0abfc',
    },
    frostdragon: {
      outer: 'rgba(6, 182, 212, 0.44)',
      mid: 'rgba(103, 232, 249, 0.86)',
      core: '#ffffff',
      ring: '#e0f2fe',
    },
    seraphim: {
      outer: 'rgba(244, 63, 94, 0.46)',
      mid: 'rgba(251, 191, 36, 0.88)',
      core: '#fffbeb',
      ring: '#fde047',
    },
    celestial: {
      outer: `hsla(${(time * 140) % 360}, 95%, 60%, 0.46)`,
      mid: `hsla(${(time * 140 + 75) % 360}, 95%, 70%, 0.88)`,
      core: '#ffffff',
      ring: `hsla(${(time * 140 + 180) % 360}, 95%, 75%, 0.95)`,
    },
  };

  const pal = palettes[shipId];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Wide outer energy sheath
  ctx.fillStyle = pal.outer;
  ctx.fillRect(x - halfW, 0, halfW * 2, y);

  // 2. Bright inner beam body
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - halfW * 0.56, 0, halfW * 1.12, y);

  // 3. White-hot solid core (never breaks!)
  ctx.fillStyle = pal.core;
  ctx.fillRect(x - halfW * 0.24, 0, halfW * 0.48, y);

  // 4. For Celestial & Phantom: animated continuous lightning/prism helix winding up the beam!
  if (shipId === 'phantom' || shipId === 'celestial') {
    ctx.strokeStyle = pal.ring;
    ctx.lineWidth = shipId === 'celestial' ? 3 : 2.5;
    ctx.beginPath();
    const stepY = 26;
    const phase = time * 26;
    for (let cy = y; cy >= 0; cy -= stepY) {
      const wave = Math.sin(cy * 0.045 + phase) * (halfW * 0.82);
      if (cy === y) ctx.moveTo(x + wave, cy);
      else ctx.lineTo(x + wave, cy);
    }
    ctx.stroke();

    if (shipId === 'celestial') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let cy = y; cy >= 0; cy -= stepY) {
        const wave = -Math.sin(cy * 0.045 + phase) * (halfW * 0.82);
        if (cy === y) ctx.moveTo(x + wave, cy);
        else ctx.lineTo(x + wave, cy);
      }
      ctx.stroke();
    }
  } else {
    // Rising luminous energy wave bands inside the beam
    const spacing = 85;
    const offset = (time * 680) % spacing;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let cy = y - offset; cy > 0; cy -= spacing) {
      ctx.beginPath();
      ctx.ellipse(x, cy, halfW * 0.9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Muzzle ignition flare at ship nose
  ctx.fillStyle = pal.mid;
  ctx.beginPath();
  ctx.arc(x, y, halfW * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, halfW * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // 6. Blazing impact flares on every enemy/boss/asteroid inside the laser!
  for (const iy of impactYs) {
    const flareR = halfW * (1.2 + Math.sin(time * 50 + iy) * 0.25);
    ctx.fillStyle = pal.mid;
    ctx.beginPath();
    ctx.arc(x, iy, flareR * 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, iy, flareR * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawThrusterPlume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  length: number,
  outerColor: string,
  midColor: string
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  ctx.fillStyle = midColor;
  ctx.beginPath();
  ctx.moveTo(x - width * 1.15, y);
  ctx.lineTo(x + width * 1.15, y);
  ctx.lineTo(x, y + length * 1.15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = outerColor;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.72, y);
  ctx.lineTo(x + width * 0.72, y);
  ctx.lineTo(x, y + length * 0.82);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - width * 0.36, y);
  ctx.lineTo(x + width * 0.36, y);
  ctx.lineTo(x, y + length * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawHangarMegaBeam(
  ctx: CanvasRenderingContext2D,
  shipId: ShipId,
  cx: number,
  cy: number,
  time: number,
  firepowerLvl: number
): void {
  const widths: Record<ShipId, number> = {
    falcon: 18,
    raptor: 22,
    phantom: 26,
    valkyrie: 34,
    frostdragon: 38,
    seraphim: 42,
    celestial: 48,
  };
  drawPlayerBeam(
    ctx,
    {
      x: cx,
      y: cy - 18,
      width: widths[shipId] + firepowerLvl * 3.5,
      hitHalfWidth: 16,
      shipId,
      impactYs: [],
    },
    time
  );

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(cx, cy + 4);
  ctx.rotate(time * 0.45);
  ctx.strokeStyle =
    shipId === 'celestial'
      ? 'rgba(250, 204, 21, 0.55)'
      : shipId === 'seraphim'
        ? 'rgba(251, 113, 133, 0.48)'
        : 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWingmanPod(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  flicker: number,
  accent: string,
  jetOuter: string,
  jetMid: string
): void {
  ctx.save();
  ctx.translate(dx, dy);
  drawThrusterPlume(ctx, 0, 10, 4.2, 22 + flicker * 0.4, jetOuter, jetMid);

  ctx.fillStyle = '#475569';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(9, 2);
  ctx.lineTo(6, 10);
  ctx.lineTo(-6, 10);
  ctx.lineTo(-9, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, -1, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShipSprite(
  ctx: CanvasRenderingContext2D,
  shipId: ShipId,
  time: number,
  bank = 0,
  showCore = false,
  hitboxRadius = 5,
  scaleOverride = 1
): void {
  ctx.save();
  const scaleX = (1 - Math.abs(bank) * 0.16) * scaleOverride;
  ctx.scale(scaleX, scaleOverride);

  const flicker = Math.sin(time * 55) * 8;
  if (shipId === 'falcon') {
    drawThrusterPlume(ctx, -10, 24, 6, 38 + flicker, '#38bdf8', 'rgba(14,165,233,0.45)');
    drawThrusterPlume(ctx, 10, 24, 6, 38 + flicker, '#38bdf8', 'rgba(14,165,233,0.45)');
  } else if (shipId === 'raptor') {
    drawThrusterPlume(ctx, -14, 24, 7, 46 + flicker, '#facc15', 'rgba(249,115,22,0.55)');
    drawThrusterPlume(ctx, 0, 26, 9, 58 + flicker, '#fef08a', 'rgba(239,68,68,0.55)');
    drawThrusterPlume(ctx, 14, 24, 7, 46 + flicker, '#facc15', 'rgba(249,115,22,0.55)');
  } else if (shipId === 'phantom') {
    drawThrusterPlume(ctx, -12, 26, 8, 56 + flicker, '#e879f9', 'rgba(168,85,247,0.55)');
    drawThrusterPlume(ctx, 12, 26, 8, 56 + flicker, '#e879f9', 'rgba(168,85,247,0.55)');
    drawThrusterPlume(ctx, 0, 28, 6, 44 + flicker, '#22d3ee', 'rgba(56,189,248,0.5)');
  } else if (shipId === 'valkyrie') {
    drawThrusterPlume(ctx, -16, 28, 10, 64 + flicker, '#f0abfc', 'rgba(217,70,239,0.55)');
    drawThrusterPlume(ctx, 16, 28, 10, 64 + flicker, '#f0abfc', 'rgba(217,70,239,0.55)');
    drawThrusterPlume(ctx, 0, 30, 12, 76 + flicker, '#7dd3fc', 'rgba(56,189,248,0.55)');
  } else if (shipId === 'frostdragon') {
    drawThrusterPlume(ctx, -18, 28, 9, 66 + flicker, '#a5f3fc', 'rgba(6,182,212,0.55)');
    drawThrusterPlume(ctx, 18, 28, 9, 66 + flicker, '#a5f3fc', 'rgba(6,182,212,0.55)');
    drawThrusterPlume(ctx, 0, 30, 12, 80 + flicker, '#ffffff', 'rgba(56,189,248,0.6)');
  } else if (shipId === 'seraphim') {
    drawThrusterPlume(ctx, -22, 28, 10, 70 + flicker, '#fde047', 'rgba(244,63,94,0.55)');
    drawThrusterPlume(ctx, 22, 28, 10, 70 + flicker, '#fde047', 'rgba(244,63,94,0.55)');
    drawThrusterPlume(ctx, 0, 32, 14, 86 + flicker, '#ffffff', 'rgba(251,146,60,0.6)');
  } else {
    const h1 = (time * 120) % 360;
    const h2 = (h1 + 120) % 360;
    drawThrusterPlume(ctx, -20, 30, 11, 74 + flicker, `hsl(${h1},95%,75%)`, `hsla(${h1},95%,55%,0.55)`);
    drawThrusterPlume(ctx, 20, 30, 11, 74 + flicker, `hsl(${h2},95%,75%)`, `hsla(${h2},95%,55%,0.55)`);
    drawThrusterPlume(ctx, 0, 32, 15, 92 + flicker, '#ffffff', 'rgba(250,204,21,0.6)');

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(time * 1.4);
    ctx.strokeStyle = `hsla(${h1}, 95%, 72%, 0.5)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const sprite = getSprite(shipId);
  if (sprite) {
    const targetHeights: Record<ShipId, number> = {
      falcon: 74,
      raptor: 82,
      phantom: 86,
      valkyrie: 96,
      frostdragon: 98,
      seraphim: 104,
      celestial: 110,
    };
    const drawH = targetHeights[shipId];
    const aspect = sprite.width / Math.max(1, sprite.height);
    const drawW = drawH * aspect;
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
  }

  const droneBob = Math.sin(time * 6) * 5;
  if (shipId === 'valkyrie') {
    drawWingmanPod(ctx, -52, -4 + droneBob, flicker, '#e879f9', '#38bdf8', 'rgba(217,70,239,0.5)');
    drawWingmanPod(ctx, 52, -4 + droneBob, flicker, '#e879f9', '#38bdf8', 'rgba(217,70,239,0.5)');
  } else if (shipId === 'frostdragon') {
    drawWingmanPod(ctx, -54, -2 + droneBob, flicker, '#67e8f9', '#e0f2fe', 'rgba(6,182,212,0.55)');
    drawWingmanPod(ctx, 54, -2 + droneBob, flicker, '#67e8f9', '#e0f2fe', 'rgba(6,182,212,0.55)');
  } else if (shipId === 'seraphim') {
    drawWingmanPod(ctx, -58, -6 + droneBob, flicker, '#fde047', '#fef08a', 'rgba(244,63,94,0.55)');
    drawWingmanPod(ctx, 58, -6 + droneBob, flicker, '#fde047', '#fef08a', 'rgba(244,63,94,0.55)');
  } else if (shipId === 'celestial') {
    const bob2 = Math.cos(time * 6) * 5;
    drawWingmanPod(ctx, -46, -14 + droneBob, flicker, '#38bdf8', '#7dd3fc', 'rgba(56,189,248,0.55)');
    drawWingmanPod(ctx, 46, -14 + droneBob, flicker, '#38bdf8', '#7dd3fc', 'rgba(56,189,248,0.55)');
    drawWingmanPod(ctx, -68, 8 + bob2, flicker, '#facc15', '#f0abfc', 'rgba(232,121,249,0.55)');
    drawWingmanPod(ctx, 68, 8 + bob2, flicker, '#facc15', '#f0abfc', 'rgba(232,121,249,0.55)');
  }

  if (showCore) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 2, hitboxRadius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 2, hitboxRadius * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, time: number): void {
  if (p.invincibleTimer > 0 && Math.floor(time * 20) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  drawShipSprite(ctx, p.shipId, time, p.bank, true, p.hitboxRadius, 1);
  ctx.restore();

  if (p.hasShield) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(p.x, p.y);
    const pulse = 0.75 + 0.25 * Math.sin(time * 9);
    ctx.fillStyle = `rgba(168, 85, 247, ${0.14 * pulse})`;
    ctx.strokeStyle = `rgba(192, 132, 252, ${0.85 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
  ctx.save();
  ctx.translate(e.x, e.y);

  const flash = e.hitFlash > 0;
  const spriteMap: Record<Enemy['kind'], { key: SpriteKey; targetH: number }> = {
    scout: { key: 'enemy_scout', targetH: 48 },
    striker: { key: 'enemy_striker', targetH: 58 },
    heavy: { key: 'enemy_heavy', targetH: 74 },
    elite: { key: 'enemy_elite', targetH: 82 },
    boss: { key: 'boss', targetH: 158 },
  };

  const cfg = spriteMap[e.kind];
  const sprite = getSprite(cfg.key);

  if (sprite) {
    const aspect = sprite.width / Math.max(1, sprite.height);
    const drawH = cfg.targetH;
    const drawW = drawH * aspect;
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);

    // Lightweight additive hit flash (much faster than ctx.filter = 'brightness(2.2)')
    if (flash) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (e.kind === 'boss') {
      const enraged = e.hp / e.maxHp < 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 14 + Math.sin(time * (enraged ? 20 : 9)) * 4;
      ctx.fillStyle = enraged ? 'rgba(255, 30, 86, 0.5)' : 'rgba(251, 146, 60, 0.42)';
      ctx.beginPath();
      ctx.arc(0, 8, pulse * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 8, pulse * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = flash ? '#fff' : '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (e.shield > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = e.radius + 9;
    const pulse = 0.75 + 0.25 * Math.sin(time * 10 + e.id);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.9 * pulse})`;
    ctx.fillStyle = `rgba(14, 165, 233, ${0.15 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (e.kind !== 'boss' && (e.hp < e.maxHp || e.shield > 0)) {
    const bw = e.radius * 1.75;
    const yBar = -e.radius - 13;
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(-bw / 2, yBar, bw, 4.5);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(-bw / 2, yBar, bw * Math.max(0, e.hp / e.maxHp), 4.5);

    if (e.maxShield > 0 && e.shield > 0) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-bw / 2, yBar - 4.5, bw * Math.max(0, e.shield / e.maxShield), 3.5);
    }
  }

  ctx.restore();
}

export function drawAsteroids(ctx: CanvasRenderingContext2D, asteroids: AsteroidHazard[]): void {
  for (const a of asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);

    ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.beginPath();
    ctx.arc(0, -a.radius * 0.6, a.radius * 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(a.rot);
    ctx.fillStyle = a.hitFlash > 0 ? '#fed7aa' : '#44403c';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    const n = a.sides.length;
    for (let j = 0; j < n; j++) {
      const ang = (Math.PI * 2 * j) / n;
      const rad = a.radius * a.sides[j];
      if (j === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-a.radius * 0.4, -a.radius * 0.15);
    ctx.lineTo(0, a.radius * 0.1);
    ctx.lineTo(a.radius * 0.35, -a.radius * 0.25);
    ctx.stroke();

    ctx.restore();

    if (a.hp < a.maxHp) {
      const bw = a.radius * 1.6;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(a.x - bw / 2, a.y - a.radius - 10, bw, 4);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(a.x - bw / 2, a.y - a.radius - 10, bw * Math.max(0, a.hp / a.maxHp), 4);
    }
  }
}

export function drawLasers(ctx: CanvasRenderingContext2D, lasers: LaserHazard[], time: number): void {
  for (const l of lasers) {
    ctx.save();
    if (l.warningTime > 0) {
      const progress = 1 - l.warningTime / l.maxWarningTime;
      const blink = 0.55 + 0.45 * Math.abs(Math.sin(time * 28));
      const halfW = l.width * 0.5;
      const laneH = GAME_HEIGHT - l.y;

      ctx.fillStyle = `rgba(255, 20, 68, ${(0.22 + progress * 0.24) * blink})`;
      ctx.fillRect(l.x - halfW, l.y, l.width, laneH);

      ctx.strokeStyle = progress > 0.65 ? '#fef08a' : '#ff2a5f';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(l.x - halfW, l.y);
      ctx.lineTo(l.x - halfW, GAME_HEIGHT);
      ctx.moveTo(l.x + halfW, l.y);
      ctx.lineTo(l.x + halfW, GAME_HEIGHT);
      ctx.stroke();

      const convergeHalf = Math.max(2, halfW * (1 - progress));
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.7 + 0.3 * blink})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(l.x - convergeHalf, l.y);
      ctx.lineTo(l.x - convergeHalf, GAME_HEIGHT);
      ctx.moveTo(l.x + convergeHalf, l.y);
      ctx.lineTo(l.x + convergeHalf, GAME_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);

      const step = 64;
      const scrollY = (time * 260) % step;
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.85 * blink})`;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const chevW = Math.min(10, halfW * 0.65);
      for (let cy = l.y + 42 + scrollY; cy < GAME_HEIGHT - 16; cy += step) {
        ctx.beginPath();
        ctx.moveTo(l.x - chevW, cy - 6);
        ctx.lineTo(l.x, cy + 5);
        ctx.lineTo(l.x + chevW, cy - 6);
        ctx.stroke();
      }

      const badgeY = Math.max(l.y + 28, 72);
      ctx.save();
      ctx.translate(l.x, badgeY);
      const scale = 1 + (1 - blink) * 0.14;
      ctx.scale(scale, scale);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(16, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.font = '900 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();

      ctx.globalCompositeOperation = 'lighter';
      const cr = 12 + progress * 20;
      ctx.fillStyle = 'rgba(255, 30, 86, 0.55)';
      ctx.beginPath();
      ctx.arc(l.x, l.y + 8, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(l.x, l.y + 8, cr * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const fade = Math.min(1, l.activeTime / 0.14);
      const w = l.width * (0.88 + Math.sin(time * 60) * 0.12) * fade;
      ctx.fillStyle = 'rgba(255, 30, 86, 0.45)';
      ctx.fillRect(l.x - w, l.y, w * 2, GAME_HEIGHT - l.y);
      ctx.fillStyle = 'rgba(255, 60, 110, 0.85)';
      ctx.fillRect(l.x - w * 0.55, l.y, w * 1.1, GAME_HEIGHT - l.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(l.x - w * 0.22, l.y, w * 0.44, GAME_HEIGHT - l.y);

      ctx.fillStyle = 'rgba(255, 30, 86, 0.75)';
      ctx.beginPath();
      ctx.arc(l.x, l.y, w * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(l.x, l.y, w * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSinglePlayerBulletFast(ctx: CanvasRenderingContext2D, b: Bullet): void {
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.kind === 'lightning') {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 6.5;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-4, -8);
    ctx.lineTo(4, 6);
    ctx.lineTo(0, 24);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else if (b.kind === 'laser') {
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-5.5, -20, 11, 40);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -18, 4, 36);
  } else if (b.kind === 'ice_shard') {
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-5.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(2.2, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-2.2, 0);
    ctx.closePath();
    ctx.fill();
  } else if (b.kind === 'flame') {
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(0, -2, 3.2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.kind === 'missile' || b.kind === 'star_missile') {
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-2.8, 4, 5.6, 16);
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // vulcan / plasma / fast glowing energy bolt (zero gradient allocation!)
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.radius * 1.25, b.radius * 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, b.radius * 0.55, b.radius * 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSingleEnemyBullet(ctx: CanvasRenderingContext2D, b: Bullet): void {
  if (b.kind === 'enemy_needle') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
    ctx.fillStyle = '#2d0412';
    ctx.beginPath();
    ctx.moveTo(0, -12.5);
    ctx.lineTo(6.2, 9);
    ctx.lineTo(0, 5.2);
    ctx.lineTo(-6.2, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4.2, 6.8);
    ctx.lineTo(0, 3.6);
    ctx.lineTo(-4.2, 6.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -2, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#2b0311';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * High-performance batched bullet renderer: draws all enemy bullets in normal mode,
 * then batches all player bullets in a single `lighter` pass with zero shadowBlur!
 */
export function drawBullets(ctx: CanvasRenderingContext2D, bullets: Bullet[]): void {
  // Pass 1: Enemy danger bullets
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    if (!b.fromPlayer) drawSingleEnemyBullet(ctx, b);
  }

  // Pass 2: Player additive glowing bullets
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    if (b.fromPlayer) drawSinglePlayerBulletFast(ctx, b);
  }
  ctx.restore();
}

export function drawBullet(ctx: CanvasRenderingContext2D, b: Bullet): void {
  if (!b.fromPlayer) {
    drawSingleEnemyBullet(ctx, b);
  } else {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawSinglePlayerBulletFast(ctx, b);
    ctx.restore();
  }
}

export function drawCoins(ctx: CanvasRenderingContext2D, coins: CoinDrop[]): void {
  for (const c of coins) {
    const spin = Math.abs(Math.cos(c.age * 5.5));
    const widthScale = Math.max(0.38, spin);
    const r = c.radius + 2.5;

    ctx.save();
    ctx.translate(c.x, c.y);

    ctx.save();
    ctx.scale(widthScale, 1);

    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(0, -r - 1.5);
    ctx.lineTo(r * 0.92 + 1.5, 0);
    ctx.lineTo(0, r + 1.5);
    ctx.lineTo(-r * 0.92 - 1.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(r * 0.4, 0);
    ctx.lineTo(0, r * 0.48);
    ctx.lineTo(-r * 0.4, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.lineTo(r * 0.25, -r * 0.2);
    ctx.lineTo(0, -r * 0.15);
    ctx.lineTo(-r * 0.25, -r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const glint = 0.4 + 0.6 * Math.abs(Math.sin(c.age * 8));
    ctx.strokeStyle = `rgba(254, 249, 195, ${glint})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.6 - 3.5, -r * 0.55);
    ctx.lineTo(r * 0.6 + 3.5, -r * 0.55);
    ctx.moveTo(r * 0.6, -r * 0.55 - 3.5);
    ctx.lineTo(r * 0.6, -r * 0.55 + 3.5);
    ctx.stroke();

    ctx.restore();
  }
}

export function drawPowerUp(ctx: CanvasRenderingContext2D, p: PowerUp): void {
  const styles: Record<PowerUp['kind'], { bg: string; border: string; label: string }> = {
    power: { bg: '#ea580c', border: '#fdba74', label: 'P' },
    bomb: { bg: '#0284c7', border: '#7dd3fc', label: 'B' },
    shield: { bg: '#7c3aed', border: '#c4b5fd', label: 'S' },
    heal: { bg: '#16a34a', border: '#86efac', label: '+' },
  };
  const s = styles[p.kind];
  const pulse = 1 + Math.sin(p.age * 8) * 0.08;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = s.bg;
  ctx.strokeStyle = s.border;
  ctx.lineWidth = 2.4;

  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(13, -7);
  ctx.lineTo(13, 7);
  ctx.lineTo(0, 15);
  ctx.lineTo(-13, 7);
  ctx.lineTo(-13, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.label, 0, 1);

  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i];
    const alpha = Math.max(0, pt.life / pt.maxLife);
    const r = Math.max(0.8, pt.size * alpha * 1.35);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawShockwaves(ctx: CanvasRenderingContext2D, waves: Shockwave[]): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const w of waves) {
    const progress = 1 - w.life / w.maxLife;
    const alpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = w.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 5 * alpha + 1.2;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = alpha * 0.6;
    ctx.lineWidth = 2 * alpha;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  ctx.save();
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  for (const t of texts) {
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}
