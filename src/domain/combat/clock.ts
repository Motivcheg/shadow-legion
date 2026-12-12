// Simulation runs at 60 ticks per game second regardless of display refresh rate.
export class CombatClock {
  private debt = 0;
  advance(seconds: number, speed: number, step: (dt: number) => void) {
    this.debt += Math.min(0.25, Math.max(0, seconds)) * speed * 60;
    const count = Math.floor(this.debt + 1e-8);
    this.debt -= count;
    for (let i = 0; i < count; i++) step(1 / 60);
    return count / 60;
  }
}
