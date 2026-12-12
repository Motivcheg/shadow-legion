import { getGame } from '../app/state';
import { findItem, itemStatLine } from '../data/items';
import { inTown } from '../domain/atlas';
import type { Field } from '../domain/field';
import { forge, perkText, stones, type Weapon } from '../domain/forge';
import { deposit, withdraw, quoteSale, sellBatch } from '../domain/town';
import { persist } from '../services/save';
import { bagItems, icon } from './hunt';
import { el, show } from './router';

type Entry={id:string;weapon?:Weapon;count?:number};
function bag(){
  const s=getGame(), weapons=new Map(forge(s).weapons.map(w=>[w.uid,w]));
  return bagItems().map(({id,uid})=>({id,weapon:weapons.get(uid),count:uid?1:s.inventory![id]}));
}
function title({id,weapon:w}:Entry){
  return findItem(id)!.name+(w?' +'+w.level:'');
}
function description(entry:Entry){
  const w=entry.weapon;
  return [title(entry),itemStatLine(findItem(entry.id)!),w && perkText(w),w?.gems.map(k=>stones[k][0]).join(', ')].filter(Boolean).join(' · ');
}
function slot(entry:Entry){
  const {id,weapon,count}=entry;
  const badge=weapon?'+'+weapon.level:count && count>1?'×'+count:'';
  return `<button class="bag-slot" style="--grade:${findItem(id)!.color}" aria-label="${description(entry)}" aria-pressed="false">${icon(id)}<span>${badge}</span></button>`;
}

function tradePanel(name:string,html:string){
  el('town-title').textContent=name;
  el('town-body').innerHTML=html;
  show('screen-town');
  el('screen-town').scrollTop=0;
}

export function openSales(field:Field,notice='Отметь вещи. Каждая ячейка — один предмет.'){
  const items=bag().flatMap(item=>Array.from({length:item.count},()=>({...item,count:1})));
  const selected=new Set<number>();
  tradePanel('Продажа · '+getGame().gold+' зол.',`<div class="sale-head">
    <div class="row"><button class="btn small" data-action="town" data-arg1="shop">К покупкам</button>
    <button class="btn gold" id="sell-all" disabled>Продать · 0</button></div>
    <p id="trade-note" role="status">${notice}</p></div>
    ${items.length?'<div class="bag-grid" id="sale-grid">'+items.map(slot).join('')+'</div>':'<p>Сумка пуста</p>'}`);
  const chosen=()=>[...selected].map(i=>({id:items[i].id,uid:items[i].weapon?.uid??0}));
  const submit=el<HTMLButtonElement>('sell-all');
  document.querySelectorAll<HTMLButtonElement>('#sale-grid button').forEach((button,i)=>{
    button.onclick=()=>{
      if(selected.has(i)) selected.delete(i); else selected.add(i);
      button.setAttribute('aria-pressed',String(selected.has(i)));
      const price=quoteSale(chosen())?.gold??0;
      submit.disabled=!price;
      submit.textContent='Продать ('+selected.size+') · '+price+' зол.';
      el('trade-note').textContent=description(items[i])+' · '+findItem(items[i].id)!.sell+' зол.';
    };
  });
  submit.onclick=()=>{
    const list=chosen(), quote=quoteSale(list);
    if(!quote || !field.hp || !inTown(field.hero)) return;
    const warning=(quote.improved?'\nЗаточка будет потеряна у '+quote.improved+' шт.':'')+
      (quote.gems?'\nВ сумку вернутся талисманы ×'+quote.gems:'');
    const names=[...selected].map(i=>title(items[i]));
    const summary=names.slice(0,6).join(', ')+(names.length>6?' и ещё '+(names.length-6):'');
    if(!confirm('Продать '+list.length+' шт. за '+quote.gold+' золота?\n'+summary+warning+'\nОтменить продажу нельзя.')) return;
    if(sellBatch(list,true)){
      persist(getGame());
      openSales(field,'Продано · '+list.length+' шт.   Золото +'+quote.gold);
    }
  };
}

export function openStorage(field:Field){
  const pages=[0,0];
  const size=12;
  const names=['Склад','Сумка'];
  function draw(message='Перетащи вещь между сетками или коснись её и нажми кнопку переноса.'){
    const s=getGame(), groups:Entry[][]=[s.vault??[],bag()];
    const chunks=groups.map((list,i)=>{
      pages[i]=Math.min(pages[i],Math.max(0,Math.ceil(list.length/size)-1));
      return list.slice(pages[i]*size,pages[i]*size+size);
    });
    tradePanel('Склад Камнеграда',`<div class="storage">${chunks.map((chunk,i)=>`
      <section class="storage-zone">
        <div class="row"><b>${names[i]} · ${groups[i].length}</b>
          ${groups[i].length>size?`<div><button class="page" aria-label="Назад" ${pages[i]?'':'disabled'}>‹</button>
          ${pages[i]+1}/${Math.ceil(groups[i].length/size)}
          <button class="page" aria-label="Далее" ${(pages[i]+1)*size>=groups[i].length?'disabled':''}>›</button></div>`:''}</div>
        <div class="bag-grid">${chunk.map(slot).join('')}${'<i></i>'.repeat(size-chunk.length)}</div>
      </section>`).join('')}</div>
      <p id="trade-note" role="status">${message}</p><button id="transfer" class="btn gold" hidden></button>`);
    const zones=Array.from(document.querySelectorAll<HTMLElement>('.storage-zone'));
    const transfer=el<HTMLButtonElement>('transfer');
    let dragging=false;
    zones.forEach((zone,i)=>{
      zone.querySelectorAll<HTMLButtonElement>('.page').forEach((button,j)=>{
        button.onclick=()=>{pages[i]+=j?1:-1;draw();};
      });
      zone.querySelectorAll<HTMLButtonElement>('.bag-slot').forEach((button,j)=>{
        const entry=chunks[i][j];
        const move=()=>{
          if(!field.hp || !inTown(field.hero)) return;
          const ok=i?deposit(entry.id,entry.weapon?.uid??0):withdraw(pages[i]*size+j);
          if(!ok) return;
          persist(s);
          if(i) pages[0]=Math.floor((s.vault!.length-1)/size);
          else pages[1]=Math.floor(bag().findIndex(b=>b.id===entry.id && b.weapon?.uid===entry.weapon?.uid)/size);
          draw(names[1-i]+' · '+title(entry));
        };
        button.oncontextmenu=e=>e.preventDefault();
        button.onclick=()=>{
          zones.forEach(z=>z.querySelectorAll('.bag-slot').forEach(b=>b.setAttribute('aria-pressed',String(b===button))));
          el('trade-note').textContent=description(entry);
          transfer.hidden=false;
          transfer.textContent=i?'Положить на склад':'Забрать в сумку';
          transfer.onclick=move;
        };
        button.onpointerdown=e=>{
          if(dragging || e.button!==0 || !e.isPrimary) return;
          dragging=true;
          button.setPointerCapture(e.pointerId);
          const target=zones[1-i];
          let ghost:HTMLElement|undefined;
          const inside=(p:PointerEvent)=>{
            const r=target.getBoundingClientRect();
            return p.clientX>=r.left && p.clientX<=r.right && p.clientY>=r.top && p.clientY<=r.bottom;
          };
          button.onpointermove=p=>{
            if(p.pointerId!==e.pointerId) return;
            if(!ghost){
              if(Math.hypot(p.clientX-e.clientX,p.clientY-e.clientY)<7) return;
              ghost=button.cloneNode(true) as HTMLElement;
              ghost.classList.add('carried');
              ghost.setAttribute('aria-hidden','true');
              el('town-body').append(ghost);
            }
            ghost.style.left=p.clientX+'px';
            ghost.style.top=p.clientY+'px';
            target.classList.toggle('receiving',inside(p));
          };
          const end=(p:PointerEvent)=>{
            if(p.pointerId!==e.pointerId) return;
            button.onpointermove=button.onpointerup=button.onlostpointercapture=button.onpointercancel=null;
            dragging=false;
            target.classList.remove('receiving');
            ghost?.remove();
            if(ghost && p.type==='pointerup' && inside(p)) move();
          };
          button.onpointerup=button.onpointercancel=button.onlostpointercapture=end;
        };
      });
    });
  }
  draw();
}
