import type { GameState } from '../app/state';
import { findMerc, RECRUIT_COST } from '../data/mercenaries';
import { forge } from './forge';

export type Mode = 'auto' | 'reserve' | 'manual';
export type Path = 'first' | 'second';
export const ranks = 3;
export const paths: Record<string, Record<Path, [string,string]>> = {
  guard: { first: ['Бастион','Щит отряда поглощает 30% здоровья вместо 22%.'], second: ['Мститель','Обычные удары по отмеченной цели наносят двойной урон.'] },
  priest: { first: ['Целительница','Молитва лечит на 30% сильнее.'], second: ['Очищение','Молитва снимает кровотечение и оглушение со всех.'] },
  blade: { first: ['Дуэлянт','Шанс критического удара 25% вместо 10%.'], second: ['Рубака','Рассечение вызывает кровотечение на три хода.'] },
  archer: { first: ['Следопыт','Ещё одна стрела в залпе.'], second: ['Охотница','Залп бьёт по отмеченной цели, если она жива.'] },
  sorceress: { first: ['Пиромант','Шторм наносит на 25% больше урона.'], second: ['Заклинательница','Начинает бой с 50 ярости.'] },
  shade: { first: ['Отравитель','Удар в спину вызывает кровотечение на три хода.'], second: ['Палач','На 50% больше урона по врагам с 35% здоровья и ниже.'] },
};

export function choosePath(s: GameState, id: string, key: string) {
  if (!s.owned.includes(id) || !findMerc(id) || (s.veterans?.[id] ?? 0) < ranks ||
      (key !== 'first' && key !== 'second')) return false;
  (s.paths ??= {})[id] = key;
  return true;
}

export function hire(s: GameState, id: string) {
  if (!findMerc(id) || s.owned.includes(id) || s.gold < RECRUIT_COST) return false;
  s.gold -= RECRUIT_COST;
  s.owned.push(id);
  return true;
}

export function chronicle(s: GameState) {
  return s.journal ??= { wins: 0, hunts: 0, bosses: 0, responses: 0, claimed: [] as string[] };
}

export function victory(s: GameState, kind: 'hunt'|'campaign'|'arena', boss: boolean, responses: number) {
  const j = chronicle(s);
  j.wins++;
  if (kind === 'hunt') j.hunts++;
  if (boss) j.bosses++;
  j.responses += responses;
  const unlocked: string[] = [];
  const wins = s.veterans ??= {};
  for (const id of new Set(s.mercs)) {
    if (!id || !s.owned.includes(id)) continue;
    wins[id] = (wins[id] ?? 0) + 1;
    if (wins[id] === ranks) unlocked.push(findMerc(id)!.name);
  }
  return unlocked;
}

export function contracts(s: GameState) {
  const j = chronicle(s);
  return [
    { id: 'road', title: 'Пыль на сапогах', text: 'Выиграй две охоты', now: j.hunts, goal: 2, gold: 100, shards: 2 },
    { id: 'company', title: 'Плечом к плечу', text: 'Победи в трёх боях', now: j.wins, goal: 3, gold: 200, shards: 0 },
    { id: 'oath', title: 'Клятва отряда', text: 'Выбери специализацию спутника', now: Object.keys(s.paths ?? {}).length, goal: 1, gold: 80, shards: 3 },
    { id: 'gate', title: 'Падение стража', text: 'Победи босса кампании или охоты', now: j.bosses, goal: 1, gold: 220, shards: 4 },
    { id: 'timing', title: 'В нужный миг', text: 'Прерви подготовку удара босса и победи', now: j.responses, goal: 1, gold: 120, shards: 6 },
  ];
}

export function claim(s: GameState, id: string) {
  const c = contracts(s).find(t => t.id === id);
  const j = chronicle(s);
  if (!c || c.now < c.goal || j.claimed.includes(id)) return false;
  j.claimed.push(id);
  s.gold += c.gold;
  forge(s).shards += c.shards;
  return true;
}
