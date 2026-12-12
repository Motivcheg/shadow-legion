import { App } from '@capacitor/app';
import { prepareSave } from './services/save';
import { watchApp } from './services/lifecycle';
import { forgeAction } from './ui/hunt';
import './styles.css';
import { show, el } from './ui/router';
import { renderTitle, bootFromSave, openForge, pickClass, hardReset, upGearAction, openMenu,
  openInventory, sellAction, equipAction, unequipAction } from './ui/menus';
import { openHero } from './ui/hero';
import { openWorld } from './ui/worldui';

type Args = { arg1?: string; arg2?: string };
const actions: Record<string, (args: Args) => void> = {
  openWorld: () => openWorld(),
  craft: (a) => forgeAction(a.arg1 ?? '', false),
  socket: (a) => forgeAction(a.arg1 ?? '', true),
  openForge: () => openForge(),
  openMenu: () => openMenu(),
  openInventory: () => openInventory(),
  sellItem: (a) => { if (a.arg1) sellAction(a.arg1, a.arg2 ? Number(a.arg2) : undefined); },
  equipItem: (a) => { if (a.arg1) equipAction(a.arg1, a.arg2 ? Number(a.arg2) : undefined); },
  unequip: (a) => { if (a.arg1) unequipAction(a.arg1); },
  openHero: () => openHero(),
  pickClass: (a) => { if (a.arg1) pickClass(a.arg1); },
  hardReset: () => hardReset(),
  upGear: (a) => { if (a.arg1 && (a.arg2 === 'w' || a.arg2 === 'a')) upGearAction(a.arg1, a.arg2); },
};

document.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement | null;
  const node = target?.closest('[data-action]');
  if (!node) return;
  const name = node.getAttribute('data-action') ?? '';
  const fn = actions[name];
  if (!fn) return;
  fn({ arg1: node.getAttribute('data-arg1') ?? undefined, arg2: node.getAttribute('data-arg2') ?? undefined });
});

function boot(): void {
  if (bootFromSave()) openWorld();
  else { renderTitle(); show('screen-title'); }
  void el('app');
}

prepareSave().then(() => {
  watchApp(() => {
    const id = document.querySelector('.screen.active')?.id;
    if (id === 'screen-world' || id === 'screen-title') {
      void App.minimizeApp();
    } else openWorld();
  });
  boot();
}).catch(() => {
  el('app').textContent = 'Не удалось запустить игру. Перезапусти приложение. Сохранение не сброшено.';
});
