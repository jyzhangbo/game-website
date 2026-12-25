import * as THREE from 'three';
import { LootBoxSpec, MapDef, WeaponId } from './data';

/** Converts 2D tactical map coordinates (1860x1320) to realistic 3D meters */
export const WORLD_SCALE = 1 / 16;

export function to3DX(x2d: number): number {
  return x2d * WORLD_SCALE;
}

export function to3DZ(y2d: number): number {
  return y2d * WORLD_SCALE;
}

function makeProceduralTexture(
  size: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  drawFn(ctx, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSkyDome(isSpace: boolean): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (isSpace) {
    // Bright desert-aerospace daylight like Space City in the reference video!
    grad.addColorStop(0.0, '#3f78b5');
    grad.addColorStop(0.32, '#73a8da');
    grad.addColorStop(0.5, '#c8dce8');
    grad.addColorStop(0.56, '#e5d8c0');
    grad.addColorStop(0.7, '#d4be98');
    grad.addColorStop(1.0, '#a89171');
  } else {
    // Crisp alpine daylight for Zero Dam
    grad.addColorStop(0.0, '#3b6ea5');
    grad.addColorStop(0.35, '#87b2d9');
    grad.addColorStop(0.52, '#d6e3ea');
    grad.addColorStop(0.62, '#9ca8a0');
    grad.addColorStop(1.0, '#5a635d');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft wispy daylight clouds
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 18; i++) {
    const cx = Math.random() * 512;
    const cy = 28 + Math.random() * 82;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 + Math.random() * 54, 5 + Math.random() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun disc bloom
  const sx = 350;
  const sy = 76;
  const sunGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 52);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  sunGlow.addColorStop(0.3, 'rgba(255, 240, 200, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sx, sy, 52, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(165, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

/** High-res 512x512 weathered concrete/asphalt with white traffic lanes & yellow safety lines */
export function createGroundTexture(isSpace: boolean): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = isSpace ? '#8a8d8a' : '#6f746f';
      ctx.fillRect(0, 0, w, h);

      // Asphalt grit & aggregate speckles
      for (let i = 0; i < 6500; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const light = Math.random() > 0.48;
        ctx.fillStyle = light
          ? `rgba(255,252,240,${0.03 + Math.random() * 0.05})`
          : `rgba(25,28,32,${0.04 + Math.random() * 0.06})`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Cracks & expansion joints
      ctx.strokeStyle = 'rgba(30, 34, 38, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      // Subtle random weathered crack lines
      ctx.strokeStyle = 'rgba(28, 30, 32, 0.35)';
      ctx.lineWidth = 1.2;
      for (let c = 0; c < 6; c++) {
        let px = Math.random() * w;
        let py = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let s = 0; s < 5; s++) {
          px += (Math.random() - 0.5) * 44;
          py += (Math.random() - 0.5) * 44;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Crisp road markings (white dashed lane + yellow industrial border)
      ctx.fillStyle = isSpace ? 'rgba(248, 250, 252, 0.65)' : 'rgba(241, 245, 249, 0.4)';
      for (let x = 24; x < w; x += 128) {
        ctx.fillRect(x, h - 18, 64, 6);
      }
      ctx.fillStyle = isSpace ? 'rgba(234, 179, 8, 0.55)' : 'rgba(217, 119, 6, 0.45)';
      ctx.fillRect(0, 8, w, 5);
    },
    18,
    13
  );
}

/** High-res HAAVK aerospace matte panel walls with glass window bands & stencils */
export function createHaavkWallTexture(isSpace: boolean, stencil: string): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      // Matte off-white/slate-grey aerospace cladding
      ctx.fillStyle = isSpace ? '#d4dce3' : '#9ca5a1';
      ctx.fillRect(0, 0, w, h);

      // Subtle vertical architectural seam lines
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Horizontal dark steel mid-trim & reflective window band
      ctx.fillStyle = isSpace ? '#334155' : '#3f4a45';
      ctx.fillRect(0, 148, w, 92);

      // Reflective sky glass tint inside band
      const glassGrad = ctx.createLinearGradient(0, 154, 0, 234);
      glassGrad.addColorStop(0, isSpace ? '#60a5fa' : '#64748b');
      glassGrad.addColorStop(0.5, isSpace ? '#1e3a5f' : '#263238');
      glassGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = glassGrad;
      for (let x = 16; x < w; x += 128) {
        ctx.fillRect(x, 156, 96, 74);
        // Subtle window mullion reflection
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x + 8, 160, 18, 66);
        ctx.fillStyle = glassGrad;
      }

      // Lower HAAVK cobalt-blue / safety-orange architectural stripe
      ctx.fillStyle = isSpace ? '#1d4ed8' : '#d97706';
      ctx.fillRect(0, h - 78, w, 18);
      ctx.fillStyle = isSpace ? '#334155' : '#475569';
      ctx.fillRect(0, h - 60, w, 60);

      // Bold architectural stencil signage (HAAVK / H4 / ZERO DAM)
      ctx.fillStyle = isSpace ? '#0f172a' : '#1e293b';
      ctx.font = 'bold 52px "Segoe UI", sans-serif';
      ctx.fillText(stencil, 28, 96);

      // Minimalist diamond emblem
      ctx.fillStyle = isSpace ? '#2563eb' : '#ea580c';
      ctx.beginPath();
      ctx.moveTo(w - 58, 52);
      ctx.lineTo(w - 30, 80);
      ctx.lineTo(w - 58, 108);
      ctx.lineTo(w - 86, 80);
      ctx.closePath();
      ctx.fill();

      // Fine concrete weathering at base
      for (let i = 0; i < 800; i++) {
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
        ctx.fillRect(Math.random() * w, h - Math.random() * 90, 3, 3);
      }
    },
    1,
    1
  );
}

/** Corrugated HAAVK steel cargo container texture with recessed silver latches */
function createContainerTexture(baseHex: string, label: string): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Vertical corrugation ribs
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, 0, 8, h);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(x + 12, 0, 6, h);
      }

      // Steel perimeter frame
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);

      // Recessed silver handles / latch boxes
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(80, h / 2 - 22, 22, 44);
      ctx.fillRect(w - 102, h / 2 - 22, 22, 44);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(86, h / 2 - 14, 10, 28);
      ctx.fillRect(w - 96, h / 2 - 14, 10, 28);

      // Subtle stencil text
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      ctx.fillText(label, 148, 86);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(148, 98, 92, 6);
    },
    1,
    1
  );
}

/** Iconic lime-green HAAVK Space Chamber accent wall */
function createLimeChamberTexture(): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#4f9a3d';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 4;
      for (let x = 0; x < w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Dark metallic HAAVK diamond logo centered
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - 76);
      ctx.lineTo(w / 2 + 76, h / 2);
      ctx.lineTo(w / 2, h / 2 + 76);
      ctx.lineTo(w / 2 - 76, h / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - 36);
      ctx.lineTo(w / 2 + 36, h / 2);
      ctx.lineTo(w / 2, h / 2 + 36);
      ctx.lineTo(w / 2 - 36, h / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      ctx.fillText('SPACE CHAMBER', 112, 64);

      // Safety orange baseboard stripe
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, h - 26, w, 26);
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

  // Bright daylight sky dome & crisp atmospheric haze
  scene.add(createSkyDome(isSpace));
  scene.background = new THREE.Color(isSpace ? '#a6c6de' : '#94b2cb');
  scene.fog = new THREE.FogExp2(isSpace ? '#c9d7df' : '#b4c2c7', isSpace ? 0.0068 : 0.008);

  // Crisp realistic outdoor daylight + directional sun shadows!
  const hemi = new THREE.HemisphereLight(
    isSpace ? '#dbeafe' : '#e2e8f0',
    isSpace ? '#7a7262' : '#4f544a',
    1.1
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff8e6', 1.65);
  sun.position.set(w3 * 0.85, 62, d3 * 0.15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 210;
  sun.shadow.camera.left = -85;
  sun.shadow.camera.right = 85;
  sun.shadow.camera.top = 75;
  sun.shadow.camera.bottom = -75;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fill = new THREE.DirectionalLight('#93c5fd', 0.45);
  fill.position.set(-25, 22, d3);
  scene.add(fill);

  // Weathered Asphalt Ground with Painted Markings
  const groundTex = createGroundTexture(isSpace);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w3 + 60, d3 + 60), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(w3 / 2, 0, d3 / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  // Exterior desert/terrain skirt beyond compound
  const outerMat = new THREE.MeshStandardMaterial({
    color: isSpace ? '#c8b08a' : '#586255',
    roughness: 0.98,
  });
  const outerPlane = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), outerMat);
  outerPlane.rotation.x = -Math.PI / 2;
  outerPlane.position.set(w3 / 2, -0.06, d3 / 2);
  scene.add(outerPlane);

  // High-res HAAVK & Container materials
  const wallTexMain = createHaavkWallTexture(isSpace, isSpace ? 'HAAVK' : 'DAM-0');
  const wallTexH4 = createHaavkWallTexture(isSpace, isSpace ? 'H4' : 'ADMIN');
  const perimMat = new THREE.MeshStandardMaterial({
    map: wallTexMain,
    roughness: 0.62,
    metalness: 0.18,
  });
  const buildingMat = new THREE.MeshStandardMaterial({
    map: wallTexH4,
    roughness: 0.55,
    metalness: 0.22,
  });
  const limeChamberMat = new THREE.MeshStandardMaterial({
    map: createLimeChamberTexture(),
    roughness: 0.52,
    metalness: 0.15,
  });
  const containerMats = [
    new THREE.MeshStandardMaterial({ map: createContainerTexture('#556054', 'HAAVK-01'), roughness: 0.58, metalness: 0.35 }),
    new THREE.MeshStandardMaterial({ map: createContainerTexture('#475569', 'HAAVK-H4'), roughness: 0.56, metalness: 0.38 }),
    new THREE.MeshStandardMaterial({ map: createContainerTexture('#7c4a2d', 'CARGO-07'), roughness: 0.65, metalness: 0.25 }),
    new THREE.MeshStandardMaterial({ map: createContainerTexture('#2d4a5c', 'AERO-04'), roughness: 0.58, metalness: 0.35 }),
  ];

  // Perimeter security walls
  const perimH = 4.9;
  const borders: [number, number, number, number][] = [
    [w3 / 2, -0.6, w3 + 2, 1.2],
    [w3 / 2, d3 + 0.6, w3 + 2, 1.2],
    [-0.6, d3 / 2, 1.2, d3 + 2],
    [w3 + 0.6, d3 / 2, 1.2, d3 + 2],
  ];
  for (const [bx, bz, bw, bd] of borders) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, perimH, bd), perimMat);
    m.position.set(bx, perimH / 2, bz);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }

  // Build 3D buildings & HAAVK olive steel containers from map.walls
  map.walls.forEach((w, idx) => {
    const bw = w.w * WORLD_SCALE;
    const bd = w.h * WORLD_SCALE;
    const cx = (w.x + w.w / 2) * WORLD_SCALE;
    const cz = (w.y + w.h / 2) * WORLD_SCALE;

    const isContainer = Math.min(w.w, w.h) >= 30 && Math.max(w.w, w.h) <= 210 && !w.label;
    const isCoreWall = w.label === '核心区离心机室' || w.label === '行政楼';
    const bh = isContainer ? 2.55 : 5.2;

    const mat = isContainer
      ? containerMats[idx % containerMats.length]
      : isCoreWall
        ? limeChamberMat
        : buildingMat;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    mesh.position.set(cx, bh / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Crisp architectural coping / roof trim
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.14, 0.22, bd + 0.14),
      new THREE.MeshStandardMaterial({
        color: isContainer ? '#334155' : isCoreWall ? '#ea580c' : '#1d4ed8',
        roughness: 0.45,
        metalness: 0.3,
      })
    );
    cap.position.set(cx, bh + 0.11, cz);
    cap.castShadow = true;
    scene.add(cap);

    // Safety-orange interior strip + glowing LED ceiling fixture on labeled structures
    if (w.label) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(bw * 0.65, 0.14, 0.24),
        new THREE.MeshBasicMaterial({ color: '#f8fafc' })
      );
      strip.position.set(cx, bh - 0.5, cz + bd / 2 + 0.12);
      scene.add(strip);
    }
  });

  // Outer backdrop environment (Space City dunes & palm trees + Launch Tower; Zero Dam concrete buttresses)
  if (isSpace) {
    // Tall aerospace launch tower & hangar skyline
    const towerMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55, metalness: 0.28 });
    const blueTrimMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const th = i === 3 ? 34 : 14 + (i % 3) * 9;
      const tw = i === 3 ? 6 : 8 + (i % 2) * 5;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), towerMat);
      tower.position.set(16 + i * 19, th / 2, -16 - (i % 2) * 8);
      scene.add(tower);

      const band = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.3, 1.4, tw + 0.3), blueTrimMat);
      band.position.set(16 + i * 19, th - 3, -16 - (i % 2) * 8);
      scene.add(band);
    }

    // Palm trees along compound outer road like reference video!
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4f3a', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.85 });
    const palmCoords: [number, number][] = [
      [10, d3 + 4], [26, d3 + 4], [48, d3 + 5], [72, d3 + 4], [94, d3 + 4],
      [-5, 18], [-5, 42], [-5, 62], [w3 + 5, 24], [w3 + 5, 52],
    ];
    for (const [px, pz] of palmCoords) {
      const palm = new THREE.Group();
      palm.position.set(px, 0, pz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 6.2, 7), trunkMat);
      trunk.position.y = 3.1;
      palm.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.55), leafMat);
        frond.position.set(0, 6.1, 0);
        frond.rotation.y = (f / 5) * Math.PI * 2;
        frond.rotation.z = -0.35;
        palm.add(frond);
      }
      scene.add(palm);
    }
  } else {
    // Concrete Zero Dam wall & hillside silhouettes
    const damMat = new THREE.MeshStandardMaterial({ color: '#787e7a', roughness: 0.88 });
    for (let i = 0; i < 6; i++) {
      const th = 16 + (i % 3) * 8;
      const tw = 12 + (i % 2) * 5;
      const block = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw * 0.7), damMat);
      block.position.set(14 + i * 18, th / 2, -14 - (i % 2) * 6);
      scene.add(block);
    }
  }

  // Green Smoke Extraction Beacons visible across the entire 3D map!
  const extractMarkers: THREE.Group[] = [];
  for (const ex of map.extracts) {
    const grp = new THREE.Group();
    const x3 = to3DX(ex.x);
    const z3 = to3DZ(ex.y);
    const r3 = ex.r * WORLD_SCALE;
    grp.position.set(x3, 0, z3);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r3 * 0.84, r3, 36),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 2.2, 24, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pillar.position.y = 12;
    grp.add(pillar);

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

/** Creates a detailed 3D Loot Container (Golden Safe, Weapon Case, Med Box, Supply Crate, Death Box) */
export function createLootBoxMesh(kind: LootBoxSpec['kind']): THREE.Group {
  const grp = new THREE.Group();

  if (kind === 'deathbox') {
    return createDeathBoxMesh();
  }

  if (kind === 'safe') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.08, 0.96),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.28 })
    );
    body.position.y = 0.54;
    body.castShadow = true;
    grp.add(body);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 1.12, 0.14),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#a16207',
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    frame.position.set(0, 0.56, 0.45);
    grp.add(frame);

    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    led.position.set(0.24, 0.68, 0.53);
    grp.add(led);
  } else if (kind === 'weapon') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.56, 0.78),
      new THREE.MeshStandardMaterial({ color: '#1e3a34', metalness: 0.42, roughness: 0.52 })
    );
    body.position.y = 0.28;
    body.castShadow = true;
    grp.add(body);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.1, 0.82),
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
    body.castShadow = true;
    grp.add(body);

    const crossMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.74), crossMat);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.74), crossMat);
    c1.position.y = 0.32;
    c2.position.y = 0.32;
    grp.add(c1, c2);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.74, 1.06),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65, metalness: 0.25 })
    );
    body.position.y = 0.37;
    body.castShadow = true;
    grp.add(body);

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.12, 1.1),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' })
    );
    band.position.y = 0.56;
    grp.add(band);
  }

  const beaconColor =
    kind === 'safe' ? '#facc15' : kind === 'weapon' ? '#38bdf8' : kind === 'med' ? '#4ade80' : '#fb923c';
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: beaconColor, transparent: true, opacity: 0.92 })
  );
  beacon.position.y = kind === 'safe' ? 1.55 : 1.15;
  beacon.name = 'beacon';
  grp.add(beacon);

  return grp;
}

/** Enemy death loot crate (舔包盒子) dropped on kill */
export function createDeathBoxMesh(): THREE.Group {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.42, 0.64),
    new THREE.MeshStandardMaterial({ color: '#3f473e', roughness: 0.62, metalness: 0.35 })
  );
  base.position.y = 0.21;
  base.castShadow = true;
  grp.add(base);

  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.08, 0.68),
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.4 })
  );
  strap.position.y = 0.34;
  grp.add(strap);

  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.92 })
  );
  beacon.position.y = 0.9;
  beacon.name = 'beacon';
  grp.add(beacon);

  return grp;
}

/** Creates an articulated 3D Tactical Soldier (enemy, boss, or friendly squadmate!) */
export function createSoldierMesh(
  role: 'enemy' | 'boss' | 'ally',
  tough: boolean
): {
  root: THREE.Group;
  muzzle: THREE.Mesh;
  scanRing: THREE.Mesh;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  hitMats: THREE.MeshStandardMaterial[];
} {
  const root = new THREE.Group();
  const isBoss = role === 'boss';
  const isAlly = role === 'ally';
  const s = isBoss ? 1.24 : 1.0;
  root.scale.set(s, s, s);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#7f1d1d' : isAlly ? '#1e4a52' : tough ? '#334155' : '#4f5a51',
    roughness: 0.68,
    metalness: 0.18,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#1c1917' : isAlly ? '#0f2d34' : '#262b30',
    roughness: 0.58,
    metalness: 0.35,
  });
  const helmMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#b45309' : isAlly ? '#38bdf8' : tough ? '#1e293b' : '#4d5b49',
    roughness: 0.45,
    metalness: 0.45,
  });
  const hitMats = [bodyMat, vestMat, helmMat];

  // Articulated legs for walking animation
  const legGeo = new THREE.BoxGeometry(0.22, 0.82, 0.24);
  const legL = new THREE.Mesh(legGeo, bodyMat);
  legL.position.set(-0.18, 0.41, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, bodyMat);
  legR.position.set(0.18, 0.41, 0);
  legR.castShadow = true;
  root.add(legL, legR);

  // Plate Carrier Torso + Tactical Pouches
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.36), vestMat);
  torso.position.y = 1.14;
  torso.castShadow = true;
  root.add(torso);

  const pouch = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.18, 0.1),
    new THREE.MeshStandardMaterial({ color: isAlly ? '#0284c7' : '#334155', roughness: 0.7 })
  );
  pouch.position.set(0, 1.02, 0.2);
  root.add(pouch);

  // Boss glowing gold shoulder pauldrons
  if (isBoss) {
    const padMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#a16207',
      emissiveIntensity: 0.4,
      metalness: 0.75,
    });
    for (const sx of [-0.4, 0.4]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.38), padMat);
      pad.position.set(sx, 1.38, 0);
      root.add(pad);
    }
  }

  // Rounded FAST Tactical Helmet + NVG Mount (Headshot target at y ~ 1.66 * s!)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), helmMat);
  head.position.y = 1.66;
  head.castShadow = true;
  root.add(head);

  const nvg = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.08, 0.12),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.3 })
  );
  nvg.position.set(0, 1.79, 0.18);
  root.add(nvg);

  // Tactical visor goggles
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.08),
    new THREE.MeshBasicMaterial({ color: isBoss ? '#facc15' : isAlly ? '#4ade80' : '#ff2a55' })
  );
  visor.position.set(0, 1.67, 0.18);
  root.add(visor);

  // Ally overhead chevron diamond
  if (isAlly) {
    const tag = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshBasicMaterial({ color: '#4ade80' })
    );
    tag.position.set(0, 2.25, 0);
    root.add(tag);
  }

  // Rifle held forward (+Z)
  const gun = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.14, 0.9),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.75, roughness: 0.3 })
  );
  gun.position.set(0.28, 1.18, 0.48);
  root.add(gun);

  // Muzzle flash sphere
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  muzzle.position.set(0.28, 1.2, 0.98);
  muzzle.visible = false;
  root.add(muzzle);

  // Luna wallhack scan highlight aura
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

  return { root, muzzle, scanRing, legL, legR, hitMats };
}

/** Creates detailed 3D First-Person Weapon Viewmodel WITH cyan-white fingerless tactical gloves! */
export function createViewmodel(weaponId: WeaponId): {
  group: THREE.Group;
  muzzleFlash: THREE.Mesh;
  laserBeam: THREE.Mesh;
} {
  const group = new THREE.Group();

  const isK437 = weaponId === 'k437';
  const isAWM = weaponId === 'awm';

  const bodyColor = isK437
    ? '#dbe8ea'
    : isAWM
      ? '#c7a454'
      : weaponId === 'akm'
        ? '#27272a'
        : weaponId === 'm250'
          ? '#1c1917'
          : '#1e293b';
  const accentColor = isK437
    ? '#0d9488'
    : isAWM
      ? '#facc15'
      : weaponId === 'mp5'
        ? '#34d399'
        : weaponId === 'akm'
          ? '#f59e0b'
          : weaponId === 'm250'
            ? '#f43f5e'
            : '#38bdf8';

  const metalMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.58, roughness: 0.34 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#11161c', metalness: 0.8, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, metalness: 0.55, roughness: 0.32 });
  const gloveWhiteMat = new THREE.MeshStandardMaterial({ color: '#cde8ec', roughness: 0.55, metalness: 0.1 });
  const gloveBlackMat = new THREE.MeshStandardMaterial({ color: '#181e24', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e4b89a', roughness: 0.75 });

  // Receiver
  const recLen = isAWM ? 0.64 : weaponId === 'mp5' ? 0.42 : weaponId === 'm250' ? 0.62 : 0.5;
  const recW = weaponId === 'm250' ? 0.105 : isAWM ? 0.068 : 0.072;
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(recW, 0.09, recLen), metalMat);
  receiver.position.set(0, 0, -0.1);
  group.add(receiver);

  // Accent stripe along receiver (teal/obsidian K437 style!)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(recW + 0.006, 0.022, recLen * 0.75), accentMat);
  stripe.position.set(0, 0.02, -0.1);
  group.add(stripe);

  // Handguard (M-LOK rail or sniper forend)
  const guardLen = isAWM ? 0.36 : 0.3;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(recW * 0.88, isAWM ? 0.065 : 0.08, guardLen),
    isK437 ? accentMat : weaponId === 'akm' ? new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 }) : darkMat
  );
  guard.position.set(0, -0.004, -recLen * 0.5 - guardLen * 0.4);
  group.add(guard);

  // Long heavy barrel + matte black suppressor
  const barrelLen = isAWM ? 0.56 : 0.24;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, barrelLen, 10), darkMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, -recLen * 0.5 - guardLen - barrelLen * 0.22);
  group.add(barrel);

  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, isAWM ? 0.24 : 0.19, 12), darkMat);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, 0.012, -recLen * 0.5 - guardLen - barrelLen * 0.5 - 0.08);
  group.add(suppressor);

  // Magazine
  const mag = new THREE.Mesh(
    weaponId === 'm250'
      ? new THREE.BoxGeometry(0.15, 0.14, 0.15)
      : isAWM
        ? new THREE.BoxGeometry(0.044, 0.11, 0.095)
        : new THREE.BoxGeometry(0.044, 0.19, 0.075),
    darkMat
  );
  mag.position.set(0, -0.11, -0.12);
  if (weaponId !== 'm250' && !isAWM) mag.rotation.x = 0.22;
  group.add(mag);

  // Top Optic: AWM 7.25x Cylindrical Sniper Scope vs K437 Raised Holographic 1x Sight
  if (isAWM) {
    const scopeMount = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.18), darkMat);
    scopeMount.position.set(0, 0.06, -0.06);
    group.add(scopeMount);

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.36, 14), darkMat);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.098, -0.08);
    group.add(scopeTube);

    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.12, 14), darkMat);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0, 0.098, -0.26);
    group.add(scopeBell);

    // Subtle sniper scope gold trim ring
    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.004, 8, 18), accentMat);
    trimRing.position.set(0, 0.098, -0.31);
    group.add(trimRing);
  } else {
    // Raised Holographic Sight Housing (reference video K437 style!)
    const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.028, 0.11), darkMat);
    opticBase.position.set(0, 0.058, -0.05);
    group.add(opticBase);

    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.058, 0.082), darkMat);
    frameL.position.set(-0.028, 0.095, -0.05);
    const frameR = frameL.clone();
    frameR.position.x = 0.028;
    const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.063, 0.007, 0.082), darkMat);
    frameT.position.set(0, 0.124, -0.05);
    group.add(frameL, frameR, frameT);

    // Glowing holographic reticle dot
    const holoDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.0042, 8, 8),
      new THREE.MeshBasicMaterial({ color: isK437 ? '#2dd4bf' : accentColor })
    );
    holoDot.position.set(0, 0.096, -0.05);
    group.add(holoDot);
  }

  // Side-mounted PEQ-15 Tactical Laser Module + subtle glowing 3D laser beam!
  const peq = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.095), darkMat);
  peq.position.set(recW * 0.5 + 0.012, 0.024, -0.34);
  group.add(peq);

  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.0022, 6.5, 6),
    new THREE.MeshBasicMaterial({
      color: isAWM ? '#f43f5e' : '#2dd4bf',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.position.set(recW * 0.5 + 0.02, 0.024, -3.6);
  laserBeam.visible = !isAWM; // visible laser on rifle
  group.add(laserBeam);

  // ---- Cyan-White & Matte-Black Fingerless Tactical Gloved Hands (prominent in FPS view!) ----
  // Right hand (grip + trigger finger)
  const rForearm = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.082, 0.28), gloveBlackMat);
  rForearm.position.set(0.085, -0.115, 0.14);
  rForearm.rotation.set(0.24, -0.28, 0);
  const rGlove = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.078, 0.11), gloveWhiteMat);
  rGlove.position.set(0.032, -0.068, 0.02);
  const rFingers = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.032, 0.055), skinMat);
  rFingers.position.set(0.015, -0.042, -0.03);
  group.add(rForearm, rGlove, rFingers);

  // Left support hand gripping M-LOK handguard
  const lForearm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.078, 0.3), gloveBlackMat);
  lForearm.position.set(-0.15, -0.105, -0.12);
  lForearm.rotation.set(0.18, 0.56, 0.12);
  const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.11), gloveWhiteMat);
  lGlove.position.set(-0.052, -0.025, -0.28);
  const lFingers = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.03, 0.052), skinMat);
  lFingers.position.set(-0.018, 0.002, -0.29);
  group.add(lForearm, lGlove, lFingers);

  // Muzzle flash star at suppressor tip
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(isAWM ? 0.12 : 0.08, 0),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.92 })
  );
  muzzleFlash.position.set(0, 0.012, -recLen * 0.5 - guardLen - barrelLen * 0.5 - 0.22);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, muzzleFlash, laserBeam };
}
