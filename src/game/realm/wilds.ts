import { seed,tau } from './mesh';
import type { Site } from './architecture';

export function wilds(site:Site){
  const rand=seed(4979),pick=(list:number[])=>list[Math.floor(rand()*list.length)];
  for(let y=-1050;y<1850;y+=96)for(let x=-900;x<1890;x+=96){
    const a=x+rand()*18,b=y+rand()*18;
    const cave=a<-240 && a>-730 && b<255 && b>-540;
    const mine=a>900 && b>=255;
    const snow=b<0 && !cave;
    const outer=a< -720 || a>1620 || b< -820 || b>1610 || (b<255 && (a<0 || a>900) && !cave);
    const town=Math.abs(a-450)<846 && b>1240 && b<1730;
    if(Math.abs(b-1450)<110 || a>1620 || a< -720 || b< -960)continue;
    if((b>1600 && Math.abs(a-450)<433) || town || (a>1015 && b<255)) continue;
    const road=Math.abs(a-450-44*Math.sin(b/105))<96 || b>290 && (Math.abs(b-385)<70 || Math.abs(b-1450)<76 || Math.abs(Math.abs(a-450)-895)<70);
    const dist=Math.min(Math.hypot(a-450,b+658),Math.hypot(a-450,b-165),Math.hypot(a+480,b+335));
    if(road || dist<171 || rand()>(outer?.38:.32)) continue;
    const m=site(a,b,rand()*tau,.71+rand()*.36);
    const rock=mine || cave || rand()<.19;
    if(rock){
      const size=outer?32:25;
      for(let j=0;j<3;j++){
        const color=mine?pick([0x756455,0x72675b,0x65594c]):snow?0x72829c:0x565467;
        const r=size*(.35+rand()*.7),h=r*(.8+rand());
        m.drum(j*r*.52,0,-2,r,r*.44,h,color,5,.82);
        if(mine || snow || cave)m.drum(j*r*.52,0,h-2,r*.46,0,h*.45,mine?0x88745e:snow?0xf9fcff:0x9a8fdb,5);
      }
    }else{
      const k=outer?1.32:.88;
      m.drum(0,0,0,6*k,3*k,62*k,0x593a2c,5);
      if(!snow && rand()<.29){
        const gold=rand()<.48;
        for(let i=0;i<4;i++){
          const dx=Math.cos(i*2)*22,dy=Math.sin(i*2)*22,h=k*(48+i*10);
          m.beam([0,0,28*k],[dx,dy,h],3,0x603829,1);
          m.drum(dx,dy,h-14,10,26,19,gold?0xa35025:0x365735,6);
          m.drum(dx,dy,h+5,26,5,21,gold?0xef9732:0x83a341,6);
        }
      }else{
        for(let i=0;i<4;i++){
          const r=(34-i*6)*k,z=(22+i*21)*k;
          m.drum(0,0,z,r,1,45*k,[0x123934,0x185042,0x337350,0x518664][i],7);
          if(snow)m.drum(0,0,z+8,r*.88,0,42*k,0xe5f5ff,7);
        }
      }
    }
  }
  for(let i=0;i<6100;i++){
    const x=rand()*2340-720,y=rand()*2420-820;
    if(Math.abs(y-1450)<72 || Math.abs(y-385)<65 || Math.abs(x-450-44*Math.sin(y/105))<66 ||
      Math.abs(Math.abs(x-450)-895)<63 && y>300 || y>1260 && Math.abs(x-450)<815)continue;
    if((x>1015 && y<255) || (x<0 && y<255)) continue;
    const m=site(x,y,rand()*tau);
    if(y<360 || x>900 || rand()<.16){
      m.drum(0,0,0,rand()*5+2,1,rand()*6+2,y<0?0xc0e1ec:0x8c7971,4);
    }else{
      const col=pick([0x63833c,0x9fa953,0x476634,0xb1b759]);
      for(let j=-1;j<2;j++)m.face([j*2,0,0],[j*2+2,0,0],[j*4+1,2,4+rand()*8],col);
      if(rand()<.24)m.drum(0,0,6,2,1,3,pick([0xffdf7c,0xebd2ff,0xd78de5]),4);
    }
  }
}
