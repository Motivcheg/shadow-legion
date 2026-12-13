import {beforeEach,expect,it} from 'vitest';
import {getGame,initNewGame} from '../src/app/state';
import {Field} from '../src/domain/field';
import {move,places} from '../src/domain/atlas';
import {activeWeapon,enhance,supplies} from '../src/domain/forge';
import {claimChapter} from '../src/domain/chronicle';
import {craftMaterials,designs,resources} from '../src/domain/workshop';

beforeEach(()=>initNewGame('warrior'));
it('the saddle is earned at ten',()=>{
  const f=new Field(()=>{});f.state.level=9;f.ride();expect(f.mounted).toBe(false);
  f.state.level=10;f.ride();expect(f.mounted).toBe(true);
});
it('opened caches and explored sectors survive field recreation',()=>{
  const f=new Field(()=>{});f.hero={...f.caches[0]};
  f.step(.01,0,0,false);f.lootChest();
  const money=f.state.gold;
  expect(f.loot).toContain('Золото');
  const again=new Field(()=>{});again.hero={...f.hero};again.lootChest();
  expect(again.state.gold).toBe(money);
  expect(again.state.explored).toHaveLength(1);
  expect(claimChapter(f.state)).toBe(true);expect(claimChapter(f.state)).toBe(false);
});
it('healing is limited and refills at the market',()=>{
  const f=new Field(()=>{});f.hero={...places[1]};f.hp=1;
  expect(f.drink()).toBe(true);expect(f.drink()).toBe(false);expect(f.state.flasks).toBe(2);
  f.hero={...places[0]};f.step(.01,0,0,false);expect(f.state.flasks).toBe(3);
});
it('the south and north boundaries can be crossed in both directions',()=>{
  for(const [x,y,dx,dy] of [[6238,5000,10,0],[450,-957,0,-10],[-719,800,-10,0],[0,13435,0,10]]){
    const p={x,y};move(p,dx,dy);expect(p).toEqual({x:x+dx,y:y+dy});
    move(p,-dx,-dy);expect(p).toEqual({x,y});
  }
});
it('the story remembers earlier crafting and tempering',()=>{
  const s=getGame();supplies(s).runes=5;enhance(s,activeWeapon(s).uid,()=>0);
  s.materials=Object.fromEntries(resources.map(r=>[r,20]));
  expect(craftMaterials(designs(s)[0].id)).toBe(true);
  s.fieldNotes=2;expect(claimChapter(s)).toBe(true);expect(claimChapter(s)).toBe(true);
  expect(claimChapter(s)).toBe(false);
});
for(const [kind,points] of [[5,3],[8,6]]){
  it('sanctuary '+kind+' starts an avoidable second phase',()=>{
    const f=new Field(()=>{}),m=f.mobs.find(x=>x.kind===kind)!;
    f.hero={x:m.x,y:m.y+65};m.hp=Math.floor(m.hp*.49);f.step(.04,0,0,false);
    expect(m.surge?.centers).toHaveLength(points);
    expect(m.warning).toBeGreaterThan(1);
    f.act('attack');expect(m.hp).toBeLessThan(Math.floor(m.def.hp*.49));
  });
}
