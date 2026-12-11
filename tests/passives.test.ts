// Тесты M3: пассивки классов как боевые эффекты движка.

import { describe, expect, it } from 'vitest';
import { Battle, type UnitSpec } from '../src/domain/combat/engine';
import type { Stats } from '../src/domain/character/stats';
import type { SkillDef } from '../src/data/types';

const SKULT: SkillDef = { name: 'Вихрь клинков', kind: 'aoe', mult: 1.7, txt: '' };
const basicStats: Stats = { name: 'Юнит', cls: '', hp: 500, atk: 100, def: 0, spd: 1, color: '#fff', skill: SKULT };
const enemyStats: Stats = { name: 'Враг', cls: '', hp: 3000, atk: 80, def: 0, spd: 0.5, color: '#f00', skill: SKULT };

function battle(passive?: string, ulta = false): { b: Battle; hero: ReturnType<Battle['side']>[0] } {
  const hero: UnitSpec = { id: 'h', name: 'Герой', side: 'L', stats: basicStats, x: 0, y: 0, w: 60, passive };
  const foe: UnitSpec = { id: 'e', name: 'Враг', side: 'R', stats: enemyStats, x: 400, y: 0, w: 60 };
  const b = new Battle([hero], [foe], 11);
  const h = b.side('L')[0];
  if (ulta) h.rage = 100;
  return { b, hero: h };
}

function damages(b: Battle): number[] {
  return b.takeEvents().flatMap((e) => (e.type === 'damage' ? [e.amount] : []));
}

describe('M3: пассивки классов', () => {
  it('brave снижает входящий урон на 10%', () => {
    const a = battle();
    a.b.step(2);
    const dA = damages(a.b)[1]; // урон герою от врага
    const c = battle('brave');
    c.b.step(2);
    const dB = damages(c.b)[1];
    expect(dB).toBeLessThan(dA);
    // допуск ±1: движок округляет после снижения, тест — от уже округлённого базового урона
    expect(Math.abs(dB - Math.round(dA * 0.9))).toBeLessThanOrEqual(1);
  });

  it('focus удваивает шанс крита (поле crit)', () => {
    const c = battle('focus');
    expect(c.hero.crit).toBe(0.2);
    const a = battle();
    expect(a.hero.crit).toBe(0.1);
  });

  it('echo усиливает ульту на 20%', () => {
    const a = battle(undefined, true);
    a.b.step(2);
    const dA = damages(a.b)[0];
    const c = battle('echo', true);
    c.b.step(2);
    const dC = damages(c.b)[0];
    expect(dC).toBeGreaterThan(dA);
    // допуск ±1 из-за двойного округления (движок округляет 1.2·x напрямую)
    expect(Math.abs(dC - Math.round(dA * 1.2))).toBeLessThanOrEqual(1);
  });

  it('крит помечается в событии урона (детерминированный прогон)', () => {
    const c = battle('focus');
    let sawCrit = false;
    for (let i = 0; i < 60 && !sawCrit; i++) {
      c.b.step(2);
      for (const ev of c.b.takeEvents()) {
        if (ev.type === 'damage' && ev.crit) sawCrit = true;
      }
    }
    expect(sawCrit).toBe(true);
  });
});
