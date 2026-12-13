import type {Site,Light} from './architecture';
import {seed,tau,type V,type Mesh} from './mesh';

const ash=0x645e54, limestone=0x918773, oak=0x45352b, bronze=0x9f7543;

// Broken aqueduct. The central span fell, leaving the road open.
export function approach(site:Site,lights:Light[]){
  const rand=seed(3821);
  for(const d of [-1,1]){
    const m=site(450+d*199,848,d*.06);
    for(const x of [-53,53]){
      m.box(x,0,-2,39,51,13,ash,.83);
      for(let j=0;j<5;j++){
        m.box(x,0,11+j*13,26+(j%2)*2,37,12.5,j%2?ash:0x777264);
        m.box(x,19,11+j*13,6,7,13,limestone);
      }
      m.box(x,0,76,36,46,8,limestone);
    }
    const arc=(r:number,a:number,y:number):V=>[Math.cos(a)*r,y,84+Math.sin(a)*r];
    for(let j=0;j<13;j++){
      const a=j*Math.PI/13,b=a+.232,r=j===6?64:57;
      for(const y of [-18,18])m.face(arc(40,a,y),arc(r,a,y),arc(r,b,y),j%3?limestone:ash,arc(40,b,y));
      for(const k of [40,r])m.face(arc(k,a,-18),arc(k,b,-18),arc(k,b,18),ash,arc(k,a,18));
    }
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const w=12+j*6;
        m.box(side*(66-w/2),0,86+j*13,w,34,13,ash);
      }
    }
    for(let i=-3;i<=3;i++){
      m.box(i*22,0,140,21.7,41,14,ash);
      if(d*i>-2)m.box(i*22,14,154,22,10,9,limestone);
      if(i%2)for(let n=0;n<5;n++){
        const u=i*22+n*3;
        m.beam([u,21,154],[u+3,22,145-rand()*31],2,0x424e38,.45,3);
      }
    }
    for(let i=0;i<9;i++){
      const b=site(450+d*(91+rand()*37),835+rand()*49,rand()*tau);
      b.box(0,0,0,11+rand()*15,14,5+rand()*9,ash,.77);
    }
    // Coal baskets on the remains of the second span.
    const x=450+d*178,c=site(x,563);
    for(let i=0;i<5;i++)c.box(0,0,i*12,32-i,33-i,11.7,i%2?ash:limestone);
    c.drum(0,0,59,15,25,13,oak,10);
    c.drum(0,0,71,21,13,6,0x1fa7732,8);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      c.beam([15*Math.cos(a),15*Math.sin(a),61],[26*Math.cos(a),26*Math.sin(a),85],2,0x373331);
      c.drum(12*Math.cos(a),12*Math.sin(a),74,6,0,11+rand()*17,0x1ffae48,5);
    }
    lights.push([x,563,79]);
    // Lanterns, hanging guild signs and window screens face the square.
    const s=site(450+d*211,1416);
    s.box(0,0,46,62,5,6,oak);
    for(const u of [-21,21]){
      s.beam([u,0,24],[u,15,46],2.6,oak);
      s.beam([u,0,49],[u,18,49],2.6,oak);
      s.beam([u,16,49],[u,16,39],.9,bronze);
      s.drum(u,16,26,5,4,13,0x1ffc375,6);
      for(const h of [25,38])s.drum(u,16,h,6,6,2,oak,6);
      lights.push([s.x+u,s.y+16,33]);
    }
    s.box(0,4,18,28,4,27,bronze);
    s.box(0,7,20,25,3,23,0x253639);
    for(const q of [-1,1])s.beam([q*9,10,23],[-q*9,10,40],1.4,bronze);
    for(const u of [-29,29])s.box(u,1,6,6,7,65,oak);
  }
}

export function pine(m:Mesh,k:number,snow:boolean,rand:()=>number){
  m.beam([0,0,-3],[3*k,0,127*k],5*k,oak,.8,6);
  for(let i=0;i<32;i++){
    const a=i*2.4+rand()*.42,h=(26+i*3.08)*k,r=(38-i*.84)*k*(.74+rand()*.48);
    const pt=(u:number,v:number,z:number):V=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),h+z*k];
    const root=pt(0,0,12),tip=pt(r,0,-7),crest=pt(r*.45,0,6);
    const color=[0x20362f,0x304537,0x415140,0x536149][i>>3];
    for(const d of [-1,1]){
      const side=pt(r*.59,r*d*.46,-6);
      m.face(root,side,crest,color);
      m.face(crest,side,tip,snow?0xb8c4c4:color);
      m.face(side,pt(r*.78,r*d*.24,-4),pt(r*.85,r*d*.42,-12),color);
    }
  }
}
