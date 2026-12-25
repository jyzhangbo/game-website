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

const fpsCrosshair = document.getElementById('fps-crosshair') as HTMLDivElement;
const hitMarkerEl = document.getElementById('hit-marker') as HTMLDivElement;
const searchOverlay = document.getElementById('search-overlay') as HTMLDivElement;
const searchLabel = document.getElementById('search-label') as HTMLSpanElement;
const searchFill = document.getElementById('search-fill') as HTMLDivElement;

const hudMap = document.getElementById('hud-map') as HTMLSpanElement;
const hudTimer = document.getElementById('hud-timer') as HTMLSpanElement;
const hudKills = document.getElementById('hud-kills') as HTMLElement;
const hudBagVal = document.getElementById('hud-bag-val') as HTMLElement;
const hudSafebox = document.getElementById('hud-safebox') as HTMLSpanElement;
const hudLootStrip = document.getElementById('hud-loot-strip') as HTMLDivElement;
const hudToast = document.getElementById('hud-toast') as HTMLDivElement;
const redAlert = document.getElementById('red-alert') as HTMLDivElement;
const redAlertText = document.getElementById('red-alert-text') as HTMLSpanElement;
const extractBanner = document.getElementById('extract-banner') as HTMLDivElement;
const extractZoneName = document.getElementById('extract-zone-name') as HTMLSpanElement;
const extractCountdown = document.getElementById('extract-countdown') as HTMLDivElement;
const interactPrompt = document.getElementById('interact-prompt') as HTMLDivElement;

const barHp = document.getElementById('bar-hp') as HTMLDivElement;
const valHp = document.getElementById('val-hp') as HTMLSpanElement;
const barArmor = document.getElementById('bar-armor') as HTMLDivElement;
const valArmor = document.getElementById('val-armor') as HTMLSpanElement;
const barSta = document.getElementById('bar-sta') as HTMLDivElement;
const valSta = document.getElementById('val-sta') as HTMLSpanElement;

const hudOpIcon = document.getElementById('hud-op-icon') as HTMLSpanElement;
const hudOpName = document.getElementById('hud-op-name') as HTMLSpanElement;
const hudSkillName = document.getElementById('hud-skill-name') as HTMLDivElement;
const hudSkillStatus = document.getElementById('hud-skill-status') as HTMLDivElement;

const cntNade = document.getElementById('cnt-nade') as HTMLElement;
const cntMed = document.getElementById('cnt-med') as HTMLElement;
const cntPlate = document.getElementById('cnt-plate') as HTMLElement;
const hudWeapon = document.getElementById('hud-weapon') as HTMLSpanElement;
const hudAmmo = document.getElementById('hud-ammo') as HTMLElement;
const hudMag = document.getElementById('hud-mag') as HTMLSpanElement;
const hudReloading = document.getElementById('hud-reloading') as HTMLSpanElement;

const lobbyMoney = document.getElementById('lobby-money') as HTMLElement;
const lobbyExtracts = document.getElementById('lobby-extracts') as HTMLElement;
const lobbyReds = document.getElementById('lobby-reds') as HTMLElement;
const operatorList = document.getElementById('operator-list') as HTMLDivElement;
const mapList = document.getElementById('map-list') as HTMLDivElement;
const weaponList = document.getElementById('weapon-list') as HTMLDivElement;
const armorList = document.getElementById('armor-list') as HTMLDivElement;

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

let lastLootCount = -1;
let lastResultState = '';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const game = new DeltaGame3D(canvas, minimapCanvas, (snap: DeltaHudSnapshot) => {
  const playing = snap.state === 'playing';
  hudEl.classList.toggle('hidden', !playing);
  fpsCrosshair.classList.toggle('hidden', !playing || !snap.pointerLocked);
  pauseLockEl.classList.toggle('hidden', !playing || snap.pointerLocked);
  lobbyEl.classList.toggle('hidden', snap.state !== 'lobby');
  resultEl.classList.toggle('hidden', snap.state !== 'extracted' && snap.state !== 'kia');

  damageVignette.style.opacity = playing ? String(Math.min(0.85, snap.damageFlash * 0.7)) : '0';

  if (playing) {
    lastResultState = '';
    fpsCrosshair.classList.toggle('ads', snap.isAds);

    if (snap.hitMarker !== 'none') {
      hitMarkerEl.classList.remove('hidden');
      hitMarkerEl.className = `hit-marker ${snap.hitMarker}`;
    } else {
      hitMarkerEl.classList.add('hidden');
    }

    if (snap.searchProgress !== null) {
      searchOverlay.classList.remove('hidden');
      searchLabel.textContent = snap.searchingLabel;
      searchFill.style.width = `${Math.min(100, Math.round(snap.searchProgress * 100))}%`;
    } else {
      searchOverlay.classList.add('hidden');
    }

    hudMap.textContent = snap.mapName;
    hudTimer.textContent = formatTime(snap.raidTimeLeft);
    hudKills.textContent = String(snap.kills);
    hudBagVal.textContent = `¥${snap.backpackValue.toLocaleString()}`;
    hudSafebox.textContent = snap.safeboxItem
      ? `安全箱: ${snap.safeboxItem.icon} ${snap.safeboxItem.name}`
      : '安全箱: 空';

    if (snap.backpack.length !== lastLootCount) {
      lastLootCount = snap.backpack.length;
      hudLootStrip.innerHTML = '';
      const recent = snap.backpack.slice(-6).reverse();
      for (const item of recent) {
        const st = RARITY_STYLE[item.rarity];
        const chip = document.createElement('span');
        chip.className = 'loot-chip';
        chip.style.color = st.color;
        chip.style.background = st.bg;
        chip.style.borderColor = st.border;
        chip.textContent = `${item.icon} ${item.name}`;
        hudLootStrip.appendChild(chip);
      }
    }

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
      extractCountdown.textContent = `${snap.extractRemaining.toFixed(1)}s`;
    } else {
      extractBanner.classList.add('hidden');
    }

    if (snap.interactPrompt) {
      interactPrompt.classList.remove('hidden');
      interactPrompt.textContent = snap.interactPrompt;
    } else {
      interactPrompt.classList.add('hidden');
    }

    barHp.style.width = `${(snap.hp / snap.maxHp) * 100}%`;
    valHp.textContent = String(snap.hp);
    barArmor.style.width = `${(snap.armor / Math.max(1, snap.maxArmor)) * 100}%`;
    valArmor.textContent = String(snap.armor);
    barSta.style.width = `${snap.stamina}%`;
    valSta.textContent = String(snap.stamina);

    hudOpIcon.textContent = snap.operatorIcon;
    hudOpName.textContent = snap.operatorName;
    hudSkillName.textContent = snap.skillName;
    if (snap.skillActiveText) {
      hudSkillStatus.className = 'skill-status active';
      hudSkillStatus.textContent = snap.skillActiveText;
    } else if (snap.skillCooldown > 0) {
      hudSkillStatus.className = 'skill-status cd';
      hudSkillStatus.textContent = `冷却 ${snap.skillCooldown.toFixed(1)}s`;
    } else {
      hudSkillStatus.className = 'skill-status ready';
      hudSkillStatus.textContent = '按 [Q] 释放 READY';
    }

    cntNade.textContent = String(snap.grenades);
    cntMed.textContent = String(snap.medkits);
    cntPlate.textContent = String(snap.plates);
    hudWeapon.textContent = snap.weaponName;
    hudAmmo.textContent = String(snap.ammo);
    hudMag.textContent = `/ ${snap.magSize}`;
    hudReloading.classList.toggle('hidden', !snap.reloading);
    btnMute.textContent = snap.muted ? '🔇' : '🔊';
  } else if (snap.state === 'extracted' || snap.state === 'kia') {
    searchOverlay.classList.add('hidden');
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

      const broughtItems = isOk ? snap.backpack : snap.safeboxItem ? [snap.safeboxItem] : [];
      const broughtVal = broughtItems.reduce((s, i) => s + i.value, 0);

      resValue.textContent = `¥${broughtVal.toLocaleString()}`;
      resKills.textContent = String(snap.kills);
      resTotalMoney.textContent = `¥${snap.money.toLocaleString()}`;

      resLootList.innerHTML = '';
      if (broughtItems.length === 0) {
        resLootList.innerHTML = '<span class="muted">本次未带出战利品</span>';
      } else {
        for (const item of broughtItems) {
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
      <div class="op-skill">[Q] ${op.skillName}</div>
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
      renderLobby();
    });
    mapList.appendChild(card);
  }

  weaponList.innerHTML = '';
  for (const w of WEAPONS) {
    const owned = save.ownedWeapons.includes(w.id);
    const equipped = save.equippedWeapon === w.id;
    const card = document.createElement('button');
    card.className = `shop-card${equipped ? ' equipped' : ''}`;
    card.disabled = !owned && save.money < w.price;
    card.innerHTML = `
      <div class="card-top">
        <span class="card-name">${w.name}</span>
        <span class="card-badge${!owned ? ' price' : ''}">
          ${equipped ? '已装备' : owned ? '点击装备' : `¥${w.price.toLocaleString()}`}
        </span>
      </div>
      <div class="card-desc">伤害 ${w.damage} · 弹匣 ${w.magSize} · 穿甲 ${Math.round(w.penetration * 100)}%<br/>${w.description}</div>
    `;
    card.addEventListener('click', () => {
      game.audio.unlock();
      if (game.store.buyOrEquipWeapon(w.id)) {
        game.audio.playReload();
        renderLobby();
      }
    });
    weaponList.appendChild(card);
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
        <span class="card-name">${a.name}</span>
        <span class="card-badge${!owned ? ' price' : ''}">
          ${equipped ? '穿着中' : owned ? '换上' : `¥${a.price.toLocaleString()}`}
        </span>
      </div>
      <div class="card-desc">耐久 ${a.maxArmor} · 减伤 ${Math.round(a.damageReduction * 100)}%</div>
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
  lastLootCount = -1;
  game.startRaid();
});
btnResumeLock.addEventListener('click', () => game.requestLock());
btnPauseAbort.addEventListener('click', () => {
  game.returnToLobby();
  renderLobby();
});
btnAgain.addEventListener('click', () => {
  lastLootCount = -1;
  game.startRaid();
});
btnBackLobby.addEventListener('click', () => {
  game.returnToLobby();
  renderLobby();
});
btnMute.addEventListener('click', () => {
  game.audio.toggleMute();
  btnMute.textContent = game.audio.isMuted() ? '🔇' : '🔊';
});
