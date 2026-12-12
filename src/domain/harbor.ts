import type { Point } from './atlas';

export const harborId=10, leviathan=16, pierX=1360;
export const coast={left:1100,right:1620,top:-785};
export const landing={x:pierX,y:188};
export const arena={x:pierX,y:-541};
export const beacons=[
  {x:1210,y:-55,mode:'calm',name:'Штиль',color:'#78ffdb',pearls:1},
  {x:1510,y:-55,mode:'storm',name:'Шторм',color:'#ffad68',pearls:2},
] as const;
export type Beacon=typeof beacons[number];
export type Voyage={pearls:number;calm:number;storm:number;ray?:boolean};
export const chargeTime=1.6,chargeRadius=53;
export const offers=[
  {id:'tide_shell',price:2},
  {id:'storm_eye',price:3},
  {id:'wave_breaker',price:5},
];

export type Surge={centers:Point[];radius:number;delay:number;hint:string};
export function surge(aim:Point,turn:number,storm:boolean):Surge{
  const {x,y}=aim;
  if(turn%2===0){
    // Leave gaps on the diagonals. In a storm the second cross is rotated.
    const angle=storm && turn%4===2?Math.PI/4:0;
    const centers=[{x,y}];
    for(let i=0;i<4;i++){
      const a=angle+i*Math.PI/2;
      for(const d of [67,134])centers.push({x:x+d*Math.cos(a),y:y+d*Math.sin(a)});
    }
    return {centers,radius:39,delay:storm?1.06:1.45,hint:angle?'Косой крест · шагни прямо!':'Крест · уходи по диагонали!'};
  }
  const centers=[{x,y}];
  if(storm)for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    centers.push({x:x+143*Math.cos(a),y:y+143*Math.sin(a)});
  }
  return {centers,radius:54,delay:storm?1.1:1.35,hint:storm?'Водоворот · шаг между кругами!':'Всплеск · выйди из круга!'};
}
export function struck(pattern:Surge,p:Point){
  return pattern.centers.some(c=>Math.hypot(c.x-p.x,c.y-p.y)<=pattern.radius);
}
