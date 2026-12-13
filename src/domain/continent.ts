import type { Point } from './atlas';

// 10 units per metre. Reserve a separate coordinate band for the mainland.
export const span=500000, northEdge=48000, centre=northEdge+220000;
export const mainland=(p:Point)=>p.y>=northEdge;
export const river=(y:number)=>.22*(y-centre)+4900*Math.sin((y-centre)/12700);
export const shore=(x:number)=>northEdge+435000+10000*Math.sin(x/26000);
export const landId=100;
function site(name:string,u:number,v:number,zone:number){
  const y=centre+v;
  return {name,x:river(y)+u,y,zone,u};
}
export const sites=[
  site('Златоград',-400,0,0),site('Мост дозора',620,0,0),
  site('Старая мельница',2320,630,5),site('Волчья застава',4260,300,0),
  site('Остберг',150000,0,5),site('Курганы',79000,-142000,3),
  site('Северные Пики',-120000,-166000,8),site('Каменный Форт',-95000,-109000,4),
  site('Древняя Чаща',-154000,1000,1),site('Пепельная чаша',-195000,162000,7),
  site('Тихая Гавань',-94000,204000,0),site('Солёные топи',100000,167000,2)
];
export const links=[[0,1],[1,2],[2,3],[3,4],[1,5],[5,4],[0,7],[7,6],[7,8],[0,8],[8,9],[9,10],[0,10],[4,11],[1,11]];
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
  return Math.min(span/2-Math.abs(x),y-northEdge,shore(x)-y,
    Math.max(Math.abs(x-river(y))-165,83-Math.abs(y-centre)));
}
export function countryside(x:number,y:number){
  let road=9999;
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
  if(Math.abs(u)<190 && Math.abs(p.y-centre)<=83)return {x:Math.sign(v)*350,y:centre};
  const across=u*v<0;
  if(!across && Math.abs(u)<250 && Math.abs(v)>350)return {x:river(p.y)+Math.sign(v)*350,y:p.y};
  const du=(across?Math.sign(u)*300:v)-u,dy=(across?centre:q.y)-p.y;
  if(across && Math.abs(dy)<40 && Math.abs(u)<440)return {x:350*Math.sign(v),y:centre};
  const k=Math.min(1,150/Math.hypot(du,dy)),y=p.y+dy*k;
  return {x:river(y)+u+du*k,y};
}
export function march(p:Point,dx:number,dy:number){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/14));
  for(let i=0;i<n;i++){
    const x=p.x+dx/n,y=p.y+dy/n;
    if(edge(x,y)>=0){p.x=x;p.y=y;}
    else if(edge(x,p.y)>=0)p.x=x;
    else if(edge(p.x,y)>=0)p.y=y;
  }
}
export const patrols=sites.slice(2).flatMap((p,i)=>[-1,1].map(side=>({
  x:p.x+side*355,y:p.y+220,kind:17+(i===0?0:p.zone)
})));
