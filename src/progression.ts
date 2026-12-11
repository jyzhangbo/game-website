import { STAGE_CATALOG } from './stages';
import { ProgressionData, ShipDefinition, ShipId, ShipUpgrades, UpgradeKey } from './types';

const STORAGE_KEY = 'raiden_star_strike_progression_v1';

export const SHIP_CATALOG: ShipDefinition[] = [
  {
    id: 'falcon',
    name: '隼式 MK-I',
    subtitle: 'FALCON INTERCEPTOR',
    price: 0,
    baseHp: 4,
    baseSpeed: 330,
    baseDamageMul: 1.0,
    baseBombs: 2,
    startShield: false,
    accentColor: '#38bdf8',
    weaponTag: '高速机炮 · 离子散射',
    description: '均衡型经典雷电战机，操作灵活，适合前期攒金币与熟悉弹幕。',
  },
  {
    id: 'raptor',
    name: '烈焰猛禽',
    subtitle: 'BLAZE RAPTOR',
    price: 350,
    baseHp: 5,
    baseSpeed: 360,
    baseDamageMul: 1.38,
    baseBombs: 2,
    startShield: false,
    accentColor: '#f97316',
    weaponTag: '炽焰等离子 · 追踪烈焰弹',
    description: '前掠翼重火力战机，自带炽焰弹幕与高频追踪导弹，爆发力十足。',
  },
  {
    id: 'phantom',
    name: '幻影雷神',
    subtitle: 'PHANTOM THUNDER',
    price: 1200,
    baseHp: 6,
    baseSpeed: 395,
    baseDamageMul: 1.85,
    baseBombs: 3,
    startShield: true,
    accentColor: '#a855f7',
    weaponTag: '穿透雷电激光 · 紫电扇刃',
    description: '赛博隐形战机，开局自带能量护盾，主炮可穿透敌机并倾泻雷电弹幕。',
  },
  {
    id: 'valkyrie',
    name: '雷霆战神',
    subtitle: 'THUNDER WAR GOD',
    price: 3000,
    baseHp: 7,
    baseSpeed: 425,
    baseDamageMul: 2.45,
    baseBombs: 3,
    startShield: true,
    accentColor: '#e879f9',
    weaponTag: '双僚机 · 紫金光柱 · 星辰追踪',
    description: '终极机甲战神，双僚机伴飞齐射，超载紫金光束与星辰导弹横扫星海。',
  },
];

export const UPGRADE_META: Record<
  UpgradeKey,
  {
    label: string;
    icon: string;
    maxLevel: number;
    baseCost: number;
    stepCost: number;
    effectText: (level: number) => string;
  }
> = {
  firepower: {
    label: '火力改装',
    icon: '🔥',
    maxLevel: 5,
    baseCost: 80,
    stepCost: 90,
    effectText: (lvl) => `伤害 +${lvl * 18}% · 射速/弹道强化`,
  },
  armor: {
    label: '装甲强化',
    icon: '🛡️',
    maxLevel: 4,
    baseCost: 70,
    stepCost: 80,
    effectText: (lvl) => `最大生命 +${lvl}`,
  },
  engine: {
    label: '引擎与磁吸',
    icon: '⚡',
    maxLevel: 4,
    baseCost: 60,
    stepCost: 70,
    effectText: (lvl) => `移速 +${lvl * 22} · 吸金范围 +${lvl * 35}`,
  },
  bomb: {
    label: '核弹扩容',
    icon: '💣',
    maxLevel: 3,
    baseCost: 110,
    stepCost: 130,
    effectText: (lvl) => `初始核弹 +${lvl} · 核弹伤害 +${lvl * 35}%`,
  },
};

function defaultUpgrades(): ShipUpgrades {
  return { firepower: 0, armor: 0, engine: 0, bomb: 0 };
}

function createDefaultProgression(): ProgressionData {
  return {
    coins: 0,
    ownedShips: ['falcon'],
    selectedShip: 'falcon',
    upgrades: {
      falcon: defaultUpgrades(),
      raptor: defaultUpgrades(),
      phantom: defaultUpgrades(),
      valkyrie: defaultUpgrades(),
    },
    unlockedStage: 1,
    selectedStage: 1,
  };
}

export function getShipDef(id: ShipId): ShipDefinition {
  return SHIP_CATALOG.find((s) => s.id === id) ?? SHIP_CATALOG[0];
}

export class ProgressionStore {
  private data: ProgressionData;

  constructor() {
    this.data = this.load();
  }

  private load(): ProgressionData {
    const fallback = createDefaultProgression();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<ProgressionData>;
      const owned: ShipId[] = Array.isArray(parsed.ownedShips) && parsed.ownedShips.length > 0
        ? (parsed.ownedShips.filter((id): id is ShipId =>
            SHIP_CATALOG.some((s) => s.id === id)
          ))
        : ['falcon'];
      if (!owned.includes('falcon')) owned.unshift('falcon');

      const selected: ShipId =
        parsed.selectedShip && owned.includes(parsed.selectedShip) ? parsed.selectedShip : 'falcon';

      const upgrades = createDefaultProgression().upgrades;
      if (parsed.upgrades) {
        for (const ship of SHIP_CATALOG) {
          const u = parsed.upgrades[ship.id];
          if (u) {
            upgrades[ship.id] = {
              firepower: Math.min(UPGRADE_META.firepower.maxLevel, Math.max(0, Number(u.firepower) || 0)),
              armor: Math.min(UPGRADE_META.armor.maxLevel, Math.max(0, Number(u.armor) || 0)),
              engine: Math.min(UPGRADE_META.engine.maxLevel, Math.max(0, Number(u.engine) || 0)),
              bomb: Math.min(UPGRADE_META.bomb.maxLevel, Math.max(0, Number(u.bomb) || 0)),
            };
          }
        }
      }

      const maxStage = STAGE_CATALOG.length;
      const unlockedStage = Math.min(maxStage, Math.max(1, Math.floor(Number(parsed.unlockedStage) || 1)));
      const selectedStage = Math.min(unlockedStage, Math.max(1, Math.floor(Number(parsed.selectedStage) || 1)));

      return {
        coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
        ownedShips: owned,
        selectedShip: selected,
        upgrades,
        unlockedStage,
        selectedStage,
      };
    } catch {
      return fallback;
    }
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  public getCoins(): number {
    return this.data.coins;
  }

  public addCoins(amount: number): void {
    if (amount <= 0) return;
    this.data.coins += Math.floor(amount);
    this.save();
  }

  public isOwned(shipId: ShipId): boolean {
    return this.data.ownedShips.includes(shipId);
  }

  public getSelectedShip(): ShipId {
    return this.data.selectedShip;
  }

  public selectShip(shipId: ShipId): boolean {
    if (!this.isOwned(shipId)) return false;
    this.data.selectedShip = shipId;
    this.save();
    return true;
  }

  public buyShip(shipId: ShipId): boolean {
    if (this.isOwned(shipId)) return false;
    const def = getShipDef(shipId);
    if (this.data.coins < def.price) return false;
    this.data.coins -= def.price;
    this.data.ownedShips.push(shipId);
    this.data.selectedShip = shipId;
    this.save();
    return true;
  }

  public getUpgrades(shipId: ShipId): ShipUpgrades {
    return { ...this.data.upgrades[shipId] };
  }

  public getUpgradeCost(shipId: ShipId, key: UpgradeKey): number {
    const level = this.data.upgrades[shipId][key];
    const meta = UPGRADE_META[key];
    const shipIdx = SHIP_CATALOG.findIndex((s) => s.id === shipId);
    const tierMul = 1 + Math.max(0, shipIdx) * 0.35;
    return Math.round((meta.baseCost + level * meta.stepCost) * tierMul);
  }

  public buyUpgrade(shipId: ShipId, key: UpgradeKey): boolean {
    if (!this.isOwned(shipId)) return false;
    const meta = UPGRADE_META[key];
    const current = this.data.upgrades[shipId][key];
    if (current >= meta.maxLevel) return false;

    const cost = this.getUpgradeCost(shipId, key);
    if (this.data.coins < cost) return false;

    this.data.coins -= cost;
    this.data.upgrades[shipId][key] = current + 1;
    this.save();
    return true;
  }

  public getUnlockedStage(): number {
    return this.data.unlockedStage;
  }

  public getSelectedStage(): number {
    return this.data.selectedStage;
  }

  public selectStage(stageId: number): boolean {
    if (stageId < 1 || stageId > this.data.unlockedStage) return false;
    this.data.selectedStage = stageId;
    this.save();
    return true;
  }

  public markStageCleared(stageId: number): boolean {
    const next = Math.min(STAGE_CATALOG.length, stageId + 1);
    let newlyUnlocked = false;
    if (next > this.data.unlockedStage) {
      this.data.unlockedStage = next;
      newlyUnlocked = true;
    }
    this.save();
    return newlyUnlocked;
  }
}
