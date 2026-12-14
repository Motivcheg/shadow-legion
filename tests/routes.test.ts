import {it,expect} from 'vitest';
import {sites,vistas,river,crossings,centre,mainland} from '../src/domain/continent';
import {hollows} from '../src/domain/landscape';
import {waypoint,move,places,type Point} from '../src/domain/atlas';

const nodes=[...sites,...vistas,...hollows];
function follow(start:Point,to:Point){
  const p={x:start.x,y:start.y};
  for(let steps=0;steps<=100000;steps++){
    if(Math.hypot(p.x-to.x,p.y-to.y)<=51)return {steps};
    if(steps===100000)break;
    const {x,y}=p,n=waypoint(p,to),a=Math.atan2(n.y-y,n.x-x);
    move(p,10*Math.cos(a),10*Math.sin(a),true);
    if(x===p.x && y===p.y)return {steps:steps+1,x,y,error:'blocked'};
  }
  return {...p,steps:100000,error:'budget'};
}
it('SL-092-01: every directed pair follows the HUD arrow',()=>{
  const results=nodes.flatMap(from=>nodes.filter(to=>to!==from).map(to=>({
    from:from.name,to:to.name,...follow(from,to)
  })));
  const failed=results.filter(r=>r.error);
  console.log(JSON.stringify({total:results.length,steps:results.reduce((n,r)=>n+r.steps,0),
    max:Math.max(...results.map(r=>r.steps)),failed,examples:results.filter(r=>
      r.from===sites[0].name && r.to==='Кость прилива'||r.from===vistas[0].name && r.to===sites[10].name)}));
  expect(results).toHaveLength(nodes.length*(nodes.length-1));
  expect(failed).toEqual([]);
},90000);

it('SL-092-01: clear the old traps even after switching destination',()=>{
  for(const start of [{x:-720.16,y:1911.58},{x:-721.31,y:1914.77},{x:-6241,y:1921},
    {x:1621,y:1918},{x:6241,y:1921},{x:-721,y:1450},{x:1621,y:1450}]){
    for(const goal of [hollows[2],sites[10],sites[0],vistas[0]]){
      const r=follow(start,goal);
      expect(r.error,JSON.stringify({start,goal,r})).toBeUndefined();
    }
  }
  const p={x:-721,y:1915};
  for(let i=0;i<70;i++){
    const n=waypoint(p,hollows[2]),a=Math.atan2(n.y-p.y,n.x-p.x);
    move(p,10*Math.cos(a),10*Math.sin(a),true);
  }
  expect(p.x).toBeLessThan(-1400);
  expect(follow(p,sites[0]).error).toBeUndefined();
});
it('cross in both directions only at the two intact bridges',()=>{
  for(const sign of [-1,1]){
    for(const y of crossings){
      const x=river(y);
      expect(follow({x:x-sign*480,y},{x:x+sign*480,y}).error).toBeUndefined();
    }
    for(const y of [4400,centre+84,centre-84,crossings[1]+84,crossings[1]-84]){
      const p={x:river(y)-sign*480,y};
      move(p,sign*960,0,true);
      expect(sign*(p.x-river(y))).toBeLessThanOrEqual(-165);
    }
    // The town approaches are now open beyond the old 86-unit toll lane.
    for(const offset of [-330,-86,-85,0,85,86,330]){
      const wall=sign>0?1620:-720,p={x:wall+5*sign,y:centre+offset};
      move(p,-10*sign,0,true);
      expect(mainland(p)).toBe(false);
      move(p,10*sign,0,true);
      expect(mainland(p)).toBe(true);
    }
  }
});

it('new sanctuaries and settlements connect to the market',()=>{
  const failures=[];
  for(const from of [...nodes,places[3],places[4]]){
    for(const [a,b] of [[from,places[0]],[places[0],from]]){
      const r=follow(a,b);
      if(r.error)failures.push([a.x,b.x,r]);
    }
  }
  expect(failures).toEqual([]);
},30000);
