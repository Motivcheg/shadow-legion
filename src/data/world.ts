// Стартовая локация «Тенистая Пустошь». Только данные: карта детерминированная
// (один и тот же seed), генерация без DOM и Phaser.

export const TILE = 32;
export const MAP_W = 32;
export const MAP_H = 22;

export const AREA_NAME = 'Тенистая Пустошь';

// Символы карты: '#' стена, '.' пол, 'T' дерево, 'R' камень, 'N' NPC.
export type TileChar = '#' | '.' | 'T' | 'R' | 'N';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MAP_SEED = 20261210;

const grid: string[][] = (() => {
  const rng = mulberry32(MAP_SEED);
  const g: string[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    const row: string[] = [];
    for (let x = 0; x < MAP_W; x++) {
      if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) row.push('#');
      else {
        const r = rng();
        row.push(r < 0.07 ? 'T' : r < 0.115 ? 'R' : '.');
      }
    }
    g.push(row);
  }
  // Старт и NPC: расчистим место и прямой путь между ними.
  const clear = (x: number, y: number): void => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx > 0 && ny > 0 && nx < MAP_W - 1 && ny < MAP_H - 1) g[ny][nx] = '.';
      }
  };
  const start = { x: 2, y: MAP_H - 3 };
  const npcSpot = { x: 14, y: 4 };
  clear(start.x, start.y);
  clear(npcSpot.x, npcSpot.y);
  g[npcSpot.y][npcSpot.x] = 'N';
  // carve прямой линии старт -> NPC, чтобы связность была гарантирована.
  let cx = start.x, cy = start.y;
  while (cx !== npcSpot.x || cy !== npcSpot.y) {
    if (cx !== npcSpot.x) cx += Math.sign(npcSpot.x - cx);
    else if (cy !== npcSpot.y) cy += Math.sign(npcSpot.y - cy);
    if (g[cy][cx] === 'T' || g[cy][cx] === 'R') g[cy][cx] = '.';
  }
  return g;
})();

export const START = { x: 2, y: MAP_H - 3 };

export function tileAt(x: number, y: number): string {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return grid[y][x];
}

export function isBlocked(x: number, y: number): boolean {
  return tileAt(x, y) !== '.' && tileAt(x, y) !== 'N';
}

export function npcTile(): { x: number; y: number } {
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++)
      if (grid[y][x] === 'N') return { x, y };
  throw new Error('На карте нет NPC');
}

export interface NpcDef {
  id: string;
  name: string;
  lines: string[];
}

// Координаты NPC берутся из карты (символ 'N'), данные хранят только текст.
export const NPCS: NpcDef[] = [
  {
    id: 'herald',
    name: 'Глашатай Орр',
    lines: [
      'Наконец-то. Командир теневого легиона должен знать свою землю на ощупь.',
      'За этой рощей — Пепельные ходы: там бродит то, что не должно бродить.',
      'Собери отряд покрепче и держись дороги. В лагере ждут новых наёмников.',
    ],
  },
];
