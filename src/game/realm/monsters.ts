import type {Mesh,V} from './mesh';

// Local +Y points towards the target. Feet follow alternating stance phases.
export function monster(m:Mesh,form:string,t:number,phase:number,walk:number,windup:number,flash:boolean){
  const bone=0xddca9f,iron=0x383c46,gold=0xbb8448,fire=0x1ff5829;
  const hit=flash?0x1fff5dc:0;
  const pulse=Math.sin(t*2.7),lift=windup*9+pulse;
  const signs=[-1,1];
  if(form==='spider'||form==='scorpion'){
    const spider=form==='spider',shell=hit||(spider?0x403347:0x874329),rim=spider?0x925270:0xc87833;
    const venom=spider?0x1cd5187:0x1aff04a;
    const z=15+pulse+windup*4;
    m.beam([0,-23,z+6],[0,2,z],spider?14:9,shell,12,10);
    m.beam([0,2,z],[0,17,z],12,shell,8,9);
    for(let i=0;i<5;i++){
      const r=spider?14-i:10;
      m.drum(0,-22+i*6,z+3,r,r*.65,7-i*.7,i%2?rim:shell,8,.42);
    }
    for(const d of signs){
      for(let j=0;j<4;j++){
        const step=walk*Math.sin(phase+d*1.57+j*Math.PI);
        const y=j*9-16,x=39-Math.abs(j-1.5)*5;
        const knee:V=[d*x*.71,y*1.7,z+12+lift*.5];
        const toe:V=[d*(x+6),y*2.1+step*7,Math.max(0,step)*8];
        m.beam([d*7,y,z],knee,4,shell,2.7);
        m.beam(knee,toe,3,rim,.3);
        m.drum(knee[0],knee[1],knee[2]-2,3.8,2,5,shell,5);
      }
      for(let i=0;i<3;i++)m.drum(d*(2+i*2.4),17-i,z+2,1.7,1.4,2.4,venom,6);
      m.beam([d*5,16,z],[d*3,22,z-9],2.7,bone,0);
      if(!spider){
        const claw:V=[d*(23-windup*9),26,z+lift];
        m.beam([d*9,8,z],claw,4,shell,6);
        for(const s of signs)m.beam([claw[0]+s*4,24,claw[2]],[claw[0]+s*2,40,claw[2]+2],4,rim,.5);
      }
    }
    if(!spider){
      let prev:V=[0,-20,z];
      for(let i=1;i<=8;i++){
        const a=i*.47,next:V=[4*Math.sin(t+i*.3),-20-19*Math.sin(a)+windup*i*2,z+20*(1-Math.cos(a))];
        m.beam(prev,next,5.6-i*.22,i%2?shell:rim,4.2-i*.23,7);prev=next;
      }
      m.beam(prev,[0,16+windup*12,z+11],4,venom,0);
    }
    return;
  }
  if(form==='dragon'){
    const scale=hit||0x662935,wing=0x943d32,back=0x392937;
    m.beam([0,-22,19],[0,10,26],10,scale,14,9);
    let tail:V=[0,-21,19];
    for(let i=1;i<=7;i++){
      const next:V=[i*3*Math.sin(t*1.6+i*.31),-21-9*i,18-1.6*i];
      m.beam(tail,next,9-i,scale,8-i);
      m.beam(next,[next[0],next[1]-4,next[2]+13-i],2.4,bone,0);tail=next;
    }
    m.beam([0,8,25],[0,18,42+lift],12,scale,6);
    m.beam([0,18,42+lift],[0,34,41+lift],8,back,5);
    m.beam([0,21,38+lift],[0,34,36+lift-windup*4],5,scale,4);
    m.beam([0,26,39+lift],[0,35,39+lift-windup*3],3,fire,2);
    for(const d of signs){
      m.beam([d*5,16,46+lift],[d*10,3,56+lift],3,bone,0);
      m.beam([d*6,23,44+lift],[d*5,28,44+lift],1.7,fire,1);
      for(const end of signs){
        const s=Math.sin(phase+d*end*1.57)*walk;
        const knee:V=[d*16,end*16-3,13],foot:V=[d*16,end*16+6+s*6,3+Math.max(0,s)*7];
        m.beam([d*7,end*13,23],knee,6,scale,4);
        m.beam(knee,foot,4,back,3);
        for(const u of [-2,2])m.beam(foot,[foot[0]+u,foot[1]+6,foot[2]-2],1.6,bone,0);
      }
      const root:V=[d*8,0,29],wrist:V=[d*36,9,47+lift],edge:V=[d*12,-21,22];
      let prev=edge;
      for(let i=0;i<5;i++){
        const tip:V=[d*(26+i*10),-44+i*8,25+4*i+lift+Math.sin(t*2+i*.45)*6];
        m.face(wrist,prev,tip,i%2?wing:scale);
        m.beam(wrist,tip,1.7,back,.45);prev=tip;
      }
      m.face(root,edge,wrist,scale);
      m.beam(root,wrist,4,back,2);m.beam(wrist,[d*40,16,55+lift],2,bone,0);
    }
    return;
  }
  const horse=form==='centaur',stone=form==='golem',skin=hit||(stone?0x64666a:horse?0x78462e:0x927057);
  const z=(horse?26:21)+pulse;
  if(horse){
    m.beam([0,-22,z-4],[0,9,z-2],10,skin,9,9);
    m.beam([0,-26,z],[0,-32,7],4,iron,1);
  }
  const y=horse?8:0;
  m.drum(0,y,z-4,9,stone?17:13,20,skin,8,.73);
  m.drum(0,y,z-3,11,11,4,iron,8,.8);
  m.drum(0,y+1,z+15,7,8,11,skin,8);
  m.drum(0,y+1,z+25,8,4,4,horse?iron:skin,8);
  if(!horse&&!stone)m.beam([0,8,z+22],[0,10,z+22],3.7,bone,3.1,10);
  if(!horse&&!stone)m.beam([0,10,z+22],[0,11,z+22],1.7,fire,1.4);
  for(const d of signs){
    if(horse||stone)m.beam([3*d,y+7,z+22],[3*d,y+10,z+22],1.4,stone?0x164efff:fire);
    for(const end of horse?signs:[1]){
      const stride=Math.sin(phase+end*d*1.57)*walk;
      const a=horse?end*14-6:0,r=horse?3:6;
      const foot:V=[d*7,a+stride*7,Math.max(0,stride)*6];
      m.beam([d*6,a,z],foot,r,skin,r*.76,6);
      m.box(foot[0],foot[1]+1,foot[2],r*2,2*r+2,5,iron);
    }
    const fist:V=[d*(stone?21:17),y+9,z-6+lift*2];
    m.beam([d*10,y,z+13],fist,stone?8:5,skin,stone?6:3);
    m.drum(d*14,y,z+9,stone?10:6,stone?7:4,10,stone?0x484755:iron,6);
    m.drum(fist[0],fist[1],fist[2]-2,stone?9:4,stone?8:4,9,skin,6);
    if(stone){
      m.beam([0,12,z+4],[d*10,10,z+13],1.3,0x151dfee);
      m.beam([d*14,0,z+17],[d*20,0,z+29],4,0x537d94,0);
    }else if(d===1){
      m.beam(fist,[17,y+18,z+26+lift],2,0x49332b);
      m.beam([17,y+16,z+22+lift],[17,y+22,z+39+lift],horse?3:6,horse?gold:iron,horse?0:8);
    }
  }
}
