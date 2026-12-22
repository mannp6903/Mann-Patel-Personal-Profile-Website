"""The five services as cut-out pictures for the Services list: python things.py [samples]  (about 5 s each)
Same models as the studio window (street.objects), lit warm from the left and cool from the right, on nothing."""
from PIL import Image
import os, sys, math
import build as B
import bpy
from mathutils import Vector
import rig

here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '../../src/assets/street/things')
samples = int(sys.argv[1]) if len(sys.argv) > 1 else 48
os.makedirs(out, exist_ok=True)
from street import objects
from kit import Layer
L = [Layer(f'obj{i}') for i in range(5)]
objects(L)
obs = [l.mesh() for l in L]
m = rig.material('m')
for o in obs:
    o.data.materials.append(m)
    o.rotation_euler.z = math.radians(-24)


def area(loc, target, e, size, colour):
    d = bpy.data.lights.new('l', 'AREA')
    d.energy, d.size, d.color = e, size, colour
    o = bpy.data.objects.new('l', d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)


area((-2.2, -2.4, 2.6), (0, 0, .4), 150, 1.6, (1, .86, .68))
area((2.6, -1.4, 1.2), (0, 0, .4), 60, 1.8, (.66, .78, 1))
area((.6, 2.4, 2.2), (0, 0, .5), 90, 1.2, (1, 1, 1))
rig.world((.8, .87, 1), .55)
sc = bpy.context.scene
cd = bpy.data.cameras.new('c')
cam = bpy.data.objects.new('c', cd)
sc.collection.objects.link(cam)
sc.camera = cam
rig.cycles(samples, 640, 640)
sc.render.film_transparent = True
sc.render.image_settings.color_mode = 'RGBA'
cd.lens = 60
for i, o in enumerate(obs):
    for q in obs:
        q.hide_render = q is not o
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    lo, hi = (Vector([f(p[k] for p in pts) for k in range(3)]) for f in (min, max))
    c, r = (lo + hi) / 2, (hi - lo).length / 2
    cam.location = c + Vector((0, -1, .32)).normalized() * r * 4.1
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}/thing{i}.png'
    bpy.ops.render.render(write_still=True)
    im = Image.open(sc.render.filepath)
    for w in (320, 560):
        im.resize((w, w), Image.LANCZOS).save(f'{out}/thing{i}-{w}.avif', quality=62)
    im.resize((560, 560), Image.LANCZOS).save(f'{out}/thing{i}.webp', quality=80)
    im.close()
    os.remove(sc.render.filepath)
print('things done')
