# SPDX-License-Identifier: GPL-3.0-or-later
"""Gezegen dokularını `orbit_planets` Blender eklentisinin malzemelerinden pişirir.

Yalnız varlık üretir, oyuna girmez. Eklentiyi içe aktardığı için GPL'dir; eklentinin
README'sine göre ürettiği görseller kullanana aittir.

blender -b --factory-startup --python tools/gezegen_pisir.py -- <eklenti klasörü> <çıktı klasörü> [ad ...]

Her gezegen için (eş-dikdörtgen):
  <ad>_renk.webp   yüzey rengi (sRGB)
  <ad>_veri.webp   R,G teğet normal xy · B pürüz
  <ad>_ek.webp     gri maske: bulut (okyanus) ya da lav (volkanik)
"""
import math
import os
import sys
import time

import bpy
import numpy as np

arg = sys.argv[sys.argv.index('--') + 1:]
EKLENTI, CIKTI, SECILI = os.path.abspath(arg[0]), os.path.abspath(arg[1]), set(arg[2:])
sys.path.insert(0, os.path.dirname(EKLENTI))
sys.dont_write_bytecode = True
import orbit_planets  # noqa: E402

orbit_planets.register()
from orbit_planets import shaders  # noqa: E402

BUYUK, KUCUK = 2048, 1024


def g(ad, arketip, tohum, gen=BUYUK, ay=False, ek=None, parlak=1.0, kabart=None, **ayar):
    return dict(ad=ad, arketip=arketip, tohum=tohum, gen=gen, ay=ay, ek=ek, parlak=parlak, kabart=kabart, ayar=ayar)


KITAP = [
    *[g(f'kayalik_{i + 1}', 'DESERT', t, ay=True, moon_icy=b) for i, (t, b) in enumerate([(11, .15), (57, .30), (203, .05)])],
    *[g(f'corak_{i + 1}', 'DESERT', t, crater_strength=2, surface_hue=h) for i, (t, h) in enumerate([(42, .50), (108, .49), (771, .515)])],
    *[g(f'volkanik_{i + 1}', 'DESERT', t, ek='lav', parlak=.22, crater_strength=1.2, polar_ice=0) for i, t in enumerate([5, 66, 914])],
    *[g(f'buzul_{i + 1}', 'ICE', t, kabart=1.0, fracture_depth=2) for i, t in enumerate([7, 31, 512])],
    *[g(f'okyanus_{i + 1}', 'TERRAN', t, ek='bulut', sea_level=s, cloud_coverage=c) for i, (t, s, c) in enumerate([(7, .52, .5), (19, .58, .6), (333, .46, .4)])],
    *[g(f'gaz_{i + 1}', 'GAS_GIANT', t, band_turbulence=b, storm_intensity=f, surface_hue=h)
      for i, (t, b, f, h) in enumerate([(7, .65, .85, .50), (90, 1.1, 1.4, .52), (400, .45, .5, .03)])],
    *[g(f'ay_kayalik_{i + 1}', 'DESERT', t, KUCUK, ay=True, moon_icy=.1) for i, t in enumerate([3, 88])],
    *[g(f'ay_buzul_{i + 1}', 'DESERT', t, KUCUK, ay=True, moon_icy=.9) for i, t in enumerate([21, 140])],
    g('ay_iyon_1', 'ICE', 77, KUCUK, kabart=1.0, fracture_depth=2, surface_hue=.56),
    *[g(f'ay_volkanik_{i + 1}', 'DESERT', t, KUCUK, ek='lav', parlak=.22, crater_strength=1.2, polar_ice=0) for i, t in enumerate([9, 260])],
]

sahne = bpy.context.scene
sahne.render.engine = 'CYCLES'
sahne.cycles.samples = 4
sahne.cycles.use_denoising = False
tercih = bpy.context.preferences.addons['cycles'].preferences
for tip in ('OPTIX', 'CUDA'):
    try:
        tercih.compute_device_type = tip
        tercih.get_devices()
        for c in tercih.devices:
            c.use = c.type == tip
        if any(c.use for c in tercih.devices):
            sahne.cycles.device = 'GPU'
            break
    except TypeError:
        pass


def kure():
    """Birim küre; UV'si eş-dikdörtgen, yönü oyundaki gölgelendiricinin atan/asin eşlemesiyle aynı."""
    n, m = 256, 128
    kose, yuz, uv = [], [], []
    for j in range(m + 1):
        th = math.pi * j / m
        for i in range(n + 1):
            ph = 2 * math.pi * i / n
            kose.append((-math.cos(ph) * math.sin(th), -math.sin(ph) * math.sin(th), math.cos(th)))
            uv.append((i / n, 1 - j / m))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            yuz.append((a, a + n + 1, a + n + 2, a + 1))
    ag = bpy.data.meshes.new('kure')
    ag.from_pydata(kose, [], yuz)
    ag.update()
    katman = ag.uv_layers.new(name='UVMap')
    for p in ag.polygons:
        p.use_smooth = True
        for li, vi in zip(p.loop_indices, p.vertices):
            katman.data[li].uv = uv[vi]
    o = bpy.data.objects.new('kure', ag)
    sahne.collection.objects.link(o)
    return o


KURE = kure()


def pisir(mat, tip, gen, renkli=False, **kw):
    """Malzemeyi küreye pişirir; (yükseklik, genişlik, 4) float32 döner (dosyadaki kodlamasıyla)."""
    KURE.data.materials.clear()
    KURE.data.materials.append(mat)
    im = bpy.data.images.new('p', gen, gen // 2, alpha=False, float_buffer=tip == 'NORMAL')
    im.colorspace_settings.name = 'sRGB' if renkli else 'Non-Color'
    agac = mat.node_tree
    d = agac.nodes.new('ShaderNodeTexImage')
    d.image = im
    for x in agac.nodes:
        x.select = False
    d.select = True
    agac.nodes.active = d
    bpy.ops.object.select_all(action='DESELECT')
    KURE.select_set(True)
    bpy.context.view_layer.objects.active = KURE
    bpy.ops.object.bake(type=tip, margin=0, **kw)
    a = np.empty(gen * (gen // 2) * 4, np.float32)
    im.pixels.foreach_get(a)
    agac.nodes.remove(d)
    bpy.data.images.remove(im)
    return a.reshape(gen // 2, gen, 4)


def maske_pisir(mat, soket, gen):
    """Bir düğüm çıkışını olduğu gibi (EMIT) pişirir."""
    agac = mat.node_tree
    isik = agac.nodes.new('ShaderNodeEmission')
    agac.links.new(soket, isik.inputs[0])
    for x in list(agac.nodes):
        if x.bl_idname == 'ShaderNodeOutputMaterial':
            agac.nodes.remove(x)
    cik = agac.nodes.new('ShaderNodeOutputMaterial')
    cik.is_active_output = True
    agac.links.new(isik.outputs[0], cik.inputs[0])
    return pisir(mat, 'EMIT', gen)


def lav_maskesi(tohum, gen):
    """Kendi düğümlerimiz: bükülmüş çatlak ağı × bölge gürültüsü."""
    mat = bpy.data.materials.new('lav')
    agac = mat.node_tree
    agac.nodes.clear()
    yeni, bag = agac.nodes.new, agac.links.new
    konum = yeni('ShaderNodeTexCoord').outputs['Object']

    def islem(op, a, b):
        n = yeni('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, bpy.types.NodeSocket):
                bag(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[0]

    def gurultu(olcek, ayrinti, w):
        n = yeni('ShaderNodeTexNoise')
        n.noise_dimensions = '4D'
        bag(konum, n.inputs['Vector'])
        n.inputs['W'].default_value = w
        n.inputs['Scale'].default_value = olcek
        n.inputs['Detail'].default_value = ayrinti
        return n

    def yumusak(v, a, b):
        n = yeni('ShaderNodeMapRange')
        n.interpolation_type = 'SMOOTHSTEP'
        bag(v, n.inputs['Value'])
        n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = a, b
        return n.outputs['Result']

    kay = yeni('ShaderNodeVectorMath')
    kay.operation = 'MULTIPLY_ADD'
    bag(gurultu(2.4, 5, tohum * .37).outputs['Color'], kay.inputs[0])
    kay.inputs[1].default_value = (.5, .5, .5)
    bag(konum, kay.inputs[2])
    toplam = None
    for olcek, guc, en in ((6.0, 1.0, .030), (15.0, .55, .022)):
        v = yeni('ShaderNodeTexVoronoi')
        v.feature = 'DISTANCE_TO_EDGE'
        bag(kay.outputs[0], v.inputs['Vector'])
        v.inputs['Scale'].default_value = olcek
        cizgi = islem('MULTIPLY', islem('SUBTRACT', 1.0, yumusak(v.outputs['Distance'], 0.0, en)), guc)
        toplam = cizgi if toplam is None else islem('MAXIMUM', toplam, cizgi)
    bolge = yumusak(gurultu(1.9, 4, tohum * .91 + 7).outputs[0], .44, .66)
    son = islem('MULTIPLY', toplam, bolge)
    isik = yeni('ShaderNodeEmission')
    bag(son, isik.inputs[0])
    cik = yeni('ShaderNodeOutputMaterial')
    bag(isik.outputs[0], cik.inputs[0])
    return pisir(mat, 'EMIT', gen)


def yaz(a, ad, kalite, renkli=False):
    h, w = a.shape[:2]
    a = a.copy()
    a[..., 3] = 1
    a[:3], a[-3:] = a[3], a[-4]                       # kutup satırlarındaki pişirme gürültüsü
    im = bpy.data.images.new(ad, w, h, alpha=False)
    im.colorspace_settings.name = 'sRGB' if renkli else 'Non-Color'
    im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel())
    im.file_format = 'WEBP'
    yol = os.path.join(CIKTI, ad + '.webp')
    im.filepath_raw = yol
    im.save(filepath=yol, quality=kalite)
    bpy.data.images.remove(im)


def koyult(a, k):
    """sRGB kodlu rengi doğrusal uzayda k ile çarpar ve biraz soldurur (bazalt)."""
    c = a[..., :3]
    d = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * k
    gri = d @ np.array([.2126, .7152, .0722], np.float32)
    d = d * .55 + gri[..., None] * .45
    a[..., :3] = np.where(d <= .0031308, d * 12.92, 1.055 * np.maximum(d, 0) ** (1 / 2.4) - .055)
    return a


def uret(k):
    s = sahne.orbit_planets
    s.archetype = k['arketip']                        # ayarlardan önce: eklenti türün varsayılanlarına döner
    for ad, v in k['ayar'].items():
        setattr(s, ad, v)
    s.seed = k['tohum']
    assert all(abs(getattr(s, a) - v) < 1e-5 for a, v in k['ayar'].items()), f"{k['ad']}: ayar tutmadı"
    mat = shaders.moon_material('m', s) if k['ay'] else shaders.surface_material('m', s)
    if k['kabart']:
        for n in mat.node_tree.nodes:
            if n.bl_idname == 'ShaderNodeBump':
                n.inputs['Strength'].default_value = k['kabart']
                n.inputs['Distance'].default_value = .012
    renk = pisir(mat, 'DIFFUSE', k['gen'], True, pass_filter={'COLOR'})
    normal = pisir(mat, 'NORMAL', k['gen'], normal_space='TANGENT')
    puruz = pisir(mat, 'ROUGHNESS', k['gen'])
    normal[..., 2] = puruz[..., 0]
    yaz(koyult(renk, k['parlak']) if k['parlak'] != 1 else renk, k['ad'] + '_renk', 88, True)
    yaz(normal, k['ad'] + '_veri', 92)
    if k['ek'] == 'bulut':
        b = shaders.cloud_material('b', s)
        karisim = next(n for n in b.node_tree.nodes if n.bl_idname == 'ShaderNodeMixShader')
        yaz(maske_pisir(b, karisim.inputs[0].links[0].from_socket, k['gen']), k['ad'] + '_ek', 86)
    elif k['ek'] == 'lav':
        yaz(lav_maskesi(k['tohum'], k['gen']), k['ad'] + '_ek', 86)


def oku(ad):
    im = bpy.data.images.load(os.path.join(CIKTI, ad + '.webp'))
    im.colorspace_settings.name = 'Non-Color'
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], 4)
    bpy.data.images.remove(im)
    return a


def denetle():
    top = 0
    for k in KITAP:
        dosyalar = [k['ad'] + '_renk', k['ad'] + '_veri'] + ([k['ad'] + '_ek'] if k['ek'] else [])
        for d in dosyalar:
            yol = os.path.join(CIKTI, d + '.webp')
            assert os.path.exists(yol), f'{d}: dosya yok'
            top += os.path.getsize(yol)
        r, v = oku(k['ad'] + '_renk'), oku(k['ad'] + '_veri')
        assert r.shape[1] == k['gen'] and v.shape == r.shape, f"{k['ad']}: boyut {r.shape}"
        assert .03 < r[..., :3].max() and r[..., :3].std() > .005, f"{k['ad']}: renk düz"
        ort, sap = v[..., :2].mean(), v[..., :2].std()
        assert .45 < ort < .55, f"{k['ad']}: normal ortalaması {ort:.3f}"
        assert k['arketip'] == 'GAS_GIANT' or sap >= .004, f"{k['ad']}: kabartma düz ({sap:.4f})"
        # Dikiş: ilk ve son sütunun farkı, komşu sütunların olağan farkından belirgin büyük olamaz.
        dikis, komsu = (np.abs(x).mean() * 255 for x in (r[:, 0, :3] - r[:, -1, :3], np.diff(r[..., :3], axis=1)))
        assert dikis < 2 * komsu + 2, f"{k['ad']}: dikiş {dikis:.1f}/255 (olağan {komsu:.1f})"
        if k['ek']:
            e = oku(k['ad'] + '_ek')[..., 0]
            assert .02 < e.mean() < .8 and e.max() > .5, f"{k['ad']}: maske boş ya da dolu ({e.mean():.3f})"
    assert top < 14 * 2 ** 20, f'toplam {top / 2 ** 20:.1f} MB'
    print(f'DENETIM tamam: {len(KITAP)} gezegen, {top / 2 ** 20:.1f} MB')


os.makedirs(CIKTI, exist_ok=True)
for k in KITAP:
    if SECILI and k['ad'] not in SECILI:  # 'denetle': yalnız denetim
        continue
    t = time.time()
    uret(k)
    print('PISTI', k['ad'], round(time.time() - t, 1), 'sn', flush=True)
try:
    denetle()
except AssertionError as h:
    print('DENETIM BASARISIZ:', h)
    sys.exit(1)
