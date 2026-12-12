import { paths, ranks, choosePath, contracts, claim, chronicle, hire } from '../domain/legion';
import { forgePanel, weaponsPanel } from './hunt';
import { formation, move } from '../domain/formation';
import { stage, advance, arenaReward } from '../domain/campaign';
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

let selected: number | null = null;

export function selectCell(slot: number): void {
  const s = getGame();
  if (selected === null) {
    if (formation(s)[slot]) openSquad(slot);
    return;
  }
  move(s, selected, slot);
  persist(s);
  openSquad();
}

export function openSquad(slot: number | null = null): void {
  selected = slot;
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
        <div class="statline">${st.cls} · Здоровье ${st.hp} · Атака ${st.atk} · Сила ${powerOf(id)}</div>${pathPanel(id)}</div>`;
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
  const cells = formation(s);
  const grid = cells.map((id, i) => {
    const unit = id ? statsOf(id) : null;
    return `<button data-action="selectCell" data-arg1="${i}" aria-pressed="${i === slot}"
      ${!id && slot === null ? 'disabled' : ''} style="color:${unit?.color ?? 'var(--dim)'}">
      ${unit?.name ?? (slot === null ? '·' : 'Сюда')}</button>`;
  }).join('');
  el('squad-body').innerHTML = `<h2>Боевой строй</h2>
    <p class="muted">Враг справа. Первым под удар попадает правый занятый ряд. В нём враг выбирает ближайшего по высоте бойца.</p>
    <div class="formation"><span>ТЫЛ</span><span>ЦЕНТР</span><span>ФРОНТ →</span>${grid}</div>
    <p class="muted" aria-live="polite">${slot === null ? 'Выбери бойца, чтобы переставить его.' : 'Выбери свободное место или другого бойца для обмена.'}</p>` + html;
  show('screen-squad');
}

export function openRecruit(): void {
  const s = getGame();
  const pool = recruitPool();
  let html = '<p class="muted">Наёмники усиливают отряд и сражаются автоматически.</p>';
  if (pool.length === 0) {
    html += '<div class="card"><b>Все наёмники собраны!</b><div class="statline">В этом прототипе их шесть — ждите пополнения.</div></div>';
  } else {
    html += `<p>В казне ${s.gold} золота</p><button class="btn" data-action="openSquad">Состав отряда</button>`;
    for (const id of pool) {
      const m = findMerc(id);
      if (!m) continue;
      html += `<div class="card"><div class="row"><b style="color:${m.color}">${m.name}</b><span class="chip">${m.role}</span></div>
        <div class="statline">Здоровье ${m.hp} · Атака ${m.atk} · Ульта «${m.skill.name}»: ${m.skill.txt}</div>
        <button class="btn gold" data-action="recruit" data-arg1="${id}" ${s.gold < RECRUIT_COST ? 'disabled' : ''}>Нанять за ${RECRUIT_COST} золота</button></div>`;
    }
  }
  el('recruit-body').innerHTML = html;
  show('screen-recruit');
}

export function openForge(): void {
  const s = getGame();
  let html = forgePanel() + '<p class="muted">Оружие: +6% атаки за уровень. Броня: +6% здоровья и +2 защиты за уровень.</p>';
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
  let html = '<p class="muted">Повтор даёт 50% золота и опыта. Босс всегда оставляет предмет.</p>';
  if (s.chapter > CH_NAMES.length) html += '<h2>Кампания завершена!</h2>';
  for (let c = 1; c <= CH_NAMES.length; c++) {
    html += `<h2>${CH_NAMES[c - 1]}</h2>`;
    if (s.chapter < c) { html += '<p class="muted">Пройдите предыдущую главу.</p>'; continue; }
    for (let wv = 1; wv <= WAVES_PER_CH; wv++) {
      const entry = stage(s, c, wv);
      const cur = entry && !entry.replay;
      const title = wv === WAVES_PER_CH ? BOSS_NAMES[c - 1] : 'Волна ' + wv;
      html += `<div class="card${cur ? ' sel' : ''}"><div class="row"><b>${title}</b>
        ${entry ? `<span class="muted">${entry.reward.gold} золота · ${entry.reward.xp} опыта</span>
        <button class="btn small ${cur ? 'gold' : ''}" data-action="startCampaign" data-arg1="${c}" data-arg2="${wv}">${cur ? 'В бой' : 'Повторить'}</button>` : '<span class="chip">закрыто</span>'}</div></div>`;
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
  const entry = stage(getGame(), chapter, wave);
  if (!entry) return;
  const { boss, reward } = entry;
  const team = campaignTeam(chapter, wave, WAVES_PER_CH).map((e, i) => ({
    name: e.isBoss ? BOSS_NAMES[chapter - 1] : e.name.replace('ENEMY', 'Противник ' + (i + 1)),
    hp: e.hp, atk: e.atk, def: e.def, spd: e.spd, color: e.color, skill: e.skill, isBoss: e.isBoss,
  }));
  startBattle({
    title: CH_NAMES[chapter - 1] + ' — ' + (boss ? 'БОСС: ' + BOSS_NAMES[chapter - 1] : 'Волна ' + wave),
    enemies: team,
    reward,
    campaign: true,
    boss,
    onComplete(win: boolean) {
      const s = getGame();
      if (win) advance(s, chapter, wave);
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
    reward: arenaReward(s.streak),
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

export async function hardReset(): Promise<void> {
  if (!confirm('Сбросить весь прогресс?')) return;
  await clearState();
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
  if (i < 0 || !freeMercs().includes(id)) return;
  s.mercs[i] = id;
  s.formation = formation(s);
  persist(s);
  openSquad();
}

export function removeMerc(slot: number): void {
  const s = getGame();
  s.mercs[slot] = null;
  s.formation = formation(s);
  persist(s);
  openSquad();
}

export function recruit(id: string) {
  const s = getGame();
  if (!hire(s,id)) return;
  persist(s);
  openSquad();
}

function pathPanel(id: string) {
  const s = getGame();
  const wins = s.veterans?.[id] ?? 0;
  const active = s.paths?.[id];
  return `<details ${wins >= ranks && !active ? 'open' : ''}><summary>Специализация · ${active ? paths[id][active][0] : wins >= ranks ? 'Выбери путь' : wins + '/3 побед'}</summary>
    <p>Побед в строю · ${wins}. После трёх побед путь можно менять бесплатно.</p>
    ${(['first','second'] as const).map(key => {
      const [name,desc] = paths[id][key];
      return `<button class="btn ${key === active ? 'gold' : ''}" data-action="choosePath" data-arg1="${id}" data-arg2="${key}" ${wins < ranks ? 'disabled' : ''}>
        <b>${key === active ? '✓ ' : ''}${name}</b><div class="statline">${desc}</div></button>`;
    }).join('')}</details>`;
}

export function specialize(id: string, key: string) {
  const s = getGame();
  if (!choosePath(s,id,key)) return;
  persist(s);
  openSquad();
}

export function openJournal() {
  const s = getGame(), j = chronicle(s);
  el('journal-body').innerHTML = `<p class="muted">Побед с версии 0.5 · ${j.wins} · Боссов побеждено · ${j.bosses}</p>
    <button class="btn gold" data-action="train">Учения без наград · бой со стражем</button>
    <div class="choices"><button data-action="openHunt">Охота</button><button data-action="openSquad">Отряд</button><button data-action="openCampaign">Кампания</button></div>` +
    contracts(s).map(c => {
      const done = j.claimed.includes(c.id);
      return `<div class="card"><div class="row"><b>${c.title}</b><span>${Math.min(c.now,c.goal)} / ${c.goal}</span></div>
        <p>${c.text}</p><div class="statline">Золото +${c.gold}${c.shards ? ' · Осколки +' + c.shards : ''}</div>
        <button class="btn gold" data-action="claim" data-arg1="${c.id}" ${done || c.now < c.goal ? 'disabled' : ''}>${done ? 'Получено' : 'Забрать награду'}</button></div>`;
    }).join('');
  show('screen-journal');
}

export function redeem(id: string) {
  if (claim(getGame(),id)) {
    persist(getGame());
    openJournal();
  }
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
  html += '<div class="row"><button class="btn small" data-action="openHunt">Охота</button><button class="btn small" data-action="openForge">Кузница</button></div>' + weaponsPanel();
  if (ids.length === 0) {
    html += '<div class="card"><span class="muted">Сумка пуста. Побеждайте в кампании и на арене — враги роняют предметы, а боссы дропают всегда.</span></div>';
  }
  for (const id of ids) {
    const d = findItem(id);
    if (!d || d.slot === 'w') continue;
    const n = inv[id];
    html += `<div class="card"><div class="row"><b style="color:${d.color}">${d.name}</b><span class="chip">${RARITY_LABEL[d.rarity]} ×${n}</span></div>
      <div class="statline">${itemStatLine(d)} · Цена продажи: ${d.sell} золота</div>
      <button class="btn small gold" data-action="equipItem" data-arg1="${id}">Надеть — ${SLOT_LABEL[d.slot]}</button>
      <button class="btn small" data-action="sellItem" data-arg1="${id}">Продать — ${d.sell}з</button></div>`;
  }
  el('inventory-body').innerHTML = html;
  show('screen-inventory');
}

export function sellAction(id: string, uid?: number): void {
  if (sellItem(id, uid)) { persist(getGame()); openInventory(); }
}

export function equipAction(id: string, uid?: number): void {
  if (equipItem(id, uid)) { persist(getGame()); renderHud(); openInventory(); }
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
