import { expect, it, vi } from 'vitest';
import { defaultState } from '../src/app/state';
import { prepareSave, loadState, persist, clearState } from '../src/services/save';

const storage = vi.hoisted(() => new Map<string, string>());
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: async ({key}: {key: string}) => ({value: storage.get(key) ?? null}),
    set: async ({key,value}: {key: string; value: string}) => { storage.set(key, value); },
    remove: async ({key}: {key: string}) => { storage.delete(key); },
  },
}));

it('записывает снимки по порядку, восстанавливает и дожидается сброса', async () => {
  const s = defaultState('warrior');
  const { forge } = await import('../src/domain/forge');
  forge(s).shards = 12;
  persist(s);
  s.gold = 521;
  persist(s);
  s.gold = 0;
  await vi.waitFor(() => expect([...storage.values()][0]).toContain('"gold":521'));
  await prepareSave();
  expect(loadState()?.gold).toBe(521);
  expect(loadState()?.forge?.shards).toBe(12);
  persist(s);
  await clearState();
  await prepareSave();
  expect(loadState()).toBeNull();
});
