import {it,expect} from 'vitest';
import {addItem,equipItem,getGame,initNewGame,previewEquipment,setGame} from '../src/app/state';
import {activeWeapon,forge} from '../src/domain/forge';
import {buy} from '../src/domain/town';
import {exchange} from '../src/domain/hunt';
import {findItem,rewardId,weaponClass,weaponId} from '../src/data/items';

const classes=['warrior','ranger','mage'];
for(const cls of classes){
  it(cls+' can only wield its own family, regardless of tier or source',()=>{
    initNewGame(cls);
    const s=getGame();
    s.level=50;
    for(const owner of classes){
      for(const id of [weaponId(owner,1,0),weaponId(owner,50,4),
        ...['rust_blade','bone_dagger','moon_lance','void_reaver','ash_blade','ember_tooth','wave_breaker'].map(base=>rewardId(base,owner))]){
        expect(weaponClass(findItem(id)!)).toBe(owner);
        addItem(id);
        const uid=forge(s).serial,previous=forge(s).active;
        expect(!!previewEquipment(id,uid)).toBe(owner===cls);
        expect(equipItem(id,uid)).toBe(owner===cls);
        if(owner!==cls){
          expect(forge(s).active).toBe(previous);
          expect(s.inventory?.[id]).toBe(1);
        }
      }
    }
    for(const owner of classes){
      const id=rewardId('worn_mail',owner);
      addItem(id);
      expect(!!previewEquipment(id)).toBe(owner===cls);
      expect(equipItem(id)).toBe(owner===cls);
    }
  });
  it(cls+' receives usable shop and forge rewards with equivalent stats',()=>{
    initNewGame(cls);
    const s=getGame();
    expect(buy('bone_dagger')).toBe(true);
    expect(equipItem(rewardId('bone_dagger',cls))).toBe(true);
    forge(s).marks=30;
    expect(exchange('ash_blade')).toBe(true);
    const id=rewardId('ash_blade',cls);
    expect(findItem(id)?.atk).toBe(findItem('ash_blade')?.atk);
    expect(equipItem(id)).toBe(true);
  });
}
it('restores a foreign weapon to the bag exactly once without losing upgrades',()=>{
  initNewGame('warrior');
  const s=getGame();
  addItem('moon_lance');
  equipItem('moon_lance');
  const weapon=activeWeapon(s);
  weapon.level=5;
  weapon.gems=['echo'];
  s.cls='mage';
  setGame(s);setGame(s);
  expect(activeWeapon(s).id).toBe('starter');
  expect(s.equipped?.w).toBeUndefined();
  expect(s.inventory?.moon_lance).toBe(1);
  expect(forge(s).weapons.find(w=>w.uid===weapon.uid)).toMatchObject({level:5,gems:['echo']});
});
