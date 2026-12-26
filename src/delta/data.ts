export type WeaponId =
  | 'k437'
  | 'ak12_mech'
  | 'm4a1_outdoor'
  | 'asval'
  | 'vector'
  | 'scarh'
  | 'mp5'
  | 'akm'
  | 'm250'
  | 'awm'
  | 'm700';

export type ArmorId = 'vest1' | 'vest3' | 'vest5';
export type OperatorId = 'dwolf' | 'vyron' | 'stinger' | 'luna';
export type MapId = 'brakkesh' | 'space' | 'dam';
export type LootRarity = 'common' | 'blue' | 'purple' | 'gold' | 'red';
export type AdsMode = 'toggle' | 'hold';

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
    description: '按 [X] 启动外骨骼极速突进并发射高爆手炮轰碎掩体敌群，疾跑按 [C] 可低姿滑铲！',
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
    description: '按 [X] 向前上方喷气爆发跃迁，轻松翻越集装箱、极速转点与拉枪偷袭！',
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
    description: '按 [X] 释放绿色治疗烟雾并持续回复 75 HP，省药容错超高，摸大红首选！',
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
    description: '按 [X] 发射探测脉冲，10 秒内 3D 透视高亮全图敌兵、Boss 与金色保险箱！',
  },
];

export function getOperatorDef(id: OperatorId): OperatorDef {
  return OPERATORS.find((o) => o.id === id) ?? OPERATORS[0];
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  tag: string;
  caliber: string;
  ammoTier: string;
  ammoTierColor: string;
  price: number;
  damage: number;
  fireInterval: number;
  magSize: number;
  reserveAmmo: number;
  reloadTime: number;
  spread: number;
  bulletSpeed: number;
  penetration: number;
  scopeZoom: string;
  scopeFov?: number;
  isSniper?: boolean;
  weight: number;
  slotType: 'primary' | 'sniper';
  color: string;
  description: string;
}

export interface ArmorDef {
  id: ArmorId;
  name: string;
  helmetName: string;
  tier: number;
  price: number;
  maxArmor: number;
  maxHelmet: number;
  damageReduction: number;
  description: string;
}

export interface LootItemDef {
  id: string;
  name: string;
  icon: string;
  rarity: LootRarity;
  value: number;
  gridW: number;
  gridH: number;
  weight: number;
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
  kind: 'safe' | 'weapon' | 'med' | 'crate' | 'deathbox';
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
  lootTierBonus: number;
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
    id: 'k437',
    name: 'K437 突击步枪',
    shortName: 'K437',
    tag: '版本T0 · 默认配枪',
    caliber: '.300 BLK',
    ammoTier: 'V 金弹',
    ammoTierColor: '#f59e0b',
    price: 0,
    damage: 29,
    fireInterval: 0.095,
    magSize: 45,
    reserveAmmo: 135,
    reloadTime: 1.5,
    spread: 0.03,
    bulletSpeed: 1020,
    penetration: 0.58,
    scopeZoom: '1X',
    weight: 4.2,
    slotType: 'primary',
    color: '#2dd4bf',
    description: '航天基地顶级满改 .300 BLK 步枪，配消音器、PEQ 激光与全息瞄具。',
  },
  {
    id: 'ak12_mech',
    name: 'AK-12 机械工业',
    shortName: 'AK-12',
    tag: '官方典藏 · 免费体验',
    caliber: '5.45x39',
    ammoTier: 'V 金弹',
    ammoTierColor: '#eab308',
    price: 0,
    damage: 33,
    fireInterval: 0.105,
    magSize: 40,
    reserveAmmo: 160,
    reloadTime: 1.48,
    spread: 0.028,
    bulletSpeed: 1040,
    penetration: 0.64,
    scopeZoom: '1X',
    weight: 4.0,
    slotType: 'primary',
    color: '#f8fafc',
    description: '复刻官方媒体站【机械工业】白炭黑金边涂装，镂空折叠托+半透弹匣！',
  },
  {
    id: 'm4a1_outdoor',
    name: 'M4A1 户外达人',
    shortName: 'M4A1',
    tag: '官方典藏 · LPVO双镜',
    caliber: '5.56x45',
    ammoTier: 'IV 紫弹',
    ammoTierColor: '#84cc16',
    price: 18000,
    damage: 28,
    fireInterval: 0.088,
    magSize: 38,
    reserveAmmo: 152,
    reloadTime: 1.42,
    spread: 0.026,
    bulletSpeed: 1010,
    penetration: 0.56,
    scopeZoom: '2X',
    scopeFov: 44,
    weight: 3.9,
    slotType: 'primary',
    color: '#a3e635',
    description: '复刻官方【户外达人】橄榄绿丛林迷彩，配铜制制退器、镂空弹匣与 LPVO 瞄镜！',
  },
  {
    id: 'vector',
    name: 'Vector 冲锋枪',
    shortName: 'Vector',
    tag: '极速射速',
    caliber: '.45 ACP',
    ammoTier: 'IV 紫弹',
    ammoTierColor: '#c084fc',
    price: 32000,
    damage: 22,
    fireInterval: 0.062,
    magSize: 50,
    reserveAmmo: 200,
    reloadTime: 1.25,
    spread: 0.048,
    bulletSpeed: 880,
    penetration: 0.45,
    scopeZoom: '1X',
    weight: 3.1,
    slotType: 'primary',
    color: '#38bdf8',
    description: '近战 1200 发/分恐怖射速，前倾短弹匣+折叠托瞬间撕裂巴克什巷战敌兵。',
  },
  {
    id: 'asval',
    name: 'AS Val 静音步枪',
    shortName: 'AS Val',
    tag: '一体消音',
    caliber: '9x39',
    ammoTier: 'V 金弹',
    ammoTierColor: '#f59e0b',
    price: 42000,
    damage: 34,
    fireInterval: 0.082,
    magSize: 30,
    reserveAmmo: 150,
    reloadTime: 1.38,
    spread: 0.032,
    bulletSpeed: 960,
    penetration: 0.72,
    scopeZoom: '1X',
    weight: 3.2,
    slotType: 'primary',
    color: '#22d3ee',
    description: '粗管一体消音 + 9x39 高穿甲亚音速弹，高甲杀手与老六神器。',
  },
  {
    id: 'scarh',
    name: 'SCAR-H 沙漠重步',
    shortName: 'SCAR-H',
    tag: '沙漠霸主',
    caliber: '7.62x51',
    ammoTier: 'V 金弹',
    ammoTierColor: '#fb923c',
    price: 58000,
    damage: 44,
    fireInterval: 0.128,
    magSize: 30,
    reserveAmmo: 120,
    reloadTime: 1.62,
    spread: 0.029,
    bulletSpeed: 1060,
    penetration: 0.74,
    scopeZoom: '2X',
    scopeFov: 44,
    weight: 4.5,
    slotType: 'primary',
    color: '#fbbf24',
    description: '沙色硬朗重型机匣，远近通吃的高威力 7.62x51 巴克什制霸步枪。',
  },
  {
    id: 'mp5',
    name: 'MP5 战术冲锋枪',
    shortName: 'MP5',
    tag: '机动稳定',
    caliber: '9x19',
    ammoTier: 'III 蓝弹',
    ammoTierColor: '#60a5fa',
    price: 22000,
    damage: 23,
    fireInterval: 0.078,
    magSize: 40,
    reserveAmmo: 160,
    reloadTime: 1.25,
    spread: 0.044,
    bulletSpeed: 880,
    penetration: 0.44,
    scopeZoom: '1X',
    weight: 2.9,
    slotType: 'primary',
    color: '#34d399',
    description: '经典后座控制极佳的战术冲锋枪，跑打手感顺滑。',
  },
  {
    id: 'akm',
    name: 'AKM 满改重步枪',
    shortName: 'AKM',
    tag: '高伤经典',
    caliber: '7.62x39',
    ammoTier: 'V 金弹',
    ammoTierColor: '#f59e0b',
    price: 75000,
    damage: 42,
    fireInterval: 0.132,
    magSize: 35,
    reserveAmmo: 140,
    reloadTime: 1.58,
    spread: 0.034,
    bulletSpeed: 990,
    penetration: 0.68,
    scopeZoom: '1X',
    weight: 4.6,
    slotType: 'primary',
    color: '#fb923c',
    description: '木纹护木与导气管硬派造型，三枪放倒重甲突击兵。',
  },
  {
    id: 'm250',
    name: 'M250 通用机枪',
    shortName: 'M250',
    tag: '火力压制 · 终极',
    caliber: '6.8x51',
    ammoTier: 'V 金弹',
    ammoTierColor: '#f43f5e',
    price: 165000,
    damage: 38,
    fireInterval: 0.088,
    magSize: 75,
    reserveAmmo: 225,
    reloadTime: 2.1,
    spread: 0.032,
    bulletSpeed: 1080,
    penetration: 0.84,
    scopeZoom: '1X',
    weight: 7.4,
    slotType: 'primary',
    color: '#f43f5e',
    description: '75 发超大弹鼓 + 顶级穿甲弹链，正面硬刚巴克什与核电 Boss 小队！',
  },
  // Secondary Slot 2 Snipers
  {
    id: 'awm',
    name: 'AWM 狙击步枪',
    shortName: 'AWM',
    tag: '2号副槽 · 7.25X',
    caliber: '.338 LM',
    ammoTier: 'AP 红弹',
    ammoTierColor: '#ef4444',
    price: 0,
    damage: 122,
    fireInterval: 1.12,
    magSize: 5,
    reserveAmmo: 20,
    reloadTime: 2.3,
    spread: 0.012,
    bulletSpeed: 1320,
    penetration: 0.94,
    scopeZoom: '7.25X',
    scopeFov: 16,
    isSniper: true,
    weight: 6.8,
    slotType: 'sniper',
    color: '#facc15',
    description: '配 7.25X 高倍变焦狙击镜与 .338 AP 穿甲红弹，爆头一发秒杀首领！',
  },
  {
    id: 'm700',
    name: 'M700 战术栓狙',
    shortName: 'M700',
    tag: '2号副槽 · 6X快狙',
    caliber: '7.62x51',
    ammoTier: 'V 金弹',
    ammoTierColor: '#f59e0b',
    price: 22000,
    damage: 94,
    fireInterval: 0.78,
    magSize: 7,
    reserveAmmo: 28,
    reloadTime: 1.85,
    spread: 0.014,
    bulletSpeed: 1240,
    penetration: 0.84,
    scopeZoom: '6X',
    scopeFov: 20,
    isSniper: true,
    weight: 5.1,
    slotType: 'sniper',
    color: '#38bdf8',
    description: '轻量战术栓狙，开镜更快、拉栓流畅，7 发弹匣适合巴克什屋顶架枪！',
  },
];

export const ARMORS: ArmorDef[] = [
  {
    id: 'vest1',
    name: '战术轻甲 + 侦察头盔',
    helmetName: '侦察轻盔',
    tier: 1,
    price: 0,
    maxArmor: 65,
    maxHelmet: 32,
    damageReduction: 0.45,
    description: '基础防弹背心与轻盔，抵挡小口径流弹。',
  },
  {
    id: 'vest3',
    name: '特里克MAS2.0装甲 + DICH-2重型头盔',
    helmetName: 'DICH-2重型头盔',
    tier: 3,
    price: 36000,
    maxArmor: 110,
    maxHelmet: 42,
    damageReduction: 0.65,
    description: '高强度陶瓷插板大幅提升核心区对枪容错率。',
  },
  {
    id: 'vest5',
    name: '泰坦重装全护甲 + 六级重型头盔',
    helmetName: '六级重型头盔',
    tier: 5,
    price: 120000,
    maxArmor: 185,
    maxHelmet: 68,
    damageReduction: 0.8,
    description: '哈夫克顶级重甲，硬刚 Boss 爆发点射依然稳如泰山！',
  },
];

export const LOOT_POOL: LootItemDef[] = [
  { id: 'wire', name: '军用铜导线', icon: '🔌', rarity: 'common', value: 2400, gridW: 1, gridH: 1, weight: 0.4 },
  { id: 'battery', name: '锂电池组', icon: '🔋', rarity: 'common', value: 3200, gridW: 1, gridH: 1, weight: 0.6 },
  { id: 'tape', name: '战术胶带', icon: '🩹', rarity: 'common', value: 1900, gridW: 1, gridH: 1, weight: 0.2 },
  { id: 'dogtag', name: '阿萨拉铭牌', icon: '🏷️', rarity: 'common', value: 4500, gridW: 1, gridH: 1, weight: 0.1 },
  { id: 'ssd', name: '加密硬盘', icon: '💾', rarity: 'blue', value: 9800, gridW: 1, gridH: 1, weight: 0.3 },
  { id: 'scope', name: '全息瞄准镜', icon: '🔭', rarity: 'blue', value: 13500, gridW: 1, gridH: 1, weight: 0.5 },
  { id: 'radio', name: '战术加密电台', icon: '📻', rarity: 'blue', value: 15800, gridW: 1, gridH: 2, weight: 1.2 },
  { id: 'm2boost', name: 'M2肌肉强化剂', icon: '💉', rarity: 'blue', value: 18500, gridW: 1, gridH: 1, weight: 0.2 },
  { id: 'watch', name: '军官金怀表', icon: '⌚', rarity: 'purple', value: 28000, gridW: 1, gridH: 1, weight: 0.2 },
  { id: 'gpu', name: '军用算力显卡', icon: '🖥️', rarity: 'purple', value: 39000, gridW: 2, gridH: 1, weight: 1.6 },
  { id: 'intel', name: '哈夫克机密档案', icon: '📁', rarity: 'purple', value: 46000, gridW: 2, gridH: 1, weight: 0.8 },
  { id: 'ap338', name: '.338 AP弹药箱', icon: '📦', rarity: 'purple', value: 52000, gridW: 1, gridH: 1, weight: 0.9 },
  { id: 'goldbar', name: '纯金金条', icon: '🪙', rarity: 'gold', value: 78000, gridW: 1, gridH: 1, weight: 1.5 },
  { id: 'champagne', name: '典藏香槟', icon: '🍾', rarity: 'gold', value: 92000, gridW: 1, gridH: 2, weight: 1.3 },
  { id: 'drone_core', name: '无人机主控核', icon: '🛸', rarity: 'gold', value: 115000, gridW: 2, gridH: 1, weight: 1.8 },
  { id: 'gazelle', name: '黄金瞪羚', icon: '🦌', rarity: 'red', value: 245000, gridW: 2, gridH: 2, weight: 3.2 },
  { id: 'tear', name: '海洋之泪', icon: '💧', rarity: 'red', value: 320000, gridW: 1, gridH: 1, weight: 0.3 },
  { id: 'heart', name: '非洲之心', icon: '💎', rarity: 'red', value: 480000, gridW: 1, gridH: 1, weight: 0.4 },
  { id: 'ventilator', name: '复苏呼吸机', icon: '🫁', rarity: 'red', value: 390000, gridW: 2, gridH: 2, weight: 4.1 },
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
    if (r < 0.18 + mapBonus * 0.12) rarity = 'red';
    else if (r < 0.52 + mapBonus * 0.14) rarity = 'gold';
    else if (r < 0.86) rarity = 'purple';
    else rarity = 'blue';
  } else if (boxKind === 'deathbox') {
    if (r < 0.08 + mapBonus * 0.07) rarity = 'red';
    else if (r < 0.3 + mapBonus * 0.1) rarity = 'gold';
    else if (r < 0.68) rarity = 'purple';
    else rarity = 'blue';
  } else if (boxKind === 'weapon') {
    if (r < 0.05 + mapBonus * 0.05) rarity = 'red';
    else if (r < 0.22 + mapBonus * 0.1) rarity = 'gold';
    else if (r < 0.56) rarity = 'purple';
    else if (r < 0.88) rarity = 'blue';
  } else {
    if (r < 0.02 + mapBonus * 0.03) rarity = 'red';
    else if (r < 0.12 + mapBonus * 0.06) rarity = 'gold';
    else if (r < 0.36) rarity = 'purple';
    else if (r < 0.7) rarity = 'blue';
  }

  const candidates = LOOT_POOL.filter((item) => item.rarity === rarity);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const MAPS: MapDef[] = [
  {
    id: 'brakkesh',
    name: '巴克什 · 烽火地带',
    subtitle: 'BRAKKESH // 巴别塔与黄金沙城巷战',
    dangerLabel: '推荐新图 · 官方原画复刻',
    width: 1840,
    height: 1300,
    floorColor: '#a68d6c',
    gridColor: 'rgba(60, 40, 20, 0.12)',
    wallColor: '#c9a97c',
    wallTopColor: '#9c7d56',
    lootTierBonus: 0.8,
    enemyCount: 13,
    bossName: '阿萨拉重装卫队长',
    bossPos: { x: 920, y: 470 },
    bossHp: 340,
    bossArmor: 145,
    playerSpawn: { x: 220, y: 1080 },
    walls: [
      // Central Market / Bazaar Courtyard (巴克什集市)
      { x: 680, y: 340, w: 480, h: 28, label: '巴别塔广场' },
      { x: 680, y: 340, w: 28, h: 260 },
      { x: 1132, y: 340, w: 28, h: 260 },
      { x: 680, y: 572, w: 170, h: 28 },
      { x: 990, y: 572, w: 170, h: 28 },
      // West Sandstone Villa
      { x: 190, y: 420, w: 250, h: 26, label: '老城博物馆' },
      { x: 190, y: 420, w: 26, h: 240 },
      { x: 190, y: 634, w: 190, h: 26 },
      // East Royal Baths
      { x: 1380, y: 430, w: 270, h: 26, label: '皇家浴场' },
      { x: 1624, y: 430, w: 26, h: 240 },
      { x: 1420, y: 644, w: 230, h: 26 },
      // Street cover walls & sandbag stalls
      { x: 480, y: 780, w: 160, h: 36 },
      { x: 850, y: 820, w: 140, h: 36 },
      { x: 1210, y: 780, w: 150, h: 36 },
      { x: 480, y: 200, w: 130, h: 34 },
      { x: 1220, y: 200, w: 130, h: 34 },
    ],
    boxes: [
      { x: 920, y: 410, kind: 'safe', label: '巴别塔总裁保险箱' },
      { x: 750, y: 495, kind: 'weapon', label: '阿萨拉军械箱' },
      { x: 1075, y: 495, kind: 'safe', label: '集市暗室保险箱' },
      { x: 280, y: 540, kind: 'safe', label: '博物馆黄金保险箱' },
      { x: 350, y: 600, kind: 'crate', label: '走私物资箱' },
      { x: 1525, y: 530, kind: 'safe', label: '浴场机密保险箱' },
      { x: 1465, y: 595, kind: 'med', label: '战地医疗站' },
      { x: 560, y: 855, kind: 'weapon', label: '巷战武器箱' },
      { x: 920, y: 895, kind: 'crate', label: '市场航空箱' },
      { x: 1285, y: 855, kind: 'med', label: '医疗补给箱' },
    ],
    extracts: [
      { x: 1660, y: 190, r: 80, name: '巴别塔顶楼索道撤离点' },
      { x: 1660, y: 1080, r: 80, name: '东门装甲车撤离点' },
      { x: 190, y: 190, r: 80, name: '西侧沙城直升机点' },
    ],
  },
  {
    id: 'space',
    name: '航天基地',
    subtitle: 'SPACE CITY // HAAVK 核心区离心机室',
    dangerLabel: '高危 · 爆大红概率大幅提升',
    width: 1860,
    height: 1320,
    floorColor: '#4c545b',
    gridColor: 'rgba(255, 255, 255, 0.12)',
    wallColor: '#cbd5e1',
    wallTopColor: '#94a3b8',
    lootTierBonus: 1,
    enemyCount: 15,
    bossName: '德穆兰 · 哈夫克重装指挥官',
    bossPos: { x: 930, y: 580 },
    bossHp: 380,
    bossArmor: 165,
    playerSpawn: { x: 180, y: 1120 },
    walls: [
      { x: 690, y: 420, w: 480, h: 28, label: '核心区离心机室' },
      { x: 690, y: 420, w: 28, h: 300 },
      { x: 1142, y: 420, w: 28, h: 300 },
      { x: 690, y: 692, w: 165, h: 28 },
      { x: 1005, y: 692, w: 165, h: 28 },
      { x: 740, y: 150, w: 380, h: 26, label: '总控数据室' },
      { x: 740, y: 150, w: 26, h: 150 },
      { x: 1094, y: 150, w: 26, h: 150 },
      { x: 170, y: 460, w: 260, h: 26, label: 'H4 测试机库' },
      { x: 170, y: 460, w: 26, h: 260 },
      { x: 170, y: 694, w: 200, h: 26 },
      { x: 1410, y: 460, w: 260, h: 26, label: '航天发射塔' },
      { x: 1644, y: 460, w: 26, h: 260 },
      { x: 1450, y: 694, w: 220, h: 26 },
      { x: 470, y: 310, w: 120, h: 36 },
      { x: 1260, y: 310, w: 120, h: 36 },
      { x: 480, y: 880, w: 160, h: 38 },
      { x: 860, y: 940, w: 150, h: 38 },
      { x: 1240, y: 880, w: 160, h: 38 },
    ],
    boxes: [
      { x: 930, y: 495, kind: 'safe', label: '发射区总裁金库保险箱' },
      { x: 770, y: 560, kind: 'safe', label: '航天核心保险箱' },
      { x: 1085, y: 560, kind: 'weapon', label: '哈夫克军械箱' },
      { x: 930, y: 225, kind: 'safe', label: '总控室机密保险箱' },
      { x: 270, y: 580, kind: 'safe', label: 'H4机库保险箱' },
      { x: 350, y: 640, kind: 'med', label: '机库医疗站' },
      { x: 1545, y: 580, kind: 'safe', label: '离心机室保险箱' },
      { x: 1480, y: 640, kind: 'weapon', label: '东翼武器箱' },
      { x: 560, y: 950, kind: 'crate', label: '南坪航空箱' },
      { x: 930, y: 1020, kind: 'med', label: '战地急救箱' },
      { x: 1310, y: 950, kind: 'weapon', label: '停机坪武器箱' },
    ],
    extracts: [
      { x: 1680, y: 190, r: 80, name: '飞升者拉闸撤离点' },
      { x: 1680, y: 1120, r: 80, name: 'H4东岸撤离点' },
      { x: 180, y: 190, r: 80, name: '西门丢包撤离点' },
    ],
  },
  {
    id: 'dam',
    name: '零号大坝 · 核电外围',
    subtitle: 'ZERO DAM // 核电站标杆事件废墟',
    dangerLabel: '常规 · 核电烟火氛围',
    width: 1760,
    height: 1240,
    floorColor: '#3a423b',
    gridColor: 'rgba(255, 255, 255, 0.08)',
    wallColor: '#64748b',
    wallTopColor: '#94a3b8',
    lootTierBonus: 0,
    enemyCount: 11,
    bossName: '赛伊德 · 核电防卫队长',
    bossPos: { x: 880, y: 310 },
    bossHp: 260,
    bossArmor: 110,
    playerSpawn: { x: 200, y: 1050 },
    walls: [
      { x: 640, y: 180, w: 480, h: 28, label: '核电主控楼' },
      { x: 640, y: 180, w: 28, h: 260 },
      { x: 1092, y: 180, w: 28, h: 260 },
      { x: 640, y: 412, w: 170, h: 28 },
      { x: 950, y: 412, w: 170, h: 28 },
      { x: 830, y: 270, w: 100, h: 24 },
      { x: 180, y: 420, w: 240, h: 26, label: '水泥厂' },
      { x: 180, y: 420, w: 26, h: 220 },
      { x: 394, y: 420, w: 26, h: 140 },
      { x: 180, y: 614, w: 150, h: 26 },
      { x: 1320, y: 460, w: 260, h: 26, label: '冷却塔栈道' },
      { x: 1320, y: 460, w: 26, h: 210 },
      { x: 1554, y: 460, w: 26, h: 210 },
      { x: 1380, y: 644, w: 200, h: 26 },
      { x: 520, y: 660, w: 150, h: 36 },
      { x: 820, y: 740, w: 140, h: 36 },
      { x: 1080, y: 680, w: 36, h: 150 },
      { x: 540, y: 920, w: 200, h: 32 },
      { x: 1040, y: 950, w: 190, h: 32 },
      { x: 260, y: 820, w: 110, h: 30 },
    ],
    boxes: [
      { x: 880, y: 235, kind: 'safe', label: '核电主控室保险箱' },
      { x: 715, y: 345, kind: 'weapon', label: '行政楼武器箱' },
      { x: 1030, y: 345, kind: 'safe', label: '东侧机密保险箱' },
      { x: 270, y: 520, kind: 'safe', label: '水泥厂小保险箱' },
      { x: 340, y: 575, kind: 'crate', label: 'NPP 辐射物资箱' },
      { x: 1445, y: 550, kind: 'weapon', label: '栈道重火力箱' },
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
const DELTA_STORAGE_KEY = 'delta_ops_extraction_save_v3';

export interface DeltaSave {
  money: number;
  selectedOperator: OperatorId;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  equippedSecondary: WeaponId;
  ownedArmors: ArmorId[];
  equippedArmor: ArmorId;
  selectedMap: MapId;
  adsMode: AdsMode;
  totalExtracted: number;
  redFoundCount: number;
}

function defaultSave(): DeltaSave {
  return {
    money: 35000,
    selectedOperator: 'dwolf',
    ownedWeapons: ['k437', 'ak12_mech', 'awm'],
    equippedWeapon: 'k437',
    equippedSecondary: 'awm',
    ownedArmors: ['vest1'],
    equippedArmor: 'vest1',
    selectedMap: 'brakkesh',
    adsMode: 'toggle',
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
      const rawV3 = localStorage.getItem(DELTA_STORAGE_KEY);
      const raw =
        rawV3 ||
        localStorage.getItem('delta_ops_extraction_save_v2') ||
        localStorage.getItem('delta_ops_extraction_save_v1');
      if (!raw) return fb;
      const p = JSON.parse(raw) as Partial<DeltaSave>;
      const ownedWeapons: WeaponId[] =
        Array.isArray(p.ownedWeapons) && p.ownedWeapons.length > 0
          ? p.ownedWeapons.filter((w): w is WeaponId => WEAPONS.some((d) => d.id === w))
          : ['k437', 'ak12_mech', 'awm'];
      for (const base of ['k437', 'ak12_mech', 'awm'] as WeaponId[]) {
        if (!ownedWeapons.includes(base)) ownedWeapons.unshift(base);
      }

      const ownedArmors: ArmorId[] =
        Array.isArray(p.ownedArmors) && p.ownedArmors.length > 0
          ? p.ownedArmors.filter((a): a is ArmorId => ARMORS.some((d) => d.id === a))
          : ['vest1'];
      if (!ownedArmors.includes('vest1')) ownedArmors.unshift('vest1');

      const selectedOperator: OperatorId =
        p.selectedOperator && OPERATORS.some((o) => o.id === p.selectedOperator)
          ? p.selectedOperator
          : 'dwolf';

      const equippedPrimary =
        rawV3 &&
        p.equippedWeapon &&
        ownedWeapons.includes(p.equippedWeapon) &&
        getWeaponDef(p.equippedWeapon).slotType === 'primary'
          ? p.equippedWeapon
          : 'k437';

      const equippedSecondary =
        rawV3 &&
        p.equippedSecondary &&
        ownedWeapons.includes(p.equippedSecondary) &&
        getWeaponDef(p.equippedSecondary).slotType === 'sniper'
          ? p.equippedSecondary
          : 'awm';

      const selectedMap: MapId =
        rawV3 && (p.selectedMap === 'space' || p.selectedMap === 'dam' || p.selectedMap === 'brakkesh')
          ? p.selectedMap
          : 'brakkesh';

      return {
        money: Math.max(25000, Math.floor(Number(p.money) || 0)),
        selectedOperator,
        ownedWeapons,
        equippedWeapon: equippedPrimary,
        equippedSecondary,
        ownedArmors,
        equippedArmor:
          p.equippedArmor && ownedArmors.includes(p.equippedArmor) ? p.equippedArmor : 'vest1',
        selectedMap,
        adsMode: p.adsMode === 'hold' ? 'hold' : 'toggle',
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

  public setAdsMode(mode: AdsMode): void {
    this.data.adsMode = mode;
    this.save();
  }

  public buyOrEquipWeapon(id: WeaponId): boolean {
    const def = getWeaponDef(id);
    if (!this.data.ownedWeapons.includes(id)) {
      if (this.data.money < def.price) return false;
      this.data.money -= def.price;
      this.data.ownedWeapons.push(id);
    }
    if (def.slotType === 'sniper') {
      this.data.equippedSecondary = id;
    } else {
      this.data.equippedWeapon = id;
    }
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
