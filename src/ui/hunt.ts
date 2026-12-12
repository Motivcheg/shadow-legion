import { getGame } from '../app/state';
import { findItem, itemStatLine } from '../data/items';
import { activeWeapon, forge, keys, sockets, stones, toggleStone, type Stone } from '../domain/forge';
import { encounter, exchange, recipes, resetRun, routes, run } from '../domain/hunt';
import { persist } from '../services/save';
import { startBattle } from './battle';
import { show, el } from './router';
import { openForge } from './menus';

function name(id: string) {
  return findItem(id)?.name ?? stones[id as Stone]?.[0];
}

export function startHunt(index: number, count = 1) {
  const before = { ...run };
  const promoted: string[] = [];
  function fight(round: number) {
    const hunt = encounter(index);
    if (!hunt) return;
    startBattle({
      title: routes[index].name + (hunt.elite ? ' · Элита' : '') + (count > 1 ? ' · ' + round + '/' + count : ''),
      enemies: hunt.enemies, reward: hunt.reward, hunt,
      series: count > 1 ? {
        promoted,
        next: round < count ? () => fight(round + 1) : undefined,
        summary: () => `За серию · побед ${run.wins-before.wins} из ${round} · +${run.gold-before.gold} золота · +${run.xp-before.xp} опыта · осколки +${run.shards-before.shards} · знаки +${run.marks-before.marks}`,
      } : undefined,
      onComplete() { persist(getGame()); },
    });
  }
  fight(1);
}

export function openHunt(clear = false) {
  if (clear) resetRun();
  const s = getGame();
  const f = forge(s);
  el('hunt-body').innerHTML = `
    <div class="card"><div class="row"><b>За эту сессию</b>
      <button class="btn small" data-action="clearRun">Обнулить отчёт</button></div>
      <p>Победы ${run.wins} / ${run.fights} · В бою ${Math.floor(run.seconds/60)} мин ${run.seconds%60} с</p>
      <p class="statline">+${run.gold} золота · +${run.xp} опыта · Осколки +${run.shards} · Знаки +${run.marks}</p>
      <p class="trophies">${Object.entries(run.drops).map(([id,n]) => name(id) + ' ×' + n).join(' · ')}</p>
    </div>
    <div class="row"><span>Осколки ${f.shards} · Знаки ${f.marks}</span>
    <button class="btn small" data-action="openForge">В кузницу</button>
    <button class="btn small" data-action="openInventory">Сумка</button></div>
    <p class="muted">У ворот пригодится полный отряд с улучшенной экипировкой.</p>
    <p class="muted">У каждого врага свой шанс добычи при победе. В первых двух местах с шансом 15% встречается элита — двойное золото и опыт, ещё один осколок.</p>
    ${routes.map((r,i) => `<div class="card"><div class="row"><b>${r.name}</b><span class="chip">Враги ур. ${r.level}</span></div>
      ${r.mobs.map(([mob,,id,p]) => `<div class="statline">${mob} · ${name(id)} — ${p}%</div>`).join('')}
      <p class="trophies">${['', 'Осколок ×1 · Случайный талисман 6%', 'Знак кузнеца ×1'][i]}</p>
      ${r.open(s) ? `<button class="btn gold" data-action="startHunt" data-arg1="${i}">В бой · ${r.gold} золота · ${r.xp} опыта</button>
        <button class="btn" data-action="startHunt" data-arg1="${i}" data-arg2="5">Серия · 5 боёв до первого поражения</button>` : `<p class="muted">${r.gate}</p>`}
    </div>`).join('')}`;
  show('screen-hunt');
}

export function forgePanel() {
  const s = getGame(), f = forge(s), w = activeWeapon(s);
  return `<div class="row"><button class="btn small" data-action="openHunt">Охота</button>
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
      ${w.level ? '<small>Заточка защищает от продажи</small>' : `<button class="btn small" data-action="sellItem" data-arg1="${w.id}" data-arg2="${w.uid}">Продать · ${d.sell}з</button>`}</div>`;
  }).join('');
}
