import { beforeEach, it, expect } from 'vitest';
import { addItem, equipItem, getGame, initNewGame, salvage } from '../src/app/state';
import { activeWeapon, bonuses, forge, rollPerks } from '../src/domain/forge';
import { exchange, patterns } from '../src/domain/hunt';
import { Field } from '../src/domain/field';

beforeEach(()=>initNewGame('warrior'));

it('старое оружие без бонусов, у эпического два разных свойства',()=>{
  expect(Object.values(bonuses(activeWeapon(getGame())))).toEqual([0,0,0]);
  expect(Object.values(rollPerks('void_reaver',()=>0)).filter(Boolean)).toHaveLength(2);
  expect(Object.values(rollPerks('moon_lance',()=>0)).filter(Boolean)).toHaveLength(1);
});

it('разбор расходует только выбранную незащищённую копию',()=>{
  const id='moon_lance', f=forge(getGame());
  addItem(id,4);
  const [a,b,c,d]=f.weapons.filter(w=>w.id===id);
  equipItem(id,a.uid);
  b.level=1;
  c.gems.push('echo');
  for(const uid of [undefined,a.uid,b.uid,c.uid]) expect(salvage(id,uid)).toBe(false);
  expect(salvage(id,d.uid)).toBe(true);
  expect(salvage(id,d.uid)).toBe(false);
  expect(f.shards).toBe(5);
  expect(getGame().inventory?.[id]).toBe(2);
});

it.each(patterns)('создание $id проверяет оба ресурса до оплаты',({id,shards,gold})=>{
  const s=getGame(), f=forge(s);
  s.gold=gold-1;
  f.shards=shards;
  expect(exchange(id)).toBe(false);
  expect(f.shards).toBe(shards);
  s.gold++;
  f.shards--;
  expect(exchange(id)).toBe(false);
  expect(s.gold).toBe(gold);
  f.shards++;
  expect(exchange(id)).toBe(true);
  expect([s.gold,f.shards,s.inventory?.[id]]).toEqual([0,0,1]);
});

it('вампиризм учитывает щит, остаток здоровья врага и максимум героя',()=>{
  activeWeapon(getGame()).perks={crit:5,haste:4,leech:4};
  for(const [shield,hp,missing,heal] of [[500,360,20,0],[0,26,20,1],[0,360,1,1]]){
    const field=new Field(()=>{},()=>.14);
    field.hero.y=1060;
    field.hp-=missing;
    const mob=field.mobs[0];
    Object.assign(mob,{shield,hp});
    field.act('attack');
    expect(field.hp).toBe(field.stats.hp-missing+heal);
    expect(field.attack).toBeCloseTo(1/(field.stats.spd*1.04));
    if(shield) expect(500-mob.shield).toBe(Math.round(field.stats.atk*1.6));
  }
});
