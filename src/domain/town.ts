import { addItem, getGame, sellItem, sellPriceOf } from '../app/state';
import { findItem,rewardId } from '../data/items';
import { forge } from './forge';

export const wares=[
  {id:'worn_mail',price:120},
  {id:'wooden_charm',price:100},
  {id:'bone_dagger',price:165},
  {id:'wolf_fang',price:520},
];

export function stock(){
  return getGame().shortage?wares.filter(o=>o.id!=='wolf_fang'):wares;
}

export function buy(id:string){
  const offer=stock().find(o=>o.id===id),s=getGame();
  if(!offer || s.gold<offer.price) return false;
  s.gold-=offer.price;
  addItem(rewardId(id,s.cls));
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

export type SaleItem={id:string;uid:number};
export function quoteSale(items:SaleItem[]){
  const s=getGame(), f=forge(s);
  const seen=new Set<number>(), counts:Record<string,number>={};
  let gold=0, improved=0, gems=0;
  if(!items.length) return;
  for(const {id,uid} of items){
    const d=findItem(id);
    counts[id]=(counts[id]??0)+1;
    if(!d || counts[id]>(s.inventory?.[id]??0)) return;
    if(d.slot==='w'){
      const w=f.weapons.find(w=>w.id===id && w.uid===uid);
      if(!w || uid===f.active || seen.has(uid)) return;
      seen.add(uid);
      if(w.level) improved++;
      gems+=w.gems.length;
    } else if(uid!==0) return;
    gold+=sellPriceOf(id);
  }
  return {gold,improved,gems};
}

export function sellBatch(items:SaleItem[],confirmed=false){
  const quote=quoteSale(items);
  if(!quote || !confirmed) return false;
  for(const item of items) sellItem(item.id,item.uid,true);
  return true;
}
