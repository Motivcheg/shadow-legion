import type { UnitDef } from './types';

// Классы героя. skill — ульта (100 ярости), skill2 — средняя способность (60 ярости,
// перезарядка 4 действия), passive — описательный титул (эффекты — в боевом майлстоуне).

export const HEROES: Record<string, UnitDef> = {
  warrior: {
    id: 'hero_warrior', name: 'Воин', cls: 'Ближний бой', hp: 1250, atk: 105, def: 30, spd: 0.85, color: '#e2954a',
    skill: { name: 'Вихрь клинков', kind: 'aoe', mult: 1.7, txt: 'урон всем врагам' },
    skill2: { name: 'Пробивной удар', kind: 'single', mult: 2.2, txt: 'тяжёлый удар по переднему врагу' },
    passive: { name: 'Стойкость', txt: 'Дисциплина клинка: ярость копится ровно и не срывается.' },
  },
  ranger: {
    id: 'hero_ranger', name: 'Охотница', cls: 'Дальний бой', hp: 980, atk: 128, def: 18, spd: 1.05, color: '#7fb069',
    skill: { name: 'Град стрел', kind: 'aoe', mult: 1.25, txt: 'урон всем врагам' },
    skill2: { name: 'Двойной залп', kind: 'multi', mult: 0.9, hits: 4, txt: '4 стрелы по случайным врагам' },
    passive: { name: 'Меткость', txt: 'Глаз не дрожит: каждый выстрел ложится точно в цель.' },
  },
  mage: {
    id: 'hero_mage', name: 'Магистр', cls: 'Магия', hp: 840, atk: 160, def: 14, spd: 0.85, color: '#8f8fe8',
    skill: { name: 'Метеор', kind: 'aoe', mult: 2.0, txt: 'мощный урон всем врагам' },
    skill2: { name: 'Оковы тени', kind: 'weakest', mult: 1.6, txt: 'мощный урон по раненому врагу' },
    passive: { name: 'Резонанс', txt: 'Тень откликается на зов и не отпускает врага.' },
  },
};
