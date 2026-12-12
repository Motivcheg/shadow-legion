import { hunts } from './seals';
export type Point={x:number;y:number};
export const width=900, height=1610, north=820, wing=720, pass=255;
export const areas=['Камнеград','Пепельный тракт','Литейная','Ворота крепости','Ледяной перевал','Тихая роща','Медные копи','Зал корней',...hunts.map(h=>h.name)];
export const area=(y:number,x=450)=>x<0?(y<pass?7:5):x>width?6:y>1350?0:y>910?1:y>475?2:y>0?3:4;
export const inTown=(p:Point)=>area(p.y,p.x)===0;
export const residents=[
  {id:'smith',name:'Кузнец',x:315,y:1460,color:'#e78d54'},
  {id:'shop',name:'Купец',x:405,y:1460,color:'#64cfae'},
  {id:'vault',name:'Склад',x:495,y:1460,color:'#7aaae9'},
  {id:'jobs',name:'Староста',x:585,y:1460,color:'#c599ed'},
];
export const places=[
  {x:450,y:1450,hint:'Кузнец, купец, склад и староста'},
  {x:450,y:1110,hint:'Начало охоты · руны и талисманы'},
  {x:450,y:705,hint:'Бойцы со щитами · броня'},
  {x:450,y:165,hint:'Страж Пепла · Клятва пепла'},
  {x:450,y:-640,hint:'Владыка инея · Сердце инея'},
  {x:-445,y:945,hint:'Лёгкая охота · осколок с каждого ловчего'},
  {x:1345,y:945,hint:'Опасно · знак кузнеца с каждого рудокопа'},
  {x:-480,y:-335,hint:'Хранитель корней · эпический амулет'},
  ...hunts.map(h=>({...h,hint:'Элита · печать «'+h.seal+'»'})),
];
export const trails=[-445,1345].map(x=>[450,1450,x,1450,x,385,450,385]);

// Slide along the forest edge, even during a diagonal dash.
export const caveWall=-260;
export const caveTop=-530;
export const inCave=(p:Point)=>p.x<0 && p.y<pass;
export function move(p:Point,dx:number,dy:number,open=false) {
  const below=p.y>=pass;
  const west=below || inCave(p) ? -wing : 0;
  const east=below ? width+wing : inCave(p)?caveWall:width;
  p.x=Math.max(west,Math.min(east,p.x+dx));
  const top=open && p.x<=caveWall ? caveTop : p.x<0 || p.x>width ? pass : -north;
  p.y=Math.max(top,Math.min(height,p.y+dy));
}
export function waypoint(from:Point,to:Point) {
  if(inCave(from) && inCave(to)) return to;
  if(inCave(from)) return {x:-480,y:pass+90};
  if(inCave(to) && !inCave(from)){
    if(from.y<pass) return {x:70,y:pass+100};
    if(from.x>caveWall-110) return {x:-480,y:pass+90};
    return to;
  }
  // Take the safe road to the city gate before turning towards a side region.
  if(inTown(from) && (to.x<0 || to.x>width)) {
    return {x:to.x<0?-90:width+90,y:1450};
  }
  const outside=(x:number)=>x<0 || x>width;
  if((from.y<pass && outside(to.x)) || (to.y<pass && outside(from.x))) {
    const x=(outside(from.x)?from.x:to.x)<0?60:width-60;
    return {x,y:pass+60};
  }
  return to;
}
