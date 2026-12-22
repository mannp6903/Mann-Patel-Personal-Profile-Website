"""Builds the street. `python build.py preview` renders stills to judge the model; bake.py lights and exports it."""
import os, sys, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import *
import street as S

DYNAMIC = ['tram', 'plane', 'door', 'flip', 'lease', 'body', 'head', 'armL', 'armR', 'legL', 'legR'] + [f'obj{i}' for i in range(5)]


def build():
    L = {n: Layer(n) for n in ['street', 'sign', 'skyline', *DYNAMIC]}
    k = Kit(L['street'])
    count = lambda: len(L['street'].f)
    last = 0
    for name, fn in (('krish', S.krish), ('nest', S.nest), ('samp', S.samp), ('studio', lambda q: S.studio(q, L['sign'])),
                     ('yours', lambda q: S.yours(q, L['door'], L['flip'], L['lease'])), ('extras', S.extras)):
        fn(k)
        print(f'{name:8} {count() - last} faces')
        last = count()
    S.skyline(Kit(L['skyline']))
    S.tram(Kit(L['tram']))
    S.plane(Kit(L['plane']))
    S.customer({n: L[n] for n in ('body', 'head', 'armL', 'armR', 'legL', 'legR')})
    S.objects([L[f'obj{i}'] for i in range(5)])
    obs = {n: l.mesh() for n, l in L.items()}
    for n, o in obs.items():
        me = o.data
        me.calc_loop_triangles()
        print(f'{n:8} {len(me.vertices)} verts {len(me.loop_triangles)} tris')
    return obs, S.anchors
