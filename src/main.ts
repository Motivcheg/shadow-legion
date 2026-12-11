import './styles.css';
import { show, el } from './ui/router';
import { renderTitle, hub, bootFromSave, openSquad, openRecruit, openForge, openCampaign, openArena,
  pickClass, hardReset, assignMerc, removeMerc, recruit, upGearAction, toggleTargetAction, startCampaign, startArena } from './ui/menus';
import { toggleSpeed, retreat, battleFinish, retryBattle } from './ui/battle';
import { openHero } from './ui/hero';
import { openWorld, worldLeave, npcClose } from './ui/worldui';

type Args = { arg1?: string; arg2?: string };
const actions: Record<string, (args: Args) => void> = {
  hub: () => hub(),
  openSquad: () => openSquad(),
  openRecruit: () => openRecruit(),
  openForge: () => openForge(),
  openCampaign: () => openCampaign(),
  openArena: () => openArena(),
  openWorld: () => openWorld(),
  openHero: () => openHero(),
  worldLeave: () => worldLeave(),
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
  if (bootFromSave()) hub();
  else { renderTitle(); show('screen-title'); }
  void el('app');
}

boot();
