import {it,expect} from 'vitest';
import {Field,distance} from '../src/domain/field';
import {initNewGame} from '../src/app/state';
import {guilds,inTown,move,places} from '../src/domain/atlas';

it('оба предместья безопасны и весь проспект проходим',()=>{
  for(const d of [-1,1]){
    const p={x:450,y:1450};
    for(let i=0;i<80;i++){move(p,10*d,0);expect(inTown(p)).toBe(true);}
    expect(p.x).toBe(450+800*d);
    move(p,20*d,0);expect(inTown(p)).toBe(false);
  }
  for(const g of guilds){
    const p={x:g.x,y:1450};
    move(p,0,g.y-1450);
    expect(distance(p,g)).toBe(46);
  }
});
it('можно обойти город с обеих сторон и вернуться с юга',()=>{
  for(const x of [-160,1120]){
    const p={x,y:1450};
    for(let i=0;i<60;i++)move(p,0,10);
    expect(p.y).toBeGreaterThan(2000);
    for(let i=0;i<60;i++)move(p,0,-10);
    expect(inTown(p)).toBe(true);
  }
});
it('у предместий нет шва между центром и материком',()=>{
  for(const y of [1230,1530,1750,1900])for(const d of [-1,1]){
    const p={x:450+1165*d,y};
    move(p,17*d,0);expect(p.x).toBe(450+1182*d);
    move(p,-17*d,0);expect(p.x).toBe(450+1165*d);
  }
});
it('жила требует трёх побед, прерывается, выдаёт материалы один раз',()=>{
  initNewGame('warrior');
  const f=new Field(()=>{},()=>.95);
  f.mobs=f.mobs.filter(m=>m.kind===10 && distance(m,places[6])<350).slice(0,3);
  for(const m of f.mobs){
    m.hp=1;f.hero={x:m.x,y:m.y+12};f.target=m;f.attack=0;
    f.act('attack');
  }
  expect(f.veinKills).toBe(3);
  const tick=(n:number)=>{for(let i=0;i<n;i++)f.step(.05,0,0,false);};
  f.hero={...places[6]};tick(20);
  expect(f.veinHold).toBeCloseTo(1);
  f.hero.x+=95;tick(1);expect(f.veinHold).toBe(0);
  f.hero.x-=95;tick(162);
  expect(f.state.materials).toMatchObject({Железо:6,Янтарь:2});
  expect(new Field(()=>{}).veinCooldown).toBeGreaterThan(175);
  expect(f.veinKills).toBe(0);
});
it('охрана жилы мешает захвату, выход из копей сбрасывает счётчик',()=>{
  initNewGame('warrior');
  const f=new Field(()=>{});
  f.hero={...places[6]};f.veinKills=3;
  Object.assign(f.mobs.find(m=>m.kind===10)!,f.hero);
  f.step(.05,0,0,false);expect(f.veinHold).toBe(0);
  f.hero={...places[0]};f.step(.05,0,0,false);expect(f.veinKills).toBe(0);
});
