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
    description: '均衡型经典雷电战机，操作灵活，适合前期熟悉走位与积累星币。',
  },
  {
    id: 'raptor',
    name: '烈焰猛禽',
    subtitle: 'BLAZE RAPTOR',
    price: 1200,
    baseHp: 4,
    baseSpeed: 355,
    baseDamageMul: 1.24,
    baseBombs: 2,
    startShield: false,
    accentColor: '#f97316',
    weaponTag: '炽焰等离子 · 追踪烈焰弹',
    description: '前掠翼重火力战机，自带炽焰弹幕与辅助追踪导弹，清杂效率显著提升。',
  },
  {
    id: 'phantom',
    name: '幻影雷神',
    subtitle: 'PHANTOM THUNDER',
    price: 4500,
    baseHp: 5,
    baseSpeed: 385,
    baseDamageMul: 1.5,
    baseBombs: 2,
    startShield: true,
    accentColor: '#a855f7',
    weaponTag: '穿透雷电激光 · 紫电扇刃',
    description: '赛博隐形战机，开局自带能量护盾，主炮可穿透整排敌机并倾泻紫电弹幕。',
  },
  {
    id: 'valkyrie',
    name: '雷霆战神',
    subtitle: 'THUNDER WAR GOD',
    price: 11000,
    baseHp: 5,
    baseSpeed: 405,
    baseDamageMul: 1.82,
    baseBombs: 3,
    startShield: true,
    accentColor: '#e879f9',
    weaponTag: '双僚机 · 紫金光柱 · 星辰追踪',
    description: '经典机甲战神，双僚机伴飞齐射与紫金穿透光束，征服前期星域的中坚主力。',
  },
  {
    id: 'frostdragon',
    name: '极冰霜龙',
    subtitle: 'FROST DRAGON PRIME',
    price: 20000,
    baseHp: 6,
    baseSpeed: 425,
    baseDamageMul: 2.2,
    baseBombs: 3,
    startShield: true,
    accentColor: '#22d3ee',
    weaponTag: '极寒冰柱 · 冰棱散刃 · 双冰翼僚机',
    description: '冰晶龙翼重装机甲，极光冰柱穿透多敌并散射高爆寒冰棱刃，清场极具压迫感。',
  },
  {
    id: 'seraphim',
    name: '绯红炽天使',
    subtitle: 'CRIMSON SERAPHIM',
    price: 34000,
    baseHp: 6,
    baseSpeed: 440,
    baseDamageMul: 2.65,
    baseBombs: 4,
    startShield: true,
    accentColor: '#fb7185',
    weaponTag: '烈阳审判光柱 · 六翼炎刃 · 双圣炎僚机',
    description: '展开炽烈六翼光羽的天使级旗舰，烈阳主炮与圣炎飞弹如天降神罚，横扫高难要塞。',
  },
  {
    id: 'celestial',
    name: '创世星皇',
    subtitle: 'CELESTIAL SOVEREIGN',
    price: 54000,
    baseHp: 7,
    baseSpeed: 460,
    baseDamageMul: 3.2,
    baseBombs: 4,
    startShield: true,
    accentColor: '#facc15',
    weaponTag: '四星环浮游炮 · 创世彩虹光柱 · 棱镜星弹',
    description: '宇宙终极神机！四枚轨道星辰浮游炮环绕齐射，创世彩虹主炮专为突破第 10 关终极圣殿而生。',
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
    baseCost: 180,
    stepCost: 260,
    effectText: (lvl) => `伤害 +${lvl * 10}% · 射速/弹道强化`,
  },
  armor: {
    label: '装甲强化',
    icon: '🛡️',
    maxLevel: 3,
    baseCost: 160,
    stepCost: 240,
    effectText: (lvl) => `最大生命 +${lvl}`,
  },
  engine: {
    label: '引擎与磁吸',
    icon: '⚡',
    maxLevel: 4,
    baseCost: 140,
    stepCost: 200,
    effectText: (lvl) => `移速 +${lvl * 18} · 吸金范围 +${lvl * 30}`,
  },
  bomb: {
    label: '核弹扩容',
    icon: '💣',
    maxLevel: 3,
    baseCost: 240,
    stepCost: 340,
    effectText: (lvl) => `初始核弹 +${lvl} · 核弹伤害 +${lvl * 25}%`,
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
      frostdragon: defaultUpgrades(),
      seraphim: defaultUpgrades(),
      celestial: defaultUpgrades(),
    },
    unlockedStage: 1,
    selectedStage: 1,
    clearedStages: [],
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
      const owned: ShipId[] =
        Array.isArray(parsed.ownedShips) && parsed.ownedShips.length > 0
          ? parsed.ownedShips.filter((id): id is ShipId => SHIP_CATALOG.some((s) => s.id === id))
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
      const clearedStages = Array.isArray(parsed.clearedStages)
        ? parsed.clearedStages.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= maxStage)
        : Array.from({ length: unlockedStage - 1 }, (_, i) => i + 1);

      return {
        coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
        ownedShips: owned,
        selectedShip: selected,
        upgrades,
        unlockedStage,
        selectedStage,
        clearedStages,
      };
    } catch {
      return fallback;
    }
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  public resetAll(): void {
    this.data = createDefaultProgression();
    this.save();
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
    const tierMuls: Record<ShipId, number> = {
      falcon: 1.0,
      raptor: 1.5,
      phantom: 2.2,
      valkyrie: 3.1,
      frostdragon: 4.2,
      seraphim: 5.5,
      celestial: 7.2,
    };
    return Math.round((meta.baseCost + level * meta.stepCost) * tierMuls[shipId]);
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

  public isStageCleared(stageId: number): boolean {
    return this.data.clearedStages.includes(stageId);
  }

  public selectStage(stageId: number): boolean {
    if (stageId < 1 || stageId > this.data.unlockedStage) return false;
    this.data.selectedStage = stageId;
    this.save();
    return true;
  }

  public markStageCleared(stageId: number): boolean {
    const isFirstClear = !this.data.clearedStages.includes(stageId);
    if (isFirstClear) {
      this.data.clearedStages.push(stageId);
    }
    const next = Math.min(STAGE_CATALOG.length, stageId + 1);
    if (next > this.data.unlockedStage) {
      this.data.unlockedStage = next;
    }
    this.save();
    return isFirstClear;
  }
}
