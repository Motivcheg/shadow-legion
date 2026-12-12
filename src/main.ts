import { talkNearby } from './game/world';
import { App } from '@capacitor/app';
import { prepareSave } from './services/save';
import { watchApp } from './services/lifecycle';
import { openHunt, startHunt, forgeAction } from './ui/hunt';
import './styles.css';
import { show, el } from './ui/router';
import { renderTitle, bootFromSave, selectCell, openSquad, openRecruit, openForge, openCampaign, openArena,
  pickClass, hardReset, assignMerc, removeMerc, recruit, upGearAction, toggleTargetAction, startCampaign, startArena, openMenu,
  openInventory, sellAction, equipAction, unequipAction } from './ui/menus';
import { openJournal, redeem, specialize } from './ui/menus';
import { stopSeries, command, training, toggleSpeed, retreat, battleFinish, retryBattle } from './ui/battle';
import { openHero } from './ui/hero';
import { openWorld, npcClose } from './ui/worldui';

type Args = { arg1?: string; arg2?: string };
const actions: Record<string, (args: Args) => void> = {
  openWorld: () => openWorld(),
  selectCell: (a) => selectCell(Number(a.arg1)),
  openSquad: () => openSquad(),
  openRecruit: () => openRecruit(),
  talkNearby: () => talkNearby(),
  openHunt: () => openHunt(),
  clearRun: () => openHunt(true),
  startHunt: (a) => startHunt(Number(a.arg1),a.arg2 === '5' ? 5 : 1),
  stopSeries: () => stopSeries(),
  craft: (a) => forgeAction(a.arg1 ?? '', false),
  socket: (a) => forgeAction(a.arg1 ?? '', true),
  openForge: () => openForge(),
  openCampaign: () => openCampaign(),
  openArena: () => openArena(),
  openMenu: () => openMenu(),
  openInventory: () => openInventory(),
  sellItem: (a) => { if (a.arg1) sellAction(a.arg1, a.arg2 ? Number(a.arg2) : undefined); },
  equipItem: (a) => { if (a.arg1) equipAction(a.arg1, a.arg2 ? Number(a.arg2) : undefined); },
  unequip: (a) => { if (a.arg1) unequipAction(a.arg1); },
  openHero: () => openHero(),
  npcClose: () => npcClose(),
  pickClass: (a) => { if (a.arg1) pickClass(a.arg1); },
  hardReset: () => hardReset(),
  assignMerc: (a) => { if (a.arg1) assignMerc(a.arg1); },
  removeMerc: (a) => { if (a.arg1) removeMerc(Number(a.arg1)); },
  recruit: (a) => recruit(a.arg1 ?? ''),
  choosePath: (a) => specialize(a.arg1 ?? '', a.arg2 ?? ''),
  openJournal: () => openJournal(),
  claim: (a) => redeem(a.arg1 ?? ''),
  train: () => training(),
  markTarget: (a) => command('target',a.arg1),
  issueOrder: (a) => command('order',a.arg1),
  queueSkill: (a) => command('skill',a.arg1),
  pauseFight: () => command('pause'),
  switchMode: () => command('mode'),
  upGear: (a) => { if (a.arg1 && (a.arg2 === 'w' || a.arg2 === 'a')) upGearAction(a.arg1, a.arg2); },
  setTarget: (a) => { if (a.arg1) toggleTargetAction(a.arg1); },
  startCampaign: (a) => { if (a.arg1 && a.arg2) startCampaign(Number(a.arg1), Number(a.arg2)); },
  startArena: (a) => { if (a.arg1) startArena(Number(a.arg1)); },
  toggleSpeed: () => toggleSpeed(),
  retreat: () => retreat(),
  battleFinish: () => battleFinish(),
  retryBattle: () => retryBattle(),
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
    if (id === 'screen-battle') {
      if (el('battle-overlay').style.display === 'flex') battleFinish();
      else if (confirm('Отступить без награды?')) retreat();
    } else if (id === 'screen-world' || id === 'screen-title') {
      void App.minimizeApp();
    } else openWorld();
  });
  boot();
}).catch(() => {
  el('app').textContent = 'Не удалось запустить игру. Перезапусти приложение. Сохранение не сброшено.';
});
