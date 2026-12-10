// DOM-слой мира: открытие/закрытие сцены, подсказка взаимодействия, диалог NPC.

import { show, el } from './router';
import { hub } from './menus';
import { launchWorld, destroyWorld, setDialogOpen } from '../game/world';
import { NPCS, AREA_NAME, type NpcDef } from '../data/world';
import { getGame } from '../app/state';
import { HEROES } from '../data/heroes';

let active = false;

export function openWorld(): void {
  show('screen-world');
  if (active) return;
  active = true;
  el<HTMLElement>('hud-area').textContent = AREA_NAME;
  setDialogOpen(false);
  hideDialog();
  setPrompt(null);
  const s = getGame();
  const hero = HEROES[s.cls];
  launchWorld(el('world-canvas'), {
    heroColor: hero.color,
    heroName: hero.name,
    onLeave: () => { /* оставлено под двери в другие локации (M5) */ },
    onPrompt: (text) => setPrompt(text),
    onTalk: (npc) => showDialog(npc),
  });
}

export function worldLeave(): void {
  if (active) {
    destroyWorld();
    active = false;
  }
  hideDialog();
  setPrompt(null);
  hub();
}

export function npcClose(): void {
  hideDialog();
  setDialogOpen(false);
}

function setPrompt(text: string | null): void {
  const p = el<HTMLElement>('world-prompt');
  if (!text) { p.style.display = 'none'; return; }
  p.textContent = text;
  p.style.display = 'block';
}

function showDialog(npc: NpcDef): void {
  const d = el<HTMLElement>('world-dialog');
  el<HTMLElement>('wd-name').textContent = npc.name;
  el<HTMLElement>('wd-text').textContent = npc.lines[0] ?? '';
  d.style.display = 'block';
  setDialogOpen(true);
}

function hideDialog(): void {
  el<HTMLElement>('world-dialog').style.display = 'none';
}

export function npcCount(): number { return NPCS.length; }
