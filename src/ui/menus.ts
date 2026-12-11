import { getGame, hasSave, initNewGame, setGame, statsOf, powerOf, teamPower,
  addGold, addXp, freeMercs, recruitPool, upgradeGear, gearOf, prefOf, toggleTarget, RECRUIT_COST } from '../app/state';
import { HEROES } from '../data/heroes';
import { MERCS, findMerc } from '../data/mercenaries';
import { CH_NAMES, BOSS_NAMES, WAVES_PER_CH } from '../data/chapters';
import { arenaTeam, campaignTeam, powerAtLevel1 } from '../data/enemies';
import { upgradeCost } from '../domain/character/stats';
import { persist, loadState, clearState } from '../services/save';
import { show, el } from './router';
import { openWorld } from './worldui';
import { openHero } from './hero';
import { renderHud } from './hud';
import { sellItem, equipItem, unequipItem } from '../app/state';
import { findItem, itemStatLine, RARITY_LABEL, SLOT_LABEL } from '../data/items';
import { startBattle } from './battle';

export function renderTitle(): void {
  el('class-list').innerHTML = Object.keys(HEROES).map((key) => {
    const h = HEROES[key];
    return `<div class="card" data-action="pickClass" data-arg1="${key}">
      <div class="row"><b style="color:${h.color}">${h.name}</b><span class="chip">${h.cls}</span></div>
      <div class="statline">Здоровье ${h.hp} · Атака ${h.atk} · Защита ${h.def}</div>
      <div class="statline">Ульта «${h.skill.name}»: ${h.skill.txt}</div>
    </div>`;
  }).join('');
}

export function hub(): void {
  openWorld();
}

export function openSquad(): void {
  const s = getGame();
  const hero = HEROES[s.cls];
  const hs = statsOf('hero_' + s.cls);
  let html = `<div class="card sel"><div class="row"><b style="color:${hero.color}">${hero.name} (вы) · ур. ${s.level}</b><span class="chip">${hero.cls}</span></div>
    <div class="statline">Здоровье ${hs.hp} · Атака ${hs.atk} · Сила ${powerOf('hero_' + s.cls)}</div>
    <button class="btn small" data-action="setTarget" data-arg1="hero_${s.cls}">Цель: ${prefOf('hero_' + s.cls) === 'weakest' ? 'Раненый' : 'Передний'}</button></div>
    <h2>Слоты отряда</h2>
    <p class="muted">Кнопка «Цель» задаёт приоритет атаки: «Передний» — ближний враг, «Раненый» — добить слабейшего.</p>`;
  s.mercs.forEach((id, i) => {
    if (id) {
      const st = statsOf(id);
      html += `<div class="card"><div class="row"><b style="color:${st.color}">${st.name}</b>
        <button class="btn small" data-action="setTarget" data-arg1="${id}">Цель: ${prefOf(id) === 'weakest' ? 'Раненый' : 'Передний'}</button>
        <button class="btn small" data-action="removeMerc" data-arg1="${i}">Снять</button></div>
        <div class="statline">${st.cls} · Здоровье ${st.hp} · Атака ${st.atk} · Сила ${powerOf(id)}</div></div>`;
    } else {
      html += `<div class="card"><div class="row"><span class="muted">Пустой слот ${i + 1}</span></div></div>`;
    }
  });
  const free = freeMercs();
  html += '<h2>Свободные наёмники</h2>';
  if (free.length === 0) html += '<p class="muted">Все собранные наёмники уже в отряде.</p>';
  for (const id of free) {
    const st = statsOf(id);
    html += `<div class="card"><div class="row"><b style="color:${st.color}">${st.name}</b>
      <button class="btn small gold" data-action="assignMerc" data-arg1="${id}">В отряд</button></div>
      <div class="statline">${st.cls} · Здоровье ${st.hp} · Атака ${st.atk} · Ульта «${st.skill.name}»: ${st.skill.txt}</div></div>`;
  }
  el('squad-body').innerHTML = html;
  show('screen-squad');
}

export function openRecruit(): void {
  const s = getGame();
  const pool = recruitPool();
  let html = '<p class="muted">Наёмники усиливают отряд и сражаются автоматически.</p>';
  if (pool.length === 0) {
    html += '<div class="card"><b>Все наёмники собраны!</b><div class="statline">В этом прототипе их шесть — ждите пополнения.</div></div>';
  } else {
    html += `<div class="card sel"><div class="row"><b>Вербовать наёмника — ${RECRUIT_COST} золота</b>
      <button class="btn small gold" ${s.gold < RECRUIT_COST ? 'disabled' : ''} data-action="recruit">Нанять</button></div></div>
      <h2>Ещё не в вашем легионе</h2>`;
    for (const id of pool) {
      const m = findMerc(id);
      if (!m) continue;
      html += `<div class="card"><div class="row"><b style="color:${m.color}">${m.name}</b><span class="chip">${m.role}</span></div>
        <div class="statline">Здоровье ${m.hp} · Атака ${m.atk} · Ульта «${m.skill.name}»: ${m.skill.txt}</div></div>`;
    }
  }
  el('recruit-body').innerHTML = html;
  show('screen-recruit');
}

export function openForge(): void {
  const s = getGame();
  let html = '<p class="muted">Оружие: +6% атаки за уровень. Броня: +6% здоровья и +2 защиты за уровень.</p>';
  const ids = ['hero_' + s.cls, ...s.owned];
  for (const id of ids) {
    const g = gearOf(id), st = statsOf(id);
    const cw = upgradeCost(g.w), ca = upgradeCost(g.a);
    html += `<div class="card"><div class="row"><b style="color:${st.color}">${st.name}</b></div>
      <div class="statline">Оружие ур.${g.w} · Броня ур.${g.a}</div>
      <button class="btn small" ${s.gold < cw ? 'disabled' : ''} data-action="upGear" data-arg1="${id}" data-arg2="w">Оружие — ${cw}з</button>
      <button class="btn small" ${s.gold < ca ? 'disabled' : ''} data-action="upGear" data-arg1="${id}" data-arg2="a">Броня — ${ca}з</button></div>`;
  }
  el('forge-body').innerHTML = html;
  show('screen-forge');
}

export function openCampaign(): void {
  const s = getGame();
  let html = '<p class="muted">Бои идут автоматически: ульта срабатывает при полной шкале ярости.</p>';
  for (let c = 1; c <= CH_NAMES.length; c++) {
    html += `<h2>${CH_NAMES[c - 1]}</h2>`;
    if (s.chapter < c) { html += '<p class="muted">Пройдите предыдущую главу.</p>'; continue; }
    for (let wv = 1; wv <= WAVES_PER_CH; wv++) {
      const waveIdx = (c - 1) * WAVES_PER_CH + wv;
      const done = waveIdx < (s.chapter - 1) * WAVES_PER_CH + s.wave;
      const cur = c === s.chapter && wv === s.wave;
      const boss = wv === WAVES_PER_CH;
      html += `<div class="card${cur ? ' sel' : ''}"><div class="row"><b>${boss ? 'БОСС: ' + BOSS_NAMES[c - 1] : 'Волна ' + wv + ' — ' + CH_NAMES[c - 1]}</b>
        ${done ? '<span class="chip">пройдено</span>' : (cur ? `<button class="btn small gold" data-action="startCampaign" data-arg1="${c}" data-arg2="${wv}">В бой</button>` : '<span class="chip">закрыто</span>')}</div></div>`;
    }
  }
  el('campaign-body').innerHTML = html;
  show('screen-campaign');
}

export function openArena(): void {
  const s = getGame();
  const rating = Math.round(teamPower() * (0.9 + Math.random() * 0.3));
  el('arena-body').innerHTML =
    `<div class="card"><div class="row"><b>Серия побед: ${s.streak}</b><span class="chip">Побед на арене: ${s.arenaWins}</span></div></div>
    <div class="card sel"><div class="row"><b>Соперник</b><span class="chip">сила ~${rating}</span></div>
    <div class="statline">Соперник подбирается по вашей силе. Награда растёт с серией побед.</div>
    <button class="btn small gold" data-action="startArena" data-arg1="${rating}">Вызов</button></div>`;
  show('screen-arena');
}

export function startCampaign(chapter: number, wave: number): void {
  const boss = wave === WAVES_PER_CH;
  const waveIdx = (chapter - 1) * WAVES_PER_CH + wave;
  const team = campaignTeam(chapter, wave, WAVES_PER_CH).map((e, i) => ({
    name: e.isBoss ? BOSS_NAMES[chapter - 1] : e.name.replace('ENEMY', 'Противник ' + (i + 1)),
    hp: e.hp, atk: e.atk, def: e.def, spd: e.spd, color: e.color, skill: e.skill, isBoss: e.isBoss,
  }));
  const gold = Math.round((60 + 18 * waveIdx) * (boss ? 2.5 : 1));
  const xp = Math.round((40 + 12 * waveIdx) * (boss ? 2.5 : 1));
  startBattle({
    title: CH_NAMES[chapter - 1] + ' — ' + (boss ? 'БОСС: ' + BOSS_NAMES[chapter - 1] : 'Волна ' + wave),
    enemies: team,
    reward: { gold, xp },
    boss,
    onComplete(win: boolean) {
      const s = getGame();
      if (win) {
        if (wave === WAVES_PER_CH) { s.chapter = Math.max(s.chapter, chapter + 1); s.wave = 1; }
        else if (s.chapter === chapter && s.wave === wave) s.wave = wave + 1;
      }
      persist(s);
    },
  });
}

export function startArena(rating: number): void {
  const s = getGame();
  const team = arenaTeam(rating, powerAtLevel1()).map((e, i) => ({
    name: e.name.replace('АРЕНА', 'Боец арены ' + (i + 1)),
    hp: e.hp, atk: e.atk, def: e.def, spd: e.spd, color: e.color, skill: e.skill, isBoss: false,
  }));
  startBattle({
    title: 'Арена — бой ' + (s.arenaWins + 1),
    enemies: team,
    reward: { gold: Math.round(100 + 30 * s.streak), xp: Math.round(30 + 8 * s.streak) },
    boss: false,
    onComplete(win: boolean) {
      const st = getGame();
      if (win) { st.streak++; st.arenaWins++; } else st.streak = 0;
      persist(st);
    },
  });
}

export function pickClass(cls: string): void {
  if (!confirm('Выбрать класс «' + HEROES[cls].name + '»?')) return;
  initNewGame(cls);
  persist(getGame());
  openWorld();
}

export function hardReset(): void {
  if (!confirm('Сбросить весь прогресс?')) return;
  clearState();
  window.location.reload();
}

export function openMenu(): void {
  show('screen-menu');
}

export function bootFromSave(): boolean {
  if (hasSave()) return true;
  const saved = loadState();
  if (saved && saved.cls) { setGame(saved); return true; }
  return false;
}

export function assignMerc(id: string): void {
  const s = getGame();
  const i = s.mercs.indexOf(null);
  if (i < 0) return;
  s.mercs[i] = id;
  persist(s);
  openSquad();
}

export function removeMerc(slot: number): void {
  const s = getGame();
  s.mercs[slot] = null;
  persist(s);
  openSquad();
}

export function recruit(): void {
  const s = getGame();
  const pool = recruitPool();
  if (pool.length === 0 || s.gold < RECRUIT_COST) return;
  const id = pool[Math.floor(Math.random() * pool.length)];
  const m = findMerc(id);
  if (!m) return;
  s.gold -= RECRUIT_COST;
  s.owned.push(id);
  persist(s);
  alert('К вам присоединился: ' + m.name + '!');
  openRecruit();
}

export function upGearAction(id: string, slot: 'w' | 'a'): void {
  if (upgradeGear(id, slot)) { persist(getGame()); openForge(); }
}

export function toggleTargetAction(id: string): void {
  toggleTarget(id);
  persist(getGame());
  openSquad();
}

export function spendCampaignRewards(gold: number, xp: number): void {
  addGold(gold);
  addXp(xp).forEach((msg) => logOnce(msg));
}

export function openInventory(): void {
  const s = getGame();
  const inv = s.inventory ?? {};
  const ids = Object.keys(inv).filter((id) => (inv[id] ?? 0) > 0);
  let html = '<p class="muted">Трофеи с врагов. Надевайте предметы — они усиливают героя — или продавайте за золото.</p>';
  if (ids.length === 0) {
    html += '<div class="card"><span class="muted">Сумка пуста. Побеждайте в кампании и на арене — враги роняют предметы, а боссы дропают всегда.</span></div>';
  }
  for (const id of ids) {
    const d = findItem(id);
    if (!d) continue;
    const n = inv[id];
    html += `<div class="card"><div class="row"><b style="color:${d.color}">${d.name}</b><span class="chip">${RARITY_LABEL[d.rarity]} ×${n}</span></div>
      <div class="statline">${itemStatLine(d)} · Цена продажи: ${d.sell} золота</div>
      <button class="btn small gold" data-action="equipItem" data-arg1="${id}">Надеть — ${SLOT_LABEL[d.slot]}</button>
      <button class="btn small" data-action="sellItem" data-arg1="${id}">Продать — ${d.sell}з</button></div>`;
  }
  el('inventory-body').innerHTML = html;
  show('screen-inventory');
}

export function sellAction(id: string): void {
  if (sellItem(id)) { persist(getGame()); openInventory(); }
}

export function equipAction(id: string): void {
  if (equipItem(id)) { persist(getGame()); renderHud(); openInventory(); }
}

export function unequipAction(slot: string): void {
  if (slot === 'w' || slot === 'a' || slot === 't') {
    if (unequipItem(slot)) { persist(getGame()); openHero(); }
  }
}

function logOnce(t: string): void {
  const l = el('log');
  l.innerHTML = '&rsaquo; ' + t + '<br>' + l.innerHTML;
  const parts = l.innerHTML.split('<br>');
  if (parts.length > 4) l.innerHTML = parts.slice(0, 4).join('<br>');
}

// MERCS нужен в будущих экранах статистики отряда
void MERCS;
