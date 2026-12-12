import type { Point } from '../../domain/atlas';

// Same perspective divide for the GPU, touch picking and combat markings.
export const sin=.68,cos=Math.sqrt(1-sin*sin);
export class Camera {
  x=0;y=0;cx=0;cy=0;scale=1;depth=1000;
  follow(hero:Point,width:number,height:number,center?:Point,zoom=1){
    this.x=hero.x;this.y=hero.y;
    this.cx=center?.x??width*.5;this.cy=center?.y??height*.51;
    this.scale=Math.min(1.48,Math.max(.82,Math.min(width,height)/410))*zoom;
    this.depth=Math.max(740,height*.99/this.scale);
  }
  project(x:number,y:number,z=0){
    const delta=y-this.y;
    const k=this.scale*this.depth/Math.max(1,this.depth-cos*delta-sin*z);
    return {x:this.cx+(x-this.x)*k,y:this.cy+(sin*delta-cos*z)*k,k};
  }
  point(x:number,y:number,z=0):Point{
    const v=(y-this.cy)/this.scale;
    const dy=(v*(this.depth-sin*z)+cos*z*this.depth)/(sin*this.depth+cos*v);
    return {x:this.x+(x-this.cx)*(this.depth-cos*dy-sin*z)/(this.scale*this.depth),y:this.y+dy};
  }
}
