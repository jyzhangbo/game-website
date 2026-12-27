import './style.css';
import { BathMode, CakeMode, EggsMode, ExtraModeHost } from './extraModes';
import { MagicSound } from './sound';

type Mode = 'bubbles' | 'dressup' | 'cake' | 'bath' | 'eggs' | 'piano' | 'paint';

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'star' | 'heart' | 'circle';
  rot: number;
}

interface FloatingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
  emoji: string;
  wobblePhase: number;
  popping: boolean;
}

interface FlyingSnack {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  emoji: string;
  label: string;
}

interface FireworkRocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
}

interface UnicornStyle {
  bodyColor: string;
  shadeColor: string;
  maneColors: [string, string, string];
  hat: 'crown' | 'bow' | 'flowers' | 'star';
  wings: 'none' | 'angel' | 'butterfly' | 'rainbow';
}

const SOUND = new MagicSound();

const BUBBLE_EMOJIS = ['🦋', '⭐', '🦄', '🍓', '🌸', '👑', '🐱', '🌈', '🧁', '🍦', '💖', '🎀'];
const PRAISE_BUBBLES = ['太棒啦！', '哇，好厉害！', '真聪明！', '小公主真棒！', '好多星星呀！'];

const COAT_PRESETS: { name: string; swatch: string; body: string; shade: string; mane: [string, string, string] }[] = [
  { name: '樱花粉', swatch: '#ffb3d9', body: '#ffe4f1', shade: '#f9a8d4', mane: ['#f472b6', '#c084fc', '#60a5fa'] },
  { name: '奶油白', swatch: '#fff8e7', body: '#fffdf7', shade: '#fde68a', mane: ['#f472b6', '#fbbf24', '#34d399'] },
  { name: '梦幻紫', swatch: '#d8b4fe', body: '#f3e8ff', shade: '#c084fc', mane: ['#e879f9', '#818cf8', '#38bdf8'] },
  { name: '薄荷蓝', swatch: '#a5f3fc', body: '#ecfeff', shade: '#67e8f9', mane: ['#38bdf8', '#a78bfa', '#f472b6'] },
  { name: '蜜桃橙', swatch: '#fed7aa', body: '#fff7ed', shade: '#fdba74', mane: ['#fb923c', '#f472b6', '#facc15'] },
];

const SNACKS = [
  { emoji: '🍓', label: '草莓', praise: '草莓甜甜的，真好吃！' },
  { emoji: '🧁', label: '蛋糕', praise: '纸杯蛋糕好好吃呀！' },
  { emoji: '🍦', label: '冰淇淋', praise: '冰冰凉凉的冰淇淋！' },
  { emoji: '🍭', label: '棒棒糖', praise: '彩虹棒棒糖真美味！' },
];

const PIANO_KEYS = [
  { label: 'Do', color: '#ff7eb6', light: '#ffc2de', face: '🐱' },
  { label: 'Re', color: '#ffa96b', light: '#ffd7b8', face: '🦊' },
  { label: 'Mi', color: '#ffd95a', light: '#fff0b3', face: '🐥' },
  { label: 'Fa', color: '#6ee7a8', light: '#bbf7d0', face: '🐸' },
  { label: 'Sol', color: '#5cc8ff', light: '#bae6fd', face: '🐳' },
  { label: 'La', color: '#9d8cff', light: '#ddd6fe', face: '🦄' },
  { label: 'Si', color: '#e879f9', light: '#f5d0fe', face: '🦋' },
  { label: 'Do⁺', color: '#fb7185', light: '#fecdd3', face: '👑' },
];

const SONGS: { id: string; icon: string; name: string; notes: number[]; lyrics?: string[] }[] = [
  { id: 'free', icon: '🎵', name: '自由弹', notes: [] },
  {
    id: 'star',
    icon: '⭐',
    name: '小星星',
    notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0],
    lyrics: ['一', '闪', '一', '闪', '亮', '晶', '晶', '满', '天', '都', '是', '小', '星', '星'],
  },
  {
    id: 'donkey',
    icon: '🐴',
    name: '小毛驴',
    notes: [0, 0, 0, 2, 4, 4, 4, 4, 5, 5, 5, 7, 4, 3, 3, 3, 5, 4, 4, 4, 2, 1, 1, 2, 1, 0],
    lyrics: [
      '我', '有', '一', '只', '小', '毛', '驴', '我', '从', '来', '也', '不', '骑',
      '有', '一', '天', '我', '心', '血', '来', '潮', '骑', '着', '去', '赶', '集',
    ],
  },
  {
    id: 'bunny',
    icon: '🐰',
    name: '小兔子乖乖',
    notes: [
      4, 7, 5, 4, 4,
      0, 2, 4, 5, 4,
      5, 4, 2, 1, 1,
      2, 4, 2, 1, 0,
      5, 4, 5, 4, 2, 5, 4,
      4, 4, 2, 1, 0,
      0, 0, 1, 2, 0,
    ],
    lyrics: [
      '小', '兔', '子', '乖', '乖',
      '把', '门', '儿', '开', '开',
      '快', '点', '儿', '开', '开',
      '我', '要', '进', '来', '呀',
      '不', '开', '不', '开', '我', '不', '开',
      '妈', '妈', '没', '回', '来',
      '谁', '来', '也', '不', '开',
    ],
  },
  {
    id: 'tiger',
    icon: '🐯',
    name: '两只老虎',
    notes: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4],
    lyrics: ['两', '只', '老', '虎', '两', '只', '老', '虎', '跑', '得', '快', '跑', '得', '快'],
  },
  {
    id: 'bday',
    icon: '🎂',
    name: '生日快乐',
    notes: [0, 0, 1, 0, 3, 2, 0, 0, 1, 0, 4, 3],
    lyrics: ['祝', '你', '生', '日', '快', '乐', '祝', '你', '生', '日', '快', '乐'],
  },
];

const STICKERS = ['🦄', '🦋', '🌸', '👑', '🍓', '🌈', '💖', '⭐'];

// ---- DOM References ----
const unicornAppEl = document.getElementById('unicorn-app') as HTMLDivElement;
const stageCanvas = document.getElementById('stage-canvas') as HTMLCanvasElement;
const paintCanvas = document.getElementById('paint-canvas') as HTMLCanvasElement;
const btnExitFullscreen = document.getElementById('btn-exit-fullscreen') as HTMLButtonElement;
const starCountEl = document.getElementById('star-count') as HTMLSpanElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
const btnVoice = document.getElementById('btn-voice') as HTMLButtonElement;
const modeControls = document.getElementById('mode-controls') as HTMLDivElement;
const navButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.nav-tab'));
const bannerEl = document.getElementById('joy-banner') as HTMLDivElement;

let logicalW = 720;
let logicalH = 480;
let dpr = 2;
const ctx = stageCanvas.getContext('2d')!;
const paintCtx = paintCanvas.getContext('2d')!;

let currentMode: Mode = 'bubbles';
let starsCollected = 0;
let time = 0;
let bannerTimer = 0;

// Shared visual juice
let particles: SparkleParticle[] = [];

// Mode 1: Bubbles
let bubbles: FloatingBubble[] = [];
let bubbleSpawnTimer = 0;
let bubbleCombo = 0;
let cloudBounce = 0;

// Mode 2: Dress-up Unicorn
const unicorn: UnicornStyle = {
  bodyColor: COAT_PRESETS[0].body,
  shadeColor: COAT_PRESETS[0].shade,
  maneColors: [...COAT_PRESETS[0].mane],
  hat: 'crown',
  wings: 'butterfly',
};
let unicornJump = 0;
let unicornHappyTimer = 0;
let unicornEatTimer = 0;
let flyingSnacks: FlyingSnack[] = [];
let dressSubTab: 'coat' | 'hat' | 'wings' | 'snack' = 'coat';

// Mode 3: Piano
let activeSongId = 'star';
let songStep = 0;
let fireworks: FireworkRocket[] = [];
const keyPressAnim = new Array<number>(8).fill(0);

// Mode 4: Paint
type BrushKind = 'rainbow' | 'star' | 'sticker';
let brushKind: BrushKind = 'rainbow';
let selectedSticker = '🦄';
let paintNightBg = true;
let isPaintFullscreen = false;
let isPainting = false;
let lastPaintX = 0;
let lastPaintY = 0;
let paintHue = 0;
let paintSoundThrottle = 0;

// Extra 3 kid-friendly modes (Cake Bakery, Pet Bath, Surprise Magic Eggs)
const extraHost: ExtraModeHost = {
  sound: SOUND,
  getSize: () => ({ w: logicalW, h: logicalH }),
  addStars: (n = 1) => addStars(n),
  showBanner: (text: string) => showBanner(text),
  spawnSparkles: (x, y, count, palette, speedMax) => spawnSparkles(x, y, count, palette, speedMax),
  drawStarShape: (c, r) => drawStarShape(c, r),
  drawHeartShape: (c, r) => drawHeartShape(c, r),
  rerenderControls: () => renderModeControls(),
};
const cakeMode = new CakeMode(extraHost);
const bathMode = new BathMode(extraHost);
const eggsMode = new EggsMode(extraHost);

// ---- Helpers ----
function resizeCanvases(): void {
  const wrap = stageCanvas.parentElement!;
  const rect = wrap.getBoundingClientRect();
  logicalW = Math.max(320, Math.round(rect.width));
  logicalH = Math.max(260, Math.round(rect.height));
  dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 2));

  stageCanvas.width = Math.round(logicalW * dpr);
  stageCanvas.height = Math.round(logicalH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Preserve paint layer when resizing
  const snapshot = document.createElement('canvas');
  snapshot.width = paintCanvas.width || 1;
  snapshot.height = paintCanvas.height || 1;
  if (paintCanvas.width > 0 && paintCanvas.height > 0) {
    snapshot.getContext('2d')!.drawImage(paintCanvas, 0, 0);
  }

  paintCanvas.width = Math.round(logicalW * dpr);
  paintCanvas.height = Math.round(logicalH * dpr);
  paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (snapshot.width > 1) {
    paintCtx.drawImage(snapshot, 0, 0, logicalW, logicalH);
  }
}

function addStars(n = 1): void {
  starsCollected += n;
  starCountEl.textContent = String(starsCollected);
  starCountEl.parentElement?.classList.remove('pop-anim');
  void starCountEl.parentElement?.offsetWidth;
  starCountEl.parentElement?.classList.add('pop-anim');
}

function showBanner(text: string): void {
  bannerEl.textContent = text;
  bannerEl.classList.remove('hidden');
  bannerTimer = 2.0;
}

function spawnSparkles(
  x: number,
  y: number,
  count: number,
  palette = ['#f472b6', '#facc15', '#38bdf8', '#c084fc', '#4ade80', '#ffffff'],
  speedMax = 190
): void {
  const shapes: SparkleParticle['shape'][] = ['star', 'heart', 'circle'];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 35 + Math.random() * speedMax;
    const life = 0.45 + Math.random() * 0.55;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 35,
      size: 6 + Math.random() * 8,
      life,
      maxLife: life,
      color: palette[Math.floor(Math.random() * palette.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      rot: Math.random() * Math.PI * 2,
    });
  }
}

function drawStarShape(c: CanvasRenderingContext2D, r: number): void {
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerA = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const innerA = outerA + Math.PI / 5;
    if (i === 0) c.moveTo(Math.cos(outerA) * r, Math.sin(outerA) * r);
    else c.lineTo(Math.cos(outerA) * r, Math.sin(outerA) * r);
    c.lineTo(Math.cos(innerA) * r * 0.45, Math.sin(innerA) * r * 0.45);
  }
  c.closePath();
  c.fill();
}

function drawHeartShape(c: CanvasRenderingContext2D, r: number): void {
  c.beginPath();
  c.moveTo(0, r * 0.75);
  c.bezierCurveTo(-r * 1.15, r * 0.05, -r * 0.95, -r * 0.95, 0, -r * 0.35);
  c.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.15, r * 0.05, 0, r * 0.75);
  c.closePath();
  c.fill();
}

// ======================================================
// MODE 1: MAGIC BUBBLES
// ======================================================
function spawnBubble(fromCloud = false): void {
  const r = 38 + Math.random() * 18;
  const x = fromCloud
    ? logicalW * 0.5 + (Math.random() - 0.5) * 160
    : r + 16 + Math.random() * Math.max(40, logicalW - r * 2 - 32);
  const y = fromCloud ? 88 + Math.random() * 20 : logicalH + r + 10;
  bubbles.push({
    x,
    y,
    vx: (Math.random() - 0.5) * (fromCloud ? 110 : 24),
    vy: fromCloud ? 65 + Math.random() * 45 : -(46 + Math.random() * 38),
    r,
    hue: Math.random() * 360,
    emoji: BUBBLE_EMOJIS[Math.floor(Math.random() * BUBBLE_EMOJIS.length)],
    wobblePhase: Math.random() * Math.PI * 2,
    popping: false,
  });
}

function triggerRainbowCloudShower(): void {
  cloudBounce = 1;
  SOUND.playMagicSparkle();
  showBanner('🌈 彩虹泡泡雨来啦！✨');
  SOUND.praise('哇！彩虹星星泡泡雨！', true);
  spawnSparkles(logicalW * 0.5, 76, 30);
  for (let i = 0; i < 9; i++) {
    spawnBubble(true);
  }
}

function popBubbleAt(px: number, py: number): void {
  // Check smiling rainbow cloud at top center
  if (Math.hypot(px - logicalW * 0.5, py - 62) < 68) {
    triggerRainbowCloudShower();
    return;
  }

  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (Math.hypot(px - b.x, py - b.y) <= b.r + 14) {
      bubbles.splice(i, 1);
      bubbleCombo += 1;
      addStars(1);
      SOUND.playBubblePop(bubbleCombo);
      spawnSparkles(b.x, b.y, 18, [
        `hsl(${b.hue}, 95%, 72%)`,
        `hsl(${(b.hue + 60) % 360}, 95%, 76%)`,
        '#ffffff',
        '#fde047',
      ]);
      if (bubbleCombo % 8 === 0) {
        const msg = PRAISE_BUBBLES[Math.floor(Math.random() * PRAISE_BUBBLES.length)];
        showBanner(`✨ ${msg} 已经收集 ${starsCollected} 颗星星啦！`);
        SOUND.praise(msg);
      }
      return;
    }
  }

  // Even tapping empty sky makes cute little fairy sparkles!
  spawnSparkles(px, py, 7, ['#fbcfe8', '#fde68a', '#bae6fd'], 95);
  SOUND.playBrushTwinkle();
}

function updateAndDrawBubbles(dt: number): void {
  // Pastel rainbow sky
  const sky = ctx.createLinearGradient(0, 0, 0, logicalH);
  sky.addColorStop(0, '#ffe4f3');
  sky.addColorStop(0.5, '#e0f2fe');
  sky.addColorStop(1, '#fef9c3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Soft pastel rainbow arc across sky
  const arcX = logicalW * 0.5;
  const arcY = logicalH * 0.96;
  const arcColors = ['#fda4af', '#fdba74', '#fde047', '#86efac', '#7dd3fc', '#c4b5fd'];
  ctx.save();
  ctx.globalAlpha = 0.28;
  arcColors.forEach((col, i) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(arcX, arcY, Math.min(logicalW, logicalH) * 0.85 - i * 16, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  });
  ctx.restore();

  // Smiling Rainbow Cloud button at top center
  cloudBounce = Math.max(0, cloudBounce - dt * 3);
  const cy = 60 + Math.sin(time * 2.5) * 4 - Math.sin(cloudBounce * Math.PI) * 12;
  const cx = logicalW * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  const scale = 1 + Math.sin(cloudBounce * Math.PI) * 0.14;
  ctx.scale(scale, scale);

  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(244, 114, 182, 0.25)';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(-36, 4, 24, 0, Math.PI * 2);
  ctx.arc(0, -10, 32, 0, Math.PI * 2);
  ctx.arc(36, 4, 24, 0, Math.PI * 2);
  ctx.arc(-16, 12, 22, 0, Math.PI * 2);
  ctx.arc(16, 12, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Cute cloud face
  ctx.fillStyle = '#581c87';
  ctx.beginPath();
  ctx.arc(-12, 2, 3.6, 0, Math.PI * 2);
  ctx.arc(12, 2, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f9a8d4';
  ctx.beginPath();
  ctx.ellipse(-20, 8, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(20, 8, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#581c87';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // Spawn & animate bubbles
  bubbleSpawnTimer -= dt;
  if (bubbleSpawnTimer <= 0 && bubbles.length < 13) {
    spawnBubble(false);
    bubbleSpawnTimer = 0.65;
  }

  for (const b of bubbles) {
    b.wobblePhase += dt * 2.6;
    b.x += (b.vx + Math.sin(b.wobblePhase) * 20) * dt;
    b.y += b.vy * dt;
    if (b.vy > 0 && b.y > logicalH * 0.55) {
      // Cloud shower bubbles gently float back upward
      b.vy -= 90 * dt;
    }
    if (b.x < b.r + 6) {
      b.x = b.r + 6;
      b.vx = Math.abs(b.vx);
    } else if (b.x > logicalW - b.r - 6) {
      b.x = logicalW - b.r - 6;
      b.vx = -Math.abs(b.vx);
    }
  }
  bubbles = bubbles.filter((b) => b.y > -b.r - 30 && b.y < logicalH + b.r + 40);

  // Draw iridescent bubbles
  for (const b of bubbles) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const sx = 1 + Math.sin(b.wobblePhase * 1.4) * 0.04;
    const sy = 1 - Math.sin(b.wobblePhase * 1.4) * 0.04;
    ctx.scale(sx, sy);

    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.55, `hsla(${b.hue}, 95%, 82%, 0.42)`);
    g.addColorStop(0.88, `hsla(${(b.hue + 55) % 360}, 95%, 72%, 0.58)`);
    g.addColorStop(1, `hsla(${(b.hue + 110) % 360}, 95%, 76%, 0.85)`);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Cute surprise inside
    ctx.font = `${Math.round(b.r * 0.88)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.emoji, 0, 2);

    // Gloss highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.34, -b.r * 0.34, b.r * 0.22, b.r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ======================================================
// MODE 2: KAWAII UNICORN DRESS-UP & FEEDING
// ======================================================
function drawCuteUnicorn(cx: number, cy: number, scale: number): void {
  const breathe = Math.sin(time * 3) * 3;
  const jumpOffset = Math.sin(unicornJump * Math.PI) * 38;
  const blinking = Math.sin(time * 1.7) > 0.96;

  ctx.save();
  ctx.translate(cx, cy + breathe - jumpOffset);
  ctx.scale(scale, scale);

  // Soft ground shadow
  ctx.save();
  ctx.translate(0, 112 + jumpOffset);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 86 * (1 - unicornJump * 0.25), 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ---- Wings (behind body) ----
  if (unicorn.wings !== 'none') {
    const flap = Math.sin(time * (unicornJump > 0 ? 18 : 4.5)) * 0.16;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.translate(40, 10);
      ctx.rotate(-0.18 + flap);

      if (unicorn.wings === 'angel') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(45, -55, 110, -40, 95, 5);
        ctx.bezierCurveTo(85, 22, 65, 28, 52, 24);
        ctx.bezierCurveTo(45, 38, 22, 42, 0, 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (unicorn.wings === 'butterfly') {
        const wg = ctx.createLinearGradient(0, -45, 105, 45);
        wg.addColorStop(0, '#f472b6');
        wg.addColorStop(0.5, '#c084fc');
        wg.addColorStop(1, '#38bdf8');
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        // Upper wing
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.bezierCurveTo(42, -74, 122, -45, 92, 10);
        ctx.bezierCurveTo(70, 26, 25, 20, 0, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lower wing
        ctx.beginPath();
        ctx.moveTo(4, 16);
        ctx.bezierCurveTo(55, 12, 88, 55, 48, 66);
        ctx.bezierCurveTo(22, 70, 8, 42, 4, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Wing sparkle dots
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(62, -16, 9, 0, Math.PI * 2);
        ctx.arc(46, 40, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Rainbow star wings
        const colors = ['#fb7185', '#fbbf24', '#34d399', '#38bdf8', '#c084fc'];
        colors.forEach((col, idx) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(46 + idx * 4, -22 + idx * 14, 46 - idx * 4, 12, -0.25 + idx * 0.16, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    }
  }

  // ---- Swaying Rainbow Tail ----
  ctx.save();
  ctx.translate(62, 54);
  ctx.rotate(Math.sin(time * 3.8) * 0.16);
  unicorn.maneColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(24 + i * 7, 10 + i * 8, 28, 12, 0.55, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // ---- Chubby Cute Body ----
  ctx.fillStyle = unicorn.bodyColor;
  ctx.strokeStyle = unicorn.shadeColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 52, 62, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Heart cutie mark on belly
  ctx.save();
  ctx.translate(22, 55);
  ctx.fillStyle = unicorn.maneColors[0];
  drawHeartShape(ctx, 13);
  ctx.restore();

  // ---- Cute Little Legs & Golden Hooves ----
  for (const lx of [-34, -12, 16, 38]) {
    ctx.fillStyle = unicorn.bodyColor;
    ctx.strokeStyle = unicorn.shadeColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(lx - 11, 76, 22, 34, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(lx - 11, 98, 22, 12, [0, 0, 9, 9]);
    ctx.fill();
  }

  // ---- Fluffy Rainbow Mane behind Head ----
  unicorn.maneColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(-44 - i * 4, -18 + i * 20, 22 - i * 2, 0, Math.PI * 2);
    ctx.fill();
  });

  // ---- Big Kawaii Head ----
  ctx.fillStyle = unicorn.bodyColor;
  ctx.strokeStyle = unicorn.shadeColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, -24, 58, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute Ears
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = unicorn.bodyColor;
    ctx.strokeStyle = unicorn.shadeColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, -62);
    ctx.quadraticCurveTo(54, -92, 48, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(31, -58);
    ctx.quadraticCurveTo(46, -77, 43, -47);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- Magical Golden Spiraled Unicorn Horn ----
  const hornGrad = ctx.createLinearGradient(-10, -112, 10, -64);
  hornGrad.addColorStop(0, '#fef08a');
  hornGrad.addColorStop(0.5, '#facc15');
  hornGrad.addColorStop(1, '#f472b6');
  ctx.fillStyle = hornGrad;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -116);
  ctx.lineTo(14, -68);
  ctx.quadraticCurveTo(0, -62, -14, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horn stripes
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -80);
  ctx.lineTo(9, -86);
  ctx.moveTo(-5, -94);
  ctx.lineTo(6, -99);
  ctx.stroke();

  // Forelock curls
  ctx.fillStyle = unicorn.maneColors[0];
  ctx.beginPath();
  ctx.ellipse(-18, -64, 18, 12, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = unicorn.maneColors[1];
  ctx.beginPath();
  ctx.ellipse(16, -64, 15, 10, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // ---- Big Sparkling Kawaii Eyes ----
  for (const ex of [-22, 22]) {
    if (blinking || unicornHappyTimer > 0) {
      // Happy curved smiling eyes (^ ^)
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, -20, 11, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.ellipse(ex, -22, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Iris shimmer
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(ex, -18, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Big white anime catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, -27, 4.5, 0, Math.PI * 2);
      ctx.arc(ex + 4, -18, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rosy Cheeks
  ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-36, -6, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.ellipse(36, -6, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute Nose & Mouth (opens while eating!)
  if (unicornEatTimer > 0) {
    const open = 6 + Math.abs(Math.sin(time * 18)) * 7;
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 4, 11, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-5, 0, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, 0, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }

  // ---- Head Accessories (Hat / Crown / Bow / Flower Wreath) ----
  if (unicorn.hat === 'crown') {
    ctx.save();
    ctx.translate(20, -76);
    ctx.rotate(0.24);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-20, 8);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-8, -4);
    ctx.lineTo(0, -22);
    ctx.lineTo(8, -4);
    ctx.lineTo(22, -16);
    ctx.lineTo(20, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (unicorn.hat === 'bow') {
    ctx.save();
    ctx.translate(-34, -68);
    ctx.rotate(-0.3);
    ctx.fillStyle = '#ec4899';
    ctx.strokeStyle = '#fbcfe8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-15, 0, 16, 11, -0.2, 0, Math.PI * 2);
    ctx.ellipse(15, 0, 16, 11, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (unicorn.hat === 'flowers') {
    const flowers = [
      { x: -32, y: -64, c: '#f472b6' },
      { x: -16, y: -70, c: '#fde047' },
      { x: 16, y: -70, c: '#c084fc' },
      { x: 32, y: -64, c: '#fb7185' },
    ];
    for (const fl of flowers) {
      ctx.save();
      ctx.translate(fl.x, fl.y);
      ctx.fillStyle = fl.c;
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 6, Math.sin(a) * 6, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (unicorn.hat === 'star') {
    ctx.save();
    ctx.translate(0, -120);
    ctx.rotate(Math.sin(time * 3) * 0.2);
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 16;
    drawStarShape(ctx, 18);
    ctx.restore();
  }

  ctx.restore();
}

function updateAndDrawDressUp(dt: number): void {
  // Dreamy pastel fairy meadow sky
  const bg = ctx.createLinearGradient(0, 0, 0, logicalH);
  bg.addColorStop(0, '#fce7f3');
  bg.addColorStop(0.58, '#ede9fe');
  bg.addColorStop(1, '#dcfce7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Soft pastel hills
  ctx.fillStyle = '#bbf7d0';
  ctx.beginPath();
  ctx.ellipse(logicalW * 0.25, logicalH + 20, logicalW * 0.55, 115, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.ellipse(logicalW * 0.78, logicalH + 35, logicalW * 0.58, 125, 0, 0, Math.PI * 2);
  ctx.fill();

  // Little fairy castle silhouette in distance
  ctx.save();
  ctx.translate(logicalW * 0.16, logicalH * 0.56);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
  ctx.fillRect(-26, -32, 52, 54);
  ctx.fillRect(-36, -50, 16, 72);
  ctx.fillRect(20, -50, 16, 72);
  ctx.fillRect(-10, -68, 20, 90);
  ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-39, -50); ctx.lineTo(-28, -74); ctx.lineTo(-17, -50); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(17, -50); ctx.lineTo(28, -74); ctx.lineTo(39, -50); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-14, -68); ctx.lineTo(0, -96); ctx.lineTo(14, -68); ctx.fill();
  ctx.restore();

  if (unicornJump > 0) unicornJump = Math.max(0, unicornJump - dt * 2.1);
  if (unicornHappyTimer > 0) unicornHappyTimer = Math.max(0, unicornHappyTimer - dt);
  if (unicornEatTimer > 0) unicornEatTimer = Math.max(0, unicornEatTimer - dt);

  const uScale = Math.min(1.12, Math.min(logicalW / 440, logicalH / 340));
  const ux = logicalW * 0.5;
  const uy = logicalH * 0.54;
  drawCuteUnicorn(ux, uy, uScale);

  // Flying snacks arcing into unicorn's mouth!
  for (let i = flyingSnacks.length - 1; i >= 0; i--) {
    const s = flyingSnacks[i];
    s.t += dt * 2.1;
    const t = Math.min(1, s.t);
    s.x = s.startX + (s.targetX - s.startX) * t;
    s.y = s.startY + (s.targetY - s.startY) * t - Math.sin(t * Math.PI) * 90;

    ctx.save();
    ctx.font = '44px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.emoji, s.x, s.y);
    ctx.restore();

    if (s.t >= 1) {
      flyingSnacks.splice(i, 1);
      unicornEatTimer = 1.1;
      unicornHappyTimer = 1.4;
      unicornJump = 1;
      addStars(2);
      SOUND.playYummy();
      spawnSparkles(ux, uy - 10, 24, ['#f472b6', '#fb7185', '#fde047', '#ffffff']);
    }
  }
}

function feedUnicorn(snackIdx: number): void {
  const snack = SNACKS[snackIdx];
  const ux = logicalW * 0.5;
  const uy = logicalH * 0.54;
  flyingSnacks.push({
    x: ux + (Math.random() - 0.5) * 220,
    y: logicalH - 20,
    startX: ux + (Math.random() - 0.5) * 220,
    startY: logicalH - 20,
    targetX: ux,
    targetY: uy + 4,
    t: 0,
    emoji: snack.emoji,
    label: snack.label,
  });
  showBanner(`${snack.emoji} 喂给独角兽吃${snack.label}啦！`);
  SOUND.praise(snack.praise);
}

// ======================================================
// MODE 3: MAGIC RAINBOW PIANO & NURSERY RHYMES
// ======================================================
function getPianoLayout() {
  const padX = 16;
  const gap = 8;
  const keyW = (logicalW - padX * 2 - gap * 7) / 8;
  const keyTop = logicalH * 0.44;
  const keyH = logicalH - keyTop - 18;
  return { padX, gap, keyW, keyTop, keyH };
}

function pressPianoKey(idx: number): void {
  if (idx < 0 || idx >= 8) return;
  keyPressAnim[idx] = 1;
  SOUND.playNote(SOUND.scale[idx], 0.65, 0.18);

  const { padX, gap, keyW, keyTop } = getPianoLayout();
  const kx = padX + idx * (keyW + gap) + keyW * 0.5;
  fireworks.push({
    x: kx,
    y: keyTop,
    vy: -(320 + Math.random() * 90),
    targetY: 50 + Math.random() * (keyTop - 100),
    color: PIANO_KEYS[idx].color,
  });

  const song = SONGS.find((s) => s.id === activeSongId);
  if (song && song.notes.length > 0) {
    if (song.notes[songStep] === idx) {
      addStars(1);
      songStep += 1;
      if (songStep >= song.notes.length) {
        songStep = 0;
        addStars(5);
        SOUND.playMagicSparkle();
        showBanner(`🎉 太棒啦！你弹完了一整首《${song.name}》！`);
        SOUND.praise(`哇！你把${song.name}弹得太好听啦！`, true);
        for (let i = 0; i < 6; i++) {
          spawnSparkles(
            80 + Math.random() * (logicalW - 160),
            60 + Math.random() * (keyTop - 90),
            22
          );
        }
      }
    }
  } else {
    addStars(1);
  }
}

function updateAndDrawPiano(dt: number): void {
  // Dreamy lavender twilight sky
  const bg = ctx.createLinearGradient(0, 0, 0, logicalH);
  bg.addColorStop(0, '#2e1065');
  bg.addColorStop(0.48, '#581c87');
  bg.addColorStop(1, '#fce7f3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Twinkling background stars in upper sky
  for (let i = 0; i < 24; i++) {
    const sx = (i * 89 + 30) % logicalW;
    const sy = (i * 47 + 16) % Math.max(80, logicalH * 0.4);
    const a = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.5 + i));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(sx, sy);
    ctx.fillStyle = '#fef08a';
    drawStarShape(ctx, 3 + (i % 3) * 1.5);
    ctx.restore();
  }

  // Fireworks rockets
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i];
    f.y += f.vy * dt;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 5, 0, Math.PI * 2);
    ctx.fill();
    if (f.y <= f.targetY) {
      fireworks.splice(i, 1);
      spawnSparkles(f.x, f.y, 26, [f.color, '#ffffff', '#fde047', '#fbcfe8'], 200);
    }
  }

  // Draw 8 chunky pastel rainbow keys
  const { padX, gap, keyW, keyTop, keyH } = getPianoLayout();
  const song = SONGS.find((s) => s.id === activeSongId);
  const guidedIdx = song && song.notes.length > 0 ? song.notes[songStep] : -1;

  for (let i = 0; i < 8; i++) {
    keyPressAnim[i] = Math.max(0, keyPressAnim[i] - dt * 4.2);
    const k = PIANO_KEYS[i];
    const x = padX + i * (keyW + gap);
    const pressY = keyPressAnim[i] * 10;
    const isGuided = i === guidedIdx;

    ctx.save();
    if (isGuided) {
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 22;
    }

    const kg = ctx.createLinearGradient(x, keyTop, x, keyTop + keyH);
    kg.addColorStop(0, isGuided ? '#ffffff' : k.light);
    kg.addColorStop(0.28, k.color);
    kg.addColorStop(1, k.color);
    ctx.fillStyle = kg;
    ctx.strokeStyle = isGuided ? '#fef08a' : '#ffffff';
    ctx.lineWidth = isGuided ? 4 : 2.5;

    ctx.beginPath();
    ctx.roundRect(x, keyTop + pressY, keyW, keyH - pressY, 18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cute animal face & note label
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.min(30, Math.round(keyW * 0.5))}px "Segoe UI Emoji", sans-serif`;
    ctx.fillText(k.face, x + keyW * 0.5, keyTop + pressY + keyH * 0.42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px "Segoe UI", sans-serif';
    ctx.fillText(k.label, x + keyW * 0.5, keyTop + pressY + keyH * 0.78);
    ctx.restore();

    // Bouncing Golden Star (+ sing-along lyric character!) above the next note to play
    if (isGuided) {
      const bounce = Math.abs(Math.sin(time * 5.5)) * 16;
      const starY = keyTop - 28 - bounce;
      ctx.save();
      ctx.translate(x + keyW * 0.5, starY);
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 18;
      drawStarShape(ctx, 22);
      ctx.shadowBlur = 0;

      const lyricChar = song?.lyrics?.[songStep];
      if (lyricChar) {
        ctx.fillStyle = '#78350f';
        ctx.font = '900 15px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lyricChar, 0, 1);
      }
      ctx.restore();
    }
  }
}

// ======================================================
// MODE 4: MAGIC GLITTER PAINTER
// ======================================================
function setPaintFullscreen(enable: boolean): void {
  if (isPaintFullscreen === enable) return;
  isPaintFullscreen = enable;
  unicornAppEl.classList.toggle('is-paint-fullscreen', enable);
  btnExitFullscreen.classList.toggle('hidden', !enable);

  if (enable) {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        // Fallback to viewport-filling CSS fullscreen seamlessly
      });
    }
    showBanner('✨ 全屏画板模式！尽情画画吧 🎨');
  } else {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  renderModeControls();
  // Re-measure canvas on next animation frame after layout settles
  requestAnimationFrame(() => resizeCanvases());
}

function clearPaintCanvas(): void {
  paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintCtx.clearRect(0, 0, logicalW, logicalH);
  SOUND.playMagicSparkle();
  spawnSparkles(logicalW * 0.5, logicalH * 0.5, 34);
  showBanner('✨ 画板变干净啦，再画一幅新画吧！');
}

function paintStrokeAt(x: number, y: number, isStart: boolean): void {
  paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (brushKind === 'sticker') {
    if (!isStart) return;
    paintCtx.save();
    paintCtx.font = '46px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    paintCtx.textAlign = 'center';
    paintCtx.textBaseline = 'middle';
    paintCtx.fillText(selectedSticker, x, y);
    paintCtx.restore();
    spawnSparkles(x, y, 14);
    SOUND.playBubblePop(Math.floor(Math.random() * 7));
    addStars(1);
    return;
  }

  if (brushKind === 'rainbow') {
    paintHue = (paintHue + 4.5) % 360;
    paintCtx.save();
    paintCtx.lineCap = 'round';
    paintCtx.lineJoin = 'round';
    paintCtx.lineWidth = 14;
    paintCtx.strokeStyle = `hsl(${paintHue}, 95%, 68%)`;
    paintCtx.shadowColor = `hsl(${paintHue}, 95%, 72%)`;
    paintCtx.shadowBlur = 12;
    paintCtx.beginPath();
    if (isStart) {
      paintCtx.moveTo(x - 0.5, y);
      paintCtx.lineTo(x + 0.5, y);
    } else {
      paintCtx.moveTo(lastPaintX, lastPaintY);
      paintCtx.lineTo(x, y);
    }
    paintCtx.stroke();
    paintCtx.restore();
  } else if (brushKind === 'star') {
    if (!isStart && Math.hypot(x - lastPaintX, y - lastPaintY) < 18) return;
    paintHue = (paintHue + 28) % 360;
    paintCtx.save();
    paintCtx.translate(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14);
    paintCtx.rotate(Math.random() * Math.PI);
    paintCtx.fillStyle = `hsl(${paintHue}, 96%, 74%)`;
    paintCtx.shadowColor = '#ffffff';
    paintCtx.shadowBlur = 10;
    drawStarShape(paintCtx, 10 + Math.random() * 10);
    paintCtx.restore();
    spawnSparkles(x, y, 4, [`hsl(${paintHue}, 95%, 75%)`, '#ffffff'], 70);
  }

  lastPaintX = x;
  lastPaintY = y;

  const now = performance.now();
  if (now - paintSoundThrottle > 120) {
    paintSoundThrottle = now;
    SOUND.playBrushTwinkle();
  }
}

function drawPaintBackdrop(): void {
  const g = ctx.createLinearGradient(0, 0, 0, logicalH);
  if (paintNightBg) {
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.55, '#3b0764');
    g.addColorStop(1, '#4c1d95');
  } else {
    g.addColorStop(0, '#fffdf7');
    g.addColorStop(1, '#fdf2f8');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, logicalW, logicalH);

  if (paintNightBg) {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.35)';
    for (let i = 0; i < 20; i++) {
      const sx = (i * 97 + 23) % logicalW;
      const sy = (i * 59 + 19) % logicalH;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ======================================================
// SHARED PARTICLES & MAIN LOOP
// ======================================================
function updateAndDrawParticles(dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    p.rot += dt * 4;

    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    const sz = p.size * (0.45 + 0.55 * alpha);
    if (p.shape === 'star') drawStarShape(ctx, sz);
    else if (p.shape === 'heart') drawHeartShape(ctx, sz);
    else {
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

let lastFrame = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.033, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  time += dt;

  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) bannerEl.classList.add('hidden');
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (currentMode === 'bubbles') {
    updateAndDrawBubbles(dt);
  } else if (currentMode === 'dressup') {
    updateAndDrawDressUp(dt);
  } else if (currentMode === 'cake') {
    cakeMode.updateAndDraw(ctx, dt, time);
  } else if (currentMode === 'bath') {
    bathMode.updateAndDraw(ctx, dt, time);
  } else if (currentMode === 'eggs') {
    eggsMode.updateAndDraw(ctx, dt, time);
  } else if (currentMode === 'piano') {
    updateAndDrawPiano(dt);
  } else {
    drawPaintBackdrop();
  }

  updateAndDrawParticles(dt);
  requestAnimationFrame(loop);
}

// ======================================================
// MODE CONTROLS BAR (BIG CHUNKY ICON BUTTONS)
// ======================================================
function renderModeControls(): void {
  modeControls.innerHTML = '';

  if (currentMode === 'bubbles') {
    const btnShower = document.createElement('button');
    btnShower.className = 'fun-pill rainbow-pill';
    btnShower.textContent = '🌈 点我下彩虹泡泡雨！';
    btnShower.addEventListener('click', () => {
      SOUND.unlock();
      triggerRainbowCloudShower();
    });
    modeControls.appendChild(btnShower);
  } else if (currentMode === 'dressup') {
    // Sub-category switcher + big option chips
    const tabs: { id: typeof dressSubTab; label: string }[] = [
      { id: 'coat', label: '🎨 毛色' },
      { id: 'hat', label: '👑 头饰' },
      { id: 'wings', label: '🦋 翅膀' },
      { id: 'snack', label: '🍓 喂零食' },
    ];
    const rowTop = document.createElement('div');
    rowTop.className = 'ctrl-row-wrap';
    for (const t of tabs) {
      const b = document.createElement('button');
      b.className = `sub-tab${dressSubTab === t.id ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        SOUND.unlock();
        dressSubTab = t.id;
        SOUND.playBrushTwinkle();
        renderModeControls();
      });
      rowTop.appendChild(b);
    }

    const photoBtn = document.createElement('button');
    photoBtn.className = 'sub-tab photo-btn';
    photoBtn.textContent = '📸 魔法合影';
    photoBtn.addEventListener('click', () => {
      SOUND.unlock();
      unicornJump = 1;
      unicornHappyTimer = 2.0;
      addStars(3);
      SOUND.playMagicSparkle();
      showBanner('📸 咔嚓！小独角兽真是太漂亮啦！✨');
      SOUND.praise('哇！你打扮的独角兽真漂亮呀！', true);
      spawnSparkles(logicalW * 0.5, logicalH * 0.48, 42);
    });
    rowTop.appendChild(photoBtn);
    modeControls.appendChild(rowTop);

    const rowOpts = document.createElement('div');
    rowOpts.className = 'ctrl-row-wrap';

    if (dressSubTab === 'coat') {
      COAT_PRESETS.forEach((c) => {
        const b = document.createElement('button');
        b.className = `choice-btn${unicorn.bodyColor === c.body ? ' active' : ''}`;
        b.innerHTML = `<span class="swatch" style="background:${c.swatch}"></span>${c.name}`;
        b.addEventListener('click', () => {
          SOUND.unlock();
          unicorn.bodyColor = c.body;
          unicorn.shadeColor = c.shade;
          unicorn.maneColors = [...c.mane];
          unicornJump = 0.8;
          unicornHappyTimer = 0.8;
          SOUND.playMagicSparkle();
          spawnSparkles(logicalW * 0.5, logicalH * 0.5, 22);
          renderModeControls();
        });
        rowOpts.appendChild(b);
      });
    } else if (dressSubTab === 'hat') {
      const hats: { id: UnicornStyle['hat']; label: string }[] = [
        { id: 'crown', label: '👑 小皇冠' },
        { id: 'bow', label: '🎀 蝴蝶结' },
        { id: 'flowers', label: '🌸 鲜花环' },
        { id: 'star', label: '⭐ 魔法星' },
      ];
      hats.forEach((h) => {
        const b = document.createElement('button');
        b.className = `choice-btn${unicorn.hat === h.id ? ' active' : ''}`;
        b.textContent = h.label;
        b.addEventListener('click', () => {
          SOUND.unlock();
          unicorn.hat = h.id;
          unicornJump = 0.7;
          SOUND.playBubblePop(4);
          spawnSparkles(logicalW * 0.5, logicalH * 0.32, 20);
          renderModeControls();
        });
        rowOpts.appendChild(b);
      });
    } else if (dressSubTab === 'wings') {
      const wings: { id: UnicornStyle['wings']; label: string }[] = [
        { id: 'butterfly', label: '🦋 彩蝶翼' },
        { id: 'angel', label: '🪽 天使翼' },
        { id: 'rainbow', label: '🌈 彩虹翼' },
        { id: 'none', label: '✨ 不戴翅膀' },
      ];
      wings.forEach((w) => {
        const b = document.createElement('button');
        b.className = `choice-btn${unicorn.wings === w.id ? ' active' : ''}`;
        b.textContent = w.label;
        b.addEventListener('click', () => {
          SOUND.unlock();
          unicorn.wings = w.id;
          unicornJump = 0.9;
          SOUND.playMagicSparkle();
          spawnSparkles(logicalW * 0.5, logicalH * 0.5, 24);
          renderModeControls();
        });
        rowOpts.appendChild(b);
      });
    } else {
      SNACKS.forEach((s, idx) => {
        const b = document.createElement('button');
        b.className = 'choice-btn snack-btn';
        b.textContent = `${s.emoji} ${s.label}`;
        b.addEventListener('click', () => {
          SOUND.unlock();
          feedUnicorn(idx);
        });
        rowOpts.appendChild(b);
      });
    }
    modeControls.appendChild(rowOpts);
  } else if (currentMode === 'cake') {
    cakeMode.renderControls(modeControls);
  } else if (currentMode === 'bath') {
    bathMode.renderControls(modeControls);
  } else if (currentMode === 'eggs') {
    eggsMode.renderControls(modeControls);
  } else if (currentMode === 'piano') {
    const row = document.createElement('div');
    row.className = 'ctrl-row-wrap';
    SONGS.forEach((s) => {
      const b = document.createElement('button');
      b.className = `choice-btn${activeSongId === s.id ? ' active' : ''}`;
      b.textContent = `${s.icon} ${s.name}`;
      b.addEventListener('click', () => {
        SOUND.unlock();
        activeSongId = s.id;
        songStep = 0;
        SOUND.playBrushTwinkle();
        if (s.notes.length > 0) {
          showBanner(`⭐ 跟着亮晶晶的星星弹《${s.name}》吧！`);
        } else {
          showBanner('🎵 随便敲琴键放烟花吧！');
        }
        renderModeControls();
      });
      row.appendChild(b);
    });
    modeControls.appendChild(row);
  } else {
    // Paint toolbar
    const row = document.createElement('div');
    row.className = 'ctrl-row-wrap';

    const tools: { id: BrushKind; label: string }[] = [
      { id: 'rainbow', label: '🌈 彩虹笔' },
      { id: 'star', label: '⭐ 星星棒' },
      { id: 'sticker', label: `${selectedSticker} 贴纸印章` },
    ];
    tools.forEach((t) => {
      const b = document.createElement('button');
      b.className = `choice-btn${brushKind === t.id ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        SOUND.unlock();
        if (t.id === 'sticker' && brushKind === 'sticker') {
          const next = (STICKERS.indexOf(selectedSticker) + 1) % STICKERS.length;
          selectedSticker = STICKERS[next];
        }
        brushKind = t.id;
        SOUND.playBrushTwinkle();
        renderModeControls();
      });
      row.appendChild(b);
    });

    const bgToggle = document.createElement('button');
    bgToggle.className = 'choice-btn';
    bgToggle.textContent = paintNightBg ? '🌙 星空纸' : '☀️ 奶油纸';
    bgToggle.addEventListener('click', () => {
      SOUND.unlock();
      paintNightBg = !paintNightBg;
      SOUND.playBrushTwinkle();
      renderModeControls();
    });
    row.appendChild(bgToggle);

    const clearBtn = document.createElement('button');
    clearBtn.className = 'choice-btn clear-btn';
    clearBtn.textContent = '🫧 清空重画';
    clearBtn.addEventListener('click', () => {
      SOUND.unlock();
      clearPaintCanvas();
    });
    row.appendChild(clearBtn);

    const fsBtn = document.createElement('button');
    fsBtn.className = 'choice-btn fs-btn';
    fsBtn.textContent = isPaintFullscreen ? '🗗 退出全屏' : '⛶ 全屏画板';
    fsBtn.addEventListener('click', () => {
      SOUND.unlock();
      SOUND.playBrushTwinkle();
      setPaintFullscreen(!isPaintFullscreen);
    });
    row.appendChild(fsBtn);

    modeControls.appendChild(row);

    if (brushKind === 'sticker') {
      const stickerRow = document.createElement('div');
      stickerRow.className = 'ctrl-row-wrap';
      STICKERS.forEach((st) => {
        const sb = document.createElement('button');
        sb.className = `sticker-chip${selectedSticker === st ? ' active' : ''}`;
        sb.textContent = st;
        sb.addEventListener('click', () => {
          SOUND.unlock();
          selectedSticker = st;
          SOUND.playBrushTwinkle();
          renderModeControls();
        });
        stickerRow.appendChild(sb);
      });
      modeControls.appendChild(stickerRow);
    }
  }
}

function setMode(mode: Mode): void {
  SOUND.unlock();
  if (mode !== 'paint' && isPaintFullscreen) {
    setPaintFullscreen(false);
  }
  if (mode !== 'cake') {
    SOUND.stopBirthdaySong();
  }
  currentMode = mode;
  paintCanvas.classList.toggle('hidden', mode !== 'paint');
  navButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  SOUND.playBrushTwinkle();
  renderModeControls();

  if (mode === 'bubbles') {
    showBanner('🫧 点破彩虹泡泡，收集星星吧！');
  } else if (mode === 'dressup') {
    unicornJump = 0.8;
    showBanner('🦄 给小独角兽换漂亮衣服、喂小零食吧！');
  } else if (mode === 'cake') {
    cakeMode.onEnter();
  } else if (mode === 'bath') {
    bathMode.onEnter();
  } else if (mode === 'eggs') {
    eggsMode.onEnter();
  } else if (mode === 'piano') {
    songStep = 0;
    showBanner('🎹 跟着闪亮星星敲琴键，就能弹儿歌放烟花！');
  } else {
    showBanner('🎨 用手指或鼠标画彩虹和撒星星吧！');
  }
}

// ---- Pointer & Touch Interaction ----
function getCanvasCoords(e: PointerEvent): { x: number; y: number } {
  const rect = stageCanvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * logicalW,
    y: ((e.clientY - rect.top) / rect.height) * logicalH,
  };
}

let lastSwipedPianoKey = -1;

stageCanvas.addEventListener('pointerdown', (e) => {
  SOUND.unlock();
  const { x, y } = getCanvasCoords(e);

  if (currentMode === 'bubbles') {
    popBubbleAt(x, y);
  } else if (currentMode === 'cake') {
    cakeMode.onPointerDown(x, y);
  } else if (currentMode === 'bath') {
    bathMode.onPointerDown(x, y);
  } else if (currentMode === 'eggs') {
    eggsMode.onPointerDown(x, y);
  } else if (currentMode === 'dressup') {
    // Tapping the unicorn makes her giggle & jump with hearts!
    unicornJump = 1;
    unicornHappyTimer = 1.1;
    addStars(1);
    SOUND.playBubblePop(Math.floor(Math.random() * 7));
    spawnSparkles(x, y, 20, ['#f472b6', '#fde047', '#c084fc', '#ffffff']);
    SOUND.praise('嘻嘻，好痒呀！');
  } else if (currentMode === 'piano') {
    const { padX, gap, keyW, keyTop } = getPianoLayout();
    if (y >= keyTop - 10) {
      const idx = Math.floor((x - padX) / (keyW + gap));
      if (idx >= 0 && idx < 8) {
        lastSwipedPianoKey = idx;
        pressPianoKey(idx);
      }
    } else {
      // Tapping the night sky directly bursts a star firework!
      spawnSparkles(x, y, 22);
      SOUND.playBubblePop(Math.floor(Math.random() * 7));
    }
  }
});

stageCanvas.addEventListener('pointermove', (e) => {
  if (e.buttons === 0 && e.pointerType === 'mouse') return;
  const { x, y } = getCanvasCoords(e);
  if (currentMode === 'bubbles') {
    // Swiping across bubbles pops them effortlessly for 4-year-olds!
    for (const b of bubbles) {
      if (Math.hypot(x - b.x, y - b.y) <= b.r) {
        popBubbleAt(x, y);
        break;
      }
    }
  } else if (currentMode === 'bath') {
    bathMode.onPointerMove(x, y);
  } else if (currentMode === 'piano') {
    const { padX, gap, keyW, keyTop } = getPianoLayout();
    if (y >= keyTop) {
      const idx = Math.floor((x - padX) / (keyW + gap));
      if (idx >= 0 && idx < 8 && idx !== lastSwipedPianoKey) {
        lastSwipedPianoKey = idx;
        pressPianoKey(idx);
      }
    }
  }
});

stageCanvas.addEventListener('pointerup', () => {
  lastSwipedPianoKey = -1;
  bathMode.onPointerUp();
});
stageCanvas.addEventListener('pointercancel', () => {
  lastSwipedPianoKey = -1;
  bathMode.onPointerUp();
});

paintCanvas.addEventListener('pointerdown', (e) => {
  SOUND.unlock();
  isPainting = true;
  paintCanvas.setPointerCapture(e.pointerId);
  const { x, y } = getCanvasCoords(e);
  paintStrokeAt(x, y, true);
});

paintCanvas.addEventListener('pointermove', (e) => {
  if (!isPainting) return;
  const { x, y } = getCanvasCoords(e);
  paintStrokeAt(x, y, false);
});

const stopPaint = () => {
  isPainting = false;
};
paintCanvas.addEventListener('pointerup', stopPaint);
paintCanvas.addEventListener('pointercancel', stopPaint);

// ---- Navigation & Sound Toggles ----
navButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode as Mode | undefined;
    if (mode) setMode(mode);
  });
});

btnMute.addEventListener('click', () => {
  const muted = SOUND.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
});

btnVoice.addEventListener('click', () => {
  const on = SOUND.toggleVoice();
  btnVoice.textContent = on ? '🗣️ 语音开' : '🤫 语音关';
});

btnExitFullscreen.addEventListener('click', () => {
  SOUND.unlock();
  SOUND.playBrushTwinkle();
  setPaintFullscreen(false);
});

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && isPaintFullscreen) {
    isPaintFullscreen = false;
    unicornAppEl.classList.remove('is-paint-fullscreen');
    btnExitFullscreen.classList.add('hidden');
    renderModeControls();
    requestAnimationFrame(() => resizeCanvases());
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isPaintFullscreen) {
    setPaintFullscreen(false);
  }
});

window.addEventListener('resize', resizeCanvases);
resizeCanvases();

// Pre-seed several cheerful bubbles immediately on start
for (let i = 0; i < 6; i++) {
  spawnBubble(false);
  bubbles[bubbles.length - 1].y = 140 + Math.random() * (logicalH - 180);
}

renderModeControls();
showBanner('🦄 欢迎来到独角兽魔法乐园！点泡泡玩吧 ✨');
requestAnimationFrame(loop);
