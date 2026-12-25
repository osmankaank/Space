# Gemiye takılan altı silahın modeli: Blender'da parçalardan kurulur (doku yok; koyu metal, açık panel, silahın renginde yanan `isik`).
# Sözleşme: burun +Z (Blender'da -Y), üst +Y (Blender'da +Z), taban y=0'da, boy 1. Çıktı public/assets/model/silah.glb: altı düğüm, adları TurId.
#   blender -b -P tools/silah_pisir.py [-- onizleme.png]
import bpy, math, os, sys
from mathutils import Matrix, Vector

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'public', 'assets', 'model', 'silah.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)


def malzeme(ad, renk, metal, puruz, isik=0.0):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*renk, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = puruz
    if isik:
        b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
        b.inputs['Emission Strength'].default_value = isik
    return m


KOYU, ACIK, ISIK = malzeme('govde', (0.085, 0.092, 0.105), 0.9, 0.42), malzeme('panel', (0.42, 0.44, 0.47), 0.55, 0.48), malzeme('isik', (0.9, 0.9, 0.9), 0.0, 0.4, 2.0)


def bitir(o, mal, pah):
    o.data.materials.clear()
    o.data.materials.append(mal)
    if pah:
        m = o.modifiers.new('pah', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit = pah, 1, 'ANGLE', math.radians(35)
        n = o.modifiers.new('n', 'WEIGHTED_NORMAL')
        n.keep_sharp = True
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def kutu(x, y, z, en, boy, yuk, mal=KOYU, pah=0.02, don=(0, 0, 0), ucx=1.0, ucz=1.0):
    """Merkezi (x, y, z); boy -Y (burun) yönünde. ucx/ucz: burundaki yüzün daralması."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    for v in o.data.vertices:
        on = v.co.y < 0
        v.co = Vector((v.co.x * en * (ucx if on else 1), v.co.y * boy, v.co.z * yuk * (ucz if on else 1)))
    o.matrix_world = Matrix.Translation((x, y, z)) @ (Matrix.Rotation(don[2], 4, 'Z') @ Matrix.Rotation(don[1], 4, 'Y') @ Matrix.Rotation(don[0], 4, 'X'))
    return bitir(o, mal, pah)


def silindir(x, y, z, r, boy, eksen='Y', mal=KOYU, kenar=16, pah=0.012, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=kenar, radius1=r, radius2=r if r2 is None else r2, depth=boy)
    o = bpy.context.object
    don = {'Z': Matrix(), 'Y': Matrix.Rotation(math.radians(90), 4, 'X'), 'X': Matrix.Rotation(math.radians(90), 4, 'Y')}[eksen]
    o.matrix_world = Matrix.Translation((x, y, z)) @ don
    return bitir(o, mal, pah)


def halka(x, y, z, r, kal, mal=KOYU, eksen='Z'):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=kal, major_segments=28, minor_segments=8)
    o = bpy.context.object
    o.matrix_world = Matrix.Translation((x, y, z)) @ (Matrix.Rotation(math.radians(90), 4, 'X') if eksen == 'Y' else Matrix())
    return bitir(o, mal, 0)


def taban(r=0.24):
    silindir(0, 0.06, 0.035, r * 1.12, 0.07, 'Z', KOYU, 20, 0.015)
    silindir(0, 0.06, 0.085, r * 0.92, 0.05, 'Z', ACIK, 20, 0.012)


def lazer():
    taban()
    kutu(0, 0.07, 0.19, 0.34, 0.40, 0.17, ACIK, 0.035, ucx=0.72, ucz=0.7)
    kutu(0, 0.18, 0.285, 0.16, 0.18, 0.05, KOYU, 0.015)
    for x in (-0.085, 0.085):
        kutu(x, -0.10, 0.185, 0.085, 0.20, 0.095, KOYU, 0.015)
        silindir(x, -0.30, 0.185, 0.030, 0.42)
        for y in (-0.22, -0.30, -0.38):
            silindir(x, y, 0.185, 0.042, 0.022, mal=ACIK, pah=0.004)
        silindir(x, -0.50, 0.185, 0.040, 0.055, pah=0.008)
        silindir(x, -0.531, 0.185, 0.024, 0.012, mal=ISIK, pah=0)
    kutu(0, -0.045, 0.262, 0.05, 0.16, 0.022, ISIK, 0.006)


def roket():
    taban(0.22)
    kutu(0, 0.0, 0.20, 0.46, 0.56, 0.25, ACIK, 0.035)
    kutu(0, 0.05, 0.335, 0.30, 0.30, 0.035, KOYU, 0.012)
    for x in (-0.235, 0.235):
        kutu(x, 0.02, 0.19, 0.035, 0.40, 0.16, KOYU, 0.012)
    kutu(0, -0.285, 0.20, 0.42, 0.03, 0.21, KOYU, 0.01)
    for x in (-0.135, 0, 0.135):
        for z in (0.152, 0.250):
            silindir(x, -0.305, z, 0.045, 0.03, mal=ACIK, pah=0.004)
            silindir(x, -0.322, z, 0.030, 0.012, mal=ISIK, pah=0, r2=0.022)


def mayin():
    taban(0.2)
    kutu(0, 0.0, 0.13, 0.36, 0.74, 0.07, KOYU, 0.02)
    for x in (-0.17, 0.17):
        kutu(x, 0.0, 0.20, 0.03, 0.78, 0.09, ACIK, 0.01)
    for y in (-0.24, 0.0, 0.24):
        silindir(0, y, 0.215, 0.105, 0.10, 'Z', KOYU, 14, 0.02)
        silindir(0, y, 0.272, 0.045, 0.02, 'Z', ISIK, 12, 0.004)
        for a in range(4):
            w = math.radians(45 + a * 90)
            silindir(math.cos(w) * 0.105, y + math.sin(w) * 0.105, 0.215, 0.018, 0.055, 'Z', ACIK, 8, 0.004)
    kutu(0, 0.40, 0.19, 0.30, 0.07, 0.15, KOYU, 0.02)


def yildirim():
    taban(0.23)
    kutu(0, 0.12, 0.18, 0.28, 0.30, 0.16, ACIK, 0.035, ucx=0.8, ucz=0.85)
    silindir(0, -0.10, 0.20, 0.062, 0.32)
    for y in (0.0, -0.075, -0.15):
        halka(0, y, 0.20, 0.088, 0.018, ACIK, 'Y')
    silindir(0, -0.275, 0.20, 0.050, 0.03, mal=ISIK, pah=0.006)
    for i in range(3):
        a = math.radians(90 + i * 120)
        cx, cz = math.cos(a) * 0.115, math.sin(a) * 0.115
        kutu(cx, -0.31, 0.20 + cz, 0.036, 0.30, 0.036, KOYU, 0.008, ucx=0.45, ucz=0.45)
        kutu(cx * 0.62, -0.20, 0.20 + cz * 0.62, 0.05, 0.05, 0.05, KOYU, 0.01)
        kutu(cx, -0.468, 0.20 + cz, 0.018, 0.03, 0.018, ISIK, 0)


def sok():
    taban(0.30)
    silindir(0, 0.0, 0.135, 0.30, 0.06, 'Z', KOYU, 28, 0.02, r2=0.25)
    halka(0, 0, 0.185, 0.265, 0.036, ACIK)
    halka(0, 0, 0.195, 0.185, 0.020, ISIK)
    silindir(0, 0, 0.20, 0.105, 0.13, 'Z', KOYU, 18, 0.02, r2=0.075)
    silindir(0, 0, 0.275, 0.05, 0.025, 'Z', ISIK, 14, 0.006)
    for i in range(6):
        a = math.radians(i * 60 + 30)
        kutu(math.cos(a) * 0.225, math.sin(a) * 0.225, 0.20, 0.055, 0.15, 0.05, KOYU, 0.012, (0, 0, a - math.radians(90)))


def dron():
    taban(0.2)
    kutu(0, 0.05, 0.13, 0.52, 0.60, 0.09, KOYU, 0.03, ucx=0.82)
    kutu(0, 0.30, 0.20, 0.40, 0.09, 0.10, ACIK, 0.02)
    for x in (-0.135, 0.135):
        kutu(x, -0.02, 0.215, 0.125, 0.30, 0.075, ACIK, 0.025, ucx=0.45, ucz=0.6)
        for s in (-1, 1):
            kutu(x + s * 0.080, 0.06, 0.215, 0.085, 0.14, 0.022, KOYU, 0.008, (0, s * 0.35, s * 0.35))
        silindir(x, 0.145, 0.215, 0.028, 0.03, mal=ISIK, pah=0.004)
        kutu(x, -0.12, 0.246, 0.035, 0.05, 0.016, ISIK, 0.004)


dugumler = []
for ad, f in [('lazer', lazer), ('roket', roket), ('mayin', mayin), ('yildirim', yildirim), ('sok', sok), ('dron', dron)]:
    once = set(bpy.data.objects)
    f()
    l = [o for o in bpy.data.objects if o not in once]
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:
        o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = o.data.name = ad
    dugumler.append(o)
    print('SILAH', ad, 'üçgen', sum(len(p.vertices) - 2 for p in o.data.polygons), 'ölçü', tuple(round(q, 2) for q in o.dimensions))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=CIKTI, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
print('SILAH', os.path.getsize(CIKTI) // 1024, 'KB')

if '--' in sys.argv:
    for i, o in enumerate(dugumler):
        o.location = ((i % 3 - 1) * 1.15, (0.55 if i < 3 else -0.75), 0)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.12, 0.16, 1)
    for yon, guc in (((0.7, 0.2, -0.9), 4.0), ((-0.8, -0.4, 0.3), 1.2)):
        g = bpy.data.objects.new('g', bpy.data.lights.new('g', 'SUN')); g.data.energy = guc
        g.rotation_euler = Vector((0, 0, -1)).rotation_difference(Vector(yon)).to_euler(); sc.collection.objects.link(g)
    k = bpy.data.objects.new('k', bpy.data.cameras.new('k')); sc.collection.objects.link(k); sc.camera = k
    k.location = (0, -3.6, 3.4); k.rotation_euler = (Vector((0, -0.05, 0.1)) - k.location).to_track_quat('-Z', 'Y').to_euler(); k.data.lens = 48
    sc.render.resolution_x, sc.render.resolution_y = 1200, 760
    sc.render.filepath = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
    bpy.ops.render.render(write_still=True)
