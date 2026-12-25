# Tersane'nin gemi resimleri: her bölüm aynı kadrajdan ayrı saydam resim; üst üste konunca gemi olur (public/assets/arayuz/gemi/).
#
#   blender -b -P tools/gemi_resim.py [-- <ad> ...]
import bpy
import os
import sys
from mathutils import Matrix, Vector

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL, CIKTI = os.path.join(KOK, 'public', 'assets', 'model'), os.path.join(KOK, 'public', 'assets', 'arayuz', 'gemi')
istenen = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ADLAR = [f[5:-4] for f in sorted(os.listdir(MODEL)) if f.startswith('gemi_') and f.endswith('.glb')]

for ad in istenen or ADLAR:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODEL, f'gemi_{ad}.glb'))
    bpy.context.view_layer.update()
    ag = [o for o in bpy.data.objects if o.type == 'MESH']
    if ad == 'kanat':
        for o in list(ag):
            s = o.copy()
            bpy.context.scene.collection.objects.link(s)
            s.matrix_world = Matrix.Scale(-1, 4, (1, 0, 0)) @ o.matrix_world
    sc = bpy.context.scene
    adlar = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in adlar else 'BLENDER_EEVEE_NEXT'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.30, 0.36, 0.44, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    for r, e in (((0.75, 0.25, 0.9), 3.6), ((-0.9, 0.4, 2.6), 1.4)):
        l = bpy.data.lights.new('g', 'SUN')
        l.energy = e
        o = bpy.data.objects.new('g', l)
        o.rotation_euler = r
        sc.collection.objects.link(o)
    c = bpy.data.cameras.new('k')
    c.type = 'ORTHO'
    c.ortho_scale = 1.06
    k = bpy.data.objects.new('k', c)
    sc.collection.objects.link(k)
    d = Vector((0.0, 0.42, 1)).normalized()
    x = Vector((0, -1, 0)).cross(d).normalized()
    k.matrix_world = Matrix((x, d.cross(x), d)).transposed().to_4x4()
    k.location = Vector((0, -0.045, 0)) + d * 3
    sc.camera = k
    sc.render.resolution_x, sc.render.resolution_y = 720, 960
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.quality = 86
    os.makedirs(CIKTI, exist_ok=True)
    sc.render.filepath = os.path.join(CIKTI, f'{ad}.webp')
    bpy.ops.render.render(write_still=True)
