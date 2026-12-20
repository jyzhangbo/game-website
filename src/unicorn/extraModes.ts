import { MagicSound } from './sound';

export interface ExtraModeHost {
  sound: MagicSound;
  getSize: () => { w: number; h: number };
  addStars: (n?: number) => void;
  showBanner: (text: string) => void;
  spawnSparkles: (x: number, y: number, count: number, palette?: string[], speedMax?: number) => void;
  drawStarShape: (ctx: CanvasRenderingContext2D, r: number) => void;
  drawHeartShape: (ctx: CanvasRenderingContext2D, r: number) => void;
  rerenderControls: () => void;
}

// ======================================================
// MODE 5: 🎂 梦幻做蛋糕 (PRINCESS CAKE BAKERY)
// ======================================================
interface CakeTopping {
  rx: number; // relative to center X (-1..1)
  ry: number; // relative to cake top/base
  emoji: string;
  bounce: number;
}

interface CakeFlavor {
  name: string;
  body: string;
  shade: string;
  icing: string;
  swatch: string;
}

const CAKE_FLAVORS: CakeFlavor[] = [
  { name: '草莓粉', body: '#fbcfe8', shade: '#f472b6', icing: '#fff1f2', swatch: '#f9a8d4' },
  { name: '香草奶', body: '#fef3c7', shade: '#fbbf24', icing: '#ffffff', swatch: '#fde68a' },
  { name: '巧克力', body: '#a16207', shade: '#713f12', icing: '#fde68a', swatch: '#92400e' },
  { name: '蓝莓紫', body: '#e9d5ff', shade: '#a855f7', icing: '#faf5ff', swatch: '#c084fc' },
  { name: '抹茶绿', body: '#bbf7d0', shade: '#4ade80', icing: '#f0fdf4', swatch: '#86efac' },
];

const TOPPING_CHOICES = [
  { emoji: '🍓', label: '草莓' },
  { emoji: '🍒', label: '樱桃' },
  { emoji: '🌸', label: '糖花' },
  { emoji: '💖', label: '爱心' },
  { emoji: '🍪', label: '曲奇' },
  { emoji: '🦄', label: '独角兽' },
];

export class CakeMode {
  private host: ExtraModeHost;
  private subTab: 'flavor' | 'topping' | 'candle' = 'topping';
  private flavorIdx = 0;
  private tiers = 2; // 1..3
  private hasSprinkles = true;
  private selectedTopping = '🍓';
  private toppings: CakeTopping[] = [];
  private candlesLit: boolean[] = [true, true, true];
  private hasCandles = false;
  private cakeBounce = 0;

  constructor(host: ExtraModeHost) {
    this.host = host;
    // Start with a few cheerful strawberries already on the cake
    this.toppings = [
      { rx: -55, ry: -68, emoji: '🍓', bounce: 0 },
      { rx: 0, ry: -72, emoji: '🍒', bounce: 0 },
      { rx: 55, ry: -68, emoji: '🍓', bounce: 0 },
    ];
  }

  public onEnter(): void {
    this.cakeBounce = 0.8;
    this.host.showBanner('🎂 点蛋糕放上草莓和糖果，还可以插蜡烛许愿哦！');
  }

  public onPointerDown(x: number, y: number): void {
    const { w, h } = this.host.getSize();
    const cx = w * 0.5;
    const baseY = h * 0.8;
    const topY = baseY - this.tiers * 62 - 22;

    // If candles are lit and user taps near candle area -> blow them out!
    if (this.hasCandles && this.candlesLit.some(Boolean) && Math.abs(x - cx) < 110 && y < topY + 20 && y > topY - 85) {
      this.blowCandles();
      return;
    }

    // Place topping on the cake surface
    const maxW = 138;
    if (Math.abs(x - cx) <= maxW && y <= baseY + 8 && y >= topY - 12) {
      this.toppings.push({
        rx: x - cx,
        ry: y - baseY,
        emoji: this.selectedTopping,
        bounce: 1,
      });
      if (this.toppings.length > 36) this.toppings.shift();
      this.cakeBounce = 0.45;
      this.host.addStars(1);
      this.host.sound.playBubblePop(this.toppings.length);
      this.host.spawnSparkles(x, y, 12, ['#f472b6', '#fde047', '#ffffff', '#c084fc']);
    } else {
      this.host.spawnSparkles(x, y, 8);
      this.host.sound.playBrushTwinkle();
    }
  }

  private blowCandles(): void {
    if (!this.hasCandles) {
      this.hasCandles = true;
      this.candlesLit = [true, true, true];
      this.host.sound.playMagicSparkle();
      this.host.showBanner('🕯️ 蜡烛点亮啦！快点蜡烛或点“吹蜡烛”许愿吧！');
      this.host.rerenderControls();
      return;
    }
    if (this.candlesLit.every((v) => !v)) {
      this.candlesLit = [true, true, true];
      this.host.sound.playMagicSparkle();
      this.host.showBanner('🕯️ 蜡烛又点亮啦！');
      this.host.rerenderControls();
      return;
    }

    this.candlesLit = [false, false, false];
    this.cakeBounce = 1;
    const { w, h } = this.host.getSize();
    this.host.addStars(5);
    this.host.sound.playBirthdayChime();
    this.host.showBanner('🎉 生日快乐！小公主快许个美美的愿望吧！✨');
    this.host.sound.praise('生日快乐！小公主快许个愿吧！', true);
    for (let i = 0; i < 4; i++) {
      this.host.spawnSparkles(
        w * (0.25 + i * 0.17),
        h * (0.22 + (i % 2) * 0.14),
        24,
        ['#f472b6', '#facc15', '#38bdf8', '#c084fc', '#4ade80', '#ffffff'],
        220
      );
    }
    this.host.rerenderControls();
  }

  public updateAndDraw(ctx: CanvasRenderingContext2D, dt: number, time: number): void {
    const { w, h } = this.host.getSize();
    if (this.cakeBounce > 0) this.cakeBounce = Math.max(0, this.cakeBounce - dt * 3);

    // Warm pastel bakery backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#fff1f2');
    bg.addColorStop(0.6, '#fef9c3');
    bg.addColorStop(1, '#fce7f3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Cute hanging party bunting flags along top
    const flagColors = ['#f472b6', '#fbbf24', '#38bdf8', '#c084fc', '#4ade80'];
    const flagCount = Math.ceil(w / 54);
    for (let i = 0; i < flagCount; i++) {
      const fx = i * 54;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.lineTo(fx + 54, 0);
      ctx.lineTo(fx + 27, 34 + Math.sin(time * 2 + i) * 3);
      ctx.closePath();
      ctx.fill();
    }

    // Sweet pastel tablecloth
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(0, h * 0.81, w, h * 0.19);
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(0, h * 0.81, w, 8);

    const cx = w * 0.5;
    const baseY = h * 0.8;
    const scaleY = 1 + Math.sin(this.cakeBounce * Math.PI) * 0.05;

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(1, scaleY);

    // Golden Cake Stand
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 14, 155, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.ellipse(0, 10, 140, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const fl = CAKE_FLAVORS[this.flavorIdx];
    const tierWidths = [240, 182, 128];
    const tierH = 62;

    for (let t = 0; t < this.tiers; t++) {
      const tw = tierWidths[t];
      const ty = -t * tierH;

      // Cake sponge body
      ctx.fillStyle = fl.body;
      ctx.strokeStyle = fl.shade;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, ty - tierH, tw, tierH, 16);
      ctx.fill();
      ctx.stroke();

      // Wavy cream frosting drips along top of each tier
      ctx.fillStyle = fl.icing;
      ctx.beginPath();
      ctx.roundRect(-tw / 2 - 2, ty - tierH - 2, tw + 4, 22, 12);
      ctx.fill();

      const dripCount = Math.floor(tw / 24);
      for (let d = 0; d < dripCount; d++) {
        const dx = -tw / 2 + 12 + d * (tw / dripCount);
        const dh = 14 + ((d * 7 + t * 5) % 14);
        ctx.beginPath();
        ctx.arc(dx, ty - tierH + 16 + dh * 0.35, 9.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rainbow sugar sprinkles!
      if (this.hasSprinkles) {
        const spColors = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7', '#4ade80'];
        for (let s = 0; s < 14; s++) {
          const sx = -tw * 0.42 + ((s * 37 + t * 19) % Math.round(tw * 0.84));
          const sy = ty - tierH + 12 + ((s * 13) % 28);
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(s * 0.7);
          ctx.fillStyle = spColors[(s + t) % spColors.length];
          ctx.beginPath();
          ctx.roundRect(-4, -2, 8, 4, 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Birthday Candles on top tier!
    const topY = -this.tiers * tierH;
    if (this.hasCandles) {
      const candleXs = [-34, 0, 34];
      const candleCols = ['#f472b6', '#38bdf8', '#c084fc'];
      candleXs.forEach((kx, idx) => {
        ctx.fillStyle = candleCols[idx];
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(kx - 7, topY - 48, 14, 48, 5);
        ctx.fill();
        ctx.stroke();

        // Stripes
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(kx - 6, topY - 36, 12, 5);
        ctx.fillRect(kx - 6, topY - 20, 12, 5);

        if (this.candlesLit[idx]) {
          // Flickering golden flame
          const sway = Math.sin(time * 14 + idx * 2) * 2.5;
          ctx.save();
          ctx.translate(kx + sway * 0.4, topY - 58);
          const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
          fg.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          fg.addColorStop(0.5, 'rgba(251, 146, 60, 0.5)');
          fg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.quadraticCurveTo(9, 0, 0, 10);
          ctx.quadraticCurveTo(-9, 0, 0, -14);
          ctx.fill();

          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.ellipse(0, 1, 3.5, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
    }

    // Placed Toppings
    for (const tp of this.toppings) {
      if (tp.bounce > 0) tp.bounce = Math.max(0, tp.bounce - dt * 4);
      const s = 1 + Math.sin(tp.bounce * Math.PI) * 0.35;
      ctx.save();
      ctx.translate(tp.rx, tp.ry);
      ctx.scale(s, s);
      ctx.font = '32px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tp.emoji, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  public renderControls(container: HTMLElement): void {
    const rowTop = document.createElement('div');
    rowTop.className = 'ctrl-row-wrap';

    const tabs: { id: 'flavor' | 'topping' | 'candle'; label: string }[] = [
      { id: 'topping', label: '🍓 放水果糖果' },
      { id: 'flavor', label: '🍰 蛋糕口味与层数' },
      { id: 'candle', label: '🕯️ 蜡烛与许愿' },
    ];
    for (const t of tabs) {
      const b = document.createElement('button');
      b.className = `sub-tab${this.subTab === t.id ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        this.host.sound.unlock();
        this.subTab = t.id;
        this.host.sound.playBrushTwinkle();
        this.host.rerenderControls();
      });
      rowTop.appendChild(b);
    }
    container.appendChild(rowTop);

    const rowOpts = document.createElement('div');
    rowOpts.className = 'ctrl-row-wrap';

    if (this.subTab === 'topping') {
      for (const tp of TOPPING_CHOICES) {
        const b = document.createElement('button');
        b.className = `choice-btn${this.selectedTopping === tp.emoji ? ' active' : ''}`;
        b.textContent = `${tp.emoji} ${tp.label}`;
        b.addEventListener('click', () => {
          this.host.sound.unlock();
          this.selectedTopping = tp.emoji;
          this.host.sound.playBrushTwinkle();
          this.host.rerenderControls();
        });
        rowOpts.appendChild(b);
      }
      const clearTp = document.createElement('button');
      clearTp.className = 'choice-btn clear-btn';
      clearTp.textContent = '🫧 重摆水果';
      clearTp.addEventListener('click', () => {
        this.host.sound.unlock();
        this.toppings = [];
        this.host.sound.playBrushTwinkle();
      });
      rowOpts.appendChild(clearTp);
    } else if (this.subTab === 'flavor') {
      CAKE_FLAVORS.forEach((f, idx) => {
        const b = document.createElement('button');
        b.className = `choice-btn${this.flavorIdx === idx ? ' active' : ''}`;
        b.innerHTML = `<span class="swatch" style="background:${f.swatch}"></span>${f.name}`;
        b.addEventListener('click', () => {
          this.host.sound.unlock();
          this.flavorIdx = idx;
          this.cakeBounce = 0.7;
          this.host.sound.playBubblePop(idx);
          this.host.rerenderControls();
        });
        rowOpts.appendChild(b);
      });
      const tierBtn = document.createElement('button');
      tierBtn.className = 'choice-btn snack-btn';
      tierBtn.textContent = `🎂 ${this.tiers}层蛋糕 (点我换)`;
      tierBtn.addEventListener('click', () => {
        this.host.sound.unlock();
        this.tiers = (this.tiers % 3) + 1;
        this.cakeBounce = 0.9;
        this.host.sound.playMagicSparkle();
        this.host.rerenderControls();
      });
      rowOpts.appendChild(tierBtn);
    } else {
      const toggleCandles = document.createElement('button');
      toggleCandles.className = 'choice-btn';
      toggleCandles.textContent = this.hasCandles ? '🕯️ 重新点燃蜡烛' : '🕯️ 插上生日蜡烛';
      toggleCandles.addEventListener('click', () => {
        this.host.sound.unlock();
        this.hasCandles = true;
        this.candlesLit = [true, true, true];
        this.cakeBounce = 0.7;
        this.host.sound.playMagicSparkle();
        this.host.showBanner('🕯️ 生日蜡烛点亮啦！快吹灭许愿吧！');
        this.host.rerenderControls();
      });
      rowOpts.appendChild(toggleCandles);

      const blowBtn = document.createElement('button');
      blowBtn.className = 'choice-btn snack-btn';
      blowBtn.textContent = '🌬️ 吹蜡烛许愿！';
      blowBtn.addEventListener('click', () => {
        this.host.sound.unlock();
        this.blowCandles();
      });
      rowOpts.appendChild(blowBtn);

      const sprBtn = document.createElement('button');
      sprBtn.className = `choice-btn${this.hasSprinkles ? ' active' : ''}`;
      sprBtn.textContent = this.hasSprinkles ? '✨ 彩虹糖针：开' : '✨ 撒彩虹糖针';
      sprBtn.addEventListener('click', () => {
        this.host.sound.unlock();
        this.hasSprinkles = !this.hasSprinkles;
        this.host.sound.playBrushTwinkle();
        this.host.rerenderControls();
      });
      rowOpts.appendChild(sprBtn);
    }

    container.appendChild(rowOpts);
  }
}

// ======================================================
// MODE 6: 🐱 萌宠泡泡浴 (CUTE PET BUBBLE BATH)
// ======================================================
type BathTool = 'soap' | 'shower' | 'dryer';
type PetType = 'kitty' | 'bunny' | 'puppy';

interface FoamBlob {
  rx: number;
  ry: number;
  r: number;
  hue: number;
}

interface WaterDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export class BathMode {
  private host: ExtraModeHost;
  private pet: PetType = 'kitty';
  private tool: BathTool = 'soap';
  private foam: FoamBlob[] = [];
  private droplets: WaterDrop[] = [];
  private wetness = 0; // 0..1
  private cleanSparkleTimer = 0;
  private petHappy = 0;
  private isRubbing = false;
  private pointerX = 0;
  private pointerY = 0;
  private soundThrottle = 0;

  constructor(host: ExtraModeHost) {
    this.host = host;
  }

  public onEnter(): void {
    this.petHappy = 1;
    this.host.showBanner('🧼 先抹香皂起泡泡，再用花洒冲干净，最后吹风机吹干哦！');
  }

  public onPointerDown(x: number, y: number): void {
    this.isRubbing = true;
    this.pointerX = x;
    this.pointerY = y;
    this.applyToolAt(x, y);
  }

  public onPointerMove(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
    if (!this.isRubbing) return;
    this.applyToolAt(x, y);
  }

  public onPointerUp(): void {
    this.isRubbing = false;
  }

  private applyToolAt(x: number, y: number): void {
    const { w, h } = this.host.getSize();
    const cx = w * 0.5;
    const cy = h * 0.54;
    const dist = Math.hypot(x - cx, y - cy);
    const now = performance.now();

    if (this.tool === 'soap') {
      if (dist < 165) {
        if (this.foam.length >= 95) {
          this.foam.shift();
        }
        this.foam.push({
          rx: x - cx + (Math.random() - 0.5) * 24,
          ry: y - cy + (Math.random() - 0.5) * 24,
          r: 14 + Math.random() * 16,
          hue: 185 + Math.random() * 155,
        });
        this.petHappy = 0.9;
        if (now - this.soundThrottle > 105) {
          this.soundThrottle = now;
          this.host.sound.playBubblePop(Math.floor(Math.random() * 7));
          this.host.spawnSparkles(x, y, 5, ['#ffffff', '#bae6fd', '#fbcfe8', '#fef08a'], 95);
          this.host.addStars(1);
        }
      }
    } else if (this.tool === 'shower') {
      for (let i = 0; i < 4; i++) {
        this.droplets.push({
          x: x + (Math.random() - 0.5) * 32,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 40,
          vy: 140 + Math.random() * 90,
          life: 0.45,
        });
      }
      if (dist < 175) {
        this.wetness = Math.min(1, this.wetness + 0.08);
        const before = this.foam.length;
        this.foam = this.foam.filter((f) => Math.hypot(cx + f.rx - x, cy + f.ry - y) > 64);
        if (before > 0 && this.foam.length === 0) {
          this.petHappy = 1.6;
          this.host.addStars(3);
          this.host.sound.playMagicSparkle();
          this.host.showBanner('🚿 泡泡全冲干净啦！快用吹风机吹干吧 💨');
          this.host.sound.praise('冲得好干净呀！快拿吹风机吹干吧！', true);
          this.host.spawnSparkles(cx, cy, 26, ['#38bdf8', '#bae6fd', '#ffffff', '#fde047']);
        }
      }
      if (now - this.soundThrottle > 100) {
        this.soundThrottle = now;
        this.host.sound.playWaterSplash();
      }
    } else if (this.tool === 'dryer') {
      if (dist < 135) {
        if (this.foam.length > 0) {
          this.foam.pop();
        }
        const wasWet = this.wetness > 0.1;
        this.wetness = Math.max(0, this.wetness - 0.1);
        this.petHappy = 1;
        this.host.spawnSparkles(cx + (Math.random() - 0.5) * 80, cy + (Math.random() - 0.5) * 80, 2, ['#fbcfe8', '#ffffff', '#fde047'], 90);
        if (wasWet && this.wetness <= 0.05) {
          this.cleanSparkleTimer = 2.6;
          this.host.addStars(4);
          this.host.sound.playMagicSparkle();
          this.host.showBanner('✨ 洗得香喷喷的，毛茸茸好可爱呀！💖');
          this.host.sound.praise('洗得香喷喷的，真干净呀！', true);
          this.host.spawnSparkles(cx, cy - 20, 34);
        }
      }
      if (now - this.soundThrottle > 140) {
        this.soundThrottle = now;
        this.host.sound.playBrushTwinkle();
      }
    }
  }

  private drawPet(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
    const bob = Math.sin(time * 3.2) * 3;
    ctx.save();
    ctx.translate(cx, cy + bob);

    const colors: Record<PetType, { fur: string; stroke: string; earInner: string }> = {
      kitty: { fur: '#fff1f2', stroke: '#f9a8d4', earInner: '#fda4af' },
      bunny: { fur: '#ffffff', stroke: '#d8b4fe', earInner: '#fbcfe8' },
      puppy: { fur: '#fef3c7', stroke: '#f59e0b', earInner: '#fbbf24' },
    };
    const c = colors[this.pet];

    // Ears
    if (this.pet === 'kitty') {
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.fillStyle = c.fur;
        ctx.strokeStyle = c.stroke;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(26, -64);
        ctx.lineTo(58, -104);
        ctx.lineTo(58, -42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.earInner;
        ctx.beginPath();
        ctx.moveTo(33, -60);
        ctx.lineTo(51, -86);
        ctx.lineTo(51, -48);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (this.pet === 'bunny') {
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.rotate(0.14 + Math.sin(time * 2.5) * 0.05);
        ctx.fillStyle = c.fur;
        ctx.strokeStyle = c.stroke;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(26, -98, 17, 46, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.earInner;
        ctx.beginPath();
        ctx.ellipse(26, -96, 9, 32, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Floppy puppy ears
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(60, -24, 20, 38, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Chubby body sitting in tub
    ctx.fillStyle = c.fur;
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 42, 62, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big adorable round head
    ctx.beginPath();
    ctx.ellipse(0, -26, 62, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes (happy squint when getting bathed or rubbed!)
    for (const ex of [-22, 22]) {
      if (this.petHappy > 0 || this.isRubbing) {
        ctx.strokeStyle = '#4c1d95';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, -24, 11, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#3b0764';
        ctx.beginPath();
        ctx.arc(ex, -26, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 3.5, -30, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-38, -10, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.ellipse(38, -10, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Little pink nose & smile
    ctx.fillStyle = this.pet === 'puppy' ? '#78350f' : '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, -12, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-6, -5, 6, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, -5, 6, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Wet shimmer drops when wet
    if (this.wetness > 0.15) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      for (let i = 0; i < 6; i++) {
        const dx = -42 + i * 17;
        const dy = -48 + ((time * 35 + i * 23) % 72);
        ctx.beginPath();
        ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sparkly clean bow & halo after blow-drying!
    if (this.cleanSparkleTimer > 0) {
      ctx.save();
      ctx.translate(0, -82);
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-14, 0, 14, 10, -0.2, 0, Math.PI * 2);
      ctx.ellipse(14, 0, 14, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  public updateAndDraw(ctx: CanvasRenderingContext2D, dt: number, time: number): void {
    const { w, h } = this.host.getSize();
    if (this.petHappy > 0) this.petHappy = Math.max(0, this.petHappy - dt);
    if (this.cleanSparkleTimer > 0) this.cleanSparkleTimer = Math.max(0, this.cleanSparkleTimer - dt);

    // Pastel tiled bathroom
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#e0f2fe');
    bg.addColorStop(1, '#fce7f3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle pastel tiles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h * 0.78); ctx.stroke();
    }
    for (let y = 0; y < h * 0.78; y += 56) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const cx = w * 0.5;
    const cy = h * 0.54;

    // Draw the cute pet in the tub
    this.drawPet(ctx, cx, cy, time);

    // Soap foam blobs clinging to the pet
    for (const f of this.foam) {
      ctx.save();
      ctx.translate(cx + f.rx, cy + f.ry + Math.sin(time * 3 + f.rx) * 2);
      const fg = ctx.createRadialGradient(-f.r * 0.3, -f.r * 0.3, 2, 0, 0, f.r);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.75, `hsla(${f.hue}, 85%, 94%, 0.95)`);
      fg.addColorStop(1, `hsla(${f.hue}, 85%, 82%, 0.9)`);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Foreground Polka-Dot Bathtub
    ctx.save();
    ctx.translate(cx, h * 0.74);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-155, -18, 310, 92, [14, 14, 52, 52]);
    ctx.fill();
    ctx.stroke();

    // Cute polka dots on bathtub
    ctx.fillStyle = '#fbcfe8';
    for (const dx of [-105, -40, 30, 95]) {
      ctx.beginPath();
      ctx.arc(dx, 32, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating yellow rubber ducky on tub rim!
    ctx.font = '38px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🦆', 112, -26 + Math.sin(time * 4) * 4);
    ctx.restore();

    // Water droplets animation
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.life <= 0) {
        this.droplets.splice(i, 1);
        continue;
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 3.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active tool icon following pointer while rubbing
    if (this.isRubbing) {
      ctx.save();
      ctx.font = '44px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const icon = this.tool === 'soap' ? '🧼' : this.tool === 'shower' ? '🚿' : '💨';
      ctx.fillText(icon, this.pointerX, this.pointerY - 12);
      ctx.restore();
    }
  }

  public renderControls(container: HTMLElement): void {
    const rowTools = document.createElement('div');
    rowTools.className = 'ctrl-row-wrap';

    const tools: { id: BathTool; label: string }[] = [
      { id: 'soap', label: '🧼 1.擦香皂起泡' },
      { id: 'shower', label: '🚿 2.花洒冲水' },
      { id: 'dryer', label: '💨 3.吹风机吹干' },
    ];
    for (const t of tools) {
      const b = document.createElement('button');
      b.className = `choice-btn${this.tool === t.id ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        this.host.sound.unlock();
        this.tool = t.id;
        this.host.sound.playBrushTwinkle();
        this.host.rerenderControls();
      });
      rowTools.appendChild(b);
    }

    const pets: { id: PetType; label: string }[] = [
      { id: 'kitty', label: '🐱 小猫' },
      { id: 'bunny', label: '🐰 小兔' },
      { id: 'puppy', label: '🐶 小狗' },
    ];
    for (const p of pets) {
      const b = document.createElement('button');
      b.className = `sub-tab${this.pet === p.id ? ' active' : ''}`;
      b.textContent = p.label;
      b.addEventListener('click', () => {
        this.host.sound.unlock();
        this.pet = p.id;
        this.foam = [];
        this.wetness = 0;
        this.petHappy = 1;
        this.host.sound.playBubblePop(3);
        this.host.rerenderControls();
      });
      rowTools.appendChild(b);
    }

    container.appendChild(rowTools);
  }
}

// ======================================================
// MODE 7: 🥚 魔法惊喜彩蛋 (SURPRISE MAGIC EGGS)
// ======================================================
interface SurpriseToy {
  emoji: string;
  name: string;
}

const SURPRISE_TOYS: SurpriseToy[] = [
  { emoji: '🦄', name: '彩虹独角兽' },
  { emoji: '🐱', name: '小公主猫' },
  { emoji: '🐰', name: '长耳小兔' },
  { emoji: '🧜‍♀️', name: '小美人鱼' },
  { emoji: '🦋', name: '水晶蝴蝶' },
  { emoji: '🐻', name: '软萌泰迪熊' },
  { emoji: '👑', name: '宝石皇冠' },
  { emoji: '🦊', name: '小甜心狐狸' },
  { emoji: '🐼', name: '圆滚滚熊猫' },
  { emoji: '🧚‍♀️', name: '花仙子' },
  { emoji: '🐥', name: '小黄鸭' },
  { emoji: '🦖', name: '乖乖小恐龙' },
];

interface MagicEgg {
  colorA: string;
  colorB: string;
  dotColor: string;
  taps: number; // 0, 1, 2 -> 3 hatches!
  wobble: number;
  hatchedToy: SurpriseToy | null;
  toyJump: number;
}

export class EggsMode {
  private host: ExtraModeHost;
  private eggs: MagicEgg[] = [];
  private collection: SurpriseToy[] = [];

  constructor(host: ExtraModeHost) {
    this.host = host;
    this.spawnThreeEggs();
  }

  public onEnter(): void {
    this.host.showBanner('🥚 连续点点魔法蛋，看看里面藏着什么可爱宝贝！');
  }

  private spawnThreeEggs(): void {
    const palettes = [
      { a: '#fbcfe8', b: '#f472b6', d: '#fef08a' },
      { a: '#ddd6fe', b: '#a855f7', d: '#7dd3fc' },
      { a: '#fef08a', b: '#fb923c', d: '#f9a8d4' },
      { a: '#bae6fd', b: '#38bdf8', d: '#fde047' },
      { a: '#bbf7d0', b: '#34d399', d: '#fbcfe8' },
    ];
    this.eggs = [0, 1, 2].map((i) => {
      const p = palettes[(i + Math.floor(Math.random() * palettes.length)) % palettes.length];
      return {
        colorA: p.a,
        colorB: p.b,
        dotColor: p.d,
        taps: 0,
        wobble: 0.6,
        hatchedToy: null,
        toyJump: 0,
      };
    });
  }

  private getEggCenters(): { x: number; y: number }[] {
    const { w, h } = this.host.getSize();
    return [
      { x: w * 0.22, y: h * 0.56 },
      { x: w * 0.5, y: h * 0.52 },
      { x: w * 0.78, y: h * 0.56 },
    ];
  }

  public onPointerDown(x: number, y: number): void {
    const centers = this.getEggCenters();
    for (let i = 0; i < this.eggs.length; i++) {
      const c = centers[i];
      if (Math.hypot(x - c.x, y - c.y) <= 72) {
        const egg = this.eggs[i];
        if (egg.hatchedToy) {
          egg.toyJump = 1;
          this.host.sound.playBubblePop(i + 2);
          this.host.spawnSparkles(c.x, c.y - 10, 16);
          this.host.showBanner(`${egg.hatchedToy.emoji} ${egg.hatchedToy.name}开心地跳了起来！`);
          return;
        }

        egg.taps += 1;
        egg.wobble = 1;

        if (egg.taps < 3) {
          this.host.sound.playEggCrack(egg.taps);
          this.host.spawnSparkles(c.x, c.y, 10, ['#fde047', '#ffffff', egg.colorB], 120);
          this.host.showBanner(egg.taps === 1 ? '🥚 咔嚓！再点两下就孵出来啦！' : '✨ 冒金光啦！再点一下！');
        } else {
          // HATCH!
          const toy = SURPRISE_TOYS[Math.floor(Math.random() * SURPRISE_TOYS.length)];
          egg.hatchedToy = toy;
          egg.toyJump = 1;
          if (this.collection.length < 12) {
            this.collection.push(toy);
          } else {
            this.collection.shift();
            this.collection.push(toy);
          }
          this.host.addStars(3);
          this.host.sound.playMagicSparkle();
          this.host.spawnSparkles(c.x, c.y - 10, 36);
          this.host.showBanner(`🎉 哇！孵出了一只可爱的【${toy.name}】${toy.emoji}！`);
          this.host.sound.praise(`哇！孵出了一只可爱的${toy.name}！`, true);
          this.host.rerenderControls();
        }
        return;
      }
    }

    this.host.spawnSparkles(x, y, 8);
    this.host.sound.playBrushTwinkle();
  }

  public updateAndDraw(ctx: CanvasRenderingContext2D, dt: number, time: number): void {
    const { w, h } = this.host.getSize();

    // Starry pastel dream garden
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#fae8ff');
    bg.addColorStop(0.55, '#e0f2fe');
    bg.addColorStop(1, '#fef3c7');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (let i = 0; i < 16; i++) {
      const sx = (i * 93 + 28) % w;
      const sy = (i * 51 + 22) % (h * 0.42);
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 2.5 + i));
      ctx.translate(sx, sy);
      ctx.fillStyle = '#fbbf24';
      this.host.drawStarShape(ctx, 5 + (i % 3) * 2);
      ctx.restore();
    }

    const centers = this.getEggCenters();

    this.eggs.forEach((egg, i) => {
      const c = centers[i];
      if (egg.wobble > 0) egg.wobble = Math.max(0, egg.wobble - dt * 2.8);
      if (egg.toyJump > 0) egg.toyJump = Math.max(0, egg.toyJump - dt * 2.2);

      // Puffy cloud nest under egg
      ctx.save();
      ctx.translate(c.x, c.y + 56);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(192, 132, 252, 0.25)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(-28, 4, 22, 0, Math.PI * 2);
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.arc(28, 4, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (egg.hatchedToy) {
        // Hatched cute toy bouncing happily!
        const jump = Math.sin(egg.toyJump * Math.PI) * 34 + Math.sin(time * 4 + i) * 5;
        ctx.save();
        ctx.translate(c.x, c.y - 6 - jump);
        // Radiant glow behind toy
        const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 62);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '76px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(egg.hatchedToy.emoji, 0, 0);

        // Name tag
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-52, 46, 104, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6b21a8';
        ctx.font = '800 13px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(egg.hatchedToy.name, 0, 58);
        ctx.restore();
      } else {
        // Giant glittering patterned Magic Egg!
        const tilt = Math.sin(egg.wobble * Math.PI * 4) * 0.24 * egg.wobble;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(tilt);

        // Golden light halo when about to hatch
        if (egg.taps === 2) {
          const halo = ctx.createRadialGradient(0, 0, 20, 0, 0, 74);
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 74, 0, Math.PI * 2);
          ctx.fill();
        }

        const eg = ctx.createRadialGradient(-16, -24, 8, 0, 0, 66);
        eg.addColorStop(0, '#ffffff');
        eg.addColorStop(0.35, egg.colorA);
        eg.addColorStop(1, egg.colorB);
        ctx.fillStyle = eg;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;

        ctx.beginPath();
        ctx.moveTo(0, -64);
        ctx.bezierCurveTo(44, -64, 52, 8, 42, 38);
        ctx.bezierCurveTo(32, 62, -32, 62, -42, 38);
        ctx.bezierCurveTo(-52, 8, -44, -64, 0, -64);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cute decorative dots & heart band
        ctx.fillStyle = egg.dotColor;
        ctx.beginPath();
        ctx.arc(-20, -14, 9, 0, Math.PI * 2);
        ctx.arc(20, -8, 10, 0, Math.PI * 2);
        ctx.arc(0, 22, 11, 0, Math.PI * 2);
        ctx.fill();

        // Crack lines on tap 1 & 2
        if (egg.taps >= 1) {
          ctx.strokeStyle = egg.taps === 2 ? '#fef08a' : '#7e22ce';
          ctx.lineWidth = egg.taps === 2 ? 4 : 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-26, -2);
          ctx.lineTo(-10, 8);
          ctx.lineTo(4, -6);
          if (egg.taps === 2) {
            ctx.lineTo(18, 10);
            ctx.lineTo(32, -2);
          }
          ctx.stroke();
        }

        ctx.restore();
      }
    });
  }

  public renderControls(container: HTMLElement): void {
    const row = document.createElement('div');
    row.className = 'ctrl-row-wrap';

    const refillBtn = document.createElement('button');
    refillBtn.className = 'fun-pill rainbow-pill';
    refillBtn.textContent = '🥚 再来 3 颗新魔法蛋！';
    refillBtn.addEventListener('click', () => {
      this.host.sound.unlock();
      this.spawnThreeEggs();
      this.host.sound.playMagicSparkle();
      this.host.showBanner('✨ 新魔法蛋送来啦，快点点看！');
      this.host.rerenderControls();
    });
    row.appendChild(refillBtn);
    container.appendChild(row);

    if (this.collection.length > 0) {
      const shelf = document.createElement('div');
      shelf.className = 'ctrl-row-wrap';
      const label = document.createElement('span');
      label.className = 'shelf-label';
      label.textContent = '🎁 宝贝架：';
      shelf.appendChild(label);

      this.collection.forEach((toy) => {
        const chip = document.createElement('button');
        chip.className = 'sticker-chip';
        chip.textContent = toy.emoji;
        chip.title = toy.name;
        chip.addEventListener('click', () => {
          this.host.sound.unlock();
          this.host.sound.playBubblePop(Math.floor(Math.random() * 7));
          this.host.showBanner(`${toy.emoji} 可爱的${toy.name}！`);
          this.host.sound.praise(toy.name);
        });
        shelf.appendChild(chip);
      });
      container.appendChild(shelf);
    }
  }
}
