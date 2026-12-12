import { openHunt, startHunt, forgeAction } from './ui/hunt';
import './styles.css';
import { show, el } from './ui/router';
import { renderTitle, bootFromSave, selectCell, openSquad, openRecruit, openForge, openCampaign, openArena,
  pickClass, hardReset, assignMerc, removeMerc, recruit, upGearAction, toggleTargetAction, startCampaign, startArena, openMenu,
  openInventory, sellAction, equipAction, unequipAction } from './ui/menus';
import { toggleSpeed, retreat, battleFinish, retryBattle } from './ui/battle';
import { openHero } from './ui/hero';
import { openWorld, npcClose } from './ui/worldui';

type Args = { arg1?: string; arg2?: string };
const actions: Record<string, (args: Args) => void> = {
  openWorld: () => openWorld(),
  selectCell: (a) => selectCell(Number(a.arg1)),
  openSquad: () => openSquad(),
  openRecruit: () => openRecruit(),
  openHunt: () => openHunt(),
  clearRun: () => openHunt(true),
  startHunt: (a) => startHunt(Number(a.arg1)),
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
  recruit: () => recruit(),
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

boot();
