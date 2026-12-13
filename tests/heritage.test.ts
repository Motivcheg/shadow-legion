import {it,expect} from 'vitest';
import {initNewGame} from '../src/app/state';
import {Field,distance} from '../src/domain/field';
import {bearing,march,sites,vistas,vistaId,countryside,brokenSpan,edge,river} from '../src/domain/continent';
import {ridgeTile,section} from '../src/game/realm/highlands';
import {continentMap} from '../src/ui/continent';
import {elevation} from '../src/domain/frontier';

it('routes players from both banks to each landmark without entering deep water',()=>{
  initNewGame('warrior');
  const f=new Field(()=>{});
  const html=continentMap(f);
  for(const [i,v] of vistas.entries()){
    f.destination=vistaId+i;
    expect(f.canVisit(f.destination)).toBe(true);
    expect(f.goal).toBe(v);
    expect(html).toContain(v.name);
    expect(countryside(v.x,v.y).road).toBeLessThan(1);
    for(const s of [sites[0],sites[1],sites[7]]){
      const p={...s};
      for(let j=0;j<40000 && distance(p,v)>50;j++){
        const n=bearing(p,v),a=Math.atan2(n.y-p.y,n.x-p.x);
        march(p,10*Math.cos(a),10*Math.sin(a));
      }
      expect(distance(p,v),s.name+' to '+v.name).toBeLessThan(51);
    }
  }
});
it('the burned crossing remains broken and reachable on both banks',()=>{
  expect(edge(brokenSpan,4400)).toBeLessThan(0);
  for(const d of [-1,1]){
    const p={x:brokenSpan+d*260,y:4400};
    march(p,-d*550,0);
    expect((p.x-river(p.y))*d).toBeGreaterThanOrEqual(165);
  }
});
it('checks chunk boundaries and geometry across the new scenes',()=>{
  let peak=0;
  for(const v of vistas)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const x=(Math.floor(v.x/section)+a)*section,y=(Math.floor(v.y/section)+b)*section;
    const mesh=ridgeTile(x,y);
    for(const group of [mesh.floor,mesh.plants])expect(group.data.every(Number.isFinite)).toBe(true);
    peak=Math.max(peak,mesh.plants.data.length/18);
  }
  expect(peak).toBeLessThan(16000);
  expect(elevation(7720,-1720)).toBeGreaterThan(elevation(7720,-1200)+60);
});
