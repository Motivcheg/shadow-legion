import {it,expect} from 'vitest';
import { getGame,initNewGame,setGame } from '../src/app/state';
import { learn,available,training } from '../src/domain/talents';
import { Field } from '../src/domain/field';

function setup(cls:string,branch:number){
  initNewGame(cls);
  const s=getGame();
  s.level=15;
  for(let i=0;i<3;i++) expect(learn(s,branch,i)).toBe(true);
  const f=new Field(()=>{},()=>.95);
  f.hero={x:488,y:1060};
  f.mobs[0].hp=5000;
  return f;
}

it('старому сохранению полагаются очки, финал только один, нельзя перескочить ступень',()=>{
  initNewGame('warrior');
  const s=getGame();
  expect(available(s)).toBe(0);
  expect(learn(s,0,0)).toBe(false);
  s.level=60;
  expect(available(s)).toBe(5);
  expect(learn(s,1,1)).toBe(false);
  for(const [b,j] of [[0,0],[1,0],[0,1],[0,2],[1,1]])expect(learn(s,b,j)).toBe(true);
  setGame(JSON.parse(JSON.stringify(s)));
  expect(learn(getGame(),1,2)).toBe(false);
  expect(available(getGame())).toBe(0);
  expect(training(getGame()).has('blood')).toBe(true);
  expect(training(getGame()).has('wall')).toBe(false);
});

it('берсерк на половине здоровья быстрее копит ярость и бьёт сильнее',()=>{
  const f=setup('warrior',0);
  f.hp=f.stats.hp/2;
  f.act('attack');
  expect(f.mobs[0].hp).toBe(5000-Math.round(f.stats.atk*1.3));
  expect(f.rage).toBe(24);
  f.act('skill');
  expect(f.skill).toBe(3);
});
it('защитник получает щит и ярость от попадания',()=>{
  const f=setup('warrior',1);
  f.act('skill');
  expect(f.shield).toBe(Math.round(.08*f.stats.hp));
  f.target=null; // Измеряем ярость только от входящего удара.
  for(let i=0;i<15;i++) f.step(.05,0,0,false);
  expect(f.hp).toBe(f.stats.hp);
  expect(f.rage).toBe(14);
});
it('снайпер стреляет дальше',()=>{
  const f=setup('ranger',0);
  f.hero.y=830;
  f.target=f.mobs[0];
  f.act('attack');
  expect(f.target.hp).toBe(5000-Math.round(f.stats.atk*1.35));
  expect(f.build.crit).toBe(27);
});
it('стрелок усиливает каждую третью атаку',()=>{
  const f=setup('ranger',1);
  for(let i=0;i<3;i++){f.attack=0;f.act('attack');}
  expect(f.mobs[0].hp).toBe(5000-2*f.stats.atk-Math.round(1.55*f.stats.atk));
  f.act('dash');
  expect(f.dash).toBe(2);
});
it('разрушитель увеличивает радиус и возвращает ярость',()=>{
  const f=setup('mage',0);
  f.rage=100;
  f.act('ultimate');
  expect(f.rage).toBe(30);
  expect(f.effects[0].burst).toBe(176);
});
it('стихии удерживают врагов и не сокращают действующие оковы',()=>{
  const f=setup('mage',1);
  const m=f.mobs[1];
  m.x=420;m.y=1040;m.hp=5000;
  f.act('skill');
  f.rage=100;
  f.act('ultimate');
  expect(f.mobs[0].root).toBe(2.8);
  expect(m.root).toBe(2);
});
