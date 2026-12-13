import { afterEach, expect, it, vi } from 'vitest';
import { initNewGame } from '../src/app/state';
import type { Field } from '../src/domain/field';

const scene=vi.hoisted(()=>({field:null as Field|null}));
vi.mock('../src/game/fieldView',()=>({
  FieldView:class {
    point(x:number,y:number){return {x,y};}
    residentAt(x:number){return x===86?{id:'shop'}:undefined;}
    draw(field:Field){scene.field=field;}
  }
}));
vi.mock('../src/ui/town',()=>({visit:vi.fn(),atlas:vi.fn()}));
vi.mock('../src/services/save',()=>({persist:vi.fn()}));
vi.mock('../src/services/lifecycle',()=>({isPaused:()=>false}));
vi.mock('../src/ui/hud',()=>({renderHud:vi.fn()}));

class Control extends EventTarget {
  style={};
  held=false;
  classList={
    add:()=>{this.held=true;},remove:()=>{this.held=false;},
    toggle:vi.fn(),contains:()=>true,
  };
  querySelector(){return {style:{}};}
  setPointerCapture=vi.fn();
  hasPointerCapture(){return false;}
  onpointerdown?: (e:Event)=>void;
  onpointerup?: (e:Event)=>void;
  onpointermove?: (e:Event)=>void;
  onpointercancel?: (e:Event)=>void;
  touch(type:string,pointerId:number,clientX:number,clientY:number){
    const e=Object.assign(new Event(type),{pointerId,clientX,clientY,button:0,isPrimary:pointerId===1});
    this.dispatchEvent(e);
    if(type==='pointerdown') this.onpointerdown?.(e);
    if(type==='pointermove') this.onpointermove?.(e);
    if(type==='pointerup') this.onpointerup?.(e);
    if(type==='pointercancel') this.onpointercancel?.(e);
  }
}

afterEach(()=>{vi.unstubAllGlobals();});

it('палец на джойстике не блокирует второе касание без click',async()=>{
  const controls:Record<string,Control>={};
  const get=(id:string)=>controls[id]??=new Control();
  vi.stubGlobal('document',Object.assign(new EventTarget(),{getElementById:get,querySelectorAll:()=>[]}));
  vi.stubGlobal('window',new EventTarget());
  vi.stubGlobal('innerWidth',400);
  vi.stubGlobal('innerHeight',800);
  let frame:FrameRequestCallback=()=>{};
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>{frame=fn;});
  initNewGame('warrior');
  const {openWorld}=await import('../src/ui/worldui');
  openWorld();
  const now=performance.now();
  frame(now);
  const f=scene.field!;
  f.state.level=10; f.refresh();f.hero={x:488,y:1080};
  const canvas=get('field');
  canvas.touch('pointerdown',1,80,600);
  expect(get('world-stick').held).toBe(false);
  canvas.touch('pointermove',1,135,600);
  expect(get('world-stick').held).toBe(true);
  frame(now+20);
  expect(f.hero.x).toBeGreaterThan(488);
  get('skill').touch('pointerdown',2,320,680);
  expect(f.skill).toBe(4);
  get('dash').touch('pointerdown',3,300,740);
  expect(f.evade).toBeGreaterThan(0);
  expect(f.dodge.x).toBe(1);
  expect(get('world-stick').held).toBe(true);
  canvas.touch('pointerup',1,135,600);
  expect(get('world-stick').held).toBe(false);
  f.hero={x:450,y:1400};
  const {visit}=await import('../src/ui/town');
  canvas.touch('pointerdown',4,86,600);
  canvas.touch('pointermove',4,98,603);
  canvas.touch('pointerup',4,98,603);
  expect(visit).toHaveBeenCalledWith(f,'shop');
  canvas.touch('pointerdown',5,86,600);
  canvas.touch('pointercancel',5,86,600);
  canvas.touch('pointerup',5,86,600);
  canvas.touch('pointerdown',6,86,600);
  canvas.touch('pointermove',6,162,600);
  canvas.touch('pointerup',6,86,600);
  expect(visit).toHaveBeenCalledOnce();
});
