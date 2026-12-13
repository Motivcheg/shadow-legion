import { supplyOrder } from '../domain/workshop';
import { hollows,hollowId } from '../domain/landscape';
import { convoyId,siegeId } from '../domain/convoy';
import { findItem } from '../data/items';
import { guardians,campLevel,coaches,mainland,bridge,landId,northEdge,river,vistas,vistaId,narrows,roads,widths,shore,sites } from '../domain/continent';
import type { Field } from '../domain/field';

export function caravanCard(f:Field){
  const stage=f.state.caravan,home=!mainland(f.hero);
  const button=(action:string,label:string,disabled=false)=>
    `<button class="btn gold" data-action="town" data-arg1="caravan" data-arg2="${action}" ${disabled?'disabled':''}>${label}</button>`;
  const order=supplyOrder(f.state);
  if(stage==='done')return home?`<details class="card"><summary>Почтовый двор · 8 рейсов</summary>
    <p>Заказ двора · ${order.item} ${f.state.materials?.[order.item]??0}/${order.quantity}</p>
    ${button('supply','Сдать за '+order.gold+' зол.',!order.ready)}
    <p>Плата за один рейс. Высадка в 600 м от обелиска. Дальние земли опасны. У тебя ${f.state.gold} зол.</p>
    ${coaches.map(c=>button('ride'+c.index,sites[c.index].name+' · лагеря ~'+campLevel(c.x,c.y)+' ур. · '+c.fare+' зол.',f.state.gold<c.fare)).join('')}</details>`:'';
  const hints={mill:'Остановись на 1,5 с у обелиска Старой мельницы.',
    fight:'За мельницей у разбитой повозки прячется Ворон. Победи его и забери груз.',
    deliver:'Вези груз к Волчьей заставе верхом или пешком. Остановись на 1,5 с у её обелиска.',
    claim:'Груз доставлен. Забери 180 золота и выбери материалы на рынке Златограда.'};
  if(!stage && !home)return '';
  return `<section class="card"><b>Сорванный обоз · ур. 3</b>
    <p>${stage?hints[stage]:'Мельник не дождался повозки. Верни груз, чтобы открыть 8 рейсов из Златограда. Награда — 180 золота и материалы.'}</p>
    ${stage==='claim' && home?button('iron','Взять железо ×8')+button('amber','Взять янтарь ×5'):
    button(stage?'resume':'start',!stage?'Взять заказ и отправиться к воротам':stage==='claim'?'Вернуться за наградой':'Продолжить путь')}</section>`;
}
export function continentMap(f:Field){
  const found=f.state.landmarks??[],hero=f.hero;
  const point=(x:number,y:number)=>[(250+(x-bridge)/1000).toFixed(1),((y-northEdge)/1000).toFixed(1)].join(',');
  const samples=(fn:(i:number)=>string)=>Array.from({length:101},(_,i)=>fn(i)).join(' ');
  const path=samples(i=>point(river(northEdge+4500*i),northEdge+4500*i));
  const beach=samples(i=>point(i*5000-250000+bridge,shore(i*5000-250000+bridge)));
  const active=f.destination;
  return `<div class="row"><b>Открыто · ${found.length} / ${sites.length}</b>
    ${mainland(hero)?'<button class="btn small" data-action="town" data-arg1="mainland" data-arg2="-1">На рынок Златограда</button>':'<button class="btn small" data-action="town" data-arg1="north">Окрестности</button>'}</div>
    ${caravanCard(f)}
    <svg viewBox="0 0 500 500" width="100%" role="img" aria-label="Дороги континента" style="background:#243e45;border:1px solid #977f56">
    <defs><linearGradient id="plains" x2="0.7" y2="1"><stop stop-color="#98a7ab"/><stop offset=".45" stop-color="#394d36"/><stop offset=".7" stop-color="#796c43"/><stop offset="1" stop-color="#414837"/></linearGradient></defs>
    <polygon points="0,0 500,0 500,430 ${beach.split(' ').reverse().join(' ')}" fill="url(#plains)"/>
    <path d="M22 130 Q133 134 189 95 T427 43" fill="none" stroke="#b3b8ad" opacity=".4" stroke-width="18"/>
    <path d="M22 130 Q133 134 189 95 T427 43" fill="none" stroke="#475555" opacity=".5" stroke-width="8"/>
    <polyline points="${path}" fill="none" stroke="#548ba0" stroke-width="6"/>
    ${roads.map((line,i)=>'<polyline points="'+line.filter((_,j)=>j%4===0 || j===line.length-1).map(p=>point(p.x,p.y)).join(' ')+'" fill="none" stroke="#dfc48d" stroke-width="'+(widths[i]>56?2:1)+'" '+(widths[i]<42?'stroke-dasharray="4 3"':'')+'/>').join('')}
    <g transform="translate(${point(river(narrows),narrows)})"><path d="M-8 -3H8M-8 3H8" stroke="#fff0bb" stroke-width="2"/>
      <text x="11" y="4" font-size="12" fill="#ffefc7" stroke="#1b2221" stroke-width="3" paint-order="stroke">Северный мост</text></g>
    ${sites.map((s,i)=>i>=12 || i>0 && i<4?'':`<g transform="translate(${point(s.x,s.y)})">
      <circle r="6" fill="${found.includes(i)?'#85ffdb':'#f3c07d'}"/>
      <text y="-12" x="${i===6?15:i===4?-18:0}" text-anchor="middle" fill="#ffefc7" stroke="#1b2221" stroke-width="4" paint-order="stroke" font-size="17">${s.name}</text></g>`).join('')}
    <text x="231" y="247" text-anchor="middle" fill="#ffefc7" stroke="#1b2221" stroke-width="4" paint-order="stroke" font-size="17">Златоград</text>
    <circle cx="${250+(hero.x-bridge)/1000}" cy="${(hero.y-northEdge)/1000}" r="8" fill="white" stroke="#179a94" stroke-width="4"/>
    <path d="M22 465v8h50v-8" stroke="#ebdfba" fill="none"/><text x="85" y="478" fill="#ebdfba" font-size="17">5 км</text></svg>
    <p class="statline">Белая точка — ты. Пунктиром отмечены узкие тропы. В седле ты едешь в 3,5 раза быстрее. Красные знамёна отмечают элиту. Следуй через Мост дозора к мельнице и Волчьей заставе. Подойди к обелиску, чтобы открыть переход вне боя.</p>
    ${f.invader?.hp?`<section class="card"><b>Налёт на Белую слободу · ${Math.ceil(f.siegeTime)} с</b>
      <p>Князь дорог · ур. 5. Верни груз купца. Ледяная подать · шанс 18%.</p>
      <button class="btn gold" data-action="route" data-arg1="${siegeId}">Перехватить князя</button></section>`:''}
    <section class="card"><b>Караван · ${f.convoy.status}</b>
      <p>Волчья застава — Белая слобода. Помоги дозору победить и оставайся рядом с обозом. Награда за рейс — ${f.convoy.rare?125:45} зол.</p>
      <button class="btn" data-action="route" data-arg1="${convoyId}">${active===convoyId?'В пути':'Найти караван'}</button></section>
    <details class="card"><summary>Старые земли · 5 ориентиров</summary>
      ${vistas.map((p,i)=>`<button class="btn" data-action="route" data-arg1="${vistaId+i}">${p.name} · ${Math.round(Math.hypot(hero.x-p.x,hero.y-p.y)/10)} м</button>`).join('')}
    </details>
    <details class="card"><summary>Опасные тропы · красные знамёна</summary>
      <p>За парой знамён охотится одиночная элита. Стрелка указывает направление к логову.</p>
      ${hollows.map((p,i)=>`<button class="btn" data-action="route" data-arg1="${hollowId+i}">${p.name} · ур. ${p.level}</button>`).join('')}
    </details>
    ${active!==undefined?'<button class="btn" data-action="route" data-arg1="-1">Убрать путь</button>':''}
    ${[0,1,2,3,12,14,13,4,5,6,7,8,9,10,11].map(i=>{
      const s=sites[i],g=guardians[i-12];
      const d=Math.hypot(s.x-hero.x,s.y-hero.y)/10;
      return `<section class="card"><div class="row"><b>${found.includes(i)?'◆':'◇'} ${s.name}</b>
        <small>${d<1000?Math.round(d)+' м':(d/1000).toFixed(1)+' км'}</small></div>
        ${g?`<p>${g.name} · ур. ${g.level} · 35 м севернее обелиска</p>
        <p>${findItem(g.item)!.name} · до гарантии побед — ${3-(f.state.guardians?.[i-12]??0)%3}</p>`:''}
        <div class="row"><button class="btn" data-action="route" data-arg1="${landId+i}">${active===landId+i?'В пути':'Показать путь'}</button>
        ${found.includes(i) && !(i===3 && f.state.caravan==='deliver')?`<button class="btn gold" data-action="town" data-arg1="mainland" data-arg2="${i}">Перейти</button>`:''}</div></section>`;
    }).join('')}`;
}
