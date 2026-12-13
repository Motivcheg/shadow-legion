import { ridgeTile,section } from './highlands';
import { gate } from '../../domain/frontier';
import { waterfront } from './port';
import { Camera,sin,cos } from './camera';
import { Mesh } from './mesh';
import { buildLandmarks,type Light,type Site } from './architecture';
import { wilds } from './wilds';
import { landscape,left,top,span } from './land';

const vertex=`
attribute vec3 pos;
attribute vec3 col;
uniform vec4 eye;
uniform float heightAtEye;
float altitude(vec2 p){
  if(p.y<=${gate.y}.)return clamp(max(abs(p.x)-1800.,-p.y-960.)/600.,0.,1.)*(44.*sin(p.x*.0035+p.y*.0018)+32.*cos(p.y*.0053)+13.*cos(p.x*.009-p.y*.004));
  return min(1.,(p.y-${gate.y}.)/590.)*(44.*sin(p.x*.0035+p.y*.0018)+32.*cos(p.y*.0053)+13.*cos(p.x*.009-p.y*.004));
}
uniform float wind;
uniform vec4 screen;
uniform float mode;
varying vec3 tint;
varying vec2 uv;
varying float fog;
varying float cut;
varying vec3 worldPos;
void main(){
  vec3 p=pos-vec3(eye.xy,heightAtEye);
  if(mode<2.5 && pos.z>12. && col.g>col.r*1.16 && col.g>col.b*1.06){
    p.x+=sin(wind*1.7+pos.x*.016+pos.y*.025)*pos.z*.021;
  }
  if(mode==1.){
    float above=pos.z-altitude(pos.xy);
    p.xy+=above*vec2(.61,-.36);
    p.z=altitude(p.xy+eye.xy)-heightAtEye;
  }
  float depth=eye.z-p.y*${cos}-p.z*${sin};
  vec2 plane=vec2(p.x,p.y*${sin}-p.z*${cos});
  vec2 pixels=plane*eye.w*eye.z+screen.zw*depth;
  gl_Position=vec4((pixels*2./screen.xy-depth)*vec2(1.,-1.),depth*1.03-155.,depth);
  tint=col;
  worldPos=pos;
  uv=(pos.xy-vec2(${left}.,${top}.))/${span}.;
  fog=smoothstep(185.,1170.,-p.y);
  cut=mode==2. && p.y>12. ? 1.-smoothstep(47.,95.,length(plane+vec2(0.,24.))) : 0.;
}`;
const fragment=`
precision highp float;
varying vec3 worldPos;
varying vec3 tint;
varying vec2 uv;
varying float fog;
varying float cut;
uniform sampler2D ground;
uniform float wind;
uniform float mode;
uniform vec2 viewport;
void main(){
  vec3 c=tint;
  if(mode==0.){
    c=texture2D(ground,uv).rgb;
    vec2 p=worldPos.xy;
    float shore=max(abs(p.x-1360.)-268.,-793.-p.y);
    if(p.x>1015. && p.y<255. && shore>0.){
      float a=sin(p.x*.037+wind*.89)+cos(p.y*.067-wind*1.25);
      float b=sin(p.y*.21+p.x*.03+a+wind*1.45);
      float surf=1.-smoothstep(1.,72.,shore);
      c=mix(vec3(.036,.20,.31),vec3(.11,.66,.68),.34+a*.13+surf*.36);
      c+=vec3(.32,.44,.47)*smoothstep(.88,1.,b)*smoothstep(-.2,.9,a);
      c+=vec3(.57,.74,.72)*surf*smoothstep(.72,1.,sin(shore*.39+a*1.9+wind*1.7));
      c=mix(texture2D(ground,uv).rgb,c,smoothstep(1015.,1040.,p.x));
    }
  }
  if(mode==4.){
    vec2 cell=floor(worldPos.xy*.39);
    vec3 hash=fract(cell.xyx*vec3(.1031,.1030,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float rock=fract((hash.x+hash.y)*hash.z);
    float veins=sin(worldPos.y*.022+sin(worldPos.x*.04)*2.);
    c*=.89+.18*rock+.062*veins;
    c+=vec3(.045,.037,.015)*smoothstep(.88,1.,rock);
  }
  vec2 q=gl_FragCoord.xy/viewport-.5;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  if(cut>.15 && grain<cut*.92)discard;
  if(mode==2.){
    vec2 grid=worldPos.xy*.31+worldPos.z*vec2(.21,.56);
    float pat=fract(52.982*fract(dot(floor(grid),vec2(.06711,.005837))));
    c*=.93+pat*.13;
    c*=.68+.32*smoothstep(0.,19.,worldPos.z);
  }
  c=mix(c,vec3(dot(c,vec3(.3,.58,.12))),.19);
  c=mix(c*vec3(.99,.97,.94),vec3(.44,.49,.53),fog*.96);
  c*=1.04-dot(q,q)*.48;
  c+=vec3(.06,.029,.008)*max(.0,q.y-q.x);
  c+=(grain-.5)*.021;
  gl_FragColor=mode==1.?vec4(.055,.078,.15,.4):vec4(c,1.);
}`;

type Batch={buffer:WebGLBuffer;n:number;x:number;y:number};
export class Renderer {
  lights:Light[]=[];
  private chunks:Batch[]=[];
  private shadows=false;
  private heightAtEye:WebGLUniformLocation;
  private hills=new Map<number,{floor:Batch;plants:Batch}>();
  private visibleHills(cam:Camera,w:number,h:number,chunks:Batch[]){
    const land:Batch[]=[];
    const size=section,used=new Set<number>();
    for(let y=Math.floor((cam.y-2150)/size)*size;y<cam.y+1250;y+=size){
      const p=cam.project(cam.x,y+size*.5);
      if(p.y< -700*p.k || p.y>h+820*p.k || y>cam.y+cam.depth)continue;
      const reach=Math.min(3000,w*.5/p.k+550);
      for(let x=Math.floor((cam.x-reach)/size)*size;x<=cam.x+reach;x+=size){
        if(y>=-960 && y<gate.y && x>=-960 && x<1920 && (y>=960 || (x>=960 && y<480) || (x<0 && y<480)))continue;
        const id=x+100000*y;
        used.add(id);
        let tile=this.hills.get(id);
        if(!tile){
          const {floor,plants}=ridgeTile(x,y);
          tile={floor:this.batch(floor),plants:this.batch(plants)};
          this.hills.set(id,tile);
        }
        land.push(tile.floor);
        if(tile.plants.n)chunks.push(tile.plants);
      }
    }
    if(this.hills.size>65)for(const [id,tile] of this.hills){
      if(used.has(id))continue;
      this.gl.deleteBuffer(tile.floor.buffer);this.gl.deleteBuffer(tile.plants.buffer);
      this.hills.delete(id);
      if(this.hills.size<=52)break;
    }
    return land;
  }
  private floor:Batch;
  private dynamic:Batch;
  private program:WebGLProgram;
  private pos:number;
  private col:number;
  private mode:WebGLUniformLocation;
  private eye:WebGLUniformLocation;
  private screen:WebGLUniformLocation;
  private wind:WebGLUniformLocation;
  private viewport:WebGLUniformLocation;
  constructor(private gl:WebGLRenderingContext){
    this.shadows=!!gl.getContextAttributes()?.stencil;
    const program=this.program=gl.createProgram()!;
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
      const shader=gl.createShader(kind)!;
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)??'shader');
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
    gl.useProgram(program);
    this.pos=gl.getAttribLocation(program,'pos');
    this.col=gl.getAttribLocation(program,'col');
    this.wind=gl.getUniformLocation(program,'wind')!;
    this.mode=gl.getUniformLocation(program,'mode')!;
    this.heightAtEye=gl.getUniformLocation(program,'heightAtEye')!;
    this.eye=gl.getUniformLocation(program,'eye')!;
    this.screen=gl.getUniformLocation(program,'screen')!;
    this.viewport=gl.getUniformLocation(program,'viewport')!;
    gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.col);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,landscape());
    gl.generateMipmap(gl.TEXTURE_2D);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const floor=new Mesh();
    floor.face([-6500,-6500,0],[6500,-6500,0],[6500,6500,0],0xffffff,[-6500,6500,0]);
    this.floor=this.batch(floor);this.dynamic=this.batch(new Mesh());
    // Pack nearby static models together. Only visible sectors are submitted per frame.
    for(const populate of [buildLandmarks,wilds,waterfront]){
      const tiles=new Map<number,Mesh>();
      const site:Site=(x,y,a,s)=>{
        const id=Math.floor(x/240)+100*Math.floor(y/240);
        let mesh=tiles.get(id);
        if(!mesh){mesh=new Mesh();tiles.set(id,mesh);}
        return mesh.place(x,y,a,s);
      };
      populate(site,this.lights);
      for(const mesh of tiles.values())this.chunks.push(this.batch(mesh));
    }
  }
  private batch(mesh:Mesh){
    const g=this.gl,buffer=g.createBuffer()!;
    g.bindBuffer(g.ARRAY_BUFFER,buffer);
    g.bufferData(g.ARRAY_BUFFER,new Float32Array(mesh.data),g.STATIC_DRAW);
    return {buffer,n:mesh.data.length/6,x:Math.floor(mesh.x/240)*240+120,y:Math.floor(mesh.y/240)*240+120};
  }
  draw(cam:Camera,actors:Mesh,w:number,h:number,lite=false){
    const g=this.gl;
    g.viewport(0,0,g.drawingBufferWidth,g.drawingBufferHeight);
    g.useProgram(this.program);
    g.uniform1f(this.wind,(performance.now()*.001)%4096);
    g.uniform2f(this.viewport,g.drawingBufferWidth,g.drawingBufferHeight);
    g.uniform1f(this.heightAtEye,cam.z);
    g.uniform4f(this.eye,cam.x,cam.y,cam.depth,cam.scale);
    g.uniform4f(this.screen,w,h,cam.cx,cam.cy);
    g.clearColor(.39,.44,.47,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
    const chunks=this.chunks.filter(b=>{
      const dy=b.y-cam.y;
      if(dy>cam.depth+300 || dy< -2200)return false;
      const p=cam.project(b.x,b.y);
      return p.x>-380*p.k && p.x<w+380*p.k && p.y> -340*p.k && p.y<h+465*p.k;
    });
    const hills=this.visibleHills(cam,w,h,chunks);
    this.dynamic.n=actors.data.length/6;
    g.bindBuffer(g.ARRAY_BUFFER,this.dynamic.buffer);
    g.bufferData(g.ARRAY_BUFFER,new Float32Array(actors.data),g.DYNAMIC_DRAW);
    const pass=(mode:number,list:Batch[])=>{
      g.uniform1f(this.mode,mode);
      for(const b of list){
        g.bindBuffer(g.ARRAY_BUFFER,b.buffer);
        g.vertexAttribPointer(this.pos,3,g.FLOAT,false,24,0);
        g.vertexAttribPointer(this.col,3,g.FLOAT,false,24,12);
        g.drawArrays(g.TRIANGLES,0,b.n);
      }
    };
    g.disable(g.DEPTH_TEST);
    if(cam.y<4100)pass(0,[this.floor]);
    pass(4,hills);
    if(this.shadows && !lite){
      g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
      g.enable(g.STENCIL_TEST);
      g.stencilFunc(g.EQUAL,0,255);g.stencilOp(g.KEEP,g.KEEP,g.INCR);
      pass(1,[...chunks,this.dynamic]);
      g.disable(g.STENCIL_TEST);g.disable(g.BLEND);
    }
    g.enable(g.DEPTH_TEST);
    pass(2,chunks);
    pass(3,[this.dynamic]);
  }
}

// Share the uploaded terrain when leaving the class selection screen.
let preview:{canvas:HTMLCanvasElement;renderer:Renderer}|undefined;
export function getStage(){
  if(preview)return preview;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,stencil:true});
  if(!gl)return;
  preview={canvas,renderer:new Renderer(gl)};
  canvas.addEventListener('webglcontextlost',()=>{preview=undefined;});
  return preview;
}