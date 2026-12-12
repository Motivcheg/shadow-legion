import { describe, it, expect } from 'vitest';
import { Battle, type UnitSpec, type CombatEvent } from '../src/domain/combat/engine';

function spec(id: string, side: 'L' | 'R', hp: number, x: number, pref?: 'front' | 'weakest'): UnitSpec {
  return {
    id, name: id, side,
    stats: {
      name: id, cls: '', hp, atk: 60, def: 0, spd: 1, color: '#ffffff',
      skill: { name: 'Удар', kind: 'single', mult: 1.2 },
    },
    x, y: 100, w: 24, pref,
  };
}

function dmgEvents(b: Battle) {
  return b.takeEvents().filter((e): e is Extract<CombatEvent, { type: 'damage' }> => e.type === 'damage');
}

describe('M3b: тактика цели', () => {
  it('приоритет front — атакуется ближний враг', () => {
    const b = new Battle(
      [spec('a1', 'L', 1000, 200, 'front')],
      [spec('e1', 'R', 900, 700), spec('e2', 'R', 300, 800)],
      11,
    );
    b.step(2);
    const d = dmgEvents(b);
    expect(d.length).toBeGreaterThan(0);
    expect(d[0].unit.id).toBe('e1');
  });

  it('приоритет weakest — атакуется враг с наименьшим здоровьем', () => {
    const b = new Battle(
      [spec('a1', 'L', 1000, 200, 'weakest')],
      [spec('e1', 'R', 900, 700), spec('e2', 'R', 300, 800)],
      11,
    );
    b.step(2);
    const d = dmgEvents(b);
    expect(d.length).toBeGreaterThan(0);
    expect(d[0].unit.id).toBe('e2');
  });

  it('событие урона содержит имя атакующего', () => {
    const b = new Battle([spec('a1', 'L', 1000, 200, 'front')], [spec('e1', 'R', 900, 700)], 11);
    b.step(2);
    const d = dmgEvents(b);
    expect(d.length).toBeGreaterThan(0);
    expect(d[0].from).toBe('a1');
  });

  it('toggleTarget переключает приоритет туда-обратно', async () => {
    const { initNewGame, toggleTarget, prefOf } = await import('../src/app/state');
    initNewGame('warrior');
    const heroId = 'hero_warrior';
    expect(prefOf(heroId)).toBe('front');
    toggleTarget(heroId);
    expect(prefOf(heroId)).toBe('weakest');
    toggleTarget(heroId);
    expect(prefOf(heroId)).toBe('front');
  });
});
import { formation, move, position } from '../src/domain/formation';

describe('Боевой строй', () => {
  const squad = () => ({ cls: 'mage', mercs: ['guard', 'priest', null, null] });
  it('расставляет старый отряд без сохранённого строя', () => {
    expect(formation(squad())).toEqual(['priest', null, null, null, 'hero_mage', 'guard', null, null, null]);
  });
  it('переставляет и меняет местами без потерь при загрузке', () => {
    const s = squad();
    move(s, 0, 6);
    move(s, 5, 4);
    expect(formation(JSON.parse(JSON.stringify(s)))).toEqual([null,null,null,null,'guard','hero_mage','priest',null,null]);
  });
  it('убирает дубликаты и выбывших бойцов', () => {
    const cells = formation({ ...squad(), formation: ['guard','guard','unknown'] });
    expect(cells.filter(Boolean).sort()).toEqual(['guard','hero_mage','priest']);
  });
  it('прикрывает тыл, учитывает линию и открывает тыл после гибели фронта', () => {
    const ally = (id: string, slot: number) => ({ ...spec(id, 'L', 900, 0), ...position(slot) });
    const b = new Battle([ally('rear', 6), ally('top', 2), ally('bottom', 8)],
      [{ ...spec('foe', 'R', 900, 0), ...position(8, true) }]);
    const allies = b.units.filter(u => u.side === 'L');
    const y = position(8).y;
    expect(b.frontOf(allies, y)?.id).toBe('bottom');
    allies[2].alive = false;
    expect(b.frontOf(allies, y)?.id).toBe('top');
    allies[1].alive = false;
    expect(b.frontOf(allies, y)?.id).toBe('rear');
  });
});
