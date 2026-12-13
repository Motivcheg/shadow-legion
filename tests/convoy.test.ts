import {it,expect} from 'vitest';
import {initNewGame} from '../src/app/state';
import {Field,distance} from '../src/domain/field';
import {buy,stock} from '../src/domain/town';
import {convoyId,siegeId} from '../src/domain/convoy';
import {sites,edge} from '../src/domain/continent';
import {continentMap} from '../src/ui/continent';

function setup(){
  initNewGame('warrior');
  return new Field(()=>{},()=>.9);
}
function tick(f:Field,seconds:number){
  for(let n=0;n<seconds*4;n++)f.step(.25,0,0,false);
}
it('tracks a moving road target and resolves three trips away from the player without free loot',()=>{
  const f=setup(),gold=f.state.gold;
  expect(f.canVisit(convoyId)).toBe(true);
  f.destination=convoyId;
  expect(f.goal).toBe(f.convoy.cart);
  for(let trip=1;trip<=3;trip++){
    tick(f,50);
    expect(distance(f.convoy.cart,sites[14])).toBeLessThan(900);
    expect(edge(f.convoy.cart.x,f.convoy.cart.y)).toBeGreaterThan(0);
    expect(f.mobs.filter(m=>m.raid)).toHaveLength(2);
    expect(continentMap(f)).toContain(trip===3?'Чёрный сборщик':'Засада');
    tick(f,50);
    expect(f.convoy.result).toBe(trip===3?'Груз разграблен':'Обоз спасён');
    expect(f.mobs.some(m=>m.raid===1 || m.raid===2)).toBe(false);
    if(trip===3){
      expect(f.invader?.boss).toBe(true);
      expect(continentMap(f)).toContain('Перехватить князя');
      f.destination=siegeId;
      expect(f.goal).toBe(f.invader);
    }
    tick(f,80);
    expect(f.invader).toBeUndefined();
    expect(f.destination).not.toBe(siegeId);
    expect(distance(f.convoy.cart,sites[3])).toBeLessThan(1);
    expect(f.state.gold).toBe(gold);
  }
});
it('a raid blocks only the rare charm until the next successful escort',()=>{
  const f=setup();
  f.state.gold=1000;
  f.convoy.trip=3;
  tick(f,100);
  expect(stock()).toHaveLength(3);
  expect(buy('wolf_fang')).toBe(false);
  expect(f.state.gold).toBe(1000);
  tick(f,180);
  expect(buy('wolf_fang')).toBe(true);
});
it('intercepting the roaming lord restores supply immediately',()=>{
  const f=setup();
  f.state.level=5;
  f.convoy.trip=3;
  tick(f,100);
  const m=f.invader!,d=distance(m,sites[14]);
  tick(f,10);
  expect(distance(m,sites[14])).toBeLessThan(d);
  f.hero={...m.home};
  f.target=m;m.hp=1;
  f.act('attack');
  expect(f.state.shortage).toBe(false);
  tick(f,1);
  expect(f.invader).toBeUndefined();
  expect(f.mobs.includes(m)).toBe(false);
});
it('grants one escort bonus for helping and staying until victory',()=>{
  const f=setup();
  tick(f,50);
  for(const m of f.mobs.filter(m=>m.raid)){
    Object.assign(f.hero,m.home);
    f.attack=0;
    f.target=m;
    m.hp=1;
    f.act('attack');
    expect(m.hp).toBe(0);
  }
  const gold=f.state.gold;
  tick(f,3);
  expect(f.state.gold).toBe(gold+45);
  expect(f.mobs.some(m=>m.raid)).toBe(false);
});
