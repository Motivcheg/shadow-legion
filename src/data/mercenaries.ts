import type { UnitDef } from './types';

export type Role = 'tank' | 'warrior' | 'ranger' | 'mage' | 'support' | 'rogue';

export interface MercDef extends UnitDef {
  role: string;
  key: Role;
}

export const MERCS: MercDef[] = [
  { id: 'guard', name: 'Стражник', key: 'tank', cls: 'Защита', role: 'Защита', hp: 1450, atk: 52, def: 42, spd: 0.8, color: '#6f86c8',
    skill: { name: 'Бастион', kind: 'shield', mult: 0.22, txt: 'щит всему отряду' } },
  { id: 'blade', name: 'Наёмный клинок', key: 'warrior', cls: 'Ближний бой', role: 'Ближний бой', hp: 1020, atk: 108, def: 20, spd: 1.0, color: '#d47a5a',
    skill: { name: 'Рассечение', kind: 'single', mult: 2.2, txt: 'тяжёлый удар' } },
  { id: 'archer', name: 'Лучница', key: 'ranger', cls: 'Дальний бой', role: 'Дальний бой', hp: 860, atk: 118, def: 15, spd: 1.2, color: '#a8c47f',
    skill: { name: 'Тройной выстрел', kind: 'multi', mult: 0.9, hits: 3, txt: '3 удара' } },
  { id: 'sorceress', name: 'Чародейка', key: 'mage', cls: 'Магия', role: 'Магия', hp: 800, atk: 142, def: 12, spd: 0.9, color: '#b07fd4',
    skill: { name: 'Огненный шторм', kind: 'aoe', mult: 1.5, txt: 'урон всем врагам' } },
  { id: 'priest', name: 'Жрица', key: 'support', cls: 'Поддержка', role: 'Поддержка', hp: 920, atk: 68, def: 18, spd: 1.0, color: '#e8d47f',
    skill: { name: 'Молитва', kind: 'heal', mult: 3.2, txt: 'лечение отряда' } },
  { id: 'shade', name: 'Тенеплёт', key: 'rogue', cls: 'Ближний бой', role: 'Ближний бой', hp: 880, atk: 128, def: 16, spd: 1.3, color: '#8f7fb0',
    skill: { name: 'Удар в спину', kind: 'weakest', mult: 2.6, txt: 'удар по раненому' } },
];

export const RECRUIT_COST = 600;
export const ROLE_ENEMY: Record<Role, string> = {
  tank: 'страж', warrior: 'клинок', ranger: 'стрелок',
  mage: 'чародей', support: 'жрец', rogue: 'тень',
};
export function findMerc(id: string): MercDef | undefined {
  return MERCS.find((m) => m.id === id);
}
