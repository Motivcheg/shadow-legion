import type { GameState } from '../app/state';

type Squad = Pick<GameState, 'cls' | 'mercs' | 'formation'>;
export const defaults = [4, 5, 0, 2, 8, 3, 1, 7, 6];

export function formation(s: Squad): (string | null)[] {
  const members = new Set(['hero_' + s.cls, ...s.mercs.filter((m): m is string => !!m)]);
  const cells = Array<string | null>(9).fill(null);
  for (let i = 0; i < 9; i++) {
    const id = s.formation?.[i];
    if (id && members.delete(id)) cells[i] = id;
  }
  for (const id of members) {
    const preferred = id === 'guard' ? 5 : id === 'priest' ? 0 : 4;
    const slot = cells[preferred] ? defaults.find(i => !cells[i]) : preferred;
    if (slot !== undefined) cells[slot] = id;
  }
  return cells;
}

export function move(s: Squad, from: number, to: number) {
  const cells = formation(s);
  if (!cells[from] || !Number.isInteger(to) || to < 0 || to > 8) return;
  [cells[from], cells[to]] = [cells[to], cells[from]];
  s.formation = cells;
}

export function position(slot: number, enemy = false) {
  const x = 82 + 124 * (slot % 3);
  return { x: enemy ? 900 - x : x, y: 120 + 142 * Math.floor(slot / 3) };
}
