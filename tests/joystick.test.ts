import { it, expect } from 'vitest';
import { stickVector } from '../src/game/joystick';

it('игнорирует дрожание пальца и нулевое отклонение', () => {
  for (const n of [0, 3, 7]) expect(stickVector(n,0).vx).toBe(0);
});

it('набирает скорость плавно и ограничивает радиус', () => {
  expect(stickVector(25.5, 0).vx).toBeCloseTo(.5);
  const v = stickVector(-300,400);
  expect(v.vx).toBeCloseTo(-.6);
  expect(v.vy).toBeCloseTo(.8);
  expect(Math.hypot(v.left,v.top)).toBeCloseTo(44);
  expect(Math.hypot(v.vx,v.vy)).toBeCloseTo(1);
});
