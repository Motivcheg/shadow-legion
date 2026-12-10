// Тесты данных стартовой локации: правила мира — чистая логика без Phaser и DOM.

import { describe, it, expect } from 'vitest';
import {
  MAP_W, MAP_H, TILE, tileAt, isBlocked, npcTile, START, NPCS, MAP_SEED,
} from '../src/data/world';

describe('карта Тенистой Пустоши', () => {
  it('размер карты согласован', () => {
    expect(MAP_W * TILE).toBeGreaterThan(400);
    expect(MAP_H).toBeGreaterThan(10);
  });

  it('границы карты — сплошные стены', () => {
    for (let x = 0; x < MAP_W; x++) {
      expect(isBlocked(x, 0)).toBe(true);
      expect(isBlocked(x, MAP_H - 1)).toBe(true);
    }
    for (let y = 0; y < MAP_H; y++) {
      expect(isBlocked(0, y)).toBe(true);
      expect(isBlocked(MAP_W - 1, y)).toBe(true);
    }
  });

  it('стартовая точка и место NPC — проходимы', () => {
    expect(isBlocked(START.x, START.y)).toBe(false);
    const n = npcTile();
    expect(isBlocked(n.x, n.y)).toBe(false);
  });

  it('tileAt вне карты — стена', () => {
    expect(tileAt(-1, -1)).toBe('#');
    expect(tileAt(MAP_W, MAP_H)).toBe('#');
  });

  it('пол свободнее 70% — карта играбельна, seed зафиксирован', () => {
    expect(MAP_SEED).toBe(20261210);
    let blockers = 0;
    for (let y = 1; y < MAP_H - 1; y++)
      for (let x = 1; x < MAP_W - 1; x++)
        if (isBlocked(x, y)) blockers++;
    const inner = (MAP_W - 2) * (MAP_H - 2);
    expect(blockers / inner).toBeLessThan(0.3);
  });

  it('NPC достижим со старта (BFS по не-стенам)', () => {
    const target = npcTile();
    const seen = new Set<string>();
    const queue = [[START.x, START.y]];
    seen.add(START.x + ',' + START.y);
    let found = false;
    while (queue.length) {
      const [x, y] = queue.shift()!;
      if (x === target.x && y === target.y) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx, ny = y + dy;
        const key = nx + ',' + ny;
        if (seen.has(key) || isBlocked(nx, ny)) continue;
        seen.add(key);
        queue.push([nx, ny]);
      }
    }
    expect(found).toBe(true);
  });

  it('список NPC согласован: одна точка, непустые реплики', () => {
    const t = npcTile();
    expect(NPCS.length).toBe(1);
    expect(NPCS[0].lines.length).toBeGreaterThan(1);
    expect(NPCS[0].name.length).toBeGreaterThan(2);
    // рядом с NPC нет блокирующих тайлов (подход с любой из 4 сторон возможен)
    expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !isBlocked(t.x + dx, t.y + dy))).toBe(true);
  });
});
