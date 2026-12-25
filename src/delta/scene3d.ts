import * as THREE from 'three';
import { LootBoxSpec, MapDef, WeaponId } from './data';

/** Converts 2D tactical map coordinates (1760x1240) to realistic 3D meters (~110m x 78m) */
export const WORLD_SCALE = 1 / 16;

export function to3DX(x2d: number): number {
  return x2d * WORLD_SCALE;
}

export function to3DZ(y2d: number): number {
  return y2d * WORLD_SCALE;
}

function makeProceduralTexture(
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  drawFn(ctx, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGroundTexture(isSpace: boolean): THREE.CanvasTexture {
  return makeProceduralTexture(
    (ctx, w, h) => {
      ctx.fillStyle = isSpace ? '#1e2736' : '#323832';
      ctx.fillRect(0, 0, w, h);
      // Asphalt / industrial concrete grain
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const v = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${v},${v},${v},${0.03 + Math.random() * 0.04})`;
        ctx.fillRect(x, y, 2, 2);
      }
      // Subtle concrete slab joints
      ctx.strokeStyle = isSpace ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
    },
    36,
    26
  );
}

export function createWallTexture(isSpace: boolean): THREE.CanvasTexture {
  return makeProceduralTexture(
    (ctx, w, h) => {
      ctx.fillStyle = isSpace ? '#2b394f' : '#575f5c';
      ctx.fillRect(0, 0, w, h);

      // Concrete/metal horizontal armor panels
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = y % 128 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, w, 64);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(0, y, w, 3);
      }
      // Tactical warning stripe near bottom
      ctx.fillStyle = isSpace ? '#0284c7' : '#d97706';
      ctx.fillRect(0, h - 26, w, 10);
      // Weathered noise
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
    },
    1,
    1
  );
}

export function buildMap3D(scene: THREE.Scene, map: MapDef): {
  extractMarkers: THREE.Group[];
} {
  const isSpace = map.id === 'space';
  const w3 = map.width * WORLD_SCALE;
  const d3 = map.height * WORLD_SCALE;

  // Atmosphere sky + fog (Zero Dam = dusty tactical daylight; Space City = twilight sci-fi dusk)
  scene.background = new THREE.Color(isSpace ? '#0c1629' : '#6c7c88');
  scene.fog = new THREE.FogExp2(isSpace ? '#0d1930' : '#6a7984', isSpace ? 0.015 : 0.012);

  // Lighting
  const hemi = new THREE.HemisphereLight(
    isSpace ? '#93c5fd' : '#e2e8f0',
    isSpace ? '#1e293b' : '#3f453e',
    isSpace ? 0.95 : 1.05
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(isSpace ? '#bae6fd' : '#fff5e0', isSpace ? 1.25 : 1.45);
  sun.position.set(w3 * 0.7, 52, d3 * 0.2);
  scene.add(sun);

  const rim = new THREE.DirectionalLight(isSpace ? '#f43f5e' : '#7dd3fc', 0.35);
  rim.position.set(-20, 18, d3);
  scene.add(rim);

  // Ground plane
  const groundTex = createGroundTexture(isSpace);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.9,
    metalness: isSpace ? 0.25 : 0.05,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w3 + 24, d3 + 24), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(w3 / 2, 0, d3 / 2);
  scene.add(ground);

  // Perimeter concrete boundary walls
  const wallTex = createWallTexture(isSpace);
  const perimMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.85,
    metalness: isSpace ? 0.35 : 0.1,
  });
  const perimH = 5.4;
  const borders: [number, number, number, number][] = [
    [w3 / 2, -0.5, w3 + 2, 1],
    [w3 / 2, d3 + 0.5, w3 + 2, 1],
    [-0.5, d3 / 2, 1, d3 + 2],
    [w3 + 0.5, d3 / 2, 1, d3 + 2],
  ];
  for (const [bx, bz, bw, bd] of borders) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, perimH, bd), perimMat);
    m.position.set(bx, perimH / 2, bz);
    scene.add(m);
  }

  // Build 3D walls & shipping containers from map.walls
  const containerColors = ['#991b1b', '#1e40af', '#166534', '#92400e', '#334155'];
  map.walls.forEach((w, idx) => {
    const bw = w.w * WORLD_SCALE;
    const bd = w.h * WORLD_SCALE;
    const cx = (w.x + w.w / 2) * WORLD_SCALE;
    const cz = (w.y + w.h / 2) * WORLD_SCALE;

    // Low tactical cover containers vs tall building walls
    const isContainer = Math.min(w.w, w.h) >= 30 && Math.max(w.w, w.h) <= 210 && !w.label;
    const bh = isContainer ? 2.4 : 4.6;

    const mat = isContainer
      ? new THREE.MeshStandardMaterial({
          color: isSpace ? '#1e3a5f' : containerColors[idx % containerColors.length],
          roughness: 0.65,
          metalness: 0.35,
        })
      : perimMat;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    mesh.position.set(cx, bh / 2, cz);
    scene.add(mesh);

    // Subtle roof/top trim strip for crisp 3D depth
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.08, 0.18, bd + 0.08),
      new THREE.MeshStandardMaterial({
        color: isSpace ? '#38bdf8' : '#94a3b8',
        emissive: isSpace ? '#0284c7' : '#000000',
        emissiveIntensity: isSpace ? 0.35 : 0,
        roughness: 0.5,
      })
    );
    cap.position.set(cx, bh + 0.09, cz);
    scene.add(cap);
  });

  // Landmark tower / Dam backdrop silhouettes outside perimeter for authentic scale
  const skylineMat = new THREE.MeshStandardMaterial({
    color: isSpace ? '#172554' : '#334155',
    roughness: 0.9,
  });
  for (let i = 0; i < 6; i++) {
    const th = 14 + (i % 3) * 8;
    const tw = 7 + (i % 2) * 5;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), skylineMat);
    tower.position.set(14 + i * 18, th / 2, -12 - (i % 2) * 8);
    scene.add(tower);
  }

  // Green Smoke Extraction Beacons visible across the entire 3D map!
  const extractMarkers: THREE.Group[] = [];
  for (const ex of map.extracts) {
    const grp = new THREE.Group();
    const x3 = to3DX(ex.x);
    const z3 = to3DZ(ex.y);
    const r3 = ex.r * WORLD_SCALE;
    grp.position.set(x3, 0, z3);

    // Ground glowing tactical ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r3 * 0.85, r3, 36),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);

    // Tall translucent green flare smoke pillar rising into the sky!
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 2.2, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pillar.position.y = 11;
    grp.add(pillar);

    // Flare canister on ground
    const flare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.45, 10),
      new THREE.MeshBasicMaterial({ color: '#6ee7b7' })
    );
    flare.position.y = 0.22;
    grp.add(flare);

    scene.add(grp);
    extractMarkers.push(grp);
  }

  return { extractMarkers };
}

/** Creates a detailed 3D Loot Container (Golden Safe, Military Weapon Case, Med Box, Supply Crate) */
export function createLootBoxMesh(kind: LootBoxSpec['kind']): THREE.Group {
  const grp = new THREE.Group();

  if (kind === 'safe') {
    // Iconic Golden Electronic Safe (保险箱!)
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.05, 0.95),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 })
    );
    body.position.y = 0.525;
    grp.add(body);

    // Gold armored frame trim
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 1.1, 0.14),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#a16207',
        emissiveIntensity: 0.5,
        metalness: 0.8,
        roughness: 0.25,
      })
    );
    frame.position.set(0, 0.55, 0.44);
    grp.add(frame);

    // Glowing keypad LED
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    led.position.set(0.24, 0.68, 0.52);
    grp.add(led);
  } else if (kind === 'weapon') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.55, 0.78),
      new THREE.MeshStandardMaterial({ color: '#1e3a34', metalness: 0.4, roughness: 0.55 })
    );
    body.position.y = 0.275;
    grp.add(body);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.1, 0.82),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    trim.position.y = 0.52;
    grp.add(trim);
  } else if (kind === 'med') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.58, 0.7),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4 })
    );
    body.position.y = 0.29;
    grp.add(body);

    const crossMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.74), crossMat);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.74), crossMat);
    c1.position.y = 0.32;
    c2.position.y = 0.32;
    grp.add(c1, c2);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.72, 1.05),
      new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.75 })
    );
    body.position.y = 0.36;
    grp.add(body);

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.09, 0.12, 1.09),
      new THREE.MeshBasicMaterial({ color: '#fb923c' })
    );
    band.position.y = 0.56;
    grp.add(band);
  }

  // Subtle floating beacon diamond above unsearched container
  const beaconColor =
    kind === 'safe' ? '#facc15' : kind === 'weapon' ? '#38bdf8' : kind === 'med' ? '#4ade80' : '#fb923c';
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: beaconColor, transparent: true, opacity: 0.9 })
  );
  beacon.position.y = kind === 'safe' ? 1.55 : 1.15;
  beacon.name = 'beacon';
  grp.add(beacon);

  return grp;
}

/** Creates an articulated 3D Tactical Enemy Soldier or Boss (赛伊德 / 德穆兰) */
export function createSoldierMesh(isBoss: boolean, tough: boolean): {
  root: THREE.Group;
  muzzle: THREE.Mesh;
  scanRing: THREE.Mesh;
  hitMats: THREE.MeshStandardMaterial[];
} {
  const root = new THREE.Group();
  const s = isBoss ? 1.24 : 1.0;
  root.scale.set(s, s, s);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#7f1d1d' : tough ? '#334155' : '#475569',
    roughness: 0.65,
    metalness: 0.25,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#1c1917' : '#1e293b',
    roughness: 0.55,
    metalness: 0.4,
  });
  const helmMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#b45309' : tough ? '#0f172a' : '#3f4f44',
    roughness: 0.45,
    metalness: 0.5,
  });
  const hitMats = [bodyMat, vestMat, helmMat];

  // Legs
  for (const lx of [-0.18, 0.18]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 0.24), bodyMat);
    leg.position.set(lx, 0.41, 0);
    root.add(leg);
  }

  // Torso + Armored Chest Rig
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.36), vestMat);
  torso.position.y = 1.14;
  root.add(torso);

  // Boss glowing gold shoulder pauldrons
  if (isBoss) {
    const padMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#a16207',
      emissiveIntensity: 0.45,
      metalness: 0.75,
    });
    for (const sx of [-0.4, 0.4]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.38), padMat);
      pad.position.set(sx, 1.38, 0);
      root.add(pad);
    }
  }

  // Tactical Helmet (Headshot target at y ~ 1.66 * s!)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), helmMat);
  head.position.y = 1.66;
  root.add(head);

  // Glowing Visor Goggles (facing +Z locally)
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.08),
    new THREE.MeshBasicMaterial({ color: isBoss ? '#facc15' : '#ff2a55' })
  );
  visor.position.set(0, 1.68, 0.17);
  root.add(visor);

  // Rifle held forward (+Z)
  const gun = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.14, 0.88),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.3 })
  );
  gun.position.set(0.28, 1.18, 0.46);
  root.add(gun);

  // Muzzle flash sphere
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  muzzle.position.set(0.28, 1.2, 0.96);
  muzzle.visible = false;
  root.add(muzzle);

  // Luna wallhack scan highlight aura (only visible when Luna's Q Recon Pulse is active!)
  const scanRing = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 1.95, 0.65),
    new THREE.MeshBasicMaterial({
      color: isBoss ? '#facc15' : '#ff2a55',
      wireframe: true,
      depthTest: false,
      transparent: true,
      opacity: 0.9,
    })
  );
  scanRing.position.y = 1.0;
  scanRing.renderOrder = 999;
  scanRing.visible = false;
  root.add(scanRing);

  return { root, muzzle, scanRing, hitMats };
}

/** Creates a sleek 3D First-Person Weapon Viewmodel attached to the FPS camera */
export function createViewmodel(weaponId: WeaponId): {
  group: THREE.Group;
  muzzleFlash: THREE.Mesh;
} {
  const group = new THREE.Group();

  const accentMap: Record<WeaponId, string> = {
    car15: '#38bdf8',
    mp5: '#34d399',
    akm: '#f59e0b',
    m250: '#f43f5e',
  };
  const bodyColor = weaponId === 'akm' ? '#27272a' : weaponId === 'm250' ? '#1c1917' : '#1e293b';
  const accent = accentMap[weaponId];

  const metalMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.75, roughness: 0.32 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#090d14', metalness: 0.85, roughness: 0.25 });
  const woodOrAccentMat = new THREE.MeshStandardMaterial({
    color: weaponId === 'akm' ? '#92400e' : '#334155',
    roughness: 0.6,
    metalness: weaponId === 'akm' ? 0.1 : 0.5,
  });

  // Receiver
  const recLen = weaponId === 'mp5' ? 0.42 : weaponId === 'm250' ? 0.62 : 0.52;
  const recW = weaponId === 'm250' ? 0.11 : 0.075;
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(recW, 0.095, recLen), metalMat);
  receiver.position.set(0, 0, -0.1);
  group.add(receiver);

  // Handguard
  const guard = new THREE.Mesh(new THREE.BoxGeometry(recW * 0.92, 0.082, 0.28), woodOrAccentMat);
  guard.position.set(0, -0.004, -recLen * 0.5 - 0.12);
  group.add(guard);

  // Barrel & tactical suppressor/brake
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10), darkMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.01, -recLen * 0.5 - 0.34);
  group.add(barrel);

  // Magazine (box drum for M250, curved for AKM/MP5)
  const mag = new THREE.Mesh(
    weaponId === 'm250' ? new THREE.BoxGeometry(0.16, 0.15, 0.16) : new THREE.BoxGeometry(0.048, 0.2, 0.08),
    darkMat
  );
  mag.position.set(0, -0.12, -0.14);
  if (weaponId !== 'm250') mag.rotation.x = 0.22;
  group.add(mag);

  // Holographic Optic Housing + Glowing Reticle Dot on Top Rail!
  const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.025, 0.11), darkMat);
  opticBase.position.set(0, 0.058, -0.06);
  group.add(opticBase);

  const opticFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.055, 0.08), darkMat);
  opticFrameL.position.set(-0.03, 0.092, -0.06);
  const opticFrameR = opticFrameL.clone();
  opticFrameR.position.x = 0.03;
  const opticFrameT = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.008, 0.08), darkMat);
  opticFrameT.position.set(0, 0.12, -0.06);
  group.add(opticFrameL, opticFrameR, opticFrameT);

  // Glowing Holographic Center Dot
  const holoDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0045, 8, 8),
    new THREE.MeshBasicMaterial({ color: accent })
  );
  holoDot.position.set(0, 0.094, -0.06);
  group.add(holoDot);

  // Side tactical rail LED accent
  const railLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.012, 0.12),
    new THREE.MeshBasicMaterial({ color: accent })
  );
  railLed.position.set(recW * 0.52, 0.012, -0.26);
  group.add(railLed);

  // Muzzle flash star at barrel tip
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.92 })
  );
  muzzleFlash.position.set(0, 0.01, -recLen * 0.5 - 0.54);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, muzzleFlash };
}
