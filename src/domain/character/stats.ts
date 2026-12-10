import type { SkillDef, UnitDef } from '../../data/types';

export interface Gear { w: number; a: number }
export interface Stats {
  name: string; cls: string; hp: number; atk: number; def: number;
  spd: number; color: string; skill: SkillDef;
}

export function emptyGear(): Gear { return { w: 0, a: 0 }; }

export function unitStats(def: UnitDef, level: number, gear: Gear = { w: 0, a: 0 }): Stats {
  const hpMul = 1 + 0.14 * (level - 1) + 0.06 * gear.a;
  const atkMul = 1 + 0.12 * (level - 1) + 0.06 * gear.w;
  return {
    name: def.name, cls: def.cls,
    hp: Math.round(def.hp * hpMul),
    atk: Math.round(def.atk * atkMul),
    def: Math.round(def.def + 2 * gear.a + 2 * (level - 1)),
    spd: def.spd, color: def.color, skill: def.skill,
  };
}

export function unitPower(s: Stats): number {
  return Math.round(s.hp / 8 + s.atk * 3 + s.def * 2);
}

export function upgradeCost(level: number): number {
  return 150 * (level + 1);
}

export function xpNeed(level: number): number {
  return 150 * level;
}
