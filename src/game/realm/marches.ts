import {farms,hollows,mixLand,ramp,riverWidth} from '../../domain/landscape';
import {sites,river,countryside} from '../../domain/continent';
import {elevation} from '../../domain/frontier';
import {house} from './architecture';
import {Mesh,tau} from './mesh';

const limestone=0x736f66, iron=0x393c40, oak=0x503a2f;
export function soil(x:number,y:number,z:number,cover:number){
  // Climate and ground moisture cross political borders.
  const u=x-river(y),bank=Math.abs(u)-riverWidth(y);
  const lat=y+cover*3200;
  let col=mixLand(0x767550,0x445945,ramp((cover+.15)*1.42));
  col=mixLand(col,0x394f46,ramp((-x-11000)/21000)*ramp((27000-Math.abs(lat))/9000));
  col=mixLand(col,0x927e54,ramp((x-24000)/21000)*ramp((23000-Math.abs(lat))/7000));
  col=mixLand(col,0x635846,ramp((-lat-16000)/11000));
  col=mixLand(col,0x68696b,ramp((z-125)/140));
  col=mixLand(col,0xa4adae,ramp((-lat-32000+z*18)/12500));
  col=mixLand(col,0x604742,ramp((-x-15500)/12500)*ramp((lat-18000)/10500));
  col=mixLand(col,0x4c6559,ramp((lat-25000)/13000)*ramp((x+4500)/28500));
  col=mixLand(col,0x80806c,ramp((lat-39000)/9000)*ramp(-x/18000));
  if(x>1800 && x<5500 && y>400 && y<2100){
    const fields=ramp((x-1800)/500)*ramp((5500-x)/900)*ramp((y-400)/350)*ramp((2100-y)/350);
    col=mixLand(col,mixLand(0x786848,0x938052,ramp(.5+.5*Math.sin(x/32+y/210))),fields);
  }
  for(const i of [12,13,14]){
    const s=sites[i],dx=x-s.x,dy=y-s.y;
    if(Math.abs(dx)<1950 && Math.abs(dy)<1950)
      col=mixLand(col,[0x5c4640,0x666866,0x948259][i-12],ramp(1-(dx*dx+dy*dy)/3600000));
  }
  return mixLand(col,0x596653,ramp(1-bank/380));
}

function ancient(m:Mesh){
  m.drum(0,0,-18,37,16,130,oak,8);
  for(let k=0;k<7;k++){
    const a=tau*k/7,x=Math.cos(a),y=Math.sin(a),h=118+42*Math.sin(k*4);
    m.beam([0,0,61],[69*x,69*y,h],12,oak,5);
    m.beam([0,0,30],[77*x,77*y,-13],14,oak,3);
    m.drum(65*x,65*y,h-15,48,61,32,0x273c36,7);
    m.drum(65*x,65*y,h+17,61,15,36,0x3f5441,7);
    m.beam([53*x,53*y,h],[53*x,53*y,h-42],1,iron);
    m.drum(53*x,53*y,h-50,4,3,10,0x1e09d55,5);
  }
}
function ruin(m:Mesh,ice:boolean){
  m.drum(0,0,-25,65,47,151,limestone,10);
  m.drum(0,0,121,53,54,12,iron,10);
  for(let k=0;k<10;k++){
    const a=k*tau/10,x=Math.cos(a),y=Math.sin(a);
    const h=ice?90:24+47*(1+x);
    m.beam([44*x,44*y,124],[39*x,39*y,124+h],12,limestone,9,5);
    m.beam([60*x,60*y,-24],[45*x,45*y,96],9,iron,6,4);
  }
  if(ice)m.drum(0,0,211,58,0,92,0x576371,10);
  m.drum(0,0,132,19,2,60,ice?0x187b7c1:0x1d88142,6);
}
export function lair(m:Mesh,zone:number){
  if(zone===1){
    ancient(m);
    for(const d of [-1,1]){
      const knot=(i:number,r:number):[number,number,number]=>[d*(55+48*r*Math.cos(i*tau/8)),29,58+43*r*Math.sin(i*tau/8)];
      for(let j=0;j<8;j++){
        m.beam(knot(j,0),knot(j,1),.7,0xb5b7a9,.4,3);
        for(const r of [.35,.58,.82])m.beam(knot(j,r),knot(j+1,r),.5,0xa9aea8,.5,3);
      }
    }
  }else if(zone===3){
    for(const d of [-1,1]){
      m.drum(68*d,0,-24,36,26,118,limestone,7);
      m.drum(68*d,0,94,32,28,12,iron,7);
      m.drum(68*d,0,106,21,0,39,0x1ffa153,6);
    }
    m.box(0,0,63,140,38,19,limestone);
    m.beam([0,18,74],[0,26,74],14,iron,14,9);
    m.beam([0,26,74],[0,27,74],8,0x1ff9745,8,9);
  }else if(zone===5){
    for(const d of [-1,1]){
      for(let i=0;i<6;i++)m.beam([d*(42+i*16),0,-20],[d*(42+i*16),0,44+10*Math.sin(i)],8,oak,3);
      m.box(d*79,4,22,93,9,8,oak);
      m.box(d*39,0,-14,6,6,123,oak);
      m.face([d*39,0,105],[d*39,0,52],[d*93,7,79],0x246258);
    }
  }else if(zone===7){
    for(let i=-4;i<=4;i++){
      const h=65+37*Math.sin(i*4);
      m.beam([i*23,0,-18],[i*29,0,h],24,0x663c33,12,6);
      m.beam([i*29,0,h],[i*31,0,h+25],12,0xc67332,0,6);
    }
  }
  else if(zone===4){
    for(const d of [-1,1]){
      m.drum(d*67,0,-22,56,19,143,0x48464a,7);
      m.box(d*35,35,-17,12,15,95,oak);
      m.beam([d*35,34,43],[0,34,81],6,oak);
    }
    m.box(0,37,78,109,19,14,oak);
    m.box(0,24,-14,67,7,94,0x242326);
  }else for(let n=0;n<6;n++)for(const d of [-1,1]){
    const x=n*28-73;
    m.beam([x,d*54,-12],[x,d*38,64],7,0xa89f82,5);
    m.beam([x,d*38,64],[x,d*13,82],5,0xa89f82,1);
  }
}
export function reserve(x:number,y:number){
  if(hollows.some(p=>Math.abs(x-p.x)<200 && Math.abs(y-p.y)<260))return true;
  return sites.some(p=>Math.abs(x-p.x)<515 && y>p.y-770 && y<p.y+260);
}
export function scenery(mesh:Mesh,contains:(x:number,y:number)=>boolean){
  for(const [index,p] of farms.entries()){
    if(contains(p.x,p.y)){
      const m=mesh.place(p.x,p.y,p.angle,.76,elevation(p.x,p.y)-4);
      m.box(0,0,-16,106,90,18,limestone);
      if(index===1){
        // Open drying shed with a steep slate roof.
        for(const d of [-1,1]){
          for(const j of [-1,0,1])m.box(j*47,d*39,0,7,7,81,oak);
          m.box(0,d*39,76,111,9,8,oak);
          m.face([-62,d*52,71],[62,d*52,71],[62,0,114],0x534538,[-62,0,114]);
        }
        for(let j=-1;j<=1;j++)m.drum(29*j,0,0,17,15,42,0x9f814b,7);
      }else house(m,p.y<1400?0x504740:0x604238);
    }
    for(const side of [-1,1]){
      const x=p.x+side*124,y=p.y-6;
      if(!contains(x,y))continue;
      const m=mesh.place(x,y,p.angle,1,elevation(x,y));
      if(index===3 && side===1){
        m.drum(0,0,-12,36,31,104,0x83725c,10);
        for(const h of [19,58,89])m.drum(0,0,h,36,36,4,oak,10);
        m.drum(0,0,92,43,0,46,0x52423d,10);
        m.box(0,32,12,20,6,38,oak);
      }else if(index===2 && side===-1){
        for(const n of [-1,0,1]){
          m.box(29*n,0,-6,24,20,27,oak);
          m.box(29*n,0,20,25,23,3,0x8c7042);
        }
      }else if(side===(p.y<1400?1:-1)){
        m.drum(0,0,-8,24,21,40,0xa38a52,9);
        m.drum(0,0,32,26,3,25,0x8c7445,9);
        m.drum(0,0,17,24,24,3,oak,9);
      }else{
        m.drum(0,0,-9,22,20,27,limestone,9);
        m.drum(0,0,18,17,17,1,0x283739,9);
        for(const d of [-1,1])m.box(d*17,0,15,5,5,38,oak);
        m.box(0,0,51,46,6,5,oak);
      }
    }
    for(let j=-2;j<=2;j++){
      const x=p.x+j*65,y=p.y+(p.y<1400?90:-90)+j*5;
      if(!contains(x,y))continue;
      const m=mesh.place(x,y,.075,1,elevation(x,y));
      m.box(0,0,-10,6,6,45,oak);
      if(j!==0 && j!==-1)for(const h of [12,25])
        m.beam([0,0,h],[65,0,h+elevation(x+65,y+5)-elevation(x,y)],2,oak);
    }
  }
  for(const i of [5,6,7,8,9,10,11]){
    const s=sites[i],x=s.x+(i%2?385:-385),y=s.y-455;
    if(!contains(x,y) || countryside(x,y).road<135)continue;
    const m=mesh.place(x,y,0,1,elevation(x,y));
    if(i===5){
      for(const d of [-1,1]){
        m.box(d*29,0,-25,23,30,146,limestone,.7);
        m.beam([d*29,0,106],[0,0,153],11,limestone,9,5);
      }
      m.drum(0,0,-14,31,22,39,iron,8);
      m.drum(0,0,25,11,3,41,0x1c57439,6);
    }
    else if(i===8)ancient(m);
    else if(i===11)lair(m,2);
    else ruin(m,i===6 || i===10);
  }
  for(const p of hollows){
    if(contains(p.x,p.y-165))lair(mesh.place(p.x,p.y-165,0,1,elevation(p.x,p.y-165)),p.zone);
    for(const d of [-1,1]){
      const x=p.x+d*98,y=p.y+76;
      if(!contains(x,y))continue;
      const m=mesh.place(x,y,0,1,elevation(x,y));
      if(p.zone===4 || p.zone===7){
        m.drum(0,0,-11,19,11,45,iron,6);
        m.drum(0,0,34,11,0,45,p.zone===4?0x158cce7:0x1fc8439,5);
        continue;
      }
      m.box(0,0,-8,7,8,99,oak);
      m.face([0,0,87],[0,0,44],[d*36,0,58],0x872937);
      m.drum(0,0,91,8,1,21,0x1e55830,5);
    }
  }
}
