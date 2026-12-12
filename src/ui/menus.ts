import { openInventory } from './hunt';
import { getGame, hasSave, initNewGame, setGame } from '../app/state';
import { HEROES } from '../data/heroes';
import { persist, loadState, clearState } from '../services/save';
import { show, el } from './router';
import { openWorld } from './worldui';
import { openHero } from './hero';
import { renderHud } from './hud';
import { sellItem, equipItem, unequipItem } from '../app/state';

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
