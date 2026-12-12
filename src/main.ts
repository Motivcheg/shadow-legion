import { openBounties, collectReward } from './ui/bounties';
import { App } from '@capacitor/app';
import { prepareSave } from './services/save';
import { watchApp } from './services/lifecycle';
import { dismantle, forgeAction, openForge, openInventory, inspect } from './ui/hunt';
import './styles.css';
import { show, el } from './ui/router';
import { renderTitle, bootFromSave, pickClass, hardReset, openMenu,
  sellAction, equipAction, unequipAction } from './ui/menus';
import { openHero } from './ui/hero';
import { openWorld, track, town } from './ui/worldui';

type Args = { arg1?: string; arg2?: string };
const actions: Record<string, (args: Args) => void> = {
  town: (a) => town(a.arg1??'',a.arg2),
  route: (a) => town('route',a.arg1),
  openWorld: () => openWorld(),
  openBounties: () => openBounties(),
  track: (a) => track(a.arg1),
  collect: (a) => collectReward(a.arg1 ?? ''),
  craft: (a) => forgeAction(a.arg1 ?? '', false),
  socket: (a) => forgeAction(a.arg1 ?? '', true),
  openForge: (a) => openForge(a.arg1 ? Number(a.arg1) : undefined),
  inspect: (a) => inspect(a.arg1 ?? '',Number(a.arg2)),
  closeItem: () => el<HTMLDialogElement>('item-sheet').close(),
  enhance: () => forgeAction('enhance',false),
  openMenu: () => openMenu(),
  openInventory: () => openInventory(),
  salvage: (a) => { if(a.arg1) dismantle(a.arg1,a.arg2?Number(a.arg2):undefined); },
  sellItem: (a) => { if (a.arg1) sellAction(a.arg1, a.arg2 ? Number(a.arg2) : undefined); },
  equipItem: (a) => { if (a.arg1) equipAction(a.arg1, a.arg2 ? Number(a.arg2) : undefined); },
  unequip: (a) => { if (a.arg1) unequipAction(a.arg1); },
  openHero: () => openHero(),
  pickClass: (a) => { if (a.arg1) pickClass(a.arg1); },
  hardReset: () => hardReset(),
};

document.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement | null;
  const node = target?.closest('[data-action]');
  if (!node) return;
  const name = node.getAttribute('data-action') ?? '';
  const fn = actions[name];
  if (!fn) return;
  if (node.closest('dialog')) el<HTMLDialogElement>('item-sheet').close();
  fn({ arg1: node.getAttribute('data-arg1') ?? undefined, arg2: node.getAttribute('data-arg2') ?? undefined });
});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !el<HTMLDialogElement>('item-sheet').open && document.querySelector('.drawer.active')) openWorld();
});

function boot(): void {
  if (bootFromSave()) openWorld();
  else { renderTitle(); show('screen-title'); }
  void el('app');
}

prepareSave().then(() => {
  watchApp(() => {
    const sheet=el<HTMLDialogElement>('item-sheet');
    if (sheet.open) { sheet.close(); return; }
    const id = document.querySelector('.screen.active')?.id;
    if (id === 'screen-world' || id === 'screen-title') {
      void App.minimizeApp();
    } else openWorld();
  });
  boot();
}).catch(() => {
  el('app').textContent = 'Не удалось запустить игру. Перезапусти приложение. Сохранение не сброшено.';
});
