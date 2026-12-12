import type { GameState } from '../app/state';
import { findItem } from '../data/items';

export const stones = {
  split: ['Раскол', 'Обычные удары наносят щиту на 25% больше урона.'],
  echo: ['Отзвук', 'Каждая четвёртая обычная атака даёт до 10 ярости.'],
  vow: ['Обет', 'Раз за бой при 35% здоровья и ниже даёт щит на 12% максимума.'],
} as const;
export type Stone = keyof typeof stones;
export const keys = Object.keys(stones) as Stone[];
export interface Weapon { uid: number; id: string; level: number; gems: Stone[] }

export function newForge() {
  return {
    active: 0, serial: 0, weapons: [] as Weapon[], shards: 0, marks: 0,
    gems: { split: 0, echo: 0, vow: 0 },
  };
}

export function createWeapon(f: ReturnType<typeof newForge>, id: string, level = 0) {
  const w: Weapon = { uid: ++f.serial, id, level, gems: [] };
  f.weapons.push(w);
  return w;
}

export function forge(s: GameState) {
  if (s.forge) return s.forge;
  const f = newForge();
  const g = s.gear['hero_' + s.cls];
  const w = createWeapon(f, s.equipped?.w ?? 'starter', g?.w ?? 0);
  f.active = w.uid;
  if (w.id !== 'starter') f.weapons.unshift({ uid: ++f.serial, id: 'starter', level: 0, gems: [] });
  if (g) g.w = 0;
  for (const [id, count] of Object.entries(s.inventory ?? {})) {
    if (findItem(id)?.slot === 'w') for (let i = 0; i < count; i++) createWeapon(f, id);
  }
  s.v = 2;
  s.forge = f;
  return f;
}

export function activeWeapon(s: GameState) {
  const f = forge(s);
  return f.weapons.find(w => w.uid === f.active)!;
}

export function sockets(w: Weapon) {
  const rarity = findItem(w.id)?.rarity;
  return Math.min(rarity === 'epic' ? 3 : rarity === 'rare' ? 2 : 1, Math.ceil(w.level / 2));
}

export function toggleStone(s: GameState, key: Stone) {
  if (!keys.includes(key)) return false;
  const w = activeWeapon(s), f = forge(s);
  const i = w.gems.indexOf(key);
  if (i >= 0) {
    w.gems.splice(i, 1);
    f.gems[key]++;
  } else {
    if (w.gems.length >= sockets(w) || !f.gems[key]) return false;
    f.gems[key]--;
    w.gems.push(key);
  }
  return true;
}
