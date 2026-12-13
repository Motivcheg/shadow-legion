import { careers,promote } from '../domain/mastery';
import type { Field } from '../domain/field';
import { inTown } from '../domain/atlas';
import { available, learn, paths, rank } from '../domain/talents';
import { persist } from '../services/save';
import { el, show } from './router';

export function openTalents(f:Field){
  const s=f.state;
  const town=()=>inTown(f.hero) && f.hp>0;
  const render=()=>{
    el('town-title').textContent='Таланты · Очки '+available(s);
    const body=el('town-body');
    const rankNow=s.profession??0,career=careers[s.cls];
    body.innerHTML=`<section class="card"><b>Профессия · ${rankNow?career[rankNow-1]:'Ученик'}</b>
      <p>Ур. 20 · ${career[0]} — ${career[2]} ×2,7<br>Ур. 30 · ${career[1]} — ${career[3]} ×4,1</p>
      ${rankNow<2?`<button id="promote" class="btn gold" ${town() && s.level>=20+rankNow*10?'':'disabled'}>Принять в городе · ${career[rankNow]}</button>`:''}</section><p class="talent-guide">${town()?'По очку за уровни со 2-го по 6-й. Изучай сверху вниз. Можно освоить только один финальный талант.':'Изучать и сбрасывать таланты можно в Златограде.'}</p>
      <div class="branches">${paths[s.cls].map((path,i)=>`<section>
        <h2>${path.name}</h2>
        ${path.nodes.map(([,name,info],j)=>{
          const learned=rank(s,i)>j;
          const ready=town() && available(s)>0 && rank(s,i)===j;
          return `<button data-branch="${i}" data-tier="${j}" class="${learned?'learned':''}" ${ready?'':'disabled'}>
            <b>${learned?'✓ ':ready?'＋ ':''}${name}</b>
            <span>${info}</span></button>`;
        }).join('')}
      </section>`).join('')}</div>
      <button class="btn" id="refund" ${town() && (rank(s,0)+rank(s,1))?'':'disabled'}>Сбросить бесплатно</button>`;
    show('screen-town');
    const button=body.querySelector<HTMLButtonElement>('#promote');
    if(button)button.onclick=()=>{if(town() && promote(s))save();};
    for(const node of body.querySelectorAll<HTMLButtonElement>('[data-branch]')){
      node.onclick=()=>{
        if(town() && learn(s,Number(node.dataset.branch),Number(node.dataset.tier)))save();
      };
    }
    el('refund').onclick=()=>{
      if(!town() || !confirm('Вернуть все очки талантов? Золото не требуется.'))return;
      s.talents=[0,0];
      f.shield=0;
      save();
    };
  };
  const save=()=>{f.refresh();persist(s);render();};
  render();
}
