export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 720;

export type GameState = 'menu' | 'playing' | 'paused' | 'gameover' | 'victory';

export type ShipId =
  | 'falcon'
  | 'raptor'
  | 'phantom'
  | 'valkyrie'
  | 'frostdragon'
  | 'seraphim'
  | 'celestial';

export type UpgradeKey = 'firepower' | 'armor' | 'engine' | 'bomb';

export interface ShipUpgrades {
  firepower: number; // 0..5
  armor: number; // 0..4
  engine: number; // 0..4
  bomb: number; // 0..3
}

export interface ShipDefinition {
  id: ShipId;
  name: string;
  subtitle: string;
  price: number;
  baseHp: number;
  baseSpeed: number;
  baseDamageMul: number;
  baseBombs: number;
  startShield: boolean;
  accentColor: string;
  weaponTag: string;
  description: string;
}

export interface StageDefinition {
  id: number; // 1..5
  name: string;
  subtitle: string;
  bossName: string;
  recommendedPower: number;
  difficultyStars: number;
  quota: number; // enemy kills needed before Boss spawns
  enemyHpMul: number;
  enemyFireRateMul: number;
  enemyBulletSpeedMul: number;
  bossHp: number;
  coinMul: number;
  clearRewardCoins: number;
  repeatRewardCoins: number;
  hasAsteroids: boolean;
  hasSniperLasers: boolean;
  hasEnemyShields: boolean;
  bossSummonsMinions: boolean;
  theme: {
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    planetLight: string;
    planetMid: string;
    atmoColor: string;
    nebulaColor: string;
    accent: string;
  };
  mechanicsTag: string;
  description: string;
}

export interface ProgressionData {
  coins: number;
  ownedShips: ShipId[];
  selectedShip: ShipId;
  upgrades: Record<ShipId, ShipUpgrades>;
  unlockedStage: number; // 1..5
  selectedStage: number; // 1..5
  clearedStages: number[];
}

export type EnemyKind = 'scout' | 'striker' | 'heavy' | 'elite' | 'boss';

export type PowerUpKind = 'power' | 'bomb' | 'shield' | 'heal';

export interface Player {
  shipId: ShipId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  magnetRadius: number;
  damageMul: number;
  firepowerLevel: number;
  bombPowerMul: number;
  hitboxRadius: number;
  hp: number;
  maxHp: number;
  power: number; // 1..5 in-run pickup level
  bombs: number;
  hasShield: boolean;
  invincibleTimer: number;
  fireCooldown: number;
  missileCooldown: number;
  droneCooldown: number;
  bank: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  color: string;
  glow: string;
  pierce?: number;
  hitIds?: number[];
  kind:
    | 'vulcan'
    | 'plasma'
    | 'flame'
    | 'laser'
    | 'lightning'
    | 'starbeam'
    | 'icebeam'
    | 'ice_shard'
    | 'solarbeam'
    | 'prismbeam'
    | 'missile'
    | 'star_missile'
    | 'enemy_orb'
    | 'enemy_needle';
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  score: number;
  coinValue: number;
  fireTimer: number;
  laserTimer: number;
  age: number;
  phase: number;
  summonThreshold: number;
  hitFlash: number;
  baseX: number;
  targetY: number;
}

export interface AsteroidHazard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  rot: number;
  rotSpeed: number;
  hitFlash: number;
  sides: number[];
}

export interface LaserHazard {
  x: number;
  y: number;
  width: number;
  warningTime: number;
  maxWarningTime: number;
  activeTime: number;
  maxActiveTime: number;
  damage: number;
  hasHitPlayer?: boolean;
  color: string;
}

export interface PlayerBeam {
  x: number;
  y: number;
  width: number;
  hitHalfWidth: number;
  shipId: ShipId;
  impactYs: number[];
}

export interface PowerUp {
  x: number;
  y: number;
  vy: number;
  radius: number;
  kind: PowerUpKind;
  age: number;
}

export interface CoinDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  radius: number;
  age: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  hue: number;
}

export interface HudSnapshot {
  score: number;
  bestScore: number;
  coins: number;
  runCoins: number;
  clearBonusCoins: number;
  stageId: number;
  stageName: string;
  stageProgress: number; // 0..1
  bossName: string;
  hp: number;
  maxHp: number;
  power: number;
  bombs: number;
  bossHpRatio: number | null;
  muted: boolean;
  shipName: string;
  state: GameState;
}
