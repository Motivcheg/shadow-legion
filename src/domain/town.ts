import { addItem, getGame } from '../app/state';
import { findItem } from '../data/items';
import { forge } from './forge';

export const wares=[
  {id:'worn_mail',price:120},
  {id:'wooden_charm',price:100},
  {id:'bone_dagger',price:165},
  {id:'wolf_fang',price:520},
];

export function buy(id:string){
  const offer=wares.find(o=>o.id===id),s=getGame();
  if(!offer || s.gold<offer.price) return false;
  s.gold-=offer.price;
  addItem(id);
  return true;
}

export function deposit(id:string,uid:number){
  const s=getGame(), bag=s.inventory, d=findItem(id);
  if(!d || !bag || !(bag[id]>0)) return false;
  const f=forge(s);
  const index=f.weapons.findIndex(w=>w.uid===uid && w.id===id && w.uid!==f.active);
  if(d.slot==='w' && index<0) return false;
  const weapon=index<0?undefined:f.weapons.splice(index,1)[0];
  (s.vault??=[]).push({id,weapon});
  if(!--bag[id]) delete bag[id];
  return true;
}

export function withdraw(index:number){
  const s=getGame(), store=s.vault;
  if(!store || !Number.isInteger(index) || !store[index]) return false;
  const [{id,weapon}]=store.splice(index,1);
  if(weapon) forge(s).weapons.push(weapon);
  const bag=s.inventory??={};
  bag[id]=(bag[id]??0)+1;
  return true;
}
