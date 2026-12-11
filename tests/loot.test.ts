import { describe, it, expect } from 'vitest';
import { rollLoot } from '../src/domain/inventory/loot';
import { mulberry32 } from '../src/domain/combat/engine';
import { ITEM_DEFS, findItem } from '../src/data/items';
import { initNewGame, addItem, sellItem, getGame } from '../src/app/state';

describe('M4a: лут и сумка', () => {
  it('высокий бросок выше шанса — дропа нет', () => {
    const rng = () => 0.9;
    expect(rollLoot(rng, false)).toBeNull();
  });

  it('бросок ниже шанса — дроп есть, предмет из таблицы', () => {
    const rng = () => 0.1;
    const got = rollLoot(rng, false);
    expect(got).not.toBeNull();
    expect(findItem(got!)).toBeTruthy();
  });

  it('босс всегда даёт предмет', () => {
    for (let i = 0; i < 20; i++) {
      const got = rollLoot(mulberry32(i + 1), true);
      expect(got !== null && !!findItem(got)).toBe(true);
    }
  });

  it('лут-таблица покрывает все редкости', () => {
    const rarities = new Set(ITEM_DEFS.map((d) => d.rarity));
    expect(rarities.has('common')).toBe(true);
    expect(rarities.has('rare')).toBe(true);
    expect(rarities.has('epic')).toBe(true);
  });

  it('продажа предмета даёт золото и уменьшает счётчик', () => {
    initNewGame('warrior');
    const gold0 = getGame().gold;
    addItem('rust_blade', 2);
    expect(getGame().inventory?.['rust_blade']).toBe(2);
    expect(sellItem('rust_blade')).toBe(true);
    expect(getGame().inventory?.['rust_blade']).toBe(1);
    expect(getGame().gold).toBe(gold0 + (findItem('rust_blade')?.sell ?? 0));
  });
});
