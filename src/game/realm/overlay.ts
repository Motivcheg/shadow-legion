import { sites,vistas,mainland } from '../../domain/continent';
import { regions,frontierStart } from '../../domain/frontier';
import { markings } from './port';
import { harborId } from '../../domain/harbor';
import { inTown,areas,places,residents,waypoint } from '../../domain/atlas';
import { bounties } from '../../domain/bounties';
import { distance,rootStrike,type Field,type Point } from '../../domain/field';
import { unlocked } from '../../domain/seals';
import type { Camera } from './camera';
import type { Light } from './architecture';
import { mobScale } from './actors';
import { seed,tau } from './mesh';

function rainField(){
  const rand=seed(7331);
  return Array.from({length:280},()=>({u:rand(),v:rand(),speed:.78+rand()*1.08}));
}
const drops=rainField();

export function overlay(c:CanvasRenderingContext2D,cam:Camera,f:Field,lights:Light[],t:number,w:number,h:number){
  const at=(p:Point,z=0)=>cam.project(p.x,p.y,z);
  const on=(x:number,y:number)=>x>-80 && y>-100 && x<w+80 && y<h+100;
  const text=(s:string,x:number,y:number,color:string,size=12)=>{
    c.font='bold '+size+'px system-ui';c.textAlign='center';
    c.strokeStyle='#101420dc';c.lineJoin='round';c.lineWidth=3.5;
    c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y);
  };
  function circle(p:Point,r:number){
    for(let i=0;i<=48;i++){
      const a=i*tau/48;
      const v=cam.project(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);
      if(!i)c.moveTo(v.x,v.y);else c.lineTo(v.x,v.y);
    }
    c.closePath();
  }
  function ring(p:Point,r:number,stroke:string,fill:string){
    c.beginPath();circle(p,r);c.fillStyle=fill;c.fill();
    c.strokeStyle=stroke;c.lineWidth=1.8;c.stroke();
  }
  c.save();
  const storm=f.beacon?.mode==='storm' && !f.clearedPort;
  if(storm){
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#1b164878');
    sky.addColorStop(.55,'#1f355029');
    sky.addColorStop(1,'#130f3855');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.beginPath();
    for(let i=0;i<Math.min(drops.length,w*h/2200);i++){
      const {u,v,speed:k}=drops[i];
      const x=((u*w-t*120*k)%w+w)%w,y=(v*h+t*421*k)%h;
      c.moveTo(x,y);c.lineTo(x-3*k,y+11*k);
    }
    c.strokeStyle='#caecff54';c.lineWidth=.9;c.stroke();
  }
  c.globalCompositeOperation='lighter';
  for(const [x,y,z] of lights){
    const p=cam.project(x,y,z);
    if(!on(p.x,p.y) || p.k<.25)continue;
    const r=(28+3*Math.sin(t*7+x))*p.k;
    const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    g.addColorStop(0,'#ffb651bd');g.addColorStop(.24,'#fe6a233f');g.addColorStop(1,'#fb651100');
    c.fillStyle=g;c.fillRect(p.x-r,p.y-r,2*r,2*r);
    for(let j=0;j<4;j++){
      const a=(t*.7+j*.26+x+1500)%1;
      c.fillStyle='rgba(255,173,68,'+(1-a)+')';
      c.fillRect(p.x+Math.sin(x+j+a*5)*a*10,p.y-r*a,2,2);
    }
  }
  if(!storm)for(let i=0;i<60;i++){
    const ice=cam.y<0 && cam.x<1000;
    c.fillStyle=ice?'#cff6ff86':'#ffe49e77';
    const y=(i*127+t*(ice?43:-14))%h;
    c.fillRect((i*97+Math.sin(i+t*.45)*23+w)%w,(y+h)%h,1.8,1.8);
  }
  c.restore();
  markings(c,f,at,text);
  for(const m of f.mobs){
    if(!m.hp || m.warning<=0 || m.surge)continue;
    if(m.cleave){
      const {reach,back,halfWidth,delay}=rootStrike;
      const a=Math.atan2(m.aim.y-m.y,m.aim.x-m.x);
      for(const k of [1,1-m.warning/delay]){
        c.beginPath();
        for(const [x,y] of [[-back,-halfWidth],[k*(back+reach)-back,-halfWidth],[k*(back+reach)-back,halfWidth],[-back,halfWidth]]){
          const p=cam.project(m.x+x*Math.cos(a)-y*Math.sin(a),m.y+x*Math.sin(a)+y*Math.cos(a));
          c.lineTo(p.x,p.y);
        }
        c.closePath();c.fillStyle='#c9514238';c.fill();
        c.strokeStyle='#ffbd90';c.lineWidth=1.5;c.stroke();
      }
    }else if(m.ring){
      c.beginPath();circle(m.aim,206);circle(m.aim,61);
      c.fillStyle='#d9534935';c.fill('evenodd');c.strokeStyle='#ff7179';c.stroke();
      ring(m.aim,61,'#84ffe4','#38ffc433');
      const p=at(m.aim);text(m.warning.toFixed(1),p.x,p.y+22,'#fff');
    }else{
      const r=m.boss?86:46;
      ring(m.aim,r,'#ffb197bb','#ef655327');
      ring(m.aim,Math.max(0,1-m.warning/(m.boss?1.2:.62))*r,'#ff533744','#f965552a');
    }
  }
  const vein=places[6];
  if(distance(vein,f.hero)<360){
    const p=at(vein),cool=f.veinCooldown;
    if(f.veinKills===3)ring(vein,85,'#efbf74','#d7912217');
    const title=cool?'Жила · '+cool+' с':f.veinKills<3?'Рудокопы · '+f.veinKills+'/3':
      distance(vein,f.hero)>85?'Войди в круг':f.veinHold?'Удерживай · '+Math.ceil(8-f.veinHold)+' с':'Зачисти круг';
    text(title,Math.max(95,Math.min(w-95,p.x)),Math.max(85,Math.min(h-105,p.y-76)),'#ffda97');
  }
  const task=bounties.find(b=>b.id===f.tracked);
  const candidates=task?f.mobs.filter(m=>task.kinds.includes(m.kind)):[];
  const nearest=candidates.filter(m=>m.hp>0).sort((a,b)=>distance(a,f.hero)-distance(b,f.hero))[0];
  const goal=f.goal ?? (task?.id==='tide' && !f.beacon?places[harborId]:nearest);
  const hero=at(f.hero);
  if(goal && (!inTown(f.hero) || f.destination!==undefined || task?.id==='tide' || task?.id==='shore' || goal.y>1920)){
    const next=waypoint(f.hero,goal),p=at(next);
    if(next!==goal || distance(f.hero,next)>(f.destination!==undefined?55:115)){
      c.save();c.translate(hero.x,hero.y);
      c.rotate(Math.atan2(p.y-hero.y,p.x-hero.x));
      c.beginPath();c.moveTo(73,-7);c.lineTo(86,0);c.lineTo(73,7);
      c.lineWidth=6;c.strokeStyle='#1c2531';c.stroke();
      c.lineWidth=3;c.strokeStyle=f.destination!==undefined?'#76fff5':'#ffd06c';c.stroke();c.restore();
    }
    if(f.destination!==undefined && !f.mobs.some(m=>m.group?.form && distance(m.home,goal)<1 && m.hp>0)){
      const dest=at(goal,75);
      if(on(dest.x,dest.y))text('◆ '+areas[f.destination],dest.x,dest.y,'#76fff5');
    }
  }else if(!goal && candidates.some(m=>Number.isFinite(m.respawn)) && !inTown(f.hero)){
    text('Возрождение · '+Math.ceil(Math.min(...candidates.map(m=>m.respawn)))+' с',hero.x,hero.y+52,'#ffeaba');
  }
  const caravan=f.convoy;
  if(distance(f.hero,caravan.cart)<620){
    const p=at(caravan.cart,86);
    if(on(p.x,p.y))text(caravan.status,p.x,p.y,caravan.battle?'#ff986d':'#ffd78b',13);
  }
  if(mainland(f.hero))for(const p of [...sites,...vistas]){
    if(distance(f.hero,p)>620)continue;
    const loc=at(p,98);
    if(on(loc.x,loc.y))text(p.name,loc.x,loc.y,'#ffe5ae',14);
  }
  for(const [i,p] of regions.entries()){
    if(distance(f.hero,p)>620)continue;
    const loc=at(p,109);
    if(!on(loc.x,loc.y))continue;
    text((f.state.stonesFound?.includes(frontierStart+i)?'◆ ':'◇ ')+p.name,loc.x,loc.y,'#b3eee4',13);
  }
  for(const chest of f.caches){
    if(Math.abs(chest.x-f.hero.x)>1100 || f.state.opened?.includes(chest.x+','+chest.y))continue;
    const p=at(chest,8);
    if(!on(p.x,p.y))continue;
    c.save();c.translate(p.x,p.y);c.scale(p.k,p.k);
    c.fillStyle='#301f18';c.fillRect(-13,-9,26,17);
    c.strokeStyle='#d7a45d';c.lineWidth=2;c.strokeRect(-13,-9,26,17);
    c.fillStyle='#eabb72';c.fillRect(-13,-4,26,2);c.fillRect(-3,-5,6,6);c.restore();
    text(f.watchTrail.indexOf(chest)>0?'След дозора':'Тайник',p.x,p.y-16,'#ffdc88',11);
  }
  for(const n of residents){
    const p=at(n,57);
    if(distance(f.hero,n)>290)continue;
    if(!on(p.x,p.y) || p.x< -40 || p.x>w+40)continue;
    p.x=Math.max(34,Math.min(w-34,p.x));
    c.fillStyle='#0c1525bd';c.beginPath();c.roundRect(p.x-34,p.y-14,68,21,6);c.fill();
    text(n.name,p.x,p.y+1,'#ffe6a4');
  }
  const gate=cam.project(-480,255,68);
  if(on(gate.x,gate.y))text(unlocked(f.state)?'Зал корней':'Печати · '+(f.state.expedition?.seals.length??0)+'/2',gate.x,gate.y,'#fff2b0');
  for(const m of f.mobs){
    if(m.group?.form && !m.hp && distance(m.home,f.hero)<350){
      const p=at(m.home,26);
      text(m.def.name+' · '+Math.ceil(m.respawn)+' с',p.x,p.y,'#efd2a7');
    }
    if(!m.hp || Math.abs(m.x-f.hero.x)>490 || Math.abs(m.y-f.hero.y)>490) continue;
    const p=at(m,(m.kind===14?41:64)*mobScale(m));
    const d=distance(m,f.hero);
    if(m.group?.form && p.y<24 && at(m).y>=0)p.y=24;
    if(!on(p.x,p.y) || p.k<.49 || d>470 || (d>250 && !m.elite && !m.boss) || (inTown(f.hero) && !m.aggro))continue;
    if(Math.abs(p.x-hero.x)<55 && p.y>hero.y-65 && p.y<hero.y+17)p.y=hero.y-73;
    if(f.target===m)ring(m,24*mobScale(m),'#ffd976','#ffd46618');
    const size=m.boss?78:m.elite?55:40;
    text((m===nearest?'◆ ':'')+(m.elite?'★ ':'')+m.def.name+' · '+m.level,p.x,p.y-3,m.level>f.state.level?'#ff947b':m.elite || m.boss?'#ffd477':'#fff2d6',m.boss?14:11);
    c.fillStyle='#24141c';c.fillRect(p.x-size/2-1,p.y,size+2,5);
    c.fillStyle=m.shield?'#6fd3ff':'#fa735d';c.fillRect(p.x-size/2,p.y+1,size*m.hp/m.def.hp,3);
  }
  if(f.shield)ring(f.hero,25,'#81ffff','#68ecff40');
  c.fillStyle='#101822';c.fillRect(hero.x-25,hero.y+8,50,6);
  c.fillStyle='#76eabd';c.fillRect(hero.x-24,hero.y+9,48*f.hp/f.stats.hp,4);
  for(const e of f.effects){
    const u=1-e.life/.55,p=at(e.to,41);
    if(e.burst){
      const r=e.burst*(1-(1-u)**3);
      ring(e,r,e.color,e.color+'2a');
      continue;
    }
    if(u<.4 && !e.text.startsWith('+')){
      const start=at(e,25);
      const dx=p.x-start.x,dy=p.y-start.y;
      const k=1/(Math.hypot(dx,dy)||1);
      const swing=Math.sin(Math.PI*(1-u*2.5))*46;
      const tail=Math.max(0,1-u*2.5);
      c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
      c.globalAlpha=.52*tail;c.strokeStyle=e.color;c.lineCap='round';
      for(let i=0;i<3;i++){
        const a=1.35-2.65*tail-i*.13;
        c.beginPath();c.arc(-34,0,48+i*4,a-.95*tail,a);
        c.lineWidth=(4-i)*tail;c.stroke();
      }
      c.restore();
      c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
      c.beginPath();c.moveTo(start.x,start.y);
      c.quadraticCurveTo(start.x+dx*.5-dy*k*swing,start.y+dy*.5+dx*k*swing,p.x+dx*k*12,p.y+dy*k*12);
      c.lineWidth=10*(1-u*2.5);c.strokeStyle=e.color+'62';c.stroke();
      c.lineWidth=2;c.strokeStyle='#fff9de';c.stroke();
      for(let j=0;j<8;j++){
        c.fillStyle=e.color;c.fillRect(p.x+u*99*Math.cos(j*2.4),p.y+u*82*Math.sin(j*2.4),3,3);
      }
      c.restore();
    }
    text(e.text,p.x+17,p.y-38*u,e.color,15);
  }
}
