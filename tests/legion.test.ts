import { it, expect, beforeEach } from 'vitest';
import { getGame, initNewGame, statsOf } from '../src/app/state';
import { choosePath, claim, hire, victory } from '../src/domain/legion';
import { Battle, type UnitSpec } from '../src/domain/combat/engine';
import { HEROES } from '../src/data/heroes';
import { forge } from '../src/domain/forge';

beforeEach(() => initNewGame('warrior'));

function duel() {
  const ally: UnitSpec = { id:'hero_warrior', name:'Герой', stats:statsOf('hero_warrior'),
    side:'L', skill2:HEROES.warrior.skill2, x:100, y:100, w:24 };
  const b = new Battle([ally],[{ ...ally, id:'boss', side:'R', isBoss:true, x:600 }], 7);
  for (const u of b.units) u.atkT = 99;
  return b;
}

it('перехват отменяет удар, затем восстанавливаются два приказа', () => {
  const b = duel(), o = b.orders;
  expect(o.use('interrupt')).toBe(false);
  b.step(2);
  expect(o.use('interrupt')).toBe(true);
  expect(o.use('rally')).toBe(false);
  expect(o.exposed).toBe(4);
  b.step(4);
  expect(b.units[0].hp).toBe(b.units[0].maxHp);
  expect(o.exposed).toBe(0);
  o.tick(5);
  expect(o.points).toBe(1);
  o.tick(9);
  expect(o.points).toBe(2);
});

it('авто прикрывает, ручное управление оставляет выбор игроку', () => {
  const a = duel(), m = duel();
  m.orders.setMode('manual');
  for (const b of [a,m]) { b.step(2); b.step(2.5); b.step(.5); }
  expect(a.orders.blocks).toBe(1);
  expect(m.orders.points).toBe(2);
  expect(a.units[0].hp).toBeGreaterThan(m.units[0].hp);
});

it('навык можно отменить, оглушение откладывает расход ярости', () => {
  const b = duel(), h = b.units[0], o = b.orders;
  h.atkT = 0;
  h.rage = 60;
  expect(o.queue(h,'ultimate')).toBe(false);
  o.queue(h,'minor');
  o.queue(h,'minor');
  expect(o.queued).toBeNull();
  o.queue(h,'minor');
  h.stun = 1;
  b.step(.05);
  expect(h.rage).toBe(60);
  h.atkT = 0;
  b.step(.05);
  expect(h.s2cd).toBe(4);
  expect(h.rage).toBe(0);
  expect(o.queued).toBeNull();
});

it('копить сохраняет ярость для главного навыка', () => {
  const b = duel(), h = b.units[0];
  b.orders.setMode('reserve');
  h.rage = 60;
  h.atkT = 0;
  b.step(.05);
  expect(h.rage).toBeGreaterThan(60);
  h.rage = 100;
  h.atkT = 0;
  b.step(.05);
  expect(h.rage).toBe(0);
});

it('метка сбрасывается при гибели цели', () => {
  const b = duel(), o = b.orders;
  expect(o.select(b.units,'hero_warrior')).toBe(false);
  expect(o.select(b.units,'boss')).toBe(true);
  b.units[1].hp = 1;
  b.units[0].atkT = 0;
  b.step(.05);
  expect(o.focus).toBeNull();
  expect(b.winner).toBe('L');
});

it('затяжной бой завершается без победы', () => {
  const b = duel();
  b.step(120);
  expect(b.timedOut).toBe(true);
  expect(b.winner).toBe('R');
});

it('победы засчитываются только бойцам в строю, пути можно менять', () => {
  const s = getGame();
  expect(choosePath(s,'guard','first')).toBe(false);
  for (let i=0;i<3;i++) victory(s,'hunt',false,0);
  expect(choosePath(s,'priest','first')).toBe(false);
  expect(choosePath(s,'guard','first')).toBe(true);
  const guard: UnitSpec = { id:'guard', name:'Страж', side:'L', x:0,y:0,w:24,
    stats:statsOf('guard'), path:s.paths?.guard };
  expect(new Battle([guard],[],1).units[0].skill.mult).toBe(.3);
  expect(choosePath(s,'guard','second')).toBe(true);
  expect(statsOf('guard').skill.mult).toBe(.22);
});

it('контракт нельзя получить заранее или дважды после загрузки', () => {
  const s = getGame(), gold = s.gold, shards = forge(s).shards;
  expect(claim(s,'timing')).toBe(false);
  victory(s,'campaign',true,1);
  expect(claim(s,'timing')).toBe(true);
  expect(s.gold).toBe(gold+120);
  expect(forge(s).shards).toBe(shards+6);
  expect(claim(JSON.parse(JSON.stringify(s)),'timing')).toBe(false);
});

it('нанимается выбранный спутник, повторно деньги не списываются', () => {
  const s = getGame();
  s.gold = 0;
  expect(hire(s,'shade')).toBe(false);
  s.gold = 5000;
  expect(hire(s,'shade')).toBe(true);
  const rest = s.gold;
  expect(hire(s,'shade')).toBe(false);
  expect(s.gold).toBe(rest);
  expect(s.owned).toContain('shade');
});

it('раннее прерывание не даёт боссу дополнительных атак', () => {
  const b = duel();
  b.step(2);
  b.units[1].atkT = 0;
  b.orders.use('interrupt');
  for (let i = 0; i < 75; i++) b.step(.05);
  expect(b.units[0].hp).toBe(b.units[0].maxHp);
  for (let i = 0; i < 10; i++) b.step(.05);
  expect(b.units[0].hp).toBeLessThan(b.units[0].maxHp);
});
