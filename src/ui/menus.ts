import { getStage } from '../game/realm/renderer';
import { previewActor } from '../game/realm/actors';
import { Camera } from '../game/realm/camera';
import { openInventory } from './hunt';
import { getGame, hasSave, initNewGame, setGame } from '../app/state';
import { HEROES } from '../data/heroes';
import { persist, loadState, clearState } from '../services/save';
import { show, el } from './router';
import { openWorld } from './worldui';
import { openHero } from './hero';
import { renderHud } from './hud';
import { equipItem, unequipItem } from '../app/state';

export function renderTitle(): void {
  let current='warrior';
  const list=el('class-list');
  list.innerHTML=Object.keys(HEROES).map(id=>`<button data-hero="${id}">${HEROES[id].name}</button>`).join('');
  const choose=(cls:string)=>{
    current=cls;
    const h=HEROES[cls];
    for(const node of list.querySelectorAll<HTMLButtonElement>('button')){
      node.setAttribute('aria-pressed',String(node.dataset.hero===cls));
      node.onclick=()=>choose(node.dataset.hero!);
    }
    el('start-game').dataset.arg1=cls;
    el('class-info').innerHTML=`<strong>${h.cls}</strong> · ${h.skill.name}
      <p>ОЗ ${h.hp}　 Атака ${h.atk}　 Защита ${h.def}</p>`;
  };
  choose(current);
  try{
    const stage=getStage();
    if(!stage)return;
    const area=el('class-stage'),cam=new Camera();
    area.append(stage.canvas);
    const frame=(now:number)=>{
      if(!el('screen-title').classList.contains('active') || !area.contains(stage.canvas))return;
      const w=area.clientWidth,h=area.clientHeight;
      if(w && h){
        const scale=Math.min(1.7,devicePixelRatio);
        if(stage.canvas.width!==Math.round(w*scale)||stage.canvas.height!==Math.round(h*scale)){
          stage.canvas.width=Math.round(w*scale);stage.canvas.height=Math.round(h*scale);
        }
        cam.follow({x:450,y:1395},w,h,{x:w/2,y:h*.74});
        cam.scale=Math.min(4.5,h/113,w/85);
        stage.renderer.draw(cam,previewActor(current,HEROES[current].color,now*.001),w,h);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }catch{el('class-stage').hidden=true;}
}

export function pickClass(cls: string): void {
  if (!confirm('Выбрать класс «' + HEROES[cls].name + '»?')) return;
  initNewGame(cls);
  persist(getGame());
  openWorld();
}

export async function hardReset(): Promise<void> {
  if (!confirm('Сбросить весь прогресс?')) return;
  await clearState();
  window.location.reload();
}

export function openMenu(): void {
  show('screen-menu');
}

export function bootFromSave(): boolean {
  if (hasSave()) return true;
  const saved = loadState();
  if (saved && saved.cls) { setGame(saved); return true; }
  return false;
}

export function equipAction(id: string, uid?: number): void {
  if (equipItem(id, uid)) { persist(getGame()); renderHud(); openInventory(); }
}

export function unequipAction(slot: string): void {
  if (slot === 'w' || slot === 'a' || slot === 't') {
    if (unequipItem(slot)) { persist(getGame()); openHero(); }
  }
}
