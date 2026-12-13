"""Export a topology-preserving sculpt and packed PNG to a separate staging folder.
blender -b Warden-097.blend --python-exit-code 1 -P tools/warden_export.py -- stage
"""
import bpy,json,sys
from pathlib import Path
from math import isfinite
source=Path(__file__).resolve().parents[1]/'src/game/realm'
asset=json.loads((source/'warden.json').read_text())
obj=bpy.data.objects['Warden']
mesh=obj.data
rig=obj.modifiers['Skin'].object
assert rig.animation_data.action and mesh.uv_layers.active
assert list(obj.matrix_world)==list(obj.matrix_world.Identity(4)), 'Edit the mesh in Edit Mode'
assert len(mesh.vertices)==len(asset['verts'])
assert [list(p.vertices) for p in mesh.polygons]==asset['faces'], 'Keep original topology'
for b in asset['bones']:
    bone=rig.data.bones[b['name']]
    assert all(abs(x-y)<.0001 for x,y in zip(bone.head_local,b['p'])), 'Keep rest joints unchanged'
for v,row in zip(mesh.vertices,asset['verts']):
    assert all(isfinite(t) for t in v.co)
    row[:3]=[round(x,3) for x in v.co]
img=next(n.image for n in obj.active_material.node_tree.nodes if n.type=='TEX_IMAGE')
assert tuple(img.size)==(512,256) and img.packed_file and not img.is_dirty, 'Save and pack the atlas'
atlas=bytes(img.packed_file.data)
assert atlas.startswith(b'\x89PNG')
stage=Path(sys.argv[sys.argv.index('--')+1]).resolve()
assert stage!=source.resolve()
stage.mkdir(exist_ok=True,parents=True)
(stage/'warden.json').write_text(json.dumps(asset,separators=(',',':')))
(stage/'warden.png').write_bytes(atlas)
print('Verified',len(mesh.vertices),'vertices',len(rig.data.bones),'bones',len(mesh.polygons),'faces',len(atlas),'texture bytes')
