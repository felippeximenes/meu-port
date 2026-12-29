import bpy, math, json, os
from mathutils import Vector
# Computador do hero em 3 peças: Painel (gira na articulação), Tela (recebe o vídeo) e Suporte.
# Tela 16:9 com 1,60 x 0,90. Mesa em z = 0. Frente para -Y no Blender, que vira +Z no three.js.
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, '..', '..')
SW, SH = 1.60, 0.90
BZ, QUEIXO = .020, .052                      # borda fina e borda de baixo
PW, PH = SW + 2 * BZ, SH + BZ + QUEIXO
PB = .285                                    # altura da base do painel
CZ = PB + PH / 2                             # centro do painel
SZ = PB + QUEIXO + SH / 2                    # centro da tela
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, cor, metal=0, rug=.5):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug; return m
CORPO, BORDA = mat('Corpo', (.022, .023, .026), .2, .42), mat('Borda', (.006, .006, .007), 0, .3)
METAL, TELA = mat('Metal', (.05, .052, .058), .8, .42), mat('Tela', (0, 0, 0), 0, .2)
EMBER, LED, CABO = mat('Ember', (1, .13, .037), 0, .5), mat('Led', (.9, .95, 1), 0, .5), mat('Cabo', (.012, .012, .013), 0, .55)
def rr(w, h, r, cx=0, cy=0, n=8):
    p = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); p.append((cx + sx * (w / 2 - r) + r * math.cos(a) * 1, cy + sy * (h / 2 - r) + r * math.sin(a)))
    return p
def so(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def chapa(contornos, esp, bev, m, y=0, deitada=False, seg=3, z=0):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(esp / 2 - bev, 0); c.bevel_depth = bev; c.bevel_resolution = seg; c.offset = -bev
    for pts in contornos:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for q, (a, b) in zip(s.points, pts): q.co = (a, b, 0, 1)
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    o.rotation_euler = (0 if deitada else math.pi / 2, 0, 0); o.location = (0, y, z)
    so(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.data.materials.clear(); o.data.materials.append(m); return o
def tubo(pts, r, m):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.order_u = 4; s.use_endpoint_u = True; s.resolution_u = 8
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); so(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    o.data.materials.clear(); o.data.materials.append(m); return o
def caixa(loc, dim, m, bev=.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; bpy.ops.object.modifier_apply(modifier='b'); o.data.materials.append(m); return o
def junta(os_, nome, origem):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
    if len(os_) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = o.data.name = nome
    bpy.context.scene.cursor.location = origem; bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35)); return o
EIXO = (0, .062, CZ)                          # articulação atrás do painel
# painel: carcaça, moldura frontal com a janela da tela, corcunda traseira
p = [chapa([rr(PW, PH, .018, 0, CZ)], .036, .006, CORPO, y=.012),
     chapa([rr(PW - .004, PH - .004, .016, 0, CZ), rr(SW, SH, .003, 0, SZ, 2)], .012, .003, BORDA, y=-.008),
     chapa([rr(1.02, .56, .06, 0, CZ - .02)], .050, .022, CORPO, y=.045, seg=5)]
# logo FX no queixo, vindo do mesmo traçado do site
L = json.load(open(os.path.join(RAIZ, 'src/data/logoPath.json')))['contours']
xs = [q[0] for c in L for q in c['points']]; ys = [q[1] for c in L for q in c['points']]
k = .024 / (max(ys) - min(ys)); mx, my = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
p.append(chapa([[((x - mx) * k, (y - my) * k + PB + QUEIXO / 2) for x, y in c['points']] for c in L], .002, 0, EMBER, y=-.0152))
for i in range(4): p.append(caixa((.50 + i * .045, .004, PB - .001), (.022, .012, .006), CORPO, .002))   # botões embaixo
p.append(caixa((PW / 2 - .05, -.0145, PB + .018), (.012, .003, .0035), LED, .001))
painel = junta(p, 'Painel', EIXO)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -.0085, SZ), rotation=(math.pi / 2, 0, 0)); t = bpy.context.object; t.scale = (SW, SH, 1)
bpy.ops.object.transform_apply(rotation=True, scale=True, location=True); t.data.materials.append(TELA); tela = junta([t], 'Tela', EIXO)
# suporte: base, haste com passa-cabos, articulação e cabos
s = [chapa([rr(.60, .40, .022)], .016, .005, METAL, deitada=True, z=.008, y=.03),
     chapa([rr(.148, .80, .012, 0, .41), rr(.058, .125, .028, 0, .165)], .030, .006, METAL, y=.112),
     caixa((0, .088, CZ), (.12, .05, .12), METAL, .012)]
s += [tubo([(-.06, .075, PB + .10), (-.09, .13, PB - .02), (-.03, .14, .19), (-.10, .14, .15), (-.19, .15, .08), (-.17, .24, .02), (-.10, .30, .008), (-.06, .32, -.05)], .0075, CABO),
      tubo([(.12, .075, PB + .10), (.10, .13, PB + .0), (.02, .145, .185), (-.06, .15, .175), (-.15, .17, .11), (-.12, .25, .02), (-.05, .30, .008), (-.02, .32, -.05)], .0065, CABO)]
suporte = junta(s, 'Suporte', (0, 0, 0))
for o in (painel, tela, suporte): print('PECA', o.name, len(o.data.polygons), [round(v, 3) for v in o.dimensions], [round(v, 3) for v in o.location])
bpy.ops.export_scene.gltf(filepath=os.path.join(RAIZ, 'public/computador/computador.glb'), export_format='GLB', export_apply=True, export_yup=True, export_cameras=False, export_lights=False)

# imagem parada, usada só quando o navegador não tem WebGL (rode com PARADO=1)
if os.environ.get('PARADO'):
    sc = bpy.context.scene; n = TELA.node_tree; e = n.nodes['Principled BSDF']; tx = n.nodes.new('ShaderNodeTexImage')
    tx.image = bpy.data.images.load(os.path.abspath(os.path.join(RAIZ, 'public/video/projetos-capa.jpg'))); n.links.new(tx.outputs[0], e.inputs['Emission Color']); e.inputs['Emission Strength'].default_value = 1
    for loc, pot, tam in (((-3, .3, 1.6), 260, 2), ((3, .5, 2), 120, 1.5), ((0, 1.2, 4), 200, 3), ((1.5, -4, 2.5), 40, 2)):
        bpy.ops.object.light_add(type='AREA', location=loc); l = bpy.context.object; l.data.energy = pot; l.data.size = tam
        l.rotation_euler = (Vector((0, 0, .7)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    a = math.radians(-34); d = 5.2; alvo = Vector((0, 0, .62)); pos = Vector((math.sin(a) * d, -math.cos(a) * d, 1.0))
    bpy.ops.object.camera_add(location=pos); c = bpy.context.object; c.rotation_euler = (alvo - pos).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = 85; sc.camera = c
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = 1000, 860
    sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.quality = 85
    sc.render.filepath = os.path.abspath(os.path.join(RAIZ, 'public/computador/computador.webp')); bpy.ops.render.render(write_still=True)
