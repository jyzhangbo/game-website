import { SoundFX } from './audio';
import { getShipDef, ProgressionStore } from './progression';
import {
  drawAsteroids,
  drawBackground,
  drawBullet,
  drawCoins,
  drawEnemy,
  drawFloatingTexts,
  drawLasers,
  drawParticles,
  drawPlayer,
  drawPowerUp,
  drawShockwaves,
} from './renderer';
import { setupHiDpiCanvas } from './sprites';
import { getStageDef } from './stages';
import {
  AsteroidHazard,
  Bullet,
  CoinDrop,
  Enemy,
  EnemyKind,
  FloatingText,
  GAME_HEIGHT,
  GAME_WIDTH,
  GameState,
  HudSnapshot,
  LaserHazard,
  Particle,
  Player,
  PowerUp,
  PowerUpKind,
  Shockwave,
  StageDefinition,
  Star,
} from './types';

const BEST_SCORE_KEY = 'raiden_star_strike_best';

export class RaidenGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 2;
  public sound = new SoundFX();
  public progression = new ProgressionStore();
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private state: GameState = 'menu';
  private rafId = 0;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private bgOffset = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private warningBannerTimer = 0;
  private victoryDelayTimer = 0;

  private currentStage: StageDefinition;
  private score = 0;
  private bestScore = 0;
  private runCoins = 0;
  private clearBonusCoins = 0;
  private stageKills = 0;
  private spawnTimer = 0;
  private asteroidTimer = 0;
  private nextEnemyId = 1;
  private bossActive = false;
  private bossDefeated = false;

  private player: Player;
  private bullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private asteroids: AsteroidHazard[] = [];
  private lasers: LaserHazard[] = [];
  private powerUps: PowerUp[] = [];
  private coins: CoinDrop[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private floatingTexts: FloatingText[] = [];
  private stars: Star[] = [];

  private keys = new Set<string>();
  private pointerActive = false;
  private pointerX = GAME_WIDTH / 2;
  private pointerY = GAME_HEIGHT - 110;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const { ctx, dpr } = setupHiDpiCanvas(canvas, GAME_WIDTH, GAME_HEIGHT);
    this.ctx = ctx;
    this.dpr = dpr;
    this.onHudUpdate = onHudUpdate;

    this.bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || '0');
    this.currentStage = getStageDef(this.progression.getSelectedStage());
    this.player = this.createInitialPlayer();
    this.initStars();
    this.bindInputs();
    this.emitHud();

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private createInitialPlayer(): Player {
    const shipId = this.progression.getSelectedShip();
    const def = getShipDef(shipId);
    const upg = this.progression.getUpgrades(shipId);
    const maxHp = def.baseHp + upg.armor;

    return {
      shipId,
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT - 110,
      vx: 0,
      vy: 0,
      speed: def.baseSpeed + upg.engine * 18,
      magnetRadius: 90 + upg.engine * 30,
      damageMul: def.baseDamageMul * (1 + upg.firepower * 0.1),
      firepowerLevel: upg.firepower,
      bombPowerMul: 1 + upg.bomb * 0.25,
      hitboxRadius: 5,
      hp: maxHp,
      maxHp,
      power: 1,
      bombs: def.baseBombs + upg.bomb,
      hasShield: def.startShield,
      invincibleTimer: 0,
      fireCooldown: 0,
      missileCooldown: 0,
      droneCooldown: 0,
      bank: 0,
    };
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 95; i++) {
      const layer = Math.random();
      this.stars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        size: layer > 0.8 ? 2.2 : layer > 0.4 ? 1.5 : 1,
        speed: layer > 0.8 ? 160 : layer > 0.4 ? 85 : 35,
        alpha: 0.35 + layer * 0.65,
        hue: 195 + Math.random() * 45,
      });
    }
  }

  private bindInputs(): void {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused') this.resume();
      } else if (e.code === 'KeyM') {
        this.sound.toggleMute();
        this.emitHud();
      } else if (
        this.state === 'playing' &&
        (e.code === 'Space' || e.code === 'KeyB' || e.code === 'ShiftLeft' || e.code === 'ShiftRight')
      ) {
        this.triggerBomb();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    const updatePointerCoords = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerX = ((clientX - rect.left) / rect.width) * GAME_WIDTH;
      this.pointerY = ((clientY - rect.top) / rect.height) * GAME_HEIGHT;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2) {
        if (this.state === 'playing') this.triggerBomb();
        return;
      }
      this.pointerActive = true;
      updatePointerCoords(e.clientX, e.clientY);
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointerActive) return;
      updatePointerCoords(e.clientX, e.clientY);
    });

    const endPointer = () => {
      this.pointerActive = false;
    };
    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  public startNewGame(stageId?: number): void {
    this.sound.unlock();
    if (stageId !== undefined) {
      this.progression.selectStage(stageId);
    }
    this.currentStage = getStageDef(this.progression.getSelectedStage());

    this.state = 'playing';
    this.score = 0;
    this.runCoins = 0;
    this.clearBonusCoins = 0;
    this.stageKills = 0;
    this.spawnTimer = 0.65;
    this.asteroidTimer = 2.2;
    this.bossActive = false;
    this.bossDefeated = false;
    this.victoryDelayTimer = 0;
    this.warningBannerTimer = 0;
    this.shakeTimer = 0;

    this.player = this.createInitialPlayer();
    this.bullets = [];
    this.enemies = [];
    this.asteroids = [];
    this.lasers = [];
    this.powerUps = [];
    this.coins = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];

    this.addFloatingText(
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.36,
      `STAGE ${this.currentStage.id}: ${this.currentStage.name}`,
      this.currentStage.theme.accent
    );
    this.emitHud();
  }

  public returnToMenu(): void {
    this.state = 'menu';
    this.currentStage = getStageDef(this.progression.getSelectedStage());
    this.player = this.createInitialPlayer();
    this.emitHud();
  }

  public refreshHud(): void {
    this.currentStage = getStageDef(this.progression.getSelectedStage());
    if (this.state === 'menu') {
      this.player = this.createInitialPlayer();
    }
    this.emitHud();
  }

  public pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.emitHud();
  }

  public resume(): void {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.lastTimestamp = performance.now();
    this.emitHud();
  }

  public getState(): GameState {
    return this.state;
  }

  private loop = (timestamp: number): void => {
    const dt = Math.min(0.033, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;

    this.updateStars(dt);

    if (this.state === 'playing') {
      this.elapsedTime += dt;
      this.update(dt);
    } else if (this.state === 'menu') {
      this.elapsedTime += dt;
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
  }

  private updateStars(dt: number): void {
    const speedMul = this.state === 'playing' ? 1 : 0.45;
    this.bgOffset += 95 * dt * speedMul;
    for (const s of this.stars) {
      s.y += s.speed * dt * speedMul;
      if (s.y > GAME_HEIGHT + 4) {
        s.y = -4;
        s.x = Math.random() * GAME_WIDTH;
      }
    }
  }

  private update(dt: number): void {
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.warningBannerTimer > 0) this.warningBannerTimer -= dt;

    // Brief celebration window after Boss dies so player collects the coin rain
    if (this.bossDefeated) {
      this.victoryDelayTimer -= dt;
      this.updatePlayer(dt);
      this.updateBullets(dt);
      this.updateCoins(dt);
      this.updatePowerUps(dt);
      this.collectPickupsOnly();
      this.updateEffects(dt);
      if (this.victoryDelayTimer <= 0) {
        this.state = 'victory';
      }
      this.emitHud();
      return;
    }

    this.updatePlayer(dt);
    this.updateSpawner(dt);
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updateAsteroids(dt);
    this.updateLasers(dt);
    this.updatePowerUps(dt);
    this.updateCoins(dt);
    this.handleCollisions();
    this.updateEffects(dt);
    this.emitHud();
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (p.invincibleTimer > 0) p.invincibleTimer -= dt;

    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) moveX += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) moveY -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      p.vx = (moveX / len) * p.speed;
      p.vy = (moveY / len) * p.speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else if (this.pointerActive) {
      const dx = this.pointerX - p.x;
      const dy = this.pointerY - 26 - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = Math.min(dist, p.speed * 1.45 * dt);
        p.vx = (dx / dist) * (step / Math.max(dt, 0.001));
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      } else {
        p.vx = 0;
      }
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    p.x = Math.max(24, Math.min(GAME_WIDTH - 24, p.x));
    p.y = Math.max(36, Math.min(GAME_HEIGHT - 30, p.y));

    const targetBank = Math.max(-1, Math.min(1, p.vx / p.speed));
    p.bank += (targetBank - p.bank) * Math.min(1, dt * 14);

    if (this.bossDefeated) return;

    p.fireCooldown -= dt;
    if (p.fireCooldown <= 0) {
      this.firePlayerWeapons();
      const baseCd =
        p.shipId === 'valkyrie'
          ? 0.135
          : p.shipId === 'phantom'
            ? 0.14
            : p.shipId === 'raptor'
              ? 0.145
              : 0.155;
      p.fireCooldown = Math.max(0.09, baseCd - p.power * 0.008 - p.firepowerLevel * 0.005);
    }

    const hasMissiles =
      p.shipId === 'raptor' ||
      p.shipId === 'valkyrie' ||
      p.power >= 4 ||
      p.firepowerLevel >= 3;
    if (hasMissiles) {
      p.missileCooldown -= dt;
      if (p.missileCooldown <= 0) {
        this.fireHomingMissiles();
        const cd =
          p.shipId === 'valkyrie' ? 0.78 : p.shipId === 'raptor' ? 0.88 : p.power >= 5 ? 0.92 : 1.15;
        p.missileCooldown = Math.max(0.58, cd - p.firepowerLevel * 0.035);
      }
    }

    if (p.shipId === 'valkyrie') {
      p.droneCooldown -= dt;
      if (p.droneCooldown <= 0) {
        const droneY = p.y - 4 + Math.sin(this.elapsedTime * 6) * 5;
        for (const ox of [-52, 52]) {
          this.bullets.push({
            x: p.x + ox,
            y: droneY - 12,
            vx: ox * 0.45,
            vy: -760,
            radius: 4.6,
            damage: 0.65 * p.damageMul,
            fromPlayer: true,
            color: '#e879f9',
            glow: '#d946ef',
            kind: 'plasma',
          });
        }
        p.droneCooldown = Math.max(0.24, 0.34 - p.firepowerLevel * 0.015);
      }
    }
  }

  private firePlayerWeapons(): void {
    const p = this.player;
    const speed = -700;
    const dmg = p.damageMul;
    const effLevel = Math.min(6, p.power + Math.floor(p.firepowerLevel / 2));
    this.sound.playShoot(effLevel);

    const addBullet = (
      ox: number,
      oy: number,
      vx: number,
      vy: number,
      damage: number,
      kind: Bullet['kind'],
      color: string,
      glow: string,
      pierce = 0
    ) => {
      this.bullets.push({
        x: p.x + ox,
        y: p.y + oy,
        vx,
        vy,
        radius: kind === 'starbeam' ? 7 : kind === 'laser' || kind === 'lightning' ? 5.5 : 4.2,
        damage: damage * dmg,
        fromPlayer: true,
        color,
        glow,
        pierce,
        kind,
      });
    };

    if (p.shipId === 'falcon') {
      if (effLevel <= 1) {
        addBullet(-9, -18, 0, speed, 1, 'vulcan', '#38bdf8', '#38bdf8');
        addBullet(9, -18, 0, speed, 1, 'vulcan', '#38bdf8', '#38bdf8');
      } else if (effLevel === 2) {
        addBullet(0, -24, 0, speed, 1.2, 'vulcan', '#38bdf8', '#38bdf8');
        addBullet(-12, -14, -75, speed * 0.96, 1, 'vulcan', '#7dd3fc', '#38bdf8');
        addBullet(12, -14, 75, speed * 0.96, 1, 'vulcan', '#7dd3fc', '#38bdf8');
      } else if (effLevel === 3) {
        addBullet(-8, -22, 0, speed, 1.2, 'plasma', '#22d3ee', '#06b6d4');
        addBullet(8, -22, 0, speed, 1.2, 'plasma', '#22d3ee', '#06b6d4');
        addBullet(-16, -10, -110, speed * 0.94, 1, 'vulcan', '#38bdf8', '#38bdf8');
        addBullet(16, -10, 110, speed * 0.94, 1, 'vulcan', '#38bdf8', '#38bdf8');
      } else {
        addBullet(0, -26, 0, speed * 1.1, 1.7, 'laser', '#a855f7', '#c084fc');
        addBullet(-12, -18, -55, speed, 1.15, 'plasma', '#38bdf8', '#38bdf8');
        addBullet(12, -18, 55, speed, 1.15, 'plasma', '#38bdf8', '#38bdf8');
        addBullet(-20, -8, -150, speed * 0.92, 1, 'vulcan', '#7dd3fc', '#38bdf8');
        addBullet(20, -8, 150, speed * 0.92, 1, 'vulcan', '#7dd3fc', '#38bdf8');
      }
    } else if (p.shipId === 'raptor') {
      addBullet(-11, -22, 0, speed * 1.05, 1.05, 'flame', '#f97316', '#fb923c');
      addBullet(11, -22, 0, speed * 1.05, 1.05, 'flame', '#f97316', '#fb923c');
      if (effLevel >= 2) {
        addBullet(0, -28, 0, speed * 1.12, 1.15, 'laser', '#facc15', '#f97316');
      }
      if (effLevel >= 3) {
        addBullet(-19, -12, -110, speed * 0.96, 0.85, 'flame', '#ef4444', '#f97316');
        addBullet(19, -12, 110, speed * 0.96, 0.85, 'flame', '#ef4444', '#f97316');
      }
      if (effLevel >= 5) {
        addBullet(-24, -4, -200, speed * 0.9, 0.75, 'flame', '#facc15', '#f97316');
        addBullet(24, -4, 200, speed * 0.9, 0.75, 'flame', '#facc15', '#f97316');
      }
    } else if (p.shipId === 'phantom') {
      addBullet(0, -30, 0, speed * 1.18, 1.45, 'lightning', '#22d3ee', '#38bdf8', 2);
      addBullet(-14, -18, -65, speed * 1.02, 0.9, 'plasma', '#c084fc', '#a855f7');
      addBullet(14, -18, 65, speed * 1.02, 0.9, 'plasma', '#c084fc', '#a855f7');
      if (effLevel >= 2) {
        addBullet(-22, -10, -140, speed * 0.95, 0.8, 'plasma', '#e879f9', '#a855f7');
        addBullet(22, -10, 140, speed * 0.95, 0.8, 'plasma', '#e879f9', '#a855f7');
      }
      if (effLevel >= 4) {
        addBullet(-10, -24, 0, speed * 1.15, 0.85, 'lightning', '#a855f7', '#e879f9', 1);
        addBullet(10, -24, 0, speed * 1.15, 0.85, 'lightning', '#a855f7', '#e879f9', 1);
      }
    } else {
      addBullet(0, -34, 0, speed * 1.22, 1.75, 'starbeam', '#facc15', '#fef08a', 3);
      addBullet(-14, -22, -40, speed * 1.08, 0.9, 'laser', '#38bdf8', '#7dd3fc', 1);
      addBullet(14, -22, 40, speed * 1.08, 0.9, 'laser', '#38bdf8', '#7dd3fc', 1);
      if (effLevel >= 2) {
        addBullet(-22, -12, -125, speed * 0.98, 0.78, 'plasma', '#f43f5e', '#fb7185');
        addBullet(22, -12, 125, speed * 0.98, 0.78, 'plasma', '#f43f5e', '#fb7185');
      }
      if (effLevel >= 4) {
        addBullet(-28, -4, -215, speed * 0.92, 0.72, 'plasma', '#c084fc', '#a855f7');
        addBullet(28, -4, 215, speed * 0.92, 0.72, 'plasma', '#c084fc', '#a855f7');
      }
    }
  }

  private fireHomingMissiles(): void {
    const p = this.player;
    const isStar = p.shipId === 'valkyrie';
    const sides = p.shipId === 'valkyrie' && p.firepowerLevel >= 4 ? [-26, -12, 12, 26] : [-18, 18];
    for (const side of sides) {
      this.bullets.push({
        x: p.x + side,
        y: p.y + 4,
        vx: side * 4.5,
        vy: -260,
        radius: 5.5,
        damage: (isStar ? 1.25 : 1.1) * p.damageMul,
        fromPlayer: true,
        color: isStar ? '#38bdf8' : '#facc15',
        glow: isStar ? '#38bdf8' : '#f59e0b',
        kind: isStar ? 'star_missile' : 'missile',
      });
    }
  }

  public triggerBomb(): void {
    const p = this.player;
    if (p.bombs <= 0 || this.bossDefeated) return;

    p.bombs -= 1;
    p.invincibleTimer = Math.max(p.invincibleTimer, 1.7);
    this.sound.playBomb();
    this.addShake(0.45, 11);

    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 560,
      life: 0.55,
      maxLife: 0.55,
      color: getShipDef(p.shipId).accentColor,
    });

    for (const b of this.bullets) {
      if (!b.fromPlayer) {
        this.spawnParticles(b.x, b.y, '#7dd3fc', 4, 90);
      }
    }
    this.bullets = this.bullets.filter((b) => b.fromPlayer);
    this.lasers = [];

    for (const a of this.asteroids) {
      this.spawnParticles(a.x, a.y, '#fb923c', 16, 170);
      this.spawnCoins(a.x, a.y, Math.round(9 * this.currentStage.coinMul), 2);
    }
    this.asteroids = [];

    for (const e of this.enemies) {
      if (e.kind === 'boss' && e.y < e.targetY - 6) continue;
      const dmg = (e.kind === 'boss' ? 110 : 999) * p.bombPowerMul * (1 + (this.currentStage.id - 1) * 0.4);
      e.shield = Math.max(0, e.shield - dmg * 0.7);
      e.hp -= dmg;
      e.hitFlash = 0.2;
      this.spawnParticles(e.x, e.y, '#facc15', 14, 180);
    }

    this.addFloatingText(p.x, p.y - 36, 'NUCLEAR BLAST!', '#38bdf8');
    this.cleanupDeadEnemies();
    this.emitHud();
  }

  private updateSpawner(dt: number): void {
    const st = this.currentStage;

    // Stage Asteroid Rain hazard (Stages 2, 4, 5)
    if (st.hasAsteroids) {
      this.asteroidTimer -= dt;
      if (this.asteroidTimer <= 0) {
        this.spawnAsteroid();
        this.asteroidTimer = Math.max(1.4, 3.3 - st.id * 0.35) * (0.75 + Math.random() * 0.5);
      }
    }

    if (this.bossActive) return;

    if (this.stageKills >= st.quota) {
      this.spawnBoss();
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnStageEnemy();
      const baseInterval = Math.max(0.42, 1.08 - st.id * 0.11);
      this.spawnTimer = baseInterval * (0.72 + Math.random() * 0.45);
    }
  }

  private spawnAsteroid(): void {
    const st = this.currentStage;
    const radius = 20 + Math.random() * 14;
    const x = 35 + Math.random() * (GAME_WIDTH - 70);
    const maxHp = Math.round((12 + radius * 0.5) * st.enemyHpMul * 0.75);
    this.asteroids.push({
      x,
      y: -radius - 16,
      vx: (Math.random() - 0.5) * 65,
      vy: 140 + Math.random() * 75 + st.id * 12,
      radius,
      hp: maxHp,
      maxHp,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3.5,
      hitFlash: 0,
      sides: Array.from({ length: 8 }, () => 0.78 + Math.random() * 0.34),
    });
  }

  private spawnStageEnemy(forcedKind?: Exclude<EnemyKind, 'boss'>, forcedX?: number): void {
    const st = this.currentStage;
    let kind: Exclude<EnemyKind, 'boss'> = forcedKind ?? 'scout';

    if (!forcedKind) {
      const roll = Math.random();
      if (st.id >= 4 && roll > 0.74) kind = 'elite';
      else if (st.id >= 2 && roll > 0.84) kind = 'elite';
      else if (st.id >= 2 && roll > 0.54) kind = 'heavy';
      else if (roll > 0.3) kind = 'striker';
    }

    const margin = 44;
    const x = forcedX ?? margin + Math.random() * (GAME_WIDTH - margin * 2);

    const presets: Record<
      Exclude<EnemyKind, 'boss'>,
      { hp: number; r: number; vy: number; score: number; coinValue: number }
    > = {
      scout: { hp: 3, r: 20, vy: 142 + st.id * 11, score: 120, coinValue: 3 },
      striker: { hp: 7, r: 24, vy: 112 + st.id * 9, score: 250, coinValue: 6 },
      heavy: { hp: 18, r: 30, vy: 68 + st.id * 5, score: 520, coinValue: 12 },
      elite: { hp: 32, r: 34, vy: 56, score: 900, coinValue: 22 },
    };

    const cfg = presets[kind];
    const maxHp = Math.ceil(cfg.hp * st.enemyHpMul);
    const hasShield = st.hasEnemyShields && (kind === 'heavy' || kind === 'elite');
    const maxShield = hasShield ? Math.ceil(maxHp * 0.55) : 0;

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y: -cfg.r - 12,
      vx: 0,
      vy: cfg.vy,
      radius: cfg.r,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      score: Math.round(cfg.score * (1 + (st.id - 1) * 0.35)),
      coinValue: Math.round(cfg.coinValue * st.coinMul),
      fireTimer: (0.7 + Math.random() * 0.9) / st.enemyFireRateMul,
      laserTimer: 2.2 + Math.random() * 1.4,
      age: 0,
      phase: Math.random() * Math.PI * 2,
      summonThreshold: 0,
      hitFlash: 0,
      baseX: x,
      targetY: 110 + Math.random() * 115,
    });
  }

  private spawnBoss(): void {
    const st = this.currentStage;
    this.bossActive = true;
    this.warningBannerTimer = 2.6;
    this.sound.playBossWarning();

    const maxShield = st.hasEnemyShields ? Math.round(st.bossHp * 0.32) : 0;

    this.enemies.push({
      id: this.nextEnemyId++,
      kind: 'boss',
      x: GAME_WIDTH / 2,
      y: -100,
      vx: 0,
      vy: 74,
      radius: 62,
      hp: st.bossHp,
      maxHp: st.bossHp,
      shield: maxShield,
      maxShield,
      score: 5000 * st.id,
      coinValue: Math.round(70 * st.coinMul),
      fireTimer: 1.15,
      laserTimer: 2.5,
      age: 0,
      phase: 0,
      summonThreshold: 2,
      hitFlash: 0,
      baseX: GAME_WIDTH / 2,
      targetY: 145,
    });
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      if ((b.kind === 'missile' || b.kind === 'star_missile') && (this.enemies.length > 0 || this.asteroids.length > 0)) {
        let targetX: number | null = null;
        let targetY: number | null = null;
        let minDist = Infinity;

        for (const e of this.enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < minDist) {
            minDist = d;
            targetX = e.x;
            targetY = e.y;
          }
        }
        if (targetX === null) {
          for (const a of this.asteroids) {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < minDist) {
              minDist = d;
              targetX = a.x;
              targetY = a.y;
            }
          }
        }
        if (targetX !== null && targetY !== null) {
          const spd = b.kind === 'star_missile' ? 530 : 470;
          const desiredVx = ((targetX - b.x) / Math.max(1, minDist)) * spd;
          const desiredVy = ((targetY - b.y) / Math.max(1, minDist)) * spd;
          b.vx += (desiredVx - b.vx) * Math.min(1, dt * 8);
          b.vy += (desiredVy - b.vy) * Math.min(1, dt * 8);
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    this.bullets = this.bullets.filter(
      (b) => b.x > -40 && b.x < GAME_WIDTH + 40 && b.y > -50 && b.y < GAME_HEIGHT + 50
    );
  }

  private updateEnemies(dt: number): void {
    const st = this.currentStage;

    for (const e of this.enemies) {
      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      if (e.kind === 'scout') {
        e.y += e.vy * dt;
        e.x += Math.sin(e.age * 3.2 + e.phase) * 44 * dt;
      } else if (e.kind === 'striker') {
        e.y += e.vy * dt;
        e.x = e.baseX + Math.sin(e.age * 3.8 + e.phase) * 74;
      } else if (e.kind === 'heavy') {
        e.y += e.vy * dt;
      } else if (e.kind === 'elite') {
        if (e.y < e.targetY) {
          e.y += e.vy * 1.65 * dt;
        } else {
          e.x = e.baseX + Math.sin(e.age * 1.85 + e.phase) * 85;
          e.y += 14 * dt;
        }
      } else if (e.kind === 'boss') {
        if (e.y < e.targetY) {
          e.y += e.vy * dt;
        } else {
          const enraged = e.hp / e.maxHp < 0.5;
          const speed = (enraged ? 1.55 : 0.95) * (1 + (st.id - 1) * 0.08);
          e.x = GAME_WIDTH / 2 + Math.sin(e.age * speed) * 135;

          // Boss Minion Summon (Stages 4 & 5)
          if (st.bossSummonsMinions) {
            const hpRatio = e.hp / e.maxHp;
            if (e.summonThreshold === 2 && hpRatio < 0.65) {
              e.summonThreshold = 1;
              this.addFloatingText(e.x, e.y - 46, '⚠ 护卫舰队出击!', '#f43f5e');
              this.spawnStageEnemy('striker', 90);
              this.spawnStageEnemy('striker', GAME_WIDTH - 90);
            } else if (e.summonThreshold === 1 && hpRatio < 0.3) {
              e.summonThreshold = 0;
              this.addFloatingText(e.x, e.y - 46, '⚠ 精英近卫支援!', '#facc15');
              this.spawnStageEnemy('elite', 110);
              this.spawnStageEnemy('elite', GAME_WIDTH - 110);
            }
          }
        }
      }

      e.x = Math.max(e.radius + 8, Math.min(GAME_WIDTH - e.radius - 8, e.x));

      // Standard bullet patterns
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.y > 20 && e.y < GAME_HEIGHT - 120) {
        this.fireEnemyWeapon(e);
      }

      // Player-Tracking Telegraphed Sniper Lasers (anti-AFK! Locks directly onto player.x)
      if (st.hasSniperLasers && (e.kind === 'elite' || e.kind === 'boss') && e.y >= 60) {
        e.laserTimer -= dt;
        if (e.laserTimer <= 0) {
          const targetX = Math.max(26, Math.min(GAME_WIDTH - 26, this.player.x));
          if (e.kind === 'boss') {
            if (e.y >= e.targetY - 6) {
              const enraged = e.hp / e.maxHp < 0.5;
              // Always lock a lethal high-damage beam directly onto the player's current X!
              this.spawnLaser(targetX, 0, enraged ? 34 : 28, 2);
              if (enraged && st.id >= 4) {
                // Additional flanking laser corridors
                if (targetX - 105 > 24) this.spawnLaser(targetX - 105, 0, 22, 1);
                if (targetX + 105 < GAME_WIDTH - 24) this.spawnLaser(targetX + 105, 0, 22, 1);
              }
              e.laserTimer = Math.max(2.1, 3.8 - st.id * 0.34);
            }
          } else {
            this.spawnLaser(targetX, e.y + 18, 20, 1);
            e.laserTimer = Math.max(2.6, 3.8 - st.id * 0.2);
          }
        }
      }
    }

    this.enemies = this.enemies.filter((e) => e.kind === 'boss' || e.y < GAME_HEIGHT + 70);
  }

  private spawnLaser(x: number, y: number, width: number, damage = 1): void {
    this.lasers.push({
      x,
      y,
      width,
      warningTime: 0.92,
      maxWarningTime: 0.92,
      activeTime: 0.54,
      maxActiveTime: 0.54,
      damage,
      hasHitPlayer: false,
      color: '#ff1e56',
    });
  }

  private updateAsteroids(dt: number): void {
    for (const a of this.asteroids) {
      if (a.hitFlash > 0) a.hitFlash -= dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotSpeed * dt;
    }
    this.asteroids = this.asteroids.filter(
      (a) => a.y < GAME_HEIGHT + 70 && a.x > -70 && a.x < GAME_WIDTH + 70
    );
  }

  private updateLasers(dt: number): void {
    for (const l of this.lasers) {
      if (l.warningTime > 0) {
        l.warningTime -= dt;
        if (l.warningTime <= 0) {
          this.sound.playLaserBlast();
          this.addShake(0.18, 5);
        }
      } else {
        l.activeTime -= dt;
      }
    }
    this.lasers = this.lasers.filter((l) => l.warningTime > 0 || l.activeTime > 0);
  }

  private fireEnemyWeapon(e: Enemy): void {
    const st = this.currentStage;
    const spdMul = st.enemyBulletSpeedMul;
    const rateMul = st.enemyFireRateMul;

    const dx = this.player.x - e.x;
    const dy = this.player.y - e.y;
    const angleToPlayer = Math.atan2(dy, dx);

    const spawnShot = (
      x: number,
      y: number,
      angle: number,
      speed: number,
      color: string,
      kind: 'enemy_orb' | 'enemy_needle' = 'enemy_orb'
    ) => {
      this.bullets.push({
        x,
        y,
        vx: Math.cos(angle) * speed * spdMul,
        vy: Math.sin(angle) * speed * spdMul,
        radius: kind === 'enemy_needle' ? 4.8 : 5.6,
        damage: 1,
        fromPlayer: false,
        color,
        glow: color,
        kind,
      });
    };

    // Strict DANGER colors: crimson (#ff1e56), neon magenta (#ff0099), blazing red-orange (#ff4500)
    if (e.kind === 'scout') {
      spawnShot(e.x, e.y + 14, angleToPlayer, 210, '#ff1e56');
      e.fireTimer = 1.9 / rateMul;
    } else if (e.kind === 'striker') {
      spawnShot(e.x, e.y + 16, angleToPlayer - 0.16, 230, '#ff4500', 'enemy_needle');
      spawnShot(e.x, e.y + 16, angleToPlayer + 0.16, 230, '#ff4500', 'enemy_needle');
      e.fireTimer = 1.65 / rateMul;
    } else if (e.kind === 'heavy') {
      const spread = st.id >= 3 ? 2 : 1;
      for (let i = -spread; i <= spread; i++) {
        spawnShot(e.x, e.y + 20, Math.PI / 2 + i * 0.24, 195, '#ff0099');
      }
      e.fireTimer = 1.8 / rateMul;
    } else if (e.kind === 'elite') {
      const count = st.id >= 4 ? 12 : 8;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + e.age;
        spawnShot(e.x, e.y, a, 175, '#ff1e56');
      }
      e.fireTimer = 2.0 / rateMul;
    } else if (e.kind === 'boss') {
      const enraged = e.hp / e.maxHp < 0.5;
      const patterns = st.id >= 5 ? 4 : 3;
      e.phase = (e.phase + 1) % patterns;

      if (e.phase === 0) {
        const count = (enraged ? 18 : 13) + st.id;
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count + e.age * 0.75;
          spawnShot(e.x, e.y + 10, a, enraged ? 205 : 175, '#ff1e56');
        }
      } else if (e.phase === 1) {
        const spread = enraged ? 5 : 3;
        const half = Math.floor(spread / 2);
        for (const wx of [-54, 54]) {
          const a0 = Math.atan2(this.player.y - (e.y + 26), this.player.x - (e.x + wx));
          for (let i = -half; i <= half; i++) {
            spawnShot(e.x + wx, e.y + 26, a0 + i * 0.16, 240, '#ff4500', 'enemy_needle');
          }
        }
      } else if (e.phase === 2) {
        const count = (enraged ? 10 : 7) + Math.floor(st.id / 2);
        for (let i = 0; i < count; i++) {
          const a = Math.PI * 0.18 + (Math.PI * 0.64 * i) / (count - 1);
          spawnShot(e.x, e.y + 32, a, 195, '#ff0099');
        }
      } else {
        // Stage 5 Chaos Double Spiral!
        const count = 14;
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count + e.age * 2.1;
          spawnShot(e.x, e.y + 12, a, 215, '#ff0099', 'enemy_needle');
          spawnShot(e.x, e.y + 12, a + 0.12, 165, '#ff1e56', 'enemy_orb');
        }
      }

      e.fireTimer = (enraged ? 0.85 : 1.15) / rateMul;
    }
  }

  private updatePowerUps(dt: number): void {
    for (const p of this.powerUps) {
      p.age += dt;
      p.y += p.vy * dt;
    }
    this.powerUps = this.powerUps.filter((p) => p.y < GAME_HEIGHT + 30);
  }

  private updateCoins(dt: number): void {
    const p = this.player;
    const pullRadius = this.bossDefeated ? 999 : p.magnetRadius;
    for (const c of this.coins) {
      c.age += dt;
      c.vx *= 0.94;
      c.vy += 170 * dt;
      if (c.vy > 145) c.vy = 145;

      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist < pullRadius && dist > 1) {
        const pull = (this.bossDefeated ? 720 : 540) * dt;
        c.x += (dx / dist) * pull;
        c.y += (dy / dist) * pull;
      } else {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      }
    }

    this.coins = this.coins.filter((c) => c.y < GAME_HEIGHT + 30);
  }

  private collectPickupsOnly(): void {
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      const dx = c.x - this.player.x;
      const dy = c.y - this.player.y;
      if (dx * dx + dy * dy <= (c.radius + 22) * (c.radius + 22)) {
        this.runCoins += c.value;
        this.progression.addCoins(c.value);
        this.sound.playCoin();
        this.addFloatingText(c.x, c.y - 10, `+${c.value}`, '#fde047');
        this.coins.splice(i, 1);
      }
    }
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const item = this.powerUps[i];
      const dx = item.x - this.player.x;
      const dy = item.y - this.player.y;
      if (dx * dx + dy * dy <= (item.radius + 22) * (item.radius + 22)) {
        this.applyPowerUp(item);
        this.powerUps.splice(i, 1);
      }
    }
  }

  private handleCollisions(): void {
    // 1. Player bullets vs Enemies & Breakable Asteroids
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (!b.fromPlayer) continue;

      let removeBullet = false;

      for (const e of this.enemies) {
        if (b.hitIds && b.hitIds.includes(e.id)) continue;

        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const r = b.radius + e.radius;
        if (dx * dx + dy * dy <= r * r) {
          // Boss entry invulnerability while descending into arena
          if (e.kind === 'boss' && e.y < e.targetY - 6) {
            this.spawnParticles(b.x, b.y, '#94a3b8', 3, 90);
            removeBullet = true;
            break;
          }

          if (e.shield > 0) {
            e.shield = Math.max(0, e.shield - b.damage);
            this.spawnParticles(b.x, b.y, '#38bdf8', 5, 130);
          } else {
            e.hp -= b.damage;
            e.hitFlash = 0.08;
            this.spawnParticles(b.x, b.y, b.color, 4, 110);
          }
          this.sound.playEnemyHit();

          if (b.pierce && b.pierce > 0) {
            b.pierce -= 1;
            if (!b.hitIds) b.hitIds = [];
            b.hitIds.push(e.id);
          } else {
            removeBullet = true;
          }
          break;
        }
      }

      if (!removeBullet) {
        for (let j = this.asteroids.length - 1; j >= 0; j--) {
          const a = this.asteroids[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const r = b.radius + a.radius;
          if (dx * dx + dy * dy <= r * r) {
            a.hp -= b.damage;
            a.hitFlash = 0.08;
            this.spawnParticles(b.x, b.y, '#fb923c', 4, 110);
            this.sound.playEnemyHit();

            if (a.hp <= 0) {
              this.asteroids.splice(j, 1);
              this.addScore(180 * this.currentStage.id);
              this.sound.playExplosion(false);
              this.spawnParticles(a.x, a.y, '#f97316', 22, 190);
              this.spawnCoins(a.x, a.y, Math.round(10 * this.currentStage.coinMul), 2);
            }

            if (b.pierce && b.pierce > 0) {
              b.pierce -= 1;
            } else {
              removeBullet = true;
            }
            break;
          }
        }
      }

      if (removeBullet) {
        this.bullets.splice(i, 1);
      }
    }

    this.cleanupDeadEnemies();
    this.collectPickupsOnly();

    // 2. Enemy bullets, Enemies, Asteroids, and Active Lasers vs Player
    if (this.player.invincibleTimer > 0) return;

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (b.fromPlayer) continue;
      const dx = b.x - this.player.x;
      const dy = b.y - this.player.y;
      const r = b.radius + this.player.hitboxRadius;
      if (dx * dx + dy * dy <= r * r) {
        this.bullets.splice(i, 1);
        this.damagePlayer(1);
        return;
      }
    }

    for (const l of this.lasers) {
      if (l.warningTime <= 0 && !l.hasHitPlayer && this.player.y > l.y) {
        if (Math.abs(this.player.x - l.x) <= l.width * 0.5 + this.player.hitboxRadius) {
          l.hasHitPlayer = true;
          this.damagePlayer(l.damage);
          return;
        }
      }
    }

    for (let j = this.asteroids.length - 1; j >= 0; j--) {
      const a = this.asteroids[j];
      const dx = a.x - this.player.x;
      const dy = a.y - this.player.y;
      const r = a.radius * 0.8 + this.player.hitboxRadius;
      if (dx * dx + dy * dy <= r * r) {
        this.asteroids.splice(j, 1);
        this.spawnParticles(a.x, a.y, '#f97316', 22, 180);
        this.damagePlayer(1);
        return;
      }
    }

    for (const e of this.enemies) {
      const dx = e.x - this.player.x;
      const dy = e.y - this.player.y;
      const r = e.radius * 0.72 + this.player.hitboxRadius;
      if (dx * dx + dy * dy <= r * r) {
        if (e.kind !== 'boss') {
          e.hp = 0;
          this.cleanupDeadEnemies();
        }
        this.damagePlayer(1);
        return;
      }
    }
  }

  private spawnCoins(x: number, y: number, totalValue: number, pieces: number): void {
    const actualPieces = Math.max(1, Math.min(pieces, totalValue));
    const perPiece = Math.max(1, Math.round(totalValue / actualPieces));
    for (let i = 0; i < actualPieces; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * (actualPieces > 8 ? 175 : 85);
      this.coins.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        value: perPiece,
        radius: actualPieces > 8 ? 9 : 8,
        age: Math.random() * 2,
      });
    }
  }

  private cleanupDeadEnemies(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp > 0) continue;

      this.enemies.splice(i, 1);
      this.addScore(e.score);

      const isBoss = e.kind === 'boss';
      this.sound.playExplosion(isBoss || e.kind === 'elite');
      this.spawnParticles(
        e.x,
        e.y,
        isBoss ? '#facc15' : '#fb923c',
        isBoss ? 80 : 18,
        isBoss ? 320 : 170
      );
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 10,
        maxRadius: isBoss ? 280 : 52,
        life: isBoss ? 0.6 : 0.25,
        maxLife: isBoss ? 0.6 : 0.25,
        color: isBoss ? '#facc15' : '#fb7185',
      });

      const pieces = isBoss ? 18 : e.kind === 'elite' ? 4 : e.kind === 'heavy' ? 3 : e.kind === 'striker' ? 2 : 1;
      this.spawnCoins(e.x, e.y, e.coinValue, pieces);

      if (isBoss) {
        this.addShake(0.75, 16);
        this.bossActive = false;
        this.bossDefeated = true;
        this.victoryDelayTimer = 1.6;
        this.bullets = this.bullets.filter((b) => b.fromPlayer);
        this.lasers = [];
        this.asteroids = [];
        this.enemies = [];

        const isFirstClear = this.progression.markStageCleared(this.currentStage.id);
        this.clearBonusCoins = isFirstClear
          ? this.currentStage.clearRewardCoins
          : this.currentStage.repeatRewardCoins;
        this.progression.addCoins(this.clearBonusCoins);
        this.sound.playVictory();
        this.addFloatingText(
          e.x,
          e.y,
          `BOSS DEFEATED! ${isFirstClear ? '首通' : '通关'} +${this.clearBonusCoins}💎`,
          '#facc15'
        );
        break;
      } else {
        this.stageKills += 1;
        this.maybeDropPowerUp(e);
      }
    }
  }

  private maybeDropPowerUp(e: Enemy): void {
    const chance = e.kind === 'elite' ? 0.85 : e.kind === 'heavy' ? 0.38 : 0.13;
    if (Math.random() > chance) return;

    const r = Math.random();
    let kind: PowerUpKind = 'power';
    if (r > 0.82) kind = 'heal';
    else if (r > 0.64) kind = 'shield';
    else if (r > 0.48) kind = 'bomb';

    this.spawnPowerUp(e.x, e.y, kind);
  }

  private spawnPowerUp(x: number, y: number, kind: PowerUpKind): void {
    this.powerUps.push({
      x,
      y,
      vy: 82,
      radius: 14,
      kind,
      age: 0,
    });
  }

  private applyPowerUp(item: PowerUp): void {
    const p = this.player;
    this.sound.playPowerUp();
    this.addScore(150);

    if (item.kind === 'power') {
      if (p.power < 5) {
        p.power += 1;
        this.addFloatingText(p.x, p.y - 28, `POWER LV.${p.power}`, '#fb923c');
      } else {
        this.addScore(500);
        this.addFloatingText(p.x, p.y - 28, 'MAX POWER +500', '#facc15');
      }
    } else if (item.kind === 'bomb') {
      p.bombs = Math.min(7, p.bombs + 1);
      this.addFloatingText(p.x, p.y - 28, 'BOMB +1', '#38bdf8');
    } else if (item.kind === 'shield') {
      p.hasShield = true;
      this.addFloatingText(p.x, p.y - 28, 'SHIELD ON', '#c084fc');
    } else if (item.kind === 'heal') {
      if (p.hp < p.maxHp) {
        p.hp += 1;
        this.addFloatingText(p.x, p.y - 28, 'HP +1', '#4ade80');
      } else {
        this.addScore(300);
        this.addFloatingText(p.x, p.y - 28, 'FULL HP +300', '#4ade80');
      }
    }
  }

  private damagePlayer(amount = 1): void {
    const p = this.player;
    this.sound.playPlayerHit();
    this.addShake(0.32, 9);

    if (p.hasShield) {
      p.hasShield = false;
      p.invincibleTimer = 1.25;
      this.shockwaves.push({
        x: p.x,
        y: p.y,
        radius: 20,
        maxRadius: 90,
        life: 0.3,
        maxLife: 0.3,
        color: '#a855f7',
      });
      this.addFloatingText(p.x, p.y - 30, 'SHIELD BROKEN', '#c084fc');
      return;
    }

    p.hp -= amount;
    p.power = Math.max(1, p.power - 1);
    p.invincibleTimer = 1.35;
    this.spawnParticles(p.x, p.y, '#38bdf8', 26, 200);

    if (amount >= 2) {
      this.addFloatingText(p.x, p.y - 32, `激光重击 -${amount} HP!`, '#ff1e56');
    }

    this.bullets = this.bullets.filter(
      (b) => b.fromPlayer || Math.hypot(b.x - p.x, b.y - p.y) > 85
    );

    if (p.hp <= 0) {
      this.sound.playExplosion(true);
      this.spawnParticles(p.x, p.y, '#f43f5e', 55, 260);
      this.state = 'gameover';
      this.emitHud();
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    }
  }

  private addShake(duration: number, intensity: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnParticles(x: number, y: number, color: string, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * maxSpeed;
      const life = 0.25 + Math.random() * 0.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life,
        maxLife: life,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  private updateEffects(dt: number): void {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const w of this.shockwaves) {
      w.life -= dt;
      const p = 1 - w.life / w.maxLife;
      w.radius = w.maxRadius * p;
    }
    this.shockwaves = this.shockwaves.filter((w) => w.life > 0);

    for (const t of this.floatingTexts) {
      t.y += t.vy * dt;
      t.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((t) => t.life > 0);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.save();

    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.45);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawBackground(ctx, this.stars, this.elapsedTime, this.bgOffset, this.currentStage);

    if (this.state !== 'menu') {
      drawShockwaves(ctx, this.shockwaves);
      drawLasers(ctx, this.lasers, this.elapsedTime);
      drawCoins(ctx, this.coins);
      for (const item of this.powerUps) drawPowerUp(ctx, item);
      drawAsteroids(ctx, this.asteroids);
      for (const b of this.bullets) drawBullet(ctx, b);
      for (const e of this.enemies) drawEnemy(ctx, e, this.elapsedTime);
      if (this.player.hp > 0) {
        drawPlayer(ctx, this.player, this.elapsedTime);
      }
      drawParticles(ctx, this.particles);
      drawFloatingTexts(ctx, this.floatingTexts);

      if (this.warningBannerTimer > 0 && Math.floor(this.elapsedTime * 8) % 2 === 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(225, 29, 72, 0.28)';
        ctx.fillRect(0, GAME_HEIGHT * 0.42 - 30, GAME_WIDTH, 60);
        ctx.fillStyle = '#fda4af';
        ctx.font = '900 22px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`⚠ BOSS 降临：${this.currentStage.bossName} ⚠`, GAME_WIDTH / 2, GAME_HEIGHT * 0.42);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.kind === 'boss');
    const shipDef = getShipDef(this.player.shipId);
    const progress = this.bossActive || this.bossDefeated
      ? 1
      : Math.min(1, this.stageKills / Math.max(1, this.currentStage.quota));

    this.onHudUpdate({
      score: this.score,
      bestScore: this.bestScore,
      coins: this.progression.getCoins(),
      runCoins: this.runCoins,
      clearBonusCoins: this.clearBonusCoins,
      stageId: this.currentStage.id,
      stageName: this.currentStage.name,
      stageProgress: progress,
      bossName: this.currentStage.bossName,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      power: this.player.power,
      bombs: this.player.bombs,
      bossHpRatio: boss ? Math.max(0, boss.hp / boss.maxHp) : null,
      muted: this.sound.isMuted(),
      shipName: shipDef.name,
      state: this.state,
    });
  }
}
