import { frontierStart,regions } from '../domain/frontier';
import { wardens,firstWarden } from '../domain/threat';
import { findItem } from '../data/items';
import type { Field } from '../domain/field';

export function southPage(f:Field){
  const found=(i:number)=>f.state.stonesFound?.includes(frontierStart+i);
  const pass=f.resting;
  const {x,y}=f.hero;
  return `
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
