import { beforeEach, expect, it } from 'vitest';
import { addItem, equipItem, getGame, initNewGame, setGame } from '../src/app/state';
import { forge } from '../src/domain/forge';
import { buy, deposit, withdraw } from '../src/domain/town';
import { Field } from '../src/domain/field';
import { area, move, inTown, pass, trails, waypoint } from '../src/domain/atlas';
import { progress } from '../src/domain/bounties';

beforeEach(()=>initNewGame('warrior'));

it.each([0,1])('дорога %i соединяет площадь и крепость в обе стороны',side=>{
  const road=trails[side], p={x:450,y:1450};
  for(const i of [2,4,6,4,2,0]){
    const x=road[i], y=road[i+1];
    while(p.x!==x || p.y!==y){
      const step=(d:number)=>Math.sign(d)*Math.min(7,Math.abs(d));
      const prev={...p};
      move(p,step(x-p.x),step(y-p.y));
      expect(p).not.toEqual(prev);
    }
    expect(area(y,x)).toBe(i===0?0:i===6?3:5+side);
  }
  expect(inTown(p)).toBe(true);
});

it('рывок не выводит за кромку леса, маршрут обходит угол',()=>{
  const p={x:-100,y:pass+12};
  move(p,0,-108);
  expect(p.y).toBe(pass);
  const target={x:450,y:-540};
  const turn=waypoint(p,target);
  expect(turn.y).toBeGreaterThan(pass);
  expect(turn.x).toBeGreaterThan(0);
  expect(waypoint(turn,target)).toBe(target);
});

it.each([9,10])('на широте города за воротами есть бой и региональная награда %i',kind=>{
  const f=new Field(()=>{},()=>.95);
  const m=f.mobs.find(m=>m.kind===kind)!;
  f.hero={x:m.x,y:m.y+25};
  f.step(.01,0,0,false);
  expect(m.aggro).toBe(true);
  m.hp=1;
  f.act('attack');
  expect(progress(f.state,kind===9?'grove':'mine')).toBe(1);
  const stock=forge(f.state);
  expect([stock.shards,stock.marks]).toEqual(kind===9?[1,0]:[0,1]);
});

it('за городскими воротами преследование прекращается',()=>{
  const f=new Field(()=>{});
  const m=f.mobs.find(m=>m.kind===9)!;
  f.hero={x:m.x+70,y:m.y};
  f.step(.01,0,0,false);
  expect(m.aggro).toBe(true);
  f.hero.x=1;
  f.step(.01,0,0,false);
  expect(m.aggro).toBe(false);
});

it('склад сохраняет экземпляр после перезапуска, надетую вещь нельзя положить',()=>{
  const id='moon_lance', s=getGame(), f=forge(s);
  addItem(id,2);
  const [a,b]=f.weapons.filter(w=>w.id===id);
  equipItem(id,a.uid);
  b.level=3;
  b.gems.push('vow');
  expect(deposit(id,a.uid)).toBe(false);
  expect(deposit(id,b.uid)).toBe(true);
  setGame(JSON.parse(JSON.stringify(s)));
  expect(getGame().inventory?.[id]).toBeUndefined();
  expect(withdraw(0)).toBe(true);
  expect(withdraw(0)).toBe(false);
  expect(forge(getGame()).weapons.find(w=>w.uid===b.uid)).toEqual(b);
  expect(getGame().inventory?.[id]).toBe(1);
});

it('купец проверяет цену, склад переносит одну вещь из стопки',()=>{
  const s=getGame(), id='worn_mail';
  s.gold=119;
  expect(buy(id)).toBe(false);
  s.gold++;
  expect(buy(id)).toBe(true);
  expect(s.gold).toBe(0);
  addItem(id);
  expect(deposit(id,0)).toBe(true);
  expect(s.inventory?.[id]).toBe(1);
  expect(withdraw(0)).toBe(true);
  expect(s.inventory?.[id]).toBe(2);
});
