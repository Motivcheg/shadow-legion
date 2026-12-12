import { getGame } from '../app/state';
import { findItem, itemStatLine } from '../data/items';
import { activeWeapon, forge, keys, sockets, stones, toggleStone, type Stone } from '../domain/forge';
import { exchange, recipes } from '../domain/hunt';
import { persist } from '../services/save';


import { openForge } from './menus';

function name(id: string) {
  return findItem(id)?.name ?? stones[id as Stone]?.[0];
}

export function forgePanel() {
  const s = getGame(), f = forge(s), w = activeWeapon(s);
  return `<div class="row">
    <button class="btn small" data-action="openInventory">Сумка</button><b>${s.gold} золота</b></div>
    <div class="card"><b>${name(w.id) ?? 'Стартовое оружие'} +${w.level}</b>
    <p>Гнёзда ${w.gems.length} / ${sockets(w)} · Осколки ${f.shards}</p>
    <p class="statline">Первое гнездо на +1, второе у редких и эпических на +3, третье у эпических на +5. Снятие бесплатно. Заточка остаётся на вещи.</p>
    ${keys.map(k => `<div class="stone"><b>${stones[k][0]} ×${f.gems[k]}</b> ${w.gems.includes(k) ? '· Вставлен' : ''}
      <p class="statline">${stones[k][1]}</p>
      <button class="btn small" data-action="craft" data-arg1="${k}" ${f.shards < recipes.shards ? 'disabled' : ''}>Создать · ${recipes.shards} оск.</button>
      <button class="btn small gold" data-action="socket" data-arg1="${k}" ${!w.gems.includes(k) && (!f.gems[k] || sockets(w) <= w.gems.length) ? 'disabled' : ''}>${w.gems.includes(k) ? 'Снять' : 'Вставить'}</button></div>`).join('')}
    <div class="stone"><b>Клятва пепла</b> · ${itemStatLine(findItem('ash_blade')!)}
    <button class="btn small" data-action="craft" data-arg1="ash_blade" ${f.marks < recipes.marks ? 'disabled' : ''}>Заказать · ${f.marks}/${recipes.marks} знаков</button></div></div>`;
}

export function forgeAction(id: string, insert: boolean) {
  if (insert ? toggleStone(getGame(), id as Stone) : exchange(id)) {
    persist(getGame());
    openForge();
  }
}

export function weaponsPanel() {
  const f = forge(getGame());
  return f.weapons.filter(w => w.uid !== f.active && w.id !== 'starter').map(w => {
    const d = findItem(w.id)!;
    return `<div class="card"><b style="color:${d.color}">${d.name} +${w.level}</b> · №${w.uid}
      <p class="statline">${itemStatLine(d)} · Гнёзда ${w.gems.length}/${sockets(w)} ${w.gems.map(k => stones[k][0]).join(' · ')}</p>
      <button class="btn small gold" data-action="equipItem" data-arg1="${w.id}" data-arg2="${w.uid}">Надеть</button>
      ${w.level || w.gems.length ? '<small>Улучшение защищает от продажи</small>' : `<button class="btn small" data-action="sellItem" data-arg1="${w.id}" data-arg2="${w.uid}">Продать · ${d.sell}з</button>`}</div>`;
  }).join('');
}
