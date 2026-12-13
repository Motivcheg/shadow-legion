import { frontierStart,regions,roads,rim } from '../domain/frontier';
import { wardens,firstWarden } from '../domain/threat';
import { findItem } from '../data/items';
import type { Field } from '../domain/field';

export function southPage(f:Field){
  const found=(i:number)=>f.state.stonesFound?.includes(frontierStart+i);
  const roadLines=roads.map(line=>'<polyline points="'+line.filter((_,k)=>k%2===0 || k===line.length-1).map(p=>p.x+','+p.y).join(' ')+'"/>').join('');
  const outline=(i:number)=>Array.from({length:92},(_,k)=>{
    const a=2*Math.PI*k/92,d=rim(i,a);
    return Math.round(regions[i].x+Math.cos(a)*d)+','+Math.round(regions[i].y+Math.sin(a)*d);
  }).join(' ');
  const pass=f.resting;
  const {x,y}=f.hero;
  return `<button class="btn" data-action="town" data-arg1="north">↑ Златоград и северные земли</button>
    <svg viewBox="-6150 770 12500 12400" class="southern-map" aria-label="Южный предел" role="img">
      <g fill="none" stroke="#424c42" stroke-width="370" stroke-linecap="round" stroke-linejoin="round">${roadLines}</g>
      ${regions.map((r,i)=>`<polygon points="${outline(i)}" fill="#${r.land.toString(16)}" stroke="${f.destination===i+frontierStart?'#95fff4':'#857a61'}" stroke-width="55"/>`).join('')}
      <g fill="none" stroke="#dbc294" stroke-width="55" stroke-dasharray="112 72">${roadLines}</g>
      <text x="450" y="1460">Златоград</text>
      ${regions.map((r,i)=>`<g transform="translate(${r.x} ${r.y})">
        <path d="M0 -180L135 0 0 180 -135 0Z" fill="${found(i)?'#8af8ea':'#e2cb94'}" stroke="#172330" stroke-width="42"/>
        <text y="${i===5?540:-320}">${r.name}</text>
        <text y="${i===5?-320:500}" class="range">ур. ${r.level}</text>
      </g>`).join('')}
      <circle cx="${x}" cy="${Math.max(y,1830)}" r="141" fill="white" stroke="#167579" stroke-width="66"/>
    </svg>
    <p class="statline">Белая точка — герой. Подойди к камню в центре области, чтобы открыть его. Вне боя у камня или в городе можно перейти к любому открытому камню.</p>
    <div class="row"><b>Открыто · ${f.state.stonesFound?.length??0} / ${regions.length}</b>
      ${f.destination!==undefined?'<button class="btn small" data-action="route" data-arg1="-1">Убрать путь</button>':''}</div>
    ${y>1920?`<button class="btn" data-action="route" data-arg1="0">Златоград · пешком</button>
      ${pass?'<button class="btn gold" data-action="town" data-arg1="cross" data-arg2="0">Перейти в Златоград</button>':''}`:''}
    ${regions.map((r,i)=>{
      const lord=wardens.findIndex(w=>w.zone===i),b=wardens[lord];
      const id=frontierStart+i;
      const wins=f.state.wardens?.[firstWarden+lord]??0;
      return `<section class="card region">
        <div class="row"><b>${found(i)?'◆ ':'◇ '}${r.name}</b><span style="color:${r.level>f.state.level?'#f4957f':'#a7d8ba'}">ур. ${r.level}</span></div>
        <p class="statline">${r.hint}</p>
        ${b?`<p>Босс южнее камня · с ур. ${b.level}<br>${findItem(b.item)!.name} · гарантия через ${4-wins%4} поб.</p>`:''}
        <div class="row"><button class="btn" data-action="route" data-arg1="${id}">Путь к камню</button>
        ${found(i) && pass?`<button class="btn gold" data-action="town" data-arg1="cross" data-arg2="${id}">Перейти</button>`:''}</div></section>`;
    }).join('')}`;
}
