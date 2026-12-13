import { beforeEach, it, expect } from 'vitest';
import { Field, distance } from '../src/domain/field';
import { getGame, initNewGame, addItem } from '../src/app/state';
import { supplies, forge, enhance, toggleStone, offer } from '../src/domain/forge';

beforeEach(()=>initNewGame('warrior'));

it('движение не блокирует обычную атаку, навык и рывок',()=>{
  const f=new Field(()=>{},()=>.95);
  f.state.level=10; f.refresh();f.mobs[0].hp=1500;
  f.mobs[0].y=1140;
  f.hero={x:488,y:1180};
  f.step(.03,1,0,true);
  expect(f.mobs[0].hp).toBe(1500-f.stats.atk);
  f.act('skill');
  expect(f.mobs[0].hp).toBe(1500-f.stats.atk-Math.round(2.2*f.stats.atk));
  f.act('dash');
  for(let i=0;i<5;i++) f.step(.04,1,0,true);
  expect(f.hero.x).toBeGreaterThan(590);
  expect(f.hero.y).toBe(1180);
});

it('патруль делает паузы и не уходит от места появления',()=>{
  const f=new Field(()=>{},()=>.4);
  const m=f.mobs[0];
  f.step(.05,0,0,false);
  expect(distance(m,m.home)).toBe(0);
  let moved=false;
  for(let i=0;i<450;i++){
    f.step(.05,0,0,false);
    moved ||= distance(m,m.home)>10;
    expect(distance(m,m.home)).toBeLessThan(54);
  }
  expect(moved).toBe(true);
});

it.each(['warrior','ranger','mage'])('усиленная ульта %s попадает по группе и тратит ярость один раз',cls=>{
  initNewGame(cls);
  const f=new Field(()=>{},()=>.95);
  f.hero={x:488,y:1060};
  f.mobs[1].x=363;
  f.mobs[1].y=1040;
  f.state.level=15;f.refresh();f.rage=100;
  f.act('ultimate');
  expect(f.rage).toBe(0);
  expect(f.mobs[0].hp).toBe(0);
  expect(f.mobs[1].hp).toBeLessThan(30);
  const hp=f.mobs[1].hp;
  f.act('ultimate');
  expect(f.mobs[1].hp).toBe(hp);
});

it('руны и талисманы независимы, неудача одной копии не меняет другую',()=>{
  const s=getGame(), stock=supplies(s);
  s.gold=0;
  addItem('moon_lance',2);
  const [a,b]=forge(s).weapons.filter(w=>w.id==='moon_lance');
  expect(toggleStone(s,'echo',a.uid)).toBe(true);
  expect(stock.runes).toBe(3);
  expect(enhance(s,a.uid,()=>0)).toBe(true);
  expect(enhance(s,a.uid,()=>0)).toBe(true);
  expect(enhance(s,a.uid,()=>0)).toBeNull();
  stock.runes++;
  expect(enhance(s,a.uid,()=>.99)).toBe(false);
  expect(offer(s,a.uid)?.chance).toBe(78);
  expect(a.level).toBe(2);
  expect(a.gems).toEqual(['echo']);
  expect(b.level).toBe(0);
  expect(stock.runes).toBe(0);
});

it('каждая пятая победа приносит готовый талисман',()=>{
  const s=getGame(), stock=supplies(s);
  stock.kills=4;
  const f=new Field(()=>{},()=>0);
  f.hero={x:488,y:1078};
  f.state.level=15;f.refresh();f.rage=100;
  f.act('ultimate');
  expect(stock.runes).toBe(4);
  expect(forge(s).gems.split).toBe(1);
});
