import { outer,sites,centre,river,bridge,camp,cellSize,wreck,coaches } from '../../domain/continent';
import { elevation,gate,regions,terrain } from '../../domain/frontier';
import { wardens } from '../../domain/threat';
import { Mesh,seed,tau,type V } from './mesh';

export const section=480;
const stone=0x57595a;
function outpost(i:number,put:(x:number,y:number)=>Mesh|undefined){
  const wood=i===12?0x342824:0x684933;
  if(i===13){
    // Leave the southern approach and the entire combat floor clear.
    for(let n=0;n<17;n++){
      const a=n*.255-.47,m=put(305*Math.cos(a),-350-295*Math.sin(a));
      if(!m)continue;
      const h=85+95*Math.sin(n*1.7)**2;
      m.drum(0,0,-28,71,39,h,0x44434a,7);
      m.drum(0,0,h-28,39,7,43,0x5d6066,7);
      for(let j=0;j<3;j++){
        m.drum(35-j*24,34,h-58,13,9,65-j*12,0x447e90,5);
        m.drum(35-j*24,34,h+7-j*12,9,0,23,0x180ecec,5);
      }
    }
    const arch=put(0,-95);
    if(arch){
      for(const d of [-1,1]){
        arch.box(d*81,0,-14,14,18,104,wood);
        arch.beam([d*81,0,50],[d*44,0,90],7,wood);
      }
      arch.box(0,0,86,202,22,12,wood);
    }
    return;
  }
  for(const d of [-1,1])for(let n=0;n<5;n++){
    const m=put(d*(285+48*Math.cos(n*4)),153-n*166);
    if(!m)continue;
    const burnt=i===12;
    m.box(0,0,-17,112,86,32,stone);
    m.box(-37,-24,8,18,20,74+n*7,0x534443);
    if(!burnt){
      m.box(0,0,14,106,81,48,0xb7aa8c);
      m.box(0,42,14,21,5,39,wood);
      for(const side of [-1,1]){
        m.box(34*side,42,30,17,4,19,0x1ffbd60);
        m.face([-64,side*52,55],[64,side*52,55],[64,0,99],0x384551,[-64,0,99]);
        m.face([side*53,-41,61],[side*53,41,61],[side*53,0,99],wood);
      }
    }else{
      for(let k=0;k<6;k++)m.drum(k*13-32,17*Math.sin(k),15,7,0,8+k%3*6,0x1e45520,5);
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const x=side*52,y=end*41;
      m.box(x,y,10,7,7,52,wood);
      m.beam([x,y,61],[x,burnt?y*.48:0,burnt?72:99],4,wood);
    }
  }
  const tower=put(0,-640);
  if(!tower)return;
  tower.drum(0,0,-22,65,41,125,stone,8);
  for(const x of [-32,32])for(const y of [-27,27])tower.box(x,y,95,10,10,81,wood);
  tower.drum(0,0,172,67,0,87,i===12?wood:0x3e5261,8);
  if(i===12){
    tower.drum(0,0,120,31,14,47,0xad7637,10);
    tower.drum(0,0,111,8,6,15,0x1ff8822,6);
  }else for(let k=0;k<4;k++){
    const a=k*tau/4+.37;
    tower.beam([0,47,137],[106*Math.cos(a),47,137+106*Math.sin(a)],5,0xd3c49e,15,4);
  }
}
function fir(m:Mesh,r:()=>number,snow:boolean){
  const h=82+r()*72;
  m.drum(0,0,-6,5,1.3,h,0x42382d,5);
  for(let i=0;i<6;i++){
    const z=(.2+i*.122)*h,w=(.23-.031*i)*h;
    m.drum(0,0,z,w,1,h*.34,[0x192f2c,0x233d34,0x324636][i%3],6,.84,i*.4);
    if(snow)m.drum(0,0,z+8,w*.89,1,h*.31,0xbecacc,6,.86,i*.4);
    for(let j=0;j<4;j++){
      const a=j*1.57+i*2.7;
      m.face([0,0,z+h*.22],[w*Math.cos(a+.45),w*Math.sin(a+.45),z+2],
        [1.35*w*Math.cos(a),1.35*w*Math.sin(a),z-10*r()],i%2?0x25372d:0x344c3e);
    }
  }
}
function snag(m:Mesh,r:()=>number){
  const trunk=0x463a32;
  let p:V=[0,0,-6];
  for(let i=0;i<5;i++){
    const joint:V=[p[0]+r()*12-5,p[1]+r()*10-4,p[2]+19];
    m.beam(p,joint,8-i*1.3,trunk,6-i*1.2);
    if(i>0){
      const a=i*2.27+r(),dx=Math.cos(a),dy=Math.sin(a);
      const bend:V=[joint[0]+22*dx,joint[1]+22*dy,joint[2]+13];
      m.beam(joint,bend,4-i*.5,trunk,1.6);
      m.beam(bend,[bend[0]+dx*10,bend[1]+dy*8,bend[2]+32*r()],1.7,trunk,.2);
      m.beam(bend,[bend[0]+dx*22,bend[1]+dy*21,bend[2]+10],1.3,trunk,.1);
    }
    p=joint;
  }
}
function dolmen(m:Mesh){
  for(const d of [-1,1]){
    m.box(d*25,0,-6,14,20,69,stone,.83);
    m.box(d*25,0,53,18,24,7,0x827d72);
    m.box(d*25,0,59,15,20,10,stone);
    m.beam([d*25,0,68],[0,0,91],10,stone,10,4);
    m.beam([d*25,0,73],[0,0,96],4,0xb4a583,4,4);
  }
  m.drum(0,0,89,6,0,22,0x887960,5);
}
export function ridgeTile(x0:number,y0:number){
  const floor=new Mesh(),plants=new Mesh();
  const r=seed(412999+Math.abs(x0*137+y0*991));
  const continental=outer(x0,y0) || outer(x0+section,y0+section);
  const size=24;
  function vertex(x:number,y:number){
    const t=terrain(x,y);
    const water=outer(x,y) && t.edge<0;
    const cliff=water?0:Math.max(0,Math.min(1,-t.edge/130));
    const z=elevation(x,y)+cliff*(100+45*Math.cos(x*.023+y*.014)+17*Math.sin(x*11+y*7));
    const ground=regions[t.zone];
    const road=t.edge<0?0:Math.max(0,Math.min(1,(69-t.road+r()*17)/40));
    const crossing=continental && Math.abs(y-centre)<=83 && Math.abs(x-river(y))<195;
    const color=t.edge<0?(water?0x315e70:0x48494a):crossing?0x887567:ground.land;
    const k=(.86+r()*.19)*(1-.24*cliff);
    const channel=(shift:number)=>Math.floor(k*((color>>shift&255)*(1-road)+(0xa08c6b>>shift&255)*road))/255;
    return {p:[x,y,z] as V,c:[channel(16),channel(8),channel(0)] as V};
  }
  // Shared border positions on a fixed grid keep adjacent hill meshes watertight.
  const row=(y:number)=>Array.from({length:section/size+1},(_,i)=>vertex(x0+i*size,y));
  let prev=row(y0);
  for(let y=y0+size;y<=y0+section;y+=size){
    const points=row(y);
    for(let i=1;i<points.length;i++){
      const a=prev[i-1],b=prev[i],c=points[i],d=points[i-1];
      const light=Math.max(.56,Math.min(1.25,1+(b.p[2]-a.p[2]-(d.p[2]-a.p[2]))*.013));
      for(const v of [a,b,c,a,c,d])floor.data.push(...v.p,v.c[0]*light,v.c[1]*light,v.c[2]*light);
    }
    prev=points;
  }
  for(let i=0;i<164;i++){
    // One canopy per lattice cell, including across chunk seams.
    const x=x0+(i<30?(i%5+.5)*96+(r()-.5)*14:r()*section);
    const y=y0+(i<30?(Math.floor(i/5)+.5)*80+(r()-.5)*10:r()*section),t=terrain(x,y);
    const z=elevation(x,y);
    if(i<30 && sites.some((p,j)=>j>=12 && Math.abs(x-p.x)<405 && y>p.y-770 && y<p.y+240))continue;
    if(y<=gate.y && !outer(x,y))continue;
    if((outer(x,y) && (t.edge<0 || (Math.abs(y-centre)<100 && Math.abs(x-bridge)<230))) || t.edge< -63 || t.road<44 || (t.edge<0 && i>=48))continue;
    const m=plants.place(x,y,r()*tau,.7+r()*.29,z);
    if(i<30 && t.road>105 && t.edge>35 && outer(x,y)){
      const a=.5+.5*Math.sin(x*.0014+y*.0009)*Math.cos(y*.0018);
      if(t.zone===5 && i%4===0){
        for(let j=0;j<7;j++){
          const u=j*6-18;
          m.beam([u,0,-3],[u+4,0,16+6*a],1.2,0xbb9651,.8,4);
          m.drum(u+4,0,15+6*a,2,1,7,0xdec17c,4);
        }
        continue;
      }
      if((t.zone===0 || t.zone===5) && a>.64 && i%3===0){
        m.drum(0,0,-6,5,3,46,0x51412e,6);
        for(let j=0;j<3;j++){
          const u=j*12-12;
          m.beam([0,0,22],[u,0,40],3,0x57432f,2);
          m.drum(u,0,28,9,19,17,0x344c31,7);
          m.drum(u,0,45,19,5,14+r()*13,j===1?0x687537:0x516331,7);
        }
        continue;
      }
    }
    if(t.edge<6){
      const a=21+r()*46;
      m.drum(0,0,-15,a,a*.55,a*1.4,0x555459,6,.68);
      m.drum(a*.42,0,-12,a*.76,a*.23,a*1.15,0x6a6561,5);
    }else if(i<30 && t.road>105 && t.edge>35){
      if([1,6].includes(t.zone) || (t.zone===8 && r()<.5))fir(m,r,t.zone===8);
      else if([2,7,10].includes(t.zone)){
        if(i%6===0)snag(m,r);
        else if(i%4===0)fir(m,r,false);
        else m.drum(0,0,-4,9,13,12,t.zone===7?0x65534a:0x455640,6,.83);
      }
      else if(t.zone===3 && r()<.65){
        m.box(0,0,-6,14,7,39,stone,.81);
        m.box(0,0,23,26,8,7,stone);
      }else if([9,4].includes(t.zone) && i<7)dolmen(m);
      else if(t.zone!==5 && i<13){
        m.drum(0,0,-7,18,10,15+r()*19,0x685f53,5,.67);
        if(t.zone===0 && i%5===0)fir(m,r,false);
      }
    }else{
      const col=regions[t.zone].accent;
      for(let j=0;j<4;j++){
        const d=r()*17-9;
        m.face([d,0,-2],[d+2.6,1,-2],[d+3+r()*4,3,4+r()*(t.zone===5?22:10)],col);
      }
    }
  }
  const contains=(x:number,y:number)=>x>=x0 && x<x0+section && y>=y0 && y<y0+section;
  for(const [i,p] of regions.entries()){
    if(contains(p.x,p.y)){
      const m=plants.place(p.x,p.y,0,1,elevation(p.x,p.y));
      for(let j=0;j<3;j++)m.drum(0,0,j*4-4,38-j*8,36-j*8,5,stone,9);
      m.drum(0,0,8,14,9,65,0x454549,5);
      m.drum(0,0,73,9,0,24,0x817462,5);
      for(const s of [-1,1]){
        m.beam([0,12,24],[s*7,12,40],1.3,0x18bede3);
        m.beam([s*7,12,40],[0,12,56],1.3,0x18bede3);
      }
    }
    if(!wardens.some(w=>w.zone===i))continue;
    for(let j=0;j<10;j++){
      const a=j*tau/10,x=p.x+255*Math.cos(a),y=p.y+435+255*Math.sin(a);
      if(contains(x,y))dolmen(plants.place(x,y,a+1.57,1.15,elevation(x,y)));
    }
  }
  if(continental){
    const place=(x:number,y:number)=>plants.place(x,y,0,1,elevation(x,y));
    for(let a=Math.floor(x0/cellSize);a<=Math.floor((x0+section)/cellSize);a++)
      for(let b=Math.floor(y0/cellSize);b<=Math.floor((y0+section)/cellSize);b++){
        const c=camp(a,b);
        if(!c || !contains(c.x,c.y))continue;
        const m=place(c.x,c.y);
        for(let i=0;i<8;i++)m.drum(15*Math.cos(i*tau/8),15*Math.sin(i*tau/8),-3,6,4,8,stone,5);
        m.drum(0,0,2,11,0,25,0x1e8732d,6);
        m.drum(0,0,3,7,0,17,0x1ffca56,5);
        if(c.champion){
          m.beam([43,0,-12],[43,0,102],3,0x50342b);
          m.face([43,0,100],[43,0,59],[82,0,82],0x932e23);
        }
        const style=(c.seed>>>5)%4;
        if(style===1){
          dolmen(m.place(c.x,c.y-65,0,1,elevation(c.x,c.y-65)));
          continue;
        }
        if(style===2){
          for(let k=0;k<4;k++){
            m.box(-46+k*27,-74,-14,25,24,28,0x645d51);
            if(k!==2)m.box(-46+k*27,-74,14,24,23,21,0x756e63);
          }
          m.box(-44,-74,35,20,19,44,0x645d51);
          continue;
        }
        if(style===3){
          for(const d of [-1,1]){
            m.box(d*41,-49,-10,28,27,32,0x774f32);
            m.box(d*41,-49,17,30,29,4,0x996c49);
            m.drum(d*29,-83,-10,12,15,37,0x635042,8);
          }
          continue;
        }
        m.face([-44,-30,-12],[0,-30,42],[0,-91,42],0x785736,[-44,-91,-12]);
        m.face([0,-30,42],[44,-30,-12],[44,-91,-12],0x5d4935,[0,-91,42]);
      }
    for(let i=-8;i<=8;i++)for(const side of [-1,1]){
      const x=bridge+i*24,y=centre+side*80;
      if(!contains(x,y))continue;
      const m=place(x,y);
      m.box(0,0,-6,25,11,25,stone);
      if(i%4===0){
        m.box(0,0,16,15,15,24,0x776a57);
        m.drum(0,0,40,6,2,13,0x1ffa641,6);
      }
    }
    for(const stop of [wreck,...coaches]){
      const x=stop.x,y=stop.y-78;
      if(!contains(x,y))continue;
      const m=place(x,y),broken=stop===wreck;
      m.box(0,0,13,72,37,6,0x684832);
      for(const d of [-1,1]){
        m.box(0,17*d,22,72,4,10,0x906540);
        for(const k of [-1,1]){
          const cx=k*25,cy=d*22;
          if(broken && k===1 && d===1)continue;
          for(let j=0;j<10;j++){
            const angle=tau*j/10;
            m.beam([cx+15*Math.cos(angle),cy,14+15*Math.sin(angle)],
              [cx+15*Math.cos(angle+tau/10),cy,14+15*Math.sin(angle+tau/10)],2,0x372924);
            if(j%2===0)m.beam([cx,cy,14],[cx+15*Math.cos(angle),cy,14+15*Math.sin(angle)],1,0x966742);
          }
        }
      }
      if(broken){
        for(let j=0;j<4;j++)m.box(32+j*19,28-j*11,-5,15,14,18,0x995831);
      }else{
        m.box(0,0,30,67,34,26,0xc0ad8a,.78);
        m.box(-60,0,-12,6,6,98,0x483020);
        m.box(-60,0,66,50,6,15,0x254655);
      }
    }
    sites.forEach((s,i)=>{
      const {x,y}=s;
      if(contains(x,y)){
        const m=place(x,y);
        m.drum(0,0,-3,25,19,10,stone,8);
        m.drum(0,0,7,12,7,50,0x343c40,6);
        m.drum(0,0,57,9,0,21,0x179e0cb,5);
      }
      if(i>=12 && Math.abs(x-x0)<950 && Math.abs(y-y0)<1300)
        outpost(i,(a,b)=>contains(x+a,y+b)?place(x+a,y+b):undefined);
      if(![0,2,3,4,7,10].includes(i))return;
      for(const side of [-1,1])for(let j=-2;j<=2;j++){
        const a=x+j*120,b=y+side*(135+Math.abs(j)*17);
        if(!contains(a,b))continue;
        const m=place(a,b);
        if(i===2 && j===0 && side===-1){
          m.drum(0,0,-12,42,26,125,0x97866e,10);
          m.drum(0,0,113,35,0,46,0x514339,10);
          for(let k=0;k<4;k++){
            const angle=k*tau/4+.48;
            m.beam([0,44,86],[72*Math.cos(angle),44,86+72*Math.sin(angle)],3,0xcbbb98,10,4);
          }
        }else if(j===0 || i===3){
          m.drum(0,0,-15,37,32,104,stone,8);
          m.drum(0,0,89,41,2,62,0x364351,8);
          m.beam([0,0,147],[0,0,181],2,0x634533);
          m.face([0,0,180],[0,0,163],[31,0,170],0x923624);
        }else{
          m.box(0,0,-16,75,60,78,0x95816a);
          m.drum(0,0,62,60,12,48,0x603e34,4,.85,.78);
          for(const d of [-19,19])m.box(d,-side*31,27,11,3,17,0x1d28d41);
        }
      }
    });
  }
  return {floor,plants};
}

export function flatHills(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){

  for(let b=Math.floor(y/section)*section;b<y+h;b+=section){
    for(let a=Math.floor(x/section)*section;a<x+w;a+=section){
      if(b<gate.y && b>=-960 && a>=-960 && a<1920)continue;
      const key=a+100000*b;
      let tile=tiles.get(key);
      if(!tile){
        tile=document.createElement('canvas');tile.width=tile.height=section;
        const g=tile.getContext('2d')!;
        for(let v=0;v<section;v+=10)for(let u=0;u<section;u+=10){
          const t=terrain(a+u,b+v);
          g.fillStyle=t.edge<0?(outer(a,b)?'#315e70':'#222532'):t.road<51?'#978461':'#'+regions[t.zone].land.toString(16);
          g.fillRect(u,v,10,10);
        }
        if(tiles.size>=32)tiles.delete(tiles.keys().next().value!);
        tiles.set(key,tile);
      }
      c.drawImage(tile,a,b);
    }
  }
}
const tiles=new Map<number,HTMLCanvasElement>();
