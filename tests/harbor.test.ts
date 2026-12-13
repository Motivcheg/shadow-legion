import { beforeEach,expect,it,vi } from 'vitest';
import { equipItem,getGame,initNewGame,setGame } from '../src/app/state';
import { inHarbor,inTown,move,pass,places,waypoint } from '../src/domain/atlas';
import { Field,distance } from '../src/domain/field';
import { arena,beacons,coast,harborId,landing,leviathan,struck,surge } from '../src/domain/harbor';
import { forge } from '../src/domain/forge';
import { Mesh } from '../src/game/realm/mesh';
import { seaLife } from '../src/game/realm/seaLife';
import { waterfront } from '../src/game/realm/port';

beforeEach(()=>initNewGame('warrior'));
function advance(f:Field,n:number){
  for(let i=0;i<n;i++)f.step(.05,0,0,false);
}
function light(f:Field,index=0){
  expect(f.ferry()).toBe(true);
  const {x,y}=beacons[index];
  f.hero={x,y};
  advance(f,33);
  return f.mobs.find(m=>m.kind===leviathan)!;
}
function finish(f:Field,mode=0){
  const m=light(f,mode);
  f.hero={x:arena.x,y:arena.y+35};
  m.hp=1;f.target=m;f.attack=0;
  f.act('attack');
  expect(m.hp).toBe(0);
  advance(f,1);
}

it('северная акватория отделена от перевала и открыта со стороны копей',()=>{
  const p={...landing};
  move(p,-800,-2000);
  expect(p).toEqual({x:coast.left,y:coast.top});
  move(p,900,0);
  expect(p.x).toBe(coast.right);
  move(p,0,1400);
  expect(inHarbor(p)).toBe(false);
  const q={x:1020,y:pass};
  move(q,0,-108);
  expect(q.y).toBe(pass);
});

it.each([0,1,2,3,4,5,6,7,8,9])('пеший маршрут из места %i в гавань и обратно',i=>{
  const port=places[harborId];
  for(const [a,b] of [[places[i],port],[port,places[i]]]){
    const p={x:a.x,y:a.y};
    for(let j=0;j<4000 && distance(p,b)>12;j++){
      const to=waypoint(p,b);
      const d=Math.min(1,6/Math.max(1,distance(to,p)));
      move(p,(to.x-p.x)*d,(to.y-p.y)*d,true);
    }
    expect(distance(p,b),JSON.stringify({a,b,p})).toBeLessThan(12);
  }
});

it('движение сбрасывает зажигание, второй маяк не создаёт второго босса',()=>{
  const f=new Field(()=>{});
  f.state.tracked='road';
  f.ferry();
  expect(f.tracked).toBeUndefined();
  f.hero={...beacons[0]};advance(f,26);
  expect(f.charge).toBeGreaterThan(0);
  f.hero={...landing};advance(f,1);
  expect(f.charge).toBe(0);
  f.hero={...beacons[1]};advance(f,11);
  expect(f.beacon).toBeUndefined();
  advance(f,25);
  expect(f.goal).toEqual(arena);
  f.hero={...beacons[0]};advance(f,34);
  expect(f.mobs.filter(m=>m.kind===leviathan)).toHaveLength(1);
  expect(f.beacon?.mode).toBe('storm');
  expect(f.ferry()).toBe(false);
  f.hero={x:landing.x,y:pass-1};f.step(.05,0,1,false);
  expect(f.beacon).toBeUndefined();
  expect(f.tracked).toBe('road');
  expect(f.mobs.some(m=>m.kind===leviathan)).toBe(false);
});

it('при гибели и отступлении нельзя вынести награду или сменить сложность босса',()=>{
  const f=new Field(()=>{});
  const m=light(f,1);
  f.hero={...arena};advance(f,1);
  m.hp=100;
  f.hero={...landing};advance(f,1);
  expect(m.hp).toBe(7800);
  expect(m.storm).toBe(true);
  f.hp=0;
  expect(f.ferry()).toBe(false);
  f.revive();
  expect(f.beacon).toBeUndefined();
  expect(f.state.voyage).toBeUndefined();
  expect(f.mobs.includes(m)).toBe(false);
});

it('опасные зоны совпадают с кругами, на шторме меняются направления и безопасный радиус',()=>{
  const point=(x:number,y:number)=>({x,y});
  const cross=surge(point(0,0),0,false);
  const rotated=surge(point(0,0),2,true);
  expect(struck(cross,point(70,0))).toBe(true);
  expect(struck(cross,point(60,60))).toBe(false);
  expect(struck(rotated,point(60,60))).toBe(true);
  expect(struck(rotated,point(75,0))).toBe(false);
  expect(struck(surge(point(0,0),1,true),point(143,0))).toBe(true);
  expect(struck(surge(point(0,0),1,false),point(143,0))).toBe(false);
});

it('при попадании в стык кругов урон один, жемчуг есть, спутника нет',()=>{
  const f=new Field(()=>{},()=>.95);
  f.state.level=6;f.refresh();
  const m=light(f);
  f.hero={...arena};advance(f,1);
  const before=f.hp;
  f.hero.x+=34;
  advance(f,30);
  expect(f.hp).toBe(before-Math.round(172*1.6*100/(100+f.stats.def)*.9));
  m.hp=1;f.target=m;f.act('attack');
  expect(f.state.voyage).toEqual({calm:1,storm:0,pearls:1});
  expect(f.state.inventory?.wave_breaker).toBeUndefined();
});

it('повторные рейсы, спутник, сохранение, обмен в городе и заточка отдельных копий',()=>{
  getGame().level=12;
  const save=vi.fn();
  const f=new Field(save,()=>.93);
  expect(f.canVisit(harborId)).toBe(true);
  expect(f.tradePearls('wave_breaker')).toBe(false);
  for(const mode of [0,1,1]){
    finish(f,mode);
    expect(f.tradePearls('tide_shell')).toBe(false);
    expect(f.ferry()).toBe(true);
    expect(inTown(f.hero)).toBe(true);
  }
  expect(save).toHaveBeenCalledTimes(3);
  expect(f.state.voyage).toEqual({calm:1,storm:2,pearls:5,ray:true});
  f.state.voyage!.ray=false;
  setGame(JSON.parse(JSON.stringify(getGame())));
  const g=new Field(save,()=>.01);
  expect(g.tradePearls('ash_blade')).toBe(false);
  expect(g.tradePearls('wave_breaker')).toBe(true);
  expect(g.tradePearls('wave_breaker')).toBe(false);
  finish(g);
  expect(g.state.voyage?.ray).toBe(false);
  expect(g.state.inventory?.wave_breaker).toBe(2);
  const copies=forge(g.state).weapons.filter(w=>w.id==='wave_breaker');
  expect(copies).toHaveLength(2);
  expect(equipItem('wave_breaker',copies[0].uid)).toBe(true);
  expect(g.state.inventory?.wave_breaker).toBe(1);
});

it('панцирь даёт щит за боевой рывок, око даёт ярость только за успешный навык',()=>{
  const f=new Field(()=>{},()=>.99);
  f.state.level=10;f.state.voyage={pearls:5,calm:1,storm:2};
  for(const id of ['tide_shell','storm_eye']){
    expect(f.tradePearls(id)).toBe(true);
    expect(equipItem(id)).toBe(true);
  }
  f.refresh();
  f.act('skill');
  expect(f.rage).toBe(0);
  f.hero={x:488,y:1065};
  f.mobs[0].hp=3000;
  f.act('skill');f.act('skill');
  expect(f.rage).toBe(12);
  f.act('dash');
  expect(f.shield).toBe(Math.round(f.stats.hp*.06));
});

it('модели гавани и обитателей не содержат повреждённых вершин',()=>{
  const mesh=new Mesh();
  waterfront((...args)=>mesh.place(...args),[]);
  for(const kind of [14,15,16])seaLife(mesh.place(1,2),kind,3,0xff8844,.35,1);
  expect(mesh.data.length%18).toBe(0);
  expect(mesh.data.every(Number.isFinite)).toBe(true);
});

for(const difficulty of [0,1]){
  const level=difficulty===0?6:12;
  it.each(['warrior','ranger','mage'])('герой %s уровня '+level+' может победить без экипировки, уходя от атак',cls=>{
    initNewGame(cls);
    getGame().level=level;
    const f=new Field(()=>{},()=>.97);
    const m=light(f,difficulty);
    f.hero={x:m.x,y:m.y+60};
    const start=f.hp;
    let goal=f.hero;
    let last=0;
    for(let i=0;i<1200 && m.hp && f.hp;i++){
      if(m.surge && m.turn!==last){
        last=m.turn;
        const safe=[0,1,2,3].map(j=>({x:m.x+60*Math.round(Math.cos(j*Math.PI/2)),y:m.y+60*Math.round(Math.sin(j*Math.PI/2))}))
          .find(p=>!struck(m.surge!,p));
        expect(safe).toBeDefined();
        goal=safe!;
      }
      f.act('low');
      f.act('skill');
      f.act('ultimate');
      const scale=Math.max(7.75,distance(goal,f.hero));
      f.step(.05,(goal.x-f.hero.x)/scale,(goal.y-f.hero.y)/scale,true);
    }
    expect(last).toBeGreaterThan(2);
    expect(m.hp).toBe(0);
    expect(m.landed).toBe(false);
    expect(f.hp).toBeGreaterThanOrEqual(start);
    expect(f.state.voyage?.ray).toBe(true);
  });
}
