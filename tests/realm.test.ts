import { it,expect } from 'vitest';
import { Camera } from '../src/game/realm/camera';
import { move,cityBlocks,residents } from '../src/domain/atlas';
import { initNewGame } from '../src/app/state';
import { Field } from '../src/domain/field';
import { previewActor } from '../src/game/realm/actors';

it.each([[393,873],[873,393],[1280,720]])('касания и области атак в 3D совпадают с картой %i × %i',(w,h)=>{
  const c=new Camera(),player={x:450,y:1370};
  for(const zoom of [.8,1,1.26]){
    for(const center of [undefined,{x:w*.3,y:h*.24}]){
      c.follow(player,w,h,center,zoom);
      for(const p of [player,...residents,{x:610,y:1100}]){
        for(const z of [0,36,64]){
          const screen=c.project(p.x,p.y,z);
          const world=c.point(screen.x,screen.y,z);
          expect(world.x).toBeCloseTo(p.x,7);
          expect(world.y).toBeCloseTo(p.y,7);
        }
      }
    }
  }
});

it('рывок не проходит сквозь башню, но у ворот можно пройти',()=>{
  initNewGame('warrior');
  const f=new Field(()=>{});
  f.hero={x:488,y:1280};
  f.facing={x:1,y:0};
  f.act('dash');
  for(let i=0;i<5;i++) f.step(.04,1,0,false);
  expect(f.hero.x).toBe(516);
  const p={x:450,y:1370};
  move(p,0,-108);
  expect(p.y).toBe(1262);
});

it('все жители доступны с площади',()=>{
  for(const n of residents)expect(cityBlocks.some(([l,t,r,b])=>n.x>l && n.x<r && n.y>t && n.y<b)).toBe(false);
});

it.each(['warrior','ranger','mage'])('модель класса %s состоит из конечных треугольников',cls=>{
  const data=previewActor(cls,'#8899ff',.5).data;
  expect(data.length).toBeGreaterThan(1800);
  expect(data.length%18).toBe(0);
  expect(data.every(Number.isFinite)).toBe(true);
});
