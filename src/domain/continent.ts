import {hollows,nearFarm,riverWidth,woodland,ramp} from './landscape';
import type { Point } from './atlas';

// Ten units per metre. The market, northern districts and southern valleys share this plane.
export const span=100000, centre=1450, northEdge=centre-span/2,bridge=8400;
const southernWall=6240, southernStart=1920, southernEnd=13440;
export const outer=(x:number,y:number)=>y>southernStart?y>southernEnd || Math.abs(x)>southernWall:y< -960 || x< -720 || x>1620;
export const mainland=(p:Point)=>outer(p.x,p.y);
export const exitLane=(y:number)=>Math.abs(y-centre)<86;
export const river=(y:number)=>bridge+.22*(y-centre)+4900*Math.sin((y-centre)/12700);
export const narrows=-31200;
export const crossings=[centre,narrows];
export const crossingGap=(y:number)=>Math.min(Math.abs(y-centre),Math.abs(y-narrows));
export const shore=(_x:number)=>northEdge+span;
export const landId=100, vistaId=140;
export const fishingBank=river(-37200)+riverWidth(-37200);
export const brokenSpan=river(4400);
export const vistas=[
  {name:'Водовод королей',x:3500,y:1450},
  {name:'Слёзы утёса',x:7720,y:-1050},
  {name:'Сгоревшая переправа',x:brokenSpan+345,y:4400},
  {name:'Рыбацкий затон',x:fishingBank+220,y:-37200},
  {name:'Сад безымянных',x:36720,y:-27500},
];
export function refuge(x:number,y:number){
  return vistas.some((p,i)=>Math.abs(p.x-x+(i===0?(1450-y)*.55:0))<[125,890,855,645,410][i] &&
    Math.abs(p.y-y)<(i===0?1060:540));
}
function site(name:string,u:number,v:number,zone:number){
  const y=centre+v;
  return {name,x:river(y)+u,y,zone,u};
}
export const sites=[
  site('Восточные ворота',-400,0,0),site('Мост дозора',620,0,0),
  site('Старая мельница',2320,630,5),site('Волчья застава',4260,300,0),
  site('Остберг',35800,0,5),site('Курганы',37100,-30000,3),
  site('Северные Пики',-27300,-44000,8),site('Каменный Форт',-21000,-22000,4),
  site('Древняя Чаща',-36500,1000,1),site('Пепельная чаша',-44900,30700,7),
  site('Тихая Гавань',-24200,42100,0),site('Солёные топи',29600,34200,2),
  site('Погорелое',6500,-1550,7),site('Грот звона',8700,2050,4),site('Белая слобода',5500,4100,5)
];
export const guardians=[
  {name:'Горелый звонарь',level:4,kind:24,item:'cinder',pattern:[0,0,1]},
  {name:'Гул под горой',level:6,kind:21,item:'echo',pattern:[2,1,2,0]},
  {name:'Иней, сборщик дани',level:5,kind:25,item:'tribute',pattern:[1,0,3]},
].map((g,i)=>({...g,x:sites[12+i].x,y:sites[12+i].y-350}));
export const wreck={x:Math.round((sites[2].x+sites[3].x)/2),y:centre+465};
export const wreckId=landId+sites.length;
// A district has a safe hinterland, wild country and occasional pockets of danger.
const ranks=[2,2,3,4,15,28,39,24,12,34,9,21,5,7,6];
export function campLevel(x:number,y:number){
  const region=district(x,y),s=sites[region],distance=Math.hypot(x-s.x,y-s.y);
  const deep=ramp((distance-4500)/18000);
  const rough=woodland(x,y);
  return Math.min(50,Math.max(1,Math.round(ranks[region]+deep*(6+rough*9)+rough*2)));
}
export const coaches=sites.slice(4,12).map((s,i)=>({
  x:s.x-Math.sign(s.x)*6000,y:s.y,index:i+4,fare:35+5*Math.ceil(Math.hypot(s.x,s.y-centre)/10000)
}));
export const links=[[0,1],[1,2],[2,3],[3,4],[1,5],[5,4],[0,7],[7,6],[7,8],[0,8],[8,9],[9,10],[0,10],[4,11],[1,11],[3,12],[12,13],[13,14],[14,3]];
// Hand-shaped approaches avoid the sealed western hall and southern valley walls.
const bends:Record<string,number[][]>={
  '0-7':[[6630,870],[4890,-1750],[1500,-7200]],'0-8':[[6670,240],[3800,-3510],[-4200,-3880]],
  '0-10':[[7320,3000],[7020,8700],[7310,14600],[-850,18800]],
  '1-2':[[9730,1840],[10210,1810]],'3-12':[[13190,860],[13750,420]],
  '12-13':[[15540,-680],[17530,330],[17400,2240]],
  '13-14':[[17600,4520],[16550,4640]],
};
function trace(points:Point[]){
  const line=[points[0]];
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i],dx=q.x-p.x,dy=q.y-p.y;
    const length=Math.hypot(dx,dy),n=Math.ceil(length/780);
    for(let k=1;k<n;k++){
      const f=k/n;
      const offset=Math.min(720,length*.047)*Math.sin(Math.PI*f)**2*
        (Math.sin(length*f/2430)+.38*Math.sin(length*f/710))/length;
      line.push({x:p.x+dx*f-dy*offset,y:p.y+dy*f+dx*offset});
    }
    line.push(q);
  }
  return line;
}
const trail=(...points:number[][])=>trace(points.map(([x,y])=>({x,y})));
export const roads=links.map(([a,b])=>{
  const via=(bends[a+'-'+b]??[]).map(([x,y])=>({x,y}));
  return a===14 && b===3?[sites[a],sites[b]]:trace([sites[a],...via,sites[b]]);
});
export const widths:number[]=links.map(([a,b])=>a===7 && b===6?34:a===8 || a===12?39:a===0 || a===3 || b===4?72:53);
function add(line:Point[],width:number){roads.push(line);widths.push(width);}
add(trail([1621,1450],[3500,1450],[4870,1400],[6100,1510],[8000,1450]),74);
add(trail([-721,1450],[-2150,1450],[-2850,330],[-4200,-3880]),45);
add(trail([2650,1450],[2860,1010],[3290,810],[3890,710],[4500,910],[5240,1418]),38);
add(trail([4500,910],[4710,210],[4960,-160],[4680,-464]),26);
add(trail([17400,2240],[17940,1980],[18480,2050],[18940,2580]),33);
add(trace([sites[10],{x:-11400,y:43300},{x:-16200,y:41700}]),31);
add(trace([sites[8],{x:-30200,y:-12400},sites[7]]),30);
add(trace([sites[5],{x:22000,y:-39500},{x:river(-37200)+2100,y:-37200},sites[1]]),40);
add(trail([450,-960],[110,-1960],[-1660,-3400],[-3890,-5220]),48);
add(trail([3290,810],[2680,-260],[2450,-1200],[2910,-2250]),43);
add(trail([-4200,-3880],[-4450,-4530],[-3890,-5220]),43);
const ford=river(narrows);
add(trace([sites[7],{x:-17200,y:-27400},{x:-9900,y:-30300},{x:ford-480,y:narrows}]),39);
add([{x:ford-480,y:narrows},{x:ford+480,y:narrows}],65);
add(trail([ford+480,narrows],[ford+2190,-32700],[river(-37200)+2100,-37200]),40);
add(trail([1500,-7200],[-5100,-16500],[-3940,-26800],[ford-480,narrows]),45);
// Both stubs of the old salt road stop at the burnt abutments.
add(trail([7320,3000],[8180,3790],[9100,3900],[brokenSpan-460,4400],[brokenSpan-225,4400]),37);
add(trail([brokenSpan+225,4400],[brokenSpan+560,4400],[11380,4120],[11540,3000],[11102,2080]),42);
add(trail([9020,1450],[8880,380],[8400,-360],[8040,-980],[7720,-1050]),32);
add(trail([7720,-1050],[7920,-720],[8340,190],[8770,850],[9020,1450]),22);
add(trail([river(-37200)+2100,-37200],[fishingBank+430,-37320],[fishingBank+220,-37200]),46);
add(trace([sites[5],{x:35500,y:-28900},vistas[4],{x:35900,y:-27200},sites[5]]),30);
add(trail([3500,1450],[3700,1130],[3600,760]),32);
for(const c of coaches)add(trace([c,sites[c.index]]),49);
const sectors=new Map<number,[Point,Point,number][]>();
const cell=(x:number)=>Math.floor(x/800);
const key=(x:number,y:number)=>cell(x)+1000*cell(y);
roads.forEach((line,index)=>{
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    for(let x=cell(Math.min(a.x,b.x)-220);x<=cell(Math.max(a.x,b.x)+220);x++)
      for(let y=cell(Math.min(a.y,b.y)-220);y<=cell(Math.max(a.y,b.y)+220);y++){
        const id=x+1000*y,segments=sectors.get(id)??[];
        segments.push([a,b,widths[index]]);sectors.set(id,segments);
      }
  }
});
export function district(x:number,y:number){
  let best=Infinity,index=0;
  sites.forEach((s,i)=>{
    const d=(x-s.x)**2+(y-s.y)**2;
    if(d<best){best=d;index=i;}
  });
  return index;
}
export function edge(x:number,y:number){
  return Math.min(span/2-Math.abs(x-bridge),y-northEdge,shore(x)-y,
    Math.max(Math.abs(x-river(y))-riverWidth(y),83-crossingGap(y)));
}
export function countryside(x:number,y:number){
  let road=9999,width=51,margin=9999;
  for(const [a,b,w] of sectors.get(key(x,y))??[]){
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
    const d=Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
    road=Math.min(road,d);
    if(d-w<margin){margin=d-w;width=w;}
  }
  const bank=Math.abs(x-river(y))-riverWidth(y);
  const id=district(x,y);
  let zone=sites[id].zone;
  const cover=woodland(x,y);
  const settled=Math.abs(y-centre)<1350 && x>0 && x<5200;
  if(bank<580 && y< -32000 && y> -43000)zone=2;
  else if(settled)zone=5;
  else if(bank<740 && y>4200)zone=2;
  else if(x>4000 && x<6900 && y<1150 && y> -2000)zone=1;
  else if((zone===5 || zone===0) && cover>.48)zone=6;
  else if(zone===1 && cover<-.55)zone=0;
  else if(zone===8 && y> -34000+3900*cover)zone=4;
  else if(zone===2 && cover>.48 && bank>740)zone=0;
  return {edge:edge(x,y),zone,road,margin,width,cover,closest:-1};
}
// Route in river-relative coordinates to avoid leading the player into the water.
export function bearing(p:Point,q:Point){
  const u=p.x-river(p.y),v=q.x-river(q.y);
  const pass=p.y< -15000 && q.y< -15000?narrows:centre;
  if(Math.abs(u)<190 && crossingGap(p.y)<=83){
    const y=p.y< -15000?narrows:centre;
    return {x:river(y)+Math.sign(v)*350,y};
  }
  const across=u*v<0;
  if(!across && Math.abs(u)<250 && Math.abs(v)>350)return {x:river(p.y)+Math.sign(v)*350,y:p.y};
  let goalU=across?Math.sign(u)*300:v,goalY=across?pass:q.y;
  // Keep a vertical approach beside each gate. Following the river here
  // would drift into the exit lane and reverse the arrow inside town.
  if(p.y>=-1100 && p.y<=southernEnd && u<0){
    const east=p.x>0;
    if(east && p.x<6500 && goalU< -8000 || !east && p.x> -6500 && goalU>=-8000)
      return {x:p.x,y:-1250};
  }
  // Skirt the northern wall instead of cutting through the market or the sealed hall.
  if(u<0 && (u< -8000)!==(goalU< -8000)){
    const west=u< -8000;
    const crossing=p.y+(goalY-p.y)*(-8000-u)/(goalU-u);
    if(crossing> -2600 && crossing<16000){
      goalU=west?-17800:-980;
      goalY=-3700;
      if(p.y< -2700 || (west?u> -17000:u< -1400)){
        if(p.y< -2700)goalU=west?-980:-17800;
        else if(p.y>13500)goalU=west?-25000:-500;
        else goalU=u;
      }
    }
  }
  // River-relative steering curves east as the river bends. Clear the
  // south-west corner in world coordinates before turning down the valley.
  const westLane=-southernWall-240;
  if(p.x< -720 && p.x>westLane-200 && p.y>=-1100 && p.y<=southernEnd && goalY>southernEnd && goalU< -8000){
    if(p.x>westLane)return {x:westLane,y:p.y};
    return {x:Math.min(p.x,westLane),y:southernEnd+150};
  }
  const du=goalU-u,dy=goalY-p.y;
  if(across && Math.abs(dy)<40 && Math.abs(u)<440)return {x:river(pass)+350*Math.sign(v),y:pass};
  const k=Math.min(1,150/Math.hypot(du,dy)),y=p.y+dy*k;
  if(Math.abs(y-centre)>85 && riverWidth(y)>165)return {x:river(y)+Math.sign(u)*Math.max(Math.abs(u+du*k),riverWidth(y)+90),y};
  return {x:river(y)+u+du*k,y};
}
export function march(p:Point,dx:number,dy:number){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/14));
  for(let i=0;i<n;i++){
    const x=p.x+dx/n,y=p.y+dy/n;
    if(!outer(x,y) && exitLane(y) && (p.x>1620 || p.x< -720)){p.x=x;p.y=y;return;}
    const valid=(a:number,b:number)=>outer(a,b) && edge(a,b)>=0;
    if(valid(x,y)){p.x=x;p.y=y;}
    else if(valid(x,p.y))p.x=x;
    else if(valid(p.x,y))p.y=y;
  }
}
export const patrols=sites.slice(2,12).flatMap((p,i)=>[-1,1].map(side=>({
  x:p.x+side*355,y:p.y+220,kind:17+(i===0?0:p.zone)
})));

// Camps are regenerated by location. Only a small neighbourhood is active.
export const cellSize=800;
// Packs outside the safe settlements give the first road predictable encounters.
export const trailPacks=[
  {x:1960,y:1680},{x:2760,y:1740},{x:3940,y:1740},{x:4470,y:1700},
  {x:5650,y:1770},{x:6580,y:1230},{x:-1150,y:1700},{x:-1960,y:1180},
];
export function camp(a:number,b:number){
  const watch=trailPacks.find(p=>Math.floor(p.x/cellSize)===a && Math.floor(p.y/cellSize)===b);
  if(watch)return {...watch,level:2,champion:false,kind:17,zone:0,settlement:false,lair:false,seed:1};
  const den=hollows.find(p=>Math.floor(p.x/cellSize)===a && Math.floor(p.y/cellSize)===b);
  if(den)return {...den,seed:1,champion:true,lair:true,settlement:false};
  const seed=Math.abs(Math.imul(a,73856093)^Math.imul(b,19349663)^78421);
  const x=a*cellSize+171+seed%456,y=b*cellSize+171+(seed>>>9)%456;
  if(Math.hypot(x-2910,y+2250)<750 || Math.hypot(x+3890,y+5220)<750)return;
  // Leave intermittent clear stretches between occupied valleys.
  if((seed>>>12)%7===0 || !outer(x,y) || edge(x,y)<320 || sites.some((p,i)=>Math.hypot(p.x-x,p.y-y)<(i>=12?920:655)))return;
  if(Math.abs(y-centre)<180 && x> -1700 && x<bridge)return;
  if(sites.some(p=>Math.abs(x-p.x)<655 && Math.abs(y-p.y)<755))return;
  if(Math.hypot(x-wreck.x,y-wreck.y)<720 || coaches.some(p=>Math.hypot(x-p.x,y-p.y)<640))return;
  if(!outer(x-170,y-170) || !outer(x+170,y+170))return;
  const terrain=countryside(x,y);
  if(refuge(x,y) || terrain.road<200 || nearFarm(x,y) || hollows.some(h=>Math.hypot(h.x-x,h.y-y)<830))return;
  if((x>0 && x<5400 && Math.abs(y-centre)<1300) || (terrain.cover<-.28 && seed%3!==0))return;
  // Pack territories follow broad bands of cover. Unoccupied basins stay quiet
  // across several streamed cells; human camps favour approaches to a road.
  const habitat=woodland(x/7,y/7)+.42*terrain.cover;
  const roadside=terrain.road<540;
  const wet=terrain.zone===2;
  if(!roadside && habitat<(wet?-.38:-.25) && seed%4!==0)return;
  if(!roadside && habitat<.31 && (seed>>>8)%4===0)return;
  if(roadside && habitat<-.42 && (seed>>>10)%3===0)return;
  const level=campLevel(x,y);
  const champion=(seed>>>12)%(roadside?4:9)===0 && terrain.road>215;
  const settlement=roadside && (champion || [3,4,5,7].includes(terrain.zone));
  const kind=champion && settlement?[4,18,19][(seed>>>4)%3]:17+terrain.zone;
  return {x,y,level,champion,kind,seed,lair:false,zone:terrain.zone,settlement};
}
