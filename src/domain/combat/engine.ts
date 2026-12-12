import { Orders, windup, laneName } from './orders';
import type { Path } from '../legion';
import type { Stone } from '../forge';
import type { SkillDef, StatusDef, StatusKind } from '../../data/types';
import type { Stats } from '../character/stats';

export type Side = 'L' | 'R';

export interface CombatUnit {
  id: string;
  name: string;
  side: Side;
  color: string;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  skill: SkillDef;
  skill2?: SkillDef;
  s2cd: number;
  crit: number;
  passive?: string;
  pref: 'front' | 'weakest';
  rage: number;
  shield: number;
  alive: boolean;
  x: number;
  y: number;
  w: number;
  isBoss: boolean;
  stun: number;
  bleed: number;
  bleedDmg: number;
  path?: Path;
  stones?: Stone[];
  damageDone: number;
  healing: number;
  absorbed: number;
  basics: number;
  vowUsed: boolean;
  atkT: number;
  hitFlash: number;
}

export type CombatEvent =
  | { type: 'damage'; unit: CombatUnit; amount: number; crit?: boolean; from?: string }
  | { type: 'heal'; unit: CombatUnit; amount: number }
  | { type: 'shield'; unit: CombatUnit; amount: number }
  | { type: 'skill'; unit: CombatUnit; skill: string }
  | { type: 'death'; unit: CombatUnit }
  | { type: 'status'; unit: CombatUnit; kind: StatusKind; amount?: number }
  | { type: 'skip'; unit: CombatUnit }
  | { type: 'stone'; unit: CombatUnit; key: Stone; amount: number }
  | { type: 'notice'; text: string }
  | { type: 'end'; winner: Side };

export interface UnitSpec {
  id: string;
  name: string;
  side: Side;
  stats: Stats;
  skill2?: SkillDef;
  passive?: string;
  pref?: 'front' | 'weakest';
  x: number;
  y: number;
  w: number;
  path?: Path;
  stones?: Stone[];
  isBoss?: boolean;
}

export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function damageEx(att: Stats, dfn: Stats, mult: number, rng: Rng, critChance = 0.1): { amount: number; crit: boolean } {
  const red = dfn.def / (dfn.def + 250);
  let dmg = att.atk * mult * (0.9 + rng() * 0.2) * (1 - red);
  const crit = rng() < critChance;
  if (crit) dmg *= 1.6;
  return { amount: Math.max(1, Math.round(dmg)), crit };
}

export function damage(att: Stats, dfn: Stats, mult: number, rng: Rng): number {
  return damageEx(att, dfn, mult, rng).amount;
}

function toStats(u: CombatUnit): Stats {
  return { name: u.name, cls: '', hp: u.maxHp, atk: u.atk, def: u.def, spd: u.spd, color: u.color, skill: u.skill };
}

export class Battle {
  readonly orders = new Orders();
  timedOut = false;
  readonly units: CombatUnit[];
  events: CombatEvent[] = [];
  private rng: Rng;
  private clock = 0;
  private endWinner: Side | null = null;

  constructor(allies: UnitSpec[], enemies: UnitSpec[], seed = 1) {
    this.rng = mulberry32(seed);
    this.units = [...allies, ...enemies].map((spec) => ({
      path: spec.path, damageDone: 0, healing: 0, absorbed: 0,
      stones: spec.stones, basics: 0, vowUsed: false,
      id: spec.id,
      name: spec.name,
      side: spec.side,
      color: spec.stats.color,
      maxHp: spec.stats.hp,
      hp: spec.stats.hp,
      atk: spec.stats.atk,
      def: spec.stats.def,
      spd: spec.stats.spd,
      skill: { ...spec.stats.skill },
      skill2: spec.skill2,
      s2cd: 0,
      crit: spec.passive === 'focus' ? 0.2 : 0.1,
      passive: spec.passive,
      pref: spec.pref ?? 'front',
      rage: 0,
      shield: 0,
      alive: true,
      x: spec.x,
      y: spec.y,
      w: spec.w,
      isBoss: !!spec.isBoss,
      stun: 0,
      bleed: 0,
      bleedDmg: 0,
      atkT: 0.4 + this.rng() * 0.6,
      hitFlash: 0,
    }));
    for (const u of this.side('L')) {
      if (!u.path) continue;
      if (u.path === 'first') {
        if (u.id === 'guard') u.skill.mult = .30;
        if (u.id === 'priest') u.skill.mult *= 1.3;
        if (u.id === 'blade') u.crit = .25;
        if (u.id === 'archer') u.skill.hits = 4;
        if (u.id === 'sorceress') u.skill.mult *= 1.25;
      } else if (u.id === 'sorceress') u.rage = 50;
      if ((u.id === 'blade' && u.path === 'second') || (u.id === 'shade' && u.path === 'first'))
        u.skill.status = { kind: 'bleed', dur: 3, ratio: .35 };
    }
  }

  side(side: Side): CombatUnit[] {
    return this.units.filter((u) => u.side === side);
  }

  get over(): boolean { return this.endWinner !== null; }
  get winner(): Side | null { return this.endWinner; }
  get time(): number { return this.clock; }

  takeEvents(): CombatEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  frontOf(list: CombatUnit[], lane?: number): CombatUnit | null {
    let best: CombatUnit | null = null;
    for (const u of list) {
      if (!u.alive) continue;
      if (!best) best = u;
      else if (lane !== undefined && u.x === best.x && Math.abs(u.y - lane) < Math.abs(best.y - lane)) best = u;
      else if (u.side === 'R' && u.x < best.x) best = u;
      else if (u.side === 'L' && u.x > best.x) best = u;
    }
    return best;
  }

  weakestOf(list: CombatUnit[]): CombatUnit | null {
    let best: CombatUnit | null = null;
    for (const u of list) {
      if (!u.alive) continue;
      if (!best || u.hp <= best.hp) best = u;
    }
    return best;
  }

  /** Выбор цели для базовой атаки: приоритет задаётся в отряде. */
  private pickTarget(u: CombatUnit, foes: CombatUnit[]): CombatUnit | null {
    return u.pref === 'weakest' ? this.weakestOf(foes) : this.frontOf(foes, u.y);
  }

  private applyDamage(u: CombatUnit, dmg: number, crit = false, from?: string, split?: CombatUnit): void {
    if (u.passive === 'brave') dmg = Math.max(1, Math.round(dmg * 0.9));
    let rest = dmg;
    if (u.shield > 0) {
      const absorbed = Math.min(u.shield, rest);
      u.shield -= absorbed;
      u.absorbed += absorbed;
      rest -= absorbed;
      if (split && u.shield > 0) {
        const extra = Math.min(u.shield, Math.round(dmg / 4));
        u.shield -= extra;
        this.events.push({ type: 'stone', unit: split, key: 'split', amount: extra });
      }
    }
    u.hp -= rest;
    if (u.hp > 0 && u.hp <= 0.35 * u.maxHp && !u.vowUsed && u.stones?.includes('vow')) {
      u.vowUsed = true;
      const amount = Math.round(u.maxHp * 0.12);
      u.shield += amount;
      this.events.push({ type: 'stone', unit: u, key: 'vow', amount });
    }
    u.rage = Math.min(100, u.rage + 6);
    if (u.hp <= 0) {
      u.hp = 0;
      u.alive = false;
      this.events.push({ type: 'death', unit: u });
    }
    this.events.push({ type: 'damage', unit: u, amount: dmg, crit: crit || undefined, from });
  }

  private doAttack(att: CombatUnit, target: CombatUnit, mult: number, basic = false): void {
    if (att.side === 'L') {
      if (this.orders.rally > 0) mult *= 1.25;
      if (target.isBoss && this.orders.exposed > 0) mult *= 1.35;
      if (att.id === 'guard' && att.path === 'second' && basic && this.orders.focus === target.id) mult *= 2;
      if (att.id === 'shade' && att.path === 'second' && target.hp <= target.maxHp * .35) mult *= 1.5;
    }
    const before = target.hp;
    const res = damageEx(toStats(att), toStats(target), mult, this.rng, att.crit);
    this.applyDamage(target, res.amount, res.crit, att.name, basic && att.stones?.includes('split') ? att : undefined);
    att.damageDone += before - target.hp;
    if (basic) att.rage = Math.min(100, att.rage + 12);
    if (basic && ++att.basics % 4 === 0 && att.stones?.includes('echo')) {
      const amount = Math.min(10, 100 - att.rage);
      att.rage += amount;
      this.events.push({ type: 'stone', unit: att, key: 'echo', amount });
    }
    target.hitFlash = 1;
  }

  /** Наложение статуса с навыка: стун пропускает действия, кровотечение тикает уроном. */
  private applyStatus(from: CombatUnit, target: CombatUnit, st?: StatusDef): void {
    if (!st || !target.alive) return;
    if (st.kind === 'stun') {
      if (target.stun < st.dur) target.stun = st.dur;
      this.events.push({ type: 'status', unit: target, kind: 'stun' });
    } else {
      target.bleed = st.dur;
      target.bleedDmg = Math.max(1, Math.round(from.atk * (st.ratio ?? 0.4)));
      this.events.push({ type: 'status', unit: target, kind: 'bleed', amount: target.bleedDmg });
    }
  }

  private healAllies(u: CombatUnit, friends: CombatUnit[], mult: number): void {
    for (const a of friends) {
      if (!a.alive) continue;
      const heal = Math.min(a.maxHp - a.hp, Math.round(u.atk * mult));
      u.healing += heal;
      if (u.id === 'priest' && u.path === 'second') {
        a.bleed = 0;
        a.stun = 0;
      }
      a.hp = Math.min(a.maxHp, a.hp + heal);
      this.events.push({ type: 'heal', unit: a, amount: heal });
    }
  }

  private shieldAllies(friends: CombatUnit[], mult: number): void {
    for (const a of friends) {
      if (!a.alive) continue;
      const amount = Math.round(a.maxHp * mult);
      a.shield = Math.max(a.shield, amount);
      this.events.push({ type: 'shield', unit: a, amount });
    }
  }

  private castSkill(u: CombatUnit, foes: CombatUnit[], friends: CombatUnit[], sk: SkillDef): void {
    const aliveFoes = foes.filter((f) => f.alive);
    const priority = u.side === 'L' ? aliveFoes.find(f => f.id === this.orders.focus) : undefined;
    const boost = sk === u.skill && u.passive === 'echo' ? 1.2 : 1;
    switch (sk.kind) {
      case 'heal':
        this.healAllies(u, friends, sk.mult);
        break;
      case 'shield':
        this.shieldAllies(friends, sk.mult);
        break;
      case 'aoe':
        for (const f of foes) if (f.alive) { this.doAttack(u, f, sk.mult * boost); this.applyStatus(u, f, sk.status); }
        break;
      case 'multi': {
        for (let i = 0; i < (sk.hits ?? 3) && aliveFoes.length; i++) {
          const live = aliveFoes.filter(f => f.alive);
          if (!live.length) break;
          const f = priority?.alive && u.id === 'archer' && u.path === 'second'
            ? priority : live[Math.floor(this.rng() * live.length)];
          if (f && f.alive) { this.doAttack(u, f, sk.mult * boost); this.applyStatus(u, f, sk.status); }
        }
        break;
      }
      case 'weakest': {
        const t = this.weakestOf(aliveFoes);
        if (t) { this.doAttack(u, t, sk.mult * boost); this.applyStatus(u, t, sk.status); }
        break;
      }
      default: {
        const t = priority ?? this.frontOf(foes, u.y);
        if (t) { this.doAttack(u, t, sk.mult * boost); this.applyStatus(u, t, sk.status); }
        break;
      }
    }
    this.events.push({ type: 'skill', unit: u, skill: sk.name });
  }

  private bossTurn(dt: number) {
    const o = this.orders;
    const boss = this.units.find(u => u.isBoss && u.side === 'R' && u.alive);
    if (!boss) { o.danger = null; return; }
    const allies = this.side('L').filter(u => u.alive);
    if (!allies.length) return;
    if (!o.danger) {
      o.nextStrike -= dt;
      if (o.nextStrike > 0 || boss.stun > 0) return;
      const target = allies[Math.floor(this.rng() * allies.length)];
      o.danger = { y: target.y, left: windup, covered: false };
      this.events.push({ type: 'notice', text: 'Удар по линии · ' + laneName(target.y) });
      return;
    }
    const d = o.danger;
    d.left -= dt;
    if (d.left < .8 && o.mode !== 'manual' && !d.covered && o.use('cover'))
      this.events.push({ type: 'notice', text: 'Авто · линия прикрыта' });
    if (d.left > 0) return;
    const targets = allies.filter(a => a.y === d.y);
    for (const a of targets) {
      this.doAttack(boss, a, d.covered ? .6 : 2.4);
      if (!d.covered) this.applyStatus(boss, a, boss.skill.status);
    }
    if (d.covered && targets.length) o.blocks++;
    this.events.push({ type: 'notice', text: d.covered ? 'Удар смягчён · эффекты сняты' : 'Удар по линии' });
    o.danger = null;
    o.nextStrike = 10;
    boss.atkT = 1 / boss.spd;
  }

  private finish(winner: Side): void {
    this.endWinner = winner;
    this.events.push({ type: 'end', winner });
  }

  step(dt: number): void {
    if (this.over) return;
    this.clock += dt;
    if (this.clock >= 120) { this.timedOut = true; this.finish('R'); return; }
    const o = this.orders;
    o.tick(dt);
    this.bossTurn(dt);
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.isBoss && (o.danger || o.exposed > 0)) continue;
      u.atkT -= dt;
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 3);
      if (u.atkT > 0) continue;
      u.atkT = 1 / u.spd;
      if (u.s2cd > 0) u.s2cd--;
      if (u.bleed > 0) {
        u.bleed--;
        this.applyDamage(u, u.bleedDmg, false, 'Кровотечение');
        if (!u.alive) continue;
      }
      if (u.stun > 0) {
        u.stun--;
        this.events.push({ type: 'skip', unit: u });
        continue;
      }
      const foes = this.side(u.side === 'L' ? 'R' : 'L');
      const friends = this.side(u.side);
      if (!foes.some((f) => f.alive)) continue;
      const hero = u === this.units[0] && u.side === 'L';
      const manual = hero && o.mode === 'manual';
      const ultimate = !manual || o.queued === 'ultimate';
      const minor = !hero || o.mode === 'auto' || o.queued === 'minor';
      if (u.rage >= 100 && ultimate) {
        if (hero) o.queued = null;
        u.rage = 0;
        this.castSkill(u, foes, friends, u.skill);
      } else if (minor && u.skill2 && u.s2cd <= 0 && u.rage >= 60) {
        if (hero) o.queued = null;
        u.rage -= 60;
        u.s2cd = 4;
        this.castSkill(u, foes, friends, u.skill2);
      } else {
        const marked = u.side === 'L' ? foes.find(f => f.alive && f.id === o.focus) : undefined;
        const t = marked ?? (u.skill.kind === 'weakest' ? this.weakestOf(foes) : this.pickTarget(u, foes));
        if (t) this.doAttack(u, t, 1, true);
      }
    }
    if (o.focus && !this.units.some(f => f.alive && f.id === o.focus)) o.focus = null;
    if (o.danger && !this.units.some(f => f.alive && f.isBoss)) o.danger = null;
    if (!this.side('L').some((u) => u.alive)) this.finish('R');
    else if (!this.side('R').some((u) => u.alive)) this.finish('L');
  }
}
