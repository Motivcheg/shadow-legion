import { describe, expect, it } from 'vitest';
import { Battle, damage, mulberry32, type UnitSpec } from '../src/domain/combat/engine';
import { unitStats, emptyGear } from '../src/domain/character/stats';
import { MERCS } from '../src/data/mercenaries';
import { campaignTeam } from '../src/data/enemies';

const base = MERCS[0];

function spec(id: string, side: 'L' | 'R', hp = base.hp, atk = base.atk, idx = 0): UnitSpec {
  return {
    id, name: base.name, side,
    stats: { ...unitStats(base, 1, emptyGear()), hp, atk },
    x: side === 'L' ? 130 : 770,
    y: 100 + idx * 80,
    w: 24,
  };
}

describe('формула урона', () => {
  it('без защиты урон близок к атаке', () => {
    const att = unitStats(base, 1);
    const dfn = { ...att, def: 0 };
    for (let i = 0; i < 20; i++) {
      const d = damage(att, dfn, 1, mulberry32(i * 7 + 1));
      expect(d).toBeGreaterThan(0);
      expect(d).toBeLessThanOrEqual(Math.round(att.atk * 1.1 * 1.6) + 1);
    }
  });

  it('защита снижает урон', () => {
    const att = unitStats(base, 1);
    const bare = { ...att, def: 0 };
    const armored = { ...att, def: 250 };
    const sumBare = Array.from({ length: 50 }, (_, i) => damage(att, bare, 1, mulberry32(i + 100))).reduce((a, b) => a + b, 0);
    const sumArm = Array.from({ length: 50 }, (_, i) => damage(att, armored, 1, mulberry32(i + 100))).reduce((a, b) => a + b, 0);
    expect(sumArm).toBeLessThan(sumBare);
  });
});

describe('движок боя', () => {
  it('сильный отряд побеждает слабого', () => {
    const b = new Battle(
      [spec('hero', 'L', base.hp, 100000)],
      [spec('enemy', 'R', 10, 1)],
      42,
    );
    b.step(5);
    expect(b.over).toBe(true);
    expect(b.winner).toBe('L');
  });

  it('щит поглощает урон', () => {
    const b = new Battle(
      [spec('hero', 'L', base.hp, 1)],
      [spec('enemy', 'R', base.hp, 100)],
      7,
    );
    const hero = b.side('L')[0];
    hero.shield = 1000;
    const hpBefore = hero.hp;
    const enemy = b.side('R')[0];
    enemy.atkT = 0;
    b.step(0.001);
    expect(hero.hp).toBe(hpBefore);
  });

  it('лечение не превышает максимум здоровья', () => {
    const b = new Battle(
      [spec('hero', 'L', base.hp, 1)],
      [spec('enemy', 'R', 10, 1)],
      3,
    );
    const hero = b.side('L')[0];
    hero.hp = hero.maxHp - 50;
    const enemy = b.side('R')[0];
    enemy.hp = 1;
    hero.atkT = 0;
    hero.skill = { ...hero.skill, kind: 'heal', mult: 3 };
    b.step(0.001);
    expect(hero.hp).toBeLessThanOrEqual(hero.maxHp);
    expect(b.over).toBe(true);
  });
});

describe('компоненты кампании', () => {
  it('волна 1 главы 1 содержит три врага', () => {
    const team = campaignTeam(1, 1, 5);
    expect(team).toHaveLength(3);
    expect(team.every((e) => e.hp > 0 && e.atk > 0)).toBe(true);
  });

  it('босс сильнее обычной волны', () => {
    const wave1 = campaignTeam(1, 1, 5);
    const boss = campaignTeam(1, 5, 5)[0];
    expect(boss.hp).toBeGreaterThan(wave1[0].hp);
  });
});
