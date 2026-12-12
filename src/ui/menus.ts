import { forgePanel, weaponsPanel } from './hunt';
import { getGame, hasSave, initNewGame, setGame, statsOf, upgradeGear, gearOf } from '../app/state';
import { HEROES } from '../data/heroes';
import { upgradeCost } from '../domain/character/stats';
import { persist, loadState, clearState } from '../services/save';
import { show, el } from './router';
import { openWorld } from './worldui';
import { openHero } from './hero';
import { renderHud } from './hud';
import { sellItem, equipItem, unequipItem } from '../app/state';
import { findItem, itemStatLine, RARITY_LABEL, SLOT_LABEL } from '../data/items';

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

export function openForge(): void {
  const s = getGame();
  let html = forgePanel() + '<p class="muted">Оружие: +6% атаки за уровень. Броня: +6% здоровья и +2 защиты за уровень.</p>';
  const ids = ['hero_' + s.cls];
  for (const id of ids) {
    const g = gearOf(id), st = statsOf(id);
    const cw = upgradeCost(g.w), ca = upgradeCost(g.a);
    html += `<div class="card"><div class="row"><b style="color:${st.color}">${st.name}</b></div>
      <div class="statline">Оружие ур.${g.w} · Броня ур.${g.a}</div>
      <button class="btn small" ${s.gold < cw ? 'disabled' : ''} data-action="upGear" data-arg1="${id}" data-arg2="w">Заточить оружие — ${cw}з</button>
      <button class="btn small" ${s.gold < ca ? 'disabled' : ''} data-action="upGear" data-arg1="${id}" data-arg2="a">Улучшить броню — ${ca}з</button></div>`;
  }
  el('forge-body').innerHTML = html;
  show('screen-forge');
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

export function upGearAction(id: string, slot: 'w' | 'a'): void {
  if (upgradeGear(id, slot)) { persist(getGame()); openForge(); }
}

export function openInventory(): void {
  const s = getGame();
  const inv = s.inventory ?? {};
  const ids = Object.keys(inv).filter((id) => (inv[id] ?? 0) > 0);
  let html = '<p class="muted">Трофеи с врагов. Надевайте предметы — они усиливают героя — или продавайте за золото.</p>';
  html += '<div class="row"><button class="btn small" data-action="openForge">Кузница</button></div>' + weaponsPanel();
  if (ids.length === 0) {
    html += '<div class="card"><span class="muted">Сумка пуста. Ищи трофеи на тракте к северу от лагеря.</span></div>';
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
