// HUD карты: золото, уровень, сила, опыт.

import { getGame, powerOf } from '../app/state';
import { el } from './router';

export function renderHud(): void {
  const s = getGame();
  el('hud-gold').textContent = String(s.gold);
  el('hud-lvl').textContent = String(s.level);
  el('hud-power').textContent = String(powerOf('hero_'+s.cls));
  const need = 150 * s.level;
  el('hud-xp').style.width = Math.min(100, (s.xp / need) * 100) + '%';
  el('hud-xptxt').textContent = 'Опыт: ' + s.xp + ' / ' + need;
}
