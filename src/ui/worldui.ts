import { getGame } from '../app/state';
import { HEROES } from '../data/heroes';
import { Field, area, areas } from '../domain/field';
import { FieldView } from '../game/fieldView';
import { mountStick } from '../game/joystick';
import { isPaused } from '../services/lifecycle';
import { persist } from '../services/save';
import { renderHud } from './hud';
import { el, show } from './router';

let world:Field | undefined;
export function openWorld() {
  show('screen-world');
  renderHud();
  if (world) { world.refresh(); return; }
  world=new Field(()=>{persist(getGame());renderHud();});
  mount(world);
}

function mount(field:Field) {
  const canvas=el<HTMLCanvasElement>('field');
  const view=new FieldView(canvas);
  const active=()=>el('screen-world').classList.contains('active') && !isPaused();
  const stick=mountStick(canvas,el('world-stick'),()=>active() && field.hp>0);
  const keys=new Set<string>();
  const attack=el('attack');
  const skill=el<HTMLButtonElement>('skill');
  const ultimate=el<HTMLButtonElement>('ultimate');
  const dash=el<HTMLButtonElement>('dash');
  let held:number|null=null;
  let tap:PointerEvent|null=null;
  function reset() { keys.clear();held=null;tap=null;stick.reset(); }
  window.addEventListener('blur',reset);
  window.addEventListener('resize',reset);
  document.addEventListener('world-stop',reset);
  canvas.onpointerdown=e=>{tap=e;};
  canvas.onpointerup=e=>{
    if (tap?.pointerId===e.pointerId && Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<9) {
      field.target=field.nearest(view.point(e.clientX,e.clientY),30);
    }
    tap=null;
  };
  attack.onpointerdown=e=>{
    if (held!==null || e.button!==0) return;
    held=e.pointerId;
    attack.setPointerCapture(held);
    field.act('attack');
  };
  for (const event of ['pointerup','pointercancel','lostpointercapture'] as const) {
    attack.addEventListener(event,e=>{if(held===e.pointerId) held=null;});
  }
  attack.onclick=e=>{if (!e.detail) field.act('attack');};
  canvas.oncontextmenu=attack.oncontextmenu=e=>e.preventDefault();
  skill.onclick=()=>field.act('skill');
  ultimate.onclick=()=>field.act('ultimate');
  dash.onclick=()=>field.act('dash');
  el('revive').onclick=()=>{reset();field.revive();};
  window.addEventListener('keydown',e=>{
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if(e.repeat) return;
    if(e.code==='Space') field.act('attack');
    if(e.code==='KeyQ') field.act('skill');
    if(e.code==='KeyE') field.act('ultimate');
    if(e.code==='ShiftLeft') field.act('dash');
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const hero=HEROES[field.state.cls];
  const pressed=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
  const text=(node:HTMLElement,value:string)=>{if(node.textContent!==value) node.textContent=value;};
  let last=performance.now();
  function frame(now:number) {
    requestAnimationFrame(frame);
    const dt=Math.max(0,Math.min(.06,(now-last)/1000));
    last=now;
    if (!active()) return;
    const x=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft') || stick.motion.vx;
    const y=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp') || stick.motion.vy;
    field.step(dt,x,y,held!==null || keys.has('Space'));
    if(!field.hp) reset();
    view.draw(field);
    el('fallen').hidden=!!field.hp;
    const zone=area(field.hero.y);
    text(el('hud-area'),areas[zone]);
    text(el('vitals'),'ОЗ '+Math.ceil(field.hp)+' / '+field.stats.hp+'   ·   Ярость '+field.rage);
    text(el('notice'),field.notice>0?field.message:field.target?field.target.def.name+' · '+field.target.hp+' ОЗ':'');
    skill.disabled=field.skill>0;
    ultimate.disabled=field.rage<100;
    dash.disabled=field.dash>0;
    text(skill,field.skill>0?field.skill.toFixed(1):hero.skill2!.name);
    text(ultimate,field.rage<100?hero.skill.name+' '+field.rage+'%':hero.skill.name);
    text(dash,field.dash>0?field.dash.toFixed(1):'Рывок');
    attack.classList.toggle('charging',field.attack>0);
  }
  requestAnimationFrame(frame);
}
