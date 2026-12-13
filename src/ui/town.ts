import { mainland } from '../domain/continent';
import { caravanCard,continentMap } from './continent';
import { southPage } from './frontier';
import { southern } from '../domain/frontier';
import { harborId, offers } from '../domain/harbor';
import { hunts, ready, unlocked } from '../domain/seals';
import { getGame } from '../app/state';
import { findItem, itemStatLine,rewardId,classLabel } from '../data/items';
import { areas, area, places, trails, inTown } from '../domain/atlas';
import type { Field } from '../domain/field';
import { perkText, stones, type Weapon } from '../domain/forge';
import { openSales, openStorage } from './trade';
import { stock, buy } from '../domain/town';
import { persist } from '../services/save';
import { openForge, forgeAction } from './hunt';
import { openBounties } from './bounties';
import { el, show } from './router';

export function panel(title:string,html:string){
  el('town-title').textContent=title;
  el('town-body').innerHTML=html;
  show('screen-town');
  el('screen-town').scrollTop=0;
}

export function atlas(field:Field,south=southern(field.hero)){
  if(mainland(field.hero))return panel('Континент · 50 × 50 км',continentMap(field));
  if(south)return panel('Южный предел',southPage(field));
  const {x,y}=field.hero;
  const here=area(y,x);
  const journal=field.state.expedition;
  const open=unlocked(field.state);
  const voyage=field.state.voyage;
  const port=here===harborId;
  panel('Златоград · окрестности',`${inTown(field.hero)?'<button class="btn gold" data-action="town" data-arg1="mainland" data-arg2="0">К восточным воротам</button><button class="btn" data-action="town" data-arg1="overview">Континент · 50 × 50 км</button>':''}<button class="btn gold" data-action="town" data-arg1="south">Южный предел ↓ · 11 областей</button>
  ${inTown(field.hero)?caravanCard(field):''}
  <svg class="atlas" viewBox="-930 -870 2760 3020" role="img" aria-label="Схема дорог. Белая точка — герой">
    <path d="M0 -820H900V255H1620V1610H-720V255H0Z" fill="#253b38"/>
    <path d="M135 1610H765V1920H135Z" fill="#435056"/>
    <path d="M450 1490V1990" stroke="#ad946b" stroke-width="25"/>
    <text x="450" y="2110" fill="#e1c385" text-anchor="middle">↓ Южный предел</text>
    <path d="M0 -820H900V0H0Z" fill="#284560"/>
    <path d="M1100 255V-785H1620V255Z" fill="#176370"/>
    <text x="1350" y="-365" fill="#94f0ed" text-anchor="middle">Гавань</text>
    <circle cx="1360" cy="-55" r="45" fill="#74ede4"/>
    <path d="M900 255H1620V1610H900Z" fill="#553935"/>
    ${open?'<path d="M-720 255V-530H-260V255Z" fill="#58486f"/><path d="M-480 -335V385" stroke="#ad946b" stroke-width="23"/>':''}
    <path d="M1360 385V-545" stroke="#69cecb" stroke-width="23" stroke-dasharray="42 22"/>
    <g fill="none" stroke="#ad946b" stroke-width="25">
      <path d="M450 -640V1450"/>
      ${trails.map(path=>'<polyline points="'+path.join(' ')+'"/>').join('')}
    </g>
    ${places.slice(0,open?8:7).map((p,i)=>`<g fill="${field.destination===i?'#75f5ef':'#ffdd9b'}"><circle cx="${p.x}" cy="${p.y}" r="45"/>
      <text x="${p.x}" y="${Math.abs(x-p.x)<540 && Math.abs(y-p.y+125)<144?p.y+184:p.y-84}" text-anchor="middle">${areas[i]}</text></g>`).join('')}
    ${hunts.map(h=>ready(field.state,h.elite)?'<text x="'+h.x+'" y="'+h.y+'" fill="#ffbe57">★</text>':'').join('')}
    <circle cx="${y>1920?450:x}" cy="${Math.min(y,1920)}" r="62" fill="white" stroke="#129d99" stroke-width="24"/>
  </svg>
  <p>● Ты здесь · ${areas[here]}</p>
  <p class="statline">Выбери место и следуй за бирюзовой стрелкой. Она временно заменит метку задания.</p>
  ${field.destination!==undefined?'<button class="btn" data-action="route" data-arg1="-1">Убрать маршрут</button>':''}
  <div class="card port-card">
    <div class="row"><b>Грозовая гавань</b><span>Жемчуг · ${voyage?.pearls??0}</span></div>
    ${!field.beacon?'<p>Зажги один из двух маяков. Стой в круге 1,6 с, затем иди на север к Левиафану.</p>':''}
    <div class="tides"><div>← Штиль <small>1 жемчужина · ур. 6+</small></div><div>Шторм → <small>2 жемчужины · ур. 12+</small></div></div>
    ${field.canSail?`<button class="btn gold" data-action="town" data-arg1="ferry">${port?'Вернуться в Златоград':'На корабле в гавань'}</button>`:''}
    ${field.beacon && !field.clearedPort?'<p>Уходи по диагонали из прямого креста. В шторм следи за поворотом креста и кольцом водоворотов.</p>':''}
    ${port?`<p class="statline">${field.clearedPort?'Маяк погас.':field.beacon?'Горит маяк «'+field.beacon.name+'».':'Выбери маяк.'} Вне боя можно уплыть от южного причала. При выходе из гавани выбор сбросится.</p>`:''}
    <button class="btn" data-action="route" data-arg1="${harborId}">${port?field.clearedPort?'К причалу':field.beacon?'К Левиафану':'К маякам':'Пешком через Медные копи'}</button>
    <p class="statline">${voyage?.ray===undefined?'Уклонись от всех атак Левиафана за бой, чтобы приручить Скатёнка.':'Скатёнок приручён · Персонаж → Спутник'}</p>
    <p class="statline">Победы · Штиль ${voyage?.calm??0} · Шторм ${voyage?.storm??0}. Жемчуг принимает купец в городе.</p>
    ${inTown(field.hero)?'<button class="btn" data-action="town" data-arg1="pearls">Купец · Обмен жемчуга</button>':''}
  </div>
  ${inTown(field.hero)?services:''}
  <div class="card"><b>Тайна рощи · ур. 7 · Печати ${journal?.seals.length??0}/2</b>
    <p class="statline">Победи от двух до четырёх местных врагов. Когда появится элита, выбери её здесь. После победы выйди на юг. Для следующего похода собери обе печати заново.</p>
    ${hunts.map((h,i)=>{
      const active=ready(field.state,h.elite);
      return `<button class="btn path-choice" data-action="route" data-arg1="${active?8+i:h.zone}">${active?'★ ':''}${h.name} · ${areas[h.zone]}
        <small>${journal?.seals.includes(h.elite)?'✓ ':''}«${h.seal}» · ${active?'Показать путь к элите':'Побеждено '+h.target+' · '+(journal?.traces[h.elite]??0)+'/4'}</small></button>`;
    }).join('')}
    ${open?`<button class="btn gold" data-action="route" data-arg1="${journal?.cleared?5:7}">${journal?.cleared?'Зал пройден · Выход на юге ↓':'Зал корней · Показать путь'}</button>
    <p class="statline">Венец корней · шанс 8%. До гарантированной добычи осталось побед · ${4-(journal?.victories??0)%4}</p>`:'<small>Обе печати откроют проход на севере рощи.</small>'}
  </div>
  ${[0,5,1,6,2,3,4].map(i=>`<button class="btn path-choice" data-action="route" data-arg1="${i}">${areas[i]} · ${Math.round(Math.hypot(x-places[i].x,y-places[i].y)/10)} м
    <small>${places[i].hint}</small></button>`).join('')}`);
}

const services=`<nav class="quick-menu">
  <button class="btn" data-action="town" data-arg1="vault">Склад</button>
  <button class="btn" data-action="town" data-arg1="jobs">Староста</button></nav>`;

function detail(id:string,w?:Weapon){
  const d=findItem(id)!;
  return `<b style="color:${d.color}">${d.name} ${w?'+'+w.level:''}</b>
    <p class="statline">${classLabel(d)} ${itemStatLine(d)} ${w?[perkText(w),...w.gems.map(k=>stones[k][0])].filter(Boolean).join(' · '):''}</p>`;
}

export function visit(field:Field,id:string,arg=''){
  if(!field.hp || !inTown(field.hero)) {
    field.tell('Жители ждут в Златограде');
    return;
  }
  if(id==='smith') return openForge();
  if(['forge','enhance','socket','craft'].includes(id)){
    if(!el('screen-forge').classList.contains('active')) return;
    if(id==='forge') return openForge(arg?Number(arg):undefined);
    return forgeAction(id==='enhance'?'enhance':arg,id==='socket');
  }
  if(id==='pearls' || id==='tradePearls'){
    const bought=id==='tradePearls' && field.tradePearls(arg);
    const balance=field.state.voyage?.pearls??0;
    panel('Купец · Жемчуг '+balance,`<p role="status">${bought?'В сумке · '+findItem(rewardId(arg,getGame().cls))!.name:'За победы над Левиафаном'}</p>
      <p class="statline">Волнолом также выпадает с босса. Шанс в штиль 3,5%, в шторм 7%.</p>`+
      offers.map(o=>`<div class="card">${detail(rewardId(o.id,getGame().cls))}
        <button class="btn gold" data-action="town" data-arg1="tradePearls" data-arg2="${o.id}" ${balance<o.price?'disabled':''}>Обменять · ${o.price} жемч.</button></div>`).join('')+
      '<button class="btn" data-action="town" data-arg1="shop">К товарам купца</button>');
    return;
  }
  if(id==='sell') return openSales(field);
  if(id==='vault') return openStorage(field);
  if(id==='jobs') return openBounties();
  const s=getGame();
  if(id==='shop' || id==='buy'){
    const bought=id==='buy' && buy(arg);
    if(bought) persist(s);
    panel('Купец · '+s.gold+' зол.',`<p role="status">${bought?'В сумке · '+findItem(rewardId(arg,getGame().cls))!.name:'Снаряжение за золото с охоты'}</p>
      <button class="btn" data-action="town" data-arg1="pearls">Обмен жемчуга · ${s.voyage?.pearls??0}</button>
      <button class="btn gold" data-action="town" data-arg1="sell">Выбрать вещи на продажу</button>`+
      (s.shortage?'<p>Обоз разграблен. Клык зимнего волка вернётся после победы над Князем дорог или успешной защиты следующего обоза.</p>':'')+
      stock().map(o=>`<div class="card">${detail(rewardId(o.id,getGame().cls))}
        <button class="btn gold" data-action="town" data-arg1="buy" data-arg2="${o.id}" ${s.gold<o.price?'disabled':''}>Купить · ${o.price} зол.</button></div>`).join(''));
    return;
  }
}
