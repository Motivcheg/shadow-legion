import { beforeEach,expect,it } from 'vitest';
import { addItem, equipItem, getGame, initNewGame, salvage } from '../src/app/state';
import { forge } from '../src/domain/forge';
import { quoteSale, sellBatch, deposit } from '../src/domain/town';
import { Field } from '../src/domain/field';
import { visit } from '../src/ui/town';

beforeEach(()=>initNewGame('warrior'));

it('продажа выбранных экземпляров и части стопки возвращает талисманы',()=>{
  const s=getGame(),f=forge(s),gold=s.gold;
  addItem('rust_blade',3);
  addItem('wooden_charm',3);
  const [a,b,c]=f.weapons.filter(w=>w.id==='rust_blade');
  b.level=3;
  b.gems.push('echo');
  equipItem(a.id,a.uid);
  const charm={id:'wooden_charm',uid:0};
  const items=[b,charm,charm];
  expect(quoteSale(items)).toEqual({gold:80,improved:1,gems:1});
  expect(sellBatch(items)).toBe(false);
  expect(sellBatch(items,true)).toBe(true);
  expect(s.gold).toBe(gold+80);
  expect(f.gems.echo).toBe(1);
  expect(f.weapons).toContain(a);
  expect(f.weapons).toContain(c);
  expect(f.weapons).not.toContain(b);
  expect(s.inventory).toEqual({wooden_charm:1,rust_blade:1});
});

it('ошибка в выборе отменяет всю продажу',()=>{
  const s=getGame(),f=forge(s);
  addItem('rust_blade',3);
  const [a,b,c]=f.weapons.filter(w=>w.id==='rust_blade');
  equipItem(a.id,a.uid);
  deposit(c.id,c.uid);
  const before=JSON.stringify(s);
  for(const bad of [a,b,c,{id:'missing',uid:0}]) expect(sellBatch([b,bad],true)).toBe(false);
  expect(JSON.stringify(s)).toEqual(before);
});

it('разбор после подтверждения возвращает вставки ровно один раз',()=>{
  addItem('rust_blade');
  const f=forge(getGame()), w=f.weapons.find(w=>w.id==='rust_blade')!;
  w.level=4;
  w.gems.push('split');
  expect(salvage(w.id,w.uid,true)).toBe(true);
  expect(salvage(w.id,w.uid,true)).toBe(false);
  expect([f.gems.split,f.shards]).toEqual([1,2]);
});

it('услуги недоступны на охоте даже при прямом вызове',()=>{
  const field=new Field(()=>{});
  field.hero.y=1110;
  const before=JSON.stringify(field.state);
  for(const id of ['craft','socket','forge','enhance','smith','sell','shop','buy']) visit(field,id,'bone_dagger');
  expect(JSON.stringify(field.state)).toBe(before);
});

it('награды в столбик видны семь секунд независимо от боевых подсказок',()=>{
  const f=new Field(()=>{},()=>.07);
  f.hero.y=1060;
  f.mobs[0].hp=1;
  f.act('attack');
  expect(f.state.inventory?.rust_blade).toBeUndefined();
  f.tell('Уклонение');
  f.hero.y=1370;
  for(let i=0;i<138;i++) f.step(.05,0,0,false);
  expect(f.loot.split('\n')).toEqual(['Железо +1','Руны +1','Золото +12','Опыт +16']);
  for(let i=0;i<4;i++) f.step(.05,0,0,false);
  expect(f.loot).toBe('');
});
