// Тесты M2: вторая способность (skill2) — правила приоритета ярости и перезарядки.

import { describe, it, expect } from 'vitest';
import { Battle, type UnitSpec, type CombatEvent } from '../src/domain/combat/engine';
import type { Stats } from '../src/domain/character/stats';
import type { SkillDef } from '../src/data/types';

const SKULT: SkillDef = { name: 'Вихрь клинков', kind: 'aoe', mult: 1.7, txt: '' };
const SK2: SkillDef = { name: 'Пробивной удар', kind: 'single', mult: 2.2, txt: '' };

const heroStats: Stats = { name: 'Герой', cls: '', hp: 500, atk: 100, def: 10, spd: 1, color: '#fff', skill: SKULT };
const enemyStats: Stats = { name: 'Враг', cls: '', hp: 2000, atk: 80, def: 0, spd: 0.5, color: '#f00', skill: SKULT };

function battle(withSkill2: boolean): { b: Battle; hero: ReturnType<Battle['side']>[0] } {
  const hero: UnitSpec = {
    id: 'h', name: 'Герой', side: 'L', stats: heroStats, x: 0, y: 0, w: 60,
    skill2: withSkill2 ? SK2 : undefined,
  };
  const foe: UnitSpec = { id: 'e', name: 'Враг', side: 'R', stats: enemyStats, x: 400, y: 0, w: 60 };
  const b = new Battle([hero], [foe], 5);
  return { b, hero: b.side('L')[0] };
}

function skillEvents(b: Battle): string[] {
  const taken: CombatEvent[] = b.takeEvents();
  return taken.flatMap((e) => (e.type === 'skill' ? [e.skill] : []));
}

describe('M2: вторая способность', () => {
  it('при 60 ярости юнит использует skill2 и получает перезарядку', () => {
    const { b, hero } = battle(true);
    hero.rage = 60;
    b.step(2);
    expect(skillEvents(b)).toContain('Пробивной удар');
    expect(hero.s2cd).toBe(4);
    expect(hero.rage).toBeLessThan(60);
  });

  it('на перезарядке skill2 недоступна — юнит просто атакует', () => {
    const { b, hero } = battle(true);
    hero.rage = 60;
    b.step(2); // использовала skill2
    b.takeEvents(); // сбросить события первого шага
    hero.rage = 60;
    b.step(2); // обычная атака из-за перезарядки
    expect(skillEvents(b)).not.toContain('Пробивной удар');
    expect(hero.s2cd).toBeGreaterThan(0);
  });

  it('без skill2 поведение прежнее: при 60 ярости обычная атака', () => {
    const { b, hero } = battle(false);
    hero.rage = 60;
    b.step(2);
    expect(skillEvents(b)).not.toContain('Пробивной удар');
    expect(hero.s2cd).toBe(0);
  });

  it('при 100 ярости срабатывает ульта — приоритет над skill2', () => {
    const { b, hero } = battle(true);
    hero.rage = 100;
    b.step(2);
    const skills = skillEvents(b);
    expect(skills).toContain('Вихрь клинков');
    expect(skills).not.toContain('Пробивной удар');
  });
});
