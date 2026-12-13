import { relief,riverWidth } from './landscape';
import { countryside,outer,river } from './continent';
import type { Point } from './atlas';

export const frontierStart=11;
export const gate={x:450,y:1920};
export const southern=(p:Point)=>p.y>gate.y;
export const regions=[
  {name:'Волчий луг',x:410,y:3260,r:990,level:1,land:0x777951,accent:0xb6ab6f,hint:'Дозорный камень и стаи волков'},
  {name:'Вдовий лес',x:-2130,y:3500,r:890,level:3,land:0x435945,accent:0x8c9c66,hint:'Ловцы душ в мёртвом ельнике'},
  {name:'Солёные топи',x:3210,y:3480,r:1040,level:4,land:0x53695e,accent:0x95b6a1,hint:'Болотные огни атакуют издали'},
  {name:'Курганы',x:-4650,y:4990,r:1080,level:6,land:0x635844,accent:0xb7956f,hint:'Погребальные стелы и Костяной князь'},
  {name:'Серый зуб',x:-870,y:5710,r:755,level:5,land:0x696764,accent:0xbab5a5,hint:'Ущелья и каменные великаны'},
  {name:'Ржаное море',x:1920,y:6050,r:1320,level:5,land:0x968050,accent:0xd9b877,hint:'Равнина и охотники в высокой траве'},
  {name:'Чёрный бор',x:5080,y:5760,r:915,level:7,land:0x364b46,accent:0x7d9985,hint:'Старая дорога через чащу'},
  {name:'Пепельная чаша',x:-3680,y:7920,r:1200,level:9,land:0x644744,accent:0xbb7251,hint:'Обгоревшие рощи и Гончая пепла'},
  {name:'Белые скалы',x:30,y:8560,r:1050,level:9,land:0x89969d,accent:0xd7e2e4,hint:'Высокогорье и ледяные духи'},
  {name:'Падший собор',x:4020,y:8820,r:1140,level:11,land:0x4f4755,accent:0x988293,hint:'Обитель Безликого епископа'},
  {name:'Долина теней',x:1940,y:11300,r:1430,level:13,land:0x484755,accent:0x87708b,hint:'Разрушенные заставы и Чёрный регент'},
];

type Node=Point & {r:number;zone:number;links:number[]};
export const nodes:Node[]=regions.map((r,i)=>({...r,links:[],zone:i}));
export const entrance=nodes.push({...gate,r:92,zone:0,links:[]})-1;
export const roads:Point[][]=[];
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
function road(start:number,end:number,width:number,...turns:[number,number][]){
  const anchors=[nodes[start],...turns.map(([x,y])=>({x,y})),nodes[end]];
  const line:Point[]=[nodes[start]];
  let previous=start;
  for(let i=0;i<anchors.length-1;i++){
    const a=anchors[Math.max(0,i-1)],b=anchors[i],c=anchors[i+1],d=anchors[Math.min(i+2,anchors.length-1)];
    const count=Math.ceil(dist(b,c)/55);
    for(let j=1;j<=count;j++){
      const t=j/count;
      const curve=(k:'x'|'y')=>b[k]+(c[k]-b[k])*t*t*(3-2*t)+
        .5*t*(1-t)*((1-t)*(c[k]-a[k])-t*(d[k]-b[k]));
      const p={x:curve('x'),y:curve('y')};
      const zone=dist(p,nodes[start])<dist(p,nodes[end])?nodes[start].zone:end;
      const r=width*(1+.19*Math.sin(line.length*.27)+.09*Math.sin(line.length*.61));
      const next=i===anchors.length-2 && j===count?end:nodes.push({...p,r,zone,links:[]})-1;
      nodes[previous].links.push(next);nodes[next].links.push(previous);
      line.push(p);previous=next;
    }
  }
  roads.push(line);
}
road(entrance,0,108,[450,2100],[290,2460],[530,2820]);
road(0,1,160,[-540,2900],[-920,3100],[-1320,2940]);
road(0,2,205,[1460,3670],[1860,3860],[2410,3470]);
road(1,3,118,[-2920,3970],[-3140,4560],[-3630,4500]);
road(1,4,270,[-1720,4350],[-1290,4610],[-1410,5140]);
road(0,4,103,[330,4240],[-20,4520],[110,4830]);
road(2,5,205,[3220,4370],[2780,4660],[2910,5200]);
road(2,6,137,[4330,3800],[4720,4120],[4660,4600],[5190,4970]);
road(4,5,145,[20,5990],[530,5700],[920,5790]);
road(5,6,224,[2950,5680],[3600,6060],[4120,5880]);
road(3,7,169,[-4890,6050],[-4310,6640],[-4400,7160]);
road(4,7,114,[-1670,5890],[-2140,6500],[-2710,6560],[-2980,7230]);
road(4,8,189,[-610,6620],[-790,7280],[-160,7660]);
road(5,8,130,[1570,7260],[1130,7520],[1120,8040]);
road(5,9,180,[2980,6950],[2840,7480],[3640,7900]);
road(6,9,113,[5360,6750],[4740,7240],[4930,7750]);
road(7,8,250,[-2360,8330],[-1890,8780],[-1100,8550]);
road(8,10,170,[220,9610],[950,10100],[900,10600]);
road(1,0,86,[-2100,2690],[-1560,2370],[-840,2430],[-500,2680]);
road(3,4,96,[-3770,5460],[-3140,5640],[-2280,5380],[-1940,5570]);
road(9,10,118,[3480,9590],[3600,10200],[3080,10460]);

// Each sample covers its own radius and the adjacent cliff band.
const grid=new Map<number,number[]>();
const cell=(v:number)=>Math.floor(v/240);
nodes.forEach(({x,y,r},i)=>{
  const size=r*1.16+240;
  for(let a=cell(x-size);a<=cell(x+size);a++)for(let b=cell(y-size);b<=cell(y+size);b++){
    const key=a+1000*b;
    const ids=grid.get(key)??[];ids.push(i);grid.set(key,ids);
  }
});
const empty:number[]=[];
const nearby=(x:number,y:number)=>grid.get(cell(x)+1000*cell(y))??empty;
export function rim(i:number,a:number){
  return regions[i].r*(1+.085*Math.cos(a*3+i)+.046*Math.sin(a*7+i*.8)+.02*Math.sin(a*13));
}
// The ridge narrows into two saddles with open ground around the ice guardian.
export function passWalls(y:number){
  const k=Math.max(0,Math.min(1,(220-y)/170));
  const saddle=Math.exp(-(((y+394)/92)**2));
  return {west:k*(21+16*Math.sin(y*.018)),east:900-k*(62+47*Math.sin(y*.022)+201*saddle)};
}
export function terrain(x:number,y:number){
  if(outer(x,y))return countryside(x,y);
  if(y<=1920 && y> -961){
    const road=Math.abs(x-450-44*Math.sin(y/105));
    const side=Math.min(Math.abs(y-385),Math.abs(y-1450),Math.abs(Math.abs(x-450)-895));
    const wall=passWalls(y);
    const edge=x>=0 && x<=900 && y<220?Math.min(x-wall.west,wall.east-x,y+820):100;
    return {edge,zone:y<0?8:x>900?7:x<0?1:0,road:y>255?Math.min(side,road):road,closest:-1};
  }
  let edge=-300,zone=0,road=9999,closest=-1;
  for(const i of nearby(x,y)){
    const n=nodes[i],dx=x-n.x,dy=y-n.y,d=Math.sqrt(dx*dx+dy*dy);
    const radius=i<regions.length?rim(i,Math.atan2(dy,dx)):n.r;
    if(radius-d>edge){edge=radius-d;zone=n.zone;}
    if(d<road){road=d;closest=i;}
  }
  // Beyond the gate the former island rims are foothills, not barriers.
  // Use the nearest valley for terrain between the old road samples.
  if(y>gate.y){
    if(edge<0){
      let min=Infinity;
      for(const [i,r] of regions.entries()){
        const d=(r.x-x)**2+(r.y-y)**2;
        if(d<min){min=d;zone=i;}
      }
    }
    edge=Math.max(90,edge);
  }
  return {edge,zone,road,closest};
}
export function elevation(x:number,y:number){
  return relief(x,y,Math.abs(x-river(y))-riverWidth(y));
}
export function travel(p:Point,dx:number,dy:number){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/14));
  for(let i=0;i<steps;i++){
    const x=p.x+dx/steps,y=p.y+dy/steps;
    if(y<=gate.y){
      if(Math.abs(x-gate.x)<=78 || x>=-720 && x<=1620 && Math.abs(x-gate.x)>451){p.x=x;p.y=y;return;}
      p.y=gate.y+.01;continue;
    }
    const t=terrain(x,y);
    if(t.edge>=0){p.x=x;p.y=y;continue;}
    const xx=terrain(x,p.y).edge,yy=terrain(p.x,y).edge;
    if(xx>=0)p.x=x;
    else if(yy>=0)p.y=y;
  }
}
let target=-1;
const toward=new Int32Array(nodes.length);
function buildTree(goal:number){
  const cost=new Float64Array(nodes.length).fill(Infinity);
  cost[goal]=0;target=goal;toward[goal]=goal;
  const queue=[goal];
  for(let i=0;i<queue.length;i++){
    const k=queue[i];
    for(const n of nodes[k].links){
      const value=cost[k]+dist(nodes[k],nodes[n]);
      if(value>=cost[n])continue;
      cost[n]=value;toward[n]=k;queue.push(n);
    }
  }
}
function nearest(p:Point){
  const t=terrain(p.x,p.y);
  if(t.closest<0)return entrance;
  // A road behind a ridge may be closer than the centre of a broad valley.
  if(t.road<=nodes[t.closest].r)return t.closest;
  return t.zone;
}
export function pathAcross(from:Point,to:Point){
  const goal=nearest(to);
  if(target!==goal)buildTree(goal);
  let k=nearest(from);
  if(k===goal)return to;
  if(dist(from,nodes[k])>140)return nodes[k];
  for(let i=0;i<4 && k!==goal && dist(from,nodes[k])<106;i++)k=toward[k];
  return nodes[k];
}
