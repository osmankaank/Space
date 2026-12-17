# Damar kristali: kaya tabandan çıkan sivri altıgen prizmalar. Yüksek çözünürlüklü hâlden renk, normal, pürüz ve ışık pişer.
#   blender -b -P tools/esya_pisir.py -- [tohum] [önizleme.png]
# Işık haritası gri tondur: rengi oyun verir (madenin rengi). Çıktı: public/assets/model/kristal.glb
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TOHUM = int(ARG[0]) if ARG else 8
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'model')
DOKU = 512
rnd = random.Random(TOHUM)

bpy.ops.wm.read_factory_settings(use_empty=True)
sahne = bpy.context.scene
sahne.render.engine = 'CYCLES'
sahne.cycles.samples = 24


def prizmalar():
    """(kök, yön, boy, yarıçap, dönüş): ortada iki uzun, çevrede dışa yatan kısa prizmalar. Üstten yıldız gibi okunur."""
    l = [(Vector((0.02, -0.02, 0)), Vector((0.10, 0.16, 1)), 0.66, 0.105, rnd.random()), (Vector((-0.09, 0.07, 0)), Vector((-0.42, 0.30, 1)), 0.52, 0.082, rnd.random())]
    n = 7
    for i in range(n):
        a = (i + rnd.uniform(-0.28, 0.28)) / n * math.tau
        d = Vector((math.cos(a), math.sin(a), 0))
        l.append((d * rnd.uniform(0.07, 0.12), d + Vector((0, 0, rnd.uniform(0.35, 0.95))), rnd.uniform(0.34, 0.54), rnd.uniform(0.046, 0.076), rnd.random()))
    return l


PRIZMA = prizmalar()


def prizma_ekle(bm, h_kat, kok, yon, boy, r, don, ince):
    """Altıgen prizma ve eğik sivri uç. `ince`: pahlanacak yüksek hâl."""
    q = yon.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation(kok - yon.normalized() * 0.07) @ q @ Matrix.Rotation(don * math.tau, 4, 'Z')
    sevre = random.Random(int(don * 1e6))
    yar = [r * sevre.uniform(0.82, 1.12) for _ in range(6)]
    halka = lambda z, k: [bm.verts.new(m @ Vector((math.cos(i * math.tau / 6) * yar[i] * k, math.sin(i * math.tau / 6) * yar[i] * k, z))) for i in range(6)]
    alt, orta = halka(0, 0.80), halka(boy * 0.74, 1.0)
    uc = bm.verts.new(m @ Vector((r * sevre.uniform(-0.3, 0.3), r * sevre.uniform(-0.3, 0.3), boy)))
    for v in alt:
        v[h_kat] = 0.0
    for v in orta:
        v[h_kat] = 0.74
    uc[h_kat] = 1.0
    yuz = [bm.faces.new((alt[i], alt[(i + 1) % 6], orta[(i + 1) % 6], orta[i])) for i in range(6)]
    yuz += [bm.faces.new((orta[i], orta[(i + 1) % 6], uc)) for i in range(6)]
    return yuz


def kaya_ekle(bm, h_kat, bolum):
    once = set(bm.verts)
    bmesh.ops.create_icosphere(bm, subdivisions=bolum, radius=0.30)
    for v in bm.verts:
        if v in once:
            continue
        v[h_kat] = -1.0
        p = v.co.copy()
        iri = noise.noise(p * 3.1 + Vector((TOHUM, 0, 0))) * 0.10 + noise.noise(p * 7.0) * 0.045
        hucre = noise.voronoi(p * 6.0)[0][0] * 0.07
        v.co = p * (1 + iri + hucre)
        v.co.z = v.co.z * 0.42 - 0.02


def kur(ad, ince):
    me = bpy.data.meshes.new(ad)
    bm = bmesh.new()
    h = bm.verts.layers.float.new('h')
    kaya_ekle(bm, h, 6 if ince else 2)
    for p in PRIZMA:
        prizma_ekle(bm, h, *p, ince)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    sahne.collection.objects.link(o)
    return o


yuksek, alcak = kur('yuksek', True), kur('kristal', False)

# ---- yüksek hâlin malzemesi: hepsi ışıma olarak hesaplanır, kanal kanal pişer
mal = bpy.data.materials.new('yuksek')
mal.use_nodes = True
nt = mal.node_tree
nt.nodes.clear()


def N(tur, **ayar):
    n = nt.nodes.new(tur)
    for k, v in ayar.items():
        if k.startswith('i_'):
            n.inputs[int(k[2:])].default_value = v
        else:
            setattr(n, k, v)
    return n


def mat(op, a, b=None, c=None):
    n = N('ShaderNodeMath', operation=op)
    for i, v in enumerate((a, b, c)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def karis(f, a, b):
    n = N('ShaderNodeMix', data_type='RGBA')
    nt.links.new(f, n.inputs['Factor'])
    for i, v in ((6, a), (7, b)):
        if isinstance(v, tuple):
            n.inputs[i].default_value = (*v, 1)
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[2]


yer = N('ShaderNodeTexCoord').outputs['Object']
oz = N('ShaderNodeAttribute', attribute_name='h').outputs['Fac']
kristal = mat('GREATER_THAN', oz, -0.5)
yukseklik = mat('MAXIMUM', oz, 0)
pah = N('ShaderNodeBevel', samples=12, i_0=0.012)
geo = N('ShaderNodeNewGeometry')
nokta = N('ShaderNodeVectorMath', operation='DOT_PRODUCT')
nt.links.new(pah.outputs[0], nokta.inputs[0])
nt.links.new(geo.outputs['Normal'], nokta.inputs[1])
kenar = mat('MINIMUM', mat('MULTIPLY', mat('SUBTRACT', 1, nokta.outputs['Value']), 9), 1)


def gurultu(olcek, ayrinti=6, germe=None):
    n = N('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = olcek
    n.inputs['Detail'].default_value = ayrinti
    kaynak = yer
    if germe:
        g = N('ShaderNodeMapping')
        g.inputs['Scale'].default_value = germe
        nt.links.new(yer, g.inputs[0])
        kaynak = g.outputs[0]
    nt.links.new(kaynak, n.inputs['Vector'])
    return n.outputs[0]


catlak = N('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
catlak.inputs['Scale'].default_value = 9
nt.links.new(yer, catlak.inputs['Vector'])
damar = mat('SUBTRACT', 1, mat('MINIMUM', mat('MULTIPLY', catlak.outputs[0], 22), 1))
ao = N('ShaderNodeAmbientOcclusion', samples=16)
ao.inputs['Distance'].default_value = 0.22
golge = mat('POWER', ao.outputs['AO'], 1.4)
ic = gurultu(5, 4)
lif = gurultu(16, 3, (1, 1, 0.18))

# renk: kaya koyu ve tozlu, kristal açık; dipler gölgeli
kaya_renk = karis(gurultu(11), (0.030, 0.028, 0.032), (0.19, 0.17, 0.165))
kristal_renk = karis(mat('ADD', mat('MULTIPLY', yukseklik, 0.65), mat('MULTIPLY', lif, 0.45)), (0.10, 0.11, 0.13), (0.74, 0.78, 0.84))
kristal_renk = karis(kenar, kristal_renk, (1.0, 1.0, 1.0))
ham_renk = karis(kristal, kaya_renk, kristal_renk)
carp = N('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
carp.inputs['Factor'].default_value = 1
nt.links.new(ham_renk, carp.inputs[6])
gri = N('ShaderNodeCombineColor')
for i in range(3):
    nt.links.new(golge, gri.inputs[i])
nt.links.new(gri.outputs[0], carp.inputs[7])
# ışık: uca doğru artar, içte lif lif, kenarda parlak; kayada yalnız kristal diplerindeki çatlak
isik_k = mat('ADD', mat('MULTIPLY', mat('POWER', yukseklik, 1.6), 0.55), mat('ADD', mat('MULTIPLY', mat('POWER', ic, 3), 1.1), mat('MULTIPLY', kenar, 0.45)))
yakin = N('ShaderNodeVectorMath', operation='LENGTH')
nt.links.new(yer, yakin.inputs[0])
isik_t = mat('MULTIPLY', damar, mat('MAXIMUM', mat('SUBTRACT', 1, mat('MULTIPLY', yakin.outputs['Value'], 3.2)), 0))
isik = mat('MINIMUM', mat('ADD', mat('MULTIPLY', isik_k, kristal), mat('MULTIPLY', isik_t, mat('SUBTRACT', 1, kristal))), 1)
puruz = mat('ADD', mat('MULTIPLY', mat('SUBTRACT', 1, kristal), 0.88), mat('MULTIPLY', kristal, mat('ADD', 0.12, mat('MULTIPLY', lif, 0.22))))

# normal: pah + ince yüzey
bsdf = N('ShaderNodeBsdfDiffuse')
kabar = N('ShaderNodeBump')
kabar.inputs['Strength'].default_value = 0.35
kabar.inputs['Distance'].default_value = 0.02
nt.links.new(mat('ADD', gurultu(26), mat('MULTIPLY', damar, -0.6)), kabar.inputs['Height'])
nt.links.new(pah.outputs[0], kabar.inputs['Normal'])
nt.links.new(kabar.outputs[0], bsdf.inputs['Normal'])
isi, cikis = N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial')
yuksek.data.materials.append(mal)

# ---- alçak hâl: açılım ve malzeme
bpy.context.view_layer.objects.active = alcak
alcak.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.012)
bpy.ops.object.mode_set(mode='OBJECT')
govde = bpy.data.materials.new('govde')
govde.use_nodes = True
alcak.data.materials.append(govde)
gt = govde.node_tree
bs = gt.nodes['Principled BSDF'] if 'Principled BSDF' in gt.nodes else next(n for n in gt.nodes if n.type == 'BSDF_PRINCIPLED')


def pisir(ad, kaynak, tur, veri):
    nt.links.new(bsdf.outputs[0] if tur == 'NORMAL' else isi.outputs[0], cikis.inputs[0])
    if kaynak is not None:
        for l in list(isi.inputs[0].links):
            nt.links.remove(l)
        nt.links.new(kaynak, isi.inputs[0])
    im = bpy.data.images.new(ad, DOKU, DOKU, float_buffer=veri, is_data=veri)
    t = gt.nodes.new('ShaderNodeTexImage')
    t.image = im
    gt.nodes.active = t
    bpy.ops.object.select_all(action='DESELECT')
    yuksek.select_set(True)
    alcak.select_set(True)
    bpy.context.view_layer.objects.active = alcak
    bpy.ops.object.bake(type=tur, use_selected_to_active=True, cage_extrusion=0.03, max_ray_distance=0.08, margin=8, normal_space='TANGENT')
    return t


renk, isik_d, normal = pisir('renk', carp.outputs[2], 'EMIT', False), pisir('isik', isik, 'EMIT', False), pisir('normal', None, 'NORMAL', True)
pur = N('ShaderNodeCombineColor', i_0=1.0, i_2=0.0)
nt.links.new(puruz, pur.inputs[1])
orm = pisir('puruz', pur.outputs[0], 'EMIT', True)
gt.links.new(renk.outputs[0], bs.inputs['Base Color'])
gt.links.new(isik_d.outputs[0], bs.inputs['Emission Color'])
bs.inputs['Emission Strength'].default_value = 1
ay = gt.nodes.new('ShaderNodeSeparateColor')
gt.links.new(orm.outputs[0], ay.inputs[0])
gt.links.new(ay.outputs[1], bs.inputs['Roughness'])
gt.links.new(ay.outputs[2], bs.inputs['Metallic'])
nm = gt.nodes.new('ShaderNodeNormalMap')
gt.links.new(normal.outputs[0], nm.inputs['Color'])
gt.links.new(nm.outputs[0], bs.inputs['Normal'])

# ---- boy 1 (blender Y = oyun -Z), merkez ortada
v = [alcak.matrix_world @ q.co for q in alcak.data.vertices]
mn, mx = [min(q[i] for q in v) for i in range(3)], [max(q[i] for q in v) for i in range(3)]
alcak.data.transform(Matrix.Scale(1 / (mx[1] - mn[1]), 4) @ Matrix.Translation([-(mn[i] + mx[i]) / 2 for i in range(3)]))
alcak.data.attributes.remove(alcak.data.attributes['h'])
bpy.ops.object.select_all(action='DESELECT')
alcak.select_set(True)
yol = os.path.normpath(os.path.join(KOK, 'kristal.glb'))
bpy.ops.export_scene.gltf(filepath=yol, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=88, export_yup=True)
print('YAZILDI', yol, sum(len(p.vertices) - 2 for p in alcak.data.polygons), 'üçgen', os.path.getsize(yol) // 1024, 'KB')

# ---- önizleme: oyunun açısına yakın, madenin renginde
if len(ARG) > 1:
    yuksek.hide_render = True
    gt.links.remove(bs.inputs['Emission Color'].links[0])
    carp2 = gt.nodes.new('ShaderNodeMix')
    carp2.data_type, carp2.blend_type = 'RGBA', 'MULTIPLY'
    carp2.inputs['Factor'].default_value = 1
    carp2.inputs[7].default_value = (1, 0.05, 0.10, 1)
    gt.links.new(isik_d.outputs[0], carp2.inputs[6])
    gt.links.new(carp2.outputs[2], bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value = 2.2
    kam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam'))
    kam.location = (0, -1.3, 2.2)
    kam.rotation_euler = (Vector((0, 0, 0)) - kam.location).to_track_quat('-Z', 'Y').to_euler()
    gun = bpy.data.objects.new('gun', bpy.data.lights.new('gun', 'SUN'))
    gun.data.energy, gun.rotation_euler = 3, (0.7, 0.5, 0)
    for o in (kam, gun):
        sahne.collection.objects.link(o)
    sahne.camera = kam
    sahne.render.resolution_x = sahne.render.resolution_y = 560
    sahne.render.filepath = ARG[1]
    bpy.ops.render.render(write_still=True)
