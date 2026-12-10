import type { UnitDef } from './types';

export const HEROES: Record<string, UnitDef> = {
  warrior: { id: 'hero_warrior', name: 'Воин', cls: 'Ближний бой', hp: 1250, atk: 105, def: 30, spd: 0.85, color: '#e2954a',
    skill: { name: 'Вихрь клинков', kind: 'aoe', mult: 1.7, txt: 'урон всем врагам' } },
  ranger: { id: 'hero_ranger', name: 'Охотница', cls: 'Дальний бой', hp: 980, atk: 128, def: 18, spd: 1.05, color: '#7fb069',
    skill: { name: 'Град стрел', kind: 'aoe', mult: 1.25, txt: 'урон всем врагам' } },
  mage: { id: 'hero_mage', name: 'Магистр', cls: 'Магия', hp: 840, atk: 160, def: 14, spd: 0.85, color: '#8f8fe8',
    skill: { name: 'Метеор', kind: 'aoe', mult: 2.0, txt: 'мощный урон всем врагам' } },
};
