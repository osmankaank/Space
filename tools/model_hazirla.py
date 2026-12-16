# Ham (milyonluk) gemi modelini oyuna hazırlar: yön, inceltme, yeniden açılım, pişirme, ışık, halka şeridi, soket.
#
#   blender -b -P tools/model_hazirla.py -- <ham klasörü> <ad> [ad ...]
#
# Sözleşme (denetçi: tools/model_denetle.mjs): burun +Z, üst +Y, merkez gövde kutusunun ortası, boy 1 (oyunda ölçeklenir).
# Boş düğümler motor_*, namlu_*. En çok iki malzeme: `govde` (renk, normal, pürüz-metal, ışık haritası) ve `isik`
# (halka şeridi; rengi oyunda Halka türünden gelir). Ham dosya: burnu Blender'da +Z, üst güvertesi +X.

import bpy
import math
import os
import sys
import numpy as np
from mathutils import Matrix, Vector

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'public', 'assets', 'model')

# Konumlar: (yan, yukarı, ileri), boy 1. Işık: (renk tonu aralığı 0-1, en az doygunluk, en az parlaklık, yayılan renk).
# halka: ileri aralığı, merkezin yüksekliği, açı aralığı (derece, 0 = sağ, 90 = üst), kapalı mı, ışık panelinin eni.
COKUS = dict(
    ucgen=8000, doku=1024, metal=0.55, puruz=0.46, parlak=0.62,
    isik=[((0.66, 0.82), 0.34, 0.36, (0.42, 0.10, 1.0)), ((0.34, 0.50), 0.42, 0.32, (0.03, 0.85, 0.38))],
)
GEMI = {
    'demirkor': dict(
        ucgen=24000, doku=2048, metal=0.68, puruz=0.56, parlak=0.85, uzak=(1500, 512),
        isik=[((0.065, 0.16), 0.50, 0.46, (1.0, 0.40, 0.06))],
        motor=[(0.080, 0.003, -0.445), (-0.080, 0.003, -0.445)],
        namlu=[(0.0, 0.0, 0.5), (0.155, 0.0, 0.06), (-0.155, 0.0, 0.06)],
        halka=dict(ileri=(-0.135, -0.005), merkez=0.0, aci=(0, 360), kapali=True, en=0.011),
    ),
    'ayaz': dict(
        ucgen=24000, doku=2048, metal=0.22, puruz=0.46, parlak=0.66, uzak=(1500, 512),
        isik=[((0.08, 0.17), 0.28, 0.78, (1.0, 0.78, 0.42))],
        motor=[(0.070, -0.050, -0.375), (-0.070, -0.050, -0.375)],
        namlu=[(0.032, -0.035, 0.44), (-0.032, -0.035, 0.44)],
        halka=dict(ileri=(-0.170, -0.112), merkez=-0.045, aci=(4, 176), kapali=False, en=0.007),
    ),
    # Çöküş ailesi: aynı kırık kabuk, mor çatlak, zümrüt çekirdek; her rol ayrı siluet
    'cokus': dict(**COKUS, uzak=(1500, 512),
        motor=[(0.155, -0.030, -0.47), (-0.155, -0.030, -0.47)], namlu=[(0.255, -0.065, -0.03), (-0.255, -0.065, -0.03)]),
    'gezgin': dict(**{**COKUS, 'ucgen': 1500, 'doku': 512},
        motor=[(0.070, 0.008, -0.42), (-0.070, 0.008, -0.42)], namlu=[(0.10, 0.0, 0.42), (-0.10, 0.0, 0.42)]),
    'dev': dict(**{**COKUS, 'ucgen': 14000, 'doku': 2048},
        motor=[(0.105, 0.0, -0.34), (-0.105, 0.0, -0.34)], namlu=[(0.0, 0.0, 0.42), (0.30, 0.0, 0.22), (-0.30, 0.0, 0.22)]),
    'topcu': dict(**COKUS, motor=[(0.0, 0.0, -0.42)], namlu=[(0.0, -0.045, 0.5)]),
    'kalkanli': dict(**COKUS, motor=[(0.150, 0.0, -0.49), (-0.150, 0.0, -0.49)], namlu=[(0.12, 0.0, 0.45), (-0.12, 0.0, 0.45)]),
    'yuva': dict(**{**COKUS, 'isik': COKUS['isik'][:1] + [((0.21, 0.40), 0.45, 0.30, (0.16, 0.62, 0.05))]},
        motor=[(0.165, -0.01, -0.47), (-0.165, -0.01, -0.47)], namlu=[(0.0, -0.10, 0.46)]),
    'kapan': dict(**COKUS, motor=[(0.0, 0.0, -0.46)], namlu=[(0.12, 0.0, 0.42), (-0.12, 0.0, 0.42)]),
    'baglayici': dict(**COKUS, motor=[(0.22, 0.0, -0.42), (-0.22, 0.0, -0.42)], namlu=[(0.0, 0.0, 0.45)]),
    # Kadim Bekçi: Çöküş'ten değil, ölü yıldız uygarlığından; sekiz köşeli yıldız, altın astral çizgiler
    'bekci': dict(ucgen=8000, doku=1024, metal=0.5, puruz=0.58, parlak=0.7,
        isik=[((0.08, 0.17), 0.30, 0.50, (1.0, 0.62, 0.16))],
        motor=[(0.0, -0.12, -0.30)], namlu=[(0.27, 0.10, 0.24), (-0.27, 0.10, 0.24), (0.27, 0.10, -0.25), (-0.27, 0.10, -0.25)]),
}

# (yan, yukarı, ileri) -> Blender: burun -Y, üst +Z (glTF'ye +Z / +Y çıkar). glTF'nin +X'i Blender'ın +X'idir.
yer = lambda p: Vector((p[0], -p[2], p[1]))


def kose(me):
    k = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', k)
    return k.reshape(-1, 3)


def yukle(yol):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=yol)
    o = next(q for q in bpy.data.objects if q.type == 'MESH')
    o.data.transform(o.matrix_world)
    o.parent = None
    o.matrix_world = Matrix()
    o.data.transform(Matrix(((0, -1, 0, 0), (0, 0, -1, 0), (1, 0, 0, 0), (0, 0, 0, 1))))
    k = kose(o.data)
    mn, mx = k.min(0), k.max(0)
    o.data.transform(Matrix.Scale(1 / float(mx[1] - mn[1]), 4) @ Matrix.Translation(Vector((-(mn + mx) / 2).tolist())))
    o.name = 'ham'
    for q in [q for q in bpy.data.objects if q.type == 'EMPTY']:
        bpy.data.objects.remove(q)
    return o


def etkin(*nesneler):
    bpy.ops.object.select_all(action='DESELECT')
    for n in nesneler:
        n.select_set(True)
    bpy.context.view_layer.objects.active = nesneler[-1]


def incelt(ham, ucgen):
    o = ham.copy()
    o.data = ham.data.copy()
    o.name = 'govde'
    bpy.context.scene.collection.objects.link(o)
    etkin(o)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode='OBJECT')
    d = o.modifiers.new('incelt', 'DECIMATE')
    d.ratio = ucgen / sum(len(p.vertices) - 2 for p in o.data.polygons)
    d.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='incelt')
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UV')
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(42))
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0025, area_weight=0.3)
    bpy.ops.object.mode_set(mode='OBJECT')
    return o


def pisir(ham, o, boy, tur, ornek, veri):
    im = bpy.data.images.new(f'{o.name}_{tur}', boy, boy, float_buffer=veri, is_data=veri)
    m = o.data.materials[0]
    n = m.node_tree.nodes.new('ShaderNodeTexImage')
    n.image = im
    m.node_tree.nodes.active = n
    sc = bpy.context.scene
    sc.cycles.samples = ornek
    etkin(ham, o)
    bpy.ops.object.bake(type=tur, use_selected_to_active=True, cage_extrusion=0.010, max_ray_distance=0.025, margin=12, normal_space='TANGENT')
    p = np.empty(boy * boy * 4, np.float32)
    im.pixels.foreach_get(p)
    m.node_tree.nodes.remove(n)
    return p.reshape(boy, boy, 4)[:, :, :3]


def hsv(c):
    mx, mn = c.max(2), c.min(2)
    d = np.maximum(mx - mn, 1e-6)
    r, g, b = c[:, :, 0], c[:, :, 1], c[:, :, 2]
    h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    return h, np.where(mx > 1e-5, (mx - mn) / np.maximum(mx, 1e-5), 0), mx


def yumusak(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bulanik(a, n):
    for _ in range(n):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.power(np.maximum(l, 1e-8), 1 / 2.4) - 0.055)


def resim(ad, d, veri):
    im = bpy.data.images.new(ad, d.shape[1], d.shape[0], is_data=veri)
    p = np.ones((d.shape[0], d.shape[1], 4), np.float32)
    p[:, :, :3] = np.clip(d, 0, 1)
    im.pixels.foreach_set(p.ravel())
    im.update()
    im.pack()
    return im


def dokula(ham, o, a, boy):
    """Yüksek modelden renk, normal, gölge; renkten ışık haritası ve pürüz."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    o.data.materials.clear()
    m = bpy.data.materials.new('govde')
    m.use_nodes = True
    o.data.materials.append(m)
    hm = ham.data.materials[0]
    nt = hm.node_tree
    tex = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
    cik = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(tex.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], cik.inputs[0])
    renk = pisir(ham, o, boy, 'EMIT', 1, True)            # doğrusal
    normal = pisir(ham, o, boy, 'NORMAL', 4, True)
    golge = bulanik(pisir(ham, o, boy, 'AO', 48, True)[:, :, 0], 2)

    goz = srgb(np.clip(renk, 0, 1))                       # ton ve parlaklık göze göre ölçülür
    h, s, v = hsv(goz)
    isik, yayilan = np.zeros_like(h), np.zeros_like(goz)
    for (h0, h1), s0, v0, ton in a['isik']:
        pay = (yumusak(h0 - 0.015, h0 + 0.01, h) * (1 - yumusak(h1 - 0.01, h1 + 0.015, h)) * yumusak(s0 - 0.12, s0 + 0.08, s) * yumusak(v0 - 0.12, v0 + 0.12, v))
        isik = np.maximum(isik, pay)
        yayilan = np.maximum(yayilan, (pay * np.minimum(v * 1.25, 1))[:, :, None] * np.array(ton, np.float32))
    lum = goz @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    ince = lum - bulanik(lum, 24)                         # ince ayrıntı: çizik ve kenar daha parlak
    puruz = np.clip(a['puruz'] + 0.16 * (0.4 - lum) - 1.1 * ince, 0.16, 0.85)
    taban = np.clip(renk * a['parlak'], 0, 1) * (0.35 + 0.65 * golge[:, :, None]) * (1 - 0.9 * isik[:, :, None])
    orm = np.stack([golge, puruz, np.full_like(lum, a['metal']) * (1 - 0.8 * isik)], 2)
    yari = lambda d: (d[::2, ::2] + d[1::2, ::2] + d[::2, 1::2] + d[1::2, 1::2]) / 4

    ad = o.name
    dok = {
        'renk': resim(f'{ad}_renk', srgb(taban), False), 'normal': resim(f'{ad}_normal', normal, True),
        'orm': resim(f'{ad}_orm', yari(orm), True), 'isik': resim(f'{ad}_isik', yari(srgb(yayilan)), False),
    }
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(q for q in n if q.type == 'BSDF_PRINCIPLED')

    def doku(k):
        t = n.new('ShaderNodeTexImage')
        t.image = dok[k]
        return t
    l.new(doku('renk').outputs[0], p.inputs['Base Color'])
    nm = n.new('ShaderNodeNormalMap')
    l.new(doku('normal').outputs[0], nm.inputs['Color'])
    l.new(nm.outputs[0], p.inputs['Normal'])
    ay = n.new('ShaderNodeSeparateColor')
    l.new(doku('orm').outputs[0], ay.inputs[0])
    l.new(ay.outputs['Green'], p.inputs['Roughness'])
    l.new(ay.outputs['Blue'], p.inputs['Metallic'])
    l.new(doku('isik').outputs[0], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 1.0
    print(f'  {ad}: {len(o.data.polygons)} üçgen, ışık payı %{isik.mean() * 100:.2f}, ortalama renk {srgb(taban).mean():.3f}')


def serit(ham, h):
    """Halkanın dış yüzündeki oluktan geçen ince ışık şeridi: her açıda halkanın en dış noktaları ölçülür."""
    k = kose(ham.data)
    x, ileri, yukari = k[:, 0], -k[:, 1], k[:, 2] - h['merkez']
    sec = (ileri > h['ileri'][0]) & (ileri < h['ileri'][1])
    aci, r, ileri = np.degrees(np.arctan2(yukari[sec], x[sec])) % 360, np.hypot(x[sec], yukari[sec]), ileri[sec]
    a0, a1 = h['aci']
    N = 96 if h['kapali'] else 56
    adim = (a1 - a0) / (N if h['kapali'] else N - 1)
    nokta = []
    for i in range(N):
        a = a0 + adim * i
        kat = np.abs((aci - a + 180) % 360 - 180) < 1.6
        rr, ii = r[kat], ileri[kat]
        dis = rr > rr.max() - 0.016
        orta = (ii[dis].min() + ii[dis].max()) / 2
        oluk = np.abs(ii - orta) < 0.006
        nokta.append((a, rr[oluk & dis].max() if (oluk & dis).any() else rr.max(), orta))
    d = np.array(nokta)
    for s in (1, 2):                                      # kelepçe ve perçinler: önce ortanca, sonra ortalama
        y = d[:, s]
        for kac, islem in ((1, np.median), (6, np.mean)):
            for _ in range(kac):
                kom = np.pad(y, 3 if kac == 1 else 1, mode='wrap' if h['kapali'] else 'edge')
                y = islem(np.lib.stride_tricks.sliding_window_view(kom, 7 if kac == 1 else 3), axis=1)
        d[:, s] = y
    # Yassı panel: dışa bakar, halkanın dışına çok az taşar
    kose_, yuz = [], []
    for a, rr, ii in d:
        t = math.radians(a)
        for yan in (-h['en'] / 2, h['en'] / 2):
            kose_.append(yer((math.cos(t) * (rr + 0.002), math.sin(t) * (rr + 0.002) + h['merkez'], ii + yan)))
    for i in range(N if h['kapali'] else N - 1):
        j = (i + 1) % N
        yuz.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    me = bpy.data.meshes.new('serit')
    me.from_pydata(kose_, [], yuz)
    me.update()
    o = bpy.data.objects.new('isik', me)
    bpy.context.scene.collection.objects.link(o)
    if (me.polygons[0].normal.dot(me.polygons[0].center - yer((0, h['merkez'], d[0, 2])))) < 0:
        me.flip_normals()
    m = bpy.data.materials.new('isik')
    m.use_nodes = True
    p = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (0.02, 0.02, 0.02, 1)
    p.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    p.inputs['Emission Strength'].default_value = 1
    o.data.materials.clear()
    o.data.materials.append(m)
    print(f'  şerit: {len(o.data.polygons)} yüz, yarıçap {d[:, 1].min():.3f}-{d[:, 1].max():.3f}')
    return o


def yaz(ad, nesneler, a):
    for tur in ('motor', 'namlu'):
        for i, p in enumerate(a[tur]):
            e = bpy.data.objects.new(f'{tur}_{i}', None)
            e.location = yer(p)
            bpy.context.scene.collection.objects.link(e)
            nesneler.append(e)
    etkin(*nesneler)
    os.makedirs(CIKTI, exist_ok=True)
    yol = os.path.join(CIKTI, f'{ad}.glb')
    bpy.ops.export_scene.gltf(filepath=yol, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=88, export_yup=True)
    print(f'  {ad}.glb {os.path.getsize(yol) / 1048576:.2f} MB')
    for e in [n for n in nesneler if n.type == 'EMPTY']:
        bpy.data.objects.remove(e)


def hazirla(ham_kok, ad):
    print(ad)
    a = GEMI[ad]
    ham = yukle(os.path.join(ham_kok, f'{ad}.glb'))
    for ek, ucgen, boy in [('', a['ucgen'], a['doku'])] + ([('_uzak', *a['uzak'])] if 'uzak' in a else []):
        o = incelt(ham, ucgen)
        dokula(ham, o, a, boy)
        nesneler = [o] + ([serit(ham, a['halka'])] if a.get('halka') and not ek else [])
        yaz(ad + ek, nesneler, a)
        for n in [n for n in bpy.data.objects if n is not ham]:
            bpy.data.objects.remove(n)
        bpy.data.orphans_purge(do_recursive=True)         # sonraki sürümde adlar (govde, isik) boş olsun


if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]
    for ad in arg[1:] or GEMI:
        hazirla(arg[0], ad)
