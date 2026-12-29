import bpy, math, sys
from mathutils import Vector
# Crachá em 3 peças: Cartao (frente/verso/borda), Moldura (suporte rígido) e Clipe (mosquetão + passador da fita).
# Frente voltada para -Y no Blender, que vira +Z no three.js. Origem do clipe: centro do rasgo do cartão.
W, H, R = 1.60, 2.2625, 0.12
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, cor, metal=0, rug=.5):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug; return m
FR, VE, BO = mat('Frente', (1, .13, .04)), mat('Verso', (.01, .01, .01)), mat('Borda', (.85, .85, .85), 0, .35)
MO, ME, ES = mat('Moldura', (.012, .012, .013), 0, .38), mat('Metal', (.78, .78, .80), 1, .2), mat('MetalEscuro', (.12, .12, .13), 1, .32)
def rr(w, h, r, cx=0, cy=0, n=10):
    p = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); p.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)))
    return p
def chapa(nome, contornos, esp, bev, seg=3):
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = esp / 2 - bev; c.bevel_depth = bev; c.bevel_resolution = seg; c.offset = -bev
    for pts in contornos:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for q, (x, y) in zip(s.points, pts): q.co = (x, y, 0, 1)
    o = bpy.data.objects.new(nome, c); bpy.context.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False); return o
RASGO = rr(.40, .10, .049, 0, H / 2 - .15)
# cartão: impresso, com rasgo
c = chapa('Cartao', [rr(W, H, R), RASGO], .034, .006)
for m in (FR, VE, BO): c.data.materials.append(m)
uv = (c.data.uv_layers.active or c.data.uv_layers.new(name='UVMap')).data
for f in c.data.polygons:
    f.material_index = 0 if f.normal.y < -.9 else 1 if f.normal.y > .9 else 2
    for li in f.loop_indices:
        v = c.data.vertices[c.data.loops[li].vertex_index].co; u = v.x / W + .5
        uv[li].uv = (1 - u if f.material_index == 1 else u, v.z / H + .5)
# moldura: aro grosso em volta do cartão, com aba no topo onde o rasgo fica
aro = chapa('Moldura', [rr(W + .10, H + .10, R + .05), rr(W - .05, H - .05, R - .02)], .085, .018, 4)
aba = chapa('Aba', [rr(.60, .245, .06, 0, H / 2 - .085), rr(.43, .13, .06, 0, H / 2 - .15)], .072, .014, 4)
for o in (aro, aba): o.data.materials.append(MO)
def suave(o, ang=40):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
def junta(os, nome):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os: o.select_set(True)
    bpy.context.view_layer.objects.active = os[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = nome; o.data.name = nome; return o
mold = junta([aro, aba], 'Moldura')
# clipe (origem no rasgo, +Z para cima)
def tubo(pts, r, m, cic=True):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_cyclic_u = cic; s.order_u = 3; s.use_endpoint_u = not cic; s.resolution_u = 6
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(m); return o
def cil(z, h, r, m, bev=.008):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=h, location=(0, 0, z)); o = bpy.context.object; o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'
    bpy.ops.object.modifier_apply(modifier='b'); bpy.ops.object.transform_apply(location=True); return o
ang = math.radians(38)   # o gancho atravessa o rasgo na diagonal
def g(d, z): return (math.sin(ang) * d, math.cos(ang) * d, z)
gancho = [(0, -.012), (.085, .0), (.125, .07), (.125, .17), (.10, .26), (.045, .315), (0, .33), (-.045, .315), (-.10, .26), (-.125, .17), (-.125, .07), (-.085, .0)]
pecas = [tubo([g(*p) for p in gancho], .026, ME),
         tubo([g(-.128, .06), g(-.150, .15), g(-.135, .245)], .017, ES, False),          # gatilho
         cil(.355, .06, .048, ME), cil(.405, .035, .066, ES), cil(.452, .055, .045, ME)]
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=.03, location=g(-.158, .15)); b = bpy.context.object; b.data.materials.append(ES); bpy.ops.object.transform_apply(location=True); pecas.append(b)
# passador retangular da fita
pas = chapa('p', [rr(.44, .15, .045, 0, .545), rr(.345, .068, .025, 0, .553)], .062, .014, 4); pas.data.materials.append(ME); pecas.append(pas)
# presilha metálica que une as duas fitas
pre = chapa('q', [rr(.335, .17, .02, 0, .735)], .075, .012, 3); pre.data.materials.append(ES); pecas.append(pre)
clipe = junta(pecas, 'Clipe')
for o in (c, mold, clipe): suave(o)
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
for o in (c, mold, clipe): print(o.name, len(o.data.polygons), [round(v, 3) for v in o.dimensions], [s.material.name for s in o.material_slots])
bpy.ops.wm.save_as_mainfile(filepath='cracha.blend')
bpy.ops.export_scene.gltf(filepath='cracha.glb', export_format='GLB', export_apply=True, export_yup=True, export_image_format='NONE', export_cameras=False, export_lights=False)
