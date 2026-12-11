// Лут-таблица: шанс дропа и взвешенный выбор предмета.
// Чистая функция — тестируется без DOM и UI.

import { ITEM_DEFS } from '../../data/items';
import type { Rng } from '../combat/engine';

/** Базовый шанс дропа после победы. Боссы дропают всегда. */
export const LOOT_CHANCE = 0.35;

export function rollLoot(rng: Rng, boss: boolean): string | null {
  if (!boss && rng() > LOOT_CHANCE) return null;
  let total = 0;
  for (const d of ITEM_DEFS) total += d.weight;
  let r = rng() * total;
  for (const d of ITEM_DEFS) {
    r -= d.weight;
    if (r <= 0) return d.id;
  }
  return ITEM_DEFS[ITEM_DEFS.length - 1].id;
}
