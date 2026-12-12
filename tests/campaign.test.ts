import { expect, it } from 'vitest';
import { advance, stage, arenaReward } from '../src/domain/campaign';
import { CH_NAMES, WAVES_PER_CH } from '../src/data/chapters';

it('rejects locked and invalid stages', () => {
  const s = { chapter: 1, wave: 1 };
  for (const w of [0, 1.5, 2, NaN]) expect(stage(s, 1, w)).toBeNull();
  advance(s, 2, 1);
  expect(s).toEqual({ chapter: 1, wave: 1 });
});

it('gives full rewards once and half on replay', () => {
  const s = { chapter: 1, wave: 1 };
  expect(stage(s, 1, 1)?.reward).toEqual({ gold: 78, xp: 52 });
  advance(s, 1, 1);
  expect(stage(s, 1, 1)?.reward).toEqual({ gold: 39, xp: 26 });
});

it('preserves current wave after replaying an earlier boss', () => {
  const s = { chapter: 2, wave: 3 };
  advance(s, 1, WAVES_PER_CH);
  expect(s).toEqual({ chapter: 2, wave: 3 });
});

it('finishes every chapter and keeps the final boss replayable', () => {
  const s = { chapter: 1, wave: 1 };
  for (let c = 1; c <= CH_NAMES.length; c++) {
    for (let w = 1; w <= WAVES_PER_CH; w++) {
      expect(stage(s, c, w)?.replay).toBe(false);
      advance(s, c, w);
    }
  }
  expect(stage(s, s.chapter, s.wave)).toBeNull();
  expect(stage(s, CH_NAMES.length, WAVES_PER_CH)?.replay).toBe(true);
});

it('removes arena bonus at zero streak', () => {
  expect(arenaReward(3)).toEqual({ gold: 190, xp: 54 });
  expect(arenaReward(0)).toEqual({ gold: 100, xp: 30 });
});
