import {chapters,claimChapter} from '../domain/chronicle';
import { residents } from '../domain/atlas';
import { distance } from '../domain/field';
import { careers,learned } from '../domain/mastery';
import { inTown } from '../domain/atlas';
import { visit, atlas,panel } from './town';
import { bounties } from '../domain/bounties';
import { updateBounties } from './bounties';
import { supplies } from '../domain/forge';
import { getGame } from '../app/state';
import { HEROES } from '../data/heroes';
import { openTalents } from './talents';
import { Field, area, areas } from '../domain/field';
import { FieldView } from '../game/fieldView';
import { mountStick } from '../game/joystick';
import { isPaused } from '../services/lifecycle';
import { persist } from '../services/save';
import { renderHud } from './hud';
import { el, show } from './router';

import {radar,lab} from './explore';
let audio:AudioContext|undefined;
function note(freq:number,duration=.1){
  if(!audio || !world?.state.audio)return;
  const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  osc.type='triangle';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*.45,t+duration);
  g.gain.setValueAtTime(.095,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+duration);
}
let world:Field | undefined;

export function town(id:string,arg=''){
  if(!world) return;
  if(id==='audio'){
    audio??=new AudioContext();void audio.resume();
    world.state.audio=!world.state.audio;persist(world.state);
    el('audio-opt').textContent=world.state.audio?'Звук · вкл':'Звук · выкл';note(680,.3);return;
  }
  if(id==='sandbox'){panel('Разработчик · альфа','');lab(world);return;}
  if(id==='story'||id==='claimChapter'){
    const s=world.state;
    if(id==='claimChapter' && claimChapter(s)){persist(s);renderHud();updateBounties();note(960,.3);}
    const index=s.fieldNotes??0,c=chapters[index];
    panel('Хроника · Пепельный дозор',c?`<div class="card"><small>Глава ${index+1} из ${chapters.length}</small>
      <h2>${c.title}</h2><p>${c.tale}</p><b>${c.task}</b>
      <p>Награда · ${50+25*index} золота и 3 руны</p>
      ${c.done(s)?'<button class="btn gold" data-action="town" data-arg1="claimChapter">Забрать награду</button>':'<button class="btn" data-action="route" data-arg1="'+c.route+'">Показать путь</button>'}</div>`:
      '<div class="card">Колокола снова звучат над Златоградом. На юге отзывается девятый. Дозорных было восемь.</div>');
    return;
  }
  if(id==='caravan'){
    if(world.caravan(arg)){
      if(arg==='supply'){
        atlas(world);
        el('town-body').querySelector('details')?.setAttribute('open','');
      }else openWorld();
    }
    else el('town-title').textContent='Рейс недоступен · выйди из боя';
    return;
  }
  if(id==='overview')return atlas(world);
  if(id==='mainland'){
    if(world.voyageTo(Number(arg)))openWorld();
    else el('town-title').textContent='Переход недоступен в бою';
    return;
  }
  if(id==='south' || id==='north')return atlas(world,id==='south');
  if(id==='cross'){
    if(world.cross(Number(arg)))openWorld();
    return;
  }
  if(id==='ferry'){
    if(world.ferry())openWorld();
    return;
  }
  if(id==='talents')return openTalents(world);
  if(id==='atlas') return atlas(world);
  if(id==='route'){
    const index=Number(arg);
    world.destination=world.canVisit(index)?index:undefined;
    world.tell(world.destination===undefined?'Маршрут снят':'◆ '+areas[index]);
    return openWorld();
  }
  visit(world,id,arg);
}

export function track(id?:string) {
  const s=getGame();
  if (!bounties.some(t=>t.id===id)) return;
  if(world) world.destination=undefined;
  s.tracked=s.tracked===id ? undefined : id;
  persist(s);
  openWorld();
}
export function openWorld() {
  show('screen-world');
  renderHud();
  updateBounties();
  if (world) { world.refresh(); return; }
  if (!getGame().stock) {
    supplies(getGame());
    persist(getGame());
  }
  world=new Field(()=>{persist(getGame());renderHud();updateBounties();});
  mount(world);
}

function mount(field:Field) {
  const canvas=el<HTMLCanvasElement>('field');
  const view=new FieldView(canvas);
  function framePanel() {
    const panel=document.querySelector<HTMLElement>('.drawer.active');
    if (!panel) return;
    const rect=panel.getBoundingClientRect();
    field.refresh();
    view.draw(field,rect.top>1 ? {x:innerWidth/2,y:rect.top*.54} : {x:rect.left/2,y:innerHeight/2});
    el('pause-health').textContent='ОЗ '+Math.ceil(field.hp)+' / '+field.stats.hp;
  }
  document.addEventListener('panel-open',framePanel);
  window.addEventListener('resize',framePanel);
  const active=()=>el('screen-world').classList.contains('active') && !isPaused();
  function resident(x:number,y:number){
    if(!inTown(field.hero)) return;
    return view.residentAt(x,y);
  }
  const stick=mountStick(canvas,el('world-stick'),e=>active() && field.hp>0 &&
    e.clientX < innerWidth*.54 && e.clientY > innerHeight*.38 &&
    !resident(e.clientX,e.clientY) && !field.nearest(view.point(e.clientX,e.clientY),32));
  const pause=el('pause-game');
  pause.onpointerdown=e=>{
    if(e.button===0 && active()) {
      e.preventDefault();
      show('screen-menu');
    }
  };
  const keys=new Set<string>();
  const attack=el('attack');
  const skill=el<HTMLButtonElement>('skill');
  const ultimate=el<HTMLButtonElement>('ultimate');
  const low=el<HTMLButtonElement>('low'),first=el<HTMLButtonElement>('first'),second=el<HTMLButtonElement>('second');
  const ride=el('ride'),talk=el('talk');
  const nearby=()=>inTown(field.hero)?residents.filter(p=>distance(p,field.hero)<128).sort((a,b)=>distance(a,field.hero)-distance(b,field.hero))[0]:undefined;
  talk.onclick=()=>{const p=nearby();if(p && active())visit(field,p.id);};
  let nextRadar=0,explored=field.state.explored?.length??0;
  el('radar').onclick=()=>atlas(field);
  el('cache').onclick=()=>{if(active()){field.lootChest();note(970,.28);}};
  el('heal').onclick=()=>{if(active()&&field.drink())note(590,.36);};
  el('audio-opt').textContent=field.state.audio?'Звук · вкл':'Звук · выкл';
  document.addEventListener('pointerdown',()=>{if(field.state.audio&&!audio){audio=new AudioContext();void audio.resume();}});
  ride.onclick=()=>{if(active())field.ride();};
  const dash=el<HTMLButtonElement>('dash');
  let held:number|null=null;
  const taps=new Map<number,{x:number;y:number;npc?:string}>();
  function reset() { keys.clear();held=null;taps.clear();stick.reset(); }
  window.addEventListener('blur',reset);
  window.addEventListener('resize',reset);
  document.addEventListener('world-stop',reset);
  canvas.onpointerdown=e=>{
    if(e.button!==0 || !active() || !field.hp)return;
    const npc=resident(e.clientX,e.clientY)?.id;
    if(npc){
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
    }
    taps.set(e.pointerId,{x:e.clientX,y:e.clientY,npc});
  };
  canvas.onpointercancel=e=>{taps.delete(e.pointerId);};
  canvas.onpointermove=e=>{
    const tap=taps.get(e.pointerId);
    if(tap && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>(tap.npc?20:7)) taps.delete(e.pointerId);
  };
  canvas.onpointerup=e=>{
    const tap=taps.get(e.pointerId);
    if (tap && active() && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=(tap.npc?20:7)){
      if(tap.npc){e.preventDefault();visit(field,tap.npc);}
      else field.target=field.nearest(view.point(e.clientX,e.clientY),32);
    }
    taps.delete(e.pointerId);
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
  for (const [button,action] of [[low,'low'],[first,'first'],[second,'second'],[skill,'skill'],[ultimate,'ultimate'],[dash,'dash']] as const) {
    button.onpointerdown=e=>{
      if(e.button!==0 || !active()) return;
      e.preventDefault();
      const {vx,vy}=stick.motion;
      const length=Math.hypot(vx,vy);
      if(action==='dash' && length) field.facing={x:vx/length,y:vy/length};
      field.act(action);
    };
    button.onclick=e=>{if(e.detail===0) field.act(action);};
    button.oncontextmenu=e=>e.preventDefault();
  }
  el('revive').onclick=()=>{reset();field.revive();};
  window.addEventListener('keydown',e=>{
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if(e.repeat) return;
    if(e.code==='Space') field.act('attack');
    if(e.code==='Escape') field.target=null;
    if(e.code==='KeyR') field.ride();
    if(e.code==='KeyF') field.act('low');
    if(e.code==='Digit1') field.act('first');
    if(e.code==='Digit2') field.act('second');
    if(e.code==='KeyQ') field.act('skill');
    if(e.code==='KeyE') field.act('ultimate');
    if(e.code==='ShiftLeft') field.act('dash');
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const hero=HEROES[field.state.cls];
  ultimate.setAttribute?.('aria-label',hero.skill.name);
  const pressed=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
  const text=(node:HTMLElement,value:string)=>{if(node.textContent!==value) node.textContent=value;};
  let lastLoot='';
  let last=performance.now();
  function frame(now:number) {
    requestAnimationFrame(frame);
    const dt=Math.max(0,Math.min(.06,(now-last)/1000));
    last=now;
    if (!active()) return;
    const x=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft') || stick.motion.vx;
    const y=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp') || stick.motion.vy;
    const hpBefore=field.hp,oldLoot=field.lootTime;
    field.step(dt,x,y,held!==null || keys.has('Space'));
    if(field.hp<hpBefore)note(114);
    if(field.lootTime>oldLoot)note(760,.21);
    if(field.effects.some(e=>e.life>=.4 && e.life<.4+dt && e.text && !e.text.startsWith('−')))note(260);
    if(now>=nextRadar){
      if(explored!==(field.state.explored?.length??0)){explored=field.state.explored?.length??0;persist(field.state);}
      radar(field);nextRadar=now+140;
      el('cache').hidden=!field.chest;
      text(el('heal'),field.drinkDelay>0?'♥ '+Math.ceil(field.drinkDelay)+' с':'♥ ×'+(field.state.flasks??3));
    }
    if(!field.hp) reset();
    view.draw(field);
    el('fallen').hidden=!!field.hp;
    const zone=area(field.hero.y,field.hero.x);
    text(el('hud-area'),areas[zone]);
    text(el('vitals'),'ОЗ '+Math.ceil(field.hp)+' / '+field.stats.hp+'   ·   Ярость '+field.rage);
    if(lastLoot!==field.loot){
      lastLoot=field.loot;
      el('loot-feed').replaceChildren(...field.lootRows.map(row=>{
        const line=document.createElement('div');
        line.textContent=row.text;
        if(row.color)line.style.color=row.color;
        return line;
      }));
    }
    const focused=field.target;
    text(el('attack-name'),field.autoTarget?'Авто':'Атака');
    text(el('notice'),field.searchTime?'Передача · '+Math.floor(100*field.searchTime/1.5)+'%':field.charging?field.portHint:field.notice>0?field.message:
      focused?focused.def.name+' · ур. '+focused.level+' · '+focused.hp+' ОЗ':
      field.portHint || (field.destination!==undefined?'◆ '+areas[field.destination]:inTown(field.hero)?'↑ Тракт · ↓ Южный предел':''));
    const npc=nearby();
    talk.hidden=!npc;
    if(npc)text(talk,'Говорить · '+npc.name);
    text(ride,field.mounted?'Спешиться':field.state.level<10?'Конь · 10':'В седло');
    const career=careers[field.state.cls];
    for(const [b,key,title] of [[first,'first',career[2]],[second,'second',career[3]],[low,'low','Выпад']] as const){
      const timer=field.timers[key];
      b.hidden=key!=='low' && !learned(field.state,key);
      b.disabled=!learned(field.state,key) || timer>0;
      text(key==='low'?el('low-name'):b,timer>0?timer.toFixed(1):b.disabled?'Ур. 5':title);
    }
    skill.disabled=!learned(field.state,'skill') || field.skill>0;
    ultimate.disabled=field.state.level<15 || field.rage<100;
    dash.disabled=field.dash>0;
    text(el('skill-name'),field.state.level<10?'Ур. 10':field.skill>0?field.skill.toFixed(1):hero.skill2!.name);
    text(el('ult-name'),field.state.level<15?'Ур. 15':field.rage<100?field.rage+'%':hero.skill.name);
    text(el('dash-name'),field.dash>0?field.dash.toFixed(1):'Рывок');
    attack.classList.toggle('charging',field.attack>0);
  }
  requestAnimationFrame(frame);
}
