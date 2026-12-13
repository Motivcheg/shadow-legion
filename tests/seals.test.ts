import { beforeEach,expect,it } from 'vitest';
import { getGame,initNewGame,setGame,equipItem } from '../src/app/state';
import { Field } from '../src/domain/field';
import { hunts,trace,unlocked } from '../src/domain/seals';
import { area,move,pass,places,waypoint } from '../src/domain/atlas';
import { forge } from '../src/domain/forge';

beforeEach(()=>initNewGame('warrior'));
const load=()=>new Field(()=>{},()=>.95);
function reload(){
  setGame(JSON.parse(JSON.stringify(getGame())));
  return load();
}
function defeat(f:Field,kind:number){
  const m=f.mobs.find(m=>m.kind===kind && m.hp>0)!;
  f.hero={x:m.x,y:m.y+24};
  f.target=m;
  m.hp=1;
  m.shield=0;
  f.attack=0;
  f.act('attack');
  expect(m.hp).toBe(0);
}
function open(){
  getGame().level=Math.max(7,getGame().level);
  const f=load();
  for(const h of hunts){
    for(let i=0;i<4;i++) defeat(f,h.prey);
    defeat(f,h.elite);
  }
  return f;
}

it('случайная встреча возможна со второй победы, прогресс сохраняется',()=>{
  const s=getGame();
  trace(s,9,()=>0);
  expect(load().canVisit(8)).toBe(false);
  trace(s,9,()=>0);
  const f=reload();
  expect(f.canVisit(8)).toBe(true);
  expect(f.canVisit(9)).toBe(false);
  expect(f.canVisit(7)).toBe(false);
  expect(f.mobs.filter(m=>m.elite)).toHaveLength(1);
});

it('за четыре победы появляется одна элита, повторная охота не дублирует печать',()=>{
  let f=load();
  for(let i=0;i<3;i++) defeat(f,9);
  f=reload();
  expect(f.canVisit(8)).toBe(false);
  defeat(f,9);
  expect(f.canVisit(8)).toBe(true);
  defeat(f,11);
  expect(f.canVisit(8)).toBe(false);
  for(let i=0;i<4;i++) defeat(f,9);
  expect(f.mobs.filter(m=>m.kind===11)).toHaveLength(1);
  defeat(f,11);
  expect(f.state.expedition?.seals).toEqual([11]);
  expect(forge(f.state).shards).toBe(18);
  expect(unlocked(f.state)).toBe(false);
});

it('рывок проходит через ворота только с обеими печатями',()=>{
  for(const start of [load,open,reload]){
    const f=start();
    const allowed=f.canVisit(7);
    f.hero={x:-480,y:pass+10};
    f.act('dash');
    f.step(.1,0,0,false);
    expect(area(f.hero.y,f.hero.x)).toBe(allowed?7:5);
    expect(f.mobs.some(m=>m.kind===13)).toBe(allowed);
  }
  expect(unlocked(getGame())).toBe(true);
});

it('стрелка ведёт через проход в обе стороны из каждой зоны',()=>{
  for(const place of places.slice(0,7)){
    for(const [a,b] of [[place,places[7]],[places[7],place]]){
      const p={...a};
      for(let i=0;i<4000 && Math.hypot(p.x-b.x,p.y-b.y)>60;i++){
        const next=waypoint(p,b);
        const angle=Math.atan2(next.y-p.y,next.x-p.x);
        move(p,6*Math.cos(angle),6*Math.sin(angle),true);
      }
      expect(Math.hypot(p.x-b.x,p.y-b.y),JSON.stringify([a,b,p])).toBeLessThan(61);
    }
  }
});

it.each([0,55])('удар корней фиксирует направление, смещение на %i',offset=>{
  const f=open();
  f.hero={x:-480,y:-260};
  f.step(.05,0,0,false);
  expect(f.mobs.find(m=>m.kind===13)?.cleave).toBe(true);
  f.hero.x+=offset;
  for(let i=0;i<23;i++) f.step(.05,0,0,false);
  expect(f.hp===f.stats.hp).toBe(offset>0);
});

it('каждая четвёртая победа гарантирует амулет даже после загрузки',()=>{
  for(let i=1;i<=8;i++){
    const f=open();
    defeat(f,13);
    const next=reload();
    expect(next.canVisit(7)).toBe(false);
    expect(f.state.inventory?.root_crown??0).toBe(Math.floor(i/4));
  }
  expect(equipItem('root_crown')).toBe(true);
});

it('без победы можно отойти, после победы зал закрывается на выходе',()=>{
  const f=open();
  f.hero={x:-480,y:pass-1};
  f.step(.05,0,1,false);
  expect(f.canVisit(7)).toBe(true);
  defeat(f,13);
  for(let i=0;i<1300;i++) f.step(.05,0,0,false);
  expect(f.mobs.some(m=>m.kind===13 && m.hp>0)).toBe(false);
  expect(unlocked(f.state)).toBe(true);
  f.hero={x:-480,y:pass-1};
  f.step(.05,0,1,false);
  expect(unlocked(f.state)).toBe(false);
  expect(f.state.expedition?.seals).toEqual([]);
  expect(f.state.expedition?.victories).toBe(1);
  f.step(.05,0,-1,false);
  expect(f.hero.y).toBe(pass);
  for(const h of hunts){
    for(let i=0;i<4;i++) defeat(f,h.prey);
    defeat(f,h.elite);
  }
  expect(f.mobs.filter(m=>m.kind===13 && m.hp>0)).toHaveLength(1);
});