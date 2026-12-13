import {beforeEach,it,expect} from 'vitest';
import {addItem,addXp,equipItem,getGame,initNewGame,setGame} from '../src/app/state';
import {findItem,weaponId,grades} from '../src/data/items';
import {activeWeapon,forge,enhance,offer,supplies} from '../src/domain/forge';
import {Field} from '../src/domain/field';
import {learned,promote} from '../src/domain/mastery';
import {craftMaterials,designs,resources} from '../src/domain/workshop';
import {camp,mainland,sites} from '../src/domain/continent';
import {move,inTown} from '../src/domain/atlas';

beforeEach(()=>initNewGame('warrior'));

it('50 levels, three families and an explicit threshold for gold and crimson',()=>{
  for(const cls of ['warrior','ranger','mage'])for(let n=1;n<=50;n++)for(const [i,grade] of grades.entries()){
    const item=findItem('arm_'+cls+'_'+n+'_'+i);
    if(n<25 && i>2)expect(item).toBeUndefined();
    else expect([item?.rarity,item?.required]).toEqual([grade,n]);
  }
  addXp(1e8);
  expect([getGame().level,getGame().xp]).toEqual([50,0]);
  for(const id of ['arm_mage_30_4','arm_warrior_50_4']){
    addItem(id);
    getGame().level=49;
    expect(equipItem(id)).toBe(false);
  }
});
it.each([true,false])('destruction removes the correct instance and refunds gems · equipped %s',equipped=>{
  const s=getGame(),f=forge(s);
  s.level=25;
  const id=weaponId(s.cls,25,4);
  addItem(id,2);
  const w=f.weapons[1],other=f.weapons[2];
  w.level=5;w.gems=['split','vow'];
  if(equipped)expect(equipItem(id,w.uid)).toBe(true);
  const plan=offer(s,w.uid)!;
  expect(plan.destroy).toBeGreaterThan(0);
  expect(enhance(s,w.uid,()=>(plan.chance+.1)/100)).toBe(false);
  expect(f.weapons.includes(other)).toBe(true);
  expect(f.weapons.includes(w)).toBe(false);
  expect(f.gems.split).toBe(1);
  expect(activeWeapon(s).id).toBe('starter');
  expect(s.inventory?.[id]).toBe(1);
  expect(s.equipped?.w).toBeUndefined();
  setGame(JSON.parse(JSON.stringify(s)));
  expect(getGame().inventory?.[id]).toBe(1);
});
it('reset is different from destruction, higher tiers are harder',()=>{
  const s=getGame(),f=forge(s);
  let chance=101;
  for(let i=0;i<5;i++){
    addItem(weaponId(s.cls,25,i));
    const w=f.weapons[i+1];w.level=5;
    const plan=offer(s,w.uid)!;
    expect(plan.chance).toBeLessThan(chance);
    chance=plan.chance;
    supplies(s).runes=plan.cost;
    enhance(s,w.uid,()=>(chance+plan.destroy+.2)/100);
    expect(w.level).toBe(0);
    expect(f.weapons.includes(w)).toBe(true);
  }
});
it('material costs are atomic',()=>{
  const s=getGame();
  s.level=25;
  const d=designs(s)[4];
  s.materials=Object.fromEntries(resources.map((r,i)=>[r,d.cost[i]]));
  s.materials[resources[4]]--;
  expect(craftMaterials(d.id)).toBe(false);
  expect(s.materials[resources[0]]).toBe(d.cost[0]);
  s.materials[resources[4]]++;
  expect(craftMaterials(d.id)).toBe(true);
  expect(craftMaterials(d.id)).toBe(false);
  expect(equipItem(d.id)).toBe(true);
});
it('level and profession gates apply before any damage or cooldown',()=>{
  const f=new Field(()=>{},()=>.98);
  f.hero={x:488,y:1080};f.rage=100;
  const m=f.mobs[0];m.hp=10000;
  for(const [i,key] of (['low','skill','ultimate','first','second'] as const).entries()){
    const level=[5,10,15,20,30][i],hp=m.hp;
    f.state.level=level-1;f.act(key);expect(m.hp).toBe(hp);
    f.state.level=level;
    if(level>=20){expect(learned(f.state,key)).toBe(false);expect(promote(f.state)).toBe(true);}
    f.act(key);expect(m.hp).toBeLessThan(hp);
  }
  expect(promote(f.state)).toBe(false);
});
it('directional strike only hits the front of the cone',()=>{
  const f=new Field(()=>{},()=>.99);
  f.state.level=10;
  f.hero={x:488,y:1100};
  const [target,second,behind]=f.mobs;
  for(const [m,y] of [[second,1040],[behind,1140]] as const){
    m.x=508;m.y=y;m.home={x:m.x,y:m.y};
  }
  f.target=target;
  f.act('skill');
  expect(second.hp).toBeLessThan(second.def.hp);
  expect(behind.hp).toBe(behind.def.hp);
});
it('eastern road connects both ways, mounted speed and combat dismount',()=>{
  const f=new Field(()=>{});
  f.hero={x:450,y:1450};
  f.state.level=10;f.ride();f.step(.04,1,0,false);
  expect(f.hero.x-450).toBeCloseTo(155*.85*3.5*.04);
  for(let i=0;i<80;i++)move(f.hero,20,0);
  expect(mainland(f.hero)).toBe(true);
  for(let i=0;i<80;i++)move(f.hero,-20,0);
  expect(inTown(f.hero)).toBe(true);
  f.hero={x:488,y:1075};f.step(.05,0,0,false);
  expect(f.mounted).toBe(true);
  const hp=f.hp;
  for(let n=0;n<16;n++)f.step(.05,0,0,false);
  expect(f.hp).toBeLessThan(hp);
  expect(f.mounted).toBe(false);
  f.ride();expect(f.mounted).toBe(false);
});
it('misses, fully absorbed hits and failed actions leave riders mounted',()=>{
  const f=new Field(()=>{});
  f.state.level=10;f.ride();
  f.act('attack');
  expect(f.mounted).toBe(true);
  const m=f.mobs[0],hp=f.hp;
  m.aim={x:f.hero.x+100,y:f.hero.y};
  f['hit'](m);
  expect(f.mounted).toBe(true);
  m.aim={...f.hero};
  f.shield=5000;
  f['hit'](m);
  expect(f.hp).toBe(hp);
  expect(f.mounted).toBe(true);
  f.shield=1;
  f['hit'](m);
  expect(f.hp).toBeLessThan(hp);
  expect(f.mounted).toBe(false);
});
it('all elite archetypes appear and active squads remain bounded',()=>{
  const kinds=new Set<number>(),f=new Field(()=>{});
  const wildlife=new Set<number>();
  for(let i=-135;i<135;i++)for(let j=-140;j<150;j++){
    const c=camp(i,j);
    if(!c?.champion || c.lair)continue;
    if(c.settlement)kinds.add(c.kind);
    else {
      expect(c.kind).toBe(17+c.zone);
      wildlife.add(c.kind);
    }
  }
  expect([...kinds].sort()).toEqual([18,19,4]);
  expect(wildlife.size).toBeGreaterThanOrEqual(7);
  for(const p of sites){
    f.hero={x:p.x,y:p.y};f.step(.05,0,0,false);
    expect(f.mobs.filter(m=>m.group).length).toBeLessThanOrEqual(27);
  }
});
