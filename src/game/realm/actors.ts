import {monster} from './monsters';
import {warden} from './warden';
import { roadAngle } from '../../domain/convoy';
import { elevation } from '../../domain/frontier';
import { beast,echo,firstWild } from '../../domain/threat';
import { wildFigure } from './wildFigure';
import { seaLife } from './seaLife';
import type { Field,Mob,Point } from '../../domain/field';
import { inTown,residents } from '../../domain/atlas';
import { unlocked } from '../../domain/seals';
import { Mesh,type V } from './mesh';
import type { Camera } from './camera';

const boot=0x342634,leather=0x674139,gold=0xbe9a60,steel=0x939c9e,iron=0x424950;
type Pose={x:number;y:number;stride:number;angle:number;walk:number};
const color=(s:string)=>parseInt(s.slice(1),16);

function horse(m:Mesh,p:Pose){
  const coat=0x77412b,mane=0x302423;
  const phase=p.stride*.4, lift=Math.abs(Math.sin(phase))*p.walk*2;
  m.beam([0,-16,28+lift],[0,16,29+lift],10,coat,11,8);
  m.beam([0,13,31+lift],[0,23,48+lift],10,coat,5);
  m.beam([0,20,48+lift],[0,34,41+lift],6,coat,4);
  m.beam([0,18,49+lift],[0,6,36+lift],3,mane,4);
  m.beam([0,-21,31+lift],[0,-30,10+lift],3,mane,5);
  m.box(0,0,32+lift,23,17,7,0x48322a);
  for(const d of [-1,1]){
    m.beam([d*3,22,50+lift],[d*4,20,56+lift],2,coat,.3);
    m.box(d*5,25,48+lift,1.8,2,2,0x18120d);
    for(const end of [-1,1]){
      const stride=Math.sin(phase)*p.walk*d*end;
      const knee:V=[d*7,end*14+stride*6,14+Math.max(0,stride)*5];
      const hoof:V=[d*7,end*15+stride*10,3+Math.max(0,stride)*6];
      m.beam([d*7,end*14,28+lift],knee,4,coat,2.6);
      m.beam(knee,hoof,2.6,coat,1.9);
      m.beam(hoof,[hoof[0],hoof[1]+1,hoof[2]-3],2.2,mane,3);
    }
  }
}

function figure(m:Mesh,p:Pose,t:number,cloth:number,job:string,swing:number,rank=0,equipped?:Field['state']['equipped'],mounted=false,kind=-1){
  const guard=job==='warrior',mage=job==='mage',ranger=job==='ranger';
  const foe=job==='enemy',npc=!guard&&!mage&&!ranger&&!foe;
  const tide=equipped?.a?.endsWith('tide_shell'),breaker=equipped?.w?.endsWith('wave_breaker');
  if(tide)cloth=0x11858f;
  const metal=tide?0x49c7c9:foe?rank?0xb9a893:0x727385:guard?steel:leather;
  const hero=guard||ranger||mage;
  const start=m.data.length;
  const edge=breaker?0x179ffea:foe?0xd4ac84:gold;
  if(equipped?.t==='storm_eye'){
    for(let i=0;i<3;i++){
      const a=i*2.0944+t*2.35;
      m.drum(22*Math.cos(a),22*Math.sin(a),26+Math.sin(a*2)*8,1.9,0,6,0x1abaaff);
    }
  }
  const movement=Math.sin(p.stride)*p.walk;
  const z=Math.cos(t*2.7+p.x*.027)*.65+Math.abs(movement)*1.6;
  for(const d of [-1,1]){
    const hip:V=[d*4.4,0,20+z];
    const knee:V=mounted?[d*14,7,15]:[d*5,2+movement*d*4,11+Math.max(0,d*movement)*3];
    const foot:V=mounted?[d*15,2,6]:[d*5.6,d*movement*9,3+Math.max(0,d*movement)*4];
    m.beam(hip,knee,4.4,iron,3.8);
    m.beam(foot,knee,3.4,boot,4.2);
    m.box(foot[0],foot[1]+1,foot[2]-2.6,6.8,10,5,boot,.84);
    if(hero){
      m.drum(foot[0],foot[1]+1,foot[2]+2.5,3.8,3.6,1.3,edge,7);
      m.box(foot[0],foot[1]+4,foot[2]-.5,6.6,5,2.4,guard?iron:leather,.8);
    }
    if(!npc)m.beam(knee,[knee[0],knee[1]+2,knee[2]+2],3.7,metal);
  }
  if(!npc){
    const end=-9-8*p.walk+Math.sin(t*3)*1.3;
    for(const d of [-1,1]){
      const corner:V=[d*13,end,7+z+movement*d*2];
      m.face([0,-6,36+z],[d*9,-4,36+z],corner,cloth,[0,end-3,4+z]);
      m.beam([d*9,-4,36+z],corner,.85,edge,.54);
      m.beam([0,end-3,4+z],corner,.68,gold);
    }
    m.face([0,-8,32+z],[4,-9,24+z],[0,-11,16+z],edge,[-4,-9,24+z]);
  }
  m.drum(0,0,(mage?2:13)+z,mage?13:10,7,mage?20:9,cloth,8,.78);
  m.drum(0,0,20+z,7,10,14,npc||mage?cloth:metal,8,.68);
  m.drum(0,0,19+z,8.4,8,3.6,boot,8,.8);
  m.box(0,6,19+z,4,2,4,edge);
  m.beam([-7,5,33+z],[6,6,23+z],1.6,leather);
  if(hero){
    m.drum(0,0,22+z,8,7.7,1,gold,10,.88);
    m.drum(0,0,(mage?2:13)+z,mage?13.5:10.4,mage?13:10,1.5,gold,10,.82);
    for(const d of [-1,1]){
      m.beam([0,8,26+z],[d*7,5,32+z],.85,gold,.5);
      m.beam([0,8,24+z],[d*7,5,29+z],.6,iron,.5);
      m.face([d*2,8,18+z],[d*6,7,18+z],[d*6,9,10+z],guard?iron:leather,[d*2,10,8+z]);
      m.beam([2*d,10,8+z],[6*d,9,10+z],.6,gold);
    }
    m.drum(0,8,28+z,2.4,.4,4,mage?0x19efffc:0x1ffc05a,4);
  }
  m.drum(0,0,32+z,10,6,4,cloth,8,.8);
  for(const d of [-1,1]){
    const a:V=[d*10,0,31+z];
    const lift=d===1?swing:-.22*swing;
    const hand:V=[d*(12-lift*9),5-movement*d*6+lift*18,21+z+lift*9];
    const mid:V=[d*13,hand[1]*.4-2,26+z+lift*3];
    m.beam(a,mid,4,cloth,3);
    m.beam(mid,hand,3.4,metal,2.5);
    m.drum(...hand,2.8,2.5,3.2,boot,6);
    m.drum(a[0],0,29+z,5.8,6.1,2.7,edge,6);
    m.drum(a[0],0,31.7+z,6.1,3.8,4.4,metal,6);
    if(hero){
      m.beam(hand,[hand[0],hand[1]-1,hand[2]+3.6],3.2,edge,3.2,7);
      m.drum(a[0],0,34+z,4.9,4.4,1.4,edge,6);
      if(guard){
        m.drum(a[0],0,35+z,4.8,3,2,iron,6);
        for(let i=0;i<3;i++)m.drum(a[0]+d*(i-1)*2.6,0,36+z,1.45,.1,3+i,gold,5);
      }
    }
    const [x,y,h]=hand;
    if(d===1 && (guard||foe||job==='smith')){
      const tip:V=[x+10-18*lift,y+14+18*lift,h+24-25*lift];
      if(breaker){
        for(const d of [-1,1])m.beam([tip[0]+5*d,tip[1]-7,tip[2]-5],tip,2,edge,0);
      }
      m.beam([x-2,y-2,h-5],hand,1.8,leather);
      m.beam([x-6,y+3,h+4],[x+6,y+3,h+2],1.2,edge);
      if(kind===4){m.beam([x,y-6,h-23],[x,y+11,h+37],1.5,leather);m.beam([x,y+11,h+37],[x,y+15,h+52],3,steel,0);}
      else if(job==='smith')m.box(x-5,y+5,h+5,12,8,7,iron);
      else {
        m.beam(hand,tip,guard?3.5:2.5,guard?0x1b5edff:steel,.2,4);
        m.beam([x+1,y+2,h],tip,1,iron,.1);
      }
    }
    if(d===-1 && guard){
      m.beam([x-2,y,h+4],[x-5,y,h+4],10,edge,9,8);
      m.beam([x-5,y,h+4],[x-6,y,h+4],8,iron,6,8);
      m.beam([x-6,y,h+4],[x-9,y,h+4],3,edge,1);
    }
    if(d===1 && (mage||job==='jobs')){
      m.beam([x,y-3,2],[x,y+3,52],1.6,leather);
      m.drum(x,y+3,49,4,2,6,gold);
      m.drum(x,y+3,54,4,0,8,0x1b6a3ff,5);
      if(mage)for(const d of [-1,1]){
        m.beam([x,y+3,50],[x+d*7,y+3,57],1.7,gold,1);
        m.beam([x+d*7,y+3,57],[x+d*5,y+3,63],1,gold,0);
        const a=t*2+d*1.57;
        m.drum(x+9*Math.sin(a),y+9*Math.cos(a),57+Math.sin(t*4),1.2,0,3,0x1a4faff);
      }
    }
    if(d===-1 && ranger){
      for(const sign of [-1,1]){
        m.beam(hand,[x-4,y+4,h+sign*11],1.4,gold);
        m.beam([x-4,y+4,h+sign*11],[x,y-3,h+sign*20],1,leather);
        m.beam([x,y-3,h+sign*20],[x,y-5,h],.36,0xeedbc0);
      }
    }
  }
  m.drum(0,1,35+z,5,7,9,npc?0xcb946e:boot,8,.96);
  m.drum(0,0,41+z,8,6,6,guard?iron:cloth);
  m.drum(0,0,47+z,6,0,mage?12:4,guard?steel:cloth);
  m.drum(0,0,41+z,8.1,8.1,1.5,edge);
  if(job==='smith'){
    m.box(0,7,12+z,13,2,19,0x593828,.75);
    m.box(0,8,22+z,14,2,2,boot);
    m.drum(0,6,32+z,2,6,6,0x4b352d,7,.65);
  }else if(job==='shop'){
    m.drum(0,0,43+z,12,12,1.5,leather,12);
    m.beam([5,0,45+z],[12,-4,55+z],2.3,0xb67848,.3);
    m.box(-7,5,18+z,8,6,7,leather,.8);
  }else if(job==='vault'){
    m.box(0,-6,19+z,19,9,19,0x65442e);
    for(const d of [-1,1])m.box(6*d,-6,19+z,2,11,20,gold);
    m.box(0,8,26+z,10,3,10,0xd6ba83);
  }else if(job==='jobs'){
    m.drum(0,6,27+z,1,6,11,0xbeb7a2,8,.65);
    m.drum(0,0,46+z,7,6,6,cloth,8);
    m.drum(0,0,51+z,6,6,1,gold,8);
  }else if(kind===10){
    m.drum(0,0,43+z,10,8,2,iron,8);
    m.box(0,8,44+z,5,3,4,0x1ffb345);
    for(const d of [-1,1])m.drum(d*5,-6,25+z,5,4,12,0x745239,6);
  }
  if(kind===5||kind===8){
    const ice=kind===8,gem=ice?0x18ed9ff:0x1ff9e48;
    for(let i=-2;i<=2;i++){
      const h=ice?14+Math.abs(i)*4:19-Math.abs(i)*4;
      m.beam([i*3,0,44+z],[i*5,-3,44+z+h],2.6,ice?iron:gold,.12);
      m.drum(i*5,-3,44+z+h,1.5,0,3,gem,5);
    }
    for(const d of [-1,1])m.beam([d*10,0,30+z],[d*18,-3,43+z],5,metal,.3);
  }
  if(!npc){
    for(const d of [-1,1]){
      m.box(d*2.7,7.1,39+z,3.4,1.6,1.2,foe?0x1ff5133:0x175e6fd);
      if(guard)for(const d of [-1,1])m.beam([d*4,1,46+z],[d*10,-4,52+z],1.8,gold,0);
  if(guard)m.beam([d*6,4,42+z],[d*5,6,36+z],2,iron,1.5);
    }
    if(!ranger)m.box(0,7,36+z,1.4,2,7,edge);
  }
  if(mage){
    m.drum(0,0,42+z,12,10,1.2,0x463266,10);
    m.drum(0,0,43+z,10,7,2,cloth,10);
    m.drum(0,0,45+z,7.7,7.2,1.5,gold);
    m.beam([0,0,53+z],[4,-5,62+z],3.6,cloth,.1);
  }
  if(ranger){
    m.beam([-4,-7,22+z],[9,-7,40+z],4,leather,4);
    for(let i=0;i<3;i++){
      const end:V=[13+i*2,-8,44+i*3+z];
      m.beam([8,-7,37+z],end,.6,gold);
      m.beam(end,[end[0]+1,-8,end[2]+3],1,cloth,1.5);
    }
    for(const d of [-1,1])m.beam([d*6,4,43+z],[d*5,2,25+z],2.2,0x88442b,.8);
    m.drum(0,1,35+z,7.8,6.7,3.3,0x295a40,9);
  }
  if(guard)m.beam([0,2,49+z],[0,-10,58+z],2,cloth,.8);
  if(foe && kind>=0 && kind<=4){
    const cloths=[0x682d25,0x354939,0x765437,0x354456,0x513039];
    const fabric=cloths[kind];
    if(kind<=1){
      m.drum(0,-1,38+z,9,8,10,fabric,9);
      m.beam([0,-1,47+z],[0,-8,54+z],8,fabric,.6,7);
      m.box(0,7,36+z,13,4,4,fabric);
      m.drum(0,0,32+z,12,9,5,fabric,8,.8);
      for(const d of [-1,1])m.beam([d*7,5,43+z],[d*4,7,46+z],2.5,fabric);
      if(kind===1){
        m.beam([-6,-6,18+z],[4,-9,41+z],4,leather,5);
        for(let i=0;i<3;i++)m.beam([3+i,-9,40+z],[5+i*2,-9,51+z],.8,0xada48c);
      }
    }else{
      m.drum(0,0,43+z,10,8,4,iron,9);
      for(const d of [-1,1]){
        m.drum(d*10,0,30+z,6,4,7,kind===2?0x966137:steel,6);
        m.box(d*5,6,36+z,3,4,8,iron);
      }
      if(kind===2)m.box(0,7,12+z,15,3,18,leather,.8);
      if(kind===3){
        m.box(-13,9,9+z,18,4,31,steel);
        m.box(-13,12,11+z,15,3,27,fabric);
        m.box(-13,14,11+z,2,1,27,gold);
      }
      if(kind===4)m.beam([0,0,45+z],[0,-12,59+z],4,fabric,.4);
    }
  }else if(foe) for(const d of [-1,1]){
    const k=rank?1.5:1;
    m.beam([5*d,0,43+z],[10*d*k,1,48+z],2.7,edge,2);
    m.beam([10*d*k,1,48+z],[11*d*k,-2,48+9*k+z],2,edge,0);
  }
  // Slim the silhouettes and lengthen the legs without changing the combat footprint.
  for(let i=start;i<m.data.length;i+=6){
    m.data[i]=p.x+(m.data[i]-p.x)*.84;
    m.data[i+1]=p.y+(m.data[i+1]-p.y)*.86;
    const h=m.data[i+2]-m.z;
    m.data[i+2]+=Math.min(h,20*m.s)*.16;
  }
}

export const mobScale=(m:Mob)=>m.group?.form?2.12:m.boss?1.74:m.elite?1.35:.94;
export class Actors{
  private poses=new WeakMap<Point,Pose>();
  private mesh=new Mesh();
  private previous=0;
  private companion={x:0,y:0,angle:0};
  build(f:Field,cam:Camera,t:number,w:number,h:number){
    const mesh=this.mesh;mesh.data.length=0;
    const elapsed=Math.min(.09,t-this.previous);
    this.previous=t;
    const draw=(body:Point,scale:number,col:number,job:string,target?:Point,attack=0,rank=0,kind=-1,form?:string)=>{
      const screen=cam.project(body.x,body.y);
      if(screen.x< -110 || screen.x>w+110 || screen.y< -50 || screen.y>h+200)return;
      let p=this.poses.get(body);
      if(!p){
        p={...body,angle:0,stride:0,walk:0};
        this.poses.set(body,p);
      }
      const dx=body.x-p.x,dy=body.y-p.y,dist=Math.hypot(dx,dy);
      p.stride+=dist*(body===f.hero && job==='warrior' && !f.mounted?.096:.135);
      p.walk+=((dist>.01?1:0)-p.walk)*Math.min(1,elapsed*15);
      const angle=target?Math.atan2(body.x-target.x,target.y-body.y):dist>.01?Math.atan2(-dx,dy):p.angle;
      p.angle+=Math.atan2(Math.sin(angle-p.angle),Math.cos(angle-p.angle))*Math.min(1,elapsed*20);
      p.x=body.x;p.y=body.y;
      mesh.place(p.x,p.y,p.angle,scale,elevation(p.x,p.y));
      if(body===f.hero && f.mounted){
        horse(mesh,p);
        mesh.z+=19*scale;
      }
      if(body===f.hero && job==='warrior'){
        warden(mesh,p.stride,p.walk,t,attack,!!f.mounted,f.state.equipped,false,!!f.evade);
        return;
      }
      if(form)monster(mesh,form,t,p.stride,p.walk,attack,col===0x1ffffff);
      else if(beast(kind) || echo(kind))wildFigure(mesh,kind,col,t,p.stride,p.walk,attack);
      else if(kind>=14 && kind<firstWild)seaLife(mesh,kind,t+p.x*.003,col,p.stride,attack);
      else figure(mesh,body===f.hero && f.mounted?{...p,walk:0}:p,t,col,job,attack,rank,body===f.hero?f.state.equipped:undefined,body===f.hero && f.mounted,kind);
    };
    const convoy=f.convoy,cart=convoy.cart;
    if(Math.hypot(cart.x-f.hero.x,cart.y-f.hero.y)<1500){
      const angle=roadAngle+(convoy.returning?Math.PI:0);
      const moving=convoy.time<50 || (convoy.time>=100 && convoy.time<110) || (convoy.time>=115 && convoy.time<175);
      const stride=(convoy.time<50?convoy.time:convoy.time<100?50:convoy.time<115?Math.min(60,convoy.time-50):Math.min(120,convoy.time-55))*11;
      mesh.place(cart.x,cart.y,angle,1,elevation(cart.x,cart.y));
      mesh.box(0,0,14,46,68,14,0x68472e);
      mesh.box(0,0,28,44,64,16,0x315662);
      mesh.drum(0,0,44,39,26,13,0xb99768,8,1.15);
      for(const d of [-1,1]){
        mesh.beam([d*16,24,21],[d*13,82,24],2,leather);
        mesh.box(d*22,-30,31,5,6,9,0x1ffc05e);
        for(const y of [-21,21]){
          const x=d*26;
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4+stride*.7,b=a+Math.PI/4;
            const rim=(v:number):V=>[x,y+14*Math.cos(v),15+14*Math.sin(v)];
            mesh.beam(rim(a),rim(b),2,iron);
            mesh.beam([x,y,15],rim(a),1.2,0xa27343);
          }
        }
      }
      const x=cart.x-72*Math.sin(angle),y=cart.y+72*Math.cos(angle);
      mesh.place(x,y,angle,1,elevation(x,y));
      horse(mesh,{x,y,angle,stride,walk:moving?1:0});
    }
    for(const guard of convoy.guards){
      const foe=convoy.battle?f.mobs.find(m=>m.raid && m.hp>0):undefined;
      draw(guard,1.12,0x285e78,'warrior',foe,foe && Math.abs(guard.x-foe.x)<180?Math.max(0,Math.cos((convoy.time-51)*Math.PI)):0);
    }
    for(const g of f.guards)draw(g,1.08,0x46536a,'warrior');
    for(const n of residents)draw(n,.95,color(n.color),n.id);
    for(const m of f.mobs){
      if(!m.hp || Math.abs(m.x-f.hero.x)>w*1.6+180 || Math.abs(m.y-f.hero.y)>h*1.9+250)continue;
      if(cam.project(m.x,m.y).k<.42 && !m.boss)continue;
      const palette=[0x844832,0x733945,0xa66a40,0x5b589b,0x71354d,0xfd5736,0x77bedb,0x7691cb,0x7ae8fa,0x79a352,0xbc6839,0xf3b441,0xff9833,0x78b770,0xe55537,0x9165c6,m.storm?0x983986:0x1595aa,0x514639,0x513a3c,0x51b9ae,0x968068,0x746e61,0x6e522e,0x434a3c,0x8c3d2c,0x86abd0,0x4c3b4a,0x433949,0xb9a68c,0x983624,0x664361,0x372341];
      draw(m,m.raid===2?1.38:mobScale(m),m.flash>0?0x1ffffff:m.root>0?0x51cdff:palette[m.kind],'enemy',m.aggro?f.hero:undefined,m.warning>0?.55:m.attack>.79?1:0,m.boss?2:m.elite?1:0,m.kind,m.group?.form);
    }
    const hit=f.effects.find(e=>e.life>.29 && !e.burst && e.text && !e.text.startsWith('−') && !e.text.startsWith('+'));
    const target=hit?.to??(inTown(f.hero)?undefined:f.target??undefined);
    draw(f.hero,1.36,f.evade?0x188eeff:f.state.cls==='warrior'?0x552a2f:color(f.stats.color),f.state.cls,target,hit?Math.sin(Math.min(1,Math.max(0,(.55-hit.life)*4.6))*Math.PI)**.65:0);
    if(f.state.voyage?.ray){
      const p=this.companion;
      const dx=f.hero.x-46-p.x,dy=f.hero.y-15-p.y;
      const factor=Math.hypot(dx,dy)>135?1:1-Math.exp(-7*Math.max(0,elapsed));
      p.x+=factor*dx;p.y+=factor*dy;
      if(Math.hypot(dx,dy)>3)p.angle=Math.atan2(-dx,dy);
      mesh.place(p.x,p.y,p.angle,.32,elevation(p.x,p.y)+25+5*Math.sin(t*2.7));
      seaLife(mesh,16,t*1.6,0x1a3e6ee,0,0);
    }
    if(!unlocked(f.state)){
      mesh.place(-490,254);
      mesh.box(0,0,0,460,26,38,0x454451);
      for(let j=-4;j<=4;j++)mesh.box(j*50,0,36,44,29,18,0x6f6572);
    }
    return mesh;
  }
}

export function previewActor(job:string,cloth:string,t:number,equipped?:Field["state"]["equipped"],flat=false){
  const m=new Mesh().place(450,1395,-.35+Math.sin(t*.65)*.32,1.55);
  const pose={x:450,y:1395,angle:0,stride:0,walk:0};
  if(job==='warrior')warden(m,0,0,t,0,false,equipped,flat);
  else figure(m,pose,t,color(cloth),job,0,0,equipped);
  return m;
}