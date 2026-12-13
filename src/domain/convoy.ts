import {sites,wreckId} from './continent';

export const convoyId=wreckId+1, siegeId=convoyId+1;
const a=sites[3],b=sites[14],dx=b.x-a.x,dy=b.y-a.y;
export const roadAngle=Math.atan2(-dx,dy);
function along(p:{x:number,y:number},t:number,side=0){
  p.x=a.x+dx*t+Math.cos(roadAngle)*side;
  p.y=a.y+dy*t+Math.sin(roadAngle)*side;
}
export class Convoy {
  cart={x:a.x,y:a.y};
  guards=[{...a},{...a}];
  time=0;
  trip=1;
  result='';
  get rare(){return this.trip%3===0;}
  get battle(){return this.time>=50 && this.time<100 && !this.result;}
  get returning(){return this.time>=115;}
  get status(){
    if(this.battle)return (this.rare?'Чёрный сборщик':'Засада')+' · '+Math.ceil(100-this.time)+' с';
    if(this.returning)return 'Возвращение на заставу';
    if(this.result)return this.result;
    return 'К Белой слободе · до засады '+Math.ceil(50-this.time)+' с';
  }
  advance(dt:number){
    const was=this.battle;
    this.time+=dt;
    if(this.time>=180){this.time-=180;this.trip++;this.result='';}
    const t=this.time;
    const pos=t<50?t/60:t<100?5/6:t<110?(t-50)/60:t<115?1:Math.max(0,1-(t-115)/60);
    along(this.cart,pos);
    // The village watch walks out to meet the cart, then escorts it home.
    const watch=t<50?1-t/375:t<100?.85:t<115?Math.min(1,pos+.017):Math.max(0,pos-.017);
    along(this.guards[0],watch,-48);
    along(this.guards[1],watch,48);
    return !was && this.battle;
  }
}
