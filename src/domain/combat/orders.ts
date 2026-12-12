import type { CombatUnit } from './engine';
import type { Mode } from '../legion';

export type Order = 'cover' | 'interrupt' | 'rally';
export type SkillChoice = 'minor' | 'ultimate';
export const labels = { auto: 'Авто', reserve: 'Копить', manual: 'Вручную' };
export const laneName = (y: number) => y < 190 ? 'верх' : y < 335 ? 'центр' : 'низ';
export const windup = 3;
export const recharge = 9;

export class Orders {
  mode: Mode = 'auto';
  queued: SkillChoice | null = null;
  focus: string | null = null;
  points = 2;
  cooldown = 0;
  rally = 0;
  exposed = 0;
  nextStrike = 2;
  danger: { y: number; left: number; covered: boolean } | null = null;
  interrupts = 0;
  blocks = 0;
  used = 0;

  setMode(mode: Mode) {
    this.mode = mode;
    this.queued = null;
  }

  select(foes: CombatUnit[], id: string) {
    if (!foes.some(f => f.id === id && f.side === 'R' && f.alive)) return false;
    this.focus = this.focus === id ? null : id;
    return true;
  }

  canQueue(hero: CombatUnit, skill: SkillChoice) {
    return hero.alive && (skill === 'ultimate' ? hero.rage >= 100 :
      !!hero.skill2 && hero.rage >= 60 && hero.s2cd <= 1);
  }

  queue(hero: CombatUnit, skill: SkillChoice) {
    if (!this.canQueue(hero, skill)) return false;
    this.mode = 'manual';
    this.queued = this.queued === skill ? null : skill;
    return true;
  }

  canUse(order: Order) {
    if (order === 'rally') return this.points > 0 && this.rally <= 0;
    return !!this.danger && !this.danger.covered && this.points >= (order === 'interrupt' ? 2 : 1);
  }

  use(order: Order) {
    if (!this.canUse(order)) return false;
    if (this.points === 2) this.cooldown = recharge;
    this.points -= order === 'interrupt' ? 2 : 1;
    this.used++;
    if (order === 'rally') this.rally = 5;
    else if (order === 'cover') this.danger!.covered = true;
    else {
      this.danger = null;
      this.interrupts++;
      this.exposed = 4;
      this.nextStrike = 10;
    }
    return true;
  }

  tick(dt: number) {
    if (this.points < 2) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.points++;
        this.cooldown = this.points < 2 ? recharge : 0;
      }
    }
    this.rally = Math.max(0, this.rally - dt);
    this.exposed = Math.max(0, this.exposed - dt);
  }
}
