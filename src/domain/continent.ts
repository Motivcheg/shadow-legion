import type { Point } from './atlas';

// Ten units per metre. The market, northern districts and southern valleys share this plane.
export const span=500000, northEdge=-218550, centre=northEdge+220000,bridge=8400;
export const outer=(x:number,y:number)=>y>1920?y>13440 || Math.abs(x)>6240:y< -960 || x< -720 || x>1620;
export const mainland=(p:Point)=>outer(p.x,p.y);
export const exitLane=(y:number)=>Math.abs(y-centre)<86;
export const river=(y:number)=>bridge+.22*(y-centre)+4900*Math.sin((y-centre)/12700);
export const shore=(x:number)=>northEdge+435000+10000*Math.sin(x/26000);
export const landId=100;
function site(name:string,u:number,v:number,zone:number){
  const y=centre+v;
  return {name,x:river(y)+u,y,zone,u};
}
export const sites=[
  site('Восточные ворота',-400,0,0),site('Мост дозора',620,0,0),
  site('Старая мельница',2320,630,5),site('Волчья застава',4260,300,0),
  site('Остберг',150000,0,5),site('Курганы',79000,-142000,3),
  site('Северные Пики',-120000,-166000,8),site('Каменный Форт',-95000,-109000,4),
  site('Древняя Чаща',-154000,1000,1),site('Пепельная чаша',-195000,162000,7),
  site('Тихая Гавань',-94000,204000,0),site('Солёные топи',100000,167000,2),
  site('Погорелое',6500,-1550,7),site('Грот звона',8700,2050,4),site('Белая слобода',5500,4100,5)
];
export const guardians=[
  {name:'Горелый звонарь',level:4,kind:24,item:'cinder',pattern:[0,0,1]},
  {name:'Гул под горой',level:6,kind:21,item:'echo',pattern:[2,1,2,0]},
  {name:'Иней, сборщик дани',level:5,kind:25,item:'tribute',pattern:[1,0,3]},
].map((g,i)=>({...g,x:sites[12+i].x,y:sites[12+i].y-350}));
export const wreck={x:Math.round((sites[2].x+sites[3].x)/2),y:centre+465};
export const wreckId=landId+sites.length;
export const campLevel=(x:number,y:number)=>Math.min(50,1+Math.floor(Math.hypot(x-450,y-centre)/5000));
export const coaches=sites.slice(4,12).map((s,i)=>({
  x:s.x-Math.sign(s.x)*6000,y:s.y,index:i+4,fare:35+5*Math.ceil(Math.hypot(s.x,s.y-centre)/10000)
}));
export const links=[[0,1],[1,2],[2,3],[3,4],[1,5],[5,4],[0,7],[7,6],[7,8],[0,8],[8,9],[9,10],[0,10],[4,11],[1,11],[3,12],[12,13],[13,14],[14,3]];
export const roads=links.map(([a,b])=>{
  const p=sites[a],q=sites[b],n=Math.ceil(Math.hypot(p.u-q.u,p.y-q.y)/4000);
  return Array.from({length:n+1},(_,i)=>{
    const t=i/n,y=p.y+(q.y-p.y)*t;
    return {x:river(y)+p.u+(q.u-p.u)*t,y};
  });
});
const sectors=new Map<number,[Point,Point][]>();
const key=(x:number,y:number)=>Math.floor(x/4000)+1000*Math.floor(y/4000);
for(const line of roads)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i];
  for(let x=Math.floor((Math.min(a.x,b.x)-160)/4000);x<=Math.floor((Math.max(a.x,b.x)+160)/4000);x++)
    for(let y=Math.floor((Math.min(a.y,b.y)-160)/4000);y<=Math.floor((Math.max(a.y,b.y)+160)/4000);y++){
      const id=x+1000*y,segments=sectors.get(id)??[];
      segments.push([a,b]);sectors.set(id,segments);
    }
}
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
    Math.max(Math.abs(x-river(y))-165,83-Math.abs(y-centre)));
}
export function countryside(x:number,y:number){
  let road=x<bridge && x> -18000?Math.abs(y-centre):9999;
  for(const [a,b] of sectors.get(key(x,y))??[]){
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
    road=Math.min(road,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));
  }
  return {edge:edge(x,y),zone:sites[district(x,y)].zone,road,closest:-1};
}
// Route in river-relative coordinates to avoid leading the player into the water.
export function bearing(p:Point,q:Point){
  const u=p.x-river(p.y),v=q.x-river(q.y);
  if(Math.abs(u)<190 && Math.abs(p.y-centre)<=83)return {x:bridge+Math.sign(v)*350,y:centre};
  const across=u*v<0;
  if(!across && Math.abs(u)<250 && Math.abs(v)>350)return {x:river(p.y)+Math.sign(v)*350,y:p.y};
  let goalU=across?Math.sign(u)*300:v,goalY=across?centre:q.y;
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
  const du=goalU-u,dy=goalY-p.y;
  if(across && Math.abs(dy)<40 && Math.abs(u)<440)return {x:bridge+350*Math.sign(v),y:centre};
  const k=Math.min(1,150/Math.hypot(du,dy)),y=p.y+dy*k;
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
export const cellSize=1200;
export function camp(a:number,b:number){
  const seed=Math.abs(Math.imul(a,73856093)^Math.imul(b,19349663)^78421);
  const x=a*cellSize+240+seed%700,y=b*cellSize+240+(seed>>>9)%700;
  // Leave intermittent clear stretches between occupied valleys.
  if((seed>>>12)%7===0 || !outer(x,y) || edge(x,y)<320 || sites.some((p,i)=>Math.hypot(p.x-x,p.y-y)<(i>=12?920:655)))return;
  if(Math.abs(y-centre)<180 && x> -1700 && x<bridge)return;
  if(Math.hypot(x-wreck.x,y-wreck.y)<720 || coaches.some(p=>Math.hypot(x-p.x,y-p.y)<640))return;
  if(!outer(x-170,y-170) || !outer(x+170,y+170))return;
  const terrain=countryside(x,y);
  const level=campLevel(x,y);
  const champion=seed%4===0;
  const kind=champion?[4,18,19][(seed>>>4)%3]:17+terrain.zone;
  return {x,y,level,champion,kind,seed};
}
