import { beforeEach, it, expect } from 'vitest';
import { addItem, equipItem, getGame, initNewGame, previewEquipment, statsOf, powerOf, setGame } from '../src/app/state';
import { forge, supplies } from '../src/domain/forge';
import { Field, area, north } from '../src/domain/field';
import { collect, progress, recordKill } from '../src/domain/bounties';

beforeEach(()=>initNewGame('warrior'));

it('предпросмотр двух копий учитывает разные заточки и ничего не меняет',()=>{
  const s=getGame();
  addItem('moon_lance',2);
  const [a,b]=forge(s).weapons.filter(w=>w.id==='moon_lance');
  a.level=6;
  b.level=1;
  a.gems.push('echo');
  equipItem(a.id,a.uid);
  const snapshot=JSON.stringify(s);
  const preview=previewEquipment(b.id,b.uid)!;
  expect(preview.after.atk).toBeLessThan(preview.before.atk);
  expect(JSON.stringify(s)).toBe(snapshot);
  expect(equipItem(b.id,b.uid)).toBe(true);
  expect(preview.after).toEqual({...statsOf('hero_warrior'),power:powerOf('hero_warrior')});
});

it('сравнение показывает и выигрыш, и потерю при замене амулета',()=>{
  addItem('wooden_charm');
  addItem('wolf_fang');
  expect(previewEquipment('wooden_charm')!.after.hp).toBe(1275);
  equipItem('wooden_charm');
  const {before,after}=previewEquipment('wolf_fang')!;
  expect(after.hp-before.hp).toBe(-5);
  expect(after.atk-before.atk).toBe(4);
});

it('заточка слота брони сохраняется в прогнозе',()=>{
  getGame().gear.hero_warrior.a=4;
  addItem('shadow_plate');
  const p=previewEquipment('shadow_plate')!;
  expect(p.after.def-p.before.def).toBe(9);
  equipItem('shadow_plate');
  expect(p.after.hp).toBe(statsOf('hero_warrior').hp);
});

it('награда за охоту выдаётся единожды даже после перезапуска',()=>{
  const s=getGame();
  const runes=supplies(s).runes;
  expect(collect(s,'road')).toBe(false);
  for(const kind of [0,1,1,0,1]) recordKill(s,kind);
  expect(progress(s,'road')).toBe(4);
  expect(collect(s,'road')).toBe(true);
  expect(supplies(s).runes).toBe(runes+3);
  setGame(JSON.parse(JSON.stringify(s)));
  expect(collect(getGame(),'road')).toBe(false);
});

it('перевал доступен пешком через северную границу',()=>{
  const f=new Field(()=>{});
  f.hero={x:45,y:10};
  for(let i=0;i<120;i++) f.step(.05,0,-1,false);
  expect(area(f.hero.y)).toBe(4);
  expect(f.hero.y).toBe(-north);
});

it('кольцо поражает только красную зону, за ним следует удар по земле',()=>{
  for(const offset of [35,95]){
    const f=new Field(()=>{});
    const boss=f.mobs.find(m=>m.kind===8)!;
    f.hero={x:boss.x+offset,y:boss.y};
    for(let i=0;i<32;i++) f.step(.05,0,0,false);
    expect(f.hp===f.stats.hp).toBe(offset===35);
    for(let i=0;i<32;i++) f.step(.05,0,0,false);
    expect(boss.ring).toBe(false);
    expect(boss.warning).toBeGreaterThan(0);
  }
});

it('Владыка оставляет уникальный амулет при удачном броске',()=>{
  getGame().level=9;
  const f=new Field(()=>{},()=>.039);
  const boss=f.mobs.find(m=>m.kind===8)!;
  f.hero={x:boss.x,y:boss.y+40};
  boss.hp=1;
  f.act('attack');
  expect(f.state.inventory?.frost_heart).toBe(1);
  expect(progress(f.state,'crown')).toBe(1);
  expect(equipItem('frost_heart')).toBe(true);
});
