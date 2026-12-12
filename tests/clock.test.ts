import { expect, it } from 'vitest';
import { CombatClock } from '../src/domain/combat/clock';
import { Battle, type UnitSpec } from '../src/domain/combat/engine';
import { initNewGame, statsOf } from '../src/app/state';

function simulate(fps: number, speed: number) {
  initNewGame('warrior');
  const spec: UnitSpec = { id: 'hero', name: 'hero', side: 'L', stats: statsOf('hero_warrior'), x: 1, y: 1, w: 1 };
  const b = new Battle([spec], [{ ...spec, id: 'enemy', side: 'R', x: 10 }], 135);
  const c = new CombatClock();
  for (let i = 0; i < fps * 30 / speed; i++) c.advance(1/fps, speed, dt => b.step(dt));
  return { winner: b.winner, time: b.time, hp: b.units.map(u => u.hp), events: b.takeEvents().map(e => e.type) };
}

it('события боя совпадают при разных FPS и ускорениях', () => {
  const baseline = simulate(60, 1);
  expect(baseline.winner).toBeTruthy();
  for (const fps of [15,30,60,90,120,144]) {
    for (const speed of [1,2,3]) expect(simulate(fps,speed)).toEqual(baseline);
  }
});

it('не проигрывает длительную паузу за один кадр', () => {
  const c = new CombatClock();
  expect(c.advance(600,1,()=>{})).toBe(0.25);
});
