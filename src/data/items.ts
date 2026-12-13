// Предметы: статы, редкость, цена продажи и вес в лут-таблице.
import { HEROES } from './heroes';

export function weaponClass(d:ItemDef){
  if(d.slot!=='w')return;
  switch(d.family){
    case 'Клинок':case 'Кинжал':case 'Копьё':return 'warrior';
    case 'Лук':return 'ranger';
    case 'Посох':return 'mage';
  }
}
export function equipmentClass(d:ItemDef){
  if(d.slot==='a')return d.id.startsWith('mage_')?'mage':d.id.startsWith('ranger_')?'ranger':'warrior';
  return weaponClass(d);
}
export function equipmentLock(d:ItemDef,hero:{cls:string;level:number}){
  const cls=equipmentClass(d);
  if(d.slot==='w' && !cls)return 'Неизвестный тип оружия';
  if(cls && cls!==hero.cls)return 'Нужный класс · '+HEROES[cls].name;
  return (d.required??1)>hero.level?'Нужен ур. '+d.required:'';
}
export function classLabel(d:ItemDef){
  const cls=equipmentClass(d);
  return cls?HEROES[cls].name:'';
}

export type Rarity = 'common' | 'rare' | 'epic' | 'legend' | 'crimson';

export interface ItemDef {
  id: string;
  name: string;
  slot: 'w' | 'a' | 't'; // оружие, броня, амулет
  rarity: Rarity;
  required?:number; family?:string;
  atk?: number;
  hp?: number;
  def?: number;
  sell: number; // цена продажи, золото
  weight: number; // вес в лут-таблице
  color: string;
}

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'обычный',
  rare: 'редкий',
  epic: 'эпический', legend:'легендарный', crimson:'багровый',
};

export const SLOT_LABEL: Record<'w' | 'a' | 't', string> = {
  w: 'оружие',
  a: 'броня',
  t: 'амулет',
};

const RARITY_COLOR: Record<Rarity, string> = {
  common: '#ffffff',
  rare: '#7fc7ff',
  epic: '#d78cff', legend:'#ffba48', crimson:'#ff525e',
};

function item(
  id: string, name: string, slot: 'w' | 'a' | 't', rarity: Rarity,
  stats: { atk?: number; hp?: number; def?: number }, sell: number, weight: number,
): ItemDef {
  const family=slot==='w'?id==='bone_dagger'?'Кинжал':id==='moon_lance'?'Копьё':'Клинок':undefined;
  return { id, name, slot, rarity, family, required:family?1:undefined, ...stats, sell, weight, color: RARITY_COLOR[rarity] };
}

export const ITEM_DEFS: ItemDef[] = [
  item('rust_blade', 'Ржавый клинок', 'w', 'common', { atk: 6 }, 30, 10),
  item('worn_mail', 'Поношенная кольчуга', 'a', 'common', { hp: 40, def: 4 }, 30, 10),
  item('wooden_charm', 'Деревянный оберег', 't', 'common', { hp: 25 }, 25, 10),
  item('bone_dagger', 'Костяной кинжал', 'w', 'common', { atk: 9 }, 35, 10),
  item('moon_lance', 'Лунное копьё', 'w', 'rare', { atk: 17 }, 95, 3),
  item('shadow_plate', 'Теневой панцирь', 'a', 'rare', { hp: 95, def: 9 }, 100, 3),
  item('wolf_fang', 'Клык зимнего волка', 't', 'rare', { atk: 4, hp: 20 }, 90, 3),
  item('void_reaver', 'Клинок пустоты', 'w', 'epic', { atk: 32 }, 320, 1),
  item('twilight_aegis', 'Сумеречный эгид', 'a', 'epic', { hp: 165, def: 16 }, 340, 1),
];

const relics=[
  item('cinder','Уголь кадила','t','epic',{atk:14,hp:65},260,0),
  item('echo','Доспех эха','a','epic',{hp:190,def:18},330,0),
  item('tribute','Ледяная подать','t','epic',{hp:130,def:11},290,0),
  item('ossuary','Кость святого','t','epic',{hp:215,def:10,atk:12},395,0),
  item('ember_tooth','Зуб пепельной гончей','w','epic',{atk:45,hp:75},530,0),
  item('requiem','Реквием','t','epic',{atk:32,hp:175,def:10},625,0),
  item('regalia','Регалии изгнанника','a','epic',{hp:360,def:29,atk:14},780,0),
];
const marineItems=[
  item('tide_shell','Панцирь прилива','a','epic',{hp:205,def:13},340,0),
  item('storm_eye','Око бури','t','epic',{atk:17,hp:85},350,0),
  item('wave_breaker','Волнолом','w','epic',{atk:34,def:4},450,0),
];
const crown=item('root_crown','Венец корней','t','epic',{hp:180,def:14,atk:7},390,0);
const frostHeart = item('frost_heart', 'Сердце инея', 't', 'epic', { atk: 21, hp: 140, def: 8 }, 450, 0);
const ashBlade = item('ash_blade', 'Клятва пепла', 'w', 'epic', { atk: 28, hp: 60 }, 300, 0);

export const grades:Rarity[]=['common','rare','epic','legend','crimson'];
const arms=['Клинок','Лук','Посох'];
export function weaponId(cls:string,level:number,tier:number){
  return ['arm',cls,Math.max(1,Math.min(50,Math.floor(level))),Math.min(level<25?2:4,tier)].join('_');
}
function crafted(id:string){
  const m=/^arm_(warrior|ranger|mage)_([1-9]|[1-4]\d|50)_([0-4])$/.exec(id);
  if(!m)return;
  const required=Number(m[2]),tier=Number(m[3]);
  if(required<25 && tier>2)return;
  const family=arms[['warrior','ranger','mage'].indexOf(m[1])];
  return {...item(id,family+' '+['дозора','туманов','затмения','древних','алой луны'][tier]+' · ур. '+required,
    'w',grades[tier],{atk:Math.round((6+required*2.7)*(1+tier*.26))},25+required*6+tier*40,0),family,required};
}
// Resolve only newly issued rewards. Owned weapons keep their original identity.
const variants=new Map<string,ItemDef>();
const titles:Record<string,string>={
  rust_blade:'новобранца',bone_dagger:'из кости',moon_lance:'лунного света',
  void_reaver:'пустоты',ash_blade:'клятвы пепла',ember_tooth:'пепельной гончей',wave_breaker:'волнолома'
};
for(const base of [...ITEM_DEFS,...marineItems,...relics,ashBlade]){
  if(base.slot==='a'){
    for(const cls of ['mage','ranger']){
      const id=cls+'_'+base.id;
      variants.set(id,{...base,id,name:(cls==='mage'?'Мантия':'Куртка')+' · '+base.name});
    }
    continue;
  }
  if(base.slot!=='w' || !titles[base.id])continue;
  for(const [cls,family] of [['ranger','Лук'],['mage','Посох']]){
    const id=cls+'_'+base.id;
    variants.set(id,{...base,id,family,name:family+' '+titles[base.id]});
  }
}
export function rewardId(id:string,cls:string){
  const variant=cls+'_'+id;
  return variants.has(variant)?variant:id;
}
export function findItem(id: string): ItemDef | undefined {
  if(variants.has(id))return variants.get(id);
  if(id.startsWith('arm_'))return crafted(id);
  if (id===crown.id) return crown;
  if (id===frostHeart.id) return frostHeart;
  return id === ashBlade.id ? ashBlade : ITEM_DEFS.find((d) => d.id === id) ?? marineItems.find(d=>d.id===id) ?? relics.find(d=>d.id===id);
}

export function itemStatLine(d: ItemDef): string {
  const parts: string[] = [];
  if (d.atk) parts.push('Атака +' + d.atk);
  if (d.hp) parts.push('Здоровье +' + d.hp);
  if (d.def) parts.push('Защита +' + d.def);
  if(d.id.endsWith('tide_shell'))parts.push('Рывок в бою даёт щит на 6% макс. ОЗ');
  if(d.id==='storm_eye')parts.push('Умение даёт 12 ярости');
  return parts.join(' · ') || 'Без свойств';
}
