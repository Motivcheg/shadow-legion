import { nodes,regions,terrain } from './frontier';

export const firstWild=17;
const creatures=[
  ['Серый волк','rust_blade'],['Ловец душ','wolf_fang'],['Болотный огонь','bone_dagger'],
  ['Костеглод','shadow_plate'],['Камнеспин','moon_lance'],['Загонщик','wolf_fang'],
  ['Леший','twilight_aegis'],['Обугленный','void_reaver'],['Морозная тень','twilight_aegis'],
  ['Отступник','void_reaver'],['Пожиратель','shadow_plate'],
];
export const wardens=[
  {zone:3,level:7,name:'Костяной князь',item:'ossuary'},
  {zone:7,level:10,name:'Гончая пепла',item:'ember_tooth'},
  {zone:9,level:12,name:'Безликий епископ',item:'requiem'},
  {zone:10,level:15,name:'Чёрный регент',item:'regalia'},
];
export const firstWarden=firstWild+creatures.length;
export const southernSpecies=[
  ...creatures.map(([name,item],i)=>{
    const l=regions[i].level;
    return {name,item,hp:255+l*175+l*l*8,atk:51+l*22,xp:15+l*10,chance:l>6?.016:.045};
  }),
  ...wardens.map(({name,item,level})=>({name,item,hp:3400+level*880,atk:152+level*19,xp:level*57,chance:.085})),
];

const levels=[1,1,3,4,5,5,7,8,9,2,4,4,6,7,3,4,6,...regions.map(r=>r.level),...wardens.map(w=>w.level)];
export const threat=(kind:number,storm=false)=>storm?12:levels[kind];
export function mitigation(level:number,enemy:number,boss:boolean){
  const gap=Math.max(0,enemy-level);
  return (boss?.82:1)/(1+.26*gap+(boss?.12*gap*gap:0));
}
export const ranged=(kind:number)=>[3,7,15,18,19,22,25,26].includes(kind);
export const beast=(kind:number)=>[17,20,23,27,29].includes(kind);
export const echo=(kind:number)=>[19,25].includes(kind);
export const leash=(kind:number)=>kind>=firstWarden?415:kind>=firstWild?620:kind===16?275:kind===5 || kind===8 || kind===13?340:480;
export function wildCamps(){
  const camps:{x:number;y:number;kind:number}[]=[];
  regions.forEach((zone,i)=>{
    const lord=wardens.findIndex(w=>w.zone===i);
    for(let j=0;j<12;j++){
      const a=j*2.399+i*.625;
      const r=zone.r*(.43+.4*((j*7)%12)/12);
      const x=Math.round(zone.x+r*Math.cos(a)),y=Math.round(zone.y+r*Math.sin(a));
      if(lord>=0 && Math.hypot(x-zone.x,y-zone.y-435)<355)continue;
      camps.push({x,y,kind:i+firstWild});
      if(j%4===0)camps.push({x:x+73,y:y-30,kind:i+firstWild});
    }
    if(lord>=0)camps.push({x:zone.x,y:zone.y+435,kind:firstWarden+lord});
  });
  // Small ambushes on connecting roads, leaving the gate and stones clear.
  for(let i=regions.length+27;i<nodes.length;i+=13){
    const {x,y,zone}=nodes[i];
    if(y<2400 || regions.some(r=>Math.hypot(x-r.x,y-r.y)<r.r+90))continue;
    if(terrain(x,y).edge<70)continue;
    camps.push({x:Math.round(x),y:Math.round(y),kind:firstWild+zone});
  }
  return camps;
}
