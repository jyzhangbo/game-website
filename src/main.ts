import './style.css';
import { RaidenGame } from './game';
import { getShipDef, SHIP_CATALOG, UPGRADE_META } from './progression';
import { drawBullet, drawHangarMegaBeam, drawShipSprite } from './renderer';
import { preloadSprites, setupHiDpiCanvas } from './sprites';
import { getStageDef, STAGE_CATALOG } from './stages';
import { Bullet, HudSnapshot, ShipId, UpgradeKey } from './types';

preloadSprites();

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud') as HTMLDivElement;
const screenStart = document.getElementById('screen-start') as HTMLDivElement;
const screenHangar = document.getElementById('screen-hangar') as HTMLDivElement;
const screenPause = document.getElementById('screen-pause') as HTMLDivElement;
const screenVictory = document.getElementById('screen-victory') as HTMLDivElement;
const screenGameOver = document.getElementById('screen-gameover') as HTMLDivElement;

const hudScore = document.getElementById('hud-score') as HTMLSpanElement;
const hudCoins = document.getElementById('hud-coins') as HTMLSpanElement;
const hudStageLabel = document.getElementById('hud-stage-label') as HTMLSpanElement;
const hudStageProg = document.getElementById('hud-stage-prog') as HTMLDivElement;
const hudStageName = document.getElementById('hud-stage-name') as HTMLSpanElement;
const hudHp = document.getElementById('hud-hp') as HTMLDivElement;
const hudPower = document.getElementById('hud-power') as HTMLSpanElement;
const hudBombs = document.getElementById('hud-bombs') as HTMLSpanElement;
const bossBarWrap = document.getElementById('boss-bar-wrap') as HTMLDivElement;
const bossBarLabel = document.getElementById('boss-bar-label') as HTMLDivElement;
const bossBarFill = document.getElementById('boss-bar-fill') as HTMLDivElement;

const menuShipName = document.getElementById('menu-ship-name') as HTMLSpanElement;
const menuCombatPower = document.getElementById('menu-combat-power') as HTMLSpanElement;
const menuCoins = document.getElementById('menu-coins') as HTMLSpanElement;
const menuPreviewCanvas = document.getElementById('menu-preview-canvas') as HTMLCanvasElement;
const MENU_PREVIEW_W = 380;
const MENU_PREVIEW_H = 140;
const { ctx: menuPreviewCtx, dpr: menuPreviewDpr } = setupHiDpiCanvas(
  menuPreviewCanvas,
  MENU_PREVIEW_W,
  MENU_PREVIEW_H
);

// Stage selector elements
const menuStagePills = document.getElementById('menu-stage-pills') as HTMLDivElement;
const menuStageTitle = document.getElementById('menu-stage-title') as HTMLDivElement;
const menuStageMech = document.getElementById('menu-stage-mech') as HTMLDivElement;
const menuStageStars = document.getElementById('menu-stage-stars') as HTMLDivElement;
const menuStageRec = document.getElementById('menu-stage-rec') as HTMLDivElement;
const menuStageDesc = document.getElementById('menu-stage-desc') as HTMLSpanElement;
const menuStageReward = document.getElementById('menu-stage-reward') as HTMLSpanElement;

// Victory elements
const victoryStageSub = document.getElementById('victory-stage-sub') as HTMLParagraphElement;
const victoryScore = document.getElementById('victory-score') as HTMLSpanElement;
const victoryRunCoins = document.getElementById('victory-run-coins') as HTMLSpanElement;
const victoryBonusCoins = document.getElementById('victory-bonus-coins') as HTMLSpanElement;
const victoryTotalCoins = document.getElementById('victory-total-coins') as HTMLElement;
const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement;
const btnVictoryHangar = document.getElementById('btn-victory-hangar') as HTMLButtonElement;
const btnVictoryMenu = document.getElementById('btn-victory-menu') as HTMLButtonElement;

// GameOver elements
const finalScore = document.getElementById('final-score') as HTMLSpanElement;
const finalStage = document.getElementById('final-stage') as HTMLSpanElement;
const finalRunCoins = document.getElementById('final-run-coins') as HTMLSpanElement;
const finalTotalCoins = document.getElementById('final-total-coins') as HTMLElement;

const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const btnOpenHangar = document.getElementById('btn-open-hangar') as HTMLButtonElement;
const btnCloseHangar = document.getElementById('btn-close-hangar') as HTMLButtonElement;
const btnGameoverHangar = document.getElementById('btn-gameover-hangar') as HTMLButtonElement;
const btnGameoverMenu = document.getElementById('btn-gameover-menu') as HTMLButtonElement;
const btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
const btnRestartPause = document.getElementById('btn-restart-pause') as HTMLButtonElement;
const btnMenuPause = document.getElementById('btn-menu-pause') as HTMLButtonElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

// Warehouse / Hangar elements
const hangarCoinsEl = document.getElementById('hangar-coins') as HTMLSpanElement;
const whCombatPowerEl = document.getElementById('wh-combat-power') as HTMLElement;
const whDmgMulEl = document.getElementById('wh-dmg-mul') as HTMLElement;
const previewCanvas = document.getElementById('hangar-preview-canvas') as HTMLCanvasElement;
const HANGAR_PREVIEW_W = 430;
const HANGAR_PREVIEW_H = 265;
const { ctx: previewCtx, dpr: previewDpr } = setupHiDpiCanvas(
  previewCanvas,
  HANGAR_PREVIEW_W,
  HANGAR_PREVIEW_H
);

const previewShipName = document.getElementById('preview-ship-name') as HTMLDivElement;
const previewShipTag = document.getElementById('preview-ship-tag') as HTMLDivElement;
const previewShipDesc = document.getElementById('preview-ship-desc') as HTMLDivElement;
const shipDots = document.getElementById('ship-dots') as HTMLDivElement;
const btnPrevShip = document.getElementById('btn-prev-ship') as HTMLButtonElement;
const btnNextShip = document.getElementById('btn-next-ship') as HTMLButtonElement;
const btnShipAction = document.getElementById('btn-ship-action') as HTMLButtonElement;
const btnResetSave = document.getElementById('btn-reset-save') as HTMLButtonElement;
const upgradeList = document.getElementById('upgrade-list') as HTMLDivElement;

const statAtkVal = document.getElementById('stat-atk-val') as HTMLSpanElement;
const statAtkFill = document.getElementById('stat-atk-fill') as HTMLDivElement;
const statHpVal = document.getElementById('stat-hp-val') as HTMLSpanElement;
const statHpFill = document.getElementById('stat-hp-fill') as HTMLDivElement;
const statSpdVal = document.getElementById('stat-spd-val') as HTMLSpanElement;
const statSpdFill = document.getElementById('stat-spd-fill') as HTMLDivElement;
const statBombVal = document.getElementById('stat-bomb-val') as HTMLSpanElement;
const statBombFill = document.getElementById('stat-bomb-fill') as HTMLDivElement;

let lastHpRendered = -1;
let lastMaxHpRendered = -1;
let hangarOpen = false;
let hangarSelectedShip: ShipId = 'falcon';
let lastClearedStageId = 1;

function computeShipStats(shipId: ShipId) {
  const def = getShipDef(shipId);
  const upg = game.progression.getUpgrades(shipId);
  const atk = Math.round(1200 * def.baseDamageMul * (1 + upg.firepower * 0.1));
  const hp = (def.baseHp + upg.armor) * 1000;
  const spd = def.baseSpeed + upg.engine * 18;
  const bomb = Math.round((def.baseBombs + upg.bomb) * 1000 * (1 + upg.bomb * 0.25));
  const combatPower = Math.round(atk * 1.65 + hp * 0.55 + spd * 2.2 + bomb * 0.55);
  const dmgPct = Math.round(def.baseDamageMul * (1 + upg.firepower * 0.1) * 100);
  return { atk, hp, spd, bomb, combatPower, dmgPct };
}

const game = new RaidenGame(canvas, (snap: HudSnapshot) => {
  hudScore.textContent = snap.score.toLocaleString();
  hudCoins.textContent = `💎 ${snap.coins.toLocaleString()}`;
  hudStageLabel.textContent =
    snap.bossHpRatio !== null ? `STAGE ${snap.stageId} · BOSS` : `STAGE ${snap.stageId}`;
  hudStageProg.style.width = `${Math.round(snap.stageProgress * 100)}%`;
  hudStageName.textContent = snap.stageName;
  hudPower.textContent = snap.power >= 5 ? 'MAX' : `LV.${snap.power}`;
  hudBombs.textContent = String(snap.bombs);
  btnMute.textContent = snap.muted ? '🔇' : '🔊';

  menuShipName.textContent = snap.shipName;
  menuCoins.textContent = snap.coins.toLocaleString();

  if (snap.hp !== lastHpRendered || snap.maxHp !== lastMaxHpRendered) {
    lastHpRendered = snap.hp;
    lastMaxHpRendered = snap.maxHp;
    hudHp.innerHTML = '';
    for (let i = 0; i < snap.maxHp; i++) {
      const pip = document.createElement('span');
      pip.className = i < snap.hp ? 'hp-pip active' : 'hp-pip';
      hudHp.appendChild(pip);
    }
  }

  if (snap.bossHpRatio !== null) {
    bossBarWrap.classList.remove('hidden');
    bossBarLabel.textContent = `⚠ WARNING // ${snap.bossName} ⚠`;
    bossBarFill.style.width = `${(snap.bossHpRatio * 100).toFixed(1)}%`;
  } else {
    bossBarWrap.classList.add('hidden');
  }

  hud.classList.toggle('hidden', snap.state === 'menu');
  screenStart.classList.toggle('hidden', snap.state !== 'menu' || hangarOpen);
  screenPause.classList.toggle('hidden', snap.state !== 'paused');
  screenVictory.classList.toggle('hidden', snap.state !== 'victory' || hangarOpen);
  screenGameOver.classList.toggle('hidden', snap.state !== 'gameover' || hangarOpen);

  if (snap.state === 'victory') {
    lastClearedStageId = snap.stageId;
    victoryStageSub.textContent = `已突破 第 ${snap.stageId} 关「${snap.stageName}」· 击毁 ${snap.bossName}`;
    victoryScore.textContent = snap.score.toLocaleString();
    victoryRunCoins.textContent = `+${snap.runCoins.toLocaleString()}`;
    victoryBonusCoins.textContent = `+${snap.clearBonusCoins.toLocaleString()}`;
    victoryTotalCoins.textContent = snap.coins.toLocaleString();

    const hasNext = snap.stageId < STAGE_CATALOG.length;
    btnNextStage.textContent = hasNext
      ? `挑战下一关 · STAGE ${snap.stageId + 1}`
      : `再次挑战终极圣殿 · STAGE ${STAGE_CATALOG.length}`;
  }

  if (snap.state === 'gameover') {
    finalScore.textContent = snap.score.toLocaleString();
    finalStage.textContent = `第 ${snap.stageId} 关`;
    finalRunCoins.textContent = `+${snap.runCoins.toLocaleString()}`;
    finalTotalCoins.textContent = snap.coins.toLocaleString();
  }
});

function renderStageSelector(): void {
  const unlocked = game.progression.getUnlockedStage();
  const selected = game.progression.getSelectedStage();
  const stage = getStageDef(selected);
  const myPower = computeShipStats(game.progression.getSelectedShip()).combatPower;

  menuCombatPower.textContent = myPower.toLocaleString();

  menuStagePills.innerHTML = '';
  for (const s of STAGE_CATALOG) {
    const isLocked = s.id > unlocked;
    const pill = document.createElement('button');
    pill.className = `stage-pill${s.id === selected ? ' active' : ''}${isLocked ? ' locked' : ''}`;
    pill.textContent = isLocked ? `🔒 ${s.id}` : `第${s.id}关`;
    pill.disabled = isLocked;
    if (!isLocked) {
      pill.addEventListener('click', () => {
        game.progression.selectStage(s.id);
        game.refreshHud();
        renderStageSelector();
      });
    }
    menuStagePills.appendChild(pill);
  }

  menuStageTitle.textContent = `第 ${stage.id} 关 · ${stage.name}`;
  menuStageMech.textContent = stage.mechanicsTag;
  menuStageStars.textContent =
    stage.difficultyStars <= 5
      ? '★'.repeat(stage.difficultyStars) + '☆'.repeat(5 - stage.difficultyStars)
      : `🔥 炼狱 LV.${stage.difficultyStars}`;

  const powerOk = myPower >= stage.recommendedPower * 0.85;
  menuStageRec.className = `stage-rec ${powerOk ? 'ok' : 'warn'}`;
  menuStageRec.textContent = `推荐战力 ${stage.recommendedPower.toLocaleString()}${powerOk ? ' ✓' : ' ⚠'}`;

  menuStageDesc.textContent = stage.description;
  const cleared = game.progression.isStageCleared(stage.id);
  menuStageReward.textContent = cleared
    ? `重复 +${stage.repeatRewardCoins}💎`
    : `首通 +${stage.clearRewardCoins}💎`;
  btnStart.textContent = `开始出击 · STAGE ${stage.id}`;
}
renderStageSelector();

// ---- Live HiDPI Preview Animation (Menu + Warehouse) ----
let previewTime = 0;
let previewFireCd = 0;
let previewBullets: Bullet[] = [];

function spawnPreviewSalvo(shipId: ShipId, cx: number, cy: number): void {
  const upg = game.progression.getUpgrades(shipId);
  const fp = upg.firepower;

  const push = (
    ox: number,
    oy: number,
    vx: number,
    vy: number,
    kind: Bullet['kind'],
    color: string,
    glow: string
  ) => {
    previewBullets.push({
      x: cx + ox,
      y: cy + oy,
      vx,
      vy,
      radius: kind === 'starbeam' ? 7 : 4.2,
      damage: 1,
      fromPlayer: true,
      color,
      glow,
      kind,
    });
  };

  if (shipId === 'falcon') {
    push(-11, -24, 0, -340, 'vulcan', '#38bdf8', '#38bdf8');
    push(11, -24, 0, -340, 'vulcan', '#38bdf8', '#38bdf8');
    if (fp >= 1) {
      push(-18, -12, -55, -310, 'plasma', '#7dd3fc', '#38bdf8');
      push(18, -12, 55, -310, 'plasma', '#7dd3fc', '#38bdf8');
    }
  } else if (shipId === 'raptor') {
    push(-14, -24, 0, -360, 'flame', '#f97316', '#fb923c');
    push(14, -24, 0, -360, 'flame', '#f97316', '#fb923c');
    push(0, -30, 0, -400, 'laser', '#facc15', '#f97316');
    push(-24, -10, -75, -320, 'flame', '#ef4444', '#f97316');
    push(24, -10, 75, -320, 'flame', '#ef4444', '#f97316');
  } else if (shipId === 'phantom') {
    push(-16, -20, -50, -350, 'plasma', '#c084fc', '#a855f7');
    push(16, -20, 50, -350, 'plasma', '#c084fc', '#a855f7');
    push(-26, -10, -105, -320, 'plasma', '#e879f9', '#a855f7');
    push(26, -10, 105, -320, 'plasma', '#e879f9', '#a855f7');
  } else if (shipId === 'valkyrie') {
    push(-18, -24, -35, -380, 'plasma', '#38bdf8', '#7dd3fc');
    push(18, -24, 35, -380, 'plasma', '#38bdf8', '#7dd3fc');
    push(-52, -14, -14, -390, 'plasma', '#e879f9', '#d946ef');
    push(52, -14, 14, -390, 'plasma', '#e879f9', '#d946ef');
    push(-28, -10, -100, -330, 'plasma', '#facc15', '#f97316');
    push(28, -10, 100, -330, 'plasma', '#facc15', '#f97316');
  } else if (shipId === 'frostdragon') {
    push(-18, -22, -45, -390, 'ice_shard', '#67e8f9', '#22d3ee');
    push(18, -22, 45, -390, 'ice_shard', '#67e8f9', '#22d3ee');
    push(-54, -12, -15, -400, 'ice_shard', '#a5f3fc', '#38bdf8');
    push(54, -12, 15, -400, 'ice_shard', '#a5f3fc', '#38bdf8');
    push(-30, -10, -110, -340, 'ice_shard', '#38bdf8', '#0284c7');
    push(30, -10, 110, -340, 'ice_shard', '#38bdf8', '#0284c7');
  } else if (shipId === 'seraphim') {
    push(-18, -26, -32, -410, 'flame', '#fde047', '#f97316');
    push(18, -26, 32, -410, 'flame', '#fde047', '#f97316');
    push(-58, -16, -12, -410, 'flame', '#fde047', '#f97316');
    push(58, -16, 12, -410, 'flame', '#fde047', '#f97316');
    push(-30, -10, -115, -350, 'flame', '#f43f5e', '#fb923c');
    push(30, -10, 115, -350, 'flame', '#f43f5e', '#fb923c');
  } else {
    // 创世星皇 (center continuous prism beam drawn by drawHangarMegaBeam)
    push(-18, -24, -35, -420, 'plasma', '#38bdf8', '#7dd3fc');
    push(18, -24, 35, -420, 'plasma', '#e879f9', '#f0abfc');
    push(-46, -20, -10, -420, 'plasma', '#38bdf8', '#38bdf8');
    push(46, -20, 10, -420, 'plasma', '#38bdf8', '#38bdf8');
    push(-68, -4, -18, -410, 'plasma', '#facc15', '#facc15');
    push(68, -4, 18, -410, 'plasma', '#facc15', '#facc15');
    push(-30, -10, -110, -350, 'plasma', '#34d399', '#6ee7b7');
    push(30, -10, 110, -350, 'plasma', '#f43f5e', '#fb7185');
  }
}

function drawPreviewBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#040819');
  g.addColorStop(0.6, '#0b1636');
  g.addColorStop(1, '#102044');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const pg = ctx.createRadialGradient(55, 22, 10, 42, 18, 92);
  pg.addColorStop(0, '#475569');
  pg.addColorStop(0.55, '#1e293b');
  pg.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(42, 18, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
  for (let i = 0; i < 28; i++) {
    const sx = (i * 67 + 19) % w;
    const sy = (i * 43 + time * (18 + (i % 4) * 12)) % h;
    const sz = i % 3 === 0 ? 2 : 1.2;
    ctx.fillRect(sx, sy, sz, sz);
  }
}

function tickStagePreviews(): void {
  const dt = 1 / 60;
  previewTime += dt;

  if (hangarOpen) {
    previewCtx.setTransform(previewDpr, 0, 0, previewDpr, 0, 0);
    const w = HANGAR_PREVIEW_W;
    const h = HANGAR_PREVIEW_H;
    const cx = w / 2;
    const cy = h * 0.52;
    const upg = game.progression.getUpgrades(hangarSelectedShip);

    previewFireCd -= dt;
    if (previewFireCd <= 0) {
      spawnPreviewSalvo(hangarSelectedShip, cx, cy);
      previewFireCd = 0.24;
    }

    drawPreviewBackdrop(previewCtx, w, h, previewTime);
    drawHangarMegaBeam(previewCtx, hangarSelectedShip, cx, cy, previewTime, upg.firepower);

    for (const b of previewBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      drawBullet(previewCtx, b);
    }
    previewBullets = previewBullets.filter((b) => b.y > -40);

    previewCtx.save();
    previewCtx.translate(cx, cy + Math.sin(previewTime * 2.8) * 3.5);
    drawShipSprite(
      previewCtx,
      hangarSelectedShip,
      previewTime,
      Math.sin(previewTime * 1.4) * 0.18,
      false,
      5,
      1.12
    );
    previewCtx.restore();
  } else if (game.getState() === 'menu') {
    menuPreviewCtx.setTransform(menuPreviewDpr, 0, 0, menuPreviewDpr, 0, 0);
    const w = MENU_PREVIEW_W;
    const h = MENU_PREVIEW_H;
    const cx = w / 2;
    const cy = h * 0.62;
    const shipId = game.progression.getSelectedShip();
    const upg = game.progression.getUpgrades(shipId);

    drawPreviewBackdrop(menuPreviewCtx, w, h, previewTime);
    drawHangarMegaBeam(menuPreviewCtx, shipId, cx, cy, previewTime, upg.firepower);

    menuPreviewCtx.save();
    menuPreviewCtx.translate(cx, cy + Math.sin(previewTime * 3) * 3);
    drawShipSprite(menuPreviewCtx, shipId, previewTime, Math.sin(previewTime * 1.5) * 0.2, false, 5, 0.94);
    menuPreviewCtx.restore();
  }

  requestAnimationFrame(tickStagePreviews);
}
tickStagePreviews();

// ---- Warehouse / Hangar UI Rendering ----
function renderHangarUI(): void {
  const coins = game.progression.getCoins();
  const def = getShipDef(hangarSelectedShip);
  const owned = game.progression.isOwned(hangarSelectedShip);
  const equipped = game.progression.getSelectedShip() === hangarSelectedShip;
  const stats = computeShipStats(hangarSelectedShip);

  hangarCoinsEl.textContent = coins.toLocaleString();
  whCombatPowerEl.textContent = stats.combatPower.toLocaleString();
  whDmgMulEl.textContent = `${stats.dmgPct}%`;

  previewShipName.textContent = def.name;
  previewShipTag.textContent = def.weaponTag;
  previewShipDesc.textContent = `${def.description}${def.startShield ? ' · 开局自带能量护盾' : ''}`;

  statAtkVal.textContent = stats.atk.toLocaleString();
  statAtkFill.style.width = `${Math.min(100, (stats.atk / 6000) * 100).toFixed(1)}%`;

  statHpVal.textContent = stats.hp.toLocaleString();
  statHpFill.style.width = `${Math.min(100, (stats.hp / 10000) * 100).toFixed(1)}%`;

  statSpdVal.textContent = String(stats.spd);
  statSpdFill.style.width = `${Math.min(100, (stats.spd / 540) * 100).toFixed(1)}%`;

  statBombVal.textContent = stats.bomb.toLocaleString();
  statBombFill.style.width = `${Math.min(100, (stats.bomb / 12500) * 100).toFixed(1)}%`;

  shipDots.innerHTML = '';
  for (const ship of SHIP_CATALOG) {
    const dot = document.createElement('button');
    dot.className = `ship-dot${ship.id === hangarSelectedShip ? ' active' : ''}`;
    dot.title = ship.name;
    dot.addEventListener('click', () => {
      hangarSelectedShip = ship.id;
      previewBullets = [];
      renderHangarUI();
    });
    shipDots.appendChild(dot);
  }

  btnShipAction.className = 'mecha-btn wh-main-btn';
  if (equipped) {
    btnShipAction.classList.add('steel');
    btnShipAction.textContent = '✓ 当前出战中';
    btnShipAction.disabled = true;
  } else if (owned) {
    btnShipAction.classList.add('primary');
    btnShipAction.textContent = `出战【${def.name}】`;
    btnShipAction.disabled = false;
  } else {
    btnShipAction.classList.add('gold');
    btnShipAction.textContent =
      coins >= def.price
        ? `💎 ${def.price} 购买【${def.name}】`
        : `💎 需 ${def.price}（差 ${def.price - coins}）`;
    btnShipAction.disabled = coins < def.price;
  }

  const upg = game.progression.getUpgrades(hangarSelectedShip);
  upgradeList.innerHTML = '';
  const keys: UpgradeKey[] = ['firepower', 'armor', 'engine', 'bomb'];

  for (const key of keys) {
    const meta = UPGRADE_META[key];
    const lvl = upg[key];
    const maxed = lvl >= meta.maxLevel;
    const cost = game.progression.getUpgradeCost(hangarSelectedShip, key);

    const slot = document.createElement('button');
    slot.className = `equip-slot${maxed ? ' maxed' : ''}`;
    slot.title = `${meta.label}：${meta.effectText(lvl)}`;

    const lvlText = maxed ? 'MAX' : `Lv.${lvl}/${meta.maxLevel}`;
    const costHtml = !owned
      ? `<span class="equip-cost locked">未解锁</span>`
      : maxed
        ? `<span class="equip-cost max">已满级</span>`
        : `<span class="equip-cost">💎 ${cost}</span>`;

    slot.innerHTML = `
      <span class="equip-icon">${meta.icon}</span>
      <span class="equip-name">${meta.label}</span>
      <span class="equip-lvl">${lvlText}</span>
      ${costHtml}
    `;

    slot.disabled = !owned || maxed || coins < cost;
    if (owned && !maxed) {
      slot.addEventListener('click', () => {
        if (game.progression.buyUpgrade(hangarSelectedShip, key)) {
          game.sound.unlock();
          game.sound.playUpgrade();
          game.refreshHud();
          renderStageSelector();
          renderHangarUI();
        }
      });
    }

    upgradeList.appendChild(slot);
  }
}

function cycleShip(delta: number): void {
  const idx = SHIP_CATALOG.findIndex((s) => s.id === hangarSelectedShip);
  const next = (idx + delta + SHIP_CATALOG.length) % SHIP_CATALOG.length;
  hangarSelectedShip = SHIP_CATALOG[next].id;
  previewBullets = [];
  renderHangarUI();
}

function openHangar(): void {
  hangarOpen = true;
  hangarSelectedShip = game.progression.getSelectedShip();
  previewBullets = [];
  screenHangar.classList.remove('hidden');
  screenStart.classList.add('hidden');
  screenGameOver.classList.add('hidden');
  screenVictory.classList.add('hidden');
  renderHangarUI();
}

function closeHangar(): void {
  hangarOpen = false;
  screenHangar.classList.add('hidden');
  renderStageSelector();
  game.refreshHud();
}

btnPrevShip.addEventListener('click', () => cycleShip(-1));
btnNextShip.addEventListener('click', () => cycleShip(1));

btnShipAction.addEventListener('click', () => {
  game.sound.unlock();
  if (game.progression.isOwned(hangarSelectedShip)) {
    game.progression.selectShip(hangarSelectedShip);
    game.sound.playPowerUp();
  } else if (game.progression.buyShip(hangarSelectedShip)) {
    game.sound.playUpgrade();
  }
  game.refreshHud();
  renderStageSelector();
  renderHangarUI();
});

btnOpenHangar.addEventListener('click', openHangar);
btnGameoverHangar.addEventListener('click', openHangar);
btnVictoryHangar.addEventListener('click', openHangar);
btnCloseHangar.addEventListener('click', closeHangar);

btnResetSave.addEventListener('click', () => {
  if (!window.confirm('确定要清空所有星币、已解锁战机与关卡进度，从零开始体验新平衡吗？')) {
    return;
  }
  game.progression.resetAll();
  hangarSelectedShip = 'falcon';
  previewBullets = [];
  game.refreshHud();
  renderStageSelector();
  renderHangarUI();
});

btnNextStage.addEventListener('click', () => {
  const nextStage = Math.min(STAGE_CATALOG.length, lastClearedStageId + 1);
  game.progression.selectStage(nextStage);
  renderStageSelector();
  game.startNewGame(nextStage);
});

btnVictoryMenu.addEventListener('click', () => {
  const nextStage = Math.min(STAGE_CATALOG.length, lastClearedStageId + 1);
  game.progression.selectStage(nextStage);
  game.returnToMenu();
  renderStageSelector();
});

btnGameoverMenu.addEventListener('click', () => {
  game.returnToMenu();
  renderStageSelector();
});

btnStart.addEventListener('click', () => game.startNewGame());
btnResume.addEventListener('click', () => game.resume());
btnRestartPause.addEventListener('click', () => game.startNewGame());
btnMenuPause.addEventListener('click', () => {
  game.returnToMenu();
  renderStageSelector();
});
btnRestart.addEventListener('click', () => game.startNewGame());
btnPause.addEventListener('click', () => {
  if (game.getState() === 'playing') game.pause();
  else if (game.getState() === 'paused') game.resume();
});
btnMute.addEventListener('click', () => {
  game.sound.toggleMute();
  btnMute.textContent = game.sound.isMuted() ? '🔇' : '🔊';
});
