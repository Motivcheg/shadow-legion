import { coast,harborId,pierX } from './harbor';
import { hunts } from './seals';
export type Point={x:number;y:number};
export const width=900, height=1610, north=820, wing=720, pass=255;
export const areas=['Камнеград','Пепельный тракт','Литейная','Ворота крепости','Ледяной перевал','Тихая роща','Медные копи','Зал корней',...hunts.map(h=>h.name),'Грозовая гавань'];
export const area=(y:number,x=450)=>x<0?(y<pass?7:5):x>width?(y<pass?harborId:6):y>1350?0:y>910?1:y>475?2:y>0?3:4;
export const inTown=(p:Point)=>area(p.y,p.x)===0;
export const inHarbor=(p:Point)=>area(p.y,p.x)===harborId;
export const residents=[
  {id:'smith',name:'Кузнец',x:315,y:1476,color:'#e78d54'},
  {id:'shop',name:'Купец',x:405,y:1476,color:'#64cfae'},
  {id:'vault',name:'Склад',x:495,y:1476,color:'#7aaae9'},
  {id:'jobs',name:'Староста',x:585,y:1476,color:'#c599ed'},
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
  {x:pierX,y:-55,hint:'Два маяка · Левиафан · морской жемчуг'},
];
export const trails=[-445,1345].map(x=>[450,1450,x,1450,x,385,450,385]);

// Slide along the forest edge, even during a diagonal dash.
export const caveWall=-260;
export const caveTop=-530;
export const inCave=(p:Point)=>p.x<0 && p.y<pass;
// Mirror the city footprints about the centre of the north gate.
export const cityBlocks=[0,1].flatMap(side=>[
  [0,1280,380,1331],[293,1254,384,1346],
  [155,1327,270,1428],[134,1498,245,1610],[269,1533,451,1579],
].map(([l,t,r,b])=>side?[900-r,t,900-l,b]:[l,t,r,b]));
export function move(p:Point,dx:number,dy:number,open=false) {
  if(p.y+Math.abs(dy)>=1254){
    for(const [l,t,r,b] of cityBlocks){
      if(p.y<=t || p.y>=b)continue;
      if(p.x<=l && p.x+dx>l)dx=l-p.x;
      if(p.x>=r && p.x+dx<r)dx=r-p.x;
    }
    for(const [l,t,r,b] of cityBlocks){
      if(p.x+dx<=l || p.x+dx>=r)continue;
      if(p.y<=t && p.y+dy>t)dy=t-p.y;
      if(p.y>=b && p.y+dy<b)dy=b-p.y;
    }
  }
  const below=p.y>=pass;
  const port=inHarbor(p);
  const west=port?coast.left:below || inCave(p) ? -wing : 0;
  const east=below || port ? width+wing : inCave(p)?caveWall:width;
  p.x=Math.max(west,Math.min(east,p.x+dx));
  const top=p.x>=coast.left?coast.top:open && p.x<=caveWall ? caveTop : p.x<0 || p.x>width ? pass : -north;
  p.y=Math.max(top,Math.min(height,p.y+dy));
}
export function waypoint(from:Point,to:Point) {
  const side=(p:Point)=>p.x<0 || p.x>width;
  if(inTown(from) && !inTown(to)){
    if(from.y>1520 && from.x>=268 && from.x<=632 && from.y>=1579) return {x:250,y:1590};
    if(from.y>1495 || Math.abs(from.x-450)>170 && (from.y<1430 || !side(to))){
      if(from.y<1430 || from.y>1495)return {x:from.x,y:1460};
      if(!side(to))return {x:450,y:1460};
    }
    if(side(to))return Math.abs(from.y-1460)>26?{x:from.x,y:1460}:{x:to.x<0?-90:width+90,y:1460};
    if(Math.abs(from.x-450)>45)return {x:450,y:1380};
  }
  if(inTown(to) && !inTown(from) && !inCave(from)){
    if(side(from) && from.y>1100){
      if(from.y<1432 || from.y>1495)return {x:from.x,y:1460};
    }else if(from.y<1350 && Math.abs(from.x-450)>44)return {x:450,y:1220};
  }
  if(inHarbor(from))return inHarbor(to)?to:{x:pierX,y:pass+90};
  if(inHarbor(to) && !inCave(from)){
    if(from.y<pass)return {x:width-70,y:pass+100};
    if(from.x<coast.left+70)return {x:pierX,y:pass+100};
    return to;
  }
  if(inCave(from) && inCave(to)) return to;
  if(inCave(from)) return {x:-480,y:pass+90};
  if(inCave(to) && !inCave(from)){
    if(from.y<pass) return {x:70,y:pass+100};
    if(from.x>caveWall-110) return {x:-480,y:pass+90};
    return to;
  }
  const outside=(x:number)=>x<0 || x>width;
  if((from.y<pass && outside(to.x)) || (to.y<pass && outside(from.x))) {
    const x=(outside(from.x)?from.x:to.x)<0?60:width-60;
    return {x,y:pass+60};
  }
  return to;
}
