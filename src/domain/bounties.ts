import type { GameState } from '../app/state';
import { regions } from './frontier';
import { firstWild,firstWarden,wardens,southernSpecies } from './threat';
import { supplies } from './forge';

export const bounties = [
  {id:'road', title:'Безопасный тракт', target:'Грабители и разведчики', kinds:[0,1], goal:4, runes:3, gold:60},
  {id:'mill', title:'Потушить горны', target:'Литейщики и часовые', kinds:[2,3], goal:5, runes:6, gold:100},
  {id:'gate', title:'Огонь капища', target:'Пепельный кантор', kinds:[5], goal:1, runes:8, gold:150},
  {id:'ice', title:'Следы во льду', target:'Инейники и ледяные часовые', kinds:[6,7], goal:6, runes:10, gold:200},
  {id:'crown', title:'Последняя оттепель', target:'Собиратель зим', kinds:[8], goal:1, runes:15, gold:400},
  {id:'grove', title:'Засада в роще', target:'Ловчие на западе', kinds:[9], goal:6, runes:4, gold:90},
  {id:'mine', title:'Медная жила', target:'Рудокопы на востоке', kinds:[10], goal:5, runes:7, gold:135},
  {id:'shore', title:'Хруст панцирей', target:'Крабы и сирены в Грозовой гавани', kinds:[14,15], goal:4, runes:7, gold:150},
  {id:'tide', title:'Зов из глубины', target:'Левиафан у северного маяка', kinds:[16], goal:1, runes:14, gold:350},
  ...regions.map((r,i)=>({id:'hunt'+i,title:r.name,target:southernSpecies[i].name,kinds:[firstWild+i],goal:6,runes:4+r.level,gold:70+25*r.level})),
  ...wardens.map((b,i)=>({id:'lord'+i,title:'Предел · '+regions[b.zone].name,target:b.name,kinds:[firstWarden+i],goal:1,runes:b.level*2,gold:b.level*65})),
];

export function progress(s:GameState, id:string) {
  return s.bounties?.kills[id] ?? 0;
}

export function recordKill(s:GameState, kind:number) {
  const task=bounties.find(b=>b.kinds.includes(kind));
  if(!task) return;
  const journal=s.bounties ??= {kills:{},claimed:[]};
  const count=progress(s,task.id);
  if(count>=task.goal) return;
  journal.kills[task.id]=count+1;
  if(count+1===task.goal) return task.title;
}

export function collect(s:GameState,id:string) {
  const task=bounties.find(b=>b.id===id);
  const journal=s.bounties;
  if(!journal || !task || progress(s,id)<task.goal || journal.claimed.includes(id)) return false;
  journal.claimed.push(id);
  supplies(s).runes+=task.runes;
  s.gold+=task.gold;
  return true;
}
