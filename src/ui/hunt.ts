import { designs,resources,craftMaterials } from '../domain/workshop';
import { getGame, previewEquipment, salvage, salvageValue } from '../app/state';
import { findItem, equipmentLock,classLabel,rewardId,itemStatLine, RARITY_LABEL, SLOT_LABEL } from '../data/items';
import { bonuses, perkText, perkLabels, activeWeapon, enhance, forge, keys, offer, sockets, stones, supplies, toggleStone, type Stone } from '../domain/forge';
import { exchange, recipes, patterns } from '../domain/hunt';
import { persist } from '../services/save';
import { show, el } from './router';

const shapes:Record<string,string>={
  ranger:'M6 4 Q37 4 36 34 L6 4 M7 33L33 7 M23 8L33 7L32 17 M4 28L12 36',
  mage:'M7 36L25 18 M21 15L22 7L31 4L36 12L29 20Z M19 16L26 23 M10 28L14 32',
  cinder:'M20 3L33 24L26 36H14L7 24Z M20 17L25 28L20 32L15 28Z',
  echo:'M4 7L14 4L20 12L26 4L36 7L31 17V30L20 37L9 30V17Z M12 17L20 24L28 17',
  tribute:'M20 2L34 16L20 38L6 16Z M6 16H34 M20 2V38',
  ossuary:'M11 5H29L35 11V23L28 25V34H12V25L5 23V11Z M9 15H16V21H9Z M24 15H31V21H24Z M17 29V35 M23 29V35',
  ember_tooth:'M6 33Q31 27 30 4L36 12Q37 33 6 33Z M9 25L17 35 M21 21L29 14',
  requiem:'M4 5L20 16L36 5 M20 11L31 23L20 36L9 23Z M14 23L20 17L26 23L20 29Z',
  regalia:'M4 6L17 10L20 17L23 10L36 6L31 23L28 34L12 34L9 23Z M8 16L20 25L32 16 M12 25L20 30L28 25',
  tide_shell:'M5 8 13 5 20 12 27 5 35 8 32 19 28 17 26 32 20 36 14 32 12 17 8 19Z M12 14 20 20 28 14 M14 23 20 28 26 23',
  storm_eye:'M6 4 Q10 13 20 13 T34 4 M20 12 34 22 20 36 6 22Z M13 22Q20 11 27 22Q20 33 13 22Z M20 18V26',
  wave_breaker:'M5 35 24 16 21 9 36 4 31 19 24 16 M12 21Q19 27 26 22L20 30Z M8 27 14 33',
  root_crown:'M5 10 13 19 20 6 27 19 35 10 31 30 9 30Z M8 25H32 M20 30V36 M14 30 10 36 M26 30 30 36',
  frost_heart:'M4 13 12 5 28 5 36 13 20 36Z M4 13H36 M12 5 16 13 20 36 24 13 28 5 M16 13 20 6 24 13',
  rust_blade:'M8 28 26 6 34 5 32 14 13 32Z M5 22 19 35 M4 36 11 29',
  bone_dagger:'M8 32 Q23 28 31 5 Q35 24 14 35Z M5 25 16 36',
  moon_lance:'M4 36 26 14 M15 17 34 4 28 23 25 14Z M13 22 19 28',
  void_reaver:'M6 34 17 22 16 15 34 4 25 23 18 23 8 36Z M6 18 21 33',
  ash_blade:'M6 34 12 26 10 18 21 17 20 10 35 4 28 20 22 20 19 29Z M5 22 18 35',
  wooden_charm:'M5 5 Q20 31 35 5 M20 15 29 24 20 35 11 24Z M20 21V28',
  wolf_fang:'M6 5 20 14 34 5 M13 14 27 14 Q28 26 14 36 Q20 24 13 14Z',
  worn_mail:'M5 11 14 5 Q20 15 26 5 L35 11 32 20 29 18 29 34 11 34 11 18 8 20Z M12 24H28',
  shadow_plate:'M4 6 18 12 20 20 22 12 36 6 32 20 28 32 20 36 12 32 8 20Z M10 22 20 28 30 22',
  twilight_aegis:'M4 9 20 4 36 9 Q35 30 20 36 Q5 29 4 9Z M20 9 27 19 20 30 13 19Z',
};
export function icon(id:string) {
  if(id.startsWith('mage_') || id.startsWith('ranger_'))id=findItem(id)?.slot==='a'?id.slice(id.indexOf('_')+1):id.split('_')[0];
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${shapes[id.startsWith('arm_')?id.split('_')[1]:id] ?? shapes.rust_blade}"/></svg>`;
}

export function bagItems() {
  const s=getGame(), f=forge(s);
  const items=f.weapons.filter(w=>w.uid!==f.active && w.id!=='starter')
    .map(w=>({id:w.id,uid:w.uid,badge:'+'+w.level}));
  for(const [id,n] of Object.entries(s.inventory ?? {})) {
    const d=findItem(id);
    if(d && d.slot!=='w' && n>0) items.push({id,uid:0,badge:n>1?'×'+n:''});
  }
  return items;
}

let filter='all';
const resourceIcon=(i:number)=>'<span class="ore">'+['⬟','◈','◆','♥','✹'][i]+'</span>';
export function openInventory() {
  const s=getGame(), f=forge(s), stock=supplies(s);
  const tabs=[['all','Всё'],['w','Оружие'],['a','Броня'],['t','Бижутерия'],['r','Ресурсы'],['q','Задания']];
  const slots=bagItems().filter(e=>filter==='all'||findItem(e.id)?.slot===filter).map(({id,uid,badge})=>{
    const d=findItem(id)!;
    return `<button class="bag-slot" style="--grade:${d.color}" aria-label="${d.name} ${badge}"
      data-action="inspect" data-arg1="${id}" data-arg2="${uid}">${icon(id)}<small class="required">${d.required??1}</small><span>${badge}</span></button>`;
  });
  if(filter==='all'||filter==='r')resources.forEach((r,i)=>slots.push('<div class="material">'+resourceIcon(i)+'<small>'+r+'</small><b>×'+(s.materials?.[r]??0)+'</b></div>'));
  if(filter==='q'||filter==='all'){
    if(s.caravan==='deliver')slots.push('<div class="material">▤ Груз обоза</div>');
    for(const seal of s.expedition?.seals??[])slots.push('<div class="material">✧ Печать '+seal+'</div>');
  }
  const count=Math.max(36,Math.ceil(slots.length/6)*6);
  el('inventory-body').innerHTML=`<div class="row"><b>${s.gold} золота · Рун ${stock.runes}</b>
    <small>Торговля и заточка в городе</small></div>
    <div class="tabs">${tabs.map(([k,t])=>'<button class="btn small" data-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+t+'</button>').join('')}</div>
    <p class="statline">${filter==='q'&&!slots.length?'Здесь появятся печати и груз обоза.':slots.length?'Нажми или удерживай предмет, чтобы открыть его свойства.':'Сумка пуста. Ищи добычу за городом.'}</p>
    <div class="bag-grid">${slots.join('')}${'<i></i>'.repeat(count-slots.length)}</div>
    <div class="card">${resources.map(r=>r+' ×'+(s.materials?.[r]??0)).join(' · ')}</div>
    <div class="card"><b>Талисманы</b><p>${keys.map(k=>stones[k][0]+' ×'+f.gems[k]).join(' · ')}</p>
    <p class="statline">Знаки кузнеца · ${f.marks} · Осколки · ${f.shards} · Жемчуг · ${s.voyage?.pearls??0}</p></div>`;
  el('inventory-body').querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter!;openInventory();});
  show('screen-inventory');
  for(const slot of document.querySelectorAll<HTMLButtonElement>('#inventory-body .bag-slot')) {
    let timer:number|undefined;
    const cancel=()=>window.clearTimeout(timer);
    slot.onpointerdown=e=>{
      slot.setPointerCapture(e.pointerId);
      const {clientX,clientY}=e;
      slot.onpointermove=p=>{if(Math.hypot(p.clientX-clientX,p.clientY-clientY)>8) cancel();};
      timer=window.setTimeout(()=>slot.click(),450);
    };
    slot.onpointercancel=slot.onpointerup=slot.onpointerleave=cancel;
    slot.oncontextmenu=e=>e.preventDefault();
  }
}

function comparison(id:string,uid:number) {
  const stats=previewEquipment(id,uid);
  if(!stats) return '';
  const s=getGame(), slot=findItem(id)!.slot;
  const current=s.equipped?.[slot];
  const weapon=slot==='w' ? activeWeapon(s) : undefined;
  const title=current ? findItem(current)?.name : weapon?'Стартовое оружие':'Пустой слот';
  const labels={power:'Сила',atk:'Атака',hp:'Макс. ОЗ',def:'Защита'};
  const candidate=forge(s).weapons.find(w=>w.uid===uid);
  const extra:string[]=[];
  if (candidate && weapon) {
    for(const key of Object.keys(perkLabels) as (keyof typeof perkLabels)[]) {
      const from=bonuses(weapon)[key], to=bonuses(candidate)[key], diff=to-from;
      if(from || to) extra.push(`<tr><th>${perkLabels[key]}</th><td>${from}%</td><td>${to}%</td>
        <td class="${diff>0?'gain':diff<0?'loss':''}">${diff>0?'+'+diff:diff||'—'}</td></tr>`);
    }
  }
  const rows=(Object.keys(labels) as (keyof typeof labels)[]).map(key=>{
    const from=stats.before[key], to=stats.after[key], diff=to-from;
    return `<tr><th>${labels[key]}</th><td>${from}</td><td>${to}</td>
      <td class="${diff>0?'gain':diff<0?'loss':''}">${diff>0?'+'+diff:diff||'—'}</td></tr>`;
  });
  return `<div class="compare"><small>Сейчас · ${title}${weapon?' +'+weapon.level:''}</small>
    ${weapon?.gems.length?'<p>На текущем оружии · '+weapon.gems.map(k=>stones[k][0]).join(' · ')+'</p>':''}
    <table><thead><tr><th>Герой</th><th>Сейчас</th><th>После</th><th>Разница</th></tr></thead>
    <tbody>${rows.join('')}${extra.join('')}</tbody></table>
    ${extra.length?'<small>Сила не учитывает особые свойства оружия.</small>':''}</div>`;
}

export function inspect(id:string,uid:number) {
  const d=findItem(id), f=forge(getGame());
  const w=f.weapons.find(item=>item.uid===uid && item.id===id);
  if(!d || (d.slot==='w' && !w)) return;
  const args=`data-arg1="${id}" data-arg2="${uid || ''}"`;
  const lock=equipmentLock(d,getGame());
  const box=el<HTMLDialogElement>('item-sheet');
  box.innerHTML=`<div class="row"><b style="color:${d.color}">${d.name} ${w?'+'+w.level:''}</b>
    <button class="btn small" data-action="closeItem">Закрыть</button></div>
    <p>${d.family?d.family+' · '+classLabel(d)+' · ур. '+d.required:SLOT_LABEL[d.slot]+' · '+classLabel(d)} · ${RARITY_LABEL[d.rarity]}</p>
    <p>${itemStatLine(d)}</p>
    ${w && perkText(w)?'<p class="perk">'+perkText(w)+'</p>':''}
    ${comparison(id,uid)}
    ${w?`<p>Атака от заточки +${w.level*6}% · Гнёзда ${w.gems.length}/${sockets(w)}</p>
      <p>${w.gems.map(k=>stones[k][0]).join(' · ')}</p>`:''}
    <button class="btn gold" data-action="equipItem" ${args} ${lock?'disabled':''}>${lock||'Надеть'}</button>
    <p class="statline">У купца · ${d.sell} золота</p>
    ${salvageValue(id)?`<button class="btn" data-action="salvage" ${args}>Разобрать · Осколки +${salvageValue(id)}</button>`:''}`;
  if (!box.open) box.showModal();
  box.scrollTop=0;
}

export function dismantle(id:string,uid?:number) {
  const item=findItem(id);
  const w=forge(getGame()).weapons.find(w=>w.uid===uid && w.id===id);
  const warning=(w?.level?' Заточка +'+w.level+' исчезнет.':'')+(w?.gems.length?' Талисманы вернутся в сумку.':'');
  if(!item || !confirm('Разобрать «'+item.name+'»? Получишь осколки ×'+salvageValue(id)+'.'+warning+' Восстановить вещь нельзя.')) return;
  if(salvage(id,uid,true)) {
    persist(getGame());
    openInventory();
  }
}

let selected=0;
export function openForge(uid=forge(getGame()).active,notice='') {
  const s=getGame(), f=forge(s), stock=supplies(s);
  const plan=offer(s,uid);
  if(!plan) return;
  selected=uid;
  const {weapon:w,level,cost,chance}=plan;
  const title=w ? findItem(w.id)?.name ?? 'Стартовое оружие' : 'Броня героя';
  const space=w && sockets(w)>w.gems.length;
  const expanded=Array.from(el('forge-body').querySelectorAll('details[open] summary')).map(s=>s.textContent);
  el('forge-body').innerHTML=`<div class="row">
    <button class="btn small" data-action="openForge">Моё оружие</button>
    <button class="btn small" data-action="openForge" data-arg1="0">Броня</button>
    </div>
    <details class="forge-select"><summary>Выбрать оружие из сумки</summary>
      ${f.weapons.filter(item=>item.uid!==f.active && item.id!=='starter').map(item=>
        `<button class="btn" data-action="openForge" data-arg1="${item.uid}">${findItem(item.id)!.name} +${item.level} · ${perkText(item)} ${item.gems.map(k=>stones[k][0]).join(' · ')}</button>`
      ).join('') || '<p>В сумке нет оружия</p>'}
    </details>
    <div class="card sel"><b style="color:${w?findItem(w.id)?.color??'white':'inherit'}">${title} +${level}</b> ${w && uid!==f.active?'· из сумки':''}
    ${w && w.id!=='starter'?'<p>'+classLabel(findItem(w.id)!)+' · '+RARITY_LABEL[findItem(w.id)!.rarity]+' · ур. '+findItem(w.id)!.required+'</p>':''}
    <p>${w?'Атака':'Здоровье'} +${level*6}%${w?'':' · Защита +'+2*level}</p>
    ${w && perkText(w)?'<p class="perk">'+perkText(w)+'</p>':''}
    <p>Рун заточки · ${stock.runes}</p>
    ${chance?`<button class="btn gold" data-action="enhance" ${stock.runes<cost?'disabled':''}>Заточить до +${level+1} · ${chance}% · Рун ${cost}</button>
    <p class="statline">${stock.runes<cost?'Не хватает рун. ':''}${w && w.id!=='starter'?'Без изменений '+(100-chance-plan.destroy-plan.reset)+'% · Сброс до +0 '+plan.reset+'% · Уничтожение '+plan.destroy+'%. Талисманы вернутся.':'При неудаче теряются только руны, шанс растёт на 5 п. п.'}</p>`:'<p>Достигнут предел заточки</p>'}
    <strong role="status">${notice}</strong></div>
    ${w?`<h2>Талисманы · ${w.gems.length}/${sockets(w)}</h2>
    <p class="statline">Каждый пятый враг даёт талисман. До следующего · ${5-stock.kills%5}. Снятие бесплатно. Второе гнездо у редких и эпических на +3, третье у эпических на +5.</p>
    ${keys.map(k=>{
      const inSlot=w.gems.includes(k);
      return `<div class="card"><b>${stones[k][0]} ×${f.gems[k]}</b> ${inSlot?'· Вставлен':''}
        <p class="statline">${stones[k][1]}</p>
        <button class="btn" data-action="socket" data-arg1="${k}" ${!inSlot && (!space || !f.gems[k])?'disabled':''}>
          ${inSlot?'Снять':!space?'Сначала освободи гнездо':f.gems[k]?'Вставить':'Найди на охоте'}</button>
        ${f.shards>=recipes.shards?`<button class="btn small" data-action="craft" data-arg1="${k}">Создать за ${recipes.shards} осколков</button>`:''}</div>`;
    }).join('')}`:''}
    <h2>Мастерская · ур. ${s.level}</h2>
    <p class="statline">Железо, шкуры и янтарь падают с разных врагов. Сердца дают элитные враги, ядра — боссы. Золотой и багровый грейды с 25-го уровня.</p>
    ${(['w','a','t'] as const).map(slot=>'<details class="card"><summary>'+SLOT_LABEL[slot].toUpperCase()+'</summary>'+designs(s).filter(d=>findItem(d.id)?.slot===slot).map(({id,cost})=>{
      const d=findItem(id)!;
      return `<div class="card"><b class="recipe" style="color:${d.color}">${icon(id)}${d.name} · ${itemStatLine(d)}</b>
        <p>${cost.map((n,i)=>n?resourceIcon(i)+resources[i]+' '+(s.materials?.[resources[i]]??0)+'/'+n:'').filter(Boolean).join(' · ')}</p>
        <button class="btn" data-action="craft" data-arg1="mat:${id}" ${cost.some((n,i)=>n>(s.materials?.[resources[i]]??0))?'disabled':''}>Создать</button></div>`;
    }).join('')+'</details>').join('')}
    <h2>Создание за осколки</h2>
    <p class="statline">Осколки · ${f.shards} · Золото · ${s.gold}. Разбирай вещи в сумке. У нового оружия одно случайное свойство, у эпического — два.</p>
    ${patterns.map(p=>{
      const item=findItem(rewardId(p.id,s.cls))!;
      return `<div class="card"><b style="color:${item.color}">${item.name}</b>
        <p class="statline">${itemStatLine(item)}</p>
        <button class="btn" data-action="craft" data-arg1="${p.id}" ${f.shards<p.shards || s.gold<p.gold?'disabled':''}>Создать · Осколки ${p.shards} · Золото ${p.gold}</button></div>`;
    }).join('')}
    <div class="card"><b>${findItem(rewardId('ash_blade',s.cls))!.name}</b> · ${itemStatLine(findItem('ash_blade')!)}
    <button class="btn" data-action="craft" data-arg1="ash_blade" ${f.marks<recipes.marks?'disabled':''}>Заказать · ${f.marks}/${recipes.marks} знаков</button></div>`;
  for(const d of el('forge-body').querySelectorAll('details'))if(expanded.includes(d.querySelector('summary')?.textContent??''))d.open=true;
  show('screen-forge');
  if(!notice || notice==='Предмет создан') el('screen-forge').scrollTop=0;
}

export function forgeAction(id:string,insert:boolean) {
  let message='';
  if(id==='enhance'){
    const p=offer(getGame(),selected);
    if(!p)return;
    if((p.reset || p.destroy) && !confirm('Заточить «'+findItem(p.weapon!.id)!.name+' +'+p.level+'»? Сброс '+p.reset+'%, уничтожение '+p.destroy+'%. Талисманы вернутся.'))return;
    const result=enhance(getGame(),selected);
    if(result===null) return;
    if(!offer(getGame(),selected)){selected=forge(getGame()).active;message='Оружие уничтожено. Талисманы возвращены.';}
    else message=result?'Успех! Уровень вырос.':p.weapon && p.weapon.level<p.level?'Сброс до +0. Талисманы возвращены.':'Неудача. Уровень сохранён.';
  } else {
    if(!(insert?toggleStone(getGame(),id as Stone,selected):id.startsWith('mat:')?craftMaterials(id.slice(4)):exchange(id))) return;
    message=insert?'Гнёзда обновлены':'Предмет создан';
  }
  persist(getGame());
  openForge(selected,message);
}
