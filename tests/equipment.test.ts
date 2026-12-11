import { describe, it, expect } from 'vitest';
import { initNewGame, addItem, equipItem, unequipItem, equippedOf, equipBonusStats,
  getGame, statsOf } from '../src/app/state';
import { findItem } from '../src/data/items';

describe('M4b: экипировка предметов', () => {
  it('надевание переносит предмет из сумки в слот и даёт статы', () => {
    initNewGame('warrior');
    addItem('rust_blade');
    const before = statsOf('hero_warrior').atk;
    expect(equipItem('rust_blade')).toBe(true);
    expect(getGame().inventory?.['rust_blade']).toBeUndefined();
    expect(equippedOf().w).toBe('rust_blade');
    expect(statsOf('hero_warrior').atk).toBe(before + (findItem('rust_blade')?.atk ?? 0));
  });

  it('замена в занятом слоте возвращает старый предмет в сумку', () => {
    initNewGame('warrior');
    addItem('rust_blade');
    addItem('bone_dagger');
    expect(equipItem('rust_blade')).toBe(true);
    expect(equipItem('bone_dagger')).toBe(true);
    expect(equippedOf().w).toBe('bone_dagger');
    expect(getGame().inventory?.['rust_blade']).toBe(1);
    expect(getGame().inventory?.['bone_dagger']).toBeUndefined();
  });

  it('снятие возвращает предмет в сумку и убирает бонус', () => {
    initNewGame('warrior');
    addItem('worn_mail');
    expect(equipItem('worn_mail')).toBe(true);
    const withItem = statsOf('hero_warrior').hp;
    expect(unequipItem('a')).toBe(true);
    expect(getGame().inventory?.['worn_mail']).toBe(1);
    expect(equippedOf().a).toBeUndefined();
    expect(statsOf('hero_warrior').hp).toBe(withItem - (findItem('worn_mail')?.hp ?? 0));
  });

  it('бонусы складываются по всем трём слотам', () => {
    initNewGame('warrior');
    addItem('rust_blade');
    addItem('worn_mail');
    addItem('wooden_charm');
    expect(equipItem('rust_blade')).toBe(true);
    expect(equipItem('worn_mail')).toBe(true);
    expect(equipItem('wooden_charm')).toBe(true);
    const b = equipBonusStats();
    expect(b.atk).toBe(6);
    expect(b.hp).toBe(65); // 40 + 25
    expect(b.def).toBe(4);
  });

  it('нельзя надеть предмет, которого нет в сумке', () => {
    initNewGame('warrior');
    expect(equipItem('void_reaver')).toBe(false);
    expect(equipItem('nope_item')).toBe(false);
    expect(equippedOf().w).toBeUndefined();
  });
});
