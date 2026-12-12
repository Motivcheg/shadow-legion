import type { GameState } from '../app/state';

type Path={name:string;nodes:[string,string,string][]};
export const paths:Record<string,Path[]>={
  warrior:[
    {name:'Берсерк',nodes:[
      ['fury','Натиск','Обычный удар даёт на 6 ярости больше.'],
      ['tempo','Разгон','Пробивной удар готов на 1 с раньше.'],
      ['blood','На пределе','При половине ОЗ или меньше обычные удары сильнее на 30%.'],
    ]},
    {name:'Защитник',nodes:[
      ['guard','Закалка','Получаемый урон снижен ещё на 10%.'],
      ['retort','Отпор','При попадании врага получаешь ещё 8 ярости.'],
      ['wall','Бастион','Пробивной удар даёт щит в 8% максимальных ОЗ. Щиты не складываются.'],
    ]},
  ],
  ranger:[
    {name:'Снайпер',nodes:[
      ['reach','Дальний бой','Дальность всех атак увеличена на 3,5 м.'],
      ['eye','Верный глаз','Шанс крита увеличен на 7 п. п.'],
      ['sight','На прицеле','Обычные атаки с расстояния от 13 м сильнее на 35%.'],
    ]},
    {name:'Стрелок',nodes:[
      ['haste','Беглый огонь','Скорость обычных атак выше на 15%.'],
      ['fleet','Скользящий шаг','Рывок готов на 1 с раньше.'],
      ['third','Третья стрела','Каждая третья обычная атака сильнее на 55%.'],
    ]},
  ],
  mage:[
    {name:'Разрушитель',nodes:[
      ['blast','Ударная волна','Радиус Метеора больше на 3,2 м.'],
      ['spark','Раскалённые цепи','Урон Оков тени выше на 25%.'],
      ['embers','Из пепла','Метеор возвращает 30 ярости.'],
    ]},
    {name:'Стихии',nodes:[
      ['ice','Мерзлота','Оковы удерживают врага ещё 0,8 с.'],
      ['tempo','Круговорот','Оковы тени готовы на 1 с раньше.'],
      ['winter','Ледопад','Метеор обездвиживает все задетые цели на 2 с.'],
    ]},
  ],
};

export function rank(s:GameState,branch:number){
  return s.talents?.[branch]??0;
}
export function available(s:GameState){
  return Math.max(0,Math.min(5,s.level-1)-rank(s,0)-rank(s,1));
}
export function learn(s:GameState,branch:number,step:number){
  if(!available(s) || step!==rank(s,branch) || !paths[s.cls]?.[branch]?.nodes[step])return false;
  (s.talents??=[0,0])[branch]++;
  return true;
}
export function training(s:GameState){
  const skills=new Set(paths[s.cls].flatMap((p,i)=>p.nodes.slice(0,rank(s,i)).map(n=>n[0])));
  return {
    has:(key:string)=>skills.has(key),
    crit:(s.cls==='ranger'?20:10)+(skills.has('eye')?7:0),
    haste:skills.has('haste')?15:0,
    attackRage:skills.has('fury')?24:18,
    hitRage:skills.has('retort')?14:6,
    cooldown:skills.has('tempo')?3:4,
    root:skills.has('ice')?2.8:2,
    radius:skills.has('blast')?176:144,
  };
}
