import { Mesh,tau,type V } from './mesh';
import { guilds,residents } from '../../domain/atlas';

const brass=0xb09563,timber=0x49322a,dark=0x2d2627,stone=0x696866,light=0x968d7d,slate=0x35404b;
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
    const r=47-i*11;
    m.drum(0,0,147+i*17,r,r-12,19,i%2?roof:roof+0x060608,10);
    m.drum(0,0,146+i*17,r+1,r+1,2,i===0?brass:dark,10);
  }
  for(let i=0;i<10;i++){
    const a=tau*i/10;
    m.beam([Math.cos(a)*47,Math.sin(a)*47,148],[0,0,217],1.2,0x29303a,.65,3);
  }
  m.drum(0,0,213,3,1,29,brass);
  m.face([0,0,237],[0,0,222],[34,3,214],cloth,[26,2,228]);
  pennant(m,0,39,104,26,52,cloth);
}

export function house(m:Mesh,roof:number){
  m.box(0,0,0,104,88,18,stone);
  m.box(0,0,18,98,84,86,0x9e8e75);
  for(const x of [-47,-23,23,47])m.box(x,0,12,6,89,92,timber);
  for(const z of [18,55,96])m.box(0,0,z,106,89,6,timber);
  for(const d of [-1,1]){
    m.beam([d*46,45,59],[d*24,45,92],3,timber);
    m.beam([d*49,43,59],[d*49,-43,94],3,timber);
    for(const z of [24,66]){
      m.box(d*34,44,z,15,3,22,dark);
      m.box(d*34,46,z+2,11,2,17,0x1e8ab63);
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
    const col=i%2?0xb0a18a:cloth;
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

function boroughs(site:Site,lights:Light[]){
  for(const {x,y,kind} of guilds){
    const m=site(x,y,y>1450?Math.PI:0);
    if(kind==='chapel'){
      m.box(0,0,0,106,86,93,stone);
      m.box(0,0,92,119,92,64,0x34474a,.32);
      for(const d of [-1,1]){
        m.drum(d*43,32,0,17,15,125,light,8);
        m.drum(d*43,32,124,22,1,73,slate,8);
        m.drum(d*43,32,196,3,0,16,brass);
        for(let i=0;i<3;i++){
          const u=d*(4+8*i);
          m.box(u,44,55,5,3,34-i*6,0x1e6b767);
        }
      }
      m.box(0,45,0,33,5,44,timber);
      for(let j=0;j<9;j++){
        const a=j*Math.PI/8;
        m.beam([21*Math.cos(a),48,40+21*Math.sin(a)],[27*Math.cos(a),48,40+27*Math.sin(a)],4,light);
      }
    }else if(kind==='mill'){
      m.drum(0,0,0,44,29,109,0x978770,12);
      m.drum(0,0,108,39,2,42,slate,12);
      m.beam([0,0,84],[0,54,84],6,timber);
      for(let i=0;i<4;i++){
        const a=.58+i*tau/4,u=Math.cos(a),v=Math.sin(a);
        const at=(r:number,w:number):V=>[r*u-w*v,51,84+r*v+w*u];
        m.beam(at(0,0),at(79,0),2,timber);
        m.face(at(17,0),at(77,0),at(77,17),0xc7b697,at(17,9));
        for(let j=22;j<78;j+=11)m.beam(at(j,0),at(j,7+j*.14),1,timber);
      }
    }else if(kind==='garden'){
      m.drum(0,0,0,40,37,14,light,12);
      m.drum(0,0,14,34,34,2,0x497578,12);
      m.drum(0,0,15,9,4,37,stone);
      m.drum(0,0,48,6,21,9,brass,10);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        m.beam([19*Math.cos(a),19*Math.sin(a),56],[26*Math.cos(a),26*Math.sin(a),16],1.3,0x96b8ad);
      }
    }else if(kind==='yard'){
      for(const d of [-1,1]){
        m.box(42*d,0,0,7,70,60,timber);
        m.box(0,d*31,54,102,7,7,timber);
      }
      m.box(0,0,61,116,85,31,0x614a37,.42);
      for(let i=0;i<5;i++)m.beam([-47,-20+10*i,7],[47,-20+10*i,7],6,0x85623d);
    }else{
      house(m,kind==='inn'?0x703f34:0x364447);
      if(kind==='inn'){
        m.beam([32,43,63],[32,72,63],2,timber);
        m.box(32,64,36,5,21,24,brass);
        m.box(32,64,39,6,17,18,0x53312a);
      }else pennant(m,0,48,99,26,41,0x30514e);
    }
    lamp(site(x-59,y>1450?1513:1387),lights,47);
  }
  // Guild clock and bronze bell suspended between the north watchtowers.
  const m=site(450,1290);
  m.box(0,0,108,192,32,9,timber);
  m.box(0,0,117,194,38,4,brass);
  for(const d of [-1,1]){
    m.beam([d*82,13,59],[d*41,13,110],5,timber);
    m.beam([d*83,14,75],[d*20,14,111],3,brass);
    pennant(m,d*51,19,113,19,29,0x6b2638);
    m.box(d*20,0,119,5,29,40,light);
  }
  m.drum(0,0,125,15,8,18,brass,12);
  m.drum(0,0,124,16,16,4,brass,12);
  m.drum(0,0,142,5,3,18,timber);
  m.box(0,0,157,60,48,45,slate,.1);
  m.drum(0,0,201,4,0,23,brass);
  m.beam([0,17,110],[0,23,110],19,brass,19,16);
  m.beam([0,23,110],[0,24,110],16,dark,16,16);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    m.beam([12*Math.cos(a),25,110+12*Math.sin(a)],[15*Math.cos(a),25,110+15*Math.sin(a)],1,brass);
  }
  m.beam([0,26,110],[8,26,114],1.4,light);
  m.beam([0,26,110],[-5,26,121],1,light);
}

export function buildLandmarks(site:Site,lights:Light[]){
  boroughs(site,lights);
  const hoist=site(1345,894);
  for(const d of [-1,1]){
    hoist.beam([d*39,0,0],[d*28,0,75],4,timber);
    hoist.beam([d*35,0,38],[0,0,73],3,timber);
    hoist.box(d*38,0,0,17,16,12,stone);
  }
  hoist.box(0,0,73,86,9,7,timber);
  hoist.beam([0,0,72],[0,0,32],1,brass);
  hoist.drum(0,0,19,11,14,15,dark,8);
  hoist.drum(0,0,34,11,3,6,0xdd9745,6);
  for(const d of [-1,1]){
    // Open porticos behind the old battlements.
    for(let i=0;i<8;i++){
      const m=site(450+d*(160+38*i),1302);
      m.box(0,-11,0,39,9,64,stone);
      m.box(0,0,62,39,49,6,light);
      m.box(0,0,68,39,54,21,i%2?slate:0x404957,.76);
      m.box(0,0,88,39,13,4,brass);
      m.box(d*17,16,0,9,12,64,light);
      m.box(d*17,16,0,13,15,11,stone);
      for(const sign of [-1,1])m.beam([sign*16,16,41],[0,16,61],3,light);
      if(i%3===0)pennant(m,0,24,62,15,32,0x642739);
      else m.box(0,-5,20,11,2,25,0x1e9a955);
    }
    tower(site(450+d*112,1300,0,.92),0x792e39);
    // The same stone plinths and amber beacons continue along the toll road.
    const post=site(450+d*376,1450);
    for(const y of [1366,1539]){
      const tree=site(450+d*326,y);
      tree.drum(0,0,-2,20,23,16,stone,8);
      tree.drum(0,0,14,18,17,2,0x4c4135,8);
      tree.beam([0,0,14],[d*4,0,68],5,timber,3);
      for(let n=0;n<4;n++){
        const a=n*1.57+.43,x=17*Math.cos(a),b=17*Math.sin(a),z=57+n*5;
        tree.beam([0,0,38],[x,b,z],3,timber,2);
        tree.drum(x,b,z,12,18,15,0x364337,7);
        tree.drum(x,b,z+15,18,6,13,n%2?0x56603a:0x47583d,7);
      }
    }
    for(const side of [-1,1]){
      post.box(0,side*74,0,26,24,49,stone);
      post.box(0,side*74,49,31,29,6,light);
      post.drum(0,side*74,55,8,6,16,0x1e8ab63,6);
      post.drum(0,side*74,71,12,0,13,slate,6);
    }
    for(const y of [1340,1520,1180])lamp(site(450+d*(y===1520?184:69),y),lights);
    // Foundry and bonded warehouse occupy the old market footprints.
    for(const y of [1375,1559,1680]){
      const m=site(450+d*(y===1559?261:238),y,d*Math.PI/2,y===1375?.86:.94);
      if(y===1559){
        m.box(0,0,0,105,94,19,stone);
        m.box(0,0,18,98,86,61,0x827563);
        for(const j of [-44,-22,22,44])m.box(j,0,18,6,92,62,timber);
        m.box(0,0,78,117,106,36,slate,.48);
        m.box(0,45,19,36,6,42,dark);
        if(d<0){
          m.box(-19,-18,75,25,25,81,stone,.81);
          m.box(-19,-18,149,26,26,9,dark);
          m.drum(0,49,25,14,7,21,0x1f28942,7);
          for(const k of [-1,1])m.box(k*16,48,16,7,9,47,stone);
        }else{
          m.beam([0,0,106],[0,76,92],4,timber);
          m.beam([0,68,95],[0,68,55],1,dark);
          m.box(0,68,35,24,24,20,0x76593b);
          for(const k of [-8,8])m.box(k,68,35,2,26,22,dark);
        }
      }else house(m,y===1375?0x604638:slate);
    }
    tower(site(450+d*125,1860,0,.91),0x642839);
    for(let i=0;i<3;i++){
      const m=site(450+d*(185+i*59),1860);
      m.box(0,0,0,62,34,77,stone);
      for(let j=0;j<4;j++)m.box(-23+j*16,0,76,11,34,13,light);
      for(let z=9;z<76;z+=12)m.box(0,0,z,62,35,1,dark);
    }
    for(const y of [1620,1760,1910])lamp(site(450+d*79,y),lights,64);
    for(const y of [1630,1734,1838]){
      const m=site(450+d*364,y,Math.PI/2);
      m.box(0,0,0,108,58,87,stone);
      for(const x of [-38,-12,12,38]){
        m.box(x,0,0,6,70,102,light,.68);
        m.box(x+9,-d*30,40,4,4,27,dark);
      }
      m.box(0,0,84,108,67,9,light);
      m.box(0,0,93,108,65,41,slate,.2);
    }
    for(const y of [1720,1772]){
      const m=site(450+d*144,y);
      m.drum(0,0,0,15,12,9,stone);
      m.drum(0,0,8,9,7,48,light);
      m.drum(0,0,55,12,13,7,stone);
      m.drum(0,0,62,9,1,29,slate);
      pennant(m,0,9,54,18,26,0x6e2831);
    }
    for(const y of [850,560]){
      const x=450+235*d;
      const m=site(x,y);
      m.drum(0,0,0,53,40,23,0x523e40);
      m.drum(0,0,23,37,16,71,0x794437);
      m.drum(0,0,94,18,17,6,0xff8844);
      m.drum(0,0,100,14,22,30,0x353544);
      lights.push([x,y,97]);
    }
    tower(site(2910+d*158,-2410,0,.86),0x61354c,0x443848);
    tower(site(-3890+d*175,-5350,0,.73),0x355f6b);
    for(let j=0;j<6;j++){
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
    for(let i=0;i<2;i++){
      const m=site(450+side*(143+i*12),1370+i*10,i*.24);
      m.drum(0,0,0,9,10,9,timber);
      m.drum(0,0,9,10,9,10,0x9a6133);
      for(const z of [4,15])m.drum(0,0,z,10.2,10.2,1.8,0x393844);
      m.drum(0,0,19,9,7,1,0x754421);
    }
  }
  residents.forEach((p,i)=>market(site(p.x,p.y+79),[0x753a34,0x3e554b,0x424957,0x574154][i],i));
  for(const [x,y] of [[-3890,-5220],[-480,-335],[2910,-2250]]){
    for(let i=0;i<10;i++){
      const a=i*tau/10;
      if(Math.abs(Math.cos(a))<.32)continue;
      const m=site(x+Math.cos(a)*168,y+Math.sin(a)*163);
      m.drum(0,0,0,14,10,15,stone);
      m.drum(0,0,15,10,7,51,slate);
      m.drum(0,0,66,11,0,29,y===-5220?0x18deeff:y===-335?0x1a5eb9d:0x1ff9955);
      lights.push([m.x,m.y,71]);
    }
  }
}
