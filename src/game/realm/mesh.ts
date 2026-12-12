// Coordinates are map x, map y, height in map units. Each vertex packs position and colour.
export type V=[number,number,number];
export const tau=Math.PI*2;
export const seed=(n:number)=>()=> (n=n*16807%2147483647)/2147483647;
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v:V):V{
  const k=1/(Math.hypot(...v)||1);
  return [v[0]*k,v[1]*k,v[2]*k];
}
export class Mesh {
  data:number[]=[];
  x=0;y=0;z=0;s=1;cs=1;sn=0;
  place(x:number,y:number,angle=0,scale=1,z=0){
    this.x=x;this.y=y;this.z=z;this.s=scale;
    this.cs=Math.cos(angle);this.sn=Math.sin(angle);
    return this;
  }
  world([x,y,z]:V):V{
    return [this.x+this.s*(x*this.cs-y*this.sn),this.y+this.s*(x*this.sn+y*this.cs),this.z+this.s*z];
  }
  face(a:V,b:V,c:V,color:number,d?:V){
    const p=this.world(a),q=this.world(b),r=this.world(c);
    const n=unit(cross(sub(q,p),sub(r,p)));
    const sun=Math.max(0,-.58*n[0]+.43*n[1]+.69*n[2]);
    const sky=.12*n[2];
    const red=(color>>16&255)/255,green=(color>>8&255)/255,blue=(color&255)/255;
    const glow=color>0xffffff;
    const R=red*(glow?1.32:.55+sky+sun*.75),G=green*(glow?1.2:.62+sky+sun*.59),B=blue*(glow?1.1:.76+sky+sun*.36);
    const vertex=(v:V)=>this.data.push(...v,R,G,B);
    vertex(p);vertex(q);vertex(r);
    if(d){vertex(p);vertex(r);vertex(this.world(d));}
  }
  // Loft between two rings. Points wind counterclockwise when viewed from above.
  loft(low:V[],high:V[],color:number,cap=true){
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      this.face(low[i],low[j],high[j],color,high[i]);
      if(cap && i>0 && j) this.face(high[0],high[i],high[j],color);
    }
  }
  box(x:number,y:number,z:number,w:number,l:number,h:number,color:number,top=1){
    const rect=(t:number,k:number):V[]=>[[x-w*k/2,y-l*k/2,t],[x+w*k/2,y-l*k/2,t],[x+w*k/2,y+l*k/2,t],[x-w*k/2,y+l*k/2,t]];
    this.loft(rect(z,1),rect(z+h,top),color);
  }
  drum(x:number,y:number,z:number,r:number,t:number,h:number,color:number,n=8,stretch=1,angle=0){
    const ring=(radius:number,height:number)=>Array.from({length:n},(_,i):V=>{
      const a=angle+i*tau/n;
      return [x+radius*Math.cos(a),y+radius*stretch*Math.sin(a),height];
    });
    this.loft(ring(r,z),ring(t,z+h),color,t>0);
  }
  beam(a:V,b:V,r:number,color:number,t=r,n=5){
    const axis=unit(sub(b,a));
    const u=unit(cross(Math.abs(axis[2])>.94?[1,0,0]:[0,0,1],axis)),v=cross(axis,u);
    const ring=(o:V,size:number)=>Array.from({length:n},(_,i):V=>{
      const x=size*Math.cos(tau*i/n),y=size*Math.sin(tau*i/n);
      return add(o,[x*u[0]+y*v[0],x*u[1]+y*v[1],x*u[2]+y*v[2]]);
    });
    this.loft(ring(a,r),ring(b,t),color,t>0);
  }
}
