import { hollows,hollowId } from './landscape';
import { vistas,vistaId,mainland,bearing,march,sites,district,landId,outer,exitLane,wreckId } from './continent';
import { frontierStart,gate,passWalls,pathAcross,regions,southern,terrain,travel } from './frontier';
import { coast,harborId,pierX } from './harbor';
import { hunts } from './seals';
export type Point={x:number;y:number};
export const width=900, height=1610, north=820, wing=720, pass=255;
export const areas=['Златоград','Пепельный тракт','Литейная','Пепельное капище','Ледяной разлом','Тихая роща','Медные копи','Зал корней',...hunts.map(h=>h.name),'Грозовая гавань',...regions.map(r=>r.name)];
sites.forEach((s,i)=>areas[landId+i]=s.name);
vistas.forEach((p,i)=>areas[vistaId+i]=p.name);
hollows.forEach((p,i)=>areas[hollowId+i]=p.name);
areas[wreckId]='Разбитый обоз';
areas[wreckId+1]='Торговый караван';
areas[wreckId+2]='Князь дорог';
export const area=(y:number,x=450)=>outer(x,y)?landId+district(x,y):y>gate.y?frontierStart+terrain(x,y).zone:y>1350 && y<=height && Math.abs(x-450)<=806?0:x<0?(y<pass?7:5):x>width?(y<pass?harborId:6):y>1350?0:y>910?1:y>475?2:y>0?3:4;
export const inTown=(p:Point)=>area(p.y,p.x)===0;
export const inHarbor=(p:Point)=>area(p.y,p.x)===harborId;
export const residents=[
  {id:'smith',name:'Кузнец',x:307,y:1476,color:'#e78d54'},
  {id:'shop',name:'Купец',x:384,y:1476,color:'#64cfae'},
  {id:'vault',name:'Склад',x:516,y:1476,color:'#7aaae9'},
  {id:'jobs',name:'Староста',x:593,y:1476,color:'#c599ed'},
];
export const places=[
  {x:450,y:1450,hint:'Кузнец, купец, склад и староста'},
  {x:450,y:1110,hint:'Начало охоты · руны и талисманы'},
  {x:450,y:705,hint:'Бойцы со щитами · броня'},
  {x:2910,y:-2250,hint:'Пепельный кантор · ур. 5 · Клятва пепла'},
  {x:-3890,y:-5220,hint:'Собиратель зим · ур. 9 · Сердце инея'},
  {x:-445,y:945,hint:'Лёгкая охота · осколок с каждого ловчего'},
  {x:1345,y:945,hint:'Отбей жилу у трёх рудокопов · железо и янтарь'},
  {x:-480,y:-335,hint:'Хранитель корней · эпический амулет'},
  ...hunts.map(h=>({...h,hint:'Элита · печать «'+h.seal+'»'})),
  {x:pierX,y:-55,hint:'Два маяка · Левиафан · морской жемчуг'},
  ...regions,
];
export const trails=[-445,1345].map(x=>[450,1450,x,1450,x,385,450,385]);

// Slide along the forest edge, even during a diagonal dash.
export const caveWall=-260;
export const caveTop=-530;
export const inCave=(p:Point)=>!mainland(p) && p.x<0 && p.y<pass;
// Mirror the city footprints about the centre of the north gate.
export const guilds=[
  {x:-276,y:1338,kind:'chapel'}, {x:-110,y:1344,kind:'inn'},
  {x:-243,y:1571,kind:'garden'}, {x:-77,y:1570,kind:'hall'},
  {x:982,y:1341,kind:'hall'}, {x:1186,y:1340,kind:'mill'},
  {x:1046,y:1570,kind:'inn'}, {x:1204,y:1561,kind:'yard'},
] as const;
export const cityBlocks=[0,1].flatMap(side=>[
  [0,1280,380,1331],[293,1254,384,1346],
  [155,1327,270,1428],[134,1498,245,1610],[269,1533,422,1580],
  [0,1610,142,1920],[155,1620,284,1745],[148,1800,372,1920],
].map(([l,t,r,b])=>side?[900-r,t,900-l,b]:[l,t,r,b])).concat(guilds.map(({x,y,kind})=>{
  const r=kind==='garden'?37:kind==='mill'?43:58;
  return [x-r,y-46,x+r,y+46];
}));
export function move(p:Point,dx:number,dy:number,open=false) {
  const nx=p.x+dx,ny=p.y+dy;
  // Blend the region seams without opening the harbour, sealed cave or city blocks.
  if(mainland(p)!==outer(nx,ny) && Math.hypot(dx,dy)<=150){
    const openCountry=Math.min(p.y,ny)>280;
    const passNorth=Math.max(p.y,ny)< -760 && Math.min(nx,p.x)>140 && Math.max(nx,p.x)<710;
    if(openCountry || passNorth){p.x=nx;p.y=ny;return;}
  }
  if(p.y<=-775 && p.y>=-960 && ny<=-775 && nx>140 && nx<710){p.x=nx;p.y=ny;return;}
  if(mainland(p))return march(p,dx,dy);
  if(exitLane(p.y+dy) && (p.x+dx>width+wing || p.x+dx< -wing)){
    p.x+=dx;p.y+=dy;return;
  }
  if(southern(p)){travel(p,dx,dy);return;}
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
  p.y=Math.max(top,Math.min(gate.y,p.y+dy));
  if(p.y<220 && p.x>=0 && p.x<=width){
    const walls=passWalls(p.y);
    p.x=Math.max(walls.west,Math.min(walls.east,p.x));
  }
  if(p.y===gate.y && dy>0 && (Math.abs(p.x-450)<=78 || Math.abs(p.x-450)>451))travel(p,0,Math.min(dy,14));
}
export function waypoint(from:Point,to:Point) {
  if(!mainland(from) && !southern(from) && from.y>1610 && Math.abs(from.x-450)>=450){
    if(southern(to))return {x:from.x,y:2040};
    const lane=from.x<450?-160:1120;
    return Math.abs(from.x-lane)>12?{x:lane,y:from.y}:{x:lane,y:1450};
  }
  if(inTown(from) && Math.abs(from.x-450)>450 && Math.abs(from.y-1450)>15)
    return {x:from.x,y:1450};
  if(mainland(from)){
    if(mainland(to))return bearing(from,to);
    if(from.x< -720 && from.y<=1920)return {x:-650,y:1450};
    if(from.x>1620 && from.x<5200 && from.y>=-960 && from.y<=1920)return {x:1550,y:1450};
    if(from.x< -6240 && from.y>1920)return {x:Math.min(from.x,-6480),y:1450};
    return bearing(from,{x:3500,y:1450});
  }
  if(mainland(to)){
    if(southern(from))return waypoint(from,places[0]);
    if(inTown(from) && from.y>1495)return waypoint(from,places[0]);
    if(Math.abs(from.y-1450)>35)return waypoint(from,{x:450,y:1450});
    return {x:1710,y:1450};
  }
  if(southern(from)){
    if(!southern(to) && from.y<gate.y+100 && Math.abs(from.x-450)<75)return {x:450,y:1810};
    return pathAcross(from,southern(to)?to:gate);
  }
  if(southern(to)){
    if(!inTown(from))return waypoint(from,places[0]);
    if(from.y<1495 && Math.abs(from.x-450)>26)return {x:450,y:1450};
    if(from.y>=1495 && Math.abs(from.x-450)>27){
      if(from.y<1580)return {x:from.x,y:1450};
      return {x:450,y:1595};
    }
    return {x:450,y:2040};
  }
  if(inTown(from) && from.y>1580){
    if(Math.abs(from.x-450)>26)return {x:450,y:1595};
    return {x:450,y:1450};
  }
  const side=(p:Point)=>p.x<0 || p.x>width;
  if(inTown(from) && !inTown(to)){
    if(from.y>=1579 && Math.abs(from.x-450)>39)return {x:450,y:1595};
    if(from.y>1495 || Math.abs(from.x-450)>170 && (from.y<1430 || !side(to))){
      if(from.y<1430 || from.y>1495)return {x:from.x,y:1460};
      if(!side(to))return {x:450,y:1460};
    }
    if(side(to))return Math.abs(from.y-1460)>26?{x:from.x,y:1460}:{x:to.x<0?-420:width+420,y:1460};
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
