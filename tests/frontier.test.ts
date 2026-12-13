import { beforeEach,expect,it,vi } from 'vitest';
import { getGame,initNewGame,setGame } from '../src/app/state';
import { move,places,waypoint,inTown } from '../src/domain/atlas';
import { Field,distance } from '../src/domain/field';
import { frontierStart,regions,terrain,roads,gate,elevation } from '../src/domain/frontier';
import { firstWarden,wardens,wildCamps } from '../src/domain/threat';
import { Camera } from '../src/game/realm/camera';
import { ridgeTile } from '../src/game/realm/highlands';
import { findItem } from '../src/data/items';

beforeEach(()=>initNewGame('warrior'));

it('все южные маршруты проходимы в обе стороны из города, старых зон и друг от друга',()=>{
  const failures:string[]=[];
  for(let i=0;i<places.length;i++)for(let j=0;j<places.length;j++){
    if(i===j || Math.max(i,j)<frontierStart)continue;
    const p={x:places[i].x,y:places[i].y},goal=places[j];
    for(let k=0;k<2800 && distance(p,goal)>53;k++){
      const target=waypoint(p,goal);
      const angle=Math.atan2(target.y-p.y,target.x-p.x);
      const prev={...p};
      move(p,9*Math.cos(angle),9*Math.sin(angle),true);
      if(distance(p,prev)<.001)break;
    }
    if(distance(p,goal)>53)failures.push(i+'→'+j+' '+Math.round(p.x)+','+Math.round(p.y));
  }
  expect(failures.slice(0,12)).toEqual([]);
},15000);

it('дороги и лагеря находятся на суше, рывок не проходит через скалу',()=>{
  for(const p of [...roads.flat(),...wildCamps()])expect(terrain(p.x,p.y).edge).toBeGreaterThanOrEqual(0);
  const p={x:450,y:gate.y+129};
  for(let i=0;i<8;i++)move(p,108,0);
  expect(terrain(p.x,p.y).edge).toBeGreaterThanOrEqual(0);
  expect(p.x).toBeLessThan(670);
});

it('камни открываются при посещении, запоминаются и не позволяют сбежать из боя',()=>{
  const save=vi.fn(),f=new Field(save);
  expect(f.cross(frontierStart)).toBe(false);
  f.hero={...regions[0]};f.step(.04,0,0,false);
  expect(f.state.stonesFound).toEqual([frontierStart]);
  expect(save).toHaveBeenCalledOnce();
  f.mobs[0].aggro=true;
  expect(f.cross(0)).toBe(false);
  f.mobs[0].aggro=false;
  expect(f.cross(0)).toBe(true);
  expect(inTown(f.hero)).toBe(true);
  setGame(JSON.parse(JSON.stringify(getGame())));
  const g=new Field(()=>{});
  expect(g.cross(frontierStart)).toBe(true);
  expect(distance(g.hero,regions[0])).toBeGreaterThan(45);
  expect(g.resting).toBe(true);
  expect(g.cross(0)).toBe(true);
});

it('геометрия высот и координаты касания согласованы',()=>{
  const cam=new Camera();
  for(const r of regions){
    cam.follow(r,873,393);
    for(const k of [-170,80,170]){
      const x=r.x+k,y=r.y-k,q=cam.project(x,y,30),world=cam.point(q.x,q.y,30);
      expect(world.x).toBeCloseTo(x,3);expect(world.y).toBeCloseTo(y,3);
    }
    expect(Number.isFinite(elevation(r.x,r.y))).toBe(true);
  }
  const {floor,plants}=ridgeTile(0,2880);
  expect(floor.data.every(Number.isFinite)).toBe(true);
  expect(plants.data.every(Number.isFinite)).toBe(true);
});

it('в городе и у выходов нет начальных противников',()=>{
  const f=new Field(()=>{});
  for(const p of [{x:450,y:1300},{x:0,y:1450},{x:900,y:1450},gate]){
    expect(f.nearest(p,238)).toBeNull();
  }
});

it.each(['warrior','ranger','mage'])('герой %s наносит урон старшим боссам напрямую и по площади',cls=>{
  initNewGame(cls);
  const f=new Field(()=>{},()=>0);
  for(const boss of f.mobs.filter(m=>m.boss)){
    f.hero={x:boss.x,y:boss.y+20};
    f.target=boss;f.rage=100;f.attack=0;
    for(const move of ['skill','attack','ultimate'] as const)f.act(move);
    const afterHit=boss.hp;
    expect(afterHit).toBeLessThan(boss.def.hp);
    expect(f.rage).toBe(100);
    f.state.level=15;boss.level=16;
    const add=f.mobs[0];
    add.hp=5000;add.x=boss.x+20;add.y=boss.y;add.home={x:add.x,y:add.y};
    f.target=add;f.act('ultimate');
    expect(add.hp).toBeLessThan(5000);
    f.state.level=1;
    expect(boss.hp).toBeLessThan(afterHit);
    expect(boss.hp).toBeGreaterThan(0);
  }
});

it('награды всех грейдов совпадают по цвету с инвентарём, ресурсы остаются нейтральными',()=>{
  getGame().level=15;
  for(const kind of [0,4,8]){
    const f=new Field(()=>{},()=>0);
    const m=f.mobs.find(m=>m.kind===kind)!;
    f.hero={x:m.x,y:m.y+30};m.hp=1;f.target=m;f.act('attack');
    const item=findItem(m.def.item)!;
    expect(f.lootRows.find(r=>r.text.startsWith(item.name))?.color).toBe(item.color);
    expect(f.lootRows.find(r=>r.text.startsWith('Опыт'))?.color).toBeUndefined();
  }
});

it('каждый властитель оставляет свою реликвию как минимум раз за четыре победы',()=>{
  getGame().level=15;
  for(const [i,lord] of wardens.entries()){
    for(let j=0;j<4;j++){
      const f=new Field(()=>{},()=>.98);
      const m=f.mobs.find(m=>m.kind===firstWarden+i)!;
      f.hero={x:m.x,y:m.y+40};m.hp=1;f.target=m;f.act('attack');
      expect(m.hp).toBe(0);
    }
    expect(getGame().inventory?.[lord.item]).toBe(1);
  }
});

it.each(['warrior','ranger','mage'])('герой %s первого уровня не может просто пробежать на север',cls=>{
  initNewGame(cls);
  const f=new Field(()=>{},()=>.95);
  for(let k=0;k<290;k++)f.step(.05,0,-1,false);
  expect(f.hp).toBe(0);
  expect(f.hero.y).toBeGreaterThan(-600);
});

it.each([[0,6],[1,12]])('оба режима Левиафана защищены от ранней победы · %i',(i,level)=>{
  const f=new Field(()=>{},()=>.98);
  f.hero={x:i===0?1210:1510,y:-55};
  for(let k=0;k<33;k++)f.step(.05,0,0,false);
  const m=f.mobs.find(p=>p.kind===16)!;
  f.state.level=level-1;f.hero={x:m.x,y:m.y+25};f.target=m;f.rage=100;
  f.act('ultimate');
  expect(m.hp).toBe(m.def.hp);
  f.state.level=level;
  f.act('attack');
  expect(m.hp).toBeLessThan(m.def.hp);
});
