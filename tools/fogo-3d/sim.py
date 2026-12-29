
import bpy, sys, os, time
import numpy as np
# Fogo no estilo do clipe: massas largas e lentas (Mantaflow) subindo de uma moldura do tamanho do card (1 x 0,75 m).
# Exporta as grades (densidade, chama) para o render em camadas (raymarch.py).
A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--')+1:])
g = lambda k, d: type(d)(A.get(k, d))
BASE = A['base']; RES = g('res', 96); FRAMES = g('frames', 110); F0 = g('f0', 1)
os.makedirs(BASE, exist_ok=True)
log = open(os.path.join(BASE, 'log.txt'), 'a', buffering=1)
def say(*a): log.write(time.strftime('%H:%M:%S ') + ' '.join(map(str, a)) + '\n')
CW, CH = 1.0, 0.75
X0, X1, Z0, Z1 = -0.62, 0.62, -0.43, 0.80
DY = g('dy', 0.30)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = 24; sc.frame_start = 1; sc.frame_end = FRAMES
def box(name, loc, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return o
t = g('t', 0.05)
def emissor(nome, loc, size, dens, off):
    o = box(nome, loc, size)
    bpy.ops.object.modifier_add(type='FLUID'); o.modifiers['Fluid'].fluid_type = 'FLOW'
    fs = o.modifiers['Fluid'].flow_settings
    fs.flow_type = 'BOTH'; fs.flow_behavior = 'INFLOW'; fs.flow_source = 'MESH'
    fs.surface_distance = 0.5; fs.fuel_amount = g('fuel', 0.8); fs.density = dens; fs.temperature = g('temp', 1.0)
    tex = bpy.data.textures.new('ruido_' + nome, type='CLOUDS'); tex.noise_scale = g('ns', 0.16); tex.contrast = g('contr', 2.2)
    fs.use_texture = True; fs.noise_texture = tex; fs.texture_map_type = 'AUTO'; fs.texture_size = 1.0
    fs.texture_offset = off; fs.keyframe_insert('texture_offset', frame=1)
    fs.texture_offset = off + g('toff', 1.5); fs.keyframe_insert('texture_offset', frame=FRAMES)
emissor('topo', (0, 0, CH/2 - 0.03), (CW - 0.04, t, t), 1.0, 0.0)
emissor('esq', (-CW/2 + 0.02, 0, -0.03), (t*0.6, t, CH - 0.12), g('lado', 0.7), 5.0)
emissor('dir', (CW/2 - 0.02, 0, -0.03), (t*0.6, t, CH - 0.12), g('lado', 0.7), 9.0)
dom = box('dominio', ((X0+X1)/2, 0, (Z0+Z1)/2), (X1-X0, DY, Z1-Z0))
bpy.ops.object.modifier_add(type='FLUID'); dm = dom.modifiers['Fluid']; dm.fluid_type = 'DOMAIN'
ds = dm.domain_settings
ds.domain_type = 'GAS'; ds.resolution_max = RES; ds.cache_directory = os.path.join(BASE, 'cache')
ds.cache_type = 'ALL'; ds.cache_frame_start = 1; ds.cache_frame_end = FRAMES
ds.use_adaptive_domain = False; ds.time_scale = g('ts', 0.5); ds.vorticity = g('vort', 0.1)
ds.alpha = g('alpha', 0.0); ds.beta = g('beta', 0.6)
ds.burning_rate = g('burn', 0.6); ds.flame_smoke = 0.0; ds.flame_vorticity = g('fvort', 0.3); ds.flame_ignition = 1.0; ds.flame_max_temp = 1.8
ds.use_dissolve_smoke = True; ds.dissolve_speed = g('diss', 40); ds.use_dissolve_smoke_log = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BASE, 'fogo.blend'))
say('bake inicio', A)
bpy.context.view_layer.objects.active = dom
with bpy.context.temp_override(object=dom, active_object=dom): bpy.ops.fluid.bake_all()
say('bake fim')
D, C = [], []
for f in range(1, FRAMES + 1):
    sc.frame_set(f)
    if f < F0: continue
    d = dom.evaluated_get(bpy.context.evaluated_depsgraph_get()).modifiers['Fluid'].domain_settings
    r = tuple(d.domain_resolution); n = r[0]*r[1]*r[2]
    def le(nome):
        p = getattr(d, nome)
        if len(p) != n: return np.zeros(n, np.float32)
        a = np.empty(n, np.float32); p.foreach_get(a) if hasattr(p, 'foreach_get') else a.__setitem__(slice(None), p[:]); return a
    q = lambda a: (np.clip(a, 0, 1).reshape(r[2], r[1], r[0]) * 255 + 0.5).astype(np.uint8)
    D.append(q(le('density_grid'))); C.append(q(le('flame_grid')))
np.savez_compressed(os.path.join(BASE, 'grades.npz'), dens=np.stack(D), chama=np.stack(C))
say('grades ok', D[0].shape, 'dens', max(int(x.max()) for x in D), 'chama', max(int(x.max()) for x in C), 'FIM')
