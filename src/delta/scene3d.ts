import * as THREE from 'three';
import { LootBoxSpec, MapDef, WeaponId } from './data';

/** Converts 2D tactical map coordinates to realistic 3D meters */
export const WORLD_SCALE = 1 / 16;

export function to3DX(x2d: number): number {
  return x2d * WORLD_SCALE;
}

export function to3DZ(y2d: number): number {
  return y2d * WORLD_SCALE;
}

export interface AnimatedWorldProps {
  helicopter: THREE.Group | null;
  rotor: THREE.Object3D | null;
  fires: THREE.Mesh[];
  heliCenterX: number;
  heliCenterZ: number;
  heliRadius: number;
  heliHeight: number;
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

function createSkyDome(mapId: MapDef['id']): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  if (mapId === 'brakkesh') {
    // Warm sunlit golden desert sky from official Brakkesh artwork
    grad.addColorStop(0.0, '#4f86b8');
    grad.addColorStop(0.28, '#8eb3cc');
    grad.addColorStop(0.48, '#e8d7b8');
    grad.addColorStop(0.58, '#e3c798');
    grad.addColorStop(0.75, '#bfa074');
    grad.addColorStop(1.0, '#8d704d');
  } else if (mapId === 'space') {
    grad.addColorStop(0.0, '#3f78b5');
    grad.addColorStop(0.32, '#73a8da');
    grad.addColorStop(0.5, '#c8dce8');
    grad.addColorStop(0.56, '#e5d8c0');
    grad.addColorStop(1.0, '#a89171');
  } else {
    // Moody olive-amber industrial haze from official Nuclear Power Plant artwork!
    grad.addColorStop(0.0, '#4a554c');
    grad.addColorStop(0.34, '#6e7665');
    grad.addColorStop(0.52, '#9fa188');
    grad.addColorStop(0.64, '#7d7863');
    grad.addColorStop(1.0, '#3c4036');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Wispy clouds
  ctx.fillStyle = mapId === 'dam' ? 'rgba(60,55,48,0.28)' : 'rgba(255,250,240,0.24)';
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      26 + Math.random() * 88,
      24 + Math.random() * 58,
      5 + Math.random() * 11,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Sun disc bloom
  const sx = mapId === 'brakkesh' ? 320 : 350;
  const sy = mapId === 'brakkesh' ? 68 : 76;
  const sunGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 58);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  sunGlow.addColorStop(0.32, 'rgba(255, 230, 175, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 230, 175, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sx, sy, 58, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(175, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

/** High-res 512x512 Ground Texture tailored per official map */
function createGroundTexture(mapId: MapDef['id']): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      if (mapId === 'brakkesh') {
        // Dusty sandy cobblestone street
        ctx.fillStyle = '#b99c74';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 32) {
          for (let x = 0; x < w; x += 48) {
            const off = (y / 32) % 2 === 0 ? 0 : 24;
            const shade = Math.floor((Math.random() - 0.5) * 18);
            ctx.fillStyle = `rgb(${182 + shade},${152 + shade},${112 + shade})`;
            ctx.fillRect((x + off) % w, y, 46, 30);
          }
        }
        // Sand drifts
        for (let i = 0; i < 4200; i++) {
          ctx.fillStyle =
            Math.random() > 0.5 ? 'rgba(250,235,205,0.06)' : 'rgba(90,62,36,0.06)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
        }
      } else {
        ctx.fillStyle = mapId === 'space' ? '#8a8d8a' : '#5f635c';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6000; i++) {
          ctx.fillStyle =
            Math.random() > 0.48
              ? `rgba(255,252,240,${0.03 + Math.random() * 0.04})`
              : `rgba(20,24,26,${0.04 + Math.random() * 0.06})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.strokeStyle = 'rgba(28, 32, 34, 0.3)';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w / 2, h);
        ctx.stroke();
        // Painted road stripes
        ctx.fillStyle = mapId === 'space' ? 'rgba(248, 250, 252, 0.6)' : 'rgba(226, 232, 240, 0.35)';
        for (let x = 24; x < w; x += 128) ctx.fillRect(x, h - 18, 64, 6);
        ctx.fillStyle = mapId === 'space' ? 'rgba(234, 179, 8, 0.55)' : 'rgba(217, 119, 6, 0.5)';
        ctx.fillRect(0, 8, w, 5);
      }
    },
    18,
    13
  );
}

/** Bullet-pocked Brakkesh sandstone stucco wall with arched windows & cornices */
function createBrakkeshWallTexture(_stencil: string): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#c8aa80';
      ctx.fillRect(0, 0, w, h);

      // Horizontal stone courses & weathering streaks
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = y % 128 === 0 ? 'rgba(255,245,220,0.08)' : 'rgba(95,68,42,0.08)';
        ctx.fillRect(0, y, w, 64);
        ctx.fillStyle = 'rgba(72,48,28,0.22)';
        ctx.fillRect(0, y, w, 3);
      }

      // Upper cornice band
      ctx.fillStyle = '#dfc8a0';
      ctx.fillRect(0, 0, w, 26);
      ctx.fillStyle = '#8b6a45';
      ctx.fillRect(0, 26, w, 10);

      // Arched recessed desert windows
      for (let x = 44; x < w; x += 152) {
        ctx.fillStyle = '#473628';
        ctx.beginPath();
        ctx.arc(x + 36, 176, 36, Math.PI, 0);
        ctx.lineTo(x + 72, 268);
        ctx.lineTo(x, 268);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#251c16';
        ctx.fillRect(x + 8, 176, 56, 86);
        // Stone sill
        ctx.fillStyle = '#e0cb9f';
        ctx.fillRect(x - 6, 268, 84, 12);
      }

      // Bullet pockmarks & battle damage
      for (let i = 0; i < 42; i++) {
        const bx = Math.random() * w;
        const by = 100 + Math.random() * (h - 140);
        ctx.fillStyle = 'rgba(42,30,18,0.42)';
        ctx.beginPath();
        ctx.arc(bx, by, 3 + Math.random() * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lower weathered dado + Arabic-style market trim
      ctx.fillStyle = '#7c5c3e';
      ctx.fillRect(0, h - 72, w, 14);
      ctx.fillStyle = '#997553';
      ctx.fillRect(0, h - 58, w, 58);

      // District stencil removed so narrow faces never clip letters like "ARKET"
      ctx.fillStyle = '#8a6946';
      ctx.fillRect(0, 72, w, 6);
    },
    1,
    1
  );
}

/** High-res HAAVK aerospace or NPP industrial wall texture */
function createIndustrialWallTexture(isSpace: boolean, stencil: string): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = isSpace ? '#d4dce3' : '#7b8077';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(40, 50, 58, 0.3)';
      ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Horizontal steel & glass band
      ctx.fillStyle = isSpace ? '#334155' : '#3d4239';
      ctx.fillRect(0, 148, w, 92);
      const glassGrad = ctx.createLinearGradient(0, 154, 0, 234);
      glassGrad.addColorStop(0, isSpace ? '#60a5fa' : '#757e70');
      glassGrad.addColorStop(0.5, isSpace ? '#1e3a5f' : '#2e332b');
      glassGrad.addColorStop(1, '#111618');
      ctx.fillStyle = glassGrad;
      for (let x = 16; x < w; x += 128) {
        ctx.fillRect(x, 156, 96, 74);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x + 8, 160, 18, 66);
        ctx.fillStyle = glassGrad;
      }

      // Warning stripe (HAAVK blue vs NPP hazard yellow-black)
      if (isSpace) {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(0, h - 78, w, 18);
      } else {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(0, h - 78, w, 20);
        ctx.fillStyle = '#18181b';
        for (let x = -20; x < w + 20; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x, h - 78);
          ctx.lineTo(x + 18, h - 78);
          ctx.lineTo(x + 6, h - 58);
          ctx.lineTo(x - 12, h - 58);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, h - 58, w, 58);

      ctx.fillStyle = isSpace ? '#0f172a' : '#f8fafc';
      ctx.font = 'bold 50px "Segoe UI", sans-serif';
      ctx.fillText(stencil, 28, 96);

      // Emblem diamond / trefoil
      ctx.fillStyle = isSpace ? '#2563eb' : '#eab308';
      ctx.beginPath();
      ctx.moveTo(w - 58, 52);
      ctx.lineTo(w - 30, 80);
      ctx.lineTo(w - 58, 108);
      ctx.lineTo(w - 86, 80);
      ctx.closePath();
      ctx.fill();
    },
    1,
    1
  );
}

function createContainerTexture(baseHex: string, label: string, hazard = false): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, 0, 8, h);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(x + 12, 0, 6, h);
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(80, h / 2 - 22, 22, 44);
      ctx.fillRect(w - 102, h / 2 - 22, 22, 44);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      ctx.fillText(label, 148, 86);
      if (hazard) {
        // Yellow radiation diamond
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(w - 92, 120);
        ctx.lineTo(w - 52, 160);
        ctx.lineTo(w - 92, 200);
        ctx.lineTo(w - 132, 160);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#18181b';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText('☢', w - 106, 170);
      }
    },
    1,
    1
  );
}

function createLimeChamberTexture(): THREE.CanvasTexture {
  return makeProceduralTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#4f9a3d';
      ctx.fillRect(0, 0, w, h);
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
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, h - 26, w, 26);
    },
    1,
    1
  );
}

/** Black Ahsarah Skull Flag texture from official Brakkesh artwork */
function createAhsarahFlagTexture(): THREE.CanvasTexture {
  return makeProceduralTexture(256, (ctx, w, h) => {
    ctx.fillStyle = '#171717';
    ctx.fillRect(0, 0, w, h);
    // Crimson crossed star emblem
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(36, 36);
    ctx.lineTo(w - 36, h - 36);
    ctx.moveTo(w - 36, 36);
    ctx.lineTo(36, h - 36);
    ctx.moveTo(w / 2, 26);
    ctx.lineTo(w / 2, h - 26);
    ctx.stroke();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 8, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#171717';
    ctx.fillRect(w / 2 - 16, h / 2 - 18, 10, 12);
    ctx.fillRect(w / 2 + 6, h / 2 - 18, 10, 12);
  });
}

function createHelicopter(): { group: THREE.Group; rotor: THREE.Object3D } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#333b35', roughness: 0.65, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.2, metalness: 0.8 });

  const fuse = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 6.2), bodyMat);
  group.add(fuse);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.18, 10, 8), glassMat);
  nose.scale.set(1, 0.82, 1.35);
  nose.position.set(0, -0.05, 3.0);
  group.add(nose);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 6.4), bodyMat);
  tail.position.set(0, 0.35, -5.8);
  group.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 1.4), bodyMat);
  fin.position.set(0, 1.1, -8.6);
  group.add(fin);

  // Spinning main rotor assembly
  const rotor = new THREE.Group();
  rotor.position.set(0, 1.38, 0.2);
  const bladeMat = new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.88 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.08, 0.42), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 12.5), bladeMat);
  rotor.add(b1, b2);
  group.add(rotor);

  return { group, rotor };
}

function createFirePile(x: number, z: number, scale = 1): { group: THREE.Group; fire: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Charred rubble mound
  const rubble = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0 * scale, 1.8 * scale, 0.7 * scale, 7),
    new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.95 })
  );
  rubble.position.y = 0.35 * scale;
  group.add(rubble);

  // Glowing flickering fire core
  const fire = new THREE.Mesh(
    new THREE.ConeGeometry(0.9 * scale, 2.0 * scale, 7),
    new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.88 })
  );
  fire.position.y = 1.15 * scale;
  group.add(fire);

  // Softer billowing dark smoke puffs
  const smokeMat = new THREE.MeshBasicMaterial({
    color: '#3f3f46',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry((1.0 + i * 0.52) * scale, 10, 8),
      smokeMat
    );
    puff.position.set((i % 2 === 0 ? -0.25 : 0.35) * scale, (3.0 + i * 2.2) * scale, i * 0.4 * scale);
    group.add(puff);
  }

  return { group, fire };
}

function createMilitaryTruck(x: number, z: number, rotY: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const armorMat = new THREE.MeshStandardMaterial({ color: '#4c544b', roughness: 0.7, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 6.4), armorMat);
  chassis.position.y = 1.15;
  chassis.castShadow = true;
  g.add(chassis);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 2.3), armorMat);
  cab.position.set(0, 2.15, 1.75);
  cab.castShadow = true;
  g.add(cab);
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 1.65, 3.6),
    new THREE.MeshStandardMaterial({ color: '#3f473e', roughness: 0.85 })
  );
  canopy.position.set(0, 2.3, -1.2);
  canopy.castShadow = true;
  g.add(canopy);
  for (const wx of [-1.35, 1.35]) {
    for (const wz of [-1.9, 1.9]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.42, 12), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.58, wz);
      g.add(w);
    }
  }
  return g;
}

export function buildMap3D(scene: THREE.Scene, map: MapDef): {
  extractMarkers: THREE.Group[];
  animatedProps: AnimatedWorldProps;
} {
  const isBrakkesh = map.id === 'brakkesh';
  const isSpace = map.id === 'space';
  const w3 = map.width * WORLD_SCALE;
  const d3 = map.height * WORLD_SCALE;

  scene.add(createSkyDome(map.id));
  scene.background = new THREE.Color(isBrakkesh ? '#d9c39a' : isSpace ? '#a6c6de' : '#7b8071');
  scene.fog = new THREE.FogExp2(
    isBrakkesh ? '#d9c6a4' : isSpace ? '#c9d7df' : '#858875',
    isBrakkesh ? 0.0062 : isSpace ? 0.0066 : 0.0085
  );

  // Lighting
  const hemi = new THREE.HemisphereLight(
    isBrakkesh ? '#fff3d6' : isSpace ? '#dbeafe' : '#cfd3be',
    isBrakkesh ? '#8c6d48' : isSpace ? '#7a7262' : '#414438',
    isBrakkesh ? 1.15 : 1.05
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(isBrakkesh ? '#ffefc8' : isSpace ? '#fff8e6' : '#e8dec2', 1.65);
  sun.position.set(w3 * 0.82, 60, d3 * 0.18);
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

  const fill = new THREE.DirectionalLight(isBrakkesh ? '#93c5fd' : '#bae6fd', 0.42);
  fill.position.set(-25, 22, d3);
  scene.add(fill);

  // Ground
  const groundMat = new THREE.MeshStandardMaterial({
    map: createGroundTexture(map.id),
    roughness: 0.92,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w3 + 60, d3 + 60), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(w3 / 2, 0, d3 / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  const outerPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({
      color: isBrakkesh ? '#c9a675' : isSpace ? '#c8b08a' : '#4a4e42',
      roughness: 0.98,
    })
  );
  outerPlane.rotation.x = -Math.PI / 2;
  outerPlane.position.set(w3 / 2, -0.06, d3 / 2);
  scene.add(outerPlane);

  // Materials
  const perimMat = new THREE.MeshStandardMaterial({
    map: isBrakkesh
      ? createBrakkeshWallTexture('BRAKKESH')
      : createIndustrialWallTexture(isSpace, isSpace ? 'HAAVK' : 'NPP-0'),
    roughness: 0.72,
    metalness: isSpace ? 0.18 : 0.08,
  });
  const buildingMat = new THREE.MeshStandardMaterial({
    map: isBrakkesh
      ? createBrakkeshWallTexture('MARKET')
      : createIndustrialWallTexture(isSpace, isSpace ? 'H4' : 'REACTOR'),
    roughness: 0.65,
    metalness: isSpace ? 0.2 : 0.1,
  });
  const limeChamberMat = new THREE.MeshStandardMaterial({
    map: createLimeChamberTexture(),
    roughness: 0.52,
    metalness: 0.15,
  });
  const containerMats = isBrakkesh
    ? [
        new THREE.MeshStandardMaterial({ map: createContainerTexture('#7c5a3a', 'MARKET'), roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ map: createContainerTexture('#556054', 'AHSARAH'), roughness: 0.72 }),
      ]
    : [
        new THREE.MeshStandardMaterial({ map: createContainerTexture('#556054', isSpace ? 'HAAVK-01' : 'NPP', !isSpace), roughness: 0.58, metalness: 0.3 }),
        new THREE.MeshStandardMaterial({ map: createContainerTexture('#475569', isSpace ? 'HAAVK-H4' : 'WARN-02', !isSpace), roughness: 0.56, metalness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: createContainerTexture('#7c4a2d', 'CARGO-07'), roughness: 0.65, metalness: 0.22 }),
      ];

  // Perimeter Walls
  const perimH = 5.0;
  for (const [bx, bz, bw, bd] of [
    [w3 / 2, -0.6, w3 + 2, 1.2],
    [w3 / 2, d3 + 0.6, w3 + 2, 1.2],
    [-0.6, d3 / 2, 1.2, d3 + 2],
    [w3 + 0.6, d3 / 2, 1.2, d3 + 2],
  ] as [number, number, number, number][]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, perimH, bd), perimMat);
    m.position.set(bx, perimH / 2, bz);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }

  // Build map structures
  map.walls.forEach((w, idx) => {
    const bw = w.w * WORLD_SCALE;
    const bd = w.h * WORLD_SCALE;
    const cx = (w.x + w.w / 2) * WORLD_SCALE;
    const cz = (w.y + w.h / 2) * WORLD_SCALE;

    const isContainer = Math.min(w.w, w.h) >= 30 && Math.max(w.w, w.h) <= 210 && !w.label;
    const isCoreWall = w.label === '核心区离心机室';
    const bh = isContainer ? 2.55 : isBrakkesh ? 5.6 : 5.2;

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

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.16, 0.24, bd + 0.16),
      new THREE.MeshStandardMaterial({
        color: isBrakkesh ? '#e2cfa8' : isContainer ? '#334155' : isCoreWall ? '#ea580c' : isSpace ? '#1d4ed8' : '#52525b',
        roughness: 0.55,
      })
    );
    cap.position.set(cx, bh + 0.12, cz);
    cap.castShadow = true;
    scene.add(cap);
  });

  // Animated environment props
  const fires: THREE.Mesh[] = [];
  const heli = createHelicopter();
  heli.group.position.set(w3 / 2, 22, d3 / 2);
  scene.add(heli.group);

  if (isBrakkesh) {
    // Iconic Babel Tower glass skyscraper behind the golden sandstone city!
    const towerMat = new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      metalness: 0.85,
      roughness: 0.18,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.5, roughness: 0.3 });
    const babel = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 11.5, 68, 12), towerMat);
    babel.position.set(w3 * 0.54, 34, -24);
    scene.add(babel);
    for (const fy of [18, 36, 54]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(10.8 - fy * 0.03, 10.8 - fy * 0.03, 1.2, 12), frameMat);
      ring.position.set(w3 * 0.54, fy, -24);
      scene.add(ring);
    }

    // Colorful Overhead Street Bunting Flags (exact vibe from official Brakkesh artwork!)
    const buntingColors = ['#dc2626', '#facc15', '#0d9488', '#ea580c', '#e2e8f0'];
    const ropeMat = new THREE.LineBasicMaterial({ color: '#44403c' });
    const spans: [number, number, number, number][] = [
      [26, 46, 42, 46],
      [42, 24, 72, 24],
      [72, 36, 86, 36],
      [30, 56, 56, 56],
    ];
    for (const [x1, z1, x2, z2] of spans) {
      const pts = [new THREE.Vector3(x1, 7.6, z1), new THREE.Vector3((x1 + x2) / 2, 6.9, (z1 + z2) / 2), new THREE.Vector3(x2, 7.6, z2)];
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ropeMat));
      for (let i = 1; i <= 9; i++) {
        const t = i / 10;
        const fx = THREE.MathUtils.lerp(x1, x2, t);
        const fz = THREE.MathUtils.lerp(z1, z2, t);
        const fy = 7.6 - Math.sin(t * Math.PI) * 0.7 - 0.35;
        const flag = new THREE.Mesh(
          new THREE.PlaneGeometry(0.65, 0.75),
          new THREE.MeshBasicMaterial({ color: buntingColors[i % buntingColors.length], side: THREE.DoubleSide })
        );
        flag.position.set(fx, fy, fz);
        scene.add(flag);
      }
    }

    // Black Skull Ahsarah Faction Flags on poles
    const flagTex = createAhsarahFlagTexture();
    const flagMat = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#292524', metalness: 0.6 });
    for (const [fx, fz] of [[42.5, 21.5], [72.5, 21.5], [27.5, 42.5]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8.2, 6), poleMat);
      pole.position.set(fx, 4.1, fz);
      scene.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), flagMat);
      cloth.position.set(fx + 1.3, 7.1, fz);
      scene.add(cloth);
    }

    // Burning Rubble Fires + Smoke Plumes
    for (const [rx, rz, sc] of [[52, 46, 1.0], [34, 34, 0.85], [82, 54, 1.1]]) {
      const fp = createFirePile(rx, rz, sc);
      scene.add(fp.group);
      fires.push(fp.fire);
    }

    // Armored Truck parked near spawn
    scene.add(createMilitaryTruck(24, 66, 0.45));
  } else if (isSpace) {
    const towerMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55, metalness: 0.28 });
    const blueTrimMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const th = i === 3 ? 38 : 15 + (i % 3) * 9;
      const tw = i === 3 ? 6 : 8 + (i % 2) * 5;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), towerMat);
      tower.position.set(16 + i * 19, th / 2, -16 - (i % 2) * 8);
      scene.add(tower);
      const band = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.3, 1.4, tw + 0.3), blueTrimMat);
      band.position.set(16 + i * 19, th - 3, -16 - (i % 2) * 8);
      scene.add(band);
    }
    scene.add(createMilitaryTruck(24, 70, 0.25));
    scene.add(createMilitaryTruck(94, 58, -0.6));
  } else {
    // Official Nuclear Power Plant (核电站-标杆事件) curved containment dome + fiery breach + smoke!
    const concMat = new THREE.MeshStandardMaterial({ color: '#787b72', roughness: 0.88 });
    const reactor = new THREE.Mesh(new THREE.CylinderGeometry(18, 24, 34, 18, 1, false, 0, Math.PI), concMat);
    reactor.rotation.y = -Math.PI / 2;
    reactor.position.set(w3 * 0.46, 17, -18);
    scene.add(reactor);

    // Massive fiery breach on reactor wall
    const breachFire = createFirePile(w3 * 0.46, -4, 3.2);
    breachFire.group.position.y = 8;
    scene.add(breachFire.group);
    fires.push(breachFire.fire);

    // Cylindrical reactor cooling towers in haze
    for (const tx of [22, 92, 106]) {
      const cooling = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.2, 26, 14), concMat);
      cooling.position.set(tx, 13, -24);
      scene.add(cooling);
      const sm = createFirePile(tx, -24, 1.6);
      sm.group.position.y = 24;
      sm.fire.visible = false;
      scene.add(sm.group);
    }
    scene.add(createMilitaryTruck(26, 62, 0.35));
  }

  // Green Smoke Extraction Beacons
  const extractMarkers: THREE.Group[] = [];
  for (const ex of map.extracts) {
    const grp = new THREE.Group();
    const x3 = to3DX(ex.x);
    const z3 = to3DZ(ex.y);
    const r3 = ex.r * WORLD_SCALE;
    grp.position.set(x3, 0, z3);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r3 * 0.84, r3, 36),
      new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 2.2, 26, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    pillar.position.y = 13;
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

  return {
    extractMarkers,
    animatedProps: {
      helicopter: heli.group,
      rotor: heli.rotor,
      fires,
      heliCenterX: w3 / 2,
      heliCenterZ: d3 / 2,
      heliRadius: 34,
      heliHeight: 24,
    },
  };
}

export function createLootBoxMesh(kind: LootBoxSpec['kind']): THREE.Group {
  if (kind === 'deathbox') return createDeathBoxMesh();
  const grp = new THREE.Group();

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
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#a16207', emissiveIntensity: 0.42, metalness: 0.85, roughness: 0.2 })
    );
    frame.position.set(0, 0.56, 0.45);
    grp.add(frame);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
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
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.82), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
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
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), new THREE.MeshBasicMaterial({ color: '#f59e0b' }));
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

export function createDeathBoxMesh(): THREE.Group {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.42, 0.64),
    new THREE.MeshStandardMaterial({ color: '#3f473e', roughness: 0.62, metalness: 0.35 })
  );
  base.position.y = 0.21;
  base.castShadow = true;
  grp.add(base);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.68), new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.4 }));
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

/**
 * Sculpted Anatomical Humanoid 3D Soldier modeled directly on official Delta Force character art!
 * Replaces boxy cubes with curved limbs, knees, boots, plate carrier, pouches, backpack, FAST helmet & quad-NVGs.
 */
export function createSoldierMesh(
  role: 'enemy' | 'boss' | 'ally',
  tough: boolean
): {
  root: THREE.Group;
  muzzle: THREE.Mesh;
  scanRing: THREE.Mesh;
  legL: THREE.Group;
  legR: THREE.Group;
  hitMats: THREE.MeshStandardMaterial[];
} {
  const root = new THREE.Group();
  const isBoss = role === 'boss';
  const isAlly = role === 'ally';
  const s = isBoss ? 1.18 : 1.0;
  root.scale.set(s, s, s);

  const clothColor = isBoss ? '#2c2523' : isAlly ? '#274c56' : tough ? '#364147' : '#6c624d';
  const vestColor = isBoss ? '#1c1917' : isAlly ? '#173036' : tough ? '#1f2933' : '#4a4335';
  const helmColor = isBoss ? '#292524' : isAlly ? '#3b5c66' : tough ? '#232a2e' : '#574f3f';

  const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.82, metalness: 0.06 });
  const vestMat = new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.65, metalness: 0.25 });
  const helmMat = new THREE.MeshStandardMaterial({ color: helmColor, roughness: 0.48, metalness: 0.35 });
  const gearDarkMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6, metalness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d7ac8a', roughness: 0.72 });
  const hitMats = [clothMat, vestMat, helmMat];

  // Articulated Humanoid Legs (Thigh Capsule + Knee Pad + Calf Capsule + Combat Boot)
  const buildLeg = (lx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 6, 10), clothMat);
    thigh.position.set(0, -0.2, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), gearDarkMat);
    knee.scale.set(0.95, 0.9, 0.65);
    knee.position.set(0, -0.4, 0.08);
    leg.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 6, 10), clothMat);
    calf.position.set(0, -0.6, -0.01);
    calf.castShadow = true;
    leg.add(calf);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.29), gearDarkMat);
    boot.position.set(0, -0.8, 0.06);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const legL = buildLeg(-0.15);
  const legR = buildLeg(0.15);
  root.add(legL, legR);

  // Pelvis & Tactical Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.2, 10), clothMat);
  pelvis.position.y = 0.88;
  root.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.09, 10), gearDarkMat);
  belt.position.y = 0.95;
  root.add(belt);

  // Drop-leg Pistol Holster on right hip
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.12), gearDarkMat);
  holster.position.set(-0.24, 0.72, 0.04);
  root.add(holster);

  // Tapered Athletic Torso + MOLLE Plate Carrier
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 8, 12), clothMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.position.y = 1.24;
  torso.castShadow = true;
  root.add(torso);

  const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.32), vestMat);
  carrier.position.set(0, 1.25, 0.01);
  carrier.castShadow = true;
  root.add(carrier);

  // 3 Front Magazine Pouches
  const pouchMat = new THREE.MeshStandardMaterial({
    color: isAlly ? '#0284c7' : isBoss ? '#7f1d1d' : '#57534e',
    roughness: 0.7,
  });
  for (const px of [-0.13, 0, 0.13]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.08), pouchMat);
    p.position.set(px, 1.12, 0.19);
    root.add(p);
  }

  // Tactical Backpack on back (-Z)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.18), vestMat);
  pack.position.set(0, 1.28, -0.22);
  pack.castShadow = true;
  root.add(pack);

  // Shemagh Scarf / Tactical Collar
  const neckCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.055, 8, 14),
    isAlly ? gearDarkMat : isBoss ? new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.75 }) : new THREE.MeshStandardMaterial({ color: '#b59d78', roughness: 0.9 })
  );
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.y = 1.5;
  root.add(neckCollar);

  // Sculpted Human Head + Half-Face Tactical Balaclava + Comms Headset
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.scale.set(0.92, 1.06, 0.98);
  head.position.set(0, 1.66, 0.01);
  head.castShadow = true;
  root.add(head);

  // Lower face balaclava mask
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.146, 12, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.5), gearDarkMat);
  mask.scale.set(0.94, 1.0, 1.0);
  mask.position.set(0, 1.65, 0.015);
  root.add(mask);

  // Ear-pro tactical headset cups
  for (const sx of [-0.145, 0.145]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 10), gearDarkMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sx, 1.67, 0.0);
    root.add(cup);
  }

  // Headgear Variants modeled on official gallery
  if (isBoss) {
    // Deep Blue Juggernaut Ballistic Helmet + Heavy Clear Visor + Radio Antenna + Pauldrons
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), helmMat);
    dome.position.set(0, 1.69, 0);
    root.add(dome);
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14, 1, true, -0.95, 1.9),
      new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.48, side: THREE.DoubleSide })
    );
    visor.position.set(0, 1.67, 0.02);
    root.add(visor);
    // Crimson Commander Stripe & Gold Pauldrons
    const padMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#92400e', emissiveIntensity: 0.35, metalness: 0.72 });
    for (const sx of [-0.33, 0.33]) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), padMat);
      pad.scale.set(0.85, 0.72, 1.15);
      pad.position.set(sx, 1.43, 0);
      root.add(pad);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), gearDarkMat);
    antenna.position.set(0.24, 1.72, -0.14);
    root.add(antenna);
  } else if (tough || isAlly) {
    // FAST High-Cut Tactical Helmet + Panoramic Quad-NVG Goggles (exact Brakkesh artwork vibe!)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), helmMat);
    dome.position.set(0, 1.69, 0);
    root.add(dome);
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), gearDarkMat);
    mount.position.set(0, 1.78, 0.15);
    root.add(mount);
    for (const nx of [-0.075, -0.025, 0.025, 0.075]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8), gearDarkMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(nx, 1.78, 0.21);
      root.add(tube);
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.016, 8),
        new THREE.MeshBasicMaterial({ color: isAlly ? '#4ade80' : '#ff2a55' })
      );
      lens.position.set(nx, 1.78, 0.262);
      root.add(lens);
    }
  } else {
    // Ahsarah Desert Fighter: Olive Tactical Cap/Helmet + Dark Aviator Sunglasses
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), helmMat);
    cap.position.set(0, 1.69, 0);
    root.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.14), helmMat);
    brim.position.set(0, 1.72, 0.16);
    root.add(brim);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), new THREE.MeshBasicMaterial({ color: '#ff2a55' }));
    shades.position.set(0, 1.68, 0.145);
    root.add(shades);
  }

  // Ally green floating squad chevron
  if (isAlly) {
    const tag = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: '#4ade80' }));
    tag.position.set(0, 2.25, 0);
    root.add(tag);
  }

  // Anatomical Two-Handed Rifle Firing Arms
  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), clothMat);
  rShoulder.position.set(0.29, 1.4, 0);
  const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 6, 8), clothMat);
  rArm.position.set(0.28, 1.24, 0.18);
  rArm.rotation.x = Math.PI * 0.36;
  const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), clothMat);
  lShoulder.position.set(-0.29, 1.4, 0);
  const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 8), clothMat);
  lArm.position.set(-0.08, 1.22, 0.34);
  lArm.rotation.set(Math.PI * 0.44, 0.65, 0.1);
  root.add(rShoulder, rArm, lShoulder, lArm);

  // Multi-Part Tactical Rifle held in firing stance (+Z forward)
  const gunGrp = new THREE.Group();
  gunGrp.position.set(0.22, 1.22, 0.46);
  const gunRec = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.56), gearDarkMat);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), gearDarkMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.015, 0.44);
  const gunMag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.08), gearDarkMat);
  gunMag.position.set(0, -0.11, 0.12);
  gunMag.rotation.x = -0.22;
  const gunOptic = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.12), gearDarkMat);
  gunOptic.position.set(0, 0.08, -0.02);
  gunGrp.add(gunRec, gunBarrel, gunMag, gunOptic);
  root.add(gunGrp);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  muzzle.position.set(0.22, 1.23, 1.15);
  muzzle.visible = false;
  root.add(muzzle);

  // Luna Recon Wallhack Aura
  const scanRing = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 1.18, 4, 8),
    new THREE.MeshBasicMaterial({
      color: isBoss ? '#facc15' : '#ff2a55',
      wireframe: true,
      depthTest: false,
      transparent: true,
      opacity: 0.9,
    })
  );
  scanRing.position.y = 0.96;
  scanRing.renderOrder = 999;
  scanRing.visible = false;
  root.add(scanRing);

  return { root, muzzle, scanRing, legL, legR, hitMats };
}

/** Procedural Weapon Skin Textures modeled on official gallery (`机械工业`, `户外达人`) */
function createWeaponFinishTexture(weaponId: WeaponId): THREE.CanvasTexture | null {
  if (weaponId === 'ak12_mech') {
    // Official Mechanical Industry white/charcoal/gold geometric finish
    return makeProceduralTexture(256, (ctx, w, h) => {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#27272a';
      ctx.fillRect(0, 0, w, 46);
      ctx.fillRect(0, h - 52, w, 52);
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 4;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 28, h);
        ctx.stroke();
      }
      ctx.fillStyle = '#d97706';
      ctx.fillRect(36, 98, 72, 16);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(140, 102, 40, 8);
    });
  }
  if (weaponId === 'm4a1_outdoor') {
    // Official Outdoor Master olive woodland camo
    return makeProceduralTexture(256, (ctx, w, h) => {
      ctx.fillStyle = '#5f6f3b';
      ctx.fillRect(0, 0, w, h);
      const blobs = ['#3f4d27', '#869458', '#2f3524', '#a39562'];
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = blobs[i % blobs.length];
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 14 + Math.random() * 28, 10 + Math.random() * 18, Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  return null;
}

/**
 * High-Detail Multi-Part 3D First-Person Weapon Viewmodel + Sculpted Anatomical Gloved Arms
 * Supports all 11 official-inspired Delta Force weapons!
 */
export function createViewmodel(weaponId: WeaponId): {
  group: THREE.Group;
  muzzleFlash: THREE.Mesh;
  laserBeam: THREE.Mesh;
} {
  const group = new THREE.Group();
  const finishTex = createWeaponFinishTexture(weaponId);

  const isSniper = weaponId === 'awm' || weaponId === 'm700';
  const isLmg = weaponId === 'm250';
  const isSmg = weaponId === 'mp5' || weaponId === 'vector';
  const isOutdoor = weaponId === 'm4a1_outdoor';
  const isMech = weaponId === 'ak12_mech';
  const isK437 = weaponId === 'k437';

  const bodyColors: Record<WeaponId, string> = {
    k437: '#dbe8ea',
    ak12_mech: '#f1f5f9',
    m4a1_outdoor: '#6a7a42',
    asval: '#293038',
    vector: '#cbd5e1',
    scarh: '#c7a96f',
    mp5: '#1f2937',
    akm: '#27272a',
    m250: '#1c1917',
    awm: '#c7a454',
    m700: '#3f4940',
  };
  const accentColors: Record<WeaponId, string> = {
    k437: '#0d9488',
    ak12_mech: '#f59e0b',
    m4a1_outdoor: '#a3e635',
    asval: '#22d3ee',
    vector: '#38bdf8',
    scarh: '#92400e',
    mp5: '#34d399',
    akm: '#92400e',
    m250: '#f43f5e',
    awm: '#facc15',
    m700: '#38bdf8',
  };

  const bodyMat = finishTex
    ? new THREE.MeshStandardMaterial({ map: finishTex, metalness: isMech ? 0.55 : 0.35, roughness: 0.38 })
    : new THREE.MeshStandardMaterial({ color: bodyColors[weaponId], metalness: 0.58, roughness: 0.34 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#11161c', metalness: 0.82, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColors[weaponId], metalness: 0.5, roughness: 0.35 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#b47c44', metalness: 0.78, roughness: 0.3 });
  const gloveWhiteMat = new THREE.MeshStandardMaterial({ color: isOutdoor ? '#5c6648' : '#cde8ec', roughness: 0.58, metalness: 0.08 });
  const gloveBlackMat = new THREE.MeshStandardMaterial({ color: '#181e24', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e2b494', roughness: 0.72 });

  // Upper & Lower Receiver
  const recLen = isSniper ? 0.64 : isSmg ? 0.42 : isLmg ? 0.62 : 0.5;
  const recW = isLmg ? 0.105 : isSniper ? 0.068 : 0.072;
  const upperRec = new THREE.Mesh(new THREE.BoxGeometry(recW, 0.062, recLen), bodyMat);
  upperRec.position.set(0, 0.014, -0.1);
  const lowerRec = new THREE.Mesh(new THREE.BoxGeometry(recW * 0.94, 0.044, recLen * 0.82), isMech ? darkMat : bodyMat);
  lowerRec.position.set(0, -0.028, -0.08);
  group.add(upperRec, lowerRec);

  // Picatinny top rail teeth
  for (let z = -0.28; z <= 0.1; z += 0.045) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(recW * 0.66, 0.01, 0.022), darkMat);
    tooth.position.set(0, 0.049, z);
    group.add(tooth);
  }

  // Handguard + angled foregrip
  const guardLen = isSniper ? 0.38 : isSmg ? 0.2 : 0.32;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(recW * 0.9, isSniper ? 0.062 : 0.078, guardLen),
    isK437 ? accentMat : weaponId === 'akm' ? accentMat : isOutdoor ? bodyMat : darkMat
  );
  guard.position.set(0, -0.002, -recLen * 0.5 - guardLen * 0.4);
  group.add(guard);

  if (!isSniper && !isLmg) {
    const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.052), isOutdoor ? accentMat : darkMat);
    foregrip.position.set(0, -0.065, -recLen * 0.5 - 0.16);
    foregrip.rotation.x = 0.38;
    group.add(foregrip);
  }

  // Barrel & muzzle (integral fat suppressor for AS Val, bronze brake for M4A1 Outdoor Master!)
  const barrelLen = isSniper ? 0.56 : weaponId === 'asval' ? 0.4 : 0.26;
  const barrelRad = weaponId === 'asval' ? 0.028 : 0.015;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(barrelRad, barrelRad, barrelLen, 12), darkMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, -recLen * 0.5 - guardLen - barrelLen * 0.2);
  group.add(barrel);

  const muzzleTip = new THREE.Mesh(
    new THREE.CylinderGeometry(isOutdoor ? 0.024 : 0.028, isOutdoor ? 0.02 : 0.028, isOutdoor ? 0.12 : 0.2, 12),
    isOutdoor ? bronzeMat : darkMat
  );
  muzzleTip.rotation.x = Math.PI / 2;
  muzzleTip.position.set(0, 0.012, -recLen * 0.5 - guardLen - barrelLen * 0.5 - 0.08);
  group.add(muzzleTip);

  // Magazine silhouette tailored per weapon
  const mag = new THREE.Mesh(
    isLmg
      ? new THREE.BoxGeometry(0.15, 0.14, 0.15)
      : isSniper
        ? new THREE.BoxGeometry(0.044, 0.1, 0.095)
        : weaponId === 'vector'
          ? new THREE.BoxGeometry(0.04, 0.21, 0.06)
          : new THREE.BoxGeometry(0.044, 0.2, 0.075),
    isMech ? bodyMat : isOutdoor ? bronzeMat : darkMat
  );
  mag.position.set(0, -0.115, weaponId === 'vector' ? -0.17 : -0.12);
  if (!isLmg && !isSniper) mag.rotation.x = weaponId === 'vector' ? -0.22 : 0.22;
  group.add(mag);

  // M4A1 Outdoor Master signature green pressure gauge & hose on receiver side!
  if (isOutdoor) {
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 12), bronzeMat);
    gauge.rotation.z = Math.PI / 2;
    gauge.position.set(-0.046, 0.02, -0.02);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 6), new THREE.MeshBasicMaterial({ color: '#84cc16' }));
    tube.rotation.x = Math.PI / 2;
    tube.position.set(-0.046, 0.015, -0.14);
    group.add(gauge, tube);
  }

  // Top Optic: AWM/M700 Sniper Scope vs M4A1 LPVO Piggyback Scope vs Raised Holographic Sight
  if (isSniper || isOutdoor || weaponId === 'scarh') {
    const scopeColor = isOutdoor ? '#5f6f3b' : '#11161c';
    const scMat = new THREE.MeshStandardMaterial({ color: scopeColor, metalness: 0.72, roughness: 0.3 });
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.04, 0.16), darkMat);
    mount.position.set(0, 0.062, -0.06);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, isSniper ? 0.34 : 0.24, 14), scMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.098, -0.08);
    // Narrow end toward eye (+Z), flared objective bell forward (-Z)
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.024, isSniper ? 0.036 : 0.03, 0.12, 14), scMat);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.098, isSniper ? -0.27 : -0.21);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(isSniper ? 0.035 : 0.029, 0.0032, 8, 18), accentMat);
    ring.position.set(0, 0.098, isSniper ? -0.328 : -0.268);
    group.add(mount, tube, bell, ring);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.026, 0.11), darkMat);
    base.position.set(0, 0.06, -0.05);
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.058, 0.082), darkMat);
    fL.position.set(-0.028, 0.096, -0.05);
    const fR = fL.clone();
    fR.position.x = 0.028;
    const fT = new THREE.Mesh(new THREE.BoxGeometry(0.063, 0.007, 0.082), darkMat);
    fT.position.set(0, 0.125, -0.05);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.049, 0.05),
      new THREE.MeshBasicMaterial({ color: accentColors[weaponId], transparent: true, opacity: 0.12, side: THREE.DoubleSide })
    );
    glass.position.set(0, 0.096, -0.05);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 8), new THREE.MeshBasicMaterial({ color: accentColors[weaponId] }));
    dot.position.set(0, 0.096, -0.05);
    group.add(base, fL, fR, fT, glass, dot);
  }

  // Side PEQ-15 Laser Module + Faint 3D Laser Beam
  const peq = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.095), darkMat);
  peq.position.set(recW * 0.5 + 0.012, 0.024, -0.34);
  group.add(peq);

  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.0022, 6.5, 6),
    new THREE.MeshBasicMaterial({ color: isSniper ? '#f43f5e' : accentColors[weaponId], transparent: true, opacity: 0.24, depthWrite: false })
  );
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.position.set(recW * 0.5 + 0.02, 0.024, -3.6);
  laserBeam.visible = !isSniper;
  group.add(laserBeam);

  // Seamless Connected Anatomical Arms & Fingerless Tactical Gloves
  const addArmSegment = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.01, len - radius * 1.4), 6, 10), mat);
    mesh.position.copy(p1).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(mesh);
  };

  // Right arm gripping pistol grip seamlessly
  const rShoulderPt = new THREE.Vector3(0.16, -0.22, 0.28);
  const rWristPt = new THREE.Vector3(0.028, -0.072, 0.03);
  addArmSegment(rShoulderPt, rWristPt, 0.042, gloveBlackMat);
  const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), gloveWhiteMat);
  rGlove.scale.set(0.92, 0.86, 1.15);
  rGlove.position.copy(rWristPt);
  const rFingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.03, 4, 6), skinMat);
  rFingers.position.set(0.015, -0.046, -0.02);
  rFingers.rotation.z = Math.PI / 2;
  group.add(rGlove, rFingers);

  // Left support arm gripping handguard seamlessly (no floating sleeve gap!)
  const lShoulderPt = new THREE.Vector3(-0.24, -0.24, 0.14);
  const lWristPt = new THREE.Vector3(-0.046, -0.034, -0.27);
  addArmSegment(lShoulderPt, lWristPt, 0.04, gloveBlackMat);
  const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), gloveWhiteMat);
  lGlove.scale.set(1.0, 0.78, 1.18);
  lGlove.position.copy(lWristPt);
  const lThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.03, 4, 6), skinMat);
  lThumb.position.set(-0.02, -0.004, -0.28);
  lThumb.rotation.z = 0.85;
  group.add(lGlove, lThumb);

  // Muzzle flash star
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(isSniper ? 0.12 : 0.08, 0),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.92 })
  );
  muzzleFlash.position.set(0, 0.012, -recLen * 0.5 - guardLen - barrelLen * 0.5 - 0.22);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, muzzleFlash, laserBeam };
}
