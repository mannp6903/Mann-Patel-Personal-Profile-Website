"""Ground, materials and the nine light groups. Shared by the previews and the bake."""
import math
import bpy, bmesh
from mathutils import Vector
from kit import *

ROAD_Y = (-11.5, -3.72)
WALK_Z = 0.14


def ground():
    """Three flat pieces: the pavement by the shops, the road, and the far snowbank's base. UVs map x and y to one sheet (y from -14.2 to 0.6)."""
    me = bpy.data.meshes.new('ground')
    X0, X1 = -40, 44
    strips = [(-3.55, 9.0, WALK_Z), (-11.55, -3.55, 0.0), (-20.0, -11.55, 0.1)]
    v, f = [], []
    for y0, y1, z in strips:
        b = len(v)
        v += [(X0, y0, z), (X1, y0, z), (X1, y1, z), (X0, y1, z)]
        f.append((b, b + 1, b + 2, b + 3))
    me.from_pydata(v, [], f)
    uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((co.x - X0) / (X1 - X0), (co.y + 14.2) / 14.8)
    ob = bpy.data.objects.new('ground', me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(name, colour=None, emission=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = 0.75
    if colour is None:
        a = nt.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        if emission:
            e = nt.nodes.new('ShaderNodeAttribute')
            e.attribute_name = 'emis'
            mul = nt.nodes.new('ShaderNodeMath')
            mul.operation = 'MULTIPLY'
            mul.inputs[1].default_value = 3.2
            nt.links.new(e.outputs['Fac'], mul.inputs[0])
            nt.links.new(a.outputs['Color'], b.inputs['Emission Color'])
            nt.links.new(mul.outputs[0], b.inputs['Emission Strength'])
    else:
        b.inputs['Base Color'].default_value = (*colour, 1)
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def lights(anchors):
    """Lights by group. Energies are in watts, white: the browser tints them."""
    G = {i: [] for i in range(9)}

    def lamp(g, kind, loc, e, size=0.3, size_y=None, target=None, spot=None):
        d = bpy.data.lights.new(f'g{g}', kind)
        d.energy = e
        if kind == 'AREA':
            d.shape, d.size, d.size_y = 'RECTANGLE', size, size_y or size
        elif kind in ('POINT', 'SPOT'):
            d.shadow_soft_size = size
        if spot:
            d.spot_size, d.spot_blend = math.radians(spot), 0.8
        o = bpy.data.objects.new(d.name, d)
        o.location = loc
        if target is not None:
            o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.collection.objects.link(o)
        G[g].append(o)
        return o

    # The sun, low over the viewer's right shoulder: it rakes along the fronts.
    s = lamp(SUN, 'SUN', (30, -30, 12), 3.2, target=(8, 0, 1.5))
    s.data.angle = math.radians(1.6)
    for x, y, h in anchors['lamps']:
        for dx in (-.62, .62):
            lamp(STREET, 'POINT', (x + dx, y, h - 0.02), 95, 0.2)
    for x0, x1 in ((-22, -13.7), (-13.7, 1.62), (1.62, 12.02), (12.02, 20.1)):
        lamp(STREET, 'AREA', ((x0 + x1) / 2, -3.05, 4.2), 42, x1 - x0 - 1, 0.05, target=((x0 + x1) / 2, -3.05, 0))
    lamp(STREET, 'POINT', (21.9, -1.1, 2.2), 28, 0.15)
    # Rooftop sign: a band of light in front of each row, facing out, and one washing the roof
    cx, y, z2, z1, top, w = anchors['sign']
    for z in ((z2 + 1), (z1 + 1)):
        lamp(ROOF, 'AREA', (cx, y - .5, z), 520, w, 1.6, target=(cx, y - 10, z - 6))
    lamp(ROOF, 'AREA', (cx, y + .9, z2 + .8), 160, w, 1.2, target=(cx, y + 6, 12))
    lamp(ROOF, 'AREA', (cx, y - .4, z2 - .1), 90, w, .3, target=(cx, y - .5, 0))

    def shop(g, x0, x1, depth, h, e, spill, screen=None):
        cx, w = (x0 + x1) / 2, x1 - x0
        lamp(g, 'AREA', (cx, 0.34 + depth * .5, h - .14), e, w * .75, depth * .55, target=(cx, 0.34 + depth * .5, 0))
        # What the window throws on the pavement
        lamp(g, 'AREA', (cx, .1, h * .62), spill, w * .8, h * .5, target=(cx, -3.6, -.6))
    shop(KRISH, -21.0, -16.2, 2.4, 3.3, 150, 150)
    lamp(KRISH, 'POINT', (-15.22, -.35, 2.5), 22, .1)
    lamp(KRISH, 'AREA', (-17.85, -.75, 4.75), 40, 6.6, .1, target=(-17.85, 0, 3.6))
    lamp(KRISH, 'POINT', (-19.6, 1.3, 7.7), 60, .3)
    shop(NEST, -12.7, -9.6, 2.2, 3.1, 120, 120)
    lamp(NEST, 'POINT', (-7.45, -.4, 2.3), 32, .1)
    for s in (-1, 1):
        lamp(NEST, 'AREA', (-10.12 + s * 1.7, -.95, 4.9), 34, 3.4, .06, target=(-10.12 + s * 1.7, 0, 4.2))
    shop(SAMP, -5.65, -1.4, 2.4, 3.4, 150, 150)
    for x in (-5.7, -1.35):
        lamp(SAMP, 'AREA', (x, -.35, 1.9), 18, .1, 2.4, target=(x, -3, 1.2))
    lamp(SAMP, 'POINT', (-.275, -.5, 2.3), 24, .1)
    lamp(SAMP, 'AREA', (-2.5, -.6, 5.4), 26, 6, .06, target=(-2.5, 0, 4.4))
    lamp(STUDIO, 'AREA', (6.8, 2.7, 3.5), 520, 8.2, 3.4, target=(6.8, 2.7, 0))
    lamp(STUDIO, 'AREA', (6.8, .1, 2.1), 300, 8.2, 2.6, target=(6.8, -4, -.8))
    lamp(STUDIO, 'AREA', (6.8, -.7, 4.8), 40, 8, .1, target=(6.8, 0, 3.8))
    lamp(YOURS, 'AREA', (15.1, 1.9, 3.3), 230, 4.0, 2.2, target=(15.1, 1.9, 0))
    lamp(YOURS, 'AREA', (15.1, .1, 2.0), 160, 4.0, 2.2, target=(15.1, -3.6, -.6))
    lamp(YOURS, 'AREA', (18.35, .45, 1.6), 34, 1.0, 2.3, target=(18.35, -3, -.4))
    lamp(YOURS, 'AREA', (16, -.95, 4.7), 120, 6.0, 1.0, target=(16, -5, 1.0))
    lamp(YOURS, 'AREA', (16, -.55, 5.6), 30, 6.4, .1, target=(16, 0, 4.4))
    return G


NIGHT = {SKY: ((.16, .26, .62), .30), SUN: ((1, 1, 1), 0), STREET: ((1, .66, .34), 1), ROOF: ((.93, .97, .74), .8), KRISH: ((1, .75, .42), 1),
         NEST: ((1, .84, .6), 1), SAMP: ((1, .62, .68), 1), STUDIO: ((1, .78, .5), 1), YOURS: ((1, .78, .5), 0)}
DAWN = {SKY: ((.62, .62, .9), .75), SUN: ((1, .6, .34), 1.6), STREET: ((1, .66, .34), .25), ROOF: ((.93, .97, .74), .3), KRISH: ((1, .75, .42), .6),
        NEST: ((1, .84, .6), .6), SAMP: ((1, .62, .68), .6), STUDIO: ((1, .78, .5), .6), YOURS: ((1, .78, .5), .7)}


def world(colour, strength):
    w = bpy.data.worlds.get('w') or bpy.data.worlds.new('w')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*colour, 1)
    bg.inputs[1].default_value = strength
    bpy.context.scene.world = w


def mood(G, look):
    world(*look[SKY])
    for g, obs in G.items():
        c, k = look[g]
        for o in obs:
            o.data.color = c
            o.data.energy = o.data.get('e0', o.data.energy) * k
            o.hide_render = k == 0


def cycles(samples, x, y, denoise=True):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = samples
    s.cycles.use_denoising = denoise
    s.cycles.max_bounces = 4
    s.cycles.device = 'CPU'
    s.render.resolution_x, s.render.resolution_y = x, y
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
