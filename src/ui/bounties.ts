import {chapters} from '../domain/chronicle';
import { getGame } from '../app/state';
import { bounties, progress, collect } from '../domain/bounties';
import { supplies } from '../domain/forge';
import { persist } from '../services/save';
import { el, show } from './router';

export function updateBounties() {
  const s=getGame();
  const ready=bounties.filter(t=>progress(s,t.id)>=t.goal && !s.bounties?.claimed.includes(t.id));
  const count=ready.length+Number(!!chapters[s.fieldNotes??0]?.done(s));
  const badge=el('jobs');
  badge.textContent=count?'Награды · '+count:'Задания';
  badge.classList.toggle('ready',count>0);
}

export function openBounties(message='') {
  const s=getGame();
  el('jobs-body').innerHTML=`<div class="row"><b>Рун · ${supplies(s).runes}</b><b>Золото · ${s.gold}</b></div>
    <button class="btn gold" data-action="town" data-arg1="story">Хроника · ${chapters[s.fieldNotes??0]?.title??'Завершено'}</button>
    <p class="statline">Задания выполняются одновременно с первой охоты. Награду можно получить один раз.</p>
    <p role="status">${message}</p>`+bounties.map(t=>{
      const count=progress(s,t.id);
      const done=s.bounties?.claimed.includes(t.id);
      return `<div class="card"><div class="row"><b>${t.title}</b><span>${count} / ${t.goal}</span></div>
        <div class="xpbar"><i style="width:${100*count/t.goal}%"></i></div>
        <div class="row"><p>${t.target}</p>
          <button class="btn small" data-action="track" data-arg1="${t.id}">${s.tracked===t.id?'Убрать метку':'Показать путь'}</button>
        </div>
        <div class="statline">Руны +${t.runes} · Золото +${t.gold}</div>
        ${done?'<p class="muted">Получено</p>':count>=t.goal?`<button class="btn gold" data-action="collect" data-arg1="${t.id}">Забрать награду</button>`:''}</div>`;
    }).join('')+`<div class="card"><b>Ледяной перевал</b><p>Иди на север за ворота крепости. Когда Владыка инея призывает кольцо, зелёная область у его ног безопасна. От сплошного красного круга уходи рывком.</p>
      <p class="statline">Только с Владыки · Сердце инея · шанс 4% за победу.</p></div>`;
  show('screen-jobs');
}

export function collectReward(id:string) {
  if(!collect(getGame(),id)) return;
  persist(getGame());
  const task=bounties.find(t=>t.id===id)!;
  openBounties('Получено · '+task.runes+' рун и '+task.gold+' золота');
}
