import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

let inactive = false;
let suspendedAt: number | null = null;
let pausedFor = 0;
export function isPaused() { return inactive || document.hidden; }
export function playTime() { return (suspendedAt ?? performance.now()) - pausedFor; }

function updatePause() {
  if (isPaused()) {
    document.dispatchEvent(new Event('world-stop'));
    suspendedAt ??= performance.now();
  }
  else if (suspendedAt !== null) {
    pausedFor += performance.now() - suspendedAt;
    suspendedAt = null;
  }
}

export function watchApp(back: () => void) {
  document.addEventListener('visibilitychange', updatePause);
  updatePause();
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('appStateChange', ({ isActive }) => {
    inactive = !isActive;
    updatePause();
  });
  void App.addListener('backButton', back);
}
