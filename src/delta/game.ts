import * as THREE from 'three';
import { TacticalAudio } from './audio';
import {
  DeltaStore,
  getArmorDef,
  getMapDef,
  getOperatorDef,
  getWeaponDef,
  LootBoxSpec,
  LootItemDef,
  MapDef,
  OperatorDef,
  RARITY_STYLE,
  rollLootItem,
  WeaponDef,
} from './data';
import {
  buildMap3D,
  createLootBoxMesh,
  createSoldierMesh,
  createViewmodel,
  to3DX,
  to3DZ,
  WORLD_SCALE,
} from './scene3d';

export type DeltaState = 'lobby' | 'playing' | 'extracted' | 'kia';

interface LiveLootBox extends LootBoxSpec {
  id: number;
  x3: number;
  z3: number;
  searched: boolean;
  guaranteedHigh?: boolean;
  mesh: THREE.Group;
}

interface Soldier3D {
  id: number;
  x: number; // 3D meters
  z: number; // 3D meters
  yaw: number;
  radius: number; // 3D meters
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
  root: THREE.Group;
  muzzle: THREE.Mesh;
  scanRing: THREE.Mesh;
  hitMats: THREE.MeshStandardMaterial[];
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
  money: number;
  mapName: string;
  operatorName: string;
  operatorIcon: string;
  skillName: string;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillActiveText: string | null;
  weaponName: string;
  ammo: number;
  magSize: number;
  reloading: boolean;
  reloadProgress: number;
  isAds: boolean;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  medkits: number;
  plates: number;
  grenades: number;
  kills: number;
  backpack: LootItemDef[];
  backpackValue: number;
  safeboxItem: LootItemDef | null;
  extractRemaining: number | null;
  extractZoneName: string;
  interactPrompt: string | null;
  searchProgress: number | null;
  searchingLabel: string;
  hitMarker: 'none' | 'normal' | 'headshot' | 'kill';
  redAlertItem: LootItemDef | null;
  toastMessage: { text: string; color: string } | null;
  damageFlash: number;
  muted: boolean;
  raidTimeLeft: number;
}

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
  private map: MapDef;
  private weapon: WeaponDef;
  private operator: OperatorDef;

  private lastTs = 0;
  private time = 0;
  private raidTimeLeft = 480;

  // Player 3D physics (meters)
  private px = 12;
  private py = 0; // feet height
  private pz = 64;
  private vy = 0;
  private yaw = 0; // 0 looks toward -Z
  private pitch = 0;
  private hp = 100;
  private maxHp = 100;
  private armor = 55;
  private maxArmor = 55;
  private armorReduction = 0.45;
  private stamina = 100;
  private ammo = 30;
  private fireCd = 0;
  private reloadTimer = 0;
  private medkits = 3;
  private plates = 2;
  private grenades = 3;
  private kills = 0;
  private backpack: LootItemDef[] = [];

  // Operator skills & tactical states
  private skillCd = 0;
  private exoTimer = 0; // D-Wolf speed boost
  private slideTimer = 0; // D-Wolf tactical slide
  private slideDirX = 0;
  private slideDirZ = 0;
  private healOverTime = 0; // Stinger hormone heal
  private reconTimer = 0; // Luna wallhack recon pulse!

  // Viewmodel animation
  private viewmodelGroup: THREE.Group | null = null;
  private viewmodelMuzzle: THREE.Mesh | null = null;
  private muzzleLight: THREE.PointLight;
  private recoilKick = 0;
  private muzzleTimer = 0;
  private isAds = false;
  private adsBlend = 0;
  private walkBobPhase = 0;

  // Juice / feedback
  private searchingBox: LiveLootBox | null = null;
  private searchProgress = 0;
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
  private boxes: LiveLootBox[] = [];
  private enemies: Soldier3D[] = [];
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
    this.weapon = getWeaponDef(save.equippedWeapon);
    this.operator = getOperatorDef(save.selectedOperator);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1.5));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.08, 180);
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

  public resize(): void {
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private isActiveControl(): boolean {
    return this.pointerLocked || this.freeLookMode;
  }

  private enableFreeLookFallback(): void {
    if (this.state !== 'playing' || this.pointerLocked) return;
    this.freeLookMode = true;
    this.showToast('🎯 已启用自由视角模式（移动鼠标瞄准 · 左键开火 · ESC暂停）', '#34d399');
    this.emitHud();
  }

  public requestLock(): void {
    if (this.state !== 'playing') return;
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
  }

  private rebuildWorldPreview(): void {
    this.clearSceneWorld();
    const built = buildMap3D(this.scene, this.map);
    this.extractMarkers = built.extractMarkers;
    // Nice lobby flyover camera angle over Zero Dam / Space City
    const cx = (this.map.width * WORLD_SCALE) / 2;
    const cz = (this.map.height * WORLD_SCALE) / 2;
    this.camera.position.set(cx - 18, 22, cz + 26);
    this.camera.lookAt(cx, 2, cz);
  }

  private clearSceneWorld(): void {
    // Keep only camera inside scene
    for (let i = this.scene.children.length - 1; i >= 0; i--) {
      const obj = this.scene.children[i];
      if (obj !== this.camera) {
        this.scene.remove(obj);
      }
    }
    if (this.viewmodelGroup) {
      this.camera.remove(this.viewmodelGroup);
      this.viewmodelGroup = null;
      this.viewmodelMuzzle = null;
    }
    this.boxes = [];
    this.enemies = [];
    this.tracers = [];
    this.nades = [];
    this.blasts = [];
    this.smokes = [];
    this.extractMarkers = [];
  }

  private bindInput(): void {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (this.pointerLocked) {
        this.freeLookMode = false;
      } else {
        this.mouseDown = false;
        this.isAds = false;
      }
      this.emitHud();
    });

    document.addEventListener('pointerlockerror', () => {
      this.enableFreeLookFallback();
    });

    window.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing' || !this.isActiveControl()) return;
      const sens = this.isAds ? 0.0014 : 0.0023;
      this.yaw -= e.movementX * sens;
      this.pitch = Math.max(-1.22, Math.min(1.22, this.pitch - e.movementY * sens));
    });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.state !== 'playing') return;

      if (e.code === 'Escape' && this.freeLookMode) {
        this.freeLookMode = false;
        this.mouseDown = false;
        this.isAds = false;
        this.emitHud();
        return;
      }

      if (e.code === 'KeyM') {
        this.audio.toggleMute();
        this.emitHud();
        return;
      }

      if (!this.isActiveControl()) return;

      if (e.code === 'KeyR') this.startReload();
      else if (e.code === 'KeyF' || e.code === 'KeyE') this.tryStartSearch();
      else if (e.code === 'KeyQ') this.triggerOperatorSkill();
      else if (e.code === 'KeyG' || e.code === 'Digit3') this.throwGrenade();
      else if (e.code === 'KeyH' || e.code === 'Digit4') this.useMedkit();
      else if (e.code === 'KeyV' || e.code === 'Digit5') this.useArmorPlate();
      else if (e.code === 'KeyC') this.trySlide();
      else if (e.code === 'Space' && this.py <= 0.02) {
        this.vy = 6.2;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing') return;
      this.audio.unlock();
      if (!this.isActiveControl()) {
        this.requestLock();
        return;
      }
      if (e.button === 0) this.mouseDown = true;
      else if (e.button === 2) this.isAds = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
      else if (e.button === 2) this.isAds = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  public startRaid(): void {
    this.audio.unlock();
    const save = this.store.get();
    this.map = getMapDef(save.selectedMap);
    this.weapon = getWeaponDef(save.equippedWeapon);
    this.operator = getOperatorDef(save.selectedOperator);
    const armorDef = getArmorDef(save.equippedArmor);

    this.clearSceneWorld();
    const built = buildMap3D(this.scene, this.map);
    this.extractMarkers = built.extractMarkers;

    // Attach 3D First-Person Weapon Viewmodel to Camera!
    const vm = createViewmodel(this.weapon.id);
    this.viewmodelGroup = vm.group;
    this.viewmodelMuzzle = vm.muzzleFlash;
    this.viewmodelGroup.position.set(0.24, -0.22, -0.46);
    this.camera.add(this.viewmodelGroup);

    this.state = 'playing';
    this.freeLookMode = false;
    this.raidTimeLeft = 480;
    this.px = to3DX(this.map.playerSpawn.x);
    this.py = 0;
    this.pz = to3DZ(this.map.playerSpawn.y);
    this.vy = 0;
    this.yaw = -Math.PI * 0.22; // face toward center Admin Building!
    this.pitch = 0;

    this.hp = 100;
    this.maxHp = 100;
    this.armor = armorDef.maxArmor;
    this.maxArmor = armorDef.maxArmor;
    this.armorReduction = armorDef.damageReduction;
    this.stamina = 100;
    this.ammo = this.weapon.magSize;
    this.fireCd = 0;
    this.reloadTimer = 0;
    this.recoilKick = 0;
    this.muzzleTimer = 0;
    this.isAds = false;
    this.adsBlend = 0;
    this.medkits = 3;
    this.plates = 2;
    this.grenades = 3;
    this.kills = 0;
    this.backpack = [];

    this.skillCd = 0;
    this.exoTimer = 0;
    this.slideTimer = 0;
    this.healOverTime = 0;
    this.reconTimer = 0;

    this.searchingBox = null;
    this.searchProgress = 0;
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

    // Spawn 3D Boss (赛伊德 / 德穆兰)
    this.spawnSoldier3D(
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
    while (placed < this.map.enemyCount && attempts < 240) {
      attempts++;
      const ex2d = 140 + Math.random() * (this.map.width - 280);
      const ey2d = 140 + Math.random() * (this.map.height - 280);
      const ex = to3DX(ex2d);
      const ez = to3DZ(ey2d);
      if (Math.hypot(ex - this.px, ez - this.pz) < 24) continue;
      if (this.collidesWall3D(ex, ez, 1.1)) continue;
      const tough = this.map.id === 'space' || placed % 3 === 0;
      this.spawnSoldier3D(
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
    this.showToast(`🎯 已部署【${this.map.name}】· 干员：${this.operator.name}`, '#34d399');
    this.emitHud();
    this.requestLock();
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
      mesh,
    });
  }

  private spawnSoldier3D(
    x: number,
    z: number,
    isBoss: boolean,
    tough: boolean,
    name: string,
    hp: number,
    armor: number
  ): void {
    const built = createSoldierMesh(isBoss, tough);
    built.root.position.set(x, 0, z);
    this.scene.add(built.root);
    this.enemies.push({
      id: this.nextId++,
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
      root: built.root,
      muzzle: built.muzzle,
      scanRing: built.scanRing,
      hitMats: built.hitMats,
    });
  }

  public returnToLobby(): void {
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
    this.state = 'lobby';
    this.freeLookMode = false;
    this.mouseDown = false;
    this.isAds = false;
    const save = this.store.get();
    this.map = getMapDef(save.selectedMap);
    this.rebuildWorldPreview();
    this.emitHud();
  }

  public getSafeboxItem(): LootItemDef | null {
    if (this.backpack.length === 0) return null;
    return this.backpack.reduce((best, cur) => (cur.value > best.value ? cur : best), this.backpack[0]);
  }

  public getBackpackValue(): number {
    return this.backpack.reduce((sum, item) => sum + item.value, 0);
  }

  private showToast(text: string, color: string): void {
    this.toastMessage = { text, color };
    this.toastTimer = 2.6;
  }

  public useMedkit(): void {
    if (this.state !== 'playing' || this.medkits <= 0 || this.hp >= this.maxHp) return;
    this.medkits -= 1;
    this.hp = Math.min(this.maxHp, this.hp + 60);
    this.audio.playSkill('heal');
    this.showToast('💉 医疗包生效 +60 HP', '#4ade80');
    this.emitHud();
  }

  public useArmorPlate(): void {
    if (this.state !== 'playing' || this.plates <= 0 || this.armor >= this.maxArmor) return;
    this.plates -= 1;
    this.armor = Math.min(this.maxArmor, this.armor + 70);
    this.audio.playReload();
    this.showToast('🛡️ 陶瓷插板修甲 +70', '#38bdf8');
    this.emitHud();
  }

  public startReload(): void {
    if (this.reloadTimer > 0 || this.ammo >= this.weapon.magSize) return;
    this.reloadTimer = this.weapon.reloadTime;
    this.audio.playReload();
    this.showToast('🔄 战术换弹中...', '#94a3b8');
  }

  private trySlide(): void {
    if (this.operator.id !== 'dwolf' || this.slideTimer > 0 || this.py > 0.05) return;
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    this.slideTimer = 0.55;
    this.slideDirX = fwdX;
    this.slideDirZ = fwdZ;
    this.audio.playSkill('boost');
    this.showToast('🐺 红狼战术滑铲！', '#f87171');
  }

  public triggerOperatorSkill(): void {
    if (this.state !== 'playing' || this.skillCd > 0) return;
    this.skillCd = this.operator.skillCooldown;

    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation).normalize();

    if (this.operator.id === 'dwolf') {
      // D-Wolf: Exoskeleton overdrive + High-Explosive Hand Cannon!
      this.exoTimer = 6.5;
      this.audio.playSkill('boost');
      this.spawnProjectileGrenade(dir, 26, true);
      this.showToast('🐺 动力外骨骼已启动 + 三联手炮发射！', '#f87171');
    } else if (this.operator.id === 'vyron') {
      // Vyron: Kinetic Jetpack Dash + Leap!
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
      // Stinger: Hormone Gun HoT + Healing Green Smoke Cloud!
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
      // Luna: Recon Pulse Arrow (10s Wallhack!)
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

  public tryStartSearch(): void {
    if (this.searchingBox) return;
    const box = this.findNearestUnsearchedBox();
    if (!box) return;
    this.searchingBox = box;
    this.searchProgress = 0;
  }

  private findNearestUnsearchedBox(): LiveLootBox | null {
    let best: LiveLootBox | null = null;
    let bestD = 3.2; // 3.2 meters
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

  private completeSearch(box: LiveLootBox): void {
    box.searched = true;
    this.searchingBox = null;
    this.searchProgress = 0;

    // Hide floating beacon on searched 3D container
    const beacon = box.mesh.getObjectByName('beacon');
    if (beacon) beacon.visible = false;

    if (box.kind === 'med') {
      this.medkits += 1;
      this.plates += 1;
      this.showToast('💉 医疗箱：医疗包 +1 · 护甲板 +1', '#4ade80');
    } else if (box.kind === 'weapon') {
      this.grenades += 1;
    }

    const itemCount = box.kind === 'safe' || box.guaranteedHigh ? 2 : 1;
    let bestRank = 0;
    const ranks = { common: 1, blue: 2, purple: 3, gold: 4, red: 5 };
    let lastItem: LootItemDef | null = null;

    for (let i = 0; i < itemCount; i++) {
      const item = rollLootItem(box.kind, this.map.lootTierBonus, Boolean(box.guaranteedHigh));
      this.backpack.push(item);
      lastItem = item;
      if (ranks[item.rarity] > bestRank) bestRank = ranks[item.rarity];

      if (item.rarity === 'red') {
        this.redFlashTimer = 3.2;
        this.redAlertItem = item;
      }
    }

    const revealRarity =
      bestRank >= 5 ? 'red' : bestRank === 4 ? 'gold' : bestRank === 3 ? 'purple' : 'blue';
    this.audio.playLootReveal(revealRarity);

    if (lastItem) {
      const st = RARITY_STYLE[lastItem.rarity];
      this.showToast(`搜到 ${lastItem.icon} ${lastItem.name} (¥${lastItem.value.toLocaleString()})`, st.color);
    }
    this.emitHud();
  }

  private getEyeHeight(): number {
    return this.py + (this.slideTimer > 0 ? 0.92 : 1.68);
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.033, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.time += dt;

    if (this.state === 'playing') {
      if (this.isActiveControl()) {
        this.update(dt);
      }
    } else {
      // Smooth cinematic orbit in lobby
      const cx = (this.map.width * WORLD_SCALE) / 2;
      const cz = (this.map.height * WORLD_SCALE) / 2;
      this.camera.position.set(cx + Math.cos(this.time * 0.14) * 32, 22, cz + Math.sin(this.time * 0.14) * 32);
      this.camera.lookAt(cx, 2, cz);
    }

    // Animate glowing beacons & green smoke pillars
    for (const b of this.boxes) {
      if (b.searched) continue;
      const beacon = b.mesh.getObjectByName('beacon');
      if (beacon) {
        beacon.rotation.y = this.time * 2.4;
        beacon.position.y = (b.kind === 'safe' ? 1.55 : 1.15) + Math.sin(this.time * 3.5 + b.id) * 0.12;
      }
    }
    for (const ex of this.extractMarkers) {
      ex.rotation.y = this.time * 0.6;
    }

    this.renderer.render(this.scene, this.camera);
    if (this.state === 'playing') {
      this.drawMinimap();
    }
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

    // Stinger HoT healing
    if (this.healOverTime > 0) {
      this.healOverTime = Math.max(0, this.healOverTime - dt);
      this.hp = Math.min(this.maxHp, this.hp + 30 * dt);
    }

    // 1. First-Person Movement & Vertical Gravity
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let moveX = 0;
    let moveZ = 0;
    if (this.slideTimer > 0) {
      moveX = this.slideDirX;
      moveZ = this.slideDirZ;
    } else if (this.isActiveControl()) {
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
    const sprinting =
      !this.isAds &&
      this.slideTimer <= 0 &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      moving &&
      this.stamina > 5;

    if (sprinting) this.stamina = Math.max(0, this.stamina - 28 * dt);
    else this.stamina = Math.min(100, this.stamina + 24 * dt);

    let speed = this.isAds ? 4.8 : sprinting ? 10.6 : 7.4;
    if (this.exoTimer > 0) speed *= 1.38;
    if (this.slideTimer > 0) speed = 13.8;

    if (moving) {
      const len = Math.hypot(moveX, moveZ);
      const nx = this.px + (moveX / len) * speed * dt;
      const nz = this.pz + (moveZ / len) * speed * dt;
      this.move3DCircle(this.px, this.pz, nx, nz, 0.55, (x, z) => {
        this.px = x;
        this.pz = z;
      });
      this.walkBobPhase += dt * (sprinting ? 14 : 9.5);
    }

    // Jump & gravity
    if (this.py > 0 || this.vy !== 0) {
      this.vy -= 19.5 * dt;
      this.py += this.vy * dt;
      if (this.py <= 0) {
        this.py = 0;
        this.vy = 0;
      }
    }

    // Update FPS camera position, head bob & ADS FOV zoom!
    const bobY = moving && this.py <= 0.02 && this.slideTimer <= 0 ? Math.sin(this.walkBobPhase) * (this.isAds ? 0.015 : 0.055) : 0;
    this.camera.position.set(this.px, this.getEyeHeight() + bobY, this.pz);
    this.camera.rotation.set(this.pitch + this.recoilKick * 0.045, this.yaw, 0, 'YXZ');

    const targetFov = this.isAds ? 50 : this.exoTimer > 0 ? 84 : sprinting ? 80 : 75;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
    this.camera.updateProjectionMatrix();

    // Update 3D Weapon Viewmodel (ADS lerp, recoil kick, reload tilt)
    this.adsBlend += ((this.isAds ? 1 : 0) - this.adsBlend) * Math.min(1, dt * 14);
    this.recoilKick = Math.max(0, this.recoilKick - dt * 11);
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) {
        if (this.viewmodelMuzzle) this.viewmodelMuzzle.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    if (this.viewmodelGroup) {
      const hipX = 0.24;
      const hipY = -0.22;
      const hipZ = -0.46;
      const adsX = 0.0;
      const adsY = -0.095;
      const adsZ = -0.34;
      const bx = hipX + (adsX - hipX) * this.adsBlend;
      const by = hipY + (adsY - hipY) * this.adsBlend;
      const bz = hipZ + (adsZ - hipZ) * this.adsBlend + this.recoilKick * 0.065;

      const swayX = Math.cos(this.walkBobPhase * 0.5) * 0.012 * (1 - this.adsBlend * 0.8);
      const reloadTilt = this.reloadTimer > 0 ? Math.sin((this.reloadTimer / this.weapon.reloadTime) * Math.PI) * 0.7 : 0;
      this.viewmodelGroup.position.set(bx + swayX, by - reloadTilt * 0.14, bz);
      this.viewmodelGroup.rotation.set(this.recoilKick * 0.12 - reloadTilt * 0.6, 0, reloadTilt * 0.35);
    }

    // 2. Search progress
    if (this.searchingBox) {
      const d = Math.hypot(this.searchingBox.x3 - this.px, this.searchingBox.z3 - this.pz);
      if (d > 3.6) {
        this.searchingBox = null;
        this.searchProgress = 0;
      } else {
        this.searchProgress += dt / 0.72;
        if (this.searchProgress >= 1) {
          this.completeSearch(this.searchingBox);
        }
      }
    }

    // 3. Reload & Shooting
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.ammo = this.weapon.magSize;
        this.reloadTimer = 0;
      }
    }

    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.mouseDown && this.isActiveControl() && this.reloadTimer <= 0 && this.fireCd <= 0) {
      if (this.ammo > 0) this.firePlayerShot3D();
      else this.startReload();
    }

    // 4. World updates
    this.updateEnemies3D(dt);
    this.updateGrenades3D(dt);
    this.updateFx3D(dt);
    this.updateExtraction3D(dt);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.06) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private firePlayerShot3D(): void {
    this.ammo -= 1;
    this.fireCd = this.weapon.fireInterval;
    this.recoilKick = Math.min(1.5, this.recoilKick + (this.isAds ? 0.42 : 0.68));
    this.muzzleTimer = 0.05;
    if (this.viewmodelMuzzle) {
      this.viewmodelMuzzle.visible = true;
      this.viewmodelMuzzle.rotation.z = Math.random() * Math.PI;
    }
    this.muzzleLight.intensity = 2.6;
    this.audio.playGunshot(this.weapon.id);

    // Raycast shot from camera center + slight spread (tightened when ADS!)
    const spread = this.weapon.spread * (this.isAds ? 0.25 : 0.75);
    const dir = new THREE.Vector3(
      (Math.random() - 0.5) * spread,
      (Math.random() - 0.5) * spread,
      -1
    )
      .applyEuler(this.camera.rotation)
      .normalize();

    const origin = this.camera.position.clone();
    const maxRange = 90;
    const wallDist = this.raycastWallDist3D(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, maxRange);

    // Check closest enemy hit along ray (Body + 2.2x Headshot!)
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

      // Headshot box check (y around 1.45*s .. 1.92*s)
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
    // Spawn visible tracer beam from weapon muzzle to impact point
    const muzzleWorld = new THREE.Vector3(this.isAds ? 0 : 0.16, -0.1, -0.75).applyMatrix4(this.camera.matrixWorld);
    this.spawnTracer3D(muzzleWorld, endPt, this.weapon.color);

    if (bestEnemyIdx >= 0) {
      const e = this.enemies[bestEnemyIdx];
      e.alerted = true;
      e.hitFlash = 0.09;
      const dmg = this.weapon.damage * (isHeadshot ? 2.2 : 1.0);
      this.applyDamageToEnemy(e, dmg, this.weapon.penetration, isHeadshot);
      if (e.hp <= 0) {
        this.onEnemyKilled3D(e, bestEnemyIdx);
        this.hitMarker = 'kill';
      } else {
        this.hitMarker = isHeadshot ? 'headshot' : 'normal';
      }
      this.hitMarkerTimer = 0.22;
      if (isHeadshot) {
        this.showToast(`🎯 精准爆头 HEADSHOT! (-${Math.round(dmg)})`, '#fde047');
      }
    } else if (bestDist < maxRange) {
      // Spark impact sphere on wall
      this.spawnImpactPop(endPt, '#fde047', 0.25);
    }

    // Alert enemies within 32m of gunfire
    for (const e of this.enemies) {
      if (Math.hypot(e.x - this.px, e.z - this.pz) < 32) e.alerted = true;
    }

    if (this.ammo === 0) this.startReload();
  }

  private applyDamageToEnemy(e: Soldier3D, dmg: number, pen: number, headshot: boolean): void {
    if (e.armor > 0) {
      const absorbed = dmg * (1 - pen * 0.72);
      const hpDmg = dmg - absorbed * 0.62;
      e.armor = Math.max(0, e.armor - absorbed);
      e.hp -= hpDmg;
      this.audio.playHit(true, headshot);
    } else {
      e.hp -= dmg;
      this.audio.playHit(false, headshot);
    }
  }

  private onEnemyKilled3D(e: Soldier3D, idx: number): void {
    this.scene.remove(e.root);
    this.enemies.splice(idx, 1);
    this.kills += 1;
    this.spawnImpactPop(new THREE.Vector3(e.x, 1.1, e.z), e.isBoss ? '#facc15' : '#ef4444', e.isBoss ? 2.2 : 0.9);

    // Drop a lootable 3D tactical crate right at enemy position!
    this.spawnLootBox3D(
      {
        x: e.x / WORLD_SCALE,
        y: e.z / WORLD_SCALE,
        kind: e.isBoss ? 'safe' : 'crate',
        label: e.isBoss ? `${e.name}的首领机密箱` : '敌兵战利品盒',
      },
      e.isBoss
    );

    this.showToast(
      e.isBoss ? `🏆 击毙首领【${e.name}】！快搜首领金色机密箱！` : `✓ 淘汰 ${e.name}`,
      e.isBoss ? '#facc15' : '#cbd5e1'
    );
    if (e.isBoss) this.audio.playLootReveal('gold');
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
        e.root.position.set(e.x, 0, e.z);

        e.fireCd -= dt;
        if (canSee && e.fireCd <= 0) {
          e.muzzleTimer = 0.06;
          e.muzzle.visible = true;
          this.audio.playGunshot('enemy');

          const start = new THREE.Vector3(e.x, 1.35, e.z);
          const accuracy = e.isBoss ? 0.72 : 0.52;
          const hit = Math.random() < accuracy && this.slideTimer <= 0;
          const end = new THREE.Vector3(
            this.px + (hit ? 0 : (Math.random() - 0.5) * 2.2),
            this.getEyeHeight() - 0.25 + (hit ? 0 : (Math.random() - 0.5) * 1.2),
            this.pz + (hit ? 0 : (Math.random() - 0.5) * 2.2)
          );
          this.spawnTracer3D(start, end, '#ff4d6d');

          if (hit) {
            this.damagePlayer(e.isBoss ? 15 : 10, e.isBoss ? 0.45 : 0.25);
          }

          if (e.isBoss) {
            if (e.burstLeft <= 0) {
              e.burstLeft = 2;
              e.fireCd = 0.16;
            } else {
              e.burstLeft -= 1;
              e.fireCd = e.burstLeft > 0 ? 0.16 : 1.05;
            }
          } else {
            e.fireCd = 0.85 + Math.random() * 0.55;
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
          e.root.position.set(e.x, 0, e.z);
        }
      }
    }
  }

  private damagePlayer(dmg: number, pen: number): void {
    this.damageFlash = 1.0;
    if (this.armor > 0) {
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
      } else {
        g.x = nx;
      }

      if (this.collidesWall3D(g.x, nz, 0.2)) {
        g.vz = -g.vz * 0.45;
        hitSolid = true;
      } else {
        g.z = nz;
      }

      if (ny <= 0.14) {
        g.y = 0.14;
        g.vy = -g.vy * 0.4;
        g.vx *= 0.72;
        g.vz *= 0.72;
        hitSolid = true;
      } else {
        g.y = ny;
      }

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
        if (e.hp <= 0) this.onEnemyKilled3D(e, j);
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
      } else {
        (t.mesh.material as THREE.LineBasicMaterial).opacity = t.life / t.maxLife;
      }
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
      } else {
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.32, (s.life / s.maxLife) * 0.4);
      }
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
        if (this.extractTimer <= 0) {
          this.handleExtracted();
        }
      }
    } else {
      this.extractTimer = 0;
      this.activeExtractName = '';
    }
  }

  private handleExtracted(): void {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.state = 'extracted';
    this.freeLookMode = false;
    this.mouseDown = false;
    this.isAds = false;
    const totalVal = this.getBackpackValue();
    const reds = this.backpack.filter((i) => i.rarity === 'red').length;
    this.store.recordExtraction(totalVal, reds);
    this.audio.playExtractSuccess();
    this.emitHud();
  }

  private handleKia(): void {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.state = 'kia';
    this.freeLookMode = false;
    this.mouseDown = false;
    this.isAds = false;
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
    if (!this.collidesWall3D(nx, prevZ, r)) {
      apply(nx, prevZ);
    } else if (!this.collidesWall3D(prevX, nz, r)) {
      apply(prevX, nz);
    }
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
      if (py <= 4.7 && this.collidesWall3D(px, pz, 0.05)) return t;
    }
    return maxDist;
  }

  // ---- Top-Right 2D Tactical Radar Minimap ----
  private drawMinimap(): void {
    const ctx = this.minimapCtx;
    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;
    const w3 = this.map.width * WORLD_SCALE;
    const d3 = this.map.height * WORLD_SCALE;
    const sx = mw / w3;
    const sy = mh / d3;

    ctx.clearRect(0, 0, mw, mh);
    ctx.fillStyle = 'rgba(4, 12, 14, 0.88)';
    ctx.fillRect(0, 0, mw, mh);

    // Walls
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    for (const w of this.map.walls) {
      ctx.fillRect(
        w.x * WORLD_SCALE * sx,
        w.y * WORLD_SCALE * sy,
        Math.max(2, w.w * WORLD_SCALE * sx),
        Math.max(2, w.h * WORLD_SCALE * sy)
      );
    }

    // Extraction zones (green)
    for (const ex of this.map.extracts) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(to3DX(ex.x) * sx, to3DZ(ex.y) * sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Unsearched Safes (gold) & boxes (cyan)
    for (const b of this.boxes) {
      if (b.searched) continue;
      ctx.fillStyle = b.kind === 'safe' ? '#facc15' : '#38bdf8';
      ctx.fillRect(b.x3 * sx - 2, b.z3 * sy - 2, 4, 4);
    }

    // Enemies (all visible when Luna Recon is active; otherwise boss or nearby alerted)
    for (const e of this.enemies) {
      if (this.reconTimer <= 0 && !e.isBoss && !e.alerted && Math.hypot(e.x - this.px, e.z - this.pz) > 26) {
        continue;
      }
      ctx.fillStyle = e.isBoss ? '#facc15' : '#ff2a55';
      ctx.beginPath();
      ctx.arc(e.x * sx, e.z * sy, e.isBoss ? 4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player + View Cone
    const pmx = this.px * sx;
    const pmy = this.pz * sy;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pmx, pmy);
    ctx.lineTo(pmx + lookX * 13, pmy + lookZ * 13);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pmx, pmy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private emitHud(): void {
    const nearBox = this.findNearestUnsearchedBox();
    let skillActiveText: string | null = null;
    if (this.exoTimer > 0) skillActiveText = `⚡ 机动加速 ${this.exoTimer.toFixed(1)}s`;
    else if (this.reconTimer > 0) skillActiveText = `🏹 透视侦察 ${this.reconTimer.toFixed(1)}s`;
    else if (this.healOverTime > 0) skillActiveText = `💉 激素回血中...`;

    this.onHud({
      state: this.state,
      pointerLocked: this.isActiveControl(),
      money: this.store.get().money,
      mapName: this.map.name,
      operatorName: this.operator.name,
      operatorIcon: this.operator.icon,
      skillName: this.operator.skillName,
      skillCooldown: this.skillCd,
      skillMaxCooldown: this.operator.skillCooldown,
      skillActiveText,
      weaponName: this.weapon.name,
      ammo: this.ammo,
      magSize: this.weapon.magSize,
      reloading: this.reloadTimer > 0,
      reloadProgress: this.reloadTimer > 0 ? 1 - this.reloadTimer / this.weapon.reloadTime : 0,
      isAds: this.isAds,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      armor: Math.ceil(this.armor),
      maxArmor: this.maxArmor,
      stamina: Math.round(this.stamina),
      medkits: this.medkits,
      plates: this.plates,
      grenades: this.grenades,
      kills: this.kills,
      backpack: [...this.backpack],
      backpackValue: this.getBackpackValue(),
      safeboxItem: this.getSafeboxItem(),
      extractRemaining: this.extractTimer > 0 ? this.extractTimer : null,
      extractZoneName: this.activeExtractName,
      interactPrompt: nearBox && !this.searchingBox ? `按 [F] 搜索：${nearBox.label}` : null,
      searchProgress: this.searchingBox ? this.searchProgress : null,
      searchingLabel: this.searchingBox ? this.searchingBox.label : '',
      hitMarker: this.hitMarker,
      redAlertItem: this.redAlertItem,
      toastMessage: this.toastMessage,
      damageFlash: this.damageFlash,
      muted: this.audio.isMuted(),
      raidTimeLeft: Math.ceil(this.raidTimeLeft),
    });
  }
}
