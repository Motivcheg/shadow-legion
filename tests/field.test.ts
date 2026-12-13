import { expect, it, beforeEach, vi } from 'vitest';
import { Field } from '../src/domain/field';
import { addItem, equipItem, getGame, initNewGame, sellItem, setGame } from '../src/app/state';
import { forge } from '../src/domain/forge';

beforeEach(()=>initNewGame('warrior'));

it('после первого удара автоатака добивает цель и сохраняет добычу один раз',()=>{
  const save=vi.fn();
  const field=new Field(save,()=>0);
  field.hero.y=1060;
  field.act('attack');
  const hp=field.mobs[0].hp;
  expect(hp).toBeLessThan(360);
  for(let i=0;i<30;i++) field.step(.05,0,0,false);
  expect(field.mobs[0].hp).toBe(hp-(360-hp));
  for(let i=0;i<60;i++) field.step(.05,0,0,false);
  expect(field.target).toBeNull();
  expect(save).toHaveBeenCalledTimes(1);
  expect(getGame().inventory?.rust_blade).toBe(1);
  expect(getGame().xp).toBe(16);
  field.hero.y=1370;
  for(let i=0;i<330;i++) field.step(.05,0,0,false);
  expect(field.mobs[0].hp).toBe(360);
});

it('рывок позволяет выйти из зоны удара',()=>{
  for(const dodge of [false,true]) {
    const field=new Field(()=>{});
    field.hero={x:488,y:1078};
    field.step(.05,0,0,false);
    expect(field.mobs[0].warning).toBeGreaterThan(0);
    if(dodge) field.act('dash');
    for(let i=0;i<14;i++) field.step(.05,0,0,false);
    expect(field.hp===field.stats.hp).toBe(dodge);
  }
});

it('маг атакует с дистанции за пределами лагеря, навык перезаряжается',()=>{
  initNewGame('mage');
  const field=new Field(()=>{},()=>.9);
  field.act('skill');
  expect(field.skill).toBe(0);
  field.state.level=10;field.refresh();
  field.mobs[0].hp=1000;
  field.hero.y=1140;
  field.act('skill');
  expect(field.mobs[0].root).toBe(2);
  field.act('skill');
  expect(field.mobs[0].hp).toBe(1000-Math.round(field.stats.atk*1.6));
});

it('гибель останавливает бой до возвращения в лагерь',()=>{
  const field=new Field(()=>{});
  field.hp=1;
  field.hero={x:488,y:1078};
  for(let i=0;i<20;i++) field.step(.05,0,0,false);
  expect(field.hp).toBe(0);
  field.act('attack');
  expect(field.mobs[0].hp).toBe(360);
  field.revive();
  expect(field.hp).toBe(field.stats.hp);
  expect(field.hero.y).toBeGreaterThan(1350);
});

it('замена копий не теряет предмет, загрузка восстанавливает старый счётчик',()=>{
  const s=getGame();
  addItem('rust_blade',2);
  const copies=forge(s).weapons.filter(w=>w.id==='rust_blade');
  expect(equipItem('rust_blade',copies[0].uid)).toBe(true);
  expect(equipItem('rust_blade',copies[1].uid)).toBe(true);
  expect(s.inventory?.rust_blade).toBe(1);
  delete s.inventory!.rust_blade;
  setGame(JSON.parse(JSON.stringify(s)));
  expect(sellItem('rust_blade',copies[0].uid)).toBe(true);
  expect(sellItem('rust_blade',copies[1].uid)).toBe(false);
});
