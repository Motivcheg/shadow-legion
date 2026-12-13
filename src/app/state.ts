import type { Mode, Path } from '../domain/legion';
import { forge, activeWeapon, createWeapon, rollPerks, type newForge } from '../domain/forge';
import { emptyGear, unitPower, unitStats, xpNeed, type Gear } from '../domain/character/stats';
import { HEROES } from '../data/heroes';
import { MERCS, RECRUIT_COST, findMerc } from '../data/mercenaries';
import { findItem, equipmentLock, weaponClass } from '../data/items';

export interface GameState {
  v: number;
  explored?:string[];
  opened?:string[];
  flasks?:number;
  audio?:boolean;
  fieldNotes?:number;
  tempered?:boolean;
  crafted?:boolean;

  vault?: {id:string; weapon?:import('../domain/forge').Weapon}[];
  stonesFound?:number[];
  orders?:number;
  veinReadyAt?:number;
  caravan?:'mill'|'fight'|'deliver'|'claim'|'done';
  profession?:number;
  materials?:Record<string,number>;
  landmarks?:number[];
  wardens?:Record<number,number>;
  voyage?: import('../domain/harbor').Voyage;
  expedition?: import('../domain/seals').SealProgress;
  talents?:[number,number];
  tracked?: string;
  bounties?: { kills: Record<string,number>; claimed: string[] };
  stock?: { runes: number; kills: number; armorFails: number };
  mode?: Mode;
  veterans?: Record<string, number>;
  paths?: Record<string, Path>;
  journal?: { wins: number; hunts: number; bosses: number; responses: number; claimed: string[] };
  forge?: ReturnType<typeof newForge>;
  cls: string;
  level: number;
  xp: number;
  gold: number;
  owned: string[];
  formation?: (string | null)[];
  mercs: (string | null)[];
  gear: Record<string, Gear>;
  pref?: Record<string, 'front' | 'weakest'>;
  inventory?: Record<string, number>;
  equipped?: Partial<Record<'w' | 'a' | 't', string>>;
  chapter: number;
  wave: number;
  streak: number;
  shortage?:boolean;
  guardians?:Record<number,number>;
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
    equipped: {},
    chapter: 1, wave: 1, streak: 0, arenaWins: 0,
  };
}

export function getGame(): GameState {
  if (!state) throw new Error('Игра не начата: состояние не инициализировано');
  return state;
}

export function initNewGame(cls: string): void { state = defaultState(cls); forge(state); }
export function hasSave(): boolean { return state !== null; }
export function setGame(s: GameState): void {
  state = s;
  const f = forge(s);
  const active=f.weapons.find(w=>w.uid===f.active);
  const item=active && findItem(active.id);
  s.equipped??={};
  if(!active || !item || item.slot!=='w' || equipmentLock(item,s)){
    const starter=f.weapons.find(w=>w.id==='starter')??createWeapon(f,'starter');
    f.active=starter.uid;
    delete s.equipped.w;
  }else s.equipped.w=active.id;
  const bag = s.inventory ??= {};
  for (const id of Object.keys(bag)) if (findItem(id)?.slot === 'w') delete bag[id];
  for (const w of f.weapons) {
    if (w.uid !== f.active && w.id !== 'starter') bag[w.id] = (bag[w.id] ?? 0) + 1;
  }
 }

export function isHero(id: string): boolean { return id.startsWith('hero_'); }
export function defOf(id: string) { return isHero(id) ? HEROES[id.slice(5)] : findMerc(id); }
export function gearOf(id: string): Gear {
  if (!state) return emptyGear();
  const g = state.gear[id] ?? emptyGear();
  return id === 'hero_' + state.cls ? { ...g, w: activeWeapon(state).level } : g;
}

export type EquipSlot = 'w' | 'a' | 't';
export function equippedOf(): Partial<Record<EquipSlot, string>> {
  return state?.equipped ?? {};
}
/** Сумма свойств надетых предметов — чистые данные из items.ts. */
export function equipBonusStats(e = equippedOf()): { atk: number; hp: number; def: number } {
  let atk = 0, hp = 0, def = 0;
  for (const slot of ['w', 'a', 't'] as const) {
    const id = e[slot];
    if (!id) continue;
    const d = findItem(id);
    if (!d) continue;
    atk += d.atk ?? 0;
    hp += d.hp ?? 0;
    def += d.def ?? 0;
  }
  return { atk, hp, def };
}
export function unitLevel(id: string): number { return isHero(id) ? getGame().level : 1; }
export function statsOf(id: string, gear = gearOf(id), equipped = equippedOf()) {
  const def = defOf(id);
  if (!def) throw new Error('Неизвестный юнит: ' + id);
  const base = unitStats(def, unitLevel(id), gear);
  if (!isHero(id)) return base;
  const b = equipBonusStats(equipped);
  if (!b.atk && !b.hp && !b.def) return base;
  return { ...base, hp: base.hp + b.hp, atk: base.atk + b.atk, def: base.def + b.def };
}
export function previewEquipment(itemId:string, uid?:number) {
  const s=getGame();
  const item=findItem(itemId);
  if (!item || item.slot==='a' && equipmentLock(item,s)) return;
  const hero='hero_'+s.cls;
  const gear={...gearOf(hero)};
  if(item.slot==='w') {
    const weapon=forge(s).weapons.find(w=>w.uid===uid && w.id===itemId);
    if(!weapon || weaponClass(item)!==s.cls) return;
    gear.w=weapon.level;
  }
  const before=statsOf(hero);
  const after=statsOf(hero,gear,{...equippedOf(),[item.slot]:itemId});
  return {
    before:{...before,power:unitPower(before)},
    after:{...after,power:unitPower(after)},
  };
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
  while (s.xp >= needXp() && s.level < 50) {
    s.xp -= needXp();
    s.level++;
    ups.push('Герой повышен до уровня ' + s.level + '!');
  }
  if(s.level>=50)s.xp=0;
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
export function prefOf(id: string): 'front' | 'weakest' {
  return (state?.pref ?? {})[id] ?? 'front';
}
export function toggleTarget(id: string): void {
  const s = getGame();
  s.pref = s.pref ?? {};
  s.pref[id] = s.pref[id] === 'weakest' ? 'front' : 'weakest';
}

export function addItem(id: string, n = 1, random = Math.random): void {
  const s = getGame();
  if (findItem(id)?.slot === 'w') {
    const f = forge(s);
    for (let i = 0; i < n; i++) createWeapon(f, id).perks=rollPerks(id,random);
  }
  s.inventory = s.inventory ?? {};
  s.inventory[id] = (s.inventory[id] ?? 0) + n;
}
export function sellPriceOf(id: string): number {
  return findItem(id)?.sell ?? 0;
}
function takeWeapon(s: GameState, id: string, uid?: number) {
  const f = forge(s);
  return f.weapons.find(w => w.id === id && w.uid !== f.active && (uid === undefined || uid === w.uid));
}

export function salvageValue(id:string) {
  const item=findItem(id);
  if (!item || (id==='frost_heart' || id==='root_crown')) return 0;
  return {common:2,rare:5,epic:10,legend:18,crimson:32}[item.rarity];
}

export function salvage(id:string,uid?:number,confirmed=false) {
  const value=salvageValue(id);
  if(!value || (findItem(id)?.slot==='w' && !uid) || !removeFromBag(id,uid,confirmed)) return false;
  forge(getGame()).shards+=value;
  return true;
}

export function sellItem(id:string,uid?:number,confirmed=false) {
  if (!removeFromBag(id,uid,confirmed)) return false;
  getGame().gold+=sellPriceOf(id);
  return true;
}

function removeFromBag(id:string,uid:number|undefined,confirmed:boolean): boolean {
  const s = getGame();
  const c = s.inventory?.[id] ?? 0;
  if (c <= 0) return false;
  if (findItem(id)?.slot === 'w') {
    const w = takeWeapon(s, id, uid);
    if (!w || ((w.level || w.gems.length) && (!confirmed || uid!==w.uid))) return false;
    const f = forge(s);
    for(const stone of w.gems) f.gems[stone]++;
    f.weapons.splice(f.weapons.indexOf(w), 1);
  }
  s.inventory![id] = c - 1;
  if (!s.inventory![id]) delete s.inventory![id];
  return true;
}

/** Надеть предмет из сумки в слот героя. Предмет из занятого слота возвращается в сумку. */
export function equipItem(id: string, uid?: number): boolean {
  const s = getGame();
  const c = s.inventory?.[id] ?? 0;
  if (c <= 0) return false;
  const d = findItem(id);
  if (!d || equipmentLock(d,s)) return false;
  s.equipped = s.equipped ?? {};
  const prev = s.equipped[d.slot];
  if (d.slot === 'w') {
    const w = takeWeapon(s, id, uid);
    if (!w || equipmentLock(d,s)) return false;
    forge(s).active = w.uid;
  }
  if (prev !== id) {
    if (prev) s.inventory![prev] = (s.inventory![prev] ?? 0) + 1;
    s.inventory![id] = c - 1;
    if (!s.inventory![id]) delete s.inventory![id];
  }
  s.equipped[d.slot] = id;
  return true;
}
/** Снять предмет из слота героя обратно в сумку. */
export function unequipItem(slot: EquipSlot): boolean {
  const s = getGame();
  const id = s.equipped?.[slot];
  if (!id) return false;
  if (slot === 'w') {
    const f = forge(s);
    f.active = f.weapons.find(w => w.id === 'starter')!.uid;
  }
  delete s.equipped![slot];
  const bag = s.inventory ??= {};
  bag[id] = (bag[id] ?? 0) + 1;
  return true;
}

export { RECRUIT_COST };
