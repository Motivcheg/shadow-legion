import type { Battle } from '../domain/combat/engine';
import { labels, laneName } from '../domain/combat/orders';
import { el } from './router';

export function initCommands(b: Battle) {
  el('command-panel').hidden = false;
  el('target-list').innerHTML = b.side('R').map(u =>
    `<button id="mark-${u.id}" data-action="markTarget" data-arg1="${u.id}">${u.name}<small></small></button>`).join('');
}

function button(id: string, title: string, disabled: boolean, active = false) {
  const node = el<HTMLButtonElement>(id);
  if (node.textContent !== title) node.textContent = title;
  node.disabled = disabled;
  node.classList.toggle('selected', active);
}

export function paintCommands(b: Battle, paused: boolean, training: boolean) {
  const o = b.orders, h = b.units[0], d = o.danger;
  const text = (id: string, value: string) => {
    const node = el(id);
    if (node.textContent !== value) node.textContent = value;
  };
  button('pause-btn', paused ? 'В бой' : 'Пауза', false, paused);
  button('mode-btn', labels[o.mode], false, o.mode === 'manual');
  const focus = b.units.find(u => u.id === o.focus);
  for (const u of b.side('R')) {
    const node = el<HTMLButtonElement>('mark-' + u.id);
    node.disabled = !u.alive;
    node.classList.toggle('selected', u === focus);
    const pct = Math.ceil(100 * u.hp / u.maxHp);
    const label = node.querySelector('small')!;
    const value = u.alive ? pct + '% ОЗ' : 'Побеждён';
    if (label.textContent !== value) {
      label.textContent = value;
      node.style.setProperty('--hp', pct + '%');
    }
  }
  text('mark-label', focus ? 'Цель отряда · ' + focus.name + ' · нажми ещё раз для отмены' : 'Нажми на врага, чтобы направить на него обычные атаки');
  text('rage-label', h.alive ? 'Ярость ' + h.rage + ' / 100' + (h.stun ? ' · Оглушён' : '') : 'Герой пал · отряд продолжает бой');
  el('rage-fill').style.width = h.rage + '%';
  button('minor-btn', (h.skill2?.name ?? 'Навык') + (h.s2cd > 1 ? ' · ходов ' + (h.s2cd - 1) : ' · 60'),
    !o.canQueue(h,'minor'), o.queued === 'minor');
  button('ult-btn', h.skill.name + ' · 100', !o.canQueue(h,'ultimate'), o.queued === 'ultimate');
  button('rally-btn', o.rally > 0 ? 'Натиск ' + Math.ceil(o.rally) + ' с' : 'Натиск · 1', !o.canUse('rally'), o.rally > 0);
  button('ward-btn', d?.covered ? 'Под щитом' : 'Прикрыть · 1', !o.canUse('cover'), !!d?.covered);
  button('break-btn', 'Сорвать · 2', !o.canUse('interrupt'));
  text('orders-left', 'Приказы ' + o.points + '/2' + (o.points < 2 ? ' · +1 через ' + Math.ceil(o.cooldown) + ' с' : ''));
  text('fight-time', Math.floor(b.time) + ' / 120 с');
  const notice = el('threat');
  notice.classList.toggle('danger', !!d && !d.covered);
  notice.classList.toggle('safe', !!d?.covered || o.exposed > 0);
  const info = o.queued && h.alive ? 'На следующий ход · ' + (o.queued === 'minor' ? h.skill2?.name : h.skill.name)
    : o.mode === 'manual' ? 'Навыки героя и приказы ждут твоего решения'
    : o.mode === 'reserve' ? 'Герой копит 100 ярости · автозащита' : 'Навыки и прикрытие автоматические';
  text('threat', d ? (d.covered ? 'Защита · ' : 'Удар · ') + laneName(d.y) + ' · ' + d.left.toFixed(1) + ' с'
    : o.exposed > 0 ? 'Босс уязвим · +35% урона · ' + o.exposed.toFixed(1) + ' с'
    : paused ? (training ? 'Нажми «В бой». Когда линия загорится, нажми «Сорвать».' : 'Пауза · выбери цель, навык или приказ') : info);
}

export function report(b: Battle) {
  const o = b.orders;
  return `<details class="battle-report"><summary>Отчёт · ${b.time.toFixed(1)} с · приказов ${o.used}</summary>
    <p>Прикрытий ${o.blocks} · Прерываний ${o.interrupts}</p>
    <table><thead><tr><th>Отряд</th><th>Урон</th><th>Лечение</th><th>Щит</th></tr></thead>
    <tbody>${b.side('L').map(u => `<tr><td>${u.alive ? '' : '† '}${u.name}</td><td>${u.damageDone}</td><td>${u.healing}</td><td>${u.absorbed}</td></tr>`).join('')}</tbody></table>
    <small>Урон по здоровью от прямых атак, фактическое лечение и урон, поглощённый личным щитом.</small></details>`;
}
