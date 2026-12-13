import {expect,it} from 'vitest';
import {initNewGame} from '../src/app/state';
import {bearing,march,narrows,camp,campLevel,cellSize,countryside,edge,outer,river,roads,sites,shore} from '../src/domain/continent';
import {canopy,farms,hollows,hollowId,riverWidth} from '../src/domain/landscape';
import {Field} from '../src/domain/field';
import {elevation} from '../src/domain/frontier';
import {ridgeTile,section} from '../src/game/realm/highlands';

it('takes the northern crossing in both directions without returning to town',()=>{
  for(const side of [-1,1]){
    const p={x:river(narrows)+side*920,y:narrows-320};
    const q={x:river(narrows)-side*900,y:narrows+460};
    for(let i=0;i<300 && Math.hypot(q.x-p.x,q.y-p.y)>15;i++){
      const dest=bearing(p,q),angle=Math.atan2(dest.y-p.y,dest.x-p.x);
      march(p,10*Math.cos(angle),10*Math.sin(angle));
    }
    expect(Math.hypot(q.x-p.x,q.y-p.y)).toBeLessThan(16);
  }
});
it('walks the full continental road network at one metre intervals',()=>{
  let samples=0,steepest=0;
  for(const line of roads)for(let j=1;j<line.length;j++){
    const a=line[j-1],b=line[j],length=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(length/10);
    let z=elevation(a.x,a.y);
    for(let k=1;k<=n;k++){
      const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n;
      if(edge(x,y)<0 || !outer(x,y))throw Error('Blocked route '+x+','+y);
      const next=elevation(x,y);
      steepest=Math.max(steepest,Math.abs(next-z)*n/length);
      z=next;samples++;
    }
  }
  console.log('road count, samples, steepest grade',roads.length,samples,steepest);
  expect(samples).toBeGreaterThan(100000);
  expect(steepest).toBeLessThan(.65);
});
it('keeps water level continuous, banks clear and the northern lake connected',()=>{
  expect(riverWidth(-37200)).toBeGreaterThan(1000);
  let z=Infinity;
  for(let y=-215000;y<200000;y+=470){
    const x=river(y);
    const next=elevation(x,y);
    if(next>z)throw Error('Reverse flow at '+y);
    z=next;
    expect(elevation(x+riverWidth(y)*.85,y)).toBeCloseTo(next);
  }
  expect(elevation(-120000,shore(-120000)+20)).toBeCloseTo(-79.9);
});
it('reserves rural roads and keeps crowns separated across chunk boundaries',()=>{
  for(const p of farms){
    expect(countryside(p.x,p.y).road).toBeGreaterThan(175);
    expect(edge(p.x,p.y)).toBeGreaterThan(230);
  }
  for(let x=-40;x<40;x++)for(let y=-25;y<25;y++){
    const p=canopy(x,y);
    if(!p)continue;
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
      const q=canopy(x+dx,y+dy);
      if(q && Math.hypot(q.x-p.x,q.y-p.y)<76)throw Error('Overlapping crowns');
    }
  }
});
it('checks every camp cell for land, road clearance, level and every den for a single champion',()=>{
  let count=0;
  for(let i=-202;i<216;i++)for(let j=-183;j<190;j++){
    const c=camp(i,j);
    if(!c)continue;
    count++;
    if(edge(c.x,c.y)<300 || c.level<1 || c.level>50 || !c.lair && countryside(c.x,c.y).road<200)
      throw Error('Unsafe camp '+i+','+j);
  }
  console.log('occupied cells',count);
  expect(count).toBeGreaterThan(1000);
  initNewGame('warrior');
  const f=new Field(()=>{});
  hollows.forEach((p,i)=>{
    f.destination=hollowId+i;
    expect(f.goal).toBe(p);
    expect(f.canVisit(hollowId+i)).toBe(true);
    f.hero={x:p.x,y:p.y+280};
    f.step(.01,0,0,false);
    const key=Math.floor(p.x/cellSize)+','+Math.floor(p.y/cellSize)+',';
    const mobs=f.mobs.filter(m=>m.group?.key.startsWith(key));
    expect(mobs).toHaveLength(1);
    expect(mobs[0]).toMatchObject({elite:true,kind:p.kind,level:p.level});
  });
  expect(campLevel(sites[10].x,sites[10].y)).toBeLessThan(hollows[0].level);
});
it('generates finite scenery around all landmarks with bounded per-tile geometry',()=>{
  let peak=0;
  for(const p of [...sites,...farms,...hollows]){
    const {plants,floor}=ridgeTile(Math.floor(p.x/section)*section,Math.floor(p.y/section)*section);
    expect(plants.data.every(Number.isFinite) && floor.data.every(Number.isFinite)).toBe(true);
    peak=Math.max(peak,plants.data.length/18);
  }
  console.log('peak scenery triangles in sample',peak);
  expect(peak).toBeLessThan(16000);
});
