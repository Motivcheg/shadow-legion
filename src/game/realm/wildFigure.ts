import type { Mesh,V } from './mesh';
import { echo } from '../../domain/threat';

export function wildFigure(m:Mesh,kind:number,col:number,t:number,stride:number,walk:number,attack:number){
  if(echo(kind)){
    const z=34+Math.sin(t*3)*6;
    m.drum(0,0,z-17,0,10,19,col,7);
    m.drum(0,0,z+2,10,0,13,col,7);
    for(let i=0;i<6;i++){
      const a=i*1.047+t*2;
      const x=Math.cos(a)*16,y=Math.sin(a)*16;
      m.beam([x,y,z+6],[x*1.2,y*1.2,z-17+6*Math.sin(a)],2.3,col,.1);
    }
    m.drum(0,9,z-2,4,0,9,0x1defff4,4);
    return;
  }
  const hide=kind===29?0x4a3531:0x393532;
  const z=25+Math.abs(Math.sin(stride))*walk*2;
  m.beam([0,-14,z-2],[0,13,z+2],8,col,12,8);
  m.beam([0,-12,z],[Math.sin(t*3)*8,-36,z-10],5,hide,2);
  m.beam([0,8,z+1],[0,23,z+9],12,hide,7,7);
  const nose=32+attack*8;
  m.beam([0,21,z+9],[0,nose,z+5-attack*6],9,col,5,7);
  m.box(0,nose,z+5-attack*6,7,6,3,0x181818);
  for(const d of [-1,1]){
    m.beam([5*d,21,z+12],[8*d,18,z+23],3,hide,0,4);
    m.box(d*6,26,z+9-attack*2,2,3,2,kind===29?0x1ff5629:0x1ffad52);
    for(const j of [-1,1]){
      const phase=stride+(d*j<0?Math.PI:0);
      const hip:V=[7*d,13*j,z-3];
      const knee:V=[8*d,j*10+walk*4*Math.sin(phase),11];
      const paw:V=[8*d,j*13+1+walk*10*Math.sin(phase),2+walk*Math.max(0,6*Math.cos(phase))];
      m.beam(hip,knee,5,col,3);
      m.beam(knee,paw,3,hide,2);
      m.box(paw[0],paw[1]+2,paw[2]-2,5,7,4,hide);
    }
    if(kind===29 || kind===20)for(let k=0;k<6;k++){
      m.beam([d*7,k*4-10,z+4],[d*11,k*4-16,z+15+k],2.7,kind===29?0x1ed733a:0xc2b7a3,0);
    }
  }
}
