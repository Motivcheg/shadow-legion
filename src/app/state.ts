import { emptyGear, unitPower, unitStats, upgradeCost, xpNeed, type Gear } from '../domain/character/stats';
import { HEROES } from '../data/heroes';
import { MERCS, RECRUIT_COST, findMerc } from '../data/mercenaries';
import { findItem } from '../data/items';

export interface GameState {
  v: number;
  cls: string;
  level: number;
  xp: number;
  gold: number;
  owned: string[];
  mercs: (string | null)[];
  gear: Record<string, Gear>;
  pref?: Record<string, 'front' | 'weakest'>;
  inventory?: Record<string, number>;
  chapter: number;
  wave: number;
  streak: number;
  arenaWins: number;
}

let state: GameState | null = null;

export function defaultState(cls: string): GameState {
  const gear: Record<string, Gear> = {};
  for (const key of Object.keys(HEROES)) gear['hero_' + key] = emptyGear();
  for (const m of MERCS) gear[m.id] = emptyGear();
  return {
    v: 1, cls, level: 1, xp: 0, gold: 300,
    owned: ['guard', 'priest'],
    mercs: ['guard', null, null, null],
    gear,
    pref: {},
    inventory: {},
    chapter: 1, wave: 1, streak: 0, arenaWins: 0,
  };
}

export function getGame(): GameState {
  if (!state) throw new Error('Игра не начата: состояние не инициализировано');
  return state;
}

export function initNewGame(cls: string): void { state = defaultState(cls); }
export function hasSave(): boolean { return state !== null; }
export function setGame(s: GameState): void { state = s; }

export function isHero(id: string): boolean { return id.startsWith('hero_'); }
export function defOf(id: string) { return isHero(id) ? HEROES[id.slice(5)] : findMerc(id); }
export function gearOf(id: string): Gear { return state ? (state.gear[id] ?? emptyGear()) : emptyGear(); }
export function unitLevel(id: string): number { return isHero(id) ? getGame().level : 1; }
export function statsOf(id: string) {
  const def = defOf(id);
  if (!def) throw new Error('Неизвестный юнит: ' + id);
  return unitStats(def, unitLevel(id), gearOf(id));
}
export function powerOf(id: string): number { return unitPower(statsOf(id)); }
export function teamPower(): number {
  const s = getGame();
  return ['hero_' + s.cls, ...s.mercs.filter((m): m is string => !!m)]
    .reduce((a, id) => a + powerOf(id), 0);
}
export function needXp(): number { return xpNeed(getGame().level); }
export function addXp(v: number): string[] {
  const s = getGame();
  s.xp += v;
  const ups: string[] = [];
  while (s.xp >= needXp() && s.level < 60) {
    s.xp -= needXp();
    s.level++;
    ups.push('Герой повышен до уровня ' + s.level + '!');
  }
  return ups;
}
export function addGold(v: number): void { getGame().gold += v; }
export function freeMercs(): string[] {
  const s = getGame();
  return s.owned.filter((id) => !s.mercs.includes(id));
}
export function recruitPool(): string[] {
  const s = getGame();
  return MERCS.filter((m) => !s.owned.includes(m.id)).map((m) => m.id);
}
export function upgradeGear(id: string, slot: 'w' | 'a'): boolean {
  const s = getGame();
  const g = s.gear[id] ?? emptyGear();
  const cost = upgradeCost(g[slot]);
  if (s.gold < cost) return false;
  s.gold -= cost;
  g[slot]++;
  s.gear[id] = g;
  return true;
}
export function prefOf(id: string): 'front' | 'weakest' {
  return (state?.pref ?? {})[id] ?? 'front';
}
export function toggleTarget(id: string): void {
  const s = getGame();
  s.pref = s.pref ?? {};
  s.pref[id] = s.pref[id] === 'weakest' ? 'front' : 'weakest';
}

export function addItem(id: string, n = 1): void {
  const s = getGame();
  s.inventory = s.inventory ?? {};
  s.inventory[id] = (s.inventory[id] ?? 0) + n;
}
export function sellPriceOf(id: string): number {
  return findItem(id)?.sell ?? 0;
}
export function sellItem(id: string): boolean {
  const s = getGame();
  const c = s.inventory?.[id] ?? 0;
  if (c <= 0) return false;
  s.inventory![id] = c - 1;
  if (!s.inventory![id]) delete s.inventory![id];
  s.gold += sellPriceOf(id);
  return true;
}

export { RECRUIT_COST };
