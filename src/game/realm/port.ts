import { arena, beacons, chargeRadius, chargeTime, coast, landing, pierX } from '../../domain/harbor';
import type { Field,Point } from '../../domain/field';
import type { Site,Light } from './architecture';
import { seed,tau,type Mesh,type V } from './mesh';

export function pier(c:CanvasRenderingContext2D){
  const rand=seed(510);
  const wood=['#986346','#9c745a','#8e624c','#ab7853','#836055'];
  c.save();
  c.fillStyle='#135866';c.fillRect(1020,-1160,990,1415);
  c.fillStyle='#312838';c.fillRect(1092,-793,536,1048);
  for(let i=0;i<65;i++){
    const y=coast.top+i*16;
    for(let x=coast.left;x<coast.right;){
      const size=Math.min(coast.right-x,65+Math.round(rand()*86));
      c.fillStyle=wood[Math.floor(rand()*wood.length)];c.fillRect(x,y,size-1,15);
      c.fillStyle='#f8b77688';c.fillRect(x,y,size-1,1);
      c.fillStyle='#382e34';c.fillRect(x+2,y+5,2,2);
      for(let j=0;j<4;j++)c.fillRect(x+rand()*size,y+3+rand()*10,rand()*12,1);
      x+=size;
    }
  }
  for(const x of [1120,1283,1437,1600]){
    c.fillStyle='#36323a';c.fillRect(x-5,-785,10,1040);
    c.fillStyle='#e3b067';c.fillRect(x-1,-785,2,1040);
  }
  for(const p of [...beacons,arena]){
    const r='mode' in p?chargeRadius:207;
    c.save();c.translate(p.x,p.y);
    c.fillStyle='#173944c9';c.beginPath();c.arc(0,0,r,0,tau);c.fill();
    c.strokeStyle='#edc286';c.lineWidth=2;
    for(const k of [.78,.86,.96,1]){c.beginPath();c.arc(0,0,r*k,0,tau);c.stroke();}
    for(let j=0;j<24;j++){
      c.rotate(tau/24);
      c.fillStyle=j%3===0?'#99ece9':'#f7cb92';
      c.beginPath();c.moveTo(-.05*r,-.8*r);c.lineTo(0,-r*(j%3===0?.37:.69));c.lineTo(.05*r,-.8*r);c.fill();
      c.fillRect(-2,-.95*r,4,.07*r);
    }
    c.restore();
  }
  c.restore();
}

function dhow(m:Mesh,sail:number){
  const ring=(w:number,l:number,z:number):V[]=>[[0,-l,z+9],[w,-l*.52,z],[w,l*.6,z], [0,l,z+14],[-w,l*.6,z],[-w,-l*.52,z]];
  m.loft(ring(17,63,-4),ring(32,87,20),0x642e1c);
  m.loft(ring(32,87,20),ring(32,88,23),0xe2a752);
  m.loft(ring(29,82,23),ring(29,82,24),0x8e5732);
  m.drum(0,0,14,4,2,137,0x542717);
  for(const d of [-1,1]){
    m.beam([0,0,142],[0,d*81,34],.84,0x39263a);
    m.beam([0,0,128],[d*30,14,24],.8,0x543a36);
  }
  for(const z of [54,98,134])m.beam([-47,0,z],[47,0,z],2.2,0x5e341f);
  for(let j=0;j<2;j++){
    const point=(i:number,u:number):V=>[i*11,Math.sin(Math.PI*u)*13+4,(j?134:97)-u*(j?33:39)+u*(i*i-16)*.45];
    for(let i=-4;i<4;i++)for(let row=0;row<5;row++){
      const a=row/5,b=a+.2;
      m.face(point(i,a),point(i+1,a),point(i+1,b),i%3===0?sail:0xffe6bc,point(i,b));
    }
  }
  m.face([0,0,151],[0,0,137],[36,-8,140],sail);
}
export function waterfront(site:Site,lights:Light[]){
  const brass=0xecaf59,iron=0x26374d;
  for(const d of [-1,1]){
    for(let j=0;j<14;j++){
      const x=pierX+d*264,y=240-j*78;
      const m=site(x,y);
      m.drum(0,0,-1,8,7,30,0x553532);
      m.drum(0,0,23,8,8,4,brass);
      if(j<13){
        m.beam([0,0,20],[0,-39,12],1.7,0xb38754);
        m.beam([0,-39,12],[0,-78,20],1.7,0xb38754);
      }
      if(j%3===0){
        m.drum(0,0,30,6,6,11,0x1ffaa49);m.drum(0,0,41,9,1,7,iron);
        lights.push([x,y,36]);
      }
    }
    for(const y of [125,-290,-635])dhow(site(pierX+d*360,y,.27*d,1.3),d<0?0x139792:0xd43b36);
    const m=site(pierX+d*183,-786);
    for(let i=0;i<5;i++)m.drum(0,0,i*33,42-i*4,38-i*4,33,i%2?0xa03238:0xede7cd,12);
    m.drum(0,0,164,34,32,8,iron,12);
    m.drum(0,0,172,19,19,32,0x1fff076);
    for(let i=0;i<8;i++)m.drum(Math.sin(i*tau/8)*21,Math.cos(i*tau/8)*21,172,2,2,32,iron);
    m.drum(0,0,204,32,0,31,0xb63430,12);
    lights.push([m.x,m.y,186]);
  }
  for(const b of beacons){
    const m=site(b.x,b.y-69);
    m.drum(0,0,0,26,21,10,iron);
    for(let i=0;i<3;i++){
      m.drum(0,0,10+i*20,18-i*2,16-i*2,19,i===1?iron:0xf9dfac);
      m.drum(0,0,29+i*20,18-i*2,18-i*2,2,brass);
    }
    m.drum(0,0,70,19,21,5,iron);
    m.drum(0,0,75,12,12,20,b.mode==='calm'?0x141fffa:0x1ff7f36);
    m.drum(0,0,95,21,0,20,iron);
    m.drum(0,0,110,4,1,19,brass);
  }
  for(const side of [-1,1]){
    const m=site(pierX+side*113,215);
    for(let i=0;i<3;i++){
      const x=i===2?14:i*28,h=i===2?28:0;
      m.box(x,0,h,26,26,27,0xa0633e);
      for(const d of [-1,1]){
        m.box(x+10*d,0,h,3,28,28,0x513630);
        m.beam([x-11*d,14,h+2],[x+11*d,14,h+25],1.55,0xebbf7d);
      }
    }
  }
}

type Project=(p:Point,z?:number)=>Point;
export function markings(c:CanvasRenderingContext2D,f:Field,project:Project,
  label:(s:string,x:number,y:number,color:string)=>void){
  const drawPort=f.hero.x>=770 && f.hero.y<=1010;
  if(!drawPort && !f.mobs.some(m=>m.surge && m.hp>0))return;
  function circle(p:Point,r:number){
    for(let i=0;i<=32;i++){
      const a=i*tau/32,q=project({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
      if(!i)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y);
    }
    c.closePath();
  }
  c.save();
  if(drawPort){
    const dock=project(landing);
    label('Причал · Карта',dock.x,dock.y+26,'#ffe7a2');
    for(const b of beacons){
      const active=f.beacon===b;
      if(f.beacon && !active)continue;
      const p=project(b);
      c.beginPath();circle(b,chargeRadius);
      c.fillStyle=b.color+'32';c.fill();c.strokeStyle=b.color;c.lineWidth=2;c.stroke();
      if(f.charging===b){
        c.beginPath();circle(b,chargeRadius*f.charge/chargeTime);
        c.fillStyle=b.color+'99';c.fill();
      }
      const near=Math.hypot(f.hero.x-b.x,f.hero.y-b.y)<chargeRadius+20;
      label((active?'✓ ':'')+b.name+' ×'+b.pearls,p.x,p.y+(near?48:-17),b.color);
      if(active && !f.clearedPort){
        const q=project({x:b.x,y:b.y-69},85);
        const g=c.createRadialGradient(q.x,q.y,0,q.x,q.y,52);
        g.addColorStop(0,b.color);g.addColorStop(1,b.color+'00');
        c.fillStyle=g;c.fillRect(q.x-52,q.y-52,104,104);
      }
    }
    if(!f.beacon){
      const p=project(arena);
      label('Зажги маяк на юге ↓',p.x,p.y,'#fff6bd');
    }
  }
  for(const m of f.mobs){
    const strike=m.surge;
    if(!strike || !m.hp)continue;
    for(const k of [1,Math.max(0,1-m.warning/strike.delay)]){
      c.beginPath();
      for(const p of strike.centers)circle(p,k*strike.radius);
      c.fillStyle=k===1?'#bd35473d':'#fb794955';c.fill();
      c.lineWidth=1.5;c.strokeStyle=k===1?'#ffc18ab0':'#ffeeb1';c.stroke();
    }
    const q=project(m.aim);
    label(m.warning.toFixed(1),q.x,q.y+(m.group?.form?41:17),'#fff');
  }
  c.restore();
}
