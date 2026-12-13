import { rewardId } from '../data/items';
import { playTime } from '../services/lifecycle';
import { getGame, addItem, addGold, addXp, type GameState } from '../app/state';
import { enemyDef, bossSkill } from '../data/enemies';
import { findMerc } from '../data/mercenaries';
import { forge, keys, type Stone } from './forge';

type Mob = [name: string, base: string, item: string, chance: number];
interface Route {
  name: string; level: number; gold: number; xp: number;
  gate: string; open: (s: GameState) => boolean; mobs: Mob[];
}
export const routes: Route[] = [
  { name: 'Пепельный тракт', level: 1, xp: 24, gold: 26, gate: '', open: () => true,
    mobs: [['Грабитель','blade','rust_blade',25], ['Следопыт','archer','wooden_charm',12]] },
  { name: 'Заброшенная литейная', level: 2, xp: 46, gold: 52,
    gate: 'Пройди первую волну кампании', open: s => s.chapter > 1 || s.wave > 1,
    mobs: [['Часовой','guard','shadow_plate',6], ['Литейщик','blade','bone_dagger',15], ['Лекарь','priest','wolf_fang',5]] },
  { name: 'Ворота крепости', level: 5, xp: 110, gold: 125,
    gate: 'Заверши первую главу', open: s => s.chapter > 1,
    mobs: [['Пепельный кантор','blade','ash_blade',4], ['Пикинёр','guard','moon_lance',8], ['Стрелок','archer','worn_mail',25]] },
];

export const recipes = { shards: 12, marks: 30 };
export const patterns = [
  {id:'bone_dagger', shards:6, gold:60},
  {id:'moon_lance', shards:18, gold:220},
  {id:'shadow_plate', shards:18, gold:220},
  {id:'void_reaver', shards:45, gold:850},
];

export function exchange(id: string) {
  const f = forge(getGame());
  const pattern=patterns.find(p=>p.id===id);
  if (pattern) {
    const s=getGame();
    if(f.shards<pattern.shards || s.gold<pattern.gold) return false;
    f.shards-=pattern.shards;
    s.gold-=pattern.gold;
    addItem(rewardId(id,getGame().cls));
    return true;
  }
  if (id === 'ash_blade' && f.marks >= recipes.marks) {
    f.marks -= recipes.marks;
    addItem(rewardId(id,getGame().cls));
  } else if (keys.includes(id as Stone) && f.shards >= recipes.shards) {
    f.shards -= recipes.shards;
    f.gems[id as Stone]++;
  } else return false;
  return true;
}

export function emptyRun() {
  return { fights: 0, wins: 0, gold: 0, xp: 0, shards: 0, marks: 0, seconds: 0, drops: {} as Record<string, number> };
}
export let run = emptyRun();
export function resetRun() { run = emptyRun(); }

export function encounter(index: number, rng = Math.random) {
  const s = getGame();
  const route = routes[index];
  if (!route?.open(s)) return null;
  const elite = index !== 2 && rng() < 0.15;
  const enemies = route.mobs.map(([name, base], i) => {
    const boss = index === 2 && i === 0;
    const special = elite && i === 0;
    const e = enemyDef(special ? '★ ' + name : name, findMerc(base)!, route.level, boss ? 1.65 : special ? 1.45 : 1);
    if (boss) e.skill = bossSkill(1);
    if (special) e.color = '#efbc66';
    return e;
  });
  const gold = route.gold * (elite ? 2 : 1);
  const xp = route.xp * (elite ? 2 : 1);
  let settled = false;
  const start = playTime();
  function settle(win: boolean) {
    if (settled || s !== getGame()) return null;
    settled = true;
    run.fights++;
    run.seconds += Math.round((playTime() - start) / 1000);
    if (!win) return null;
    run.wins++;
    run.gold += gold;
    run.xp += xp;
    addGold(gold);
    addXp(xp);
    const f = forge(s);
    const shards = Number(index === 1) + Number(elite);
    const marks = Number(index === 2);
    f.shards += shards;
    f.marks += marks;
    run.shards += shards;
    run.marks += marks;
    const items: string[] = [];
    for (const [, , id, chance] of route.mobs) {
      if (rng() * 100 < chance) {
        const drop=rewardId(id,getGame().cls);
        addItem(drop);
        items.push(drop);
      }
    }
    let gem: Stone | undefined;
    if (index === 1 && rng() < 0.06) {
      gem = keys[Math.floor(rng() * keys.length)];
      f.gems[gem]++;
    }
    for (const id of gem ? [...items, gem] : items) run.drops[id] = (run.drops[id] ?? 0) + 1;
    return { shards, marks, items, gem };
  }
  return { index, enemies, elite, reward: { gold, xp }, settle };
}
export type Hunt = NonNullable<ReturnType<typeof encounter>>;
