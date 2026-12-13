import { previewActor } from '../game/realm/actors';
import { icon } from './hunt';
import { careers } from '../domain/mastery';
import { available,training } from '../domain/talents';
import { bonuses, perkText, activeWeapon } from '../domain/forge';
// Экран персонажа: статы, снаряжение, классовые навыки. Только отображение:
// все расчёты — в domain/app, данные — в data.

import { persist } from '../services/save';
import { show, el } from './router';
import { getGame, statsOf, powerOf, needXp, gearOf, equippedOf, equipBonusStats } from '../app/state';
import { HEROES } from '../data/heroes';
import { findItem } from '../data/items';
import { ultimatePower } from '../domain/field';

function statRow(label: string, value: string | number): string {
  return `<div class="row"><span class="muted">${label}</span><b>${value}</b></div>`;
}

export function openHero(): void {
  show('screen-hero');
  const s = getGame();
  const def = HEROES[s.cls];
  const id = 'hero_' + s.cls;
  const st = statsOf(id);
  const g = gearOf(id);
  const need = needXp();
  const pct = Math.min(100, Math.round((s.xp / need) * 100));
  const w=activeWeapon(s);
  const perks=bonuses(w);
  const build=training(s);
  const speed=st.spd*(1+(perks.haste+build.haste)/100);
  const crit=build.crit+perks.crit;
  const dps=Math.round(st.atk*speed*(1+.006*crit));
  const parts: string[] = [];

  parts.push(`<div class="card">
    <div class="row">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="portrait" style="background:${st.color}"></div>
        <div><b style="color:var(--gold)">${def.name}</b><div class="statline">${def.cls}</div></div>
      </div>
      <div style="text-align:right"><b>Ур. ${s.level}</b><div class="statline">Сила: ${powerOf(id)}</div></div>
    </div>
    <div class="xpbar"><i style="width:${pct}%"></i></div>
    <p class="statline">${s.level>=50?'Максимальный уровень':'Опыт '+s.xp+' / '+need}</p>
  </div>`);

  const worn=equippedOf();
  parts.push(`<div class="paperdoll"><canvas id="doll" width="300" height="360" aria-label="Герой"></canvas><div>
    ${(['w','a','t'] as const).map((slot,i)=>{
      const item=findItem(worn[slot]??'');
      return `<button data-action="openInventory" style="color:${item?.color??'#dfc99e'}">${icon(item?.id??[s.cls,'worn_mail','wooden_charm'][i])}<span>${['Оружие','Броня','Амулет'][i]}<br>${item?.name??(i?'Пусто':s.cls==='mage'?'Посох ученика':s.cls==='ranger'?'Учебный лук':'Учебный клинок')}${i===0?' +'+w.level:''}</span></button>`;
    }).join('')}</div></div>
    <p class="statline">Ур. 5 · Выпад ×1,28　 Ур. 10 · Сектор 90°　 Ур. 15 · Ульта</p>
    <p>${s.profession?careers[s.cls][s.profession-1]:'Ученик'} · профессии на 20 и 30 ур.</p>`);
  parts.push(`<button class="btn gold" data-action="talents">Профессии и таланты · Свободно очков ${available(s)}</button>`);
  if(s.voyage?.ray!==undefined)parts.push(`<div class="card"><div class="row"><b>Спутник · Скатёнок</b>
    <button class="btn small" id="ray-toggle">${s.voyage.ray?'Оставить дома':'Позвать'}</button></div>
    <p class="statline">За победу без попаданий Левиафана. Сопровождает героя и не участвует в бою.</p></div>`);
  parts.push(`<div class="card"><b>Статы</b>
    ${statRow('Здоровье', st.hp)}
    ${statRow('Атака', st.atk)}
    ${statRow('Защита', st.def)}
    ${statRow('Скорость', speed.toFixed(2) + ' уд/с')}
    ${statRow('Шанс крита',crit+'%')}
    ${statRow('Вампиризм',perks.leech+'%')}
    ${statRow('Оценка урона/сек', dps)}
  </div>`);

  const eq = equippedOf();
  const bonus = equipBonusStats();
  const slotRow = (label: string, slot: 'w' | 'a' | 't'): string => {
    const itemId = eq[slot];
    const item = itemId ? findItem(itemId) : undefined;
    return `<div class="row"><span class="muted">${label}</span><b style="color:${item ? item.color : 'inherit'}">${item ? item.name : slot === 'w' ? 'Стартовое оружие' : 'пусто'}</b>
      ${item ? `<button class="btn small" data-action="unequip" data-arg1="${slot}">Снять</button>` : ''}</div>`;
  };

  parts.push(`<div class="card"><b>Экипировка</b>
    ${slotRow('Оружие', 'w')}
    <p class="perk">${perkText(w)}</p>
    ${slotRow('Броня', 'a')}
    ${slotRow('Амулет', 't')}
    <p class="statline">Бонус предметов: Атака +${bonus.atk} · Здоровье +${bonus.hp} · Защита +${bonus.def}</p>
    <p class="statline">Надевается из сумки (иконка 🎒), снятое возвращается в сумку.</p>
  </div>`);

  parts.push(`<div class="card"><b>Снаряжение</b>
    ${statRow('Оружие', '+' + g.w + ' (урон +6% за уровень)')}
    ${statRow('Броня', '+' + g.a + ' (HP +6%, защита +2 за уровень)')}
    <p class="statline">Заточка за руны в кузнице. Первый слот талисмана открыт сразу.</p>
  </div>`);

  parts.push(`<div class="card"><b>Навыки</b>
    <div class="skill"><b>Базовая атака</b><div class="statline">Удар по выбранной или ближайшей цели. Ярость +${build.attackRage} за удар, +${build.hitRage} за попадание врага.</div></div>
    ${def.skill2 ? `<div class="skill"><b>${def.skill2.name}</b><div class="statline">${s.cls==='mage'?'Обездвиживание на '+build.root+' с':s.cls==='ranger'?'Урон залпа 180%':'Урон 220%'}. Перезарядка ${build.cooldown} с.</div></div>` : ''}
    <div class="skill"><b>${def.skill.name}</b><div class="statline">Урон по области ${Math.round(ultimatePower[s.cls]*100)}% атаки с учётом пассивных эффектов. Ульта: требует 100 ярости.</div></div>
    ${def.passive ? `<div class="skill"><b>${def.passive.name} (пассивно)</b><div class="statline">${def.passive.txt}</div></div>` : ''}
  </div>`);

  el<HTMLElement>('hero-body').innerHTML = parts.join('');
  const canvas=el<HTMLCanvasElement>('doll');
  if(canvas.getContext){
    const c=canvas.getContext('2d')!;
    const mesh=previewActor(s.cls,st.color,0,worn,true).data;
    const faces=[];
    for(let i=0;i<mesh.length;i+=18)faces.push(i);
    const depth=(i:number)=>mesh[i+1]+mesh[i+7]+mesh[i+13]+.18*(mesh[i+2]+mesh[i+8]+mesh[i+14]);
    for(const i of faces.sort((a,b)=>depth(a)-depth(b))){
      c.beginPath();
      for(const j of [i,i+6,i+12])c.lineTo(150+(mesh[j]-450)*3.1,324-mesh[j+2]*3.1+(mesh[j+1]-1395)*.55);
      c.closePath();
      c.fillStyle=c.strokeStyle='rgb('+mesh.slice(i+3,i+6).map(v=>Math.round(v*270)).join(',')+')';
      c.lineWidth=.9;c.fill();c.stroke();
    }
  }
  if(s.voyage?.ray!==undefined)el('ray-toggle').onclick=()=>{
    s.voyage!.ray=!s.voyage!.ray;
    persist(s);
    openHero();
  };
}
