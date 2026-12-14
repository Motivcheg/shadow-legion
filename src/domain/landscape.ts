// World units, ten per metre. All fields are continuous across streaming tiles.
export function ramp(t:number){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}
const band=(d:number,r:number)=>ramp(1-Math.abs(d)/r);
export const woodland=(x:number,y:number)=>
  .52*Math.sin(x/508+1.2*Math.cos(y/720))+.33*Math.cos(y/315-x/690)+.15*Math.sin(x/123+y/152);
export const riverWidth=(y:number)=>165+band(y+37200,4900)*(1090+95*Math.cos(y/443))
  +band(y-33900,6400)*(470+95*Math.sin(y/730));
// The tributary descends westward through a shallow channel below the falls.
export function streamDistance(x:number,y:number){
  if(x<6620 || x>7950 || y< -1510 || y> -930)return 9999;
  const bend=-1200+69*Math.sin((x-7720)/135);
  return Math.hypot(Math.max(0,x-7720),y-bend);
}
export function relief(x:number,y:number,bank:number){
  const rim=Math.max(0,x-1920,-960-x,-960-y,y-1920);
  const fade=ramp(rim/720);
  if(!fade)return 0;
  // Across the northern divide, parallel folds drop to two low saddles.
  const divide=y+36400+.28*x+8000*Math.sin(x/22000);
  const saddle=1-.83*band(x+25100,6200)-.72*band(x-28500,5100);
  const spine=band(divide,10500)*saddle;
  const fold=divide+840*Math.sin(x/1550);
  const ridge=spine*(240+166*Math.cos(fold/1200)+53*Math.cos(fold/490+x/700));
  const hills=29*Math.sin(x/394+y/650)+20*Math.cos(y/285)+8*Math.cos(x/130-y/250);
  const foothills=band(x-16900,3900)*band(y-3650,4900);
  const scar=band(x-16900+430*Math.sin(y/530),850)*foothills;
  const fen=ramp((y-25400)/14500)*ramp((x+4500)/28500);
  const coast=ramp((y-42000)/8800);
  const plain=(1-.86*fen)*(1-.72*coast);
  const ground=plain*(hills+ridge+104*scar+41*Math.sin(x/3450+y/2710))+4*Math.cos(y/118);
  // Water falls gently south. Low banks suppress hills rather than bending the river uphill.
  const bed=-24-(y-1450)*.00026;
  const seaDistance=51450-y;
  const waterline=-24-(51450-1450)*.00026;
  let inland=bed+(ground+55-bed)*ramp(bank/1120);
  if(Math.abs(x-7720)<1650 && Math.abs(y+1200)<1700){
    const rim=band(x-7720,1450)*band(y+1600,1240);
    inland+=rim*(72*ramp((-y-1210)/430)+46*ramp((-y-1410)/180))*ramp(bank/460);
    const stream=band(streamDistance(x,y),196)*ramp(bank/100);
    inland+=stream*(bed+Math.max(0,x-6920)*.047-inland);
  }
  if(Math.abs(x+26100)<6200 && Math.abs(y-32150)<6200){
    const radius=Math.hypot(x+26100,y-32150)+103*Math.sin(x/560+y/670);
    inland+=153*band(radius-2810,1680)-58*band(radius,2200);
  }
  return fade*(waterline+(inland-waterline)*ramp(seaDistance/1600));
}
export function mixLand(a:number,b:number,t:number){
  const mix=(s:number)=>Math.round((a>>s&255)*(1-t)+(b>>s&255)*t);
  return mix(16)<<16|mix(8)<<8|mix(0);
}
// Each cell proposes a tree. A stable priority resolves close neighbours across tile edges.
function candidate(a:number,b:number){
  let v=Math.imul(a,0x2c1b3c6d)^Math.imul(b,0x297a2d39);
  v=Math.imul(v^(v>>>15),0x45d9f3b);
  v=(v^(v>>>16))>>>0;
  return {x:(a+.5)*96+(v%73)-36,y:(b+.5)*80+((v>>>8)%61)-30,priority:v};
}
export function canopy(a:number,b:number){
  const p=candidate(a,b);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
    const q=candidate(i,j);
    if(q.priority<p.priority && (p.x-q.x)**2+(p.y-q.y)**2<76**2)return;
  }
  return p;
}
export const farms=[
  {x:2250,y:1210,angle:-.13},{x:3110,y:1680,angle:.14},
  {x:4040,y:990,angle:-.29},{x:4870,y:1660,angle:.07}
];
export const hollowId=130;
export const hollows=[
  {name:'Плачущая роща',x:4650,y:-710,level:13,kind:23,zone:1,boss:'Паучиха Мора',form:'spider'},
  {name:'Забой безмолвия',x:19100,y:2650,level:24,kind:21,zone:4,boss:'Голем Кремнегор',form:'golem'},
  {name:'Кость прилива',x:-16200,y:41700,level:46,kind:27,zone:10,boss:'Дракон Вельгар',form:'dragon'},
  {name:'Глаз великана',x:-8150,y:-7460,level:10,kind:20,zone:3,boss:'Циклоп Одноглаз',form:'cyclops'},
  {name:'Курган всадника',x:21500,y:-6800,level:18,kind:22,zone:5,boss:'Кентавр Ардан',form:'centaur'},
  {name:'Жало пустоши',x:-24500,y:26600,level:32,kind:24,zone:7,boss:'Скорпион Каракс',form:'scorpion'}
];
export const nearFarm=(x:number,y:number)=>x<5300 && x>1850 && farms.some(p=>Math.abs(x-p.x)<240 && Math.abs(y-p.y)<160);
