import {expect,it} from 'vitest';
import model from '../src/game/realm/warden.json';
import {warden} from '../src/game/realm/warden';
import {Mesh} from '../src/game/realm/mesh';

function pose(phase=0,walk=0,swing=0,mounted=false,flat=false){
  const mesh=new Mesh().place(0,0,0);
  warden(mesh,phase,walk,1,swing,mounted,{},flat);
  return mesh.data;
}
it('rest hierarchy and weights are valid',()=>{
  expect(model.bones.every((b,i)=>b.parent<i && b.parent>=-1)).toBe(true);
  expect(model.verts.every(v=>model.bones[v[3]] && model.bones[v[4]] && v[5]>=0 && v[5]<=1)).toBe(true);
  expect(model.faces.length).toBeLessThan(3000);
});
it('the sword moves with its hand, feet stride and the mounted knees spread',()=>{
  const idle=pose(),attack=pose(0,0,1),step=pose(1.57,1),ride=pose(0,0,0,true);
  const find=(name:string)=>6*model.faces.flat().findIndex(i=>model.bones[model.verts[i][3]].name===name);
  const foot=find('boot.R'),hand=find('hand.R');
  expect(Math.abs(step[foot+1]-idle[foot+1])).toBeGreaterThan(5);
  expect(ride[foot]).toBeGreaterThan(idle[foot]+4);
  expect(attack[hand+1]).toBeGreaterThan(idle[hand+1]+5);
  for(const data of [idle,attack,step,ride]){
    expect(data.length).toBe(model.faces.length*18);
    expect(data.every(Number.isFinite)).toBe(true);
    expect(data.every((n,i)=>i%6===3?n< -1&&n> -2:i%6!==4||n>0&&n<1)).toBe(true);
  }
});
it('paper doll uses RGB and identical geometry',()=>{
  const rgb=pose(0,0,0,false,true),uv=pose();
  expect(rgb.every((n,i)=>i%6<3?n===uv[i]:n>=0)).toBe(true);
});
