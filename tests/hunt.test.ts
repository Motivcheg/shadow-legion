import { beforeEach, it, expect } from 'vitest';
import { defaultState, initNewGame, getGame, addItem, equipItem, sellItem, setGame, unequipItem, statsOf } from '../src/app/state';
import { forge, activeWeapon, toggleStone, enhance, supplies, sockets, type Stone } from '../src/domain/forge';
import { encounter, resetRun, run, exchange, routes } from '../src/domain/hunt';
import { Battle, type UnitSpec } from '../src/domain/combat/engine';
import { findItem } from '../src/data/items';

beforeEach(() => { initNewGame('warrior'); resetRun(); });

it('открывает маршруты по прогрессу кампании', () => {
  expect(encounter(1)).toBeNull();
  expect(encounter(2)).toBeNull();
  expect(encounter(3)).toBeNull();
  getGame().wave++;
  expect(encounter(1)).toBeTruthy();
  getGame().chapter++;
  expect(encounter(2)?.enemies[0].isBoss).toBe(true);
  for (const r of routes) for (const m of r.mobs) expect(findItem(m[2])).toBeTruthy();
});

it('выдаёт трофеи элиты ровно один раз и сохраняет прогресс кампании', () => {
  const s = getGame();
  const e = encounter(0, () => 0)!;
  expect(e.elite).toBe(true);
  expect(e.settle(true)?.items).toEqual(['rust_blade','wooden_charm']);
  expect(e.settle(true)).toBeNull();
  expect([s.gold,s.xp,s.chapter,s.wave,forge(s).shards,run.fights]).toEqual([352,48,1,1,1,1]);
  resetRun();
  expect(run.fights).toBe(0);
  expect(forge(s).shards).toBe(1);
});

it('при поражении и отступлении наград нет', () => {
  const s = getGame();
  const before = JSON.stringify(s);
  const e = encounter(0, () => 0)!;
  e.settle(false);
  e.settle(true);
  expect(JSON.stringify(s)).toBe(before);
  expect(run.wins).toBe(0);
});

it('обменивает осколки и знаки без выпадения случайного предмета', () => {
  const s = getGame();
  s.chapter = 2;
  for (let i=0;i<12;i++) encounter(1, () => 0.99)!.settle(true);
  expect(exchange('echo')).toBe(true);
  expect(exchange('echo')).toBe(false);
  expect(forge(s).gems.echo).toBe(1);
  for (let i=0;i<30;i++) encounter(2, () => 0.99)!.settle(true);
  expect(exchange('ash_blade')).toBe(true);
  expect(exchange('ash_blade')).toBe(false);
  expect(s.inventory?.ash_blade).toBe(1);
  expect(forge(s).marks).toBe(0);
});

it('мигрирует стопку и заточку единожды, защищает улучшенные вещи', () => {
  const s = defaultState('warrior');
  s.gear.hero_warrior.w = 5;
  s.inventory = { moon_lance: 2 };
  s.equipped = { w: 'moon_lance' };
  setGame(s);
  const old = activeWeapon(s);
  expect(sockets(old)).toBe(2);
  expect(statsOf('hero_warrior').atk).toBe(Math.round(105 * 1.3) + 17);
  expect(equipItem('moon_lance')).toBe(true);
  expect(activeWeapon(s).level).toBe(0);
  expect(sellItem('moon_lance', old.uid)).toBe(false);
  expect(equipItem('moon_lance', old.uid)).toBe(true);
  setGame(JSON.parse(JSON.stringify(s)));
  expect(activeWeapon(getGame()).level).toBe(5);
  expect(forge(getGame()).weapons).toHaveLength(4);
});

it('хранит вставки и заточку на конкретной вещи', () => {
  const s = getGame(), f = forge(s);
  addItem('bone_dagger',2);
  equipItem('bone_dagger');
  const w = activeWeapon(s);
  supplies(s);
  f.gems.echo = 1;
  expect(toggleStone(s,'echo')).toBe(true);
  expect(enhance(s,w.uid)).toBe(true);
  expect(w.level).toBe(1);
  expect(f.gems.echo).toBe(0);
  unequipItem('w');
  expect(activeWeapon(s).gems).toEqual([]);
  equipItem('bone_dagger',w.uid);
  expect(activeWeapon(s).gems).toEqual(['echo']);
  toggleStone(s,'echo');
  expect(f.gems.echo).toBe(1);
});

function duel(stones: Stone[]) {
  const h: UnitSpec = { id:'hero', name:'hero', side:'L', stats:statsOf('hero_warrior'), stones, x:1, y:1, w:1 };
  const b = new Battle([h],[{ ...h, id:'enemy', side:'R', stones:[] }],42);
  b.units[1].atkT = 100;
  return b;
}

it('Раскол снимает дополнительный щит без урона здоровью', () => {
  const b = duel(['split']);
  const e = b.units[1];
  e.shield = 500;
  b.step(2);
  const events = b.takeEvents();
  const damage = events.find(x => x.type === 'damage')!;
  expect(e.shield).toBe(500 - damage.amount - Math.round(damage.amount/4));
  expect(e.hp).toBe(e.maxHp);
});

it('Отзвук учитывает только обычные удары и не превышает предел', () => {
  const b = duel(['echo']);
  const h = b.units[0];
  for (let i=0;i<3;i++) b.step(2);
  h.rage = 100;
  b.step(2);
  expect(h.basics).toBe(3);
  h.rage = 85;
  b.step(2);
  expect(h.rage).toBe(100);
  expect(b.takeEvents()).toContainEqual(expect.objectContaining({ type:'stone', key:'echo', amount:3 }));
});

it('Обет срабатывает один раз и не спасает от смертельного удара', () => {
  for (const hp of [1,300]) {
    const b = duel(['vow']);
    const h = b.units[0];
    h.hp = hp;
    h.bleed = 2;
    h.bleedDmg = 5;
    b.step(2);
    b.step(2);
    expect(b.takeEvents().filter(e => e.type === 'stone')).toHaveLength(hp === 1 ? 0 : 1);
    expect(h.alive).toBe(hp !== 1);
  }
});
