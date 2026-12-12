import { hunts, ready, unlocked } from '../domain/seals';
import { getGame } from '../app/state';
import { findItem, itemStatLine } from '../data/items';
import { areas, area, places, trails, inTown } from '../domain/atlas';
import type { Field } from '../domain/field';
import { forge, perkText, stones, type Weapon } from '../domain/forge';
import { wares, buy, deposit, withdraw } from '../domain/town';
import { persist } from '../services/save';
import { bagItems, openForge } from './hunt';
import { openBounties } from './bounties';
import { el, show } from './router';

function panel(title:string,html:string){
  el('town-title').textContent=title;
  el('town-body').innerHTML=html;
  show('screen-town');
}

export function atlas(field:Field){
  const {x,y}=field.hero;
  const here=area(y,x);
  const journal=field.state.expedition;
  const open=unlocked(field.state);
  panel('Карта земель',`<svg class="atlas" viewBox="-930 -870 2760 2680" role="img" aria-label="Схема дорог. Белая точка — герой">
    <path d="M0 -820H900V255H1620V1610H-720V255H0Z" fill="#253b38"/>
    <path d="M0 -820H900V0H0Z" fill="#284560"/>
    <path d="M900 255H1620V1610H900Z" fill="#553935"/>
    ${open?'<path d="M-720 255V-530H-260V255Z" fill="#58486f"/><path d="M-480 -335V385" stroke="#ad946b" stroke-width="23"/>':''}
    <g fill="none" stroke="#ad946b" stroke-width="25">
      <path d="M450 -640V1450"/>
      ${trails.map(path=>'<polyline points="'+path.join(' ')+'"/>').join('')}
    </g>
    ${places.slice(0,open?8:7).map((p,i)=>`<g fill="${field.destination===i?'#75f5ef':'#ffdd9b'}"><circle cx="${p.x}" cy="${p.y}" r="45"/>
      <text x="${p.x}" y="${Math.abs(x-p.x)<540 && Math.abs(y-p.y+125)<144?p.y+184:p.y-84}" text-anchor="middle">${areas[i]}</text></g>`).join('')}
    ${hunts.map(h=>ready(field.state,h.elite)?'<text x="'+h.x+'" y="'+h.y+'" fill="#ffbe57">★</text>':'').join('')}
    <circle cx="${x}" cy="${y}" r="62" fill="white" stroke="#129d99" stroke-width="24"/>
  </svg>
  <p>● Ты здесь · ${areas[here]}</p>
  <p class="statline">Выбери место и следуй за бирюзовой стрелкой. Она временно заменит метку задания.</p>
  ${field.destination!==undefined?'<button class="btn" data-action="route" data-arg1="-1">Убрать маршрут</button>':''}
  ${inTown(field.hero)?services:''}
  <div class="card"><b>Тайна рощи · Печати ${journal?.seals.length??0}/2</b>
    <p class="statline">Победи от двух до четырёх местных врагов. Когда появится элита, выбери её здесь. Каждая печать нужна только один раз.</p>
    ${hunts.map((h,i)=>{
      const active=ready(field.state,h.elite);
      return `<button class="btn path-choice" data-action="route" data-arg1="${active?8+i:h.zone}">${active?'★ ':''}${h.name} · ${areas[h.zone]}
        <small>${journal?.seals.includes(h.elite)?'✓ ':''}«${h.seal}» · ${active?'Показать путь к элите':'Побеждено '+h.target+' · '+(journal?.traces[h.elite]??0)+'/4'}</small></button>`;
    }).join('')}
    ${open?`<button class="btn gold" data-action="route" data-arg1="7">Зал корней · Показать путь</button>
    <p class="statline">Венец корней · шанс 16%. До гарантированной добычи осталось побед · ${4-(journal?.victories??0)%4}</p>`:'<small>Обе печати откроют проход на севере рощи.</small>'}
  </div>
  ${[0,5,1,6,2,3,4].map(i=>`<button class="btn path-choice" data-action="route" data-arg1="${i}">${areas[i]} · ${Math.round(Math.hypot(x-places[i].x,y-places[i].y)/10)} м
    <small>${places[i].hint}</small></button>`).join('')}`);
  el('screen-town').scrollTop=0;
}

const services=`<nav class="quick-menu">
  <button class="btn" data-action="town" data-arg1="smith">Кузнец</button>
  <button class="btn" data-action="town" data-arg1="shop">Купец</button>
  <button class="btn" data-action="town" data-arg1="vault">Склад</button>
  <button class="btn" data-action="town" data-arg1="jobs">Староста</button></nav>`;

function detail(id:string,w?:Weapon){
  const d=findItem(id)!;
  return `<b style="color:${d.color}">${d.name} ${w?'+'+w.level:''}</b>
    <p class="statline">${itemStatLine(d)} ${w?[perkText(w),...w.gems.map(k=>stones[k][0])].filter(Boolean).join(' · '):''}</p>`;
}

export function visit(field:Field,id:string,arg='',uid=0){
  if(!field.hp || !inTown(field.hero)) {
    field.tell('Жители ждут в Камнеграде');
    return;
  }
  if(id==='smith') return openForge();
  if(id==='jobs') return openBounties();
  const s=getGame(), f=forge(s);
  if(id==='shop' || id==='buy'){
    const bought=id==='buy' && buy(arg);
    if(bought) persist(s);
    panel('Купец · '+s.gold+' зол.',`<p role="status">${bought?'В сумке · '+findItem(arg)!.name:'Снаряжение за золото с охоты'}</p>
      <button class="btn" data-action="openInventory">Продать вещи из сумки</button>`+
      wares.map(o=>`<div class="card">${detail(o.id)}
        <button class="btn gold" data-action="town" data-arg1="buy" data-arg2="${o.id}" ${s.gold<o.price?'disabled':''}>Купить · ${o.price} зол.</button></div>`).join(''));
    return;
  }
  const changed=id==='put'?deposit(arg,uid):id==='take' && withdraw(Number(arg));
  if(changed) persist(s);
  const store=s.vault??[], items=bagItems();
  panel('Городской склад',`<p role="status">${changed?id==='put'?'Вещь на складе':'Вещь в сумке':'Здесь вещи защищены от продажи и разбора.'}</p>
    <h2>На складе · ${store.length}</h2>
    ${store.map(({id,weapon},i)=>`<div class="card">${detail(id,weapon)}
      <button class="btn" data-action="town" data-arg1="take" data-arg2="${i}">Забрать</button></div>`).join('')}
    <h2>В сумке · ${items.length}</h2>
    ${items.map(({id,uid,badge})=>`<div class="card">${detail(id,f.weapons.find(w=>w.uid===uid))}
      <button class="btn" data-action="town" data-arg1="put" data-arg2="${id}:${uid}">Положить ${uid?'':badge?'одну из '+badge.slice(1):''}</button></div>`).join('')}`);
}
