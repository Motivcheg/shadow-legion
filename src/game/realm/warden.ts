import asset from './warden.json';
import type {Mesh} from './mesh';
import type {Field} from '../../domain/field';

type Matrix=Float32Array;
const palette=asset.palette.map(c=>parseInt(c,16));
const transforms=asset.bones.map(()=>new Float32Array(12));
const points=new Float32Array(asset.verts.length*3);
const at=(a:Matrix,i:number,x:number,y:number,z:number)=>a[i]*x+a[i+1]*y+a[i+2]*z+a[i+3];

// Rest positions use model space. Compose the pivoted local pose with the parent.
function joint(i:number,x=0,y=0,z=0){
  const b=asset.bones[i],m=transforms[i],p=transforms[b.parent];
  const a=Math.cos(x),s=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  const [u,v,w]=b.p;
  for(let k=0;k<12;k+=4){
    const l=p?p[k]:+(k===0),h=p?p[k+1]:+(k===4),r=p?p[k+2]:+(k===8);
    const q=l*e+h*f,t=h*e-l*f;
    m[k]=q*c-r*d;
    m[k+1]=(q*d+r*c)*s+t*a;
    m[k+2]=(q*d+r*c)*a-t*s;
    m[k+3]=(p?p[k+3]:0)+(l-m[k])*u+(h-m[k+1])*v+(r-m[k+2])*w;
  }
}

export function warden(m:Mesh,phase:number,walk:number,time:number,swing:number,mounted:boolean,
  gear?:Field['state']['equipped'],flat=false,evade=false){
  const pace=mounted?0:walk,stride=Math.sin(phase)*pace,breath=Math.sin(time*2.6);
  joint(0,0,0,-.08*stride);
  transforms[0][11]=.32*breath+pace*(.75*Math.abs(Math.sin(phase))-.55)+(mounted?-.9+2*walk*Math.abs(Math.sin(phase*.4)):0);
  joint(1,-.17*pace-.17*swing+.024*breath,0,.16*stride+.72*swing);
  joint(2,.09*pace,0,-.1*stride-.47*swing);
  joint(3,-.12-.32*pace-.43*Number(mounted)+.04*breath,0,.08*stride);
  joint(4,.12+.13*Math.sin(phase+.6)*pace+.05*breath);
  for(const d of [-1,1]){
    const i=d<0?5:11;
    const knee=Math.max(0,-d*Math.cos(phase))*pace;
    joint(i,mounted?.98:.54*stride*d+.43*knee,mounted?-d*.79:-d*.07);
    joint(i+1,mounted?-.98:-.98*knee-.08*pace,mounted?d*.57:0);
    joint(i+2,mounted?.18:-.45*stride*d+.38*knee);
    joint(i+3,mounted?.34:-.43*stride*d+(d>0?1.29:.32)*swing,-d*.14,d>0?.21*swing:0);
    joint(i+4,mounted?.54:.25+(d>0?.28:.21)*swing);
    joint(i+5,mounted?-.78:d>0?-.55-2.58*swing:-.23-.42*swing,d>0?.39:0);
  }
  for(let i=0;i<asset.verts.length;i++){
    const v=asset.verts[i],a=transforms[v[3]],b=transforms[v[4]];
    for(let j=0;j<3;j++){
      const x=at(a,j*4,v[0],v[1],v[2]);
      points[3*i+j]=v[5]?x+(at(b,j*4,v[0],v[1],v[2])-x)*v[5]:x;
    }
    const k=3*i,x=points[k],y=points[k+1];
    points[k]=m.x+m.s*(x*m.cs-y*m.sn);
    points[k+1]=m.y+m.s*(x*m.sn+y*m.cs);
    points[k+2]=m.z+m.s*points[k+2];
  }
  const tide=gear?.a?.endsWith('tide_shell'),wave=gear?.w?.endsWith('wave_breaker');
  for(const face of asset.faces){
    const a=face[0]*3,b=face[1]*3,c=face[2]*3;
    const x=points[b]-points[a],y=points[b+1]-points[a+1],z=points[b+2]-points[a+2];
    const u=points[c]-points[a],v=points[c+1]-points[a+1],w=points[c+2]-points[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    const normal=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    const vertex=asset.verts[face[0]];
    let mat=vertex[8];
    if(evade || tide && mat===0 || wave && vertex[3]===16 && mat===5)mat=7;
    const shine=mat===0||mat===1||mat===5;
    const lit=mat===7?1.38:.65+.64*Math.max(0,(-.55*nx+.45*ny+.71*nz)*normal)
      +(shine?.26*Math.pow(Math.max(0,(-.32*nx+.6*ny+.73*nz)*normal),12):0);
    for(let j=0;j<3;j++){
      const id=face[j],k=id*3,t=asset.verts[id];
      m.data.push(points[k],points[k+1],points[k+2]);
      if(flat){
        const col=palette[mat];
        m.data.push((col>>16)*lit/255,(col>>8&255)*lit/255,(col&255)*lit/255);
      }else{
        // A negative first component identifies atlas UVs in the shared colour buffer.
        m.data.push(-1-((mat%4)*128+3+t[6]*122)/512,((mat>>2)*128+3+t[7]*122)/256,lit);
      }
    }
  }
  if(gear?.t==='storm_eye')for(let i=0;i<3;i++){
    const angle=i*2.0944+time*2.35;
    m.drum(22*Math.cos(angle),22*Math.sin(angle),26+Math.sin(angle*2)*8,1.9,0,6,0x1abaaff);
  }
}
