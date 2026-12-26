import './style.css';
import { ARMORS, MAPS, OPERATORS, RARITY_STYLE, WEAPONS } from './data';
import { DeltaGame3D, DeltaHudSnapshot } from './game';

const canvas = document.getElementById('delta-canvas') as HTMLCanvasElement;
const minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
const hudEl = document.getElementById('hud') as HTMLDivElement;
const lobbyEl = document.getElementById('screen-lobby') as HTMLDivElement;
const resultEl = document.getElementById('screen-result') as HTMLDivElement;
const pauseLockEl = document.getElementById('pause-lock-overlay') as HTMLDivElement;
const damageVignette = document.getElementById('damage-vignette') as HTMLDivElement;
const sniperScopeEl = document.getElementById('sniper-scope-overlay') as HTMLDivElement;
const scopeInfoEl = document.getElementById('scope-info') as HTMLDivElement;
const squadMarkersEl = document.getElementById('squad-world-markers') as HTMLDivElement;

const fpsCrosshair = document.getElementById('fps-crosshair') as HTMLDivElement;
const hitMarkerEl = document.getElementById('hit-marker') as HTMLDivElement;

const hudTimer = document.getElementById('hud-timer') as HTMLSpanElement;
const hudZone = document.getElementById('hud-zone') as HTMLSpanElement;
const compassStrip = document.getElementById('compass-strip') as HTMLDivElement;
const compassHeading = document.getElementById('compass-heading') as HTMLDivElement;
const extractBanner = document.getElementById('extract-banner') as HTMLDivElement;
const extractZoneName = document.getElementById('extract-zone-name') as HTMLSpanElement;
const extractCountdown = document.getElementById('extract-countdown') as HTMLElement;
const telFps = document.getElementById('tel-fps') as HTMLElement;
const killFeedEl = document.getElementById('kill-feed') as HTMLDivElement;

const hudToast = document.getElementById('hud-toast') as HTMLDivElement;
const redAlert = document.getElementById('red-alert') as HTMLDivElement;
const redAlertText = document.getElementById('red-alert-text') as HTMLSpanElement;
const interactPrompt = document.getElementById('interact-prompt') as HTMLDivElement;

const actionBar = document.getElementById('action-bar') as HTMLDivElement;
const actionBarLabel = document.getElementById('action-bar-label') as HTMLSpanElement;
const actionBarTime = document.getElementById('action-bar-time') as HTMLSpanElement;
const actionFill = document.getElementById('action-fill') as HTMLDivElement;

const squadListEl = document.getElementById('squad-list') as HTMLDivElement;
const hudOpAvatar = document.getElementById('hud-op-avatar') as HTMLDivElement;
const hudOpName = document.getElementById('hud-op-name') as HTMLSpanElement;
const hudHpText = document.getElementById('hud-hp-text') as HTMLSpanElement;
const hudBagVal = document.getElementById('hud-bag-val') as HTMLSpanElement;
const barHp = document.getElementById('bar-hp') as HTMLDivElement;
const barArmor = document.getElementById('bar-armor') as HTMLDivElement;
const barHelmet = document.getElementById('bar-helmet') as HTMLDivElement;
const barSta = document.getElementById('bar-sta') as HTMLDivElement;

const cntMed = document.getElementById('cnt-med') as HTMLElement;
const cntPlate = document.getElementById('cnt-plate') as HTMLElement;
const cntNade = document.getElementById('cnt-nade') as HTMLElement;
const hudKills = document.getElementById('hud-kills') as HTMLElement;

const skillTile = document.getElementById('skill-tile') as HTMLDivElement;
const hudOpIcon = document.getElementById('hud-op-icon') as HTMLSpanElement;
const hudSkillStatus = document.getElementById('hud-skill-status') as HTMLSpanElement;
const leanStatus = document.getElementById('lean-status') as HTMLSpanElement;
const abNadeCnt = document.getElementById('ab-nade-cnt') as HTMLSpanElement;

const hudScopeBadge = document.getElementById('hud-scope-badge') as HTMLSpanElement;
const hudAmmoTier = document.getElementById('hud-ammo-tier') as HTMLSpanElement;
const hudAmmo = document.getElementById('hud-ammo') as HTMLElement;
const hudReserve = document.getElementById('hud-reserve') as HTMLSpanElement;
const hudReloading = document.getElementById('hud-reloading') as HTMLSpanElement;
const wslot0 = document.getElementById('wslot-0') as HTMLDivElement;
const wslot1 = document.getElementById('wslot-1') as HTMLDivElement;
const wslotName0 = document.getElementById('wslot-name-0') as HTMLSpanElement;
const wslotName1 = document.getElementById('wslot-name-1') as HTMLSpanElement;

// Inventory overlay elements
const invOverlay = document.getElementById('inventory-overlay') as HTMLDivElement;
const invModeTag = document.getElementById('inv-mode-tag') as HTMLSpanElement;
const invTimer = document.getElementById('inv-timer') as HTMLElement;
const invHelmetName = document.getElementById('inv-helmet-name') as HTMLDivElement;
const invHelmetDur = document.getElementById('inv-helmet-dur') as HTMLDivElement;
const invArmorName = document.getElementById('inv-armor-name') as HTMLDivElement;
const invArmorDur = document.getElementById('inv-armor-dur') as HTMLDivElement;
const invW1Name = document.getElementById('inv-w1-name') as HTMLDivElement;
const invW1Sub = document.getElementById('inv-w1-sub') as HTMLDivElement;
const invW2Name = document.getElementById('inv-w2-name') as HTMLDivElement;
const invW2Sub = document.getElementById('inv-w2-sub') as HTMLDivElement;
const invWeight = document.getElementById('inv-weight') as HTMLElement;
const invTotalVal = document.getElementById('inv-total-val') as HTMLElement;
const invBagGrid = document.getElementById('inv-bag-grid') as HTMLDivElement;
const invSafeGrid = document.getElementById('inv-safe-grid') as HTMLDivElement;
const invSafeCap = document.getElementById('inv-safe-cap') as HTMLSpanElement;
const invLootCol = document.getElementById('inv-loot-col') as HTMLDivElement;
const invLootTitle = document.getElementById('inv-loot-title') as HTMLSpanElement;
const invLootGrid = document.getElementById('inv-loot-grid') as HTMLDivElement;
const btnTakeAll = document.getElementById('btn-take-all') as HTMLButtonElement;
const btnCloseInv = document.getElementById('btn-close-inv') as HTMLButtonElement;

// Lobby & Result elements
const lobbyMoney = document.getElementById('lobby-money') as HTMLElement;
const lobbyExtracts = document.getElementById('lobby-extracts') as HTMLElement;
const lobbyReds = document.getElementById('lobby-reds') as HTMLElement;
const operatorList = document.getElementById('operator-list') as HTMLDivElement;
const mapList = document.getElementById('map-list') as HTMLDivElement;
const weaponList = document.getElementById('weapon-list') as HTMLDivElement;
const sniperList = document.getElementById('sniper-list') as HTMLDivElement;
const armorList = document.getElementById('armor-list') as HTMLDivElement;
const btnAdsModeLobby = document.getElementById('btn-ads-mode-lobby') as HTMLButtonElement;
const btnAdsModePause = document.getElementById('btn-ads-mode-pause') as HTMLButtonElement;

const resBadge = document.getElementById('res-badge') as HTMLDivElement;
const resTitle = document.getElementById('res-title') as HTMLHeadingElement;
const resSub = document.getElementById('res-sub') as HTMLParagraphElement;
const resValue = document.getElementById('res-value') as HTMLElement;
const resKills = document.getElementById('res-kills') as HTMLElement;
const resTotalMoney = document.getElementById('res-total-money') as HTMLElement;
const resLootList = document.getElementById('res-loot-list') as HTMLDivElement;

const btnDeploy = document.getElementById('btn-deploy') as HTMLButtonElement;
const btnResumeLock = document.getElementById('btn-resume-lock') as HTMLButtonElement;
const btnPauseAbort = document.getElementById('btn-pause-abort') as HTMLButtonElement;
const btnAgain = document.getElementById('btn-again') as HTMLButtonElement;
const btnBackLobby = document.getElementById('btn-back-lobby') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

// Build repeating compass ticks once (0..720 degrees seamless wrapping)
const COMPASS_LABELS = new Map<number, string>([
  [0, '北'],
  [45, '东北'],
  [90, '东'],
  [135, '东南'],
  [180, '南'],
  [225, '西南'],
  [270, '西'],
  [315, '西北'],
]);
const tickPx = 56; // per 15 deg
const stripParts: string[] = [];
for (let deg = -180; deg <= 540; deg += 15) {
  const norm = ((deg % 360) + 360) % 360;
  const label = COMPASS_LABELS.get(norm) ?? String(norm);
  stripParts.push(`<span class="compass-tick">${label}</span>`);
}
compassStrip.innerHTML = stripParts.join('');

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function cardinalLabel(deg: number): string {
  const rounded = Math.round(deg) % 360;
  if (rounded >= 345 || rounded < 15) return '[北]';
  if (rounded >= 75 && rounded < 105) return '[东]';
  if (rounded >= 165 && rounded < 195) return '[南]';
  if (rounded >= 255 && rounded < 285) return '[西]';
  return `[${rounded}]`;
}

let lastResultState = '';
let lastInvSignature = '';

const game = new DeltaGame3D(canvas, minimapCanvas, (snap: DeltaHudSnapshot) => {
  const playing = snap.state === 'playing';
  const invOpen = playing && snap.inventoryMode !== 'none';

  hudEl.classList.toggle('hidden', !playing);
  invOverlay.classList.toggle('hidden', !invOpen);
  squadMarkersEl.classList.toggle('hidden', !playing || invOpen || snap.sniperScopeActive);
  sniperScopeEl.classList.toggle('hidden', !playing || !snap.sniperScopeActive || invOpen);
  fpsCrosshair.classList.toggle(
    'hidden',
    !playing || !snap.pointerLocked || invOpen || snap.sniperScopeActive
  );
  pauseLockEl.classList.toggle('hidden', !playing || snap.pointerLocked || invOpen);
  lobbyEl.classList.toggle('hidden', snap.state !== 'lobby');
  resultEl.classList.toggle('hidden', snap.state !== 'extracted' && snap.state !== 'kia');

  damageVignette.style.opacity = playing ? String(Math.min(0.85, snap.damageFlash * 0.7)) : '0';

  if (playing) {
    lastResultState = '';

    // Sliding Compass Bar (-180..540 has index 12 at 0 deg)
    const offsetPx = ((snap.headingDeg + 180) / 15) * tickPx + tickPx / 2;
    compassStrip.style.transform = `translateX(${-offsetPx}px)`;
    compassHeading.textContent = cardinalLabel(snap.headingDeg);

    // Scope HUD badge
    scopeInfoEl.textContent = snap.breathHolding
      ? `${snap.sniperZoomLabel} · 屏息稳定中`
      : `${snap.sniperZoomLabel} · ${snap.caliber} · Shift 屏息 · Z/右键关镜`;

    // Crosshair & hitmarker
    fpsCrosshair.classList.toggle('ads', snap.isAds);
    if (snap.hitMarker !== 'none') {
      hitMarkerEl.classList.remove('hidden');
      hitMarkerEl.className = `hit-marker ${snap.hitMarker}`;
    } else {
      hitMarkerEl.classList.add('hidden');
    }

    // Radar clock & zone
    hudTimer.textContent = formatTime(snap.raidTimeLeft);
    hudZone.textContent = `${snap.mapName} · ${snap.zoneName}`;
    telFps.textContent = String(snap.fps);

    // Kill Feed
    killFeedEl.innerHTML = snap.killFeed
      .map(
        (kf) =>
          `<div class="kf-item${kf.headshot ? ' hs' : ''}">${kf.killer} ${kf.headshot ? '🎯' : '×'} ${kf.victim}</div>`
      )
      .join('');

    // World Squad Markers
    squadMarkersEl.innerHTML = snap.squad
      .filter((m) => m.alive && m.visible)
      .map(
        (m) =>
          `<div class="sw-marker" style="left:${m.screenX.toFixed(1)}px;top:${m.screenY.toFixed(1)}px">` +
          `<span class="sw-tag">[${m.slot}] ${m.name}</span><span>${m.dist}米</span></div>`
      )
      .join('');

    // Bottom-Left Squad Allies + Player Card
    squadListEl.innerHTML = snap.squad
      .map(
        (m) =>
          `<div class="ally-row"><span class="sq-num">${m.slot}</span>` +
          `<span class="ally-name">${m.icon} ${m.name}</span>` +
          `<div class="ally-hp-track"><div class="ally-hp-fill" style="width:${(m.hp / m.maxHp) * 100}%"></div></div></div>`
      )
      .join('');

    hudOpAvatar.textContent = snap.operatorIcon;
    hudOpName.textContent = snap.operatorName;
    hudHpText.textContent = `${snap.hp}/${snap.maxHp}`;
    hudBagVal.textContent = `¥${snap.backpackValue.toLocaleString()}`;
    barHp.style.width = `${(snap.hp / snap.maxHp) * 100}%`;
    barArmor.style.width = `${(snap.armor / Math.max(1, snap.maxArmor)) * 100}%`;
    barHelmet.style.width = `${(snap.helmet / Math.max(1, snap.maxHelmet)) * 100}%`;
    barSta.style.width = `${snap.stamina}%`;

    // Quick-Use Med Strip
    cntMed.textContent = String(snap.medkits);
    cntPlate.textContent = String(snap.plates);
    cntNade.textContent = String(snap.grenades);
    hudKills.textContent = String(snap.kills);

    // Timed Medkit / Repair Action Bar
    if (snap.activeAction) {
      actionBar.classList.remove('hidden');
      actionBarLabel.textContent = snap.activeAction.label;
      actionBarTime.textContent = `${Math.max(0, snap.activeAction.remaining).toFixed(1)}s`;
      const pct = (1 - snap.activeAction.remaining / snap.activeAction.duration) * 100;
      actionFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    } else {
      actionBar.classList.add('hidden');
    }

    // Notifications
    if (snap.toastMessage) {
      hudToast.classList.remove('hidden');
      hudToast.textContent = snap.toastMessage.text;
      hudToast.style.color = snap.toastMessage.color;
    } else {
      hudToast.classList.add('hidden');
    }

    if (snap.redAlertItem) {
      redAlert.classList.remove('hidden');
      redAlertText.textContent = `摸出【${snap.redAlertItem.name}】¥${snap.redAlertItem.value.toLocaleString()}！抬头找绿烟撤离！`;
    } else {
      redAlert.classList.add('hidden');
    }

    if (snap.extractRemaining !== null) {
      extractBanner.classList.remove('hidden');
      extractZoneName.textContent = snap.extractZoneName;
      extractCountdown.textContent = `00:0${Math.max(1, Math.ceil(snap.extractRemaining))}`;
    } else {
      extractBanner.classList.add('hidden');
    }

    if (snap.interactPrompt) {
      interactPrompt.classList.remove('hidden');
      interactPrompt.textContent = snap.interactPrompt;
    } else {
      interactPrompt.classList.add('hidden');
    }

    // Bottom-Right Ability + Dual Weapon Dock
    hudOpIcon.textContent = snap.operatorIcon;
    if (snap.skillActiveText) {
      skillTile.className = 'ab-tile active';
      hudSkillStatus.textContent = '生效中';
    } else if (snap.skillCooldown > 0) {
      skillTile.className = 'ab-tile';
      hudSkillStatus.textContent = `${snap.skillCooldown.toFixed(0)}s`;
    } else {
      skillTile.className = 'ab-tile ready';
      hudSkillStatus.textContent = '就绪';
    }
    leanStatus.textContent =
      snap.leanAmount < -0.25 ? '左探' : snap.leanAmount > 0.25 ? '右探' : '中立';
    abNadeCnt.textContent = String(snap.grenades);

    hudScopeBadge.textContent = snap.scopeZoom;
    hudAmmoTier.textContent = snap.ammoTier;
    hudAmmoTier.style.background = snap.ammoTierColor;
    hudAmmo.textContent = String(snap.ammo).padStart(3, '0');
    hudReserve.textContent = String(snap.reserveAmmo).padStart(3, '0');
    hudReloading.classList.toggle('hidden', !snap.reloading);

    wslot0.classList.toggle('active', snap.activeSlot === 0);
    wslot1.classList.toggle('active', snap.activeSlot === 1);
    wslotName0.textContent = snap.slots[0].shortName;
    wslotName1.textContent = snap.slots[1].shortName;
    btnMute.textContent = snap.muted ? '🔇' : '🔊';

    // Tab / Loot Grid Inventory Rendering
    if (invOpen) {
      invModeTag.textContent = snap.inventoryMode === 'loot' ? 'F 搜包鉴定中' : 'TAB 战备整备';
      invTimer.textContent = formatTime(snap.raidTimeLeft);
      invHelmetName.textContent = snap.helmetName;
      invHelmetDur.textContent = `${snap.helmet} / ${snap.maxHelmet}`;
      invArmorName.textContent = snap.armorName;
      invArmorDur.textContent = `${snap.armor} / ${snap.maxArmor}`;
      invW1Name.textContent = snap.slots[0].name;
      invW1Sub.textContent = `${snap.slots[0].caliber} · ${snap.slots[0].ammo}/${snap.slots[0].reserve}`;
      invW2Name.textContent = snap.slots[1].name;
      invW2Sub.textContent = `${snap.slots[1].caliber} · ${snap.slots[1].ammo}/${snap.slots[1].reserve}`;
      invWeight.textContent = String(snap.totalWeight);
      invTotalVal.textContent = `¥${snap.backpackValue.toLocaleString()}`;
      invSafeCap.textContent = `${snap.safeboxCellsUsed} / ${snap.safeboxCellsMax} 格`;

      const sig = JSON.stringify({
        m: snap.inventoryMode,
        b: snap.backpack.map((x) => `${x.uid}:${x.inSafebox}`),
        l: snap.activeLootItems.map((x) => `${x.uid}:${x.revealed}:${x.taken}`),
      });
      if (sig !== lastInvSignature) {
        lastInvSignature = sig;
        renderInventoryGrids(snap);
      }
    } else {
      lastInvSignature = '';
    }
  } else if (snap.state === 'extracted' || snap.state === 'kia') {
    if (lastResultState !== snap.state) {
      lastResultState = snap.state;
      const isOk = snap.state === 'extracted';
      resBadge.className = `res-badge ${isOk ? 'ok' : 'kia'}`;
      resBadge.textContent = isOk ? 'EXTRACTION SUCCESSFUL' : 'KILLED IN ACTION';
      resTitle.textContent = isOk ? '🚁 撤离成功！' : '☠ 行动阵亡';
      resSub.textContent = isOk
        ? '全部背包战利品已安全运回特勤处并折现为哈夫币！'
        : snap.safeboxItem
          ? `普通物资遗失，但保险安全箱保底带出了【${snap.safeboxItem.name}】！`
          : '背包为空，未带出任何战利品，整备好装备再战！';

      const brought = isOk
        ? snap.backpack.map((b) => b.item)
        : snap.safeboxItem
          ? [snap.safeboxItem]
          : [];
      const broughtVal = brought.reduce((s, i) => s + i.value, 0);

      resValue.textContent = `¥${broughtVal.toLocaleString()}`;
      resKills.textContent = String(snap.kills);
      resTotalMoney.textContent = `¥${snap.money.toLocaleString()}`;

      resLootList.innerHTML = '';
      if (brought.length === 0) {
        resLootList.innerHTML = '<span class="muted">本次未带出战利品</span>';
      } else {
        for (const item of brought) {
          const st = RARITY_STYLE[item.rarity];
          const chip = document.createElement('span');
          chip.className = 'loot-chip';
          chip.style.color = st.color;
          chip.style.background = st.bg;
          chip.style.borderColor = st.border;
          chip.textContent = `${item.icon} ${item.name} ¥${item.value.toLocaleString()}`;
          resLootList.appendChild(chip);
        }
      }
    }
  }
});

function renderInventoryGrids(snap: DeltaHudSnapshot): void {
  // Backpack grid (non-safebox items)
  invBagGrid.innerHTML = '';
  snap.backpack.forEach((entry, idx) => {
    if (entry.inSafebox) return;
    const st = RARITY_STYLE[entry.item.rarity];
    const btn = document.createElement('button');
    btn.className = 'grid-item';
    btn.style.background = st.bg;
    btn.style.borderColor = st.border;
    btn.innerHTML = `
      <span class="gi-size">${entry.item.gridW}×${entry.item.gridH}</span>
      <span class="gi-ico">${entry.item.icon}</span>
      <span class="gi-name" style="color:${st.color}">${entry.item.name}</span>
      <span class="gi-meta">¥${entry.item.value.toLocaleString()}</span>
    `;
    btn.title = '点击移入安全箱';
    btn.addEventListener('click', () => game.toggleSafeboxItem(idx));
    invBagGrid.appendChild(btn);
  });

  // Cyan Safebox grid
  invSafeGrid.innerHTML = '';
  snap.backpack.forEach((entry, idx) => {
    if (!entry.inSafebox) return;
    const st = RARITY_STYLE[entry.item.rarity];
    const btn = document.createElement('button');
    btn.className = 'grid-item';
    btn.style.background = st.bg;
    btn.style.borderColor = '#38bdf8';
    btn.innerHTML = `
      <span class="gi-size">🔒 ${entry.item.gridW}×${entry.item.gridH}</span>
      <span class="gi-ico">${entry.item.icon}</span>
      <span class="gi-name" style="color:${st.color}">${entry.item.name}</span>
      <span class="gi-meta">¥${entry.item.value.toLocaleString()}</span>
    `;
    btn.title = '点击放回背包';
    btn.addEventListener('click', () => game.toggleSafeboxItem(idx));
    invSafeGrid.appendChild(btn);
  });

  // Right Container Loot Panel
  const showLoot = snap.inventoryMode === 'loot';
  invLootCol.classList.toggle('hidden', !showLoot);
  if (showLoot) {
    invLootTitle.textContent = `🔍 ${snap.activeLootLabel}`;
    invLootGrid.innerHTML = '';
    snap.activeLootItems.forEach((entry, idx) => {
      if (entry.taken) return;
      const btn = document.createElement('button');
      if (!entry.revealed) {
        btn.className = 'grid-item searching';
        btn.disabled = true;
        btn.innerHTML = `<span class="spin-glass">🔍</span><span class="gi-name">鉴定中...</span>`;
      } else {
        const st = RARITY_STYLE[entry.item.rarity];
        btn.className = 'grid-item';
        btn.style.background = st.bg;
        btn.style.borderColor = st.border;
        btn.innerHTML = `
          <span class="gi-size">${entry.item.gridW}×${entry.item.gridH}</span>
          <span class="gi-ico">${entry.item.icon}</span>
          <span class="gi-name" style="color:${st.color}">${entry.item.name}</span>
          <span class="gi-meta">¥${entry.item.value.toLocaleString()}</span>
        `;
        btn.addEventListener('click', () => game.takeLootItem(idx, false));
      }
      invLootGrid.appendChild(btn);
    });
  }
}

function renderLobby(): void {
  const save = game.store.get();
  lobbyMoney.textContent = `¥${save.money.toLocaleString()}`;
  lobbyExtracts.textContent = String(save.totalExtracted);
  lobbyReds.textContent = String(save.redFoundCount);

  operatorList.innerHTML = '';
  for (const op of OPERATORS) {
    const card = document.createElement('button');
    card.className = `op-card${save.selectedOperator === op.id ? ' active' : ''}`;
    card.innerHTML = `
      <div class="op-head">
        <span class="op-name">${op.icon} ${op.name}</span>
        <span class="op-role">${op.role}</span>
      </div>
      <div class="op-skill">[X] ${op.skillName}</div>
      <div class="card-desc">${op.description}</div>
    `;
    card.addEventListener('click', () => {
      game.audio.unlock();
      game.store.selectOperator(op.id);
      game.audio.playReload();
      renderLobby();
    });
    operatorList.appendChild(card);
  }

  mapList.innerHTML = '';
  for (const m of MAPS) {
    const card = document.createElement('button');
    card.className = `map-card${save.selectedMap === m.id ? ' active' : ''}`;
    card.innerHTML = `
      <div class="card-top">
        <span class="card-name">🗺️ ${m.name}</span>
        <span class="card-badge${m.id === 'space' ? ' danger' : ''}">${m.dangerLabel}</span>
      </div>
      <div class="card-desc">${m.subtitle} · 首领：${m.bossName}</div>
    `;
    card.addEventListener('click', () => {
      game.audio.unlock();
      game.store.selectMap(m.id);
      btnDeploy.textContent = `🎯 部署进入${m.name}`;
      renderLobby();
    });
    mapList.appendChild(card);
  }
  const activeMap = MAPS.find((m) => m.id === save.selectedMap) ?? MAPS[0];
  btnDeploy.textContent = `🎯 部署进入${activeMap.name}`;

  const adsLabel =
    save.adsMode === 'toggle'
      ? '🎯 开镜: 切换模式（推荐 · 防右键手势冲突）'
      : '🎯 开镜: 按住右键模式';
  btnAdsModeLobby.textContent = adsLabel;
  btnAdsModePause.textContent = adsLabel;

  weaponList.innerHTML = '';
  sniperList.innerHTML = '';
  for (const w of WEAPONS) {
    const isSniperSlot = w.slotType === 'sniper';
    const owned = save.ownedWeapons.includes(w.id);
    const equipped = isSniperSlot ? save.equippedSecondary === w.id : save.equippedWeapon === w.id;
    const card = document.createElement('button');
    card.className = `shop-card${equipped ? ' equipped' : ''}`;
    card.disabled = !owned && save.money < w.price;
    card.innerHTML = `
      <div class="card-top">
        <span class="card-name">${w.name}</span>
        <span class="card-badge${!owned ? ' price' : ''}">
          ${equipped ? (isSniperSlot ? '2号副槽' : '1号主槽') : owned ? '点击装备' : `¥${w.price.toLocaleString()}`}
        </span>
      </div>
      <div class="card-desc">${w.caliber} (${w.ammoTier}) · 弹匣 ${w.magSize}/${w.reserveAmmo} · 伤害 ${w.damage}</div>
    `;
    card.addEventListener('click', () => {
      game.audio.unlock();
      if (game.store.buyOrEquipWeapon(w.id)) {
        game.audio.playReload();
        renderLobby();
      }
    });
    if (isSniperSlot) sniperList.appendChild(card);
    else weaponList.appendChild(card);
  }

  armorList.innerHTML = '';
  for (const a of ARMORS) {
    const owned = save.ownedArmors.includes(a.id);
    const equipped = save.equippedArmor === a.id;
    const card = document.createElement('button');
    card.className = `shop-card${equipped ? ' equipped' : ''}`;
    card.disabled = !owned && save.money < a.price;
    card.innerHTML = `
      <div class="card-top">
        <span class="card-name">${a.helmetName}</span>
        <span class="card-badge${!owned ? ' price' : ''}">
          ${equipped ? '穿着中' : owned ? '换上' : `¥${a.price.toLocaleString()}`}
        </span>
      </div>
      <div class="card-desc">甲 ${a.maxArmor} · 盔 ${a.maxHelmet} · 减伤 ${Math.round(a.damageReduction * 100)}%</div>
    `;
    card.addEventListener('click', () => {
      game.audio.unlock();
      if (game.store.buyOrEquipArmor(a.id)) {
        game.audio.playReload();
        renderLobby();
      }
    });
    armorList.appendChild(card);
  }
}

renderLobby();

btnDeploy.addEventListener('click', () => {
  lastInvSignature = '';
  game.startRaid();
});
btnResumeLock.addEventListener('click', () => game.requestLock());
btnPauseAbort.addEventListener('click', () => {
  game.returnToLobby();
  renderLobby();
});
btnAgain.addEventListener('click', () => {
  lastInvSignature = '';
  game.startRaid();
});
btnBackLobby.addEventListener('click', () => {
  game.returnToLobby();
  renderLobby();
});
btnTakeAll.addEventListener('click', () => game.takeAllLoot());
btnCloseInv.addEventListener('click', () => game.closeInventory());
const toggleAdsMode = () => {
  const next = game.store.get().adsMode === 'toggle' ? 'hold' : 'toggle';
  game.setAdsMode(next);
  renderLobby();
};
btnAdsModeLobby.addEventListener('click', toggleAdsMode);
btnAdsModePause.addEventListener('click', toggleAdsMode);

btnMute.addEventListener('click', () => {
  game.audio.toggleMute();
  btnMute.textContent = game.audio.isMuted() ? '🔇' : '🔊';
});
