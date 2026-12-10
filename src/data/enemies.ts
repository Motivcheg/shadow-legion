import { MERCS } from './mercenaries';
import type { MercDef } from './mercenaries';

export interface EnemySpec {
  name: string;
  hp: number; atk: number; def: number; spd: number;
  skill: { name: string; kind: string; mult: number; hits?: number };
  color: string;
  isBoss: boolean;
}

export function enemyDef(name: string, base: MercDef, lvl: number, mul: number): EnemySpec {
  const m = (1 + 0.35 * (lvl - 1)) * mul;
  return {
    name,
    hp: Math.round(base.hp * 0.55 * m),
    atk: Math.round(base.atk * 0.55 * m),
    def: Math.round(base.def * 0.7),
    spd: base.spd,
    color: '#b05a6a',
    isBoss: mul > 1.5,
    skill: { name: base.skill.name, kind: base.skill.kind, mult: base.skill.mult, hits: base.skill.hits },
  };
}

export function campaignTeam(chapter: number, wave: number, waveCount: number): EnemySpec[] {
  const lvl = 1 + (chapter - 1) * 4 + wave;
  const count = wave >= 3 ? 4 : 3;
  const team: EnemySpec[] = [];
  for (let i = 0; i < count; i++) {
    const base = MERCS[(chapter * 2 + i) % MERCS.length];
    const isBoss = wave === waveCount && i === 0;
    team.push(enemyDef(
      isBoss ? 'BOSS' : 'ENEMY',
      base, lvl, isBoss ? 1.9 : 1.0,
    ));
  }
  return team;
}

export function arenaTeam(rating: number, powerAtLevel1Value: number): EnemySpec[] {
  const lvl = Math.max(1, Math.min(60, Math.round(Math.max(200, rating) / Math.max(1, powerAtLevel1Value))));
  const count = lvl >= 8 ? 4 : 3;
  const team: EnemySpec[] = [];
  for (let i = 0; i < count; i++) {
    const base = MERCS[(i + 2) % MERCS.length];
    team.push(enemyDef('АРЕНА', base, lvl, 1.0));
  }
  return team;
}

export function powerAtLevel1(): number {
  const p = MERCS.reduce((a, m) => a + (m.hp * 0.55) / 8 + m.atk * 0.55 * 3 + m.def * 2, 0);
  return Math.max(1, Math.round(p * 2.2));
}
