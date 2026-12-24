# Yerdeki iki eşya: Kredi külçesi ve maden parçası. Yüksek hâlden renk, normal, pürüz/metal ve (kristalde) ışık pişer.
#   blender -b -P tools/yerdeki_pisir.py -- [önizleme.png]
# Çıktı: public/assets/model/kredi.glb, maden.glb. Madenin kristali gri tondur: rengini oyun verir (`isik` malzemesi).
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'model')
DOKU = 256
rnd = random.Random(5)

bpy.ops.wm.read_factory_settings(use_empty=True)
sahne = bpy.context.scene
sahne.render.engine = 'CYCLES'
sahne.cycles.samples = 32


def nesne(ad, bm):
    me = bpy.data.meshes.new(ad)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    sahne.collection.objects.link(o)
    return o


# ---------------------------------------------------------------- biçimler

def kulce():
    """Kredi: iki ucu kertikli, kenarları pahlı külçe. Boyu Y; üst ve alt yüzünde içe çökük tabla."""
    e, b, k = 0.27, 0.50, 0.075
    sag = [(e - k, -b), (e, -b + k * 1.5), (e, -0.13), (e - 0.045, -0.08), (e - 0.045, 0.08), (e, 0.13), (e, b - k * 1.5), (e - k, b)]
    kertik = [(0.10, b), (0.055, b - 0.075), (-0.055, b - 0.075), (-0.10, b)]
    cevre = sag + kertik + [(-x, y) for x, y in reversed(sag)] + [(-x, -y) for x, y in kertik]
    bm = bmesh.new()

    def halka(z, ice):
        return [bm.verts.new((x * (1 - ice / e), y * (1 - ice / b), z)) for x, y in cevre]
    halkalar = [halka(z, i) for z, i in ((-0.085, 0.085), (-0.105, 0.075), (-0.105, 0.03), (-0.07, 0.0), (0.07, 0.0), (0.105, 0.03), (0.105, 0.075), (0.085, 0.085))]
    n = len(cevre)
    for a, c in zip(halkalar, halkalar[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], c[(i + 1) % n], c[i]))
    bm.faces.new(list(reversed(halkalar[0])))
    bm.faces.new(halkalar[-1])
    return bm


def kaya(bolum):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=bolum, radius=0.36)
    kesik = [(Vector((0.3, -0.5, 0.8)).normalized(), 0.25), (Vector((-0.9, 0.2, 0.3)).normalized(), 0.27), (Vector((0.6, 0.7, -0.4)).normalized(), 0.28),
             (Vector((0.1, -0.9, -0.5)).normalized(), 0.30), (Vector((0.95, -0.1, 0.1)).normalized(), 0.30), (Vector((-0.3, 0.9, 0.35)).normalized(), 0.33), (Vector((0, 0, -1)), 0.24)]
    for v in bm.verts:
        p = v.co.copy()
        for yon, uz in kesik:   # düz kırık yüzler: kaya çekiçle ayrılmış gibi dursun
            t = p.dot(yon) - uz
            if t > 0:
                p -= yon * t * 0.94
        v.co = p * (1 + noise.noise(v.co * 4.5) * 0.16 + noise.noise(v.co * 11) * 0.05)
        v.co.y *= 1.12
        v.co.z = v.co.z * 0.62 - 0.05
    return bm


def kristaller():
    """Kaya tabandan çıkan beş altıgen prizma; parçanın görünen yarısı onlar."""
    bm = bmesh.new()
    for kok, yon, boy, r in ((Vector((0.02, 0.02, 0.02)), Vector((0.16, -0.30, 1)), 0.62, 0.135), (Vector((-0.12, 0.07, 0.02)), Vector((-0.75, 0.25, 1)), 0.52, 0.108),
                             (Vector((0.13, 0.11, 0.0)), Vector((0.70, 0.60, 1)), 0.48, 0.100), (Vector((-0.05, -0.15, 0.0)), Vector((-0.35, -1.10, 1)), 0.46, 0.092),
                             (Vector((0.16, -0.10, 0.0)), Vector((1.05, -0.55, 1)), 0.40, 0.080)):
        m = Matrix.Translation(kok) @ yon.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rnd.random() * 6, 4, 'Z')
        yar = [r * rnd.uniform(0.84, 1.14) for _ in range(6)]
        alt, ust = ([bm.verts.new(m @ Vector((math.cos(i * math.tau / 6) * yar[i] * k, math.sin(i * math.tau / 6) * yar[i] * k, z))) for i in range(6)] for z, k in ((-0.05, 0.86), (boy * 0.70, 1.0)))
        uc = bm.verts.new(m @ Vector((r * rnd.uniform(-0.35, 0.35), r * rnd.uniform(-0.35, 0.35), boy)))
        for i in range(6):
            bm.faces.new((alt[i], alt[(i + 1) % 6], ust[(i + 1) % 6], ust[i]))
            bm.faces.new((ust[i], ust[(i + 1) % 6], uc))
    return bm


# ---------------------------------------------------------------- malzeme ağı

class Ag:
    """Yüksek hâlin malzemesi: kanallar ışıma olarak hesaplanır, tek tek pişer."""

    def __init__(self, ad):
        self.mal = bpy.data.materials.new(ad)
        self.mal.use_nodes = True
        self.nt = self.mal.node_tree
        self.nt.nodes.clear()
        self.yer = self.n('ShaderNodeTexCoord').outputs['Object']
        pah = self.n('ShaderNodeBevel', samples=12)
        pah.inputs[0].default_value = 0.014
        self.pah = pah.outputs[0]
        nokta = self.n('ShaderNodeVectorMath', operation='DOT_PRODUCT')
        self.bagla(self.pah, nokta.inputs[0])
        self.bagla(self.n('ShaderNodeNewGeometry').outputs['Normal'], nokta.inputs[1])
        self.kenar = self.m('MINIMUM', self.m('MULTIPLY', self.m('SUBTRACT', 1, nokta.outputs['Value']), 7), 1)
        ao = self.n('ShaderNodeAmbientOcclusion', samples=16)
        ao.inputs['Distance'].default_value = 0.14
        self.golge = self.m('POWER', ao.outputs['AO'], 1.3)

    def n(self, tur, **ayar):
        d = self.nt.nodes.new(tur)
        for k, v in ayar.items():
            setattr(d, k, v)
        return d

    def bagla(self, a, b):
        self.nt.links.new(a, b)

    def m(self, op, *girdi):
        d = self.n('ShaderNodeMath', operation=op)
        for i, v in enumerate(girdi):
            if isinstance(v, (int, float)):
                d.inputs[i].default_value = v
            else:
                self.bagla(v, d.inputs[i])
        return d.outputs[0]

    def karis(self, f, a, b, tur='MIX'):
        d = self.n('ShaderNodeMix', data_type='RGBA', blend_type=tur)
        if isinstance(f, (int, float)):
            d.inputs['Factor'].default_value = f
        else:
            self.bagla(f, d.inputs['Factor'])
        for i, v in ((6, a), (7, b)):
            if isinstance(v, tuple):
                d.inputs[i].default_value = (*v, 1)
            else:
                self.bagla(v, d.inputs[i])
        return d.outputs[2]

    def gurultu(self, olcek, ayrinti=5, germe=(1, 1, 1)):
        g, d = self.n('ShaderNodeMapping'), self.n('ShaderNodeTexNoise')
        g.inputs['Scale'].default_value = germe
        self.bagla(self.yer, g.inputs[0])
        self.bagla(g.outputs[0], d.inputs['Vector'])
        d.inputs['Scale'].default_value, d.inputs['Detail'].default_value = olcek, ayrinti
        return d.outputs[0]

    def eksen(self):
        d = self.n('ShaderNodeSeparateXYZ')
        self.bagla(self.yer, d.inputs[0])
        return d.outputs

    def gri(self, v):
        d = self.n('ShaderNodeCombineColor')
        for i in range(3):
            self.bagla(v, d.inputs[i])
        return d.outputs[0]

    def orm(self, puruz, metal):
        d = self.n('ShaderNodeCombineColor')
        d.inputs[0].default_value = 1
        self.bagla(puruz, d.inputs[1])
        d.inputs[2].default_value = metal
        return d.outputs[0]


def pisir(yuksek, alcak, ag, ad, renk, puruz, metal, kabartma, isik=None, kafes=0.03):
    """Kanalları alçak hâle pişirir ve `ad` malzemesini (govde ya da isik) kurar."""
    nt = ag.nt
    bsdf, bump, isi, cikis = ag.n('ShaderNodeBsdfDiffuse'), ag.n('ShaderNodeBump'), ag.n('ShaderNodeEmission'), ag.n('ShaderNodeOutputMaterial')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.5, 0.02
    ag.bagla(kabartma, bump.inputs['Height'])
    ag.bagla(ag.pah, bump.inputs['Normal'])
    ag.bagla(bump.outputs[0], bsdf.inputs['Normal'])
    yuksek.data.materials.append(ag.mal)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = alcak
    alcak.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    mal = bpy.data.materials.new(ad)
    mal.use_nodes = True
    alcak.data.materials.append(mal)
    gt = mal.node_tree
    bs = next(q for q in gt.nodes if q.type == 'BSDF_PRINCIPLED')

    def kanal(isim, kaynak, veri):
        nt.links.new(isi.outputs[0] if kaynak else bsdf.outputs[0], cikis.inputs[0])
        if kaynak:
            nt.links.new(kaynak, isi.inputs[0])
        t = gt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.new(f'{alcak.name}_{isim}', DOKU, DOKU, float_buffer=veri, is_data=veri)
        gt.nodes.active = t
        bpy.ops.object.select_all(action='DESELECT')
        yuksek.select_set(True)
        alcak.select_set(True)
        bpy.context.view_layer.objects.active = alcak
        bpy.ops.object.bake(type='EMIT' if kaynak else 'NORMAL', use_selected_to_active=True, cage_extrusion=kafes, max_ray_distance=kafes * 3, margin=6, normal_space='TANGENT')
        return t.outputs[0]

    gt.links.new(kanal('renk', renk, False), bs.inputs['Base Color'])
    ay = gt.nodes.new('ShaderNodeSeparateColor')
    gt.links.new(kanal('puruz', ag.orm(puruz, metal), True), ay.inputs[0])
    gt.links.new(ay.outputs[1], bs.inputs['Roughness'])
    gt.links.new(ay.outputs[2], bs.inputs['Metallic'])
    nm = gt.nodes.new('ShaderNodeNormalMap')
    gt.links.new(kanal('normal', None, True), nm.inputs['Color'])
    gt.links.new(nm.outputs[0], bs.inputs['Normal'])
    if isik:
        gt.links.new(kanal('isik', isik, False), bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = 1
    yuksek.hide_render = True
    return mal


def yaz(ad, parcalar):
    """Boy 1 (Y), merkez ortada; dosyaya."""
    v = [q.co for o in parcalar for q in o.data.vertices]
    mn, mx = [min(q[i] for q in v) for i in range(3)], [max(q[i] for q in v) for i in range(3)]
    for o in parcalar:
        o.data.transform(Matrix.Scale(1 / (mx[1] - mn[1]), 4) @ Matrix.Translation([-(mn[i] + mx[i]) / 2 for i in range(3)]))
    bpy.ops.object.select_all(action='DESELECT')
    for o in parcalar:
        o.select_set(True)
    yol = os.path.normpath(os.path.join(KOK, f'{ad}.glb'))
    bpy.ops.export_scene.gltf(filepath=yol, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=88, export_yup=True)
    print('YAZILDI', yol, sum(len(p.vertices) - 2 for o in parcalar for p in o.data.polygons), 'üçgen', os.path.getsize(yol) // 1024, 'KB')


# ---------------------------------------------------------------- Kredi: fırçalanmış koyu bronz, yüzünde tek derin çizgi
y, a = nesne('kredi_yuksek', kulce()), nesne('kredi', kulce())
g = Ag('kredi_ag')
ex = g.eksen()
cizgi = g.m('MULTIPLY', g.m('LESS_THAN', g.m('ABSOLUTE', ex[0]), 0.022), g.m('LESS_THAN', g.m('ABSOLUTE', ex[1]), 0.30))
yan = g.m('MULTIPLY', g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', g.m('ABSOLUTE', ex[1]), 0.355)), 0.010), g.m('LESS_THAN', g.m('ABSOLUTE', ex[0]), 0.13))
oyuk = g.m('MAXIMUM', cizgi, yan)
firca, leke = g.gurultu(30, 4, (9, 0.35, 1)), g.gurultu(7)
renk = g.karis(firca, (0.27, 0.165, 0.075), (0.56, 0.375, 0.185))
renk = g.karis(g.m('MULTIPLY', leke, 0.55), renk, (0.14, 0.095, 0.06))
renk = g.karis(g.kenar, renk, (0.86, 0.66, 0.38))
renk = g.karis(oyuk, renk, (0.045, 0.030, 0.020))
renk = g.karis(1.0, renk, g.gri(g.golge), 'MULTIPLY')
pisir(y, a, g, 'govde', renk, g.m('ADD', 0.30, g.m('MULTIPLY', leke, 0.34)), 1.0, g.m('SUBTRACT', g.m('MULTIPLY', firca, 0.10), g.m('MULTIPLY', oyuk, 1.6)))
yaz('kredi', [a])
a.data.materials[0].name = 'kredi_govde'   # sıradaki dosyanın malzemesi de yalın `govde` olabilsin
KREDI = a

# ---------------------------------------------------------------- maden: kırık kaya, içinden kristal
y, a = nesne('kaya_yuksek', kaya(6)), nesne('kaya', kaya(3))
g = Ag('kaya_ag')
iri, ince = g.gurultu(6), g.gurultu(24, 8)
catlak = g.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
catlak.inputs['Scale'].default_value = 3.2
g.bagla(g.yer, catlak.inputs['Vector'])
yarik = g.m('SUBTRACT', 1, g.m('MINIMUM', g.m('MULTIPLY', g.m('ADD', catlak.outputs[0], g.m('MULTIPLY', ince, 0.06)), 20), 1))
renk = g.karis(iri, (0.045, 0.042, 0.046), (0.150, 0.138, 0.135))
renk = g.karis(g.m('MULTIPLY', ince, 0.5), renk, (0.21, 0.195, 0.19))
renk = g.karis(g.kenar, renk, (0.30, 0.28, 0.27))
renk = g.karis(g.m('MULTIPLY', yarik, 0.45), renk, (0.018, 0.017, 0.019))
renk = g.karis(1.0, renk, g.gri(g.golge), 'MULTIPLY')
pisir(y, a, g, 'govde', renk, g.m('ADD', 0.72, g.m('MULTIPLY', ince, 0.22)), 0.0, g.m('SUBTRACT', g.m('ADD', ince, g.m('MULTIPLY', iri, 0.7)), g.m('MULTIPLY', yarik, 0.5)), kafes=0.07)
KAYA = a

rnd.seed(5)
b1 = kristaller()
rnd.seed(5)
b2 = kristaller()
y, a = nesne('kristal_yuksek', b1), nesne('kristal', b2)
g = Ag('kristal_ag')
ic, lif = g.gurultu(6, 4), g.gurultu(20, 3, (1, 1, 0.2))
yuk = g.m('MINIMUM', g.m('MAXIMUM', g.m('MULTIPLY', g.eksen()[2], 2.2), 0), 1)
renk = g.karis(g.m('ADD', g.m('MULTIPLY', yuk, 0.5), g.m('MULTIPLY', lif, 0.4)), (0.26, 0.27, 0.29), (0.88, 0.90, 0.93))
renk = g.karis(g.kenar, renk, (1.0, 1.0, 1.0))
isik = g.m('MINIMUM', g.m('ADD', g.m('MULTIPLY', g.m('POWER', ic, 3), 1.2), g.m('ADD', g.m('MULTIPLY', yuk, 0.22), g.m('MULTIPLY', g.kenar, 0.35))), 1)
pisir(y, a, g, 'isik', renk, g.m('ADD', 0.14, g.m('MULTIPLY', lif, 0.2)), 0.0, lif, g.gri(isik))
yaz('maden', [KAYA, a])
KRISTAL = a

# ---------------------------------------------------------------- önizleme: gemiyle aynı ölçekte, oyunun açısından
if ARG:
    bpy.ops.import_scene.gltf(filepath=os.path.join(KOK, 'demirkor.glb'))
    kok = [o for o in bpy.context.selected_objects if o.parent is None]
    for o in kok:
        o.scale = [s * 72 for s in o.scale]
        o.location = (-46, 0, 0)
    renkler = [(1, 0.70, 0.07), (1, 0.25, 0.05), (1, 0.05, 0.10), (0.80, 0.90, 1), (0.05, 0.26, 1), (0.20, 0.87, 0.74), (0.32, 0.14, 1)]

    def koy(o, x, yy, olcek, don, renk=None):
        k = o.copy()
        k.scale, k.location, k.rotation_euler = (olcek,) * 3, (x, yy, 0), don
        if renk:
            k.data = o.data.copy()
            mal = k.data.materials[0] = o.data.materials[0].copy()
            bs = next(q for q in mal.node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
            for giris in ('Base Color', 'Emission Color'):
                l = bs.inputs[giris].links[0]
                c = mal.node_tree.nodes.new('ShaderNodeMix')
                c.data_type, c.blend_type = 'RGBA', 'MULTIPLY'
                c.inputs['Factor'].default_value = 1
                c.inputs[7].default_value = (*renk, 1)
                mal.node_tree.links.new(l.from_socket, c.inputs[6])
                mal.node_tree.links.new(c.outputs[2], bs.inputs[giris])
            bs.inputs['Emission Strength'].default_value = 0.6
        sahne.collection.objects.link(k)
    for i in range(5):
        koy(KREDI, 8 + i * 17, -22, 12, (rnd.uniform(-0.5, 0.5), rnd.uniform(-0.4, 0.4), rnd.random() * 6))
    for i, r in enumerate(renkler):
        x, yy, d = 6 + (i % 4) * 25, 8 + (i // 4) * 26, (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.random() * 6)
        koy(KAYA, x, yy, 20, d)
        koy(KRISTAL, x, yy, 20, d, r)
    for o in (KREDI, KAYA, KRISTAL):
        o.hide_render = True
    kam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam'))
    kam.data.lens, kam.data.clip_end = 60, 2000
    hedef = Vector((14, 4, 0))
    kam.location = hedef + Vector((0, -190, 230))
    kam.rotation_euler = (hedef - kam.location).to_track_quat('-Z', 'Y').to_euler()
    gun = bpy.data.objects.new('gun', bpy.data.lights.new('gun', 'SUN'))
    gun.data.energy, gun.data.angle, gun.rotation_euler = 4.5, 0.01, (0.75, -0.55, 0)
    for o in (kam, gun):
        sahne.collection.objects.link(o)
    dunya = bpy.data.worlds.new('dunya')
    dunya.use_nodes = True
    dunya.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.065, 0.10, 1)
    sahne.world = dunya
    sahne.camera = kam
    sahne.cycles.samples = 32
    sahne.render.resolution_x, sahne.render.resolution_y = 1280, 640
    sahne.render.filepath = os.path.abspath(ARG[0])
    bpy.ops.render.render(write_still=True)
