"""Stills to judge the model by: python preview.py <out dir> <view,view> [night|dawn] [samples]"""
import sys, math
import build as B
import bpy
from mathutils import Vector
import rig

out, views = sys.argv[1], sys.argv[2].split(',')
look = rig.DAWN if len(sys.argv) > 3 and sys.argv[3] == 'dawn' else rig.NIGHT
samples = int(sys.argv[4]) if len(sys.argv) > 4 else 24
obs, A = B.build()
m = rig.material('m')
for o in obs.values():
    o.data.materials.append(m)
g = rig.ground()
gm = rig.material('g', rig.lin('#59627a'))
gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.16
g.data.materials.append(gm)
G = rig.lights(A)
rig.mood(G, look)
place = dict(tram=(-4, -7.6, 0), plane=(-17.0, 1.6, 9.6), door=A['door'], flip=A['flip'], lease=A['lease'])
for n, p in place.items():
    obs[n].location = p
for i, p in enumerate(A['shelf']):
    obs[f'obj{i}'].location = p
px, py = 9.0, -2.0
for n, d in dict(body=(0, 0, 0), head=(0, 0, 1.28), armL=(-.3, 0, 1.12), armR=(.3, 0, 1.12), legL=(-.12, 0, .68), legR=(.12, 0, .68)).items():
    obs[n].location = (px + d[0], py + d[1], .09 + d[2])
CAM = dict(
    hero=((3.0, -21, 3.2), (6.0, 0, 8.4), 30), wide=((-1, -30, 7), (-1, 0, 4.6), 26), krish=((-16.2, -11.5, 2.3), (-17.8, 0, 3.6), 32),
    nest=((-8.4, -10.5, 2.2), (-10.2, 0, 3.2), 32), samp=((-1.0, -11, 2.2), (-2.6, 0, 3.6), 32), studio=((6.6, -10.5, 2.0), (6.8, 0, 2.7), 32),
    inside=((6.8, -3.4, 1.9), (6.8, 3, 1.6), 24), yours=((14.8, -10, 2.2), (16.2, 0, 2.9), 32), who=((9.0, -5.2, 1.35), (9.0, -2, .95), 45), objs=((6.8, -2.2, 1.6), (6.8, 1.75, 1.35), 34), street=((22, -7, 2.0), (4, -2.0, 3.4), 24))
sc = bpy.context.scene
cd = bpy.data.cameras.new('c')
cam = bpy.data.objects.new('c', cd)
sc.collection.objects.link(cam)
sc.camera = cam
rig.cycles(samples, *(int(v) for v in (sys.argv[5] if len(sys.argv) > 5 else '1120x700').split('x')))
for v in views:
    p, t, f = CAM[v]
    cam.location = p
    cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    cd.lens = f
    sc.render.filepath = f'{out}/{v}.png'
    bpy.ops.render.render(write_still=True)
    print('rendered', v)
