import { ridgeTile,section } from './highlands';
import { terrain } from '../../domain/frontier';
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
// Shadow projection mirrors landscape.relief. Lite mode skips this pass.
float band(float d,float r){return 1.-smoothstep(0.,r,abs(d));}
float altitude(vec2 p){
  float x=p.x,y=p.y;
  float fade=smoothstep(0.,720.,max(max(x-1920.,-960.-x),max(-960.-y,y-1920.)));
  if(fade==0.)return 0.;
  float bank=abs(x-8400.-.22*(y-1450.)-4900.*sin((y-1450.)/12700.))-165.
    -band(y+37200.,4900.)*(1090.+95.*cos(y/443.))
    -band(y-163000.,18000.)*(470.+95.*sin(y/730.));
  float divide=y+132000.+.28*x+8000.*sin(x/22000.);
  float ridge=0.;
  if(abs(divide)<31500.){
    float saddle=1.-.83*band(x+139000.,6200.)-.72*band(x-68000.,5100.);
    float fold=divide+840.*sin(x/1550.);
    ridge=band(divide,31500.)*saddle*(240.+166.*cos(fold/1200.)+53.*cos(fold/490.+x/700.));
  }
  float hills=29.*sin(x/394.+y/650.)+20.*cos(y/285.)+8.*cos(x/130.-y/250.);
  float scar=band(x-16900.+430.*sin(y/530.),850.)*band(x-16900.,3900.)*band(y-3650.,4900.);
  float fen=smoothstep(119000.,162500.,y)*smoothstep(-31000.,37000.,x);
  float plain=(1.-.86*fen)*(1.-.72*smoothstep(185000.,214500.,y));
  float ground=plain*(hills+ridge+104.*scar+41.*sin(x/3450.+y/2710.))+4.*cos(y/118.);
  float inland=mix(-24.-(y-1450.)*.00026,ground+55.,smoothstep(0.,1120.,bank));
  if(abs(x-7720.)<1650. && abs(y+1200.)<1700.){
    float rim=band(x-7720.,1450.)*band(y+1600.,1240.);
    inland+=rim*(72.*smoothstep(1210.,1640.,-y)+46.*smoothstep(1410.,1590.,-y))*smoothstep(0.,460.,bank);
    float channel=length(vec2(max(0.,x-7720.),y+1200.-69.*sin((x-7720.)/135.)));
    if(x>=6620. && x<=7950. && y>=-1510. && y<=-930.)
      inland=mix(inland,-24.-(y-1450.)*.00026+max(0.,x-6920.)*.047,band(channel,196.)*smoothstep(0.,100.,bank));
  }
  if(abs(x+150037.)<6200. && abs(y-163450.)<6200.){
    float radius=length(p-vec2(-150037.,163450.))+103.*sin(x/560.+y/670.);
    inland+=153.*band(radius-2810.,1680.)-58.*band(radius,2200.);
  }
  return fade*mix(-79.9,inland,smoothstep(0.,1600.,216450.+10000.*sin(x/26000.)-y));
}
uniform float wind;
uniform vec4 screen;
uniform float mode;
varying vec3 tint;
varying vec2 uv;
varying float fog;
varying vec3 occlusion;
varying vec3 worldPos;
void main(){
  vec3 p=pos-vec3(eye.xy,heightAtEye);
  if(mode<2.5 && pos.z-heightAtEye>12. && col.g>col.r*1.16 && col.g>col.b*1.06){
    p.x+=sin(wind*1.7+pos.x*.016+pos.y*.025)*clamp(pos.z-heightAtEye,0.,145.)*.021;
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
  occlusion=vec3(plane+vec2(0.,24.),p.y);
}`;
const fragment=`
precision highp float;
uniform vec4 climate;
varying vec3 worldPos;
varying vec3 tint;
varying vec2 uv;
varying float fog;
varying vec3 occlusion;
uniform sampler2D ground;
uniform sampler2D armor;
uniform float wind;
uniform float mode;
uniform vec2 viewport;
void main(){
  vec3 c=tint;
  if(mode==3. && tint.x<0.)c=texture2D(armor,vec2(-1.-tint.x,tint.y)).rgb*tint.z;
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
    vec2 p=worldPos.xy;
    float border=max(max(-480.-p.x,p.x-1440.),max(-480.-p.y,(p.y-1870.)*1.36));
    float blend=smoothstep(35.,775.,border+32.*sin(p.x*.014+p.y*.009));
    if(p.x>1015. && p.y<255. && p.y>=-960. && p.x<1920.)discard;
    c=mix(texture2D(ground,uv).rgb,c,blend);
    vec2 cell=floor(worldPos.xy*.39);
    vec3 hash=fract(cell.xyx*vec3(.1031,.1030,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float rock=fract((hash.x+hash.y)*hash.z);
    float veins=sin(worldPos.y*.022+sin(worldPos.x*.04)*2.);
    c*=1.+blend*(-.11+.18*rock+.062*veins);
    c+=vec3(.045,.037,.015)*blend*smoothstep(.88,1.,rock);
  }
  vec2 q=gl_FragCoord.xy/viewport-.5;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  if(mode==2. && occlusion.z>12. && length(occlusion.xy)<34.+grain*6.)discard;
  if(mode==2. && abs(worldPos.x-7720.)<77. && abs(worldPos.y+1248.)<48. && c.b>c.r*1.12){
    float spray=sin(worldPos.z*.25+worldPos.x*.32+wind*6.);
    c=mix(c,vec3(.71,.81,.79),.21+.15*spray);
  }
  if(mode==2.){
    vec2 grid=worldPos.xy*.31+worldPos.z*vec2(.21,.56);
    float pat=fract(52.982*fract(dot(floor(grid),vec2(.06711,.005837))));
    c*=.93+pat*.13;
    c*=.8+.2*smoothstep(-10.,30.,worldPos.z);
  }
  c=mix(c,vec3(dot(c,vec3(.3,.58,.12))),.19);
  float north=1.-smoothstep(-158000.,-66000.,worldPos.y);
  float ash=smoothstep(90000.,170000.,worldPos.y)*(1.-smoothstep(-144000.,-62000.,worldPos.x));
  vec3 mist=mix(vec3(.43,.47,.48),vec3(.55,.61,.67),north);
  mist=mix(mist,vec3(.51,.39,.34),ash);
  mist=mix(mist,vec3(.35,.43,.42),climate.y*.55);
  float veil=climate.y*.16+climate.x*.07+climate.w*.06;
  float haze=clamp(fog*.96+veil*smoothstep(.0,.52,fog)*(1.-fog),0.,.98);
  if(mode!=3.){
    // World-space cloud shadows move continuously across tile boundaries.
    vec2 sky=worldPos.xy*.004+vec2(wind*.027,-wind*.016);
    float shade=smoothstep(-.7,1.1,sin(sky.x+sin(sky.y))+cos(sky.y*.81));
    c*=mix(vec3(1.09,1.035,.94),vec3(.76,.83,.93),shade);
    c*=vec3(1.035,1.01,.99)-climate.z*vec3(.105,.064,.015)-climate.x*vec3(.12,.08,.045)-climate.w*.044;
    if(mode==4. && c.b>c.r*1.19 && c.g>c.r*1.24){
      float ripple=sin(worldPos.x*.13+sin(worldPos.y*.055+wind)+worldPos.y*.18-wind*1.52);
      c+=vec3(.036,.06,.063)*smoothstep(.77,1.,ripple);
    }
  }
  c=mix(c*vec3(.99-.08*north,.97-.07*ash,.94+.06*north-.1*ash),mist,haze);
  c*=1.04-dot(q,q)*.48;
  c+=vec3(.06,.029,.008)*max(.0,q.y-q.x);
  float luma=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(luma),c,.85);
  c=max(vec3(0.),(c-.24)*1.09+.225);
  c=mix(c*vec3(.85,.94,1.04),c*vec3(1.06,1.015,.94),smoothstep(.12,.72,luma));
  c+=(grain-.5)*.018;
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
        if(y>=-480 && y<1440 && x>=-480 && x<1440)continue;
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
  private air={forest:0,damp:0,time:0};
  private climate:WebGLUniformLocation;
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
    this.climate=gl.getUniformLocation(program,'climate')!;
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
    gl.activeTexture(gl.TEXTURE1);
    const armor=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,armor);
    gl.uniform1i(gl.getUniformLocation(program,'armor'),1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([114,121,133,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    const image=new Image();
    image.onload=()=>{
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,armor);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);
    };
    image.src=new URL('./warden.png',import.meta.url).href;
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
    const seconds=performance.now()*.001;
    g.uniform1f(this.wind,seconds%4096);
    const meadow=terrain(cam.x,cam.y);
    const cover='cover' in meadow?meadow.cover:0;
    const forest=[1,6].includes(meadow.zone)?.68+.32*cover:Math.max(0,cover*.48);
    const damp=meadow.zone===2?1:Math.max(0,Math.min(1,(24-cam.z)/52));
    const dusk=.5-.5*Math.cos(seconds*.005);
    const cloud=.5+.5*Math.sin(seconds*.039+cam.x/870+cam.y/1600);
    const blend=1-Math.exp(-1.6*(seconds-this.air.time));
    this.air.forest+=(forest-this.air.forest)*blend;
    this.air.damp+=(damp-this.air.damp)*blend;
    this.air.time=seconds;
    g.uniform4f(this.climate,this.air.forest,this.air.damp,dusk,cloud);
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