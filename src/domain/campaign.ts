import { CH_NAMES, WAVES_PER_CH } from '../data/chapters';

type Progress = { chapter: number; wave: number };

export function stage(s: Progress, chapter: number, wave: number) {
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > CH_NAMES.length ||
      !Number.isInteger(wave) || wave < 1 || wave > WAVES_PER_CH) return null;
  const index = (chapter - 1) * WAVES_PER_CH + wave;
  const current = (s.chapter - 1) * WAVES_PER_CH + s.wave;
  if (index > current) return null;
  const replay = index < current;
  const boss = wave === WAVES_PER_CH;
  const factor = (boss ? 2.5 : 1) * (replay ? 0.5 : 1);
  return {
    replay, boss,
    reward: { gold: Math.round((60 + 18 * index) * factor), xp: Math.round((40 + 12 * index) * factor) },
  };
}

export function advance(s: Progress, chapter: number, wave: number) {
  const entry = stage(s, chapter, wave);
  if (!entry || entry.replay) return;
  if (entry.boss) {
    s.chapter++;
    s.wave = 1;
  } else s.wave++;
}

export function arenaReward(streak: number) {
  return { gold: 100 + 30 * streak, xp: 30 + 8 * streak };
}
