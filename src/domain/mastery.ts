import type { GameState } from '../app/state';
export const careers:Record<string,string[]>={
  warrior:['Ратник','Маршал','Натиск','Приговор'],
  mage:['Чародей','Архонт','Искра','Разлом'],
  ranger:['Следопыт','Ловчий','Метка','Сокол']
};
export const unlocks={attack:1,dash:1,low:5,skill:10,ultimate:15,first:20,second:30};
export type Action=keyof typeof unlocks;
export function learned(s:GameState,a:Action){
  return s.level>=unlocks[a] && (s.profession??0)>=(a==='second'?2:a==='first'?1:0);
}
export function promote(s:GameState){
  const rank=s.profession??0;
  if(rank>=2 || s.level<20+rank*10)return false;
  s.profession=rank+1;
  return true;
}
