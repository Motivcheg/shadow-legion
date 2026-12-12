import type { GameState } from '../app/state';

export const hunts=[
  {prey:9,elite:11,zone:5,name:'Терновник',seal:'Лист',target:'ловчих',x:-590,y:650},
  {prey:10,elite:12,zone:6,name:'Медный клык',seal:'Медь',target:'рудокопов',x:1490,y:650},
];

export type SealProgress={
  traces:Record<number,number>;
  seals:number[];
  victories:number;
  cleared?:boolean;
};
export function unlocked(s:GameState){
  return hunts.every(h=>s.expedition?.seals.includes(h.elite));
}
export function ready(s:GameState,elite:number){
  return s.expedition?.traces[elite]===4;
}
export function trace(s:GameState,kind:number,random:()=>number){
  const hunt=hunts.find(h=>h.prey===kind || h.elite===kind);
  if(!hunt) return;
  const journal=s.expedition??={traces:{},seals:[],victories:0};
  const key=hunt.elite;
  if(kind===key){
    journal.traces[key]=0;
    if(journal.seals.includes(key)) return;
    journal.seals.push(key);
    return unlocked(s)?'Открыт Зал корней в роще':'Печать «'+hunt.seal+'» · 1/2';
  }
  if(ready(s,key)) return;
  const n=(journal.traces[key]??0)+1;
  if(n===4 || (n>=2 && random()<.4)){
    journal.traces[key]=4;
    return 'На карте · '+hunt.name;
  }
  journal.traces[key]=n;
  return 'Следы · '+n+'/4';
}

export function closeHall(s:GameState){
  const j=s.expedition;
  if(!j?.cleared) return false;
  j.cleared=false;
  j.seals=[];
  j.traces={};
  return true;
}
