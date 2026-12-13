import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { GameState } from '../app/state';

const KEY = 'shadow_legion_alpha_094';

const native = Capacitor.isNativePlatform();
let snapshot: string | null = null;
let pending = Promise.resolve();
export async function prepareSave() {
  if (native) snapshot = (await Preferences.get({key: KEY})).value;
}

let readOnly = false;
let warned = false;

export function loadState(): GameState | null {
  try {
    const raw = native ? snapshot : localStorage.getItem(KEY);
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
  if (native) {
    const value = JSON.stringify(state);
    pending = pending.then(() => Preferences.set({key: KEY, value})).catch(() => {
      if (!warned) alert('Ошибка записи на устройство. Проверь свободное место.');
      warned = true;
    });
    return;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    if (!warned) alert('Не удалось сохранить прогресс. Проверь доступ к хранилищу браузера.');
    warned = true;
  }
}

export async function clearState(): Promise<void> {
  if (native) {
    await pending;
    await Preferences.remove({key: KEY});
    return;
  }
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
