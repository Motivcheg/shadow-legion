// Регрессия роутинга: каждый data-action в разметке и исходниках
// должен иметь экшен в реестре main.ts — и наоборот (без мёртвых экшенов).
// Исходники читаются через import.meta.glob('?raw') — без node-модулей,
// чтобы тест проверялся тем же tsc, что и сборка.

import { describe, it, expect } from 'vitest';

const srcFiles = import.meta.glob('../src/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const htmlFiles = import.meta.glob('../index.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function extractDataActions(): Set<string> {
  const used = new Set<string>();
  for (const text of [Object.values(htmlFiles)[0], ...Object.values(srcFiles)]) {
    for (const m of text.matchAll(/data-action="([A-Za-z0-9_]+)"/g)) used.add(m[1]);
  }
  return used;
}

function extractRegistryKeys(): Set<string> {
  const text = srcFiles['../src/main.ts'];
  const keys = new Set<string>();
  for (const m of text.matchAll(/^ {2}([A-Za-z0-9_]+): \(/gm)) keys.add(m[1]);
  return keys;
}

describe('роутинг: реестр экшенов согласован с разметкой', () => {
  it('каждая кнопка data-action имеет экшен в реестре', () => {
    const used = extractDataActions();
    expect(used.size).toBeGreaterThan(10);
    const reg = extractRegistryKeys();
    const missing = [...used].filter((n) => !reg.has(n));
    expect(missing, 'нет экшенов в реестре main.ts: ' + missing.join(', ')).toEqual([]);
  });

  it('в реестре нет мёртвых экшенов', () => {
    const used = extractDataActions();
    const dead = [...extractRegistryKeys()].filter((n) => !used.has(n));
    expect(dead, 'экшены без кнопок: ' + dead.join(', ')).toEqual([]);
  });
});
