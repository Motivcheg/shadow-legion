import { mainland,bridge,landId,northEdge,river,roads,shore,sites } from '../domain/continent';
import type { Field } from '../domain/field';

export function continentMap(f:Field){
  const found=f.state.landmarks??[],hero=f.hero;
  const point=(x:number,y:number)=>[250+(x-bridge)/1000,(y-northEdge)/1000].join(',');
  const samples=(fn:(i:number)=>string)=>Array.from({length:101},(_,i)=>fn(i)).join(' ');
  const path=samples(i=>point(river(northEdge+4500*i),northEdge+4500*i));
  const beach=samples(i=>point(i*5000-250000+bridge,shore(i*5000-250000+bridge)));
  const active=f.destination;
  return `<div class="row"><b>Открыто · ${found.length} / ${sites.length}</b>
    ${mainland(hero)?'<button class="btn small" data-action="town" data-arg1="mainland" data-arg2="-1">На рынок Златограда</button>':'<button class="btn small" data-action="town" data-arg1="north">Окрестности</button>'}</div>
    <svg viewBox="0 0 500 500" width="100%" role="img" aria-label="Дороги континента" style="background:#243e45;border:1px solid #977f56">
    <defs><linearGradient id="plains" x2="0.7" y2="1"><stop stop-color="#98a7ab"/><stop offset=".45" stop-color="#394d36"/><stop offset=".7" stop-color="#796c43"/><stop offset="1" stop-color="#414837"/></linearGradient></defs>
    <polygon points="0,0 500,0 500,430 ${beach.split(' ').reverse().join(' ')}" fill="url(#plains)"/>
    <polyline points="${path}" fill="none" stroke="#548ba0" stroke-width="6"/>
    ${roads.map(line=>'<polyline points="'+line.map(p=>point(p.x,p.y)).join(' ')+'" fill="none" stroke="#dfc48d" stroke-width="2"/>').join('')}
    ${sites.map((s,i)=>i>0 && i<4?'':`<g transform="translate(${point(s.x,s.y)})">
      <circle r="6" fill="${found.includes(i)?'#85ffdb':'#f3c07d'}"/>
      <text y="-12" x="${i===6?15:i===4?-18:0}" text-anchor="middle" fill="#ffefc7" stroke="#1b2221" stroke-width="4" paint-order="stroke" font-size="17">${s.name}</text></g>`).join('')}
    <text x="231" y="247" text-anchor="middle" fill="#ffefc7" stroke="#1b2221" stroke-width="4" paint-order="stroke" font-size="17">Златоград</text>
    <circle cx="${250+(hero.x-bridge)/1000}" cy="${(hero.y-northEdge)/1000}" r="8" fill="white" stroke="#179a94" stroke-width="4"/>
    <path d="M22 465v8h50v-8" stroke="#ebdfba" fill="none"/><text x="85" y="478" fill="#ebdfba" font-size="17">5 км</text></svg>
    <p class="statline">Белая точка — ты. В седле ты едешь в 3,5 раза быстрее. Красные знамёна отмечают элиту. Следуй через Мост дозора к мельнице и Волчьей заставе. Подойди к обелиску, чтобы открыть переход вне боя.</p>
    ${active!==undefined?'<button class="btn" data-action="route" data-arg1="-1">Убрать путь</button>':''}
    ${sites.map((s,i)=>{
      const d=Math.hypot(s.x-hero.x,s.y-hero.y)/10;
      return `<section class="card"><div class="row"><b>${found.includes(i)?'◆':'◇'} ${s.name}</b>
        <small>${d<1000?Math.round(d)+' м':(d/1000).toFixed(1)+' км'}</small></div>
        <div class="row"><button class="btn" data-action="route" data-arg1="${landId+i}">${active===landId+i?'В пути':'Показать путь'}</button>
        ${found.includes(i)?`<button class="btn gold" data-action="town" data-arg1="mainland" data-arg2="${i}">Перейти</button>`:''}</div></section>`;
    }).join('')}`;
}
