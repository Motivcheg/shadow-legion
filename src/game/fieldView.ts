import { sites,mainland } from '../domain/continent';
import { flatHills } from './realm/highlands';
import { frontierStart,regions } from '../domain/frontier';
import { markings,pier } from './realm/port';
import { harborId } from '../domain/harbor';
import { Camera } from './realm/camera';
import { Actors, mobScale } from './realm/actors';
import { Renderer, getStage } from './realm/renderer';
import { overlay } from './realm/overlay';
import { unlocked } from '../domain/seals';
import { cityBlocks, wing, pass, caveTop, caveWall, trails, places, residents, waypoint } from '../domain/atlas';
import { bounties } from '../domain/bounties';
import { Field, rootStrike, distance, width, height, north, area, areas, type Point } from '../domain/field';

type Brush = CanvasRenderingContext2D;
function oval(c:Brush,x:number,y:number,w:number,h:number,color:string) {
  c.fillStyle=color;
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,Math.PI*2);
  c.fill();
}
function line(c:Brush,path:number[],color:string,weight:number) {
  c.strokeStyle=color;
  c.lineWidth=weight;
  c.beginPath();
  c.moveTo(path[0],path[1]);
  for(let i=2;i<path.length;i+=2) c.lineTo(path[i],path[i+1]);
  c.stroke();
}
function label(c:Brush,value:string,x:number,y:number,color:string) {
  c.font='bold 12px system-ui';
  c.textAlign='center';
  c.lineWidth=3;
  c.strokeStyle='#10141d';
  c.strokeText(value,x,y);
  c.fillStyle=color;
  c.fillText(value,x,y);
}
function ground() {
  const tile=document.createElement('canvas');
  tile.width=width+2*wing+160;
  tile.height=1920+north+80;
  const c=tile.getContext('2d')!;
  c.translate(80+wing,80+north);
  const grad=c.createLinearGradient(0,0,0,height);
  ['#35283a','#463538','#223935','#263d36'].forEach((col,i)=>grad.addColorStop(i/3,col));
  c.fillStyle=grad;
  c.fillRect(0,0,width,height);
  let seed=73;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const frost=c.createLinearGradient(0,-north,0,0);
  frost.addColorStop(0,'#142d4d');
  frost.addColorStop(.8,'#315565');
  frost.addColorStop(1,'#35283a');
  c.fillStyle=frost;
  c.fillRect(0,-north,width,north);
  for(let i=0;i<2000;i++){
    const x=rand()*width,y=-rand()*north;
    oval(c,x,y,rand()*4,rand()*2,'#bdeeff44');
    if(i%10===0 && Math.abs(x-450)>240) {
      line(c,[x-7,y,x,y-18-rand()*20,x+6,y,x-7,y],'#8addf57a',1.5);
      c.fillStyle='#73cde344';c.fill();
    }
  }
  for(const radius of [61,108,116]){
    oval(c,450,-658,radius,radius,'#59c9ff09');
    c.strokeStyle='#8fdfff69';c.lineWidth=2;c.stroke();
  }
  const road=(y:number)=>450+Math.sin(y/90)*55;
  for(let y=-north;y<height;y+=2) {
    c.fillStyle=y<0?'#abecff23':'#be926132';
    c.fillRect(road(y)-66-rand()*12,y,140+rand()*12,2);
  }
  for(let i=0;i<10500;i++){
    const x=rand()*width,y=rand()*height;
    oval(c,x,y,1+rand()*4,rand()*2,i%2?'#f6d79e19':'#050c171f');
  }
  for(let i=0;i<245;i++){
    const x=rand()*width,y=rand()*height;
    if(Math.abs(x-road(y))<115) continue;
    if(x>65 && x<835 && y>40 && y<1480) {
      line(c,[x-4,y-6,x,y,x+2,y-9,x,y,x+6,y-4],'#a0ae764a',1.6);
      continue;
    }
    oval(c,x,y,26,12,'#07121977');
    for(let k=0;k<3;k++){
      const r=24-k*5;
      line(c,[x-r,y-k*13,x,y-25-k*13,x+r,y-k*13,x-r,y-k*13],['#132326','#193334','#31504a'][k],3);
      c.fillStyle=c.strokeStyle;
      c.fill();
    }
  }
  for(const [side,path] of trails.entries()) {
    const start=side?width:-wing;
    c.fillStyle=side?'#533c35':'#234536';
    c.fillRect(start,pass,wing,height-pass);
    for(let i=0;i<870;i++){
      const x=start+rand()*wing,y=pass+rand()*(height-pass);
      oval(c,x,y,rand()*8,rand()*4,side?'#efa15e33':'#baef8833');
      if(i%11) continue;
      if(side){
        line(c,[x-9,y,x-5,y-10,x+4,y-15,x+11,y,x-9,y],'#2c2526',3);
        c.fillStyle='#775041';c.fill();
        line(c,[x-4,y-6,x+2,y-12,x+5,y-5],'#f4af71',2);
      }else{
        oval(c,x,y,18,11,'#102d25');
        oval(c,x,y-6,14,9,'#387250');
        oval(c,x-4,y-10,7,5,'#609858');
      }
    }
    line(c,path,'#251d2440',109);
    line(c,path,'#cfab7550',96);
    c.setLineDash([6,14]);
    line(c,path,'#fbd59659',2);
    c.setLineDash([]);
    for(const y of [385,1450]){
      label(c,side?'Медные копи →':'← Тихая роща',side?844:56,y-28,'#ffde9a');
    }
  }
  for(const [l,t,r,b] of cityBlocks){
    c.fillStyle='#48404d';c.fillRect(l,t,r-l,b-t);
    c.strokeStyle='#baa582';c.strokeRect(l,t,r-l,b-t);
  }
  c.fillStyle='#494044';c.fillRect(220,1351,460,569);
  for(let y=1352;y<height;y+=19) for(let x=220;x<660;x+=38){
    c.fillStyle=rand()<.5?'#77655b':'#6c5e59';
    c.fillRect(x+(y%2)*18,y,36,17);
  }
  for(const p of residents){
    const {x,y,color}=p;
    c.fillStyle='#372c32';c.fillRect(x-36,y+25,72,48);
    c.fillStyle='#dca36e';c.fillRect(x-10,y+35,20,37);
    line(c,[x-41,y+30,x,y+12,x+41,y+30,x-41,y+30],'#241f29',4);
    c.fillStyle=color;c.fill();
    actor(c,p,color,false,1);
    label(c,p.name,x,y-30,'#ffedaa');
  }
  label(c,'← Роща',337,1381,'#cfffc0');
  label(c,'Копи →',563,1381,'#ffce99');
  for(const y of [1350,910,475,0]) {
    line(c,[0,y,width,y],'#f4cb8540',1);
    for(const x of [road(y)-83,road(y)+83]) {
      c.fillStyle='#28242a';
      c.fillRect(x-7,y-28,14,31);
      c.fillStyle='#756454';
      c.fillRect(x-10,y-29,20,6);
      oval(c,x,y-34,12,15,'#ffb33f33');
      oval(c,x,y-34,4,8,'#ffc156');
    }
    label(c,'↑ '+areas[area(y)],road(y),y-32,'#ffe0a2');
  }
  for(let i=0;i<3;i++) {
    c.strokeStyle='#d7935866';
    c.lineWidth=2;
    c.beginPath();c.arc(450,165,90+i*9,0,Math.PI*2);c.stroke();
  }
  pier(c);
  return tile;
}

function actor(c:Brush,p:Point,color:string,enemy:boolean,scale:number) {
  c.save();
  c.translate(p.x,p.y);
  c.scale(scale,scale);
  oval(c,0,11,17,6,'#07091788');
  line(c,[-6,10,-3,1,4,1,7,10],'#110f1b',6);
  line(c,[-10,7,0,-12,10,7,-10,7],color,3);
  c.fillStyle=color;c.fill();
  oval(c,0,-10,10,10,'#161724');
  oval(c,0,-12,9,8,color);
  c.fillStyle='#211c28';c.fillRect(-8,-12,16,6);
  c.fillStyle=enemy?'#ff8e5e':'#ffefb3';
  for(const x of [-5,2]) c.fillRect(x,-10,3,2);
  if(enemy) line(c,[-7,-15,-13,-22,-11,-13],'#e8aa73',2);
  if(enemy) line(c,[7,-15,13,-22,11,-13],'#e8aa73',2);
  else line(c,[-7,-16,0,-24,7,-16],'#ffe19a',3);
  c.restore();
}

class FlatView {
  private terrain=ground();
  private forest:CanvasPattern;
  private c:Brush;
  private x=0;
  private y=0;
  constructor(private canvas:HTMLCanvasElement) { this.c=canvas.getContext('2d')!;
    const trees=document.createElement('canvas');
    trees.width=224;trees.height=160;
    const c=trees.getContext('2d')!;
    c.fillStyle='#152726';c.fillRect(0,0,224,160);
    for(let i=0;i<44;i++) {
      const x=i*79%224,y=i*31%160;
      for(let j=0;j<3;j++) {
        const r=19-j*4;
        line(c,[x-r,y-j*13,x,y-28-j*13,x+r,y-j*13],['#0d191e','#112323','#1c3230'][j],2);
        c.fillStyle=c.strokeStyle;c.fill();
      }
    }
    this.forest=this.c.createPattern(trees,'repeat')!; }
  point(x:number,y:number) { return {x:x+this.x,y:y+this.y}; }

  draw(f:Field,center?:Point) {
    const c=this.c, w=innerWidth,h=innerHeight, ratio=Math.min(2,devicePixelRatio);
    if(this.canvas.width!==Math.round(w*ratio)||this.canvas.height!==Math.round(h*ratio)) {
      this.canvas.width=Math.round(w*ratio);
      this.canvas.height=Math.round(h*ratio);
    }
    this.x=Math.round(f.hero.x-(center?.x ?? w/2));
    this.y=Math.round(f.hero.y-(center?.y ?? h*.51));
    c.setTransform(ratio,0,0,ratio,0,0);
    c.translate(-this.x,-this.y);
    c.fillStyle=this.forest;
    c.fillRect(this.x,this.y,w,h);
    c.drawImage(this.terrain,-80-wing,-80-north);
    flatHills(c,this.x,this.y,w,h);
    for(const [i,p] of regions.entries()){
      oval(c,p.x,p.y,25,25,'#142933');
      label(c,(f.state.stonesFound?.includes(i+frontierStart)?'◆ ':'◇ ')+p.name,p.x,p.y-32,'#c9efeb');
    }
    if(this.x<caveWall && this.y<pass+120) {
      c.save();
      const open=unlocked(f.state);
      const cx=places[7].x, cy=places[7].y;
      if(open){
        c.fillStyle='#242438';
        c.fillRect(-wing,caveTop,wing+caveWall,pass-caveTop);
        line(c,[cx,pass,cx,cy],'#63536855',108);
        for(let i=0;i<24;i++){
          const y=caveTop+30*i;
          for(const side of [-1,1]){
            const x=cx+side*210;
            line(c,[x,y,x-side*28,y+25,x-side*(42+22*Math.sin(i)),y+31,x-side*56,y+64],'#705849',6);
            oval(c,x-side*32,y+22,4,8,'#92c59b');
          }
        }
        for(const r of [109,121,149]){
          oval(c,cx,cy,r,r,'#9394e509');
          c.strokeStyle='#a592d880';c.lineWidth=2;c.stroke();
        }
      }
      for(const x of [cx-82,cx+82]){
        c.fillStyle='#544759';c.fillRect(x-14,pass-55,28,68);
        oval(c,x,pass-54,9,13,open?'#86fdec':'#f39264');
      }
      if(!open) line(c,[cx-80,pass-7,cx+80,pass-7],'#9c7353',9);
      label(c,open?'↑ Зал корней':'Печати · '+(f.state.expedition?.seals.length??0)+'/2',cx,pass-26,'#ffdea6');
      c.restore();
    }
    markings(c,f,p=>p,(s,x,y,color)=>label(c,s,x,y,color));
    if(mainland(f.hero))for(const p of sites)label(c,'◆ '+p.name,p.x,p.y-32,'#ffe5ae');
    const task=mainland(f.hero)?undefined:bounties.find(b=>b.id===f.tracked);
    const guide=(goal:Point,color:string)=>{
      const next=waypoint(f.hero,goal);
      const dx=next.x-f.hero.x,dy=next.y-f.hero.y;
      if(Math.hypot(dx,dy)<55) return;
      c.save();
      c.translate(f.hero.x,f.hero.y);
      c.rotate(Math.atan2(dy,dx));
      line(c,[76,-8,88,0,76,8],'#2d2621',7);
      line(c,[76,-8,88,0,76,8],color,3);
      c.restore();
    };
    if(f.destination!==undefined){
      const goal=f.goal!;
      guide(goal,'#75f5ef');
      label(c,'◆ '+areas[f.destination],goal.x,goal.y-56,'#75f5ef');
    } else if(task?.id==='tide' && !f.beacon){
      guide(places[harborId],'#ffdb75');
    } else if(task) {
      const candidates=f.mobs.filter(m=>task.kinds.includes(m.kind));
      const alive=candidates.filter(m=>m.hp>0);
      const nearest=alive.sort((a,b)=>distance(a,f.hero)-distance(b,f.hero))[0];
      if(nearest) {
        if(distance(f.hero,nearest)>115) guide(nearest,'#ffdb75');
        label(c,'◆',nearest.x,nearest.y-(nearest.boss?70:56),'#ffdf79');
      } else if(candidates.some(m=>Number.isFinite(m.respawn))) {
        const wait=Math.ceil(Math.min(...candidates.map(m=>m.respawn)));
        label(c,'Возрождение · '+wait+' с',f.hero.x,f.hero.y+48,'#ffd991');
      }
    }
    for(const m of f.mobs) {
      if(!m.hp || m.warning<=0 || m.surge) continue;
      if(m.cleave){
        const {back,reach,halfWidth,delay}=rootStrike;
        c.save();
        c.translate(m.x,m.y);
        c.rotate(Math.atan2(m.aim.y-m.y,m.aim.x-m.x));
        c.fillStyle='#ef395655';c.fillRect(-back,-halfWidth,(reach+back),2*halfWidth);
        c.fillStyle='#ff636377';c.fillRect(-back,-halfWidth,(reach+back)*(1-m.warning/delay),2*halfWidth);
        c.strokeStyle='#ffb291';c.lineWidth=2;c.strokeRect(-back,-halfWidth,(reach+back),2*halfWidth);
        c.restore();
        continue;
      }
      if(m.ring){
        c.beginPath();
        c.arc(m.aim.x,m.aim.y,206,0,2*Math.PI);
        c.moveTo(m.aim.x+61,m.aim.y);
        c.arc(m.aim.x,m.aim.y,61,0,2*Math.PI);
        c.fillStyle='#f2434d66';c.fill('evenodd');
        c.lineWidth=2;c.strokeStyle='#ff9588';c.stroke();
        oval(c,m.aim.x,m.aim.y,60,60,'#4af5ba40');
        label(c,m.warning.toFixed(1),m.aim.x,m.aim.y+43,'#fff');
        continue;
      }
      const r=m.boss?86:46;
      oval(c,m.aim.x,m.aim.y,r,r,'#f0373945');
      c.lineWidth=2;c.strokeStyle='#ff836d';c.stroke();
      oval(c,m.aim.x,m.aim.y,r*(1-m.warning/(m.boss?1.2:.62)),r*(1-m.warning/(m.boss?1.2:.62)),'#f6504544');
    }
    const caravan=f.convoy,cart=caravan.cart;
    for(const g of caravan.guards)oval(c,g.x,g.y,11,14,'#4890b0');
    oval(c,cart.x,cart.y,24,32,'#c59b63');
    label(c,caravan.status,cart.x,cart.y-46,'#ffde99');
    for(const m of f.mobs) {
      if(!m.hp || Math.abs(m.x-f.hero.x)>w+220 || Math.abs(m.y-f.hero.y)>h+220) continue;
      const boss=m.boss;
      if(m.elite){
        oval(c,m.x,m.y+11,26,10,'#ffc45029');
        c.strokeStyle='#f9b959';c.lineWidth=2;c.stroke();
      }
      if(f.target===m) {
        oval(c,m.x,m.y+8,22,10,'#ffd85c38');
        c.strokeStyle='#ffde74';c.lineWidth=2;c.stroke();
      }
      actor(c,m,m.flash>0?'#fff':m.root>0?'#83c8ff':m.elite?'#ffbf57':m.kind===16?'#39d8da':m.kind===15?'#c298ee':m.kind===14?'#f27344':m.kind===13?'#98ce91':m.kind===9?'#83b462':m.kind===10?'#d18a52':m.kind===8?'#64eeff':m.kind>=6?'#7fa7ec':boss?'#ff8947':m.kind>=2?'#a878b3':'#bc604f',true,boss?1.55:m.elite?1.26:1);
      const top=m.y-(boss?46:m.elite?40:32);
      label(c,(m.elite?'★ ':'')+m.def.name+' · '+m.level,m.x,top-4,m.level>f.state.level?'#ff8c77':boss || m.elite?'#ffd27a':'#ffe6d7');
      c.fillStyle='#24141c';c.fillRect(m.x-22,top,44,4);
      c.fillStyle=m.shield?'#6fd3ff':'#fa735d';c.fillRect(m.x-22,top,44*m.hp/m.def.hp,4);
    }
    const p=f.hero;
    if(f.mounted){
      oval(c,p.x,p.y+2,15,23,'#613a29');
      oval(c,p.x+f.facing.x*21,p.y+f.facing.y*21,8,11,'#aa7850');
    }
    actor(c,p,f.evade?'#adefff':f.stats.color,false,1.15);
    if(f.state.voyage?.ray){
      line(c,[p.x-55,p.y-17,p.x-42,p.y-13,p.x-30,p.y-17,p.x-42,p.y-5,p.x-55,p.y-17],'#73ffff',2);
      c.fillStyle='#267b9e';c.fill();
    }
    if(f.shield) oval(c,p.x,p.y,25,29,'#7cdff75a');
    c.fillStyle='#191626';c.fillRect(p.x-24,p.y+20,48,5);
    c.fillStyle='#6be0ad';c.fillRect(p.x-24,p.y+20,48*f.hp/f.stats.hp,5);
    for(const e of f.effects) {
      const t=1-e.life/.55;
      if(e.burst) {
        const r=e.burst*(1-(1-t)**3);
        oval(c,e.x,e.y,r,r,e.color+'35');
        c.strokeStyle=e.color; c.lineWidth=5*(1-t); c.stroke();
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6+t;
          line(c,[e.x+r*.72*Math.cos(a-.22),e.y+r*.72*Math.sin(a-.22),e.x+r*Math.cos(a),e.y+r*Math.sin(a)],'#ffedb9',3*(1-t));
        }
      }
      else if(t<.35) {
        const path=[e.x,e.y,e.to.x+10,e.to.y-18,e.to.x,e.to.y];
        line(c,path,e.color+'55',8);line(c,path,e.color,2);
      }
      label(c,e.text,e.to.x+15,e.to.y-14-t*42,e.color);
    }
  }
}

export class FieldView{
  private flat?:FlatView;
  private renderer?:Renderer;
  private world=document.createElement('canvas');
  private camera=new Camera();
  private actors=new Actors();
  private labels:Brush;
  private field?:Field;
  private zoom=1;
  private lite=false;
  private use3d=true;
  private last=0;
  private time=0;
  constructor(private canvas:HTMLCanvasElement){
    this.labels=canvas.getContext('2d')!;
    try{
      const stage=getStage();
      if(stage){this.world=stage.canvas;this.renderer=stage.renderer;}
    }catch(error){console.warn('3D',error);}
    const surface=this.world;
    surface.id='realm';
    surface.setAttribute('aria-hidden','true');
    canvas.before(surface);
    const select=document.getElementById('graphics') as HTMLSelectElement;
    const init=()=>{
      try{
        const gl=surface.getContext('webgl',{alpha:false,antialias:true,stencil:true});
        if(gl)this.renderer=new Renderer(gl);
      }catch(error){ console.warn('3D',error); }
    };
    const mode=()=>{
      this.use3d=!!this.renderer && select.value!=='flat';
      surface.hidden=!this.use3d;
      if(!this.use3d)this.flat??=new FlatView(canvas);
      this.lite=select.value==='lite';
      this.zoom=select.value==='near'?1.26:select.value==='wide'?.8:1;
      if(!this.renderer)select.value='flat';
      select.disabled=!this.renderer;
      if(this.field)document.dispatchEvent(new Event('panel-open'));
    };
    const preference=()=>{try{return localStorage.getItem('legion-camera')||'normal';}catch{return 'normal';}};
    select.value=preference();mode();
    select.onchange=()=>{
      try{localStorage.setItem('legion-camera',select.value);}catch{}
      mode();
    };
    surface.addEventListener('webglcontextlost',event=>{
      event.preventDefault();this.renderer=undefined;mode();
    });
    surface.addEventListener('webglcontextrestored',()=>{
      init();select.value=preference();mode();
    });
  }
  residentAt(x:number,y:number){
    let best=Infinity,hit:typeof residents[number]|undefined;
    for(const n of residents){
      const feet=this.use3d?this.camera.project(n.x,n.y):{x:n.x-this.flat!.point(0,0).x,y:n.y-this.flat!.point(0,0).y,k:1};
      const top=this.use3d?this.camera.project(n.x,n.y,57):{x:feet.x,y:feet.y-30};
      const labelX=Math.max(34,Math.min(innerWidth-34,top.x));
      const dx=Math.abs(x-(y<top.y+8?labelX:feet.x));
      if(feet.x< -40 || feet.x>innerWidth+40 || dx>Math.max(36,26*feet.k) || y<top.y-20 || y>feet.y+15)continue;
      if(dx<best){best=dx;hit=n;}
    }
    return hit;
  }
  point(x:number,y:number){
    if(!this.use3d)return this.flat!.point(x,y);
    const people=this.field?.mobs.filter(m=>m.hp>0)??[];
    let best=Infinity,body:Point|undefined;
    for(const p of [...residents,...people]){
      const foot=this.camera.project(p.x,p.y);
      const head=this.camera.project(p.x,p.y,'boss' in p?mobScale(p)*55:58);
      const dx=x-(head.x+foot.x)/2;
      const large='group' in p && p.group?.form;
      if(Math.abs(dx)>Math.max(23,(large?62:26)*foot.k) || y<head.y-16 || y>foot.y+(large?33:13))continue;
      const d=Math.hypot(dx,y-(head.y+foot.y)/2);
      if(d<best){best=d;body=p;}
    }
    return body??this.camera.point(x,y);
  }
  draw(f:Field,center?:Point){
    this.field=f;
    if(!this.use3d)return this.flat!.draw(f,center);
    const w=innerWidth,h=innerHeight,ratio=Math.min(2,devicePixelRatio);
    const now=performance.now()/1000;
    if(!center)this.time+=Math.min(.06,now-this.last);
    this.last=now;
    this.camera.follow(f.hero,w,h,center,this.zoom);
    for(const canvas of [this.world,this.canvas]){
      const k=canvas===this.world?Math.min(ratio,this.lite?1:1.55,Math.sqrt((this.lite?790000:1760000)/(w*h))):ratio;
      if(canvas.width!==Math.round(w*k) || canvas.height!==Math.round(h*k)){
        canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
      }
    }
    const actors=this.actors.build(f,this.camera,this.time,w,h);
    this.renderer!.draw(this.camera,actors,w,h,this.lite);
    const c=this.labels;
    c.setTransform(ratio,0,0,ratio,0,0);
    c.clearRect(0,0,w,h);
    overlay(c,this.camera,f,this.renderer!.lights,this.time,w,h);
  }
}
