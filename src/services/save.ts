import type { GameState } from '../app/state';

const KEY = 'shadow_legion_save_v2';

let readOnly = false;
let warned = false;

export function loadState(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as GameState;
      if (!s.forge && s.cls) {
        try { localStorage.setItem(KEY + '_before_forge', raw); }
        catch {
          readOnly = true;
          alert('Нет места для копии. Старое сохранение защищено. Прогресс этой сессии не сохранится.');
        }
      }
      return s;
    }
  } catch {
    // повреждённое сохранение игнорируем — начинаем заново
  }
  return null;
}

export function persist(state: GameState): void {
  if (readOnly) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    if (!warned) alert('Не удалось сохранить прогресс. Проверь доступ к хранилищу браузера.');
    warned = true;
  }
}

export function clearState(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
