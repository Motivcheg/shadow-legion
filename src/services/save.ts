import type { GameState } from '../app/state';

const KEY = 'shadow_legion_save_v2';

export function loadState(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as GameState;
  } catch {
    // повреждённое сохранение игнорируем — начинаем заново
  }
  return null;
}

export function persist(state: GameState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // приватный режим: сохранение недоступно, игра продолжается
  }
}

export function clearState(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
