import {it,expect,beforeEach} from 'vitest';
import {initNewGame} from '../src/app/state';
import {Field,distance} from '../src/domain/field';
import {hollows} from '../src/domain/landscape';
import {span,bridge,centre,edge,march,coaches,sites,vistas,trailPacks} from '../src/domain/continent';
import {Mesh} from '../src/game/realm/mesh';
import {monster} from '../src/game/realm/monsters';

beforeEach(()=>initNewGame('warrior'));

it('the playable world is exactly ten kilometres wide and high',()=>{
  expect(span).toBe(100000);
  for(const [x,y] of [[bridge-49999,centre],[bridge+49999,centre],[0,centre-49999],[0,centre+49999]]){
    const p={x,y};
    march(p,y===centre?Math.sign(x)*110:0,y===centre?0:Math.sign(y)*110);
    expect(edge(p.x,p.y)).toBeGreaterThanOrEqual(0);
    expect(distance(p,{x,y})).toBeLessThanOrEqual(1);
  }
  for(const p of [...coaches,...sites,...vistas,...hollows])expect(edge(p.x,p.y)).toBeGreaterThan(0);
});

it.each(hollows)('$boss has a telegraph, takes player hits and keeps its respawn across sectors',p=>{
  const f=new Field(()=>{},()=>.95);
  f.hero={x:p.x,y:p.y+60};
  f.step(.01,0,0,false);
  const m=f.mobs.find(m=>m.group?.form===p.form)!;
  expect(m.boss).toBe(true);
  expect(m.def.name).toBe(p.boss);
  expect(m.surge?.centers.length).toBeGreaterThan(0);
  expect(m.warning).toBeGreaterThan(.8);
  const model=new Mesh();
  monster(model,p.form,1,1,1,.5,false);
  expect(model.data.length).toBeGreaterThan(100);
  expect(model.data.every(Number.isFinite)).toBe(true);
  f.target=m;m.hp=1;f.act('attack');
  expect(m.hp).toBe(0);
  expect(f.state.materials?.['Ядро босса']).toBe(1);
  f.hero={x:450,y:1450};f.step(.01,0,0,false);
  expect(f.mobs.includes(m)).toBe(false);
  f.hero={x:p.x,y:p.y+250};f.step(.01,0,0,false);
  const back=f.mobs.find(b=>b.group?.form===p.form)!;
  expect(back.hp).toBe(0);
  expect(back.respawn).toBeGreaterThan(119);
  for(let i=0;i<1201;i++)f.step(.1,0,0,false);
  expect(back.hp).toBe(back.def.hp);
  expect(back.boss).toBe(true);
});

it('packs remain visible across the starting area seam and after returning',()=>{
  const f=new Field(()=>{});
  f.hero={x:1621,y:1580};f.step(.01,0,0,false);
  const near=()=>f.mobs.filter(m=>m.group && distance(m.home,trailPacks[0])<170);
  const group=near();
  expect(group.length).toBe(3);
  f.hero.x=1619;f.step(.01,0,0,false);
  expect(near()[0]).toBe(group[0]);
  for(const p of trailPacks){
    f.hero={x:p.x,y:p.y+260};f.step(.01,0,0,false);
    expect(f.mobs.filter(m=>m.group && distance(m.home,p)<170)).toHaveLength(3);
    expect(f.mobs.filter(m=>m.group).length).toBeLessThanOrEqual(27);
  }
});
