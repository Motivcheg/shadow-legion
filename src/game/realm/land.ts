import { pier } from './port';
import { trails } from '../../domain/atlas';
import { seed,tau } from './mesh';
export const left=-1598, top=-1598, span=4096;

export function landscape(){
  const tile=document.createElement('canvas'),rand=seed(831);
  tile.width=tile.height=2048;
  const c=tile.getContext('2d')!;
  c.scale(tile.width/span,tile.height/span);c.translate(-left,-top);
  const fill=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  const path=(p:number[],width:number,stroke:string)=>{
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.lineWidth=width;c.strokeStyle=stroke;c.stroke();
  };
  const arc=(x:number,y:number,r:number,w:number,color:string)=>{
    c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=w;c.strokeStyle=color;c.stroke();
  };
  const gradient=c.createLinearGradient(0,-920,0,1680);
  ['#818785','#707b75','#666c5a','#63664f','#69684d','#656749','#64694a','#616549'].forEach((col,i)=>gradient.addColorStop(i/7,col));
  c.fillStyle=gradient;c.fillRect(left,top,span,span);
  for(const [x,y,r,tint] of [[-480,820,1080,'#354b3edd'],[1370,900,1060,'#76654668'],[-470,-280,660,'#38443589']] as const){
    const fade=c.createRadialGradient(x,y,0,x,y,r);
    fade.addColorStop(0,tint);fade.addColorStop(1,'#293a2900');
    c.fillStyle=fade;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<6500;i++){
    const x=left+rand()*span,y=top+rand()*span,r=10+rand()*86;
    const g=c.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,i%2?'#dfcd9922':'#252b2035');g.addColorStop(1,'#17273200');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  c.lineJoin='round';
  const road:number[]=[];
  for(let y=-980;y<2430;y+=18) road.push(450+Math.sin(y/105)*44*Math.min(1,Math.max(0,1300-y)/210),y);
  for(const p of [road,...trails,[-478,385,-478,-350]]){
    const stone=p[0]===-478;
    for(const [w,col] of [[152,'#917d5030'],[119,'#b4a07b40'],[105,'#917b5e66'],[91,stone?'#695776':'#bb9e7388']] as const) path(p,w,col);
    for(const d of [-22,22]) path(p.map((v,i)=>i%2?v:v+d),6,'#60493630');
  }
  for(let i=0;i<56000;i++){
    const x=left+rand()*span,y=top+rand()*span;
    fill(x,y,1+rand()*7,1+rand()*3,i%2?'#0c182d35':'#fff2bb33');
  }
  // Individually bevelled paving blocks, inlaid brass compass and roadside flagstones.
  function pave(x:number,y:number,w:number,h:number){
    const gray=Math.floor(rand()*21);
    fill(x,y,w,h,'#4e4c54');
    fill(x+1,y+1,w-1,h-1,'#c7bfad');
    fill(x+2,y+2,w-2,h-2,'rgb('+(123+gray)+','+(118+gray)+','+(116+gray)+')');
    fill(x+3,y+h-2,w-3,2,'#30334242');
    for(let j=0;j<5;j++)fill(x+rand()*w,y+rand()*h,2,1,'#1c1c2322');
  }
  for(let row=0;row<23;row++){
    const y=1256+row*16;
    const half=y<1340?4:y>1410 && y<1510?19:11;
    for(let i=-half;i<half;i++)pave(450+i*24+(row%2)*12,y,24,16);
  }
  for(let y=1050;y<1256;y+=16) for(let j=0;j<5;j++){
    if(rand()<(y-1040)/175)pave(390+j*23+Math.sin(y/105)*22,y,23,16);
  }
  function seal(x:number,y:number,r:number,trim:string){
    c.fillStyle='#283948ba';c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    for(const k of [1,.93,.73,.68,.36]) arc(x,y,r*k,2,trim);
    for(let i=0;i<48;i++){
      const a=i*tau/48;
      const at=(d:number,t=a)=>[x+Math.cos(t)*r*d,y+Math.sin(t)*r*d];
      path([...at(.8),...at(.9)],2,trim);
      if(i%6===0){
        c.beginPath();const p=at(.92);c.moveTo(p[0],p[1]);
        for(const [a1,b] of [[.28,-.38],[.13,0],[.28,.38]]){
          const q=at(a1,a+b);c.lineTo(q[0],q[1]);
        }
        c.fillStyle=i%12===0?trim:'#9d8e74';c.fill();
      }
    }
  }
  for(let row=0;row<20;row++)for(let i=-13;i<13;i++){
    const y=1599+row*16;
    if(y<1800 || Math.abs(i)<4)pave(450+i*24+row%2*10,y,24,16);
  }
  for(const side of [-1,1]){
    const track=[450+side*330,1450,450+side*620,1450,450+side*980,1450,450+side*1490,1450];
    for(const w of [158,134,113,88])path(track,w,'#a48c662e');
    for(const offset of [-24,24])path(track.map((v,i)=>i%2?v+offset:v),6,'#54443445');
    for(let i=0;i<11;i++)for(let j=-2;j<=2;j++)
      pave(450+side*(326+i*22),1450+j*19,22,18);
  }
  for(const d of [-1,1]){
    for(let j=-3;j<=3;j++)for(let i=13;i<37;i++){
      if(i>32 && rand()<(i-32)*.21)continue;
      pave(450+d*(i*23+Math.abs(j%2)*11)-11,1441+j*17,23,17);
    }
    for(const u of [463,638,765])for(let j=-5;j<=5;j++)
      if(Math.abs(j)>3)pave(450+d*u-16,1441+j*18,32,18);
  }
  for(let j=0;j<16;j++)for(let i=-3;i<3;i++)
    if(rand()>j/16)pave(450+i*22+j%2*10,1918+j*16,22,16);
  // Worn tracks fan out from the market into the eastbound toll road.
  for(const sign of [-1,1]){
    for(const offset of [-14,14]){
      path([450+sign*85,1450+offset,450+sign*234,1455+offset,450+sign*424,1450+offset,450+sign*741,1453+offset],4,'#463a3252');
    }
    for(let j=0;j<16;j++)pave(450+sign*(76+j*17),1590,17,9);
  }
  // Weather stains and contact shade along foundations.
  for(const d of [-1,1])for(const [u,y,r] of [[238,1375,106],[112,1300,83],[261,1559,91],[199,848,112],[178,563,67],[125,1860,87]]){
    const x=450+d*u,g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#151513cd');g.addColorStop(.5,'#24231e70');g.addColorStop(1,'#24231e00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  arc(450,1693,88,5,'#594e43');
  seal(450,1693,75,'#bfac80');
  seal(450,1395,57,'#c5a56e');
  seal(-480,-335,133,'#a5e8ae');
  pier(c);
  return tile;
}
