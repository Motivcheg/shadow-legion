"""Blender --background --factory-startup --python tools/warden_blender.py"""
import bpy,json,sys
from pathlib import Path
from mathutils import Vector
from math import sin,cos,tau
base=Path(__file__).resolve().parents[1]/'src/game/realm'
asset=json.loads((base/'warden.json').read_text())
bones=asset['bones']
verts=asset['verts']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
mesh=bpy.data.meshes.new('Warden · UV')
mesh.from_pydata([v[:3] for v in verts],[],asset['faces'])
mesh.update()
body=bpy.data.objects.new('Warden',mesh)
scene.collection.objects.link(body)
uv=mesh.uv_layers.new(name='Atlas')
for loop in mesh.loops:
    v=verts[loop.vertex_index]
    uv.data[loop.index].uv=((v[8]%4*128+3+v[6]*122)/512,1-(v[8]//4*128+3+v[7]*122)/256)
mat=bpy.data.materials.new('Watch steel and brocade')
mat.use_nodes=True
nt=mat.node_tree
tex=nt.nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(base/'warden.png'))
tex.image.pack()
tex.location=(-510,200)
nt.links.new(tex.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])
mesh.materials.append(mat)
arm=bpy.data.armatures.new('Watch skeleton')
rig=bpy.data.objects.new('Warden rig',arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for b in bones:
    bone=arm.edit_bones.new(b['name'])
    bone.head=Vector(b['p'])
    bone.tail=bone.head+Vector((0,4,0))
    if b['parent']>=0:bone.parent=arm.edit_bones[bones[b['parent']]['name']]
bpy.ops.object.mode_set(mode='OBJECT')
body.parent=rig
body.modifiers.new('Skin','ARMATURE').object=rig
groups=[body.vertex_groups.new(name=b['name']) for b in bones]
for i,v in enumerate(verts):
    groups[v[3]].add([i],1-v[5],'REPLACE')
    if v[5]:groups[v[4]].add([i],v[5],'REPLACE')
bpy.context.preferences.filepaths.save_version=0
scene.frame_start=1
scene.frame_end=25
for frame in range(1,26,2):
    phase=(frame-1)*tau/24
    for side,d in [('L',-1),('R',1)]:
        bend=max(0,-d*cos(phase))
        for name,angle in [('thigh',.54*sin(phase)*d+.43*bend),('shin',-.98*bend-.08),('boot',-.45*sin(phase)*d+.38*bend),('arm',-.43*sin(phase)*d),('elbow',.25),('hand',-.55 if d>0 else -.23)]:
            pb=rig.pose.bones[name+'.'+side]
            pb.rotation_mode='XYZ'
            pb.rotation_euler=(angle,-d*.14 if name=='arm' else 0,0)
            pb.keyframe_insert('rotation_euler',frame=frame)
scene.frame_set(1)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_distance=98
        area.spaces.active.region_3d.view_location=(0,0,27)
        area.spaces.active.shading.color_type='TEXTURE'
        area.spaces.active.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[-1]).resolve()))
