import {it,expect} from 'vitest';
import {guardians,bridge,river,edge,sites,roads,centre,landId,patrols} from '../src/domain/continent';
import {move,waypoint,inTown} from '../src/domain/atlas';
import {Field,distance} from '../src/domain/field';
import {initNewGame} from '../src/app/state';
import {ridgeTile,section} from '../src/game/realm/highlands';
import {continentMap} from '../src/ui/continent';

it('outpost bosses keep their identity after respawn and guarantee every third relic independently',()=>{
  initNewGame('warrior');
  const f=new Field(()=>{},()=>.99);
  guardians.forEach((g,i)=>{
    const m=f.mobs.find(v=>v.guardian===i)!;
    Object.assign(f.hero,sites[12+i]);
    f.step(.01,0,0,false);
    expect(m.aggro).toBe(false);
    expect(continentMap(f)).toContain(g.name);
    for(let n=1;n<=3;n++){
      m.hp=0;
      f['reward'](m);
      expect(f.state.guardians?.[i]).toBe(n);
      expect(f.state.inventory?.[g.item]??0).toBe(n===3?1:0);
      m.respawn=.001;
      f.step(.02,0,0,false);
      expect(m.hp).toBeGreaterThan(0);
      expect(m.def.name).toBe(g.name);
    }
  });
});

it('every road, camp and landmark lies on land or bridge',()=>{
  for(const p of [...sites,...patrols,...roads.flat()])expect(edge(p.x,p.y)).toBeGreaterThanOrEqual(0);
  const p={x:bridge-400,y:centre+400};
  move(p,1200,0);
  expect(p.x).toBeLessThanOrEqual(river(p.y)-165);
});
it('arrows lead across the bridge from either bank and along the first trail',()=>{
  for(const [a,b] of sites.flatMap((_,i)=>sites.map((_,j)=>[i,j]))){
    const p={...sites[a]},q=sites[b];
    for(let i=0;i<60000 && distance(p,q)>=60;i++){
      const n=waypoint(p,q),t=Math.atan2(n.y-p.y,n.x-p.x);
      move(p,10*Math.cos(t),10*Math.sin(t));
    }
    expect(distance(p,q),JSON.stringify(p)+a+' to '+b).toBeLessThan(60);
  }
});
it('travel respects combat and discovery, returns to town and builds finite meshes',()=>{
  initNewGame('warrior');
  const f=new Field(()=>{});
  expect(f.voyageTo(1)).toBe(false);
  expect(f.voyageTo(0)).toBe(true);
  f.step(.01,0,0,false);
  expect(f.state.landmarks).toEqual([0]);
  expect(f.goal).toBe(sites[1]);
  expect(f.canVisit(landId+3)).toBe(true);
  expect(continentMap(f)).toContain('Мост дозора');
  f.mobs[0].aggro=true;
  expect(f.voyageTo(-1)).toBe(false);
  f.mobs[0].aggro=false;
  expect(f.voyageTo(-1)).toBe(true);
  expect(inTown(f.hero)).toBe(true);
  for(const s of sites){
    const tile=ridgeTile(Math.floor(s.x/section)*section,Math.floor(s.y/section)*section);
    expect(tile.floor.data.every(Number.isFinite) && tile.plants.data.every(Number.isFinite)).toBe(true);
  }
});
