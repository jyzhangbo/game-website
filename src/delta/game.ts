import * as THREE from 'three';
import { TacticalAudio } from './audio';
import {
  AdsMode,
  DeltaStore,
  getArmorDef,
  getMapDef,
  getOperatorDef,
  getWeaponDef,
  LootBoxSpec,
  LootItemDef,
  MapDef,
  OperatorDef,
  rollLootItem,
  WeaponDef,
} from './data';
import {
  AnimatedWorldProps,
  buildMap3D,
  createLootBoxMesh,
  createSoldierMesh,
  createViewmodel,
  to3DX,
  to3DZ,
  WORLD_SCALE,
} from './scene3d';

export type DeltaState = 'lobby' | 'playing' | 'extracted' | 'kia';
export type InventoryMode = 'none' | 'bag' | 'loot';

export interface LootEntry {
  uid: number;
  item: LootItemDef;
  revealed: boolean;
  taken: boolean;
}

export interface BackpackEntry {
  uid: number;
  item: LootItemDef;
  inSafebox: boolean;
}

export interface SquadMemberHud {
  slot: number;
  name: string;
  icon: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  dist: number;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  headshot: boolean;
  ttl: number;
}

export interface ActiveActionHud {
  kind: 'medkit' | 'repair';
  label: string;
  remaining: number;
  duration: number;
}

interface LiveLootBox extends LootBoxSpec {
  id: number;
  x3: number;
  z3: number;
  searched: boolean;
  guaranteedHigh?: boolean;
  items: LootEntry[] | null;
  mesh: THREE.Group;
}

interface Soldier3D {
  id: number;
  role: 'enemy' | 'boss' | 'ally';
  slot?: number;
  icon?: string;
  x: number;
  z: number;
  yaw: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  isBoss: boolean;
  name: string;
  alerted: boolean;
  fireCd: number;
  burstLeft: number;
  patrolOriginX: number;
  patrolOriginZ: number;
  patrolAngle: number;
  hitFlash: number;
  muzzleTimer: number;
  walkPhase: number;
  root: THREE.Group;
  muzzle: THREE.Mesh;
  scanRing: THREE.Mesh;
  legL: THREE.Group;
  legR: THREE.Group;
  hitMats: THREE.MeshStandardMaterial[];
}

interface DyingBody3D {
  root: THREE.Group;
  life: number;
  fallProgress: number;
}

interface Tracer3D {
  mesh: THREE.Line;
  life: number;
  maxLife: number;
}

interface Grenade3D {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  impactExplode: boolean;
}

interface Blast3D {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface SmokeCloud3D {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface DeltaHudSnapshot {
  state: DeltaState;
  pointerLocked: boolean;
  inventoryMode: InventoryMode;
  fps: number;
  headingDeg: number;
  money: number;
  mapName: string;
  zoneName: string;
  operatorName: string;
  operatorIcon: string;
  skillName: string;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillActiveText: string | null;
  activeSlot: 0 | 1;
  slots: [
    { id: string; shortName: string; name: string; ammo: number; magSize: number; reserve: number; caliber: string; ammoTier: string; ammoTierColor: string; scopeZoom: string },
    { id: string; shortName: string; name: string; ammo: number; magSize: number; reserve: number; caliber: string; ammoTier: string; ammoTierColor: string; scopeZoom: string },
  ];
  weaponName: string;
  ammo: number;
  magSize: number;
  reserveAmmo: number;
  caliber: string;
  ammoTier: string;
  ammoTierColor: string;
  scopeZoom: string;
  reloading: boolean;
  reloadProgress: number;
  isAds: boolean;
  adsMode: AdsMode;
  sniperScopeActive: boolean;
  sniperZoomLabel: string;
  breathHolding: boolean;
  leanAmount: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  helmet: number;
  maxHelmet: number;
  helmetName: string;
  armorName: string;
  stamina: number;
  medkits: number;
  plates: number;
  grenades: number;
  kills: number;
  totalWeight: number;
  backpack: BackpackEntry[];
  backpackValue: number;
  safeboxCellsUsed: number;
  safeboxCellsMax: number;
  safeboxItem: LootItemDef | null;
  activeLootLabel: string;
  activeLootItems: LootEntry[];
  extractRemaining: number | null;
  extractZoneName: string;
  interactPrompt: string | null;
  activeAction: ActiveActionHud | null;
  squad: SquadMemberHud[];
  killFeed: KillFeedEntry[];
  hitMarker: 'none' | 'normal' | 'headshot' | 'kill';
  redAlertItem: LootItemDef | null;
  toastMessage: { text: string; color: string } | null;
  damageFlash: number;
  muted: boolean;
  raidTimeLeft: number;
}

const SAFEBOX_MAX_CELLS = 6;

export class DeltaGame3D {
  private canvas: HTMLCanvasElement;
  private minimapCanvas: HTMLCanvasElement;
  private minimapCtx: CanvasRenderingContext2D;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  public store = new DeltaStore();
  public audio = new TacticalAudio();
  private onHud: (snap: DeltaHudSnapshot) => void;

  private state: DeltaState = 'lobby';
  private pointerLocked = false;
  private freeLookMode = false;
  private inventoryMode: InventoryMode = 'none';
  private map: MapDef;
  private operator: OperatorDef;

  // Dual weapon slots: Slot 0 = Primary Rifle (K437 default), Slot 1 = AWM Sniper
  private weaponSlots: [WeaponDef, WeaponDef];
  private activeSlot: 0 | 1 = 0;
  private slotAmmo: [number, number] = [45, 5];
  private slotReserve: [number, number] = [135, 20];
  private swapTimer = 0;

  private lastTs = 0;
  private time = 0;
  private raidTimeLeft = 480;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private fpsDisplay = 60;

  // Player 3D physics (meters)
  private px = 12;
  private py = 0;
  private pz = 64;
  private vy = 0;
  private yaw = 0;
  private pitch = 0;
  private leanAmount = 0; // -1 (Q left) .. +1 (E right)
  private hp = 100;
  private maxHp = 100;
  private armor = 65;
  private maxArmor = 65;
  private helmet = 32;
  private maxHelmet = 32;
  private armorName = '战术轻甲';
  private helmetName = '侦察轻盔';
  private armorReduction = 0.45;
  private stamina = 100;
  private fireCd = 0;
  private reloadTimer = 0;
  private medkits = 3;
  private plates = 2;
  private grenades = 3;
  private kills = 0;
  private backpack: BackpackEntry[] = [];
  private activeAction: ActiveActionHud | null = null;
  private killFeed: KillFeedEntry[] = [];

  // Operator skills & tactical states
  private skillCd = 0;
  private exoTimer = 0;
  private slideTimer = 0;
  private slideDirX = 0;
  private slideDirZ = 0;
  private healOverTime = 0;
  private reconTimer = 0;

  // Viewmodel animation
  private viewmodelGroup: THREE.Group | null = null;
  private viewmodelMuzzle: THREE.Mesh | null = null;
  private viewmodelLaser: THREE.Mesh | null = null;
  private muzzleLight: THREE.PointLight;
  private recoilKick = 0;
  private muzzleTimer = 0;
  private isAds = false;
  private adsBlend = 0;
  private sniperScopeActive = false;
  private walkBobPhase = 0;

  // Container looting & feedback
  private activeLootBox: LiveLootBox | null = null;
  private lootRevealTimer = 0;
  private extractTimer = 0;
  private lastExtractWhole = 6;
  private activeExtractName = '';
  private hitMarker: 'none' | 'normal' | 'headshot' | 'kill' = 'none';
  private hitMarkerTimer = 0;
  private redFlashTimer = 0;
  private redAlertItem: LootItemDef | null = null;
  private toastMessage: { text: string; color: string } | null = null;
  private toastTimer = 0;
  private damageFlash = 0;

  // World entities
  private extractMarkers: THREE.Group[] = [];
  private animatedProps: AnimatedWorldProps | null = null;
  private boxes: LiveLootBox[] = [];
  private enemies: Soldier3D[] = [];
  private dyingBodies: DyingBody3D[] = [];
  private allies: Soldier3D[] = [];
  private tracers: Tracer3D[] = [];
  private nades: Grenade3D[] = [];
  private blasts: Blast3D[] = [];
  private smokes: SmokeCloud3D[] = [];
  private nextId = 1;

  // Input
  private keys = new Set<string>();
  private mouseDown = false;
  private hudAccum = 0;

  constructor(
    canvas: HTMLCanvasElement,
    minimapCanvas: HTMLCanvasElement,
    onHud: (snap: DeltaHudSnapshot) => void
  ) {
    this.canvas = canvas;
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas.getContext('2d')!;
    this.onHud = onHud;

    const save = this.store.get();
    this.map = getMapDef(save.selectedMap);
    this.operator = getOperatorDef(save.selectedOperator);
    this.weaponSlots = [
      getWeaponDef(save.equippedWeapon),
      getWeaponDef(save.equippedSecondary),
    ];

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.08, 220);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.muzzleLight = new THREE.PointLight('#fde047', 0, 10);
    this.muzzleLight.position.set(0.2, -0.1, -0.9);
    this.camera.add(this.muzzleLight);

    this.rebuildWorldPreview();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindInput();
    this.emitHud();

    this.lastTs = performance.now();
    requestAnimationFrame(this.loop);
  }

  private get weapon(): WeaponDef {
    return this.weaponSlots[this.activeSlot];
  }

  private get ammo(): number {
    return this.slotAmmo[this.activeSlot];
  }

  private set ammo(v: number) {
    this.slotAmmo[this.activeSlot] = v;
  }

  private get reserveAmmo(): number {
    return this.slotReserve[this.activeSlot];
  }

  private set reserveAmmo(v: number) {
    this.slotReserve[this.activeSlot] = v;
  }

  public resize(): void {
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private isActiveControl(): boolean {
    return (this.pointerLocked || this.freeLookMode) && this.inventoryMode === 'none';
  }

  private enableFreeLookFallback(): void {
    if (this.state !== 'playing' || this.pointerLocked || this.inventoryMode !== 'none') return;
    this.freeLookMode = true;
    this.showToast('🎯 已启用自由视角模式（移动鼠标瞄准 · 左键开火 · ESC暂停）', '#34d399');
    this.emitHud();
  }

  public requestLock(): void {
    if (this.state !== 'playing') return;
    this.inventoryMode = 'none';
    this.activeLootBox = null;
    this.audio.unlock();
    try {
      const maybePromise = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          this.enableFreeLookFallback();
        });
      }
    } catch {
      this.enableFreeLookFallback();
    }
    this.emitHud();
  }

  private releaseLockForUi(): void {
    this.mouseDown = false;
    this.isAds = false;
    this.sniperScopeActive = false;
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
  }

  private rebuildWorldPreview(): void {
    this.clearSceneWorld();
    const built = buildMap3D(this.scene, this.map);
    this.extractMarkers = built.extractMarkers;
    this.animatedProps = built.animatedProps;
    const cx = (this.map.width * WORLD_SCALE) / 2;
    const cz = (this.map.height * WORLD_SCALE) / 2;
    this.camera.position.set(cx - 22, 20, cz + 28);
    this.camera.lookAt(cx, 2, cz);
  }

  private clearSceneWorld(): void {
    for (let i = this.scene.children.length - 1; i >= 0; i--) {
      const obj = this.scene.children[i];
      if (obj !== this.camera) this.scene.remove(obj);
    }
    if (this.viewmodelGroup) {
      this.camera.remove(this.viewmodelGroup);
      this.viewmodelGroup = null;
      this.viewmodelMuzzle = null;
      this.viewmodelLaser = null;
    }
    this.boxes = [];
    this.enemies = [];
    this.dyingBodies = [];
    this.allies = [];
    this.tracers = [];
    this.nades = [];
    this.blasts = [];
    this.smokes = [];
    this.extractMarkers = [];
    this.animatedProps = null;
  }

  private attachCurrentViewmodel(): void {
    if (this.viewmodelGroup) {
      this.camera.remove(this.viewmodelGroup);
      this.viewmodelGroup = null;
      this.viewmodelMuzzle = null;
      this.viewmodelLaser = null;
    }
    const vm = createViewmodel(this.weapon.id);
    this.viewmodelGroup = vm.group;
    this.viewmodelMuzzle = vm.muzzleFlash;
    this.viewmodelLaser = vm.laserBeam;
    this.viewmodelGroup.position.set(0.22, -0.21, -0.44);
    this.camera.add(this.viewmodelGroup);
  }

  public switchWeaponSlot(slot: 0 | 1): void {
    if (this.state !== 'playing' || this.activeSlot === slot) return;
    this.activeSlot = slot;
    this.reloadTimer = 0;
    this.activeAction = null;
    this.isAds = false;
    this.adsBlend = 0;
    this.sniperScopeActive = false;
    this.swapTimer = 0.24;
    this.attachCurrentViewmodel();
    this.audio.playReload();
    this.showToast(`🔄 切换武器：[${slot + 1}] ${this.weapon.name}`, this.weapon.color);
    this.emitHud();
  }

  private bindInput(): void {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (this.pointerLocked) {
        this.freeLookMode = false;
      } else {
        this.mouseDown = false;
        this.isAds = false;
        this.sniperScopeActive = false;
      }
      this.emitHud();
    });

    document.addEventListener('pointerlockerror', () => {
      if (this.inventoryMode === 'none') this.enableFreeLookFallback();
    });

    window.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing' || !this.isActiveControl()) return;
      const sens = this.sniperScopeActive ? 0.00075 : this.isAds ? 0.0014 : 0.0023;
      this.yaw -= e.movementX * sens;
      this.pitch = Math.max(-1.22, Math.min(1.22, this.pitch - e.movementY * sens));
    });

    window.addEventListener('wheel', (e) => {
      if (this.state !== 'playing' || !this.isActiveControl()) return;
      if (Math.abs(e.deltaY) > 4) {
        this.switchWeaponSlot(this.activeSlot === 0 ? 1 : 0);
      }
    });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.state !== 'playing') return;

      if (e.code === 'Tab') {
        e.preventDefault();
        if (this.inventoryMode !== 'none') {
          this.closeInventory();
        } else {
          this.openBagInventory();
        }
        return;
      }

      if (e.code === 'Escape') {
        if (this.inventoryMode !== 'none') {
          this.closeInventory();
          return;
        }
        if (this.freeLookMode) {
          this.freeLookMode = false;
          this.mouseDown = false;
          this.isAds = false;
          this.emitHud();
        }
        return;
      }

      if (e.code === 'KeyM') {
        this.audio.toggleMute();
        this.emitHud();
        return;
      }

      if (!this.isActiveControl()) return;

      if (e.code === 'Digit1') this.switchWeaponSlot(0);
      else if (e.code === 'Digit2') this.switchWeaponSlot(1);
      else if (e.code === 'KeyZ') this.toggleAds();
      else if (e.code === 'KeyR') this.startReload();
      else if (e.code === 'KeyF') this.tryOpenLootBox();
      else if (e.code === 'KeyX') this.triggerOperatorSkill();
      else if (e.code === 'KeyG' || e.code === 'Digit3') this.throwGrenade();
      else if (e.code === 'KeyH' || e.code === 'Digit4') this.startMedkit();
      else if (e.code === 'KeyV' || e.code === 'Digit5') this.startRepairArmor();
      else if (e.code === 'KeyC') this.trySlide();
      else if (e.code === 'Space' && this.py <= 0.02) this.vy = 6.2;
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing' || this.inventoryMode !== 'none') return;
      this.audio.unlock();
      if (!this.isActiveControl()) {
        this.requestLock();
        return;
      }
      if (e.button === 0) {
        if (!this.activeAction) this.mouseDown = true;
      } else if (e.button === 2) {
        e.preventDefault();
        e.stopPropagation();
        if (this.activeAction) {
          this.activeAction = null;
          this.showToast('已取消当前操作', '#94a3b8');
          this.emitHud();
          return;
        }
        if (this.store.get().adsMode === 'toggle') {
          this.toggleAds();
        } else {
          this.isAds = true;
          if (this.weapon.isSniper) this.audio.playScopeToggle(true);
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
      else if (e.button === 2 && this.store.get().adsMode === 'hold') {
        if (this.isAds && this.weapon.isSniper) this.audio.playScopeToggle(false);
        this.isAds = false;
      }
    });

    // Capture-phase prevention of browser context menu / mouse gesture popups while playing!
    const blockContext = (e: Event) => {
      if (this.state === 'playing') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('contextmenu', blockContext, true);
    window.addEventListener('auxclick', blockContext, true);
  }

  public toggleAds(): void {
    if (this.state !== 'playing' || this.activeAction) return;
    this.isAds = !this.isAds;
    if (this.weapon.isSniper) this.audio.playScopeToggle(this.isAds);
    this.emitHud();
  }

  public setAdsMode(mode: AdsMode): void {
    this.store.setAdsMode(mode);
    this.isAds = false;
    this.emitHud();
  }

  public startRaid(): void {
    this.audio.unlock();
    const save = this.store.get();
    this.map = getMapDef(save.selectedMap);
    this.operator = getOperatorDef(save.selectedOperator);
    const primaryDef = getWeaponDef(save.equippedWeapon);
    const primary = primaryDef.slotType === 'primary' ? primaryDef : getWeaponDef('k437');
    const secondaryDef = getWeaponDef(save.equippedSecondary);
    const secondary = secondaryDef.slotType === 'sniper' ? secondaryDef : getWeaponDef('awm');
    this.weaponSlots = [primary, secondary];
    this.activeSlot = 0;
    this.slotAmmo = [this.weaponSlots[0].magSize, this.weaponSlots[1].magSize];
    this.slotReserve = [this.weaponSlots[0].reserveAmmo, this.weaponSlots[1].reserveAmmo];
    const armorDef = getArmorDef(save.equippedArmor);

    this.clearSceneWorld();
    const built = buildMap3D(this.scene, this.map);
    this.extractMarkers = built.extractMarkers;
    this.animatedProps = built.animatedProps;
    this.attachCurrentViewmodel();

    this.state = 'playing';
    this.inventoryMode = 'none';
    this.activeLootBox = null;
    this.freeLookMode = false;
    this.raidTimeLeft = 480;
    this.px = to3DX(this.map.playerSpawn.x);
    this.py = 0;
    this.pz = to3DZ(this.map.playerSpawn.y);
    this.vy = 0;
    this.yaw = -Math.PI * 0.24;
    this.pitch = 0;
    this.leanAmount = 0;

    this.hp = 100;
    this.maxHp = 100;
    this.armor = armorDef.maxArmor;
    this.maxArmor = armorDef.maxArmor;
    this.helmet = armorDef.maxHelmet;
    this.maxHelmet = armorDef.maxHelmet;
    this.armorName = armorDef.name.split(' + ')[0] || armorDef.name;
    this.helmetName = armorDef.helmetName;
    this.armorReduction = armorDef.damageReduction;
    this.stamina = 100;
    this.fireCd = 0;
    this.reloadTimer = 0;
    this.swapTimer = 0;
    this.recoilKick = 0;
    this.muzzleTimer = 0;
    this.isAds = false;
    this.adsBlend = 0;
    this.sniperScopeActive = false;
    this.medkits = 3;
    this.plates = 2;
    this.grenades = 3;
    this.kills = 0;
    this.activeAction = null;
    this.killFeed = [];

    // Pre-seed starter tactical meds inside backpack/safebox so Tab screen looks authentic immediately!
    this.backpack = [
      {
        uid: this.nextId++,
        item: { id: 'ap338', name: '.338 AP弹药箱', icon: '📦', rarity: 'purple', value: 52000, gridW: 1, gridH: 1, weight: 0.9 },
        inSafebox: true,
      },
      {
        uid: this.nextId++,
        item: { id: 'm2boost', name: 'M2肌肉强化剂', icon: '💉', rarity: 'blue', value: 18500, gridW: 1, gridH: 1, weight: 0.2 },
        inSafebox: true,
      },
    ];

    this.skillCd = 0;
    this.exoTimer = 0;
    this.slideTimer = 0;
    this.healOverTime = 0;
    this.reconTimer = 0;
    this.extractTimer = 0;
    this.lastExtractWhole = 6;
    this.activeExtractName = '';
    this.hitMarker = 'none';
    this.hitMarkerTimer = 0;
    this.redFlashTimer = 0;
    this.redAlertItem = null;
    this.damageFlash = 0;

    // Spawn 3D Loot Containers
    for (const spec of this.map.boxes) {
      this.spawnLootBox3D(spec, false);
    }

    // Spawn 2 Friendly AI Squadmates ([2] 威龙, [3] 蜂医)
    this.spawnAllySquadmate(2, '威龙', '⚡', this.px + 2.8, this.pz - 1.5);
    this.spawnAllySquadmate(3, '蜂医', '💉', this.px - 2.6, this.pz - 2.2);

    // Spawn 3D Boss
    this.spawnEnemy3D(
      to3DX(this.map.bossPos.x),
      to3DZ(this.map.bossPos.y),
      true,
      true,
      this.map.bossName,
      this.map.bossHp,
      this.map.bossArmor
    );

    // Spawn 3D Patrol Soldiers
    let placed = 0;
    let attempts = 0;
    while (placed < this.map.enemyCount && attempts < 260) {
      attempts++;
      const ex2d = 140 + Math.random() * (this.map.width - 280);
      const ey2d = 140 + Math.random() * (this.map.height - 280);
      const ex = to3DX(ex2d);
      const ez = to3DZ(ey2d);
      if (Math.hypot(ex - this.px, ez - this.pz) < 22) continue;
      if (this.collidesWall3D(ex, ez, 1.1)) continue;
      const tough = this.map.id === 'space' || placed % 3 === 0;
      this.spawnEnemy3D(
        ex,
        ez,
        false,
        tough,
        tough ? '哈夫克重甲兵' : '阿萨拉卫兵',
        tough ? 95 : 65,
        tough ? 50 : 20
      );
      placed++;
    }

    this.camera.position.set(this.px, this.getEyeHeight(), this.pz);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.showToast(`🎯 已部署【${this.map.name}】· [1]${primary.shortName} [2]${secondary.shortName} · [Z/右键] 开镜`, '#34d399');
    this.emitHud();
    this.requestLock();
  }

  private spawnAllySquadmate(slot: number, name: string, icon: string, x: number, z: number): void {
    const built = createSoldierMesh('ally', false);
    built.root.position.set(x, 0, z);
    this.scene.add(built.root);
    this.allies.push({
      id: this.nextId++,
      role: 'ally',
      slot,
      icon,
      x,
      z,
      yaw: 0,
      radius: 0.58,
      hp: 100,
      maxHp: 100,
      armor: 60,
      maxArmor: 60,
      isBoss: false,
      name,
      alerted: false,
      fireCd: 0.6,
      burstLeft: 0,
      patrolOriginX: x,
      patrolOriginZ: z,
      patrolAngle: 0,
      hitFlash: 0,
      muzzleTimer: 0,
      walkPhase: 0,
      root: built.root,
      muzzle: built.muzzle,
      scanRing: built.scanRing,
      legL: built.legL,
      legR: built.legR,
      hitMats: built.hitMats,
    });
  }

  private spawnLootBox3D(spec: LootBoxSpec, guaranteedHigh: boolean): void {
    const x3 = to3DX(spec.x);
    const z3 = to3DZ(spec.y);
    const mesh = createLootBoxMesh(spec.kind);
    mesh.position.set(x3, 0, z3);
    this.scene.add(mesh);
    this.boxes.push({
      ...spec,
      id: this.nextId++,
      x3,
      z3,
      searched: false,
      guaranteedHigh,
      items: null,
      mesh,
    });
  }

  private spawnEnemy3D(
    x: number,
    z: number,
    isBoss: boolean,
    tough: boolean,
    name: string,
    hp: number,
    armor: number
  ): void {
    const built = createSoldierMesh(isBoss ? 'boss' : 'enemy', tough);
    built.root.position.set(x, 0, z);
    this.scene.add(built.root);
    this.enemies.push({
      id: this.nextId++,
      role: isBoss ? 'boss' : 'enemy',
      x,
      z,
      yaw: Math.random() * Math.PI * 2,
      radius: isBoss ? 0.8 : 0.62,
      hp,
      maxHp: hp,
      armor,
      maxArmor: armor,
      isBoss,
      name,
      alerted: false,
      fireCd: 0.9 + Math.random() * 0.6,
      burstLeft: 0,
      patrolOriginX: x,
      patrolOriginZ: z,
      patrolAngle: Math.random() * Math.PI * 2,
      hitFlash: 0,
      muzzleTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      root: built.root,
      muzzle: built.muzzle,
      scanRing: built.scanRing,
      legL: built.legL,
      legR: built.legR,
      hitMats: built.hitMats,
    });
  }

  public returnToLobby(): void {
    this.releaseLockForUi();
    this.state = 'lobby';
    this.inventoryMode = 'none';
    this.activeLootBox = null;
    this.freeLookMode = false;
    const save = this.store.get();
    this.map = getMapDef(save.selectedMap);
    this.rebuildWorldPreview();
    this.emitHud();
  }

  // ---- Inventory / Safebox / Split Container Looting ----
  public openBagInventory(): void {
    if (this.state !== 'playing') return;
    this.inventoryMode = 'bag';
    this.activeLootBox = null;
    this.releaseLockForUi();
    this.emitHud();
  }

  public tryOpenLootBox(): void {
    const box = this.findNearestBox();
    if (!box) return;
    if (!box.items) {
      const count = box.kind === 'safe' ? 4 : box.kind === 'deathbox' ? (box.guaranteedHigh ? 4 : 3) : 2;
      box.items = [];
      for (let i = 0; i < count; i++) {
        box.items.push({
          uid: this.nextId++,
          item: rollLootItem(box.kind, this.map.lootTierBonus, Boolean(box.guaranteedHigh)),
          revealed: false,
          taken: false,
        });
      }
      this.lootRevealTimer = 0.28;
    }
    this.activeLootBox = box;
    this.inventoryMode = 'loot';
    this.releaseLockForUi();
    this.audio.playSearchTick();
    this.emitHud();
  }

  public closeInventory(): void {
    if (this.inventoryMode === 'none') return;
    this.inventoryMode = 'none';
    this.activeLootBox = null;
    this.requestLock();
  }

  public getSafeboxCellsUsed(): number {
    return this.backpack
      .filter((b) => b.inSafebox)
      .reduce((sum, b) => sum + b.item.gridW * b.item.gridH, 0);
  }

  public takeLootItem(index: number, toSafebox = false): void {
    if (!this.activeLootBox || !this.activeLootBox.items) return;
    const entry = this.activeLootBox.items[index];
    if (!entry || !entry.revealed || entry.taken) return;

    const cellsNeeded = entry.item.gridW * entry.item.gridH;
    const putSafe = toSafebox && this.getSafeboxCellsUsed() + cellsNeeded <= SAFEBOX_MAX_CELLS;

    entry.taken = true;
    this.backpack.push({ uid: entry.uid, item: entry.item, inSafebox: putSafe });
    this.audio.playLootReveal(entry.item.rarity);

    if (entry.item.rarity === 'red') {
      this.redFlashTimer = 3.2;
      this.redAlertItem = entry.item;
    }
    this.showToast(`已拾取 ${entry.item.icon} ${entry.item.name} (¥${entry.item.value.toLocaleString()})`, '#facc15');
    this.checkLootBoxEmpty(this.activeLootBox);
    this.emitHud();
  }

  public takeAllLoot(): void {
    if (!this.activeLootBox || !this.activeLootBox.items) return;
    let count = 0;
    this.activeLootBox.items.forEach((entry, idx) => {
      if (entry.revealed && !entry.taken) {
        this.takeLootItem(idx, entry.item.rarity === 'red' || entry.item.rarity === 'gold');
        count++;
      }
    });
    if (count > 0) this.showToast(`⚡ 一键拾取 ${count} 件物资！`, '#34d399');
  }

  public toggleSafeboxItem(backpackIndex: number): void {
    const entry = this.backpack[backpackIndex];
    if (!entry) return;
    if (entry.inSafebox) {
      entry.inSafebox = false;
      this.audio.playSearchTick();
    } else {
      const cellsNeeded = entry.item.gridW * entry.item.gridH;
      if (this.getSafeboxCellsUsed() + cellsNeeded <= SAFEBOX_MAX_CELLS) {
        entry.inSafebox = true;
        this.audio.playReload();
        this.showToast(`🔒 已将【${entry.item.name}】存入安全箱`, '#38bdf8');
      } else {
        this.showToast('安全箱容量不足 (最大 6 格)', '#f87171');
      }
    }
    this.emitHud();
  }

  private checkLootBoxEmpty(box: LiveLootBox): void {
    if (!box.items) return;
    if (box.items.every((i) => i.taken)) {
      box.searched = true;
      const beacon = box.mesh.getObjectByName('beacon');
      if (beacon) beacon.visible = false;
    }
  }

  public getSafeboxItem(): LootItemDef | null {
    const safeEntries = this.backpack.filter((b) => b.inSafebox);
    if (safeEntries.length > 0) {
      return safeEntries.reduce((best, cur) => (cur.item.value > best.item.value ? cur : best)).item;
    }
    if (this.backpack.length === 0) return null;
    return this.backpack.reduce((best, cur) => (cur.item.value > best.item.value ? cur : best)).item;
  }

  public getBackpackValue(): number {
    return this.backpack.reduce((sum, e) => sum + e.item.value, 0);
  }

  public getTotalWeight(): number {
    const gearW = this.weaponSlots[0].weight + this.weaponSlots[1].weight + 9.2;
    const lootW = this.backpack.reduce((s, b) => s + b.item.weight, 0);
    return Math.round((gearW + lootW) * 10) / 10;
  }

  private showToast(text: string, color: string): void {
    this.toastMessage = { text, color };
    this.toastTimer = 2.6;
  }

  public startMedkit(): void {
    if (this.state !== 'playing' || this.activeAction || this.medkits <= 0 || this.hp >= this.maxHp) return;
    this.isAds = false;
    this.activeAction = { kind: 'medkit', label: '战地医疗箱', remaining: 1.8, duration: 1.8 };
    this.audio.playSearchTick();
    this.emitHud();
  }

  public startRepairArmor(): void {
    if (
      this.state !== 'playing' ||
      this.activeAction ||
      this.plates <= 0 ||
      (this.armor >= this.maxArmor && this.helmet >= this.maxHelmet)
    )
      return;
    this.isAds = false;
    this.activeAction = { kind: 'repair', label: '高级护甲维修组合', remaining: 2.0, duration: 2.0 };
    this.audio.playSearchTick();
    this.emitHud();
  }

  public startReload(): void {
    if (this.reloadTimer > 0 || this.ammo >= this.weapon.magSize || this.reserveAmmo <= 0) return;
    this.reloadTimer = this.weapon.reloadTime;
    this.audio.playReload();
    this.showToast(`🔄 ${this.weapon.shortName} 战术换弹中...`, '#94a3b8');
  }

  private trySlide(): void {
    if (this.operator.id !== 'dwolf' || this.slideTimer > 0 || this.py > 0.05) return;
    this.slideTimer = 0.55;
    this.slideDirX = -Math.sin(this.yaw);
    this.slideDirZ = -Math.cos(this.yaw);
    this.audio.playSkill('boost');
    this.showToast('🐺 红狼战术滑铲！', '#f87171');
  }

  public triggerOperatorSkill(): void {
    if (this.state !== 'playing' || this.skillCd > 0) return;
    this.skillCd = this.operator.skillCooldown;
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation).normalize();

    if (this.operator.id === 'dwolf') {
      this.exoTimer = 6.5;
      this.audio.playSkill('boost');
      this.spawnProjectileGrenade(dir, 26, true);
      this.showToast('🐺 动力外骨骼已启动 + 三联手炮发射！', '#f87171');
    } else if (this.operator.id === 'vyron') {
      this.audio.playSkill('boost');
      this.vy = 8.4;
      const nx = this.px + dir.x * 4.5;
      const nz = this.pz + dir.z * 4.5;
      if (!this.collidesWall3D(nx, nz, 0.55)) {
        this.px = nx;
        this.pz = nz;
      }
      this.exoTimer = 2.5;
      this.showToast('⚡ 威龙动能喷气跃迁！', '#38bdf8');
    } else if (this.operator.id === 'stinger') {
      this.audio.playSkill('heal');
      this.healOverTime = 2.6;
      const smoke = new THREE.Mesh(
        new THREE.SphereGeometry(3.8, 16, 12),
        new THREE.MeshBasicMaterial({
          color: '#34d399',
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
        })
      );
      smoke.position.set(this.px, 1.5, this.pz);
      this.scene.add(smoke);
      this.smokes.push({ mesh: smoke, life: 6.0, maxLife: 6.0 });
      this.showToast('💉 蜂医激素治疗 + 蜂巢绿烟启动！', '#34d399');
    } else {
      this.audio.playSkill('scan');
      this.reconTimer = 10.0;
      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 14),
        new THREE.MeshBasicMaterial({
          color: '#facc15',
          wireframe: true,
          transparent: true,
          opacity: 0.55,
        })
      );
      pulse.position.set(this.px, 1.6, this.pz);
      this.scene.add(pulse);
      this.blasts.push({ mesh: pulse, life: 0.75, maxLife: 0.75, maxScale: 48 });
      this.showToast('🏹 露娜侦察脉冲：全图透视敌兵与首领 10 秒！', '#fde047');
    }
    this.emitHud();
  }

  public throwGrenade(): void {
    if (this.state !== 'playing' || this.grenades <= 0) return;
    this.grenades -= 1;
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation).normalize();
    this.spawnProjectileGrenade(dir, 17, false);
    this.showToast('💥 破片手雷已投出！', '#fb923c');
    this.emitHud();
  }

  private spawnProjectileGrenade(dir: THREE.Vector3, speed: number, impactExplode: boolean): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(impactExplode ? 0.16 : 0.12, 10, 10),
      new THREE.MeshBasicMaterial({ color: impactExplode ? '#ff4d6d' : '#facc15' })
    );
    const sx = this.px + dir.x * 0.8;
    const sy = this.getEyeHeight() - 0.15;
    const sz = this.pz + dir.z * 0.8;
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    this.nades.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: dir.x * speed,
      vy: dir.y * speed + (impactExplode ? 1.5 : 4.2),
      vz: dir.z * speed,
      fuse: impactExplode ? 2.0 : 1.35,
      impactExplode,
    });
  }

  private findNearestBox(): LiveLootBox | null {
    let best: LiveLootBox | null = null;
    let bestD = 3.6;
    for (const b of this.boxes) {
      if (b.searched) continue;
      const d = Math.hypot(b.x3 - this.px, b.z3 - this.pz);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  private getEyeHeight(): number {
    return this.py + (this.slideTimer > 0 ? 0.92 : 1.68);
  }

  private getCurrentZoneName(): string {
    const x2d = this.px / WORLD_SCALE;
    const y2d = this.pz / WORLD_SCALE;
    if (this.map.id === 'brakkesh') {
      if (x2d > 660 && x2d < 1180 && y2d > 320 && y2d < 620) return '巴别塔广场';
      if (x2d < 460 && y2d > 400 && y2d < 680) return '老城博物馆';
      if (x2d > 1360 && y2d > 410 && y2d < 690) return '皇家浴场';
      return '巴克什黄金集市';
    }
    if (this.map.id === 'space') {
      if (x2d > 680 && x2d < 1180 && y2d > 400 && y2d < 740) return '核心区离心机室';
      if (x2d < 460 && y2d > 430 && y2d < 740) return 'H4 测试机库';
      if (y2d < 340 && x2d > 700 && x2d < 1160) return '总控数据室';
      if (x2d > 1380 && y2d > 430 && y2d < 740) return '航天发射塔';
      return 'H4 外围停机坪';
    }
    if (x2d > 620 && x2d < 1140 && y2d > 160 && y2d < 460) return '核电主控楼';
    if (x2d < 440 && y2d > 400 && y2d < 660) return '水泥厂';
    if (x2d > 1300 && y2d > 440 && y2d < 690) return '冷却塔栈道';
    return '核电废墟外围';
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.033, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.time += dt;

    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.45) {
      this.fpsDisplay = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.state === 'playing') {
      // Magnifying glass item reveal continues while looting container!
      if (this.inventoryMode === 'loot' && this.activeLootBox?.items) {
        this.lootRevealTimer -= dt;
        if (this.lootRevealTimer <= 0) {
          const nextUnrevealed = this.activeLootBox.items.find((i) => !i.revealed);
          if (nextUnrevealed) {
            nextUnrevealed.revealed = true;
            this.audio.playLootReveal(nextUnrevealed.item.rarity);
            this.lootRevealTimer = 0.42;
            this.emitHud();
          }
        }
      }

      if (this.isActiveControl()) {
        this.update(dt);
      }
    } else {
      const cx = (this.map.width * WORLD_SCALE) / 2;
      const cz = (this.map.height * WORLD_SCALE) / 2;
      this.camera.position.set(cx + Math.cos(this.time * 0.14) * 34, 20, cz + Math.sin(this.time * 0.14) * 34);
      this.camera.lookAt(cx, 2, cz);
    }

    for (const b of this.boxes) {
      if (b.searched) continue;
      const beacon = b.mesh.getObjectByName('beacon');
      if (beacon) {
        beacon.rotation.y = this.time * 2.4;
        const baseY = b.kind === 'safe' ? 1.55 : b.kind === 'deathbox' ? 0.92 : 1.15;
        beacon.position.y = baseY + Math.sin(this.time * 3.5 + b.id) * 0.1;
      }
    }
    for (const ex of this.extractMarkers) ex.rotation.y = this.time * 0.55;

    // Animate circling helicopter & flickering fires from official map backdrops!
    if (this.animatedProps) {
      const { helicopter, rotor, fires, heliCenterX, heliCenterZ, heliRadius, heliHeight } = this.animatedProps;
      if (helicopter) {
        const ang = this.time * 0.22;
        const hx = heliCenterX + Math.cos(ang) * heliRadius;
        const hz = heliCenterZ + Math.sin(ang) * heliRadius;
        helicopter.position.set(hx, heliHeight + Math.sin(this.time * 0.9) * 1.2, hz);
        helicopter.rotation.y = -ang;
        helicopter.rotation.z = 0.08;
      }
      if (rotor) rotor.rotation.y = this.time * 24;
      for (let i = 0; i < fires.length; i++) {
        const f = fires[i];
        const flick = 0.85 + Math.sin(this.time * 16 + i * 2.1) * 0.18;
        f.scale.set(flick, 0.9 + Math.cos(this.time * 13 + i) * 0.22, flick);
      }
    }

    // Smoothly topple dying humanoid soldiers backward!
    for (let i = this.dyingBodies.length - 1; i >= 0; i--) {
      const db = this.dyingBodies[i];
      db.life -= dt;
      db.fallProgress = Math.min(1, db.fallProgress + dt * 2.5);
      const ease = 1 - Math.pow(1 - db.fallProgress, 2);
      db.root.rotation.x = -ease * (Math.PI * 0.48);
      db.root.position.y = ease * 0.16;
      if (db.life <= 0) {
        this.scene.remove(db.root);
        this.dyingBodies.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
    if (this.state === 'playing') this.drawMinimap();
    requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.raidTimeLeft = Math.max(0, this.raidTimeLeft - dt);
    if (this.raidTimeLeft <= 0) {
      this.handleKia();
      return;
    }

    if (this.skillCd > 0) this.skillCd = Math.max(0, this.skillCd - dt);
    if (this.exoTimer > 0) this.exoTimer = Math.max(0, this.exoTimer - dt);
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.reconTimer > 0) this.reconTimer = Math.max(0, this.reconTimer - dt);
    if (this.swapTimer > 0) this.swapTimer = Math.max(0, this.swapTimer - dt);
    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) this.hitMarker = 'none';
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }
    if (this.redFlashTimer > 0) {
      this.redFlashTimer -= dt;
      if (this.redFlashTimer <= 0) this.redAlertItem = null;
    }
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.8);

    for (let i = this.killFeed.length - 1; i >= 0; i--) {
      this.killFeed[i].ttl -= dt;
      if (this.killFeed[i].ttl <= 0) this.killFeed.splice(i, 1);
    }

    if (this.healOverTime > 0) {
      this.healOverTime = Math.max(0, this.healOverTime - dt);
      this.hp = Math.min(this.maxHp, this.hp + 30 * dt);
    }

    // Timed Medkit / Armor Repair action
    if (this.activeAction) {
      this.activeAction.remaining -= dt;
      if (this.activeAction.remaining <= 0) {
        if (this.activeAction.kind === 'medkit') {
          this.medkits -= 1;
          this.hp = Math.min(this.maxHp, this.hp + 65);
          this.audio.playSkill('heal');
          this.showToast('💉 战地医疗箱生效 +65 HP', '#4ade80');
        } else {
          this.plates -= 1;
          this.armor = Math.min(this.maxArmor, this.armor + 80);
          this.helmet = Math.min(this.maxHelmet, this.helmet + 30);
          this.audio.playReload();
          this.showToast('🛡️ 护甲与头盔已修复！', '#38bdf8');
        }
        this.activeAction = null;
        this.emitHud();
      }
    }

    // 1. Tactical Lean (Q / E)
    const targetLean = (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0);
    this.leanAmount += (targetLean - this.leanAmount) * Math.min(1, dt * 11);

    // 2. First-Person Movement & Gravity
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let moveX = 0;
    let moveZ = 0;
    if (this.slideTimer > 0) {
      moveX = this.slideDirX;
      moveZ = this.slideDirZ;
    } else {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        moveX += fwdX;
        moveZ += fwdZ;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        moveX -= fwdX;
        moveZ -= fwdZ;
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
        moveX += rightX;
        moveZ += rightZ;
      }
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
        moveX -= rightX;
        moveZ -= rightZ;
      }
    }

    const moving = moveX !== 0 || moveZ !== 0;
    if (moving) {
      const mlen = Math.hypot(moveX, moveZ);
      moveX /= mlen;
      moveZ /= mlen;
    }

    const holdingShift = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const sprinting = holdingShift && moving && !this.isAds && !this.activeAction && this.stamina > 3;
    if (sprinting) this.stamina = Math.max(0, this.stamina - 22 * dt);
    else this.stamina = Math.min(100, this.stamina + 18 * dt);

    const speedMul = this.exoTimer > 0 ? 1.48 : this.slideTimer > 0 ? 1.65 : this.isAds ? 0.58 : this.activeAction ? 0.5 : sprinting ? 1.38 : 1.0;
    const speed = 7.4 * speedMul;
    this.move3DCircle(this.px, this.pz, this.px + moveX * speed * dt, this.pz + moveZ * speed * dt, 0.55, (rx, rz) => {
      this.px = rx;
      this.pz = rz;
    });

    this.vy -= 18 * dt;
    this.py += this.vy * dt;
    if (this.py <= 0) {
      this.py = 0;
      this.vy = 0;
    }

    // 3. Camera Lean Offset, ADS Zoom (1X Holo vs 7.25X AWM Scope!) & Subtle Breath Sway
    const adsTarget = this.isAds && !this.activeAction && this.swapTimer <= 0 ? 1 : 0;
    this.adsBlend += (adsTarget - this.adsBlend) * Math.min(1, dt * 13);
    const isSniper = Boolean(this.weapon.isSniper);
    const adsFov = this.weapon.scopeFov ?? (isSniper ? 16 : 52);
    const targetFov = 75 - this.adsBlend * (75 - adsFov);
    this.camera.fov = targetFov;
    this.camera.updateProjectionMatrix();

    this.sniperScopeActive = isSniper && this.adsBlend > 0.72;
    const breathHolding = this.sniperScopeActive && holdingShift;

    let swayX = 0;
    let swayY = 0;
    if (this.sniperScopeActive && !breathHolding) {
      swayX = Math.sin(this.time * 1.45) * 0.004;
      swayY = Math.cos(this.time * 1.05) * 0.003;
    }

    const leanOffset = this.leanAmount * 0.52;
    let camX = this.px + rightX * leanOffset;
    let camZ = this.pz + rightZ * leanOffset;
    if (this.collidesWall3D(camX, camZ, 0.25)) {
      camX = this.px;
      camZ = this.pz;
    }

    this.walkBobPhase += dt * (moving ? (sprinting ? 12.5 : 8.5) : 1.6);
    const bobY = moving ? Math.sin(this.walkBobPhase) * 0.042 : 0;
    this.camera.position.set(camX, this.getEyeHeight() + bobY, camZ);
    this.camera.rotation.set(this.pitch + swayY + this.recoilKick * 0.02, this.yaw + swayX, -this.leanAmount * 0.19, 'YXZ');

    // Viewmodel Positioning & Hide During Full-Screen 7.25x Sniper Scope
    this.recoilKick = Math.max(0, this.recoilKick - dt * 9.5);
    if (this.viewmodelGroup) {
      this.viewmodelGroup.visible = !this.sniperScopeActive;
      const vx = THREE.MathUtils.lerp(0.22, 0.0, this.adsBlend);
      const vy = THREE.MathUtils.lerp(-0.21, -0.095, this.adsBlend) - this.swapTimer * 0.9 - (this.activeAction ? 0.16 : 0);
      const vz = THREE.MathUtils.lerp(-0.44, -0.28, this.adsBlend) + this.recoilKick * 0.055;
      this.viewmodelGroup.position.set(vx, vy + bobY * 0.4, vz);
      this.viewmodelGroup.rotation.set(this.recoilKick * 0.06, 0, -this.leanAmount * 0.08);
    }
    if (this.viewmodelLaser) {
      this.viewmodelLaser.visible = !isSniper && !this.sniperScopeActive && !this.activeAction;
    }
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.viewmodelMuzzle) this.viewmodelMuzzle.visible = this.muzzleTimer > 0;
      this.muzzleLight.intensity = this.muzzleTimer > 0 ? 2.4 : 0;
    }

    // 4. Reload & Shooting
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const needed = this.weapon.magSize - this.ammo;
        const take = Math.min(needed, this.reserveAmmo);
        this.ammo += take;
        this.reserveAmmo -= take;
        this.reloadTimer = 0;
      }
    }

    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.mouseDown && !this.activeAction && this.swapTimer <= 0 && this.reloadTimer <= 0 && this.fireCd <= 0) {
      if (this.ammo > 0) this.firePlayerShot3D();
      else this.startReload();
    }

    // 5. World entities
    this.updateAllies3D(dt);
    this.updateEnemies3D(dt);
    this.updateGrenades3D(dt);
    this.updateFx3D(dt);
    this.updateExtraction3D(dt);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.05) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private firePlayerShot3D(): void {
    this.ammo -= 1;
    this.fireCd = this.weapon.fireInterval;
    this.recoilKick = Math.min(1.8, this.recoilKick + (this.weapon.isSniper ? 1.45 : this.isAds ? 0.38 : 0.65));
    this.muzzleTimer = 0.045;
    if (this.viewmodelMuzzle) {
      this.viewmodelMuzzle.visible = true;
      this.viewmodelMuzzle.rotation.z = Math.random() * Math.PI;
    }
    this.muzzleLight.intensity = 2.6;
    this.audio.playGunshot(this.weapon.id);

    const spread = this.weapon.isSniper && this.isAds ? 0.0015 : this.weapon.spread * (this.isAds ? 0.25 : 0.78);
    const dir = new THREE.Vector3(
      (Math.random() - 0.5) * spread,
      (Math.random() - 0.5) * spread,
      -1
    )
      .applyEuler(this.camera.rotation)
      .normalize();

    const origin = this.camera.position.clone();
    const maxRange = 110;
    const wallDist = this.raycastWallDist3D(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, maxRange);

    let bestEnemyIdx = -1;
    let bestDist = wallDist;
    let isHeadshot = false;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const s = e.isBoss ? 1.24 : 1.0;
      const toEx = e.x - origin.x;
      const toEz = e.z - origin.z;
      const proj = toEx * dir.x + (1.2 * s - origin.y) * dir.y + toEz * dir.z;
      if (proj <= 0.4 || proj >= bestDist) continue;

      const hx = origin.x + dir.x * proj;
      const hy = origin.y + dir.y * proj;
      const hz = origin.z + dir.z * proj;
      const radial = Math.hypot(hx - e.x, hz - e.z);

      if (hy >= 1.44 * s && hy <= 1.94 * s && radial <= 0.44 * s) {
        bestDist = proj;
        bestEnemyIdx = i;
        isHeadshot = true;
      } else if (hy >= 0.05 && hy <= 1.5 * s && radial <= e.radius) {
        bestDist = proj;
        bestEnemyIdx = i;
        isHeadshot = false;
      }
    }

    const endPt = origin.clone().addScaledVector(dir, bestDist);
    const muzzleWorld = new THREE.Vector3(this.isAds ? 0 : 0.16, -0.1, -0.82).applyMatrix4(this.camera.matrixWorld);
    this.spawnTracer3D(muzzleWorld, endPt, this.weapon.color);

    if (bestEnemyIdx >= 0) {
      const e = this.enemies[bestEnemyIdx];
      e.alerted = true;
      e.hitFlash = 0.09;
      const dmg = this.weapon.damage * (isHeadshot ? 2.2 : 1.0);
      this.applyDamageToEnemy(e, dmg, this.weapon.penetration, isHeadshot);
      if (e.hp <= 0) {
        this.onEnemyKilled3D(e, bestEnemyIdx, this.operator.name, isHeadshot);
        this.hitMarker = 'kill';
      } else {
        this.hitMarker = isHeadshot ? 'headshot' : 'normal';
      }
      this.hitMarkerTimer = 0.24;
      if (isHeadshot) {
        this.showToast(`🎯 精准爆头 HEADSHOT! (-${Math.round(dmg)})`, '#fde047');
      }
    } else if (bestDist < maxRange) {
      this.spawnImpactPop(endPt, '#fde047', 0.22);
    }

    for (const e of this.enemies) {
      if (Math.hypot(e.x - this.px, e.z - this.pz) < 34) e.alerted = true;
    }

    if (this.ammo === 0 && this.reserveAmmo > 0) this.startReload();
  }

  private applyDamageToEnemy(e: Soldier3D, dmg: number, pen: number, headshot: boolean): void {
    if (e.armor > 0) {
      const absorbed = dmg * (1 - pen * 0.72);
      const hpDmg = dmg - absorbed * 0.6;
      e.armor = Math.max(0, e.armor - absorbed);
      e.hp -= hpDmg;
      this.audio.playHit(true, headshot);
    } else {
      e.hp -= dmg;
      this.audio.playHit(false, headshot);
    }
  }

  private onEnemyKilled3D(e: Soldier3D, idx: number, killerName: string, headshot: boolean): void {
    e.scanRing.visible = false;
    e.muzzle.visible = false;
    this.dyingBodies.push({ root: e.root, life: 4.5, fallProgress: 0 });
    this.enemies.splice(idx, 1);
    this.kills += 1;
    this.audio.playKill();
    this.spawnImpactPop(new THREE.Vector3(e.x, 1.1, e.z), e.isBoss ? '#facc15' : '#ef4444', e.isBoss ? 2.2 : 0.85);

    this.killFeed.unshift({
      id: this.nextId++,
      killer: killerName,
      victim: e.name,
      headshot,
      ttl: 5.5,
    });
    if (this.killFeed.length > 4) this.killFeed.pop();

    // Drop a military death box right where the enemy fell!
    this.spawnLootBox3D(
      {
        x: e.x / WORLD_SCALE,
        y: e.z / WORLD_SCALE,
        kind: e.isBoss ? 'safe' : 'deathbox',
        label: e.isBoss ? `${e.name}的首领机密箱` : `${e.name}的战利品盒`,
      },
      e.isBoss
    );

    this.showToast(
      e.isBoss ? `🏆 击毙首领【${e.name}】！快按 [F] 舔包！` : `✓ 淘汰 ${e.name}（掉落战利品盒）`,
      e.isBoss ? '#facc15' : '#cbd5e1'
    );
    if (e.isBoss) this.audio.playLootReveal('gold');
  }

  private updateAllies3D(dt: number): void {
    for (const a of this.allies) {
      if (a.hp <= 0) continue;
      if (a.muzzleTimer > 0) {
        a.muzzleTimer -= dt;
        a.muzzle.visible = a.muzzleTimer > 0;
      }

      // Follow player in tactical flank formation
      const sideSign = a.slot === 2 ? 1 : -1;
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const desiredX = this.px + rightX * sideSign * 3.4 - fwdX * 2.2;
      const desiredZ = this.pz + rightZ * sideSign * 3.4 - fwdZ * 2.2;

      const fx = desiredX - a.x;
      const fz = desiredZ - a.z;
      const fd = Math.hypot(fx, fz);
      if (fd > 1.4) {
        const spd = fd > 8 ? 8.2 : 5.4;
        this.move3DCircle(a.x, a.z, a.x + (fx / fd) * spd * dt, a.z + (fz / fd) * spd * dt, a.radius, (rx, rz) => {
          a.x = rx;
          a.z = rz;
        });
        a.walkPhase += dt * 9;
        a.legL.rotation.x = Math.sin(a.walkPhase) * 0.45;
        a.legR.rotation.x = -Math.sin(a.walkPhase) * 0.45;
      } else {
        a.legL.rotation.x = 0;
        a.legR.rotation.x = 0;
      }
      a.root.position.set(a.x, 0, a.z);

      // Engage closest visible enemy within 26m
      let target: Soldier3D | null = null;
      let tIdx = -1;
      let bestD = 26;
      this.enemies.forEach((e, idx) => {
        const d = Math.hypot(e.x - a.x, e.z - a.z);
        if (d < bestD) {
          const los = this.raycastWallDist3D(a.x, 1.4, a.z, (e.x - a.x) / d, 0, (e.z - a.z) / d, d);
          if (los >= d - 0.6) {
            bestD = d;
            target = e;
            tIdx = idx;
          }
        }
      });

      a.fireCd -= dt;
      if (target) {
        const te = target as Soldier3D;
        a.yaw = Math.atan2(te.x - a.x, te.z - a.z);
        a.root.rotation.y = a.yaw;
        if (a.fireCd <= 0) {
          a.fireCd = 0.72 + Math.random() * 0.35;
          a.muzzleTimer = 0.05;
          a.muzzle.visible = true;
          this.spawnTracer3D(new THREE.Vector3(a.x, 1.35, a.z), new THREE.Vector3(te.x, 1.25, te.z), '#4ade80');
          if (Math.random() < 0.65) {
            te.hp -= 12;
            te.alerted = true;
            if (te.hp <= 0) this.onEnemyKilled3D(te, tIdx, `[${a.slot}] ${a.name}`, false);
          }
        }
      } else if (fd > 1.4) {
        a.yaw = Math.atan2(fx, fz);
        a.root.rotation.y = a.yaw;
      }
    }
  }

  private updateEnemies3D(dt: number): void {
    const scanOn = this.reconTimer > 0;
    for (const e of this.enemies) {
      e.scanRing.visible = scanOn;
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        const em = e.hitFlash > 0 ? 0.85 : 0;
        for (const m of e.hitMats) m.emissive.setRGB(em, em * 0.3, em * 0.3);
      }
      if (e.muzzleTimer > 0) {
        e.muzzleTimer -= dt;
        e.muzzle.visible = e.muzzleTimer > 0;
      }

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz);
      const canSee =
        dist < (e.isBoss ? 36 : 28) &&
        this.raycastWallDist3D(e.x, 1.4, e.z, dx / Math.max(0.01, dist), 0, dz / Math.max(0.01, dist), dist) >=
          dist - 0.5;

      if (canSee) e.alerted = true;

      if (e.alerted) {
        e.yaw = Math.atan2(dx, dz);
        e.root.rotation.y = e.yaw;

        let mx = 0;
        let mz = 0;
        const ideal = e.isBoss ? 14 : 12;
        if (!canSee || dist > ideal + 3) {
          mx = dx / Math.max(0.01, dist);
          mz = dz / Math.max(0.01, dist);
        } else if (dist < ideal - 4) {
          mx = -dx / Math.max(0.01, dist);
          mz = -dz / Math.max(0.01, dist);
        } else {
          const side = Math.sin(this.time * 1.6 + e.id) > 0 ? 1 : -1;
          mx = (dz / Math.max(0.01, dist)) * side * 0.65;
          mz = (-dx / Math.max(0.01, dist)) * side * 0.65;
        }

        const spd = e.isBoss ? 5.6 : 4.8;
        this.move3DCircle(e.x, e.z, e.x + mx * spd * dt, e.z + mz * spd * dt, e.radius, (rx, rz) => {
          e.x = rx;
          e.z = rz;
        });
        e.walkPhase += dt * 7.5;
        e.legL.rotation.x = Math.sin(e.walkPhase) * 0.4;
        e.legR.rotation.x = -Math.sin(e.walkPhase) * 0.4;
        e.root.position.set(e.x, 0, e.z);

        e.fireCd -= dt;
        if (canSee && e.fireCd <= 0) {
          e.muzzleTimer = 0.06;
          e.muzzle.visible = true;
          this.audio.playGunshot('enemy');

          const start = new THREE.Vector3(e.x, 1.35, e.z);
          const accuracy = e.isBoss ? 0.68 : 0.46;
          const hit = Math.random() < accuracy && this.slideTimer <= 0;
          const end = new THREE.Vector3(
            this.px + (hit ? 0 : (Math.random() - 0.5) * 2.2),
            this.getEyeHeight() - 0.25 + (hit ? 0 : (Math.random() - 0.5) * 1.2),
            this.pz + (hit ? 0 : (Math.random() - 0.5) * 2.2)
          );
          this.spawnTracer3D(start, end, '#ff4d6d');

          if (hit) this.damagePlayer(e.isBoss ? 14 : 9, e.isBoss ? 0.42 : 0.24);

          if (e.isBoss) {
            if (e.burstLeft <= 0) {
              e.burstLeft = 2;
              e.fireCd = 0.16;
            } else {
              e.burstLeft -= 1;
              e.fireCd = e.burstLeft > 0 ? 0.16 : 1.05;
            }
          } else {
            e.fireCd = 0.88 + Math.random() * 0.55;
          }
        }
      } else {
        e.patrolAngle += dt * 0.5;
        const tx = e.patrolOriginX + Math.cos(e.patrolAngle) * 3.5;
        const tz = e.patrolOriginZ + Math.sin(e.patrolAngle) * 3.5;
        const pdx = tx - e.x;
        const pdz = tz - e.z;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.3) {
          e.yaw = Math.atan2(pdx, pdz);
          e.root.rotation.y = e.yaw;
          this.move3DCircle(e.x, e.z, e.x + (pdx / pd) * 2.4 * dt, e.z + (pdz / pd) * 2.4 * dt, e.radius, (rx, rz) => {
            e.x = rx;
            e.z = rz;
          });
          e.walkPhase += dt * 4.5;
          e.legL.rotation.x = Math.sin(e.walkPhase) * 0.28;
          e.legR.rotation.x = -Math.sin(e.walkPhase) * 0.28;
          e.root.position.set(e.x, 0, e.z);
        }
      }
    }
  }

  private damagePlayer(dmg: number, pen: number): void {
    this.damageFlash = 1.0;
    const hitHelmet = Math.random() < 0.22;
    if (hitHelmet && this.helmet > 0) {
      const absorbed = dmg * 0.65 * (1 - pen * 0.35);
      this.helmet = Math.max(0, this.helmet - absorbed * 0.9);
      this.hp -= Math.max(2, dmg - absorbed);
      this.audio.playHit(true);
    } else if (this.armor > 0) {
      const absorbed = dmg * this.armorReduction * (1 - pen * 0.45);
      const hpDmg = Math.max(2, dmg - absorbed);
      this.armor = Math.max(0, this.armor - absorbed * 1.1);
      this.hp -= hpDmg;
      this.audio.playHit(true);
    } else {
      this.hp -= dmg;
      this.audio.playHit(false);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.handleKia();
    }
  }

  private updateGrenades3D(dt: number): void {
    for (let i = this.nades.length - 1; i >= 0; i--) {
      const g = this.nades[i];
      g.fuse -= dt;
      g.vy -= 18 * dt;

      const nx = g.x + g.vx * dt;
      const ny = g.y + g.vy * dt;
      const nz = g.z + g.vz * dt;
      let hitSolid = false;

      if (this.collidesWall3D(nx, g.z, 0.2)) {
        g.vx = -g.vx * 0.45;
        hitSolid = true;
      } else g.x = nx;

      if (this.collidesWall3D(g.x, nz, 0.2)) {
        g.vz = -g.vz * 0.45;
        hitSolid = true;
      } else g.z = nz;

      if (ny <= 0.14) {
        g.y = 0.14;
        g.vy = -g.vy * 0.4;
        g.vx *= 0.72;
        g.vz *= 0.72;
        hitSolid = true;
      } else g.y = ny;

      g.mesh.position.set(g.x, g.y, g.z);

      if (g.fuse <= 0 || (g.impactExplode && hitSolid)) {
        this.scene.remove(g.mesh);
        this.nades.splice(i, 1);
        this.detonate3D(g.x, g.y, g.z);
      }
    }
  }

  private detonate3D(x: number, y: number, z: number): void {
    this.audio.playGrenadeBoom();
    this.spawnImpactPop(new THREE.Vector3(x, Math.max(0.6, y), z), '#fb923c', 6.5);
    const blastR = 9.5;
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      const d = Math.hypot(e.x - x, e.z - z);
      if (d <= blastR) {
        const dmg = 175 * (1 - (d / blastR) * 0.55);
        e.alerted = true;
        e.hitFlash = 0.2;
        this.applyDamageToEnemy(e, dmg, 0.75, false);
        if (e.hp <= 0) this.onEnemyKilled3D(e, j, `${this.operator.name} (手雷)`, false);
      }
    }
  }

  private spawnTracer3D(start: THREE.Vector3, end: THREE.Vector3, color: string): void {
    const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 });
    const line = new THREE.Line(geom, mat);
    this.scene.add(line);
    this.tracers.push({ mesh: line, life: 0.075, maxLife: 0.075 });
  }

  private spawnImpactPop(pos: THREE.Vector3, color: string, maxScale: number): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 12, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
    );
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.blasts.push({ mesh, life: 0.28, maxLife: 0.28, maxScale });
  }

  private updateFx3D(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        this.tracers.splice(i, 1);
      } else (t.mesh.material as THREE.LineBasicMaterial).opacity = t.life / t.maxLife;
    }

    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.blasts.splice(i, 1);
      } else {
        const prog = 1 - b.life / b.maxLife;
        const sc = 0.4 + prog * b.maxScale;
        b.mesh.scale.set(sc, sc, sc);
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
      }
    }

    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.smokes.splice(i, 1);
      } else (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.32, (s.life / s.maxLife) * 0.4);
    }
  }

  private updateExtraction3D(dt: number): void {
    let inside = null;
    for (const ex of this.map.extracts) {
      const exX = to3DX(ex.x);
      const exZ = to3DZ(ex.y);
      const exR = ex.r * WORLD_SCALE;
      if (Math.hypot(this.px - exX, this.pz - exZ) <= exR) {
        inside = ex;
        break;
      }
    }

    if (inside) {
      this.activeExtractName = inside.name;
      if (this.extractTimer <= 0) {
        this.extractTimer = 5.0;
        this.lastExtractWhole = 6;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.px, e.z - this.pz) < 38) e.alerted = true;
        }
      } else {
        this.extractTimer -= dt;
        const whole = Math.ceil(this.extractTimer);
        if (whole < this.lastExtractWhole && whole > 0) {
          this.lastExtractWhole = whole;
          this.audio.playExtractTick();
        }
        if (this.extractTimer <= 0) this.handleExtracted();
      }
    } else {
      this.extractTimer = 0;
      this.activeExtractName = '';
    }
  }

  private handleExtracted(): void {
    this.releaseLockForUi();
    this.state = 'extracted';
    this.inventoryMode = 'none';
    this.activeLootBox = null;
    this.freeLookMode = false;
    const totalVal = this.getBackpackValue();
    const reds = this.backpack.filter((i) => i.item.rarity === 'red').length;
    this.store.recordExtraction(totalVal, reds);
    this.audio.playExtractSuccess();
    this.emitHud();
  }

  private handleKia(): void {
    this.releaseLockForUi();
    this.state = 'kia';
    this.inventoryMode = 'none';
    this.activeLootBox = null;
    this.freeLookMode = false;
    const safeItem = this.getSafeboxItem();
    if (safeItem) this.store.addMoney(safeItem.value);
    this.audio.playGrenadeBoom();
    this.emitHud();
  }

  // ---- 3D Wall Collision & Raycast ----
  private collidesWall3D(x: number, z: number, r: number): boolean {
    const w3 = this.map.width * WORLD_SCALE;
    const d3 = this.map.height * WORLD_SCALE;
    if (x < r + 0.6 || x > w3 - r - 0.6 || z < r + 0.6 || z > d3 - r - 0.6) return true;

    for (const w of this.map.walls) {
      const minX = w.x * WORLD_SCALE;
      const maxX = (w.x + w.w) * WORLD_SCALE;
      const minZ = w.y * WORLD_SCALE;
      const maxZ = (w.y + w.h) * WORLD_SCALE;
      const nearX = Math.max(minX, Math.min(x, maxX));
      const nearZ = Math.max(minZ, Math.min(z, maxZ));
      const dx = x - nearX;
      const dz = z - nearZ;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  private move3DCircle(
    prevX: number,
    prevZ: number,
    nx: number,
    nz: number,
    r: number,
    apply: (x: number, z: number) => void
  ): void {
    if (!this.collidesWall3D(nx, nz, r)) {
      apply(nx, nz);
      return;
    }
    if (!this.collidesWall3D(nx, prevZ, r)) apply(nx, prevZ);
    else if (!this.collidesWall3D(prevX, nz, r)) apply(prevX, nz);
  }

  private raycastWallDist3D(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number
  ): number {
    const step = 0.45;
    for (let t = step; t < maxDist; t += step) {
      const px = ox + dx * t;
      const py = oy + dy * t;
      const pz = oz + dz * t;
      if (py <= 0.02) return t;
      if (py <= 5.2 && this.collidesWall3D(px, pz, 0.05)) return t;
    }
    return maxDist;
  }

  // ---- Top-Left Circular Rotating Minimap (authentic Delta Force!) ----
  private drawMinimap(): void {
    const ctx = this.minimapCtx;
    const size = this.minimapCanvas.width;
    const r = size / 2;
    const scale = 2.0; // pixels per meter around player

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Base radar fill
    ctx.fillStyle = 'rgba(20, 27, 25, 0.88)';
    ctx.fillRect(0, 0, size, size);

    ctx.translate(r, r);
    // Rotate map so "up" is always the player's forward look direction
    ctx.rotate(this.yaw);

    // Subtle range grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();

    // Buildings & containers
    ctx.fillStyle = 'rgba(180, 195, 190, 0.48)';
    for (const w of this.map.walls) {
      const wx = (w.x * WORLD_SCALE - this.px) * scale;
      const wz = (w.y * WORLD_SCALE - this.pz) * scale;
      ctx.fillRect(wx, wz, w.w * WORLD_SCALE * scale, w.h * WORLD_SCALE * scale);
    }

    // Extraction points (green rings)
    for (const ex of this.map.extracts) {
      const exX = (to3DX(ex.x) - this.px) * scale;
      const exZ = (to3DZ(ex.y) - this.pz) * scale;
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(exX, exZ, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Loot boxes (gold safe / orange deathbox / cyan weapon)
    for (const b of this.boxes) {
      if (b.searched) continue;
      const bx = (b.x3 - this.px) * scale;
      const bz = (b.z3 - this.pz) * scale;
      ctx.fillStyle = b.kind === 'safe' ? '#facc15' : b.kind === 'deathbox' ? '#fb923c' : '#38bdf8';
      ctx.fillRect(bx - 2.5, bz - 2.5, 5, 5);
    }

    // Friendly squadmates (bright green)
    for (const a of this.allies) {
      if (a.hp <= 0) continue;
      const ax = (a.x - this.px) * scale;
      const az = (a.z - this.pz) * scale;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(ax, az, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    for (const e of this.enemies) {
      if (this.reconTimer <= 0 && !e.isBoss && !e.alerted && Math.hypot(e.x - this.px, e.z - this.pz) > 26) continue;
      const ex = (e.x - this.px) * scale;
      const ez = (e.z - this.pz) * scale;
      ctx.fillStyle = e.isBoss ? '#facc15' : '#ff2a55';
      ctx.beginPath();
      ctx.arc(ex, ez, e.isBoss ? 4.2 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Fixed Player Directional Chevron at center pointing UP
    ctx.save();
    ctx.translate(r, r);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private projectSquadMarkers(): SquadMemberHud[] {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const v = new THREE.Vector3();

    return this.allies.map((a) => {
      v.set(a.x, 2.38, a.z).project(this.camera);
      const visible = v.z < 1 && v.x > -1.05 && v.x < 1.05 && v.y > -1.05 && v.y < 1.05;
      return {
        slot: a.slot ?? 2,
        name: a.name,
        icon: a.icon ?? '🪖',
        hp: Math.ceil(a.hp),
        maxHp: a.maxHp,
        alive: a.hp > 0,
        dist: Math.round(Math.hypot(a.x - this.px, a.z - this.pz)),
        screenX: (v.x * 0.5 + 0.5) * w,
        screenY: (-v.y * 0.5 + 0.5) * h,
        visible,
      };
    });
  }

  private emitHud(): void {
    const nearBox = this.findNearestBox();
    let skillActiveText: string | null = null;
    if (this.exoTimer > 0) skillActiveText = `⚡ 机动加速 ${this.exoTimer.toFixed(1)}s`;
    else if (this.reconTimer > 0) skillActiveText = `🏹 透视侦察 ${this.reconTimer.toFixed(1)}s`;
    else if (this.healOverTime > 0) skillActiveText = `💉 激素回血中...`;

    const headingDeg = (((-this.yaw * 180) / Math.PI) % 360 + 360) % 360;
    const makeSlotInfo = (idx: 0 | 1) => {
      const w = this.weaponSlots[idx];
      return {
        id: w.id,
        shortName: w.shortName,
        name: w.name,
        ammo: this.slotAmmo[idx],
        magSize: w.magSize,
        reserve: this.slotReserve[idx],
        caliber: w.caliber,
        ammoTier: w.ammoTier,
        ammoTierColor: w.ammoTierColor,
        scopeZoom: w.scopeZoom,
      };
    };

    this.onHud({
      state: this.state,
      pointerLocked: this.isActiveControl(),
      inventoryMode: this.inventoryMode,
      fps: this.fpsDisplay,
      headingDeg,
      money: this.store.get().money,
      mapName: this.map.name,
      zoneName: this.getCurrentZoneName(),
      operatorName: this.operator.name,
      operatorIcon: this.operator.icon,
      skillName: this.operator.skillName,
      skillCooldown: this.skillCd,
      skillMaxCooldown: this.operator.skillCooldown,
      skillActiveText,
      activeSlot: this.activeSlot,
      slots: [makeSlotInfo(0), makeSlotInfo(1)],
      weaponName: this.weapon.shortName,
      ammo: this.ammo,
      magSize: this.weapon.magSize,
      reserveAmmo: this.reserveAmmo,
      caliber: this.weapon.caliber,
      ammoTier: this.weapon.ammoTier,
      ammoTierColor: this.weapon.ammoTierColor,
      scopeZoom: this.weapon.scopeZoom,
      reloading: this.reloadTimer > 0,
      reloadProgress: this.reloadTimer > 0 ? 1 - this.reloadTimer / this.weapon.reloadTime : 0,
      isAds: this.isAds,
      adsMode: this.store.get().adsMode,
      sniperScopeActive: this.sniperScopeActive,
      sniperZoomLabel: this.weapon.scopeZoom,
      breathHolding: this.sniperScopeActive && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')),
      leanAmount: this.leanAmount,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      armor: Math.ceil(this.armor),
      maxArmor: this.maxArmor,
      helmet: Math.ceil(this.helmet),
      maxHelmet: this.maxHelmet,
      helmetName: this.helmetName,
      armorName: this.armorName,
      stamina: Math.round(this.stamina),
      medkits: this.medkits,
      plates: this.plates,
      grenades: this.grenades,
      kills: this.kills,
      totalWeight: this.getTotalWeight(),
      backpack: [...this.backpack],
      backpackValue: this.getBackpackValue(),
      safeboxCellsUsed: this.getSafeboxCellsUsed(),
      safeboxCellsMax: SAFEBOX_MAX_CELLS,
      safeboxItem: this.getSafeboxItem(),
      activeLootLabel: this.activeLootBox ? this.activeLootBox.label : '',
      activeLootItems: this.activeLootBox?.items ? [...this.activeLootBox.items] : [],
      extractRemaining: this.extractTimer > 0 ? this.extractTimer : null,
      extractZoneName: this.activeExtractName,
      interactPrompt: nearBox && this.inventoryMode === 'none' ? `按 [F] 打开搜索：${nearBox.label}` : null,
      activeAction: this.activeAction ? { ...this.activeAction } : null,
      squad: this.projectSquadMarkers(),
      killFeed: [...this.killFeed],
      hitMarker: this.hitMarker,
      redAlertItem: this.redAlertItem,
      toastMessage: this.toastMessage,
      damageFlash: this.damageFlash,
      muted: this.audio.isMuted(),
      raidTimeLeft: Math.ceil(this.raidTimeLeft),
    });
  }
}
