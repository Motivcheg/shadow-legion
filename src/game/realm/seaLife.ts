import type { Mesh,V } from './mesh';

const brass=0xe7ac4c,blue=0x143750,glow=0x15dfbf4;
export function seaLife(m:Mesh,kind:number,t:number,cloth:number,stride:number,attack:number){
  const pulse=Math.sin(t*3);
  if(kind===14){
    const z=11+Math.abs(Math.sin(stride))*2;
    m.drum(0,0,z-5,17,22,9,0x762832,8,.78);
    m.drum(0,0,z+4,23,14,9,cloth,8,.78);
    m.drum(0,0,z+13,14,7,5,0xea8b45,8,.78);
    for(const d of [-1,1]){
      for(let j=0;j<3;j++){
        const dy=j*9-12;
        const bend=Math.sin(stride+j)*d;
        const knee:V=[d*(25+3*bend),dy,10+3*j];
        m.beam([d*13,dy*.65,z],knee,3.8,cloth,2.4);
        m.beam(knee,[d*(32+3*bend),dy+bend*3,2],2.7,0x933337,.5);
      }
      const claw:V=[d*(23-attack*13),20+attack*9,13+pulse+attack*8];
      m.beam([d*12,7,z],claw,4,0xa03b35);
      m.drum(...claw,10,7,9,cloth,6);
      for(const s of [-1,1])m.beam([claw[0]+s*6,claw[1],claw[2]+3],[claw[0]+s*3,claw[1]+13,claw[2]+6],4,0xffc482,.4);
      m.beam([d*7,8,z+5],[d*7,14,z+14],2.2,0x592f3a);
      m.drum(d*7,14,z+13,3,2,4,0x1ffda52);
    }
    return;
  }
  if(kind===15){
    const z=10+pulse*3;
    m.beam([10*pulse,-18,3],[0,-4,z+7],3,blue,9);
    m.drum(0,0,z+4,11,6,16,cloth);
    m.drum(0,0,z+19,7,10,11,0x79c4cf);
    m.drum(0,0,z+29,9,6,12,cloth);
    for(const d of [-1,1]){
      m.beam([d*6,0,z+32],[d*17,-7,z+47],5,cloth,0);
      m.box(d*3,7,z+33,4,2,2,glow);
      const hand:V=[d*(19-attack*10),13,z+17+attack*21];
      m.beam([d*7,0,z+27],hand,3.5,0x66c7c2,2);
      m.drum(...hand,4,0,9,glow,5);
      for(let i=0;i<4;i++){
        m.face([d*6,-4,z+29],[d*(18+i*3),-14,z+39-i*10+pulse*5],[d*5,-3,z+13],i%2?0xa9d2fa:cloth);
      }
    }
    return;
  }
  // The head steers the body while the tail and fins follow a travelling wave.
  const z=29+pulse*3+attack*6;
  let last:V=[0,5,z];
  for(let i=1;i<=8;i++){
    const next:V=[Math.sin(t*3-i*.64)*i*1.65,-9*i,z+Math.cos(i*.8-t*3)*i*.82];
    const radius=18-i*2;
    m.beam(last,next,radius+2,i%3?cloth:blue,radius,9);
    m.beam(next,[next[0],next[1]-9,next[2]+radius+10],radius*.36,i%2?brass:glow,.1);
    last=next;
  }
  m.drum(0,15,z-12,13,16,12,0x317389,8,1.3);
  m.drum(0,13,z,18,11,13,cloth,8,1.3);
  m.box(0,28,z-5,18,16,6,blue,.64);
  for(const d of [-1,1]){
    m.beam(last,[last[0]+d*19,-90,last[2]+9],4,glow,.1);
    m.beam([d*8,21,z+6],[d*16,6,z+12],2,brass);
    m.beam([d*16,6,z+12],[d*20,-8,z+24],3,brass,.2);
    m.box(d*8,26,z+2,6,5,3,0x1ffe284);
    for(let i=0;i<3;i++)m.drum(d*7,26+i*4,z-10,0,1.6,6,0xfff0cc,5);
    const tip:V=[d*64,-24,z+Math.sin(t*3-.83)*14+attack*14];
    const elbow:V=[d*32,7,z+8+pulse*7];
    const root:V=[d*12,10,z];
    const aft:V=[d*8,-37,z-2];
    m.face(root,elbow,tip,cloth,aft);
    m.face(aft,tip,[d*35,-29,z-7],blue);
    m.beam(root,elbow,3.5,brass,2.5);
    m.beam(elbow,tip,2.5,glow,.5);
    for(let j=0;j<3;j++)m.beam([d*14,4-j*7,z+3],[d*(48-j*6),-15-j*6,tip[2]-2],1.2,glow,.25);
    m.beam([d*9,26,z-4],[d*24,42,z-15+pulse*6],1,brass,.15);
  }
  m.drum(0,13,z+11,5,0,12,glow,5);
}
