import { MERCS } from './mercenaries';
import type { MercDef } from './mercenaries';
import type { StatusDef } from './types';

export interface EnemySpec {
  name: string;
  hp: number; atk: number; def: number; spd: number;
  skill: { name: string; kind: string; mult: number; hits?: number; status?: StatusDef };
  color: string;
  isBoss: boolean;
}

export interface BossSkillDef {
  name: string;
  kind: 'single' | 'multi' | 'aoe';
  mult: number;
  hits?: number;
  status: StatusDef;
}

/** Фирменные навыки боссов по главам: оглушение и кровотечение (M3c). */
export const BOSS_SKILLS: BossSkillDef[] = [
  { name: 'Пепельный замах', kind: 'single', mult: 1.7, status: { kind: 'stun', dur: 1 } },
  { name: 'Жатва теней', kind: 'multi', mult: 0.8, hits: 3, status: { kind: 'bleed', ratio: 0.5, dur: 3 } },
  { name: 'Пустотный вопль', kind: 'aoe', mult: 1.2, status: { kind: 'stun', dur: 1 } },
];

export function bossSkill(chapter: number): BossSkillDef {
  return { ...BOSS_SKILLS[(chapter - 1) % BOSS_SKILLS.length] };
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
    const e = enemyDef(
      isBoss ? 'BOSS' : 'ENEMY',
      base, lvl, isBoss ? 1.9 : 1.0,
    );
    if (isBoss) e.skill = bossSkill(chapter);
    team.push(e);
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
