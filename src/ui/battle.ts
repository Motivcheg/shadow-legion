import { initCommands, paintCommands, report } from './commands';
import { victory } from '../domain/legion';
import { persist } from '../services/save';
import type { Order, SkillChoice } from '../domain/combat/orders';
import { CombatClock } from '../domain/combat/clock';
import { playTime, isPaused } from '../services/lifecycle';
import { activeWeapon, stones, type Stone } from '../domain/forge';
import type { Hunt } from '../domain/hunt';
import { formation, position } from '../domain/formation';
import { arenaReward } from '../domain/campaign';
import { CH_NAMES, WAVES_PER_CH } from '../data/chapters';
import { needXp, getGame, statsOf, prefOf, addItem } from '../app/state';
import { rollLoot } from '../domain/inventory/loot';
import { findItem, RARITY_LABEL } from '../data/items';
import type { StatusDef } from '../data/types';
import type { Battle, CombatEvent, UnitSpec } from '../domain/combat/engine';
import { Battle as BattleClass } from '../domain/combat/engine';
import { spendCampaignRewards } from './menus';
import { openWorld } from './worldui';
import { HEROES } from '../data/heroes';
import { el, show } from './router';

interface BattleConfig {
  title: string;
  enemies: { name: string; hp: number; atk: number; def: number; spd: number; color: string;
    skill: { name: string; kind: string; mult: number; hits?: number; status?: StatusDef }; isBoss: boolean }[];
  reward: { gold: number; xp: number };
  training?: boolean;
  series?: { next?: () => void; summary: () => string; promoted: string[] };
  hunt?: Hunt;
  campaign?: boolean;
  boss?: boolean;
  onComplete(win: boolean): void;
}

let totals: Partial<Record<Stone, number>> = {};
let battle: Battle | null = null;
let cfg: BattleConfig | null = null;
let speed = 1;
let paused = false;
let nextPaint = 0;
let floaties: { x: number; y: number; vy: number; t: number; text: string; color: string }[] = [];
let effects: { x: number; y: number; r: number; t: number; color: string }[] = [];
let raf = 0;

const cv = () => el<HTMLCanvasElement>('cv');
const ctx = () => cv().getContext('2d') as CanvasRenderingContext2D;

function unitSpecFromStats(id: string, idx: number, passive?: string, pref?: 'front' | 'weakest'): UnitSpec {
  const st = statsOf(id);
  return { id, skill2: id.startsWith('hero_') ? HEROES[getGame().cls].skill2 : undefined,
    path: getGame().paths?.[id], stones: id.startsWith('hero_') ? activeWeapon(getGame()).gems : undefined, name: st.name, side: 'L', stats: st, ...position(idx), w: 24, passive, pref };
}

function enemySpec(idx: number): UnitSpec {
  if (!cfg) throw new Error('Конфигурация боя не задана');
  const e = cfg.enemies[idx];
  return {
    id: 'enemy_' + idx, name: e.name, side: 'R',
    stats: { name: e.name, cls: 'enemy', hp: e.hp, atk: e.atk, def: e.def, spd: e.spd, color: e.color, skill: { ...e.skill } as never },
    ...position([5, 2, 8, 4][idx], true), w: e.isBoss ? 32 : 24, isBoss: e.isBoss,
  };
}

export function startBattle(config: BattleConfig): void {
  floaties = [];
  effects = [];
  totals = {};
  cfg = config;
  const s = getGame();
  const cells = formation(s);
  const allyIds = ['hero_' + s.cls, ...s.mercs.filter((m): m is string => !!m)];
  const seed = Math.floor((Date.now() % 2147483647) || 1);
  const heroPassive = HEROES[s.cls].passive?.kind;
  battle = new BattleClass(allyIds.map((id, i) => unitSpecFromStats(id, cells.indexOf(id), i === 0 ? heroPassive : undefined, prefOf(id))), config.enemies.map((_, i) => enemySpec(i)), seed);
  paused = !!config.training;
  nextPaint = 0;
  battle.orders.setMode(config.training ? 'manual' : s.mode ?? 'auto');
  initCommands(battle);
  el('series-control').innerHTML = config.series?.next
    ? '<button class="btn small" data-action="stopSeries">Закончить серию после боя</button>' : '';
  paintCommands(battle, paused, !!config.training);
  el('battle-title').textContent = config.title;
  el('log').innerHTML = '';
  el('battle-overlay').style.display = 'none';
  el('battle-controls').hidden = false;
  el('btn-speed').textContent = 'x' + speed;
  show('screen-battle');
  window.scrollTo(0,0);
  draw();
  loop();
}

export function training() {
  const scale = 1 + .12 * (getGame().level - 1);
  startBattle({
    training: true, title: 'Учения · Глиняный страж',
    enemies: [{ name: 'Страж', hp: Math.round(3900 * scale), atk: Math.round(72 * scale), def: 30, spd: .85,
      color: '#cf905e', skill: { name: 'Толчок', kind: 'single', mult: 1.25, status: { kind: 'stun', dur: 1 } }, isBoss: true }],
    reward: { gold: 0, xp: 0 }, onComplete() {},
  });
}

export function command(action: string, arg?: string) {
  if (!battle || battle.over) return;
  const o = battle.orders;
  if (action === 'pause') paused = !paused;
  if (action === 'mode') {
    o.setMode(o.mode === 'auto' ? 'reserve' : o.mode === 'reserve' ? 'manual' : 'auto');
  }
  if (action === 'target' && arg) o.select(battle.side('R'),arg);
  if (action === 'skill' && (arg === 'ultimate' || arg === 'minor')) {
    o.queue(battle.units[0],arg as SkillChoice);
  }
  if (action === 'order' && (arg === 'rally' || arg === 'cover' || arg === 'interrupt') && o.use(arg as Order)) {
    log({rally:'Натиск · урон +25%', cover:'Линия прикрыта', interrupt:'Подготовка удара сорвана'}[arg]);
  }
  if (!cfg?.training && (action === 'mode' || action === 'skill')) {
    getGame().mode = o.mode;
    persist(getGame());
  }
  paintCommands(battle, paused, !!cfg?.training);
  draw();
}

export function toggleSpeed(): void {
  if (!battle) return;
  speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
  el('btn-speed').textContent = 'x' + speed;
}

export function stopSeries() {
  if (!cfg?.series) return;
  cfg.series.next = undefined;
  el('series-control').textContent = 'Последний бой серии';
}

export function retreat(): void {
  if (!battle || battle.over) return;
  finishBattle(false, true);
}

function finishBattle(win: boolean, withdrew = false): void {
  if (!cfg || !battle) return;
  cancelAnimationFrame(raf);
  const completed = battle;
  el('command-panel').hidden = true;
  el('battle-controls').hidden = true;
  battle = null;
  const s = getGame();
  const oldLevel = s.level;
  let dropLine = '';
  if (cfg.training) {
    // Practice never changes the roster, inventory, campaign or arena.
  } else if (cfg.hunt) {
    const loot = cfg.hunt.settle(win);
    if (loot) {
      const lines = loot.items.map(id => findItem(id)!.name);
      if (loot.shards) lines.push('Осколки +' + loot.shards);
      if (loot.marks) lines.push('Знак кузнеца +1');
      if (loot.gem) lines.push('Талисман «' + stones[loot.gem][0] + '»');
      dropLine = lines.length ? '<p class="trophies">' + lines.join(' · ') + '</p>' : '';
    }
  } else if (win) {
    spendCampaignRewards(cfg.reward.gold, cfg.reward.xp);
    const dropId = rollLoot(Math.random, !!cfg.boss);
    if (dropId) {
      addItem(dropId);
      const d = findItem(dropId);
      if (d) dropLine = `<p style="color:${d.color}">Найдено: ${d.name} (${RARITY_LABEL[d.rarity]})</p>`;
    }
  }
  const promoted = win && !cfg.training ? victory(s, cfg.hunt ? 'hunt' : cfg.campaign ? 'campaign' : 'arena',
    cfg.enemies.some(e => e.isBoss), completed.orders.interrupts) : [];
  cfg.onComplete(win);
  if (cfg.series) {
    cfg.series.promoted.push(...promoted);
    if (win && cfg.series.next) {
      cfg.series.next();
      return;
    }
  }
  const unlocked = cfg.series?.promoted ?? promoted;
  const next = cfg.campaign && win && s.chapter <= CH_NAMES.length;
  const progress = s.level === 60 ? 'Максимальный уровень' : `До уровня ${s.level + 1} осталось ${needXp() - s.xp} опыта`;
  const ov = el('battle-overlay');
  ov.innerHTML = `<h2 style="color:${win ? 'var(--gold)' : '#ff8080'}">${completed.timedOut ? 'ВРЕМЯ ВЫШЛО' : withdrew ? 'ОТСТУПЛЕНИЕ' : win ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ'}</h2>
    ${cfg.series ? '<p>' + cfg.series.summary() + '</p><small>Последний бой</small>' : ''}
    ${cfg.training ? `<p>Учения без наград · сорвано ударов: ${completed.orders.interrupts}</p>
      <button class="btn gold" data-action="train">Повторить учения</button>` : win ? `<p class="muted">+${cfg.reward.gold} золота · +${cfg.reward.xp} опыта</p>${dropLine}` : '<p class="muted">Наград нет. Попробуй изменить состав отряда или улучшить снаряжение.</p>'}
    ${unlocked.length ? `<button class="btn gold" data-action="openSquad">Выбрать путь · ${unlocked.join(', ')}</button>` : ''}
    ${report(completed)}
    <button class="btn small" data-action="openJournal">Контракты легиона</button>
    ${win && !cfg.training ? `<p>${s.level > oldLevel ? 'Новый уровень ' + s.level + '! ' : ''}${progress}</p>` : ''}
    ${Object.entries(totals).map(([k,v]) => `<small>${stones[k as Stone][0]} · +${v}</small>`).join('')}
    ${cfg.hunt ? `<button class="btn gold" data-action="startHunt" data-arg1="${cfg.hunt.index}">Ещё охота</button>
      <button class="btn" data-action="openHunt">Итоги и маршруты</button>` : ''}
    ${next ? `<button class="btn gold" data-action="startCampaign" data-arg1="${s.chapter}" data-arg2="${s.wave}">${CH_NAMES[s.chapter - 1]} · ${s.wave === WAVES_PER_CH ? 'Босс' : 'Волна ' + s.wave} →</button>` : ''}
    <button class="btn" data-action="battleFinish">В город</button>
    ${win || cfg.hunt || cfg.training ? '' : '<button class="btn" style="max-width:240px" data-action="retryBattle">Ещё раз</button>'}`;
  ov.style.display = 'flex';
}

export function battleFinish(): void { battle = null; cfg = null; openWorld(); }
export function retryBattle(): void {
  if (!cfg) { battleFinish(); return; }
  if (cfg.hunt || cfg.training) return;
  const copy = { ...cfg, enemies: cfg.enemies.map((e) => ({ ...e, skill: { ...e.skill } })), reward: cfg.campaign ? cfg.reward : arenaReward(getGame().streak) };
  battle = null;
  startBattle(copy);
}

function loop(): void {
  if (!battle) return;
  const clock = new CombatClock();
  let last = playTime();
  const tick = () => {
    if (!battle) return;
    if (isPaused()) { raf = requestAnimationFrame(tick); return; }
    const now = playTime();
    const dt = (now - last) / 1000;
    last = now;
    if (paused) { raf = requestAnimationFrame(tick); return; }
    if (!battle.over) {
      const current = battle;
      const sdt = clock.advance(dt, current.orders.danger && !current.orders.danger.covered ? 1 : speed, step => current.step(step));
      for (const ev of battle.takeEvents()) handleEvent(ev);
      if (now >= nextPaint) {
        paintCommands(battle, paused, !!cfg?.training);
        nextPaint = now + 80;
      }
      for (const f of floaties) { f.t -= sdt * 0.9; f.y += f.vy * sdt; }
      floaties = floaties.filter((f) => f.t > 0);
      for (const e of effects) { e.t -= sdt; e.r += sdt * 260; }
      effects = effects.filter((e) => e.t > 0);
      if (battle.over) {
        draw();
        finishBattle(battle.winner === 'L');
        return;
      }
    }
    draw();
    raf = requestAnimationFrame(tick);
  };
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
}

function handleEvent(ev: CombatEvent): void {
  if (ev.type === 'notice') log('› ' + ev.text);
  else if (ev.type === 'stone') {
    totals[ev.key] = (totals[ev.key] ?? 0) + ev.amount;
    log('› ' + stones[ev.key][0] + ' +' + ev.amount);
  } else if (ev.type === 'damage') {
    addFloaty(ev.unit, '-' + ev.amount + (ev.crit ? '!' : ''), ev.crit ? '#e8b64a' : '#ff8080');
    if (ev.from === 'Кровотечение') log('› Кровотечение: ' + ev.unit.name + ' -' + ev.amount);
    else if (ev.crit && ev.from) log('› КРИТ! ' + ev.from + ' → ' + ev.unit.name + ': -' + ev.amount);
  }
  else if (ev.type === 'heal') addFloaty(ev.unit, '+' + ev.amount, '#7fe08f');
  else if (ev.type === 'shield') addFloaty(ev.unit, 'щит', '#9fc8ff');
  else if (ev.type === 'death') log('› ' + ev.unit.name + ' пал!');
  else if (ev.type === 'skill') { addEffect(ev.unit); log('› ' + ev.unit.name + ' применяет «' + ev.skill + '»'); }
  else if (ev.type === 'status') {
    if (ev.kind === 'stun') { addFloaty(ev.unit, '⚡ оглушён', '#e8e0a0'); log('› ' + ev.unit.name + ' оглушён!'); }
    else { addFloaty(ev.unit, '🩸 ' + (ev.amount ?? 0), '#ff6f6f'); log('› ' + ev.unit.name + ' истекает кровью (' + (ev.amount ?? 0) + ' за тик)'); }
  }
  else if (ev.type === 'skip') log('› ' + ev.unit.name + ' оглушён и пропускает ход');
}

function log(t: string): void {
  const l = el('log');
  l.innerHTML = t + '<br>' + l.innerHTML;
  const parts = l.innerHTML.split('<br>');
  if (parts.length > 4) l.innerHTML = parts.slice(0, 4).join('<br>');
}

function addFloaty(u: { x: number; y: number }, text: string, color: string): void {
  floaties.push({ x: u.x, y: u.y - 70, vy: -40, t: 1, text, color });
}
function addEffect(u: { x: number; y: number; color: string }): void {
  effects.push({ x: u.x, y: u.y - 30, r: 6, t: 0.5, color: u.color });
}

function draw(): void {
  if (!battle) return;
  const c = ctx();
  c.clearRect(0, 0, cv().width, cv().height);
  const g = c.createLinearGradient(0, 0, 0, cv().height);
  g.addColorStop(0, '#151022'); g.addColorStop(1, '#0a0812');
  c.fillStyle = g; c.fillRect(0, 0, cv().width, cv().height);
  c.fillStyle = 'rgba(212,169,78,.08)';
  c.fillRect(0, cv().height - 70, cv().width, 70);
  c.fillStyle = 'rgba(255,255,255,.05)';
  c.fillRect(0, cv().height - 70, cv().width, 2);
  const d = battle.orders.danger;
  if (d) {
    c.fillStyle = d.covered ? '#529be344' : '#f456464d';
    c.fillRect(0,d.y-98,450,132);
    c.fillStyle = d.covered ? '#81ceff' : '#ff816d';
    c.fillRect(0,d.y+32,450*d.left/3,5);
  }
  for (const u of battle.units) if (u.alive) {
    if (u.id === battle.orders.focus || (u.isBoss && battle.orders.exposed > 0)) {
      c.lineWidth = 4;
      c.strokeStyle = '#ffcb68';
      c.beginPath(); c.ellipse(u.x,u.y-4,44,12,0,0,Math.PI*2); c.stroke();
    }
    drawUnit(c,u);
  }
  for (const e of effects) {
    c.strokeStyle = e.color; c.globalAlpha = Math.max(0, e.t * 2); c.lineWidth = 3;
    c.beginPath(); c.arc(e.x, e.y, e.r, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  }
  for (const f of floaties) {
    c.globalAlpha = Math.min(1, f.t * 1.5);
    c.fillStyle = f.color; c.font = 'bold 20px Arial'; c.textAlign = 'center';
    c.fillText(f.text, f.x, f.y);
    c.globalAlpha = 1;
  }
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawUnit(c: CanvasRenderingContext2D, u: { x: number; y: number; color: string; hp: number; maxHp: number; rage: number; shield: number; isBoss: boolean; hitFlash: number; name: string; stun: number; bleed: number }): void {
  const s = u.isBoss ? 1.35 : 1;
  const w = 36 * s, h = 46 * s;
  c.save();
  c.translate(u.x, u.y);
  if (u.hitFlash > 0) { c.shadowColor = '#ff5050'; c.shadowBlur = 18; }
  c.fillStyle = u.color;
  roundRect(c, -w / 2, -h, w, h, 8 * s); c.fill();
  c.fillStyle = '#f0e6d2';
  c.beginPath(); c.arc(0, -h - 8 * s, 10 * s, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;
  c.fillStyle = '#0d0b14'; c.font = 'bold ' + (9 * s) + 'px Arial'; c.textAlign = 'center';
  c.fillText(u.name.slice(0, 1).toUpperCase(), 0, -h - 4 * s);
  c.fillStyle = u.color; c.font = '11px Arial'; c.textAlign = 'center';
  c.fillText(u.name, 0, 14);
  if (u.stun > 0) { c.fillStyle = '#e8e0a0'; c.font = 'bold 10px Arial'; c.fillText('⚡' + u.stun, 0, 26); }
  if (u.bleed > 0) { c.fillStyle = '#ff6f6f'; c.font = 'bold 10px Arial'; c.fillText('🩸' + u.bleed, 0, 38); }
  const bw = 54 * s;
  c.fillStyle = '#3a1a1a'; roundRect(c, -bw / 2, -h - 26 * s, bw, 6, 3); c.fill();
  c.fillStyle = '#4fc46a';
  roundRect(c, -bw / 2, -h - 26 * s, bw * Math.max(0, u.hp / u.maxHp), 6, 3); c.fill();
  c.fillStyle = '#241d3d'; roundRect(c, -bw / 2, -h - 18 * s, bw, 4, 2); c.fill();
  c.fillStyle = '#e8c040';
  roundRect(c, -bw / 2, -h - 18 * s, bw * (u.rage / 100), 4, 2); c.fill();
  if (u.shield > 0) {
    c.strokeStyle = '#9fc8ff'; c.lineWidth = 2;
    roundRect(c, -w / 2 - 3, -h - 3, w + 6, h + 6, 10); c.stroke();
  }
  if (u.rage >= 100) {
    c.strokeStyle = '#e8b64a'; c.lineWidth = 3;
    roundRect(c, -w / 2 - 5, -h - 5, w + 10, h + 10, 11); c.stroke();
  }
  c.restore();
}

void getGame;
