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

  // Stage-themed celestial body (Planet or Stage 5 Black Hole Singularity!)
  ctx.save();
  const planetY = ((bgOffset * 0.075) % (GAME_HEIGHT + 520)) - 220;
  const planetX = stage.id === 5 ? GAME_WIDTH * 0.5 : GAME_WIDTH * 0.24;
  const planetR = stage.id === 5 ? 115 : 170;

  if (stage.id === 5) {
    // Event Horizon Black Hole with glowing accretion disc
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

  // Nebula glow clouds (additive)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const nebY = ((bgOffset * 0.24) % (GAME_HEIGHT + 360)) - 180;
  const neb1 = ctx.createRadialGradient(GAME_WIDTH * 0.8, nebY, 10, GAME_WIDTH * 0.8, nebY, 210);
  neb1.addColorStop(0, t.nebulaColor);
  neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.restore();

  // Distant parallax background debris rocks (subtle, non-collidable)
  ctx.save();
  ctx.globalAlpha = 0.42;
  for (const a of BG_ROCKS) {
    const ay = ((a.y + bgOffset * (a.speed / 90)) % (GAME_HEIGHT + 160)) - 80;
    ctx.save();
    ctx.translate(a.x, ay);
    ctx.rotate(a.rot + time * 0.1);
    const ag = ctx.createLinearGradient(-a.r, -a.r, a.r, a.r);
    ag.addColorStop(0, '#334155');
    ag.addColorStop(1, '#090d1a');
    ctx.fillStyle = ag;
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

  // Parallax stars & high-speed warp streaks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of stars) {
    const twinkle = 0.72 + 0.28 * Math.sin(time * 5 + s.x);
    if (s.speed > 130) {
      const streakLen = 16 + (s.speed - 130) * 0.38;
      const sg = ctx.createLinearGradient(s.x, s.y - streakLen, s.x, s.y + 2);
      sg.addColorStop(0, 'rgba(56, 189, 248, 0)');
      sg.addColorStop(1, `hsla(${s.hue}, 95%, 88%, ${s.alpha * 0.85})`);
      ctx.fillStyle = sg;
      ctx.fillRect(s.x, s.y - streakLen, s.size * 0.8, streakLen);
    } else {
      ctx.fillStyle = `hsla(${s.hue}, 90%, 90%, ${s.alpha * twinkle})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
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

  const outer = ctx.createLinearGradient(x, y, x, y + length * 1.25);
  outer.addColorStop(0, outerColor);
  outer.addColorStop(0.55, midColor);
  outer.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.moveTo(x - width * 1.15, y);
  ctx.lineTo(x + width * 1.15, y);
  ctx.lineTo(x, y + length * 1.25);
  ctx.closePath();
  ctx.fill();

  const inner = ctx.createLinearGradient(x, y, x, y + length * 0.72);
  inner.addColorStop(0, '#ffffff');
  inner.addColorStop(0.65, outerColor);
  inner.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.48, y);
  ctx.lineTo(x + width * 0.48, y);
  ctx.lineTo(x, y + length * 0.72);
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
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const palettes: Record<ShipId, { outer: string; mid: string; core: string; width: number }> = {
    falcon: {
      outer: 'rgba(14, 165, 233, 0.35)',
      mid: 'rgba(56, 189, 248, 0.72)',
      core: '#e0f2fe',
      width: 22 + firepowerLvl * 3.5,
    },
    raptor: {
      outer: 'rgba(239, 68, 68, 0.4)',
      mid: 'rgba(249, 115, 22, 0.8)',
      core: '#fef08a',
      width: 30 + firepowerLvl * 4,
    },
    phantom: {
      outer: 'rgba(147, 51, 234, 0.42)',
      mid: 'rgba(34, 211, 238, 0.78)',
      core: '#f5d0fe',
      width: 36 + firepowerLvl * 4.5,
    },
    valkyrie: {
      outer: 'rgba(217, 70, 239, 0.48)',
      mid: 'rgba(251, 146, 60, 0.85)',
      core: '#ffffff',
      width: 48 + firepowerLvl * 5.5,
    },
  };

  const p = palettes[shipId];
  const pulse = 0.92 + Math.sin(time * 22) * 0.08;
  const beamW = p.width * pulse;

  const gradOuter = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
  gradOuter.addColorStop(0, 'rgba(0,0,0,0)');
  gradOuter.addColorStop(0.25, p.outer);
  gradOuter.addColorStop(0.5, p.mid);
  gradOuter.addColorStop(0.75, p.outer);
  gradOuter.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradOuter;
  ctx.fillRect(cx - beamW, 0, beamW * 2, cy);

  const coreW = beamW * 0.32;
  const gradCore = ctx.createLinearGradient(cx - coreW, 0, cx + coreW, 0);
  gradCore.addColorStop(0, 'rgba(255,255,255,0)');
  gradCore.addColorStop(0.5, p.core);
  gradCore.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradCore;
  ctx.fillRect(cx - coreW, 0, coreW * 2, cy - 8);

  const flare = ctx.createRadialGradient(cx, cy - 18, 2, cx, cy - 18, beamW * 1.1);
  flare.addColorStop(0, '#ffffff');
  flare.addColorStop(0.35, p.mid);
  flare.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(cx, cy - 18, beamW * 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy + 4);
  ctx.rotate(time * 0.45);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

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
    drawThrusterPlume(ctx, -10, 24, 6, 38 + flicker, '#38bdf8', 'rgba(14,165,233,0.55)');
    drawThrusterPlume(ctx, 10, 24, 6, 38 + flicker, '#38bdf8', 'rgba(14,165,233,0.55)');
  } else if (shipId === 'raptor') {
    drawThrusterPlume(ctx, -14, 24, 7, 46 + flicker, '#facc15', 'rgba(249,115,22,0.7)');
    drawThrusterPlume(ctx, 0, 26, 9, 58 + flicker, '#fef08a', 'rgba(239,68,68,0.7)');
    drawThrusterPlume(ctx, 14, 24, 7, 46 + flicker, '#facc15', 'rgba(249,115,22,0.7)');
  } else if (shipId === 'phantom') {
    drawThrusterPlume(ctx, -12, 26, 8, 56 + flicker, '#e879f9', 'rgba(168,85,247,0.75)');
    drawThrusterPlume(ctx, 12, 26, 8, 56 + flicker, '#e879f9', 'rgba(168,85,247,0.75)');
    drawThrusterPlume(ctx, 0, 28, 6, 44 + flicker, '#22d3ee', 'rgba(56,189,248,0.65)');
  } else {
    drawThrusterPlume(ctx, -16, 28, 10, 66 + flicker, '#f0abfc', 'rgba(217,70,239,0.85)');
    drawThrusterPlume(ctx, 16, 28, 10, 66 + flicker, '#f0abfc', 'rgba(217,70,239,0.85)');
    drawThrusterPlume(ctx, 0, 30, 12, 78 + flicker, '#7dd3fc', 'rgba(56,189,248,0.85)');
  }

  const sprite = getSprite(shipId);
  if (sprite) {
    const targetH =
      shipId === 'valkyrie' ? 98 : shipId === 'phantom' ? 86 : shipId === 'raptor' ? 82 : 74;
    const aspect = sprite.width / Math.max(1, sprite.height);
    const drawW = targetH * aspect;
    const drawH = targetH;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.shadowColor =
      shipId === 'valkyrie'
        ? '#e879f9'
        : shipId === 'phantom'
          ? '#a855f7'
          : shipId === 'raptor'
            ? '#f97316'
            : '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // Valkyrie orbiting metallic Wingmen (僚机)
  if (shipId === 'valkyrie') {
    const droneY = -4 + Math.sin(time * 6) * 5;
    for (const dx of [-52, 52]) {
      ctx.save();
      ctx.translate(dx, droneY);
      drawThrusterPlume(ctx, 0, 10, 4.5, 24 + flicker * 0.4, '#38bdf8', 'rgba(217,70,239,0.65)');
      const podGrad = ctx.createLinearGradient(-8, -12, 8, 12);
      podGrad.addColorStop(0, '#f8fafc');
      podGrad.addColorStop(0.5, '#64748b');
      podGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = podGrad;
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.4;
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
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (showCore) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 2, hitboxRadius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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
    const sg = ctx.createRadialGradient(0, 0, 22, 0, 0, 44);
    sg.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
    sg.addColorStop(0.75, `rgba(168, 85, 247, ${0.32 * pulse})`);
    sg.addColorStop(1, `rgba(56, 189, 248, ${0.78 * pulse})`);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(192, 132, 252, ${0.85 * pulse})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
  ctx.save();
  ctx.translate(e.x, e.y);

  const flash = e.hitFlash > 0;
  const spriteMap: Record<Enemy['kind'], { key: SpriteKey; targetH: number; glow: string }> = {
    scout: { key: 'enemy_scout', targetH: 48, glow: '#f43f5e' },
    striker: { key: 'enemy_striker', targetH: 58, glow: '#f97316' },
    heavy: { key: 'enemy_heavy', targetH: 74, glow: '#a855f7' },
    elite: { key: 'enemy_elite', targetH: 82, glow: '#facc15' },
    boss: { key: 'boss', targetH: 158, glow: '#f43f5e' },
  };

  const cfg = spriteMap[e.kind];
  const sprite = getSprite(cfg.key);

  if (sprite) {
    const aspect = sprite.width / Math.max(1, sprite.height);
    const drawH = cfg.targetH;
    const drawW = drawH * aspect;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const enraged = e.kind === 'boss' && e.hp / e.maxHp < 0.5;
    ctx.shadowColor = enraged ? '#ff1e56' : cfg.glow;
    ctx.shadowBlur = e.kind === 'boss' ? (enraged ? 28 : 16) : 10;
    if (flash) {
      ctx.filter = 'brightness(2.2)';
    }
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    if (e.kind === 'boss') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 14 + Math.sin(time * (enraged ? 20 : 9)) * 4;
      const cg = ctx.createRadialGradient(0, 8, 2, 0, 8, pulse * 1.9);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.4, enraged ? 'rgba(255, 30, 86, 0.92)' : 'rgba(251, 146, 60, 0.78)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 8, pulse * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = flash ? '#fff' : '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Enemy energy shield bubble (Stage 3+)
  if (e.shield > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = e.radius + 9;
    const pulse = 0.75 + 0.25 * Math.sin(time * 10 + e.id);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.9 * pulse})`;
    ctx.fillStyle = `rgba(14, 165, 233, ${0.16 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Mini HP / Shield bar for non-boss enemies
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

    // Fiery entry trail behind asteroid
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const tail = ctx.createLinearGradient(0, 0, -a.vx * 0.28, -a.vy * 0.38);
    tail.addColorStop(0, 'rgba(251, 146, 60, 0.75)');
    tail.addColorStop(0.5, 'rgba(239, 68, 68, 0.35)');
    tail.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.arc(0, -a.radius * 0.65, a.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(a.rot);
    const ag = ctx.createRadialGradient(-a.radius * 0.25, -a.radius * 0.25, 2, 0, 0, a.radius * 1.1);
    if (a.hitFlash > 0) {
      ag.addColorStop(0, '#ffffff');
      ag.addColorStop(1, '#fed7aa');
    } else {
      ag.addColorStop(0, '#78716c');
      ag.addColorStop(0.55, '#44403c');
      ag.addColorStop(1, '#1c1917');
    }
    ctx.fillStyle = ag;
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

    // Glowing lava fissure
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
      // Telegraphed crimson sniper warning line
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 26));
      ctx.strokeStyle = `rgba(255, 30, 86, ${blink})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x, GAME_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);

      // Danger corridor tint
      ctx.fillStyle = `rgba(255, 30, 86, ${0.12 * blink})`;
      ctx.fillRect(l.x - l.width * 0.5, l.y, l.width, GAME_HEIGHT - l.y);

      // Charge orb at emitter
      ctx.globalCompositeOperation = 'lighter';
      const chargeProg = 1 - l.warningTime / l.maxWarningTime;
      const cr = 8 + chargeProg * 14;
      const cg = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, cr);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.5, '#ff1e56');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(l.x, l.y, cr, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Active lethal laser beam!
      ctx.globalCompositeOperation = 'lighter';
      const fade = Math.min(1, l.activeTime / 0.14);
      const w = l.width * (0.85 + Math.sin(time * 60) * 0.15) * fade;
      const grad = ctx.createLinearGradient(l.x - w, 0, l.x + w, 0);
      grad.addColorStop(0, 'rgba(255, 30, 86, 0)');
      grad.addColorStop(0.28, 'rgba(255, 30, 86, 0.92)');
      grad.addColorStop(0.5, '#ffffff');
      grad.addColorStop(0.72, 'rgba(255, 30, 86, 0.92)');
      grad.addColorStop(1, 'rgba(255, 30, 86, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(l.x - w, l.y, w * 2, GAME_HEIGHT - l.y);

      // Muzzle blast orb
      const mg = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, w * 1.4);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.45, '#ff1e56');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(l.x, l.y, w * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawBullet(ctx: CanvasRenderingContext2D, b: Bullet): void {
  ctx.save();
  ctx.translate(b.x, b.y);

  if (!b.fromPlayer) {
    // High-contrast DANGER enemy bullets (dark crimson border + neon red/magenta core — NEVER looks like gold coins!)
    if (b.kind === 'enemy_needle') {
      const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      ctx.rotate(angle);
      ctx.fillStyle = '#2d0412';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(6.5, 9.5);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-6.5, 9.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(0, -10.5);
      ctx.lineTo(4.5, 7);
      ctx.lineTo(0, 3.8);
      ctx.lineTo(-4.5, 7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -2, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Menacing dark-ringed crimson/magenta danger orb
      ctx.fillStyle = '#2b0311';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius + 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius + 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Player weapons use additive lighter blending
  ctx.globalCompositeOperation = 'lighter';

  if (b.kind === 'starbeam') {
    const g = ctx.createLinearGradient(-13, 0, 13, 0);
    g.addColorStop(0, 'rgba(217, 70, 239, 0)');
    g.addColorStop(0.3, 'rgba(217, 70, 239, 0.85)');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.7, 'rgba(250, 204, 21, 0.85)');
    g.addColorStop(1, 'rgba(217, 70, 239, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-13, -34, 26, 68);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-3.5, -30, 7, 60, 3.5);
    ctx.fill();
  } else if (b.kind === 'lightning') {
    ctx.shadowColor = b.glow;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(-5, -10);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 28);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (b.kind === 'laser') {
    const g = ctx.createLinearGradient(-8, 0, 8, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.35, b.color);
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.65, b.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-8, -24, 16, 48);
  } else if (b.kind === 'flame') {
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    const fg = ctx.createRadialGradient(0, -4, 1, 0, 2, 16);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.35, '#facc15');
    fg.addColorStop(0.7, b.color);
    fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.kind === 'vulcan' || b.kind === 'plasma') {
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, b.radius * 3.2);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.4, b.color);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.radius * 1.5, b.radius * 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.kind === 'missile' || b.kind === 'star_missile') {
    const angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    ctx.rotate(angle);
    const tg = ctx.createLinearGradient(0, 4, 0, 26);
    tg.addColorStop(0, b.kind === 'star_missile' ? '#38bdf8' : '#f97316');
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(-3.5, 4, 7, 22);

    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Unmistakable faceted Golden Star-Crystal Ingots (菱形金色星钻) with rotating glint cross!
 * Completely distinct from circular crimson/magenta enemy bullets.
 */
export function drawCoins(ctx: CanvasRenderingContext2D, coins: CoinDrop[]): void {
  for (const c of coins) {
    const spin = Math.abs(Math.cos(c.age * 5.5));
    const widthScale = Math.max(0.38, spin);
    const r = c.radius + 2.5;

    ctx.save();
    ctx.translate(c.x, c.y);

    // Outer faceted gold-emerald crystal diamond
    ctx.save();
    ctx.scale(widthScale, 1);

    // Dark bronze outline for crisp separation
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(0, -r - 1.5);
    ctx.lineTo(r * 0.92 + 1.5, 0);
    ctx.lineTo(0, r + 1.5);
    ctx.lineTo(-r * 0.92 - 1.5, 0);
    ctx.closePath();
    ctx.fill();

    // Faceted golden crystal body
    const cg = ctx.createLinearGradient(-r, -r, r, r);
    cg.addColorStop(0, '#fef9c3');
    cg.addColorStop(0.35, '#facc15');
    cg.addColorStop(0.7, '#d97706');
    cg.addColorStop(1, '#fef08a');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    // Inner bright emerald-gold gem facet
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(r * 0.4, 0);
    ctx.lineTo(0, r * 0.48);
    ctx.lineTo(-r * 0.4, 0);
    ctx.closePath();
    ctx.fill();

    // Specular highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.lineTo(r * 0.25, -r * 0.2);
    ctx.lineTo(0, -r * 0.15);
    ctx.lineTo(-r * 0.25, -r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4-point star sparkle glint on top-right corner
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

  ctx.shadowColor = s.border;
  ctx.shadowBlur = 14;
  ctx.fillStyle = s.bg;
  ctx.strokeStyle = s.border;
  ctx.lineWidth = 2;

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

  ctx.shadowBlur = 0;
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
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    const r = Math.max(0.8, pt.size * alpha * 1.4);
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
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}
