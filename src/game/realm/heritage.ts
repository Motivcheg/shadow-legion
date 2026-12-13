import {brokenSpan,fishingBank,countryside,vistas} from '../../domain/continent';
import {elevation} from '../../domain/frontier';
import {Mesh,type V} from './mesh';

const rock=0x625f56,cap=0x978c76,wet=0x404a45,wood=0x594332,char=0x362f2a;
type Place=(x:number,y:number,a?:number)=>Mesh|undefined;

// Masonry is built to a common hydraulic grade, independent of the footings.
function aqueduct(put:Place){
  const top=elevation(3500,1450)+188;
  const feet=[414,589,939,1114,1310,1590,1770];
  for(const [i,y] of feet.entries()){
    const m=put(3500+(1450-y)*.55,y,Math.atan2(1,-.55));
    if(!m)continue;
    const h=top+(1450-y)*.018-m.z;
    const broken=i===1 || i===2;
    const height=broken?Math.max(45,h*.47):h-34;
    m.box(0,0,-32,61,64,68,wet,.85);
    m.box(0,0,32,43,45,height-32,rock,.77);
    for(let k=43;k<height;k+=26)m.box(0,0,k,44-(k-43)*.044,47-(k-43)*.044,3,0x474640);
    m.box(0,0,height,48,54,9,cap);
    if(broken){
      for(let k=0;k<6;k++){
        const x=44+15*Math.cos(k*1.28),y=-42+13*k;
        m.box(x,y,-23,19,18,32+k%3*6,k%2?rock:wet);
      }
      for(let k=0;k<4;k++)m.box((k%2-.5)*18,(Math.floor(k/2)-.5)*22,height+8,17,20,10+k*6,rock);
      continue;
    }
    if(i===0 || i===6){
      for(let j=0;j<4;j++)m.box(j*18-36,54+4*j,-18,15,24,29-j*3,rock);
    }
    if(![3,4,5].includes(i))continue;
    const len=(feet[i+1]-y)*Math.hypot(1,.55);
    const curve=(t:number):V=>[len*t,0,h-68+54*Math.sqrt(Math.max(0,1-(2*t-1)**2))-len*.015772*t];
    for(let k=0;k<16;k++){
      const a=curve(k/16),b=curve((k+1)/16);
      m.beam(a,b,14,k%3?rock:cap,14,6);
      for(const d of [-1,1])m.face([a[0],d*10,a[2]],[b[0],d*10,b[2]],[b[0],d*10,h-b[0]*.015772],rock,[a[0],d*10,h-a[0]*.015772]);
    }
    m.beam([0,0,h],[len,0,h-len*.015772],19,cap,19,4);
    for(const d of [-1,1])m.beam([0,d*15,h+9],[len,d*15,h+9-len*.015772],6,rock);
  }
}
function wreckage(put:Place){
  for(const d of [-1,1]){
    const m=put(brokenSpan+d*192,4400,d===1?Math.PI:0);
    if(!m)continue;
    m.box(0,0,-19,67,115,26,rock);
    for(const s of [-1,1]){
      m.box(0,s*49,4,26,19,53,wet);
      m.beam([0,s*31,7],[d===1?116:86,s*31,2],6,char);
      m.beam([74,s*30,4],[74,s*30,-26],7,char);
      m.beam([0,s*49,57],[36,s*49,33],4,wood);
    }
    for(let n=0;n<(d===1?7:5);n++)if(n!==3)
      m.box(13*n,0,9-n*.65,12,83,5,n===4?char:wood);
    m.beam([66,27,11],[102,8,-1],5,char);
    m.drum(-50,39,-4,18,12,7,0x302d29,7);
    for(let n=0;n<6;n++)m.box(-75+n*12,55+9*Math.sin(n),-6,10,9,10+n*3,char);
  }
}
function fishing(put:Place){
  const x=fishingBank,y=-37200;
  for(const [dx,dy,a] of [[119,-205,-.28],[288,-256,.23],[102,178,2.96],[370,145,3.36]]){
    const m=put(x+dx,y+dy,a);
    if(!m)continue;
    for(const i of [-1,1])for(const j of [-1,1])
      m.box(42*i,31*j,-32,8,8,55,wood);
    m.box(0,0,17,103,87,6,wood);
    m.box(0,-7,23,86,60,48,0x80694f);
    for(const d of [-1,1]){
      m.face([-55,d*44-7,67],[55,d*44-7,67],[55,-7,99],0x39494a,[-55,-7,99]);
      m.face([d*43,-37,70],[d*43,23,70],[d*43,-7,99],wood);
      m.box(d*25,24,38,13,3,16,0x1db9951);
    }
    m.box(0,24,23,18,4,36,char);
    for(let n=0;n<5;n++)m.box(0,46+6*n,12-5*n,31,7,5,wood);
  }
  for(const side of [-1,1]){
    const rack=put(x+96,y+side*92);
    if(!rack)continue;
    for(let n=0;n<3;n++){
      const dx=n*26;
      rack.drum(dx,0,-4,11,12,22,wood,8);
      for(const h of [3,14])rack.drum(dx,0,h,12,12,2,char,8);
    }
    rack.box(2,0,18,4,4,36,char);
    rack.drum(2,0,54,6,5,12,0x1dfa566,5);
  }
  const pier=put(x+63,y);
  if(pier){
    for(let i=0;i<22;i++){
      pier.box(30-i*11,0,9,10,57,4,i%3?wood:0x715d48);
      if(i%5===0)for(const s of [-1,1])pier.drum(30-i*11,s*26,-18,4,4,46,char,6);
    }
    for(const side of [-1,1]){
      const dy=side*63;
      pier.drum(-137,dy,0,39,55,15,wood,10,.38);
      pier.drum(-137,dy,15,46,46,1,char,10,.32);
      for(const dx of [-15,12])pier.box(-137+dx,dy,16,8,36,3,wood);
    }
  }
  const net=put(x+210,y+96);
  if(net){
    for(const d of [-1,1])net.box(55*d,0,-13,6,6,86,wood);
    for(let i=0;i<9;i++)net.beam([-55,0,62-i*5],[55,0,53-i*5],.85,0x97865e,1,3);
    for(let i=-5;i<=5;i++)net.beam([10*i,0,60-i],[10*i+4,1,17-i],.9,0x726856,1,3);
  }
}
function falls(put:Place){
  const m=put(7720,-1200);
  if(!m)return;
  for(const side of [-1,1])for(let n=0;n<5;n++){
    const x=side*(86+n*43),y=-104+42*Math.cos(n*1.6);
    const h=128+48*Math.cos(n*2.3+side);
    m.drum(x,y,-50,62,43,h+50,0x464b4c,7,.92);
    m.drum(x,y,h,44,32,18,0x656861,7,.92);
  }
  m.drum(0,-144,-34,108,90,157,wet,9,.79);
  for(let j=0;j<7;j++){
    const x=(j-3)*36;
    m.drum(x,-210+9*Math.cos(j),-20,42,26,160+18*Math.cos(3*j),0x515b5b,6);
  }
  m.drum(0,-149,122,67,65,3,0x45727a,10,.83);
  for(let i=-4;i<=4;i++){
    const x=i*12,h=125+1.2*Math.cos(i);
    const shade=[0x73979b,0x7caaae,0x86ada9,0x7aa2a9,0x719aa2][Math.abs(i)];
    m.beam([x,-83,h],[x*1.24,-4,5],1.8,0xc7d4ce,1,4);
    m.face([x,-165,h],[x+13,-165,h],[x+13,-82,h],shade,[x,-82,h]);
    m.face([x,-82,h],[x+13,-82,h],[x*1.27+16,-9,0],shade,[x*1.27,-9,0]);
    m.drum(x*1.18,-10,0,15,10,7+i%3,0xb3cbc3,7);
  }
}
function cemetery(put:Place){
  const p=vistas[4];
  for(let n=0;n<24;n++){
    const a=n*2.4,r=125+n*6,x=p.x+r*Math.cos(a),y=p.y+r*.85*Math.sin(a);
    const m=put(x,y,a);
    if(!m || countryside(x,y).road<72)continue;
    m.box(0,0,-13,25,43,16,wet);
    m.beam([0,-17,0],[n%4*4,-17,27+n%5*6],8,rock,7,4);
    if(n%3)m.box(3,-17,23,27,8,7,cap);
  }
  const m=put(p.x+162,p.y-280);
  if(!m)return;
  for(const d of [-1,1]){
    m.box(d*43,0,-25,29,30,137,rock,.76);
    m.beam([d*43,0,107],[0,0,155],14,cap,14,5);
  }
  m.box(0,0,-16,70,51,43,wet);
  for(let j=0;j<5;j++)m.drum(j*11-22,9,27,2,1,9+j%3*3,0x1ffac52,4);
}
// Keep encounter space wider than the actual building footprints.
export function footprint(x:number,y:number){
  return (y>310 && y<1880 && Math.abs(x-3500-(1450-y)*.55)<85)
    || (Math.abs(x-7720)<335 && Math.abs(y+1310)<225)
    || (Math.abs(x-brokenSpan)<360 && Math.abs(y-4400)<130)
    || (x>fishingBank-210 && x<fishingBank+475 && Math.abs(y+37200)<350)
    || (Math.abs(x-vistas[4].x)<345 && Math.abs(y-vistas[4].y)<350);
}
export function heritage(mesh:Mesh,contains:(x:number,y:number)=>boolean,x0:number,y0:number){
  const put:Place=(x,y,a=0)=>contains(x,y)?mesh.place(x,y,a,1,elevation(x,y)):undefined;
  const local=(i:number)=>Math.abs(vistas[i].x-x0)<1250 && Math.abs(vistas[i].y-y0)<1650;
  if(local(0))aqueduct(put);
  if(local(1))falls(put);
  if(local(2))wreckage(put);
  if(local(3))fishing(put);
  if(local(4))cemetery(put);
}
