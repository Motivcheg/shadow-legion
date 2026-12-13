import {expect,it} from 'vitest';
import {Field} from '../src/domain/field';
import {initNewGame} from '../src/app/state';
import {forge} from '../src/domain/forge';
import {chapters} from '../src/domain/chronicle';

it('only the northern stash starts the watch story and the trail persists',()=>{
  initNewGame('warrior');
  let f=new Field(()=>{});
  f.hero={...f.caches[1]};f.lootChest();
  expect(chapters[0].done(f.state)).toBe(false);
  const start=forge(f.state).shards;
  for(let i=0;i<3;i++){
    f=new Field(()=>{});
    f.hero={...f.watchTrail[2]};
    if(i<2)expect(f.chest).toBeUndefined();
    f.hero={...f.watchTrail[i]};
    expect(f.chest).toBe(f.watchTrail[i]);
    f.lootChest();
    expect(f.chest).toBeUndefined();
    expect(chapters[0].done(f.state)).toBe(true);
  }
  f.lootChest();
  expect(forge(f.state).shards).toBe(start+4);
});
