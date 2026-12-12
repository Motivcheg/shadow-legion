import { Mesh,tau,type V } from './mesh';
import { residents } from '../../domain/atlas';

const brass=0xe6b668,timber=0x5c3628,dark=0x322434,stone=0x8e8992,light=0xbeb4a3,slate=0x354865;
export type Light=V;
export type Site=(x:number,y:number,angle?:number,scale?:number)=>Mesh;

function pennant(m:Mesh,x:number,y:number,z:number,w:number,h:number,col:number){
  m.box(x,y,z-h,w,2,h,col);
  m.face([x-w/2,y,z-h],[x,y,z-h-w*.54],[x+w/2,y,z-h],col);
  for(const d of [-1,1]){
    m.box(x+d*(w/2-2),y+1,z-h,1.7,1,h,brass);
    m.beam([x,y+2,z-h*.74],[x+d*w*.32,y+2,z-h*.44],1.2,brass);
    m.beam([x,y+2,z-h*.17],[x+d*w*.32,y+2,z-h*.44],1.2,brass);
  }
  m.box(x,y,z,w+8,4,3,brass);
  m.box(x,y+2,z-h*.58,2,2,h*.28,brass);
}
export function tower(m:Mesh,cloth:number,roof=slate){
  m.drum(0,0,0,45,38,19,0x646270,10);
  m.drum(0,0,18,37,32,93,stone,10);
  for(let i=0;i<10;i++){
    const a=tau*i/10;
    const x=Math.sin(a),y=Math.cos(a);
    m.beam([x*37,y*37,9],[x*33,y*33,106],5,light,4,4);
    if(i%2===0)m.box(31*x,31*y,71,5,6,20,dark);
  }
  for(const z of [18,48,94,105])m.drum(0,0,z,38,39,4,light,10);
  m.drum(0,0,108,38,44,12,0x686578,10);
  m.drum(0,0,119,45,45,5,light,10);
  m.drum(0,0,124,32,32,24,timber);
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    m.box(30*Math.cos(a),30*Math.sin(a),128,6,6,15,0x1ffc46a);
    m.box(39*Math.cos(a),39*Math.sin(a),122,10,10,13,light);
  }
  for(let i=0;i<4;i++){
    const r=46-i*11;
    m.drum(0,0,147+i*18,r,r-14,21,i%2?roof:roof+0x101112,10);
    m.drum(0,0,146+i*18,r+1,r+1,2,i===0?brass:dark,10);
  }
  m.drum(0,0,217,5,0,24,brass);
  m.face([0,0,237],[0,0,222],[34,3,214],cloth,[26,2,228]);
  pennant(m,0,39,104,26,52,cloth);
}

function house(m:Mesh,roof:number){
  m.box(0,0,0,104,88,18,stone);
  m.box(0,0,18,98,84,86,0xd1ad84);
  for(const x of [-47,-23,23,47])m.box(x,0,12,6,89,92,timber);
  for(const z of [18,55,96])m.box(0,0,z,106,89,6,timber);
  for(const d of [-1,1]){
    m.beam([d*46,45,59],[d*24,45,92],3,timber);
    m.beam([d*49,43,59],[d*49,-43,94],3,timber);
    for(const z of [24,66]){
      m.box(d*34,44,z,15,3,22,dark);
      m.box(d*34,46,z+2,11,2,17,0x1ffbb55);
      m.box(d*34,47,z+2,2,2,18,timber);
      m.box(d*34,47,z+11,14,2,2,timber);
    }
    for(let i=0;i<7;i++){
      const y=d*i*8, z=158-i*9;
      const col=i%2?roof:roof+0x080908;
      m.face([-58,y,z],[58,y,z],[58,y+d*10,z-11],col,[-58,y+d*10,z-11]);
      m.box(0,y+d*10,z-14,117,3,4,dark);
      for(let j=0;j<10;j++){
        const x=-55+j*11+(i%2)*5;
        m.beam([x,y,z+1],[x,y+10*d,z-10],.58,dark,.58,3);
      }
      for(const x of [-54,54]) m.box(x,y,z-55,5,11,51,timber);
    }
  }
  m.box(0,0,156,124,7,5,brass);
  for(const d of [-1,1]){
    for(const j of [-1,1]){
      m.beam([d*58,0,157],[d*58,j*56,94],3,0x704836);
      m.beam([d*57,0,103],[d*57,j*28,130],2.3,0xc58a4d);
    }
    m.box(d*55,0,115,3,15,20,0x1ffc466);
    m.box(d*57,0,115,2,2,20,timber);
    m.box(d*57,0,124,2,16,2,timber);
  }
  m.box(-31,-22,118,15,15,53,stone);
  m.box(-31,-22,169,19,19,6,light);
  m.box(0,44,14,31,6,38,dark);
  for(let i=-2;i<=2;i++)m.box(i*5,48,16,4,3,33,0x915735);
  for(let i=0;i<3;i++)m.box(0,52+i*5,0,40,9,15-i*5,stone);
}
export function lamp(m:Mesh,lights:Light[],h=51){
  m.box(0,0,0,14,14,12,stone,.8);
  m.drum(0,0,10,3,2,h-10,timber,6);
  m.drum(0,0,h-4,4,9,6,brass,6);
  m.drum(0,0,h+2,7,4,11,0x1ffad37,6);
  m.drum(0,0,h+13,9,1,7,slate,6);
  lights.push(m.world([0,0,h+7]));
}
function market(m:Mesh,cloth:number,kind:number){
  for(const x of [-37,37]){
    m.box(x,0,0,3,4,49,timber);
    m.box(x,0,48,5,6,4,brass);
  }
  m.box(0,0,0,76,27,17,0x87512c);
  for(let i=0;i<9;i++){
    const x=i*8-32;
    m.box(x,0,16,7.6,32,3,0xba8455);
    const col=i%2?0xf9d9a1:cloth;
    m.face([x-4,-3,54],[x+4,-3,54],[x+4,17,43],col,[x-4,17,43]);
    m.face([x-4,-3,54],[x+4,-3,54],[x+4,-17,40],col,[x-4,-17,40]);
    m.box(x,17,37,8,2,7,col,.96);
    m.face([x-4,17,37],[x,17,33],[x+4,17,37],col);
    if(kind===1) m.drum(x,4,19,4,2,5,i%3?0xe84e27:0xfcc243,6);
  }
  for(const x of [-32,32]){
    m.box(x,14,0,4,4,18,0x482936);
    m.box(x,16,14,5,2,3,brass);
  }
  for(const z of [4,10])m.box(0,14,z,76,1,1,timber);
  if(kind===0){
    m.box(0,0,19,18,11,9,0x373445);
    m.box(0,0,28,30,11,5,stone);
    m.drum(26,0,19,7,4,10,0x1ff752c);
  }else if(kind>1)for(const x of [-20,9,23]){
    m.box(x,0,19,13,12,10,0x95512e);
    m.box(x,0,28,14,13,2,brass);
  }
}

export function buildLandmarks(site:Site,lights:Light[]){
  for(const d of [-1,1]){
    for(let i=0;i<5;i++){
      const m=site(450+d*(169+68*i),1305);
      m.box(0,0,0,68,31,66,stone);
      for(let j=0;j<4;j++)m.box(-25+17*j,0,68,10,30,12,light);
      for(let j=1;j<=5;j++)m.box(0,0,j*13,68,33,2,j===5?light:0x706d7b);
      m.box(0,14,0,11,14,70,0xaca59d,.82);
      if(i%2===0)pennant(m,0,22,64,18,35,0x87243d);
    }
    tower(site(450+d*112,1300,0,.92),0xa12542);
    for(const y of [1340,1520,1180])lamp(site(450+d*(y===1520?184:69),y),lights);
    for(const y of [1375,1559,1688]){
      house(site(450+d*(y===1559?261:238),y,d*Math.PI/2),y===1375?0x844239:slate);
    }
    for(let i=0;i<3;i++)house(site(450+d*(81+135*i),1710,Math.PI),i===1?0x703738:slate);
    for(const y of [850,560]){
      const x=450+235*d;
      const m=site(x,y);
      m.drum(0,0,0,53,40,23,0x523e40);
      m.drum(0,0,23,37,16,71,0x794437);
      m.drum(0,0,94,18,17,6,0xff8844);
      m.drum(0,0,100,14,22,30,0x353544);
      lights.push([x,y,97]);
    }
    tower(site(450+d*168,250,0,1.13),0x65218c,0x48254c);
    tower(site(450+d*122,30,0,.77),0x218ba2);
    for(let j=0;j<7;j++){
      const y=380+j*147;
      const m=site(1330+d*126,y);
      m.box(0,0,0,7,7,68,timber);
      m.box(0,0,63,61,7,7,timber);
      m.beam([-23,0,63],[0,0,33],3,timber);
      m.box(23,0,52,7,7,11,0x1ffac48);
      lights.push([m.x+23,y,58]);
    }
  }
  for(let side of [-1,1]){
    for(let i=0;i<5;i++){
      const m=site(450+side*(143+i*12),1370+i*10,i*.24);
      m.drum(0,0,0,9,10,9,timber);
      m.drum(0,0,9,10,9,10,0x9a6133);
      for(const z of [4,15])m.drum(0,0,z,10.2,10.2,1.8,0x393844);
      m.drum(0,0,19,9,7,1,0x754421);
    }
  }
  residents.forEach((p,i)=>market(site(p.x,p.y+79),[0xb23b28,0x118889,0x345698,0x793885][i],i));
  for(const [x,y] of [[450,-658],[-480,-335],[450,165]]){
    for(let i=0;i<10;i++){
      const a=i*tau/10;
      if(Math.abs(Math.cos(a))<.32)continue;
      const m=site(x+Math.cos(a)*168,y+Math.sin(a)*163);
      m.drum(0,0,0,14,10,15,stone);
      m.drum(0,0,15,10,7,51,slate);
      m.drum(0,0,66,11,0,29,y===-658?0x18deeff:y<0?0x1a5eb9d:0x1ff9955);
      lights.push([m.x,m.y,71]);
    }
  }
}
