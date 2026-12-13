import { addItem, getGame, type GameState } from '../app/state';
import { weaponId,rewardId } from '../data/items';

export const resources=['Железо','Шкура','Янтарь','Сердце элиты','Ядро босса'];
export function harvest(s:GameState,kind:number,elite:boolean,boss:boolean){
  const i=boss?4:elite?3:[0,1,2][kind%3];
  const name=resources[i],bag=s.materials??={};
  bag[name]=(bag[name]??0)+1;
  return name;
}
export function supplyOrder(s:GameState){
  const n=s.orders??0;
  const item=resources[n%3],quantity=4+n%3;
  return {item,quantity,gold:quantity*10,ready:(s.materials?.[item]??0)>=quantity};
}
export function designs(s:GameState){
  const list=Array.from({length:s.level>=25?5:3},(_,i)=>({
    id:weaponId(s.cls,s.level,i),cost:[3+i*2,1+i,2*i,Math.max(0,i-1),[0,0,1,3,7][i]]
  }));
  list.push({id:rewardId('shadow_plate',s.cls),cost:[4,6,0,0,0]},{id:rewardId('twilight_aegis',s.cls),cost:[7,12,4,2,1]});
  list.push({id:'wolf_fang',cost:[0,2,3,0,0]},{id:'storm_eye',cost:[2,0,9,2,1]});
  return list;
}
export function craftMaterials(id:string){
  const s=getGame(),bag=s.materials;
  const design=designs(s).find(d=>d.id===id);
  if(!bag || !design || design.cost.some((n,i)=>(bag[resources[i]]??0)<n))return false;
  design.cost.forEach((n,i)=>{if(n)bag[resources[i]]-=n;});
  addItem(id);s.crafted=true;
  return true;
}
