import { describe, expect, it } from 'vitest';
import { Battle, type UnitSpec } from '../src/domain/combat/engine';
import type { SkillDef } from '../src/data/types';
import { unitStats, emptyGear } from '../src/domain/character/stats';
import { MERCS } from '../src/data/mercenaries';
import { BOSS_SKILLS, bossSkill, campaignTeam } from '../src/data/enemies';

const base = MERCS[0];

function spec(id: string, side: 'L' | 'R', hp: number, atk: number, skill?: SkillDef, idx = 0): UnitSpec {
  const st = { ...unitStats(base, 1, emptyGear()), hp, atk };
  if (skill) st.skill = skill;
  return {
    id, name: base.name, side,
    stats: st,
    x: side === 'L' ? 130 : 770,
    y: 100 + idx * 80,
    w: 24,
  };
}

describe('статус-эффекты (M3c)', () => {
  it('оглушённый юнит пропускает действия и не тратит ульту', () => {
    const b = new Battle(
      [spec('hero', 'L', 100000, 100, { name: 'Дубина', kind: 'single', mult: 1, status: { kind: 'stun', dur: 2 } })],
      [spec('enemy', 'R', 100000, 1000)],
      5,
    );
    const hero = b.side('L')[0];
    const enemy = b.side('R')[0];
    hero.rage = 100;
    hero.atkT = 0;
    b.step(0.001);
    expect(enemy.stun).toBe(2);

    enemy.rage = 100; // оглушение не даёт применить ульту
    enemy.atkT = 0;
    const hpBefore = hero.hp;
    b.step(0.001);
    expect(enemy.stun).toBe(1);
    expect(enemy.rage).toBe(100);
    expect(hero.hp).toBe(hpBefore);
    expect(b.takeEvents().some((e) => e.type === 'skip')).toBe(true);
  });

  it('кровотечение наносит урон по тикам и затухает', () => {
    const b = new Battle(
      [spec('hero', 'L', 100000, 200, { name: 'Рубцы', kind: 'single', mult: 1, status: { kind: 'bleed', ratio: 0.5, dur: 3 } })],
      [spec('enemy', 'R', 100000, 1)],
      9,
    );
    const hero = b.side('L')[0];
    const enemy = b.side('R')[0];
    hero.rage = 100;
    hero.atkT = 0;
    b.step(0.001);
    expect(enemy.bleed).toBe(3);
    const tick = Math.round(200 * 0.5);
    const hpBefore = enemy.hp;
    for (let i = 0; i < 3; i++) { enemy.atkT = 0; b.step(0.001); }
    expect(enemy.bleed).toBe(0);
    expect(hpBefore - enemy.hp).toBe(tick * 3);
    // после затухания кровотечение больше не наносит урона
    const hpStable = enemy.hp;
    enemy.atkT = 0;
    b.step(0.001);
    expect(enemy.hp).toBe(hpStable);
  });

  it('боссы глав получают фирменный навык со статусом', () => {
    const b1 = campaignTeam(1, 5, 5)[0];
    const b2 = campaignTeam(2, 5, 5)[0];
    const b3 = campaignTeam(3, 5, 5)[0];
    expect(b1.isBoss).toBe(true);
    expect(b1.skill.name).toBe(BOSS_SKILLS[0].name);
    expect(b1.skill.status).toEqual({ kind: 'stun', dur: 1 });
    expect(b2.skill.status).toEqual({ kind: 'bleed', ratio: 0.5, dur: 3 });
    expect(b3.skill.status).toEqual({ kind: 'stun', dur: 1 });
    expect(bossSkill(4).name).toBe(BOSS_SKILLS[0].name); // цикл по главам
    // обычные волны — без статусов
    for (const w of [1, 2, 3, 4]) {
      expect(campaignTeam(1, w, 5).every((e) => !e.skill.status)).toBe(true);
    }
  });
});
