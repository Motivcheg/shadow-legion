import {it,expect,beforeEach} from 'vitest';
import {getGame,initNewGame,setGame} from '../src/app/state';
import {Field,distance} from '../src/domain/field';
import {sites,wreck,coaches,edge,landId} from '../src/domain/continent';
import {move,waypoint} from '../src/domain/atlas';
import {caravanCard} from '../src/ui/continent';
beforeEach(()=>initNewGame('warrior'));
function idle(f:Field,n=31){for(let i=0;i<n;i++)f.step(.05,0,0,false);}
function reload(){
  setGame(JSON.parse(JSON.stringify(getGame())));
  return new Field(()=>{},()=>.95);
}
it.each(['warrior','ranger','mage'])('%s can recover the cargo at level three after a reload and get paid once',cls=>{
  initNewGame(cls);getGame().level=3;
  let f=reload();
  expect(f.caravan('start')).toBe(true);
  expect(f.caravan('iron')).toBe(false);
  f.hero={...sites[2]};idle(f,20);f.step(.05,1,0,false);
  expect(f.searchTime).toBe(0);
  idle(f);
  expect(f.state.caravan).toBe('fight');
  f=reload();expect(f.caravan('resume')).toBe(true);
  expect(f.goal).toBe(wreck);
  const target=f.mobs.find(m=>m.raider)!;
  f.hero={...wreck};f.target=target;
  for(let i=0;i<500 && target.hp>0;i++)f.step(.05,0,0,true);
  expect(f.state.caravan).toBe('deliver');
  expect(f.hp).toBeGreaterThan(0);
  f.state.landmarks=[3];
  expect(f.voyageTo(3)).toBe(false);
  f.hero={...sites[3]};idle(f);
  expect(f.state.caravan).toBe('claim');
  expect(f.caravan('amber')).toBe(false);
  expect(f.caravan('resume')).toBe(true);
  const before=f.state.gold,amber=f.state.materials?.['Янтарь']??0;
  expect(f.caravan('amber')).toBe(true);
  expect(f.state.materials?.['Янтарь']).toBe(amber+5);
  expect(f.state.gold).toBe(before+180);
  f=reload();expect(f.caravan('iron')).toBe(false);
  expect(f.caravan('start')).toBe(false);
  expect(caravanCard(f)).toContain('8 рейсов');
});
it('every coach stop has a safe, walkable final approach',()=>{
  for(const stop of coaches){
    const f=reload(),s=f.state,key='ride'+stop.index;
    delete s.caravan;
    expect(f.caravan(key)).toBe(false);
    s.caravan='done';s.gold=stop.fare-1;
    expect(f.caravan(key)).toBe(false);
    s.gold++;f.mobs[0].aggro=true;
    expect(f.caravan(key)).toBe(false);
    f.mobs[0].aggro=false;
    expect(f.caravan(key)).toBe(true);
    expect(f.destination).toBe(landId+stop.index);
    expect(s.gold).toBe(0);
    expect(edge(stop.x,stop.y)).toBeGreaterThan(100);
    idle(f,1);
    expect(f.nearest(f.hero,300)).toBeNull();
    expect(s.landmarks?.includes(stop.index)).toBeFalsy();
    const goal=sites[stop.index];
    expect(distance(f.hero,goal)).toBeCloseTo(6000);
    for(let i=0;i<700 && distance(f.hero,goal)>60;i++){
      const n=waypoint(f.hero,goal),a=Math.atan2(n.y-f.hero.y,n.x-f.hero.x);
      move(f.hero,10*Math.cos(a),10*Math.sin(a));
    }
    expect(distance(f.hero,goal),goal.name).toBeLessThanOrEqual(60);
  }
});
it('supply orders are locked before the rescue, rotate and debit exactly once',()=>{
  const f=reload(),s=f.state;
  const before=s.gold;
  s.materials={'Железо':8,'Шкура':5,'Янтарь':6};
  expect(f.caravan('supply')).toBe(false);
  s.caravan='done';
  expect(f.caravan('supply')).toBe(true);
  expect(s.gold).toBe(before+40);
  expect(s.materials['Железо']).toBe(4);
  expect(f.caravan('supply')).toBe(true);
  expect(f.caravan('supply')).toBe(true);
  expect(s.gold).toBe(before+150);
  const resumed=reload();
  expect(resumed.caravan('supply')).toBe(true);
  expect(resumed.caravan('supply')).toBe(false);
  expect(resumed.state.gold).toBe(before+190);
});
