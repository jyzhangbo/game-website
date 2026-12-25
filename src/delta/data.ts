export type WeaponId = 'car15' | 'mp5' | 'akm' | 'm250';
export type ArmorId = 'vest1' | 'vest3' | 'vest5';
export type OperatorId = 'dwolf' | 'vyron' | 'stinger' | 'luna';
export type MapId = 'dam' | 'space';
export type LootRarity = 'common' | 'blue' | 'purple' | 'gold' | 'red';

export interface OperatorDef {
  id: OperatorId;
  name: string;
  codename: string;
  role: string;
  icon: string;
  accent: string;
  skillName: string;
  skillCooldown: number;
  passiveName: string;
  description: string;
}

export const OPERATORS: OperatorDef[] = [
  {
    id: 'dwolf',
    name: '红狼',
    codename: 'D-WOLF · 突击',
    role: '突击突破',
    icon: '🐺',
    accent: '#ef4444',
    skillName: '动力外骨骼 + 三联手炮',
    skillCooldown: 14,
    passiveName: '战术滑铲 (疾跑按 C)',
    description: '按 [Q] 启动外骨骼极速突进并发射高爆手炮轰碎掩体敌群，疾跑按 [C] 可低姿滑铲！',
  },
  {
    id: 'vyron',
    name: '威龙',
    codename: 'VYRON · 突击',
    role: '高空机动',
    icon: '⚡',
    accent: '#38bdf8',
    skillName: '动能喷气跃迁',
    skillCooldown: 9,
    passiveName: '动能加速落地无伤',
    description: '按 [Q] 向前上方喷气爆发跃迁，轻松翻越集装箱、极速转点与高空偷袭！',
  },
  {
    id: 'stinger',
    name: '蜂医',
    codename: 'STINGER · 支援',
    role: '医疗续航',
    icon: '💉',
    accent: '#10b981',
    skillName: '激素枪 + 蜂巢治疗烟',
    skillCooldown: 15,
    passiveName: '单排摸金续航之王',
    description: '按 [Q] 释放绿色治疗烟雾并瞬间持续回复 75 HP，省药容错超高，单排摸大红首选！',
  },
  {
    id: 'luna',
    name: '露娜',
    codename: 'LUNA · 侦察',
    role: '透视侦察',
    icon: '🏹',
    accent: '#facc15',
    skillName: '侦察脉冲箭',
    skillCooldown: 13,
    passiveName: '全图透视防老六',
    description: '按 [Q] 发射探测脉冲，10 秒内 3D 透视高亮全图敌兵、Boss 赛伊德与金色保险箱位置！',
  },
];

export function getOperatorDef(id: OperatorId): OperatorDef {
  return OPERATORS.find((o) => o.id === id) ?? OPERATORS[0];
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  tag: string;
  price: number;
  damage: number;
  fireInterval: number; // seconds
  magSize: number;
  reloadTime: number;
  spread: number; // radians
  bulletSpeed: number;
  penetration: number; // 0..1 armor bypass
  color: string;
  description: string;
}

export interface ArmorDef {
  id: ArmorId;
  name: string;
  tier: number;
  price: number;
  maxArmor: number;
  damageReduction: number; // portion absorbed by armor
  description: string;
}

export interface LootItemDef {
  id: string;
  name: string;
  icon: string;
  rarity: LootRarity;
  value: number;
}

export interface RectWall {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface LootBoxSpec {
  x: number;
  y: number;
  kind: 'safe' | 'weapon' | 'med' | 'crate';
  label: string;
}

export interface ExtractZoneSpec {
  x: number;
  y: number;
  r: number;
  name: string;
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  dangerLabel: string;
  width: number;
  height: number;
  floorColor: string;
  gridColor: string;
  wallColor: string;
  wallTopColor: string;
  lootTierBonus: number; // increases gold/red odds
  enemyCount: number;
  bossName: string;
  bossPos: { x: number; y: number };
  bossHp: number;
  bossArmor: number;
  playerSpawn: { x: number; y: number };
  walls: RectWall[];
  boxes: LootBoxSpec[];
  extracts: ExtractZoneSpec[];
}

export const RARITY_STYLE: Record<
  LootRarity,
  { label: string; color: string; bg: string; border: string }
> = {
  common: { label: '普通', color: '#cbd5e1', bg: 'rgba(100,116,139,0.22)', border: '#64748b' },
  blue: { label: '精良', color: '#60a5fa', bg: 'rgba(59,130,246,0.22)', border: '#3b82f6' },
  purple: { label: '史诗', color: '#c084fc', bg: 'rgba(168,85,247,0.24)', border: '#a855f7' },
  gold: { label: '传说', color: '#facc15', bg: 'rgba(250,204,21,0.24)', border: '#eab308' },
  red: { label: '大红典藏', color: '#ff4d6d', bg: 'rgba(244,63,94,0.32)', border: '#ff2a55' },
};

export const WEAPONS: WeaponDef[] = [
  {
    id: 'car15',
    name: 'CAR-15 突击步枪',
    tag: '制式均衡',
    price: 0,
    damage: 24,
    fireInterval: 0.135,
    magSize: 30,
    reloadTime: 1.55,
    spread: 0.045,
    bulletSpeed: 920,
    penetration: 0.35,
    color: '#fde047',
    description: '特战干员制式步枪，弹道平稳，适合零号大坝初期摸金发育。',
  },
  {
    id: 'mp5',
    name: 'MP5 战术冲锋枪',
    tag: '极速近战',
    price: 28000,
    damage: 21,
    fireInterval: 0.082,
    magSize: 40,
    reloadTime: 1.3,
    spread: 0.065,
    bulletSpeed: 860,
    penetration: 0.42,
    color: '#38bdf8',
    description: '超高射速 + 极快换弹，走廊遭遇战瞬间融化阿萨拉卫兵。',
  },
  {
    id: 'akm',
    name: 'AKM 满改重步枪',
    tag: '高伤穿甲',
    price: 75000,
    damage: 38,
    fireInterval: 0.145,
    magSize: 30,
    reloadTime: 1.65,
    spread: 0.04,
    bulletSpeed: 980,
    penetration: 0.65,
    color: '#fb923c',
    description: '7.62mm 高穿甲弹药，三枪放倒重甲突击兵，远近通吃。',
  },
  {
    id: 'm250',
    name: 'M250 通用机枪',
    tag: '火力压制 · 终极',
    price: 185000,
    damage: 34,
    fireInterval: 0.092,
    magSize: 75,
    reloadTime: 2.1,
    spread: 0.036,
    bulletSpeed: 1060,
    penetration: 0.82,
    color: '#f43f5e',
    description: '75 发超大弹链 + 顶级 5 级穿甲弹，横扫航天基地与 Boss 小队！',
  },
];

export const ARMORS: ArmorDef[] = [
  {
    id: 'vest1',
    name: '1 级轻型战术甲',
    tier: 1,
    price: 0,
    maxArmor: 55,
    damageReduction: 0.45,
    description: '基础防弹背心，抵挡小口径流弹。',
  },
  {
    id: 'vest3',
    name: '3 级特战防弹衣',
    tier: 3,
    price: 36000,
    maxArmor: 110,
    damageReduction: 0.65,
    description: '高强度陶瓷插板，大幅提升核心区对枪容错率。',
  },
  {
    id: 'vest5',
    name: '5 级泰坦重装护甲',
    tier: 5,
    price: 120000,
    maxArmor: 185,
    damageReduction: 0.8,
    description: '哈夫克顶级重甲，硬刚 Boss 爆发点射依然稳如泰山！',
  },
];

export const LOOT_POOL: LootItemDef[] = [
  // Common
  { id: 'wire', name: '军用铜导线', icon: '🔌', rarity: 'common', value: 2400 },
  { id: 'battery', name: '锂电池组', icon: '🔋', rarity: 'common', value: 3200 },
  { id: 'tape', name: '战术胶带', icon: '🩹', rarity: 'common', value: 1900 },
  { id: 'dogtag', name: '阿萨拉铭牌', icon: '🏷️', rarity: 'common', value: 4500 },
  // Blue
  { id: 'ssd', name: '加密硬盘', icon: '💾', rarity: 'blue', value: 9800 },
  { id: 'scope', name: '全息瞄准镜', icon: '🔭', rarity: 'blue', value: 13500 },
  { id: 'radio', name: '战术加密电台', icon: '📻', rarity: 'blue', value: 15800 },
  // Purple
  { id: 'watch', name: '军官金怀表', icon: '⌚', rarity: 'purple', value: 28000 },
  { id: 'gpu', name: '军用算力显卡', icon: '🖥️', rarity: 'purple', value: 39000 },
  { id: 'intel', name: '哈夫克机密档案', icon: '📁', rarity: 'purple', value: 46000 },
  // Gold
  { id: 'goldbar', name: '纯金金条', icon: '🪙', rarity: 'gold', value: 78000 },
  { id: 'champagne', name: '典藏香槟', icon: '🍾', rarity: 'gold', value: 92000 },
  { id: 'drone_core', name: '无人机主控核', icon: '🛸', rarity: 'gold', value: 115000 },
  // RED (大红典藏!)
  { id: 'gazelle', name: '黄金瞪羚', icon: '🦌', rarity: 'red', value: 245000 },
  { id: 'tear', name: '海洋之泪', icon: '💧', rarity: 'red', value: 320000 },
  { id: 'heart', name: '非洲之心', icon: '💎', rarity: 'red', value: 480000 },
  { id: 'ventilator', name: '复苏呼吸机', icon: '🫁', rarity: 'red', value: 390000 },
];

export function rollLootItem(
  boxKind: LootBoxSpec['kind'],
  mapBonus: number,
  guaranteedHigh = false
): LootItemDef {
  const r = Math.random();
  let rarity: LootRarity = 'common';

  if (guaranteedHigh) {
    if (r < 0.28 + mapBonus * 0.14) rarity = 'red';
    else if (r < 0.72) rarity = 'gold';
    else rarity = 'purple';
  } else if (boxKind === 'safe') {
    if (r < 0.16 + mapBonus * 0.12) rarity = 'red';
    else if (r < 0.48 + mapBonus * 0.14) rarity = 'gold';
    else if (r < 0.85) rarity = 'purple';
    else rarity = 'blue';
  } else if (boxKind === 'weapon') {
    if (r < 0.05 + mapBonus * 0.05) rarity = 'red';
    else if (r < 0.22 + mapBonus * 0.1) rarity = 'gold';
    else if (r < 0.56) rarity = 'purple';
    else if (r < 0.88) rarity = 'blue';
  } else {
    if (r < 0.02 + mapBonus * 0.03) rarity = 'red';
    else if (r < 0.11 + mapBonus * 0.06) rarity = 'gold';
    else if (r < 0.34) rarity = 'purple';
    else if (r < 0.68) rarity = 'blue';
  }

  const candidates = LOOT_POOL.filter((item) => item.rarity === rarity);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const MAPS: MapDef[] = [
  {
    id: 'dam',
    name: '零号大坝',
    subtitle: 'ZERO DAM // 常规摸金行动',
    dangerLabel: '常规 · 推荐 1~3 级甲',
    width: 1760,
    height: 1240,
    floorColor: '#1b221e',
    gridColor: 'rgba(148, 163, 184, 0.07)',
    wallColor: '#374151',
    wallTopColor: '#4b5563',
    lootTierBonus: 0,
    enemyCount: 11,
    bossName: '赛伊德 · 行政楼卫队长',
    bossPos: { x: 880, y: 310 },
    bossHp: 260,
    bossArmor: 110,
    playerSpawn: { x: 200, y: 1050 },
    walls: [
      // Central Admin Building (行政楼)
      { x: 640, y: 180, w: 480, h: 28, label: '行政楼' },
      { x: 640, y: 180, w: 28, h: 260 },
      { x: 1092, y: 180, w: 28, h: 260 },
      { x: 640, y: 412, w: 170, h: 28 },
      { x: 950, y: 412, w: 170, h: 28 },
      { x: 830, y: 270, w: 100, h: 24 },
      // West Cement Plant (水泥厂)
      { x: 180, y: 420, w: 240, h: 26, label: '水泥厂' },
      { x: 180, y: 420, w: 26, h: 220 },
      { x: 394, y: 420, w: 26, h: 140 },
      { x: 180, y: 614, w: 150, h: 26 },
      // East Barracks (军营)
      { x: 1320, y: 460, w: 260, h: 26, label: '军营' },
      { x: 1320, y: 460, w: 26, h: 210 },
      { x: 1554, y: 460, w: 26, h: 210 },
      { x: 1380, y: 644, w: 200, h: 26 },
      // Mid Tactical Cover Containers
      { x: 520, y: 660, w: 150, h: 36 },
      { x: 820, y: 740, w: 140, h: 36 },
      { x: 1080, y: 680, w: 36, h: 150 },
      { x: 540, y: 920, w: 200, h: 32 },
      { x: 1040, y: 950, w: 190, h: 32 },
      { x: 260, y: 820, w: 110, h: 30 },
    ],
    boxes: [
      { x: 880, y: 235, kind: 'safe', label: '行政楼经理室保险箱' },
      { x: 715, y: 345, kind: 'weapon', label: '行政楼武器箱' },
      { x: 1030, y: 345, kind: 'safe', label: '东侧机密保险箱' },
      { x: 270, y: 520, kind: 'safe', label: '水泥厂小保险箱' },
      { x: 340, y: 575, kind: 'crate', label: '工业物资箱' },
      { x: 1445, y: 550, kind: 'weapon', label: '军营重火力箱' },
      { x: 1500, y: 605, kind: 'med', label: '野战医疗箱' },
      { x: 590, y: 745, kind: 'crate', label: '集装箱航空箱' },
      { x: 890, y: 820, kind: 'med', label: '急救物资箱' },
      { x: 640, y: 990, kind: 'crate', label: '南门战术箱' },
      { x: 1140, y: 1020, kind: 'weapon', label: '哨塔武器箱' },
    ],
    extracts: [
      { x: 1580, y: 170, r: 78, name: '东侧直升机撤离点' },
      { x: 1590, y: 1060, r: 78, name: '南坝河道撤离点' },
      { x: 160, y: 190, r: 78, name: '西北隧洞撤离点' },
    ],
  },
  {
    id: 'space',
    name: '航天基地',
    subtitle: 'SPACE CITY // 机密高危行动',
    dangerLabel: '高危 · 爆大红概率大幅提升',
    width: 1860,
    height: 1320,
    floorColor: '#131924',
    gridColor: 'rgba(56, 189, 248, 0.08)',
    wallColor: '#1e293b',
    wallTopColor: '#334155',
    lootTierBonus: 1,
    enemyCount: 15,
    bossName: '德穆兰 · 哈夫克重装指挥官',
    bossPos: { x: 930, y: 580 },
    bossHp: 420,
    bossArmor: 180,
    playerSpawn: { x: 180, y: 1120 },
    walls: [
      // Central Launch Core (发射中心金库)
      { x: 690, y: 420, w: 480, h: 28, label: '发射中心核心区' },
      { x: 690, y: 420, w: 28, h: 300 },
      { x: 1142, y: 420, w: 28, h: 300 },
      { x: 690, y: 692, w: 165, h: 28 },
      { x: 1005, y: 692, w: 165, h: 28 },
      // North Radar Lab
      { x: 740, y: 150, w: 380, h: 26, label: '总控数据室' },
      { x: 740, y: 150, w: 26, h: 150 },
      { x: 1094, y: 150, w: 26, h: 150 },
      // West Hangar
      { x: 170, y: 460, w: 260, h: 26, label: '测试机库' },
      { x: 170, y: 460, w: 26, h: 260 },
      { x: 170, y: 694, w: 200, h: 26 },
      // East Lab
      { x: 1410, y: 460, w: 260, h: 26, label: '离心机室' },
      { x: 1644, y: 460, w: 26, h: 260 },
      { x: 1450, y: 694, w: 220, h: 26 },
      // Tactical Covers
      { x: 470, y: 310, w: 120, h: 32 },
      { x: 1260, y: 310, w: 120, h: 32 },
      { x: 480, y: 880, w: 160, h: 34 },
      { x: 860, y: 940, w: 150, h: 34 },
      { x: 1240, y: 880, w: 160, h: 34 },
    ],
    boxes: [
      { x: 930, y: 495, kind: 'safe', label: '发射区总裁金库保险箱' },
      { x: 770, y: 560, kind: 'safe', label: '航天核心保险箱' },
      { x: 1085, y: 560, kind: 'weapon', label: '哈夫克军械箱' },
      { x: 930, y: 225, kind: 'safe', label: '总控室机密保险箱' },
      { x: 270, y: 580, kind: 'safe', label: '测试机库保险箱' },
      { x: 350, y: 640, kind: 'med', label: '机库医疗站' },
      { x: 1545, y: 580, kind: 'safe', label: '离心机室保险箱' },
      { x: 1480, y: 640, kind: 'weapon', label: '东翼武器箱' },
      { x: 560, y: 950, kind: 'crate', label: '南坪航空箱' },
      { x: 930, y: 1020, kind: 'med', label: '战地急救箱' },
      { x: 1310, y: 950, kind: 'weapon', label: '停机坪武器箱' },
    ],
    extracts: [
      { x: 1680, y: 190, r: 80, name: '飞升者拉闸撤离点' },
      { x: 1680, y: 1120, r: 80, name: '东岸快艇撤离点' },
      { x: 180, y: 190, r: 80, name: '西门丢包撤离点' },
    ],
  },
];

export function getWeaponDef(id: WeaponId): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function getArmorDef(id: ArmorId): ArmorDef {
  return ARMORS.find((a) => a.id === id) ?? ARMORS[0];
}

export function getMapDef(id: MapId): MapDef {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

// ---- Persistent Stash / Tekniq Alloy Store ----
const DELTA_STORAGE_KEY = 'delta_ops_extraction_save_v1';

export interface DeltaSave {
  money: number; // 哈夫币
  selectedOperator: OperatorId;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  ownedArmors: ArmorId[];
  equippedArmor: ArmorId;
  selectedMap: MapId;
  totalExtracted: number;
  redFoundCount: number;
}

function defaultSave(): DeltaSave {
  return {
    money: 15000,
    selectedOperator: 'dwolf',
    ownedWeapons: ['car15'],
    equippedWeapon: 'car15',
    ownedArmors: ['vest1'],
    equippedArmor: 'vest1',
    selectedMap: 'dam',
    totalExtracted: 0,
    redFoundCount: 0,
  };
}

export class DeltaStore {
  private data: DeltaSave;

  constructor() {
    this.data = this.load();
  }

  private load(): DeltaSave {
    const fb = defaultSave();
    try {
      const raw = localStorage.getItem(DELTA_STORAGE_KEY);
      if (!raw) return fb;
      const p = JSON.parse(raw) as Partial<DeltaSave>;
      const ownedWeapons: WeaponId[] =
        Array.isArray(p.ownedWeapons) && p.ownedWeapons.length > 0
          ? p.ownedWeapons.filter((w): w is WeaponId => WEAPONS.some((d) => d.id === w))
          : ['car15'];
      if (!ownedWeapons.includes('car15')) ownedWeapons.unshift('car15');

      const ownedArmors: ArmorId[] =
        Array.isArray(p.ownedArmors) && p.ownedArmors.length > 0
          ? p.ownedArmors.filter((a): a is ArmorId => ARMORS.some((d) => d.id === a))
          : ['vest1'];
      if (!ownedArmors.includes('vest1')) ownedArmors.unshift('vest1');

      const selectedOperator: OperatorId =
        p.selectedOperator && OPERATORS.some((o) => o.id === p.selectedOperator)
          ? p.selectedOperator
          : 'dwolf';

      return {
        money: Math.max(0, Math.floor(Number(p.money) || 0)),
        selectedOperator,
        ownedWeapons,
        equippedWeapon:
          p.equippedWeapon && ownedWeapons.includes(p.equippedWeapon) ? p.equippedWeapon : 'car15',
        ownedArmors,
        equippedArmor:
          p.equippedArmor && ownedArmors.includes(p.equippedArmor) ? p.equippedArmor : 'vest1',
        selectedMap: p.selectedMap === 'space' ? 'space' : 'dam',
        totalExtracted: Math.max(0, Math.floor(Number(p.totalExtracted) || 0)),
        redFoundCount: Math.max(0, Math.floor(Number(p.redFoundCount) || 0)),
      };
    } catch {
      return fb;
    }
  }

  private save(): void {
    localStorage.setItem(DELTA_STORAGE_KEY, JSON.stringify(this.data));
  }

  public get(): DeltaSave {
    return { ...this.data };
  }

  public addMoney(amount: number): void {
    if (amount <= 0) return;
    this.data.money += Math.floor(amount);
    this.save();
  }

  public recordExtraction(value: number, reds: number): void {
    this.data.money += Math.floor(value);
    this.data.totalExtracted += 1;
    this.data.redFoundCount += reds;
    this.save();
  }

  public selectMap(id: MapId): void {
    this.data.selectedMap = id;
    this.save();
  }

  public selectOperator(id: OperatorId): void {
    this.data.selectedOperator = id;
    this.save();
  }

  public buyOrEquipWeapon(id: WeaponId): boolean {
    if (this.data.ownedWeapons.includes(id)) {
      this.data.equippedWeapon = id;
      this.save();
      return true;
    }
    const def = getWeaponDef(id);
    if (this.data.money < def.price) return false;
    this.data.money -= def.price;
    this.data.ownedWeapons.push(id);
    this.data.equippedWeapon = id;
    this.save();
    return true;
  }

  public buyOrEquipArmor(id: ArmorId): boolean {
    if (this.data.ownedArmors.includes(id)) {
      this.data.equippedArmor = id;
      this.save();
      return true;
    }
    const def = getArmorDef(id);
    if (this.data.money < def.price) return false;
    this.data.money -= def.price;
    this.data.ownedArmors.push(id);
    this.data.equippedArmor = id;
    this.save();
    return true;
  }
}
