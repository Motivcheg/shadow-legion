import type { GameState } from '../app/state';
import { findItem } from '../data/items';

export const stones = {
  split: ['Раскол', 'Обычные удары наносят щиту на 25% больше урона.'],
  echo: ['Отзвук', 'Каждая четвёртая обычная атака даёт до 10 ярости.'],
  vow: ['Обет', 'При 35% здоровья и ниже даёт щит на 12% максимума. Восстанавливается вне боя.'],
} as const;
export type Stone = keyof typeof stones;
export const keys = Object.keys(stones) as Stone[];
export type Perks = {crit:number; haste:number; leech:number};
export const perkLabels = {crit:'Крит',haste:'Скорость атак',leech:'Вампиризм'};
export function bonuses(w:Weapon):Perks {
  return w.perks ?? {crit:0,haste:0,leech:0};
}

export function perkText(w:Weapon) {
  const values=bonuses(w);
  return (Object.keys(perkLabels) as (keyof Perks)[]).filter(k=>values[k])
    .map(k=>perkLabels[k]+' +'+values[k]+'%').join(' · ');
}

export function rollPerks(id:string,random:()=>number):Perks {
  const rarity=findItem(id)?.rarity;
  const tier=rarity==='epic'?3:rarity==='rare'?2:1;
  const result={crit:0,haste:0,leech:0};
  const pool:(keyof Perks)[]=['crit','haste','leech'];
  for(let i=0;i<(tier===3?2:1);i++){
    const [key]=pool.splice(Math.floor(random()*pool.length),1);
    result[key]=tier+Math.floor(random()*(key==='leech'?2:4));
  }
  return result;
}

export interface Weapon { perks?: Perks; fails?: number; uid: number; id: string; level: number; gems: Stone[] }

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
  return Math.min(rarity === 'epic' ? 3 : rarity === 'rare' ? 2 : 1, Math.max(1,Math.ceil(w.level / 2)));
}

export function toggleStone(s: GameState, key: Stone, uid=forge(s).active) {
  if (!keys.includes(key)) return false;
  const f = forge(s), w = f.weapons.find(item=>item.uid===uid);
  if (!w) return false;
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

export function supplies(s:GameState) {
  if (!s.stock) {
    s.stock={runes:3,kills:0,armorFails:0};
    const f=forge(s);
    if (!f.gems.echo && !f.weapons.some(w=>w.gems.includes('echo'))) f.gems.echo=1;
  }
  return s.stock;
}

const chances=[100,100,85,65,45,25,15,8,4,2];
export function offer(s:GameState,uid:number) {
  const stock=supplies(s);
  const weapon=forge(s).weapons.find(w=>w.uid===uid);
  const armor=s.gear['hero_'+s.cls];
  if (uid!==0 && !weapon) return null;
  const level=weapon?.level ?? armor.a;
  const fails=weapon ? weapon.fails ?? 0 : stock.armorFails;
  const chance=level>=chances.length ? 0 : Math.min(100,chances[level]+5*fails);
  return {weapon,armor,level,chance,cost:1+Math.floor(level/2)};
}

// uid 0 refers to the hero's armor slot. Weapons have individual positive ids.
export function enhance(s:GameState,uid:number,random=Math.random) {
  const plan=offer(s,uid);
  const stock=supplies(s);
  if (!plan || !plan.chance || stock.runes<plan.cost) return null;
  const {weapon,armor,cost,chance}=plan;
  stock.runes-=cost;
  const success=random()*100<chance;
  if (weapon) {
    if (success) weapon.level++;
    weapon.fails=success ? 0 : (weapon.fails ?? 0)+1;
  } else {
    if (success) armor.a++;
    stock.armorFails=success ? 0 : stock.armorFails+1;
  }
  return success;
}
