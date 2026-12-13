import {it,expect} from 'vitest';
import {Field} from '../src/domain/field';
import {initNewGame} from '../src/app/state';

function setup(cls='warrior'){
  initNewGame(cls);
  const f=new Field(()=>{},()=>.95);
  const [m,other]=f.mobs;
  f.mobs=[m,other];
  f.hero={x:488,y:1080};
  m.hp=5000;
  m.root=10;
  other.root=10;
  return {f,m,other};
}
function tick(f:Field,n=1){
  for(let i=0;i<n;i++)f.step(.05,0,0,false);
}
it('selection attacks the chosen enemy at normal speed and stops on empty ground',()=>{
  const {f,m,other}=setup();
  tick(f);
  expect(m.hp).toBe(5000);
  f.target=m;
  tick(f);
  const hp=m.hp;
  expect(hp).toBe(5000-f.stats.atk);
  tick(f,8);
  expect(m.hp).toBe(hp);
  tick(f,17);
  expect(m.hp).toBe(hp-f.stats.atk);
  f.target=null;
  tick(f,30);
  expect(m.hp).toBe(hp-f.stats.atk);
  expect(other.aggro).toBe(false);
});
it('one manual hit starts repeated attacks, with no transfer on kill',()=>{
  const {f,m,other}=setup();
  f.act('attack');
  expect(f.target).toBe(m);
  m.hp=1;
  other.x=m.x+15;other.y=m.y;other.home={x:other.x,y:other.y};
  const hp=other.hp;
  tick(f,50);
  expect(m.hp).toBe(0);
  expect(f.target).toBeNull();
  expect(other.hp).toBe(hp);
});
it('a skill starts basic attacks even if it also kills a secondary enemy',()=>{
  const {f,m,other}=setup();
  f.state.level=10;f.refresh();
  other.x=m.x+5;other.y=m.y;other.home={x:other.x,y:other.y};other.hp=1;
  f.target=m;
  f.act('skill');
  expect(other.hp).toBe(0);
  const hp=m.hp;
  tick(f);
  expect(m.hp).toBe(hp-f.stats.atk);
});
it('waits for range without chasing, resumes after approach and cancels on retreat',()=>{
  const {f,m}=setup();
  f.hero.x+=120;
  f.target=m;
  tick(f);
  expect(f.hero.x).toBe(608);
  expect(m.hp).toBe(5000);
  f.hero.x-=120;
  f.step(.05,1,0,false);
  expect(m.hp).toBeLessThan(5000);
  f.hero.x+=310;
  tick(f);
  expect(f.target).toBeNull();
});
it('uses ranged distance and damages stronger bosses with a penalty',()=>{
  const {f,m}=setup('ranger');
  f.hero.x+=120;
  m.boss=true;m.level=5;
  f.target=m;
  tick(f);
  const first=5000-m.hp;
  expect(first).toBeGreaterThan(0);
  m.level=1;
  const hp=m.hp;
  tick(f,20);
  expect(hp-m.hp).toBeGreaterThan(first);
});
