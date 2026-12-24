# Eşyalar: Kredi külçesi, kuşaktaki maden damarı (oyuklu asteroit) ve ondan kopan parça. Yüksek hâlden renk, normal,
# pürüz/metal ve ışık pişer.
#   blender -b -P tools/esya_pisir.py -- [önizleme.png]
# Çıktı: public/assets/model/kredi.glb, kristal.glb, maden.glb. Işık haritaları gri tondur: rengi oyun verir (madenin rengi).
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


# Oyuklu asteroit: maden yalnız kayanın deliklerinin içinde durur, uzayda kendi başına kristal uçmaz.

def pay(a, b, x):
    k = max(0.0, min(1.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)


class Kaya:
    """Yön → yüzey noktası. `oyuk`: (eksen, açı yarıçapı, derinlik); kenarı düzensiz, duvarı dik."""

    def __init__(self, tohum, olcek, kesik, oyuk):
        self.s, self.olcek, self.oyuk = Vector((tohum * 3.7, tohum * 1.3, tohum * 7.1)), olcek, [(Vector(e).normalized(), a, d) for e, a, d in oyuk]
        self.kesik = [(Vector(e).normalized(), u) for e, u in kesik]
        r = random.Random(tohum)
        self.krater = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(0.10, 0.26)) for _ in range(16)]

    def aci(self, u, i):
        e = self.oyuk[i][0]
        a = math.acos(max(-1, min(1, u.dot(e))))
        return a * (1 + 0.42 * noise.noise(u * 3.4 + e * 5) + 0.16 * noise.noise(u * 9 + e * 3))

    def nokta(self, u, ince):
        s, r = self.s, 1.0
        r += 0.26 * noise.noise(u * 1.15 + s) + 0.13 * noise.noise(u * 2.6 + s) + 0.055 * noise.noise(u * 5.5 + s) + 0.03 * abs(noise.noise(u * 11 + s))
        for e, a in self.krater:
            k = math.acos(max(-1, min(1, u.dot(e)))) / a
            if k < 1.35:
                r += a * (0.16 * math.exp(-((k - 1.05) / 0.16) ** 2) - 0.22 * (1 - pay(0.3, 1.0, k)))
        if ince:
            r += 0.014 * noise.noise(u * 23 + s) + 0.008 * noise.noise(u * 47 + s) + 0.004 * noise.noise(u * 95 + s)
        p = u * r
        for e, uz in self.kesik:
            t = p.dot(e) - uz
            if t > 0:
                p -= e * t * 0.9
        ic = 0.0
        for i, (e, a, d) in enumerate(self.oyuk):
            k = self.aci(u, i) / a
            ic = max(ic, 1 - pay(0.62, 1.0, k))
            p *= 1 - d * (1 - pay(0.62, 1.0, k)) + 0.035 * math.exp(-((k - 1.12) / 0.13) ** 2)
        return Vector((p.x * self.olcek[0], p.y * self.olcek[1], p.z * self.olcek[2])), ic

    def yakinlik(self, u):
        """Oyuğa yakınlık: ağzında 1, iki ağız boyu uzakta 0. Damar çizgileri burada görünür."""
        return max((1 - pay(1.0, 2.1, self.aci(u, i) / a) for i, (_, a, _) in enumerate(self.oyuk)), default=0)

    def kur(self, bolum, ince):
        bm = bmesh.new()
        ic, yak = bm.verts.layers.float.new('ic'), bm.verts.layers.float.new('yakin')
        bmesh.ops.create_icosphere(bm, subdivisions=bolum, radius=1)
        for v in bm.verts:
            u = v.co.normalized()
            v[yak] = self.yakinlik(u)
            v.co, v[ic] = self.nokta(u, ince)
        return bm

    def kristaller(self, tohum, sik):
        """Oyuğun dibinden ağzına doğru büyüyen altıgen prizmalar; hiçbiri kayanın dışına taşmaz."""
        r, bm = random.Random(tohum), bmesh.new()
        for i, (e, a, _) in enumerate(self.oyuk):
            yan = e.orthogonal().normalized()
            ust = e.cross(yan)
            n = max(5, round(sik * a * a))
            for j in range(n):
                f, t = j * 2.39996 + r.uniform(-0.4, 0.4), a * 0.72 * math.sqrt((j + 0.4) / n)
                u = (e * math.cos(t) + (yan * math.cos(f) + ust * math.sin(f)) * math.sin(t)).normalized()
                dip, _ = self.nokta(u, False)
                agiz = max(self.nokta((e * math.cos(q) + (yan * math.cos(f) + ust * math.sin(f)) * math.sin(q)).normalized(), False)[0].length for q in (a * 0.98, a * 1.1))
                yon = (u * 0.75 + e * 0.6 + Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))) * 0.30).normalized()
                boy = min(max(0.10, (agiz - dip.length) * r.uniform(0.55, 0.98)), a * 1.15)
                kal = a * r.uniform(0.13, 0.25)
                m = Matrix.Translation(dip - yon * 0.07) @ yon.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(r.random() * 6, 4, 'Z')
                yar = [kal * r.uniform(0.80, 1.16) for _ in range(6)]
                alt, orta = ([bm.verts.new(m @ Vector((math.cos(q * math.tau / 6) * yar[q] * k, math.sin(q * math.tau / 6) * yar[q] * k, z))) for q in range(6)] for z, k in ((0, 0.86), (boy * 0.72 + 0.05, 1.0)))
                uc = bm.verts.new(m @ Vector((kal * r.uniform(-0.4, 0.4), kal * r.uniform(-0.4, 0.4), boy + 0.07)))
                for q in range(6):
                    bm.faces.new((alt[q], alt[(q + 1) % 6], orta[(q + 1) % 6], orta[q]))
                    bm.faces.new((orta[q], orta[(q + 1) % 6], uc))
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

# ---------------------------------------------------------------- oyuklu kayalar

def kaya_pisir(ad, k, tohum, sik, ucgen, doku):
    """Kaya (`govde`, ışığı oyuğun içine vuran yansıma) ve içindeki kristal (`isik`)."""
    global DOKU
    DOKU = doku
    y, a = nesne(f'{ad}_yuksek', k.kur(7, True)), nesne(ad, k.kur(6, False))
    m = a.modifiers.new('az', 'DECIMATE')
    m.ratio = ucgen / len(a.data.polygons)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.modifier_apply(modifier='az')
    for q in (y, a):
        for p in q.data.polygons:
            p.use_smooth = True
    g = Ag(f'{ad}_ag')
    ic, yakin = (g.n('ShaderNodeAttribute', attribute_name=q).outputs['Fac'] for q in ('ic', 'yakin'))
    iri, orta, ince = g.gurultu(2.2), g.gurultu(9, 8), g.gurultu(38, 6)
    catlak = g.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    catlak.inputs['Scale'].default_value = 4.2
    kay = g.n('ShaderNodeVectorMath', operation='ADD')
    g.bagla(g.yer, kay.inputs[0])
    g.bagla(g.gri(g.m('MULTIPLY', orta, 0.35)), kay.inputs[1])
    g.bagla(kay.outputs[0], catlak.inputs['Vector'])
    damar = g.m('MULTIPLY', g.m('SUBTRACT', 1, g.m('MINIMUM', g.m('MULTIPLY', catlak.outputs[0], 34), 1)), g.m('MULTIPLY', yakin, g.m('GREATER_THAN', iri, 0.46)))
    renk = g.karis(iri, (0.050, 0.044, 0.040), (0.165, 0.145, 0.128))
    renk = g.karis(g.m('MULTIPLY', orta, 0.55), renk, (0.235, 0.210, 0.188))
    renk = g.karis(g.m('MULTIPLY', ince, 0.35), renk, (0.035, 0.032, 0.031))
    renk = g.karis(g.m('MULTIPLY', g.kenar, 0.6), renk, (0.33, 0.30, 0.27))
    renk = g.karis(g.m('MULTIPLY', ic, 0.75), renk, (0.020, 0.018, 0.020))   # oyuğun içi koyu: kristal öne çıksın
    renk = g.karis(1.0, renk, g.gri(g.golge), 'MULTIPLY')
    yansima = g.m('MINIMUM', g.m('ADD', g.m('MULTIPLY', damar, 0.85), g.m('MULTIPLY', g.m('POWER', ic, 2), g.m('ADD', 0.10, g.m('MULTIPLY', orta, 0.22)))), 1)
    pisir(y, a, g, 'govde', renk, g.m('ADD', 0.78, g.m('MULTIPLY', ince, 0.2)), 0.0, g.m('SUBTRACT', g.m('ADD', ince, orta), damar), g.gri(yansima), kafes=0.05)
    ky, ka = nesne(f'{ad}_kristal_yuksek', k.kristaller(tohum, sik)), nesne(f'{ad}_kristal', k.kristaller(tohum, sik))
    g = Ag(f'{ad}_kristal_ag')
    dis, lif = g.gurultu(3, 4), g.gurultu(14, 3)
    renk = g.karis(g.m('ADD', g.m('MULTIPLY', dis, 0.6), g.m('MULTIPLY', lif, 0.4)), (0.22, 0.22, 0.24), (0.86, 0.88, 0.92))
    renk = g.karis(g.kenar, renk, (1.0, 1.0, 1.0))
    renk = g.karis(1.0, renk, g.gri(g.golge), 'MULTIPLY')
    isik = g.m('MINIMUM', g.m('ADD', g.m('MULTIPLY', g.m('POWER', dis, 3), 1.4), g.m('ADD', 0.12, g.m('MULTIPLY', g.kenar, 0.45))), 1)
    pisir(ky, ka, g, 'isik', renk, g.m('ADD', 0.12, g.m('MULTIPLY', lif, 0.2)), 0.0, lif, g.gri(isik))
    yaz(ad, [a, ka])
    for q in (a, ka):
        q.data.materials[0].name = f'{ad}_{q.data.materials[0].name}'
    return a, ka


# Kuşaktaki damar: iri asteroit, üstüne ve yanlarına bakan beş oyuk
DAMAR = kaya_pisir('kristal', Kaya(4, (0.88, 1.16, 0.80), [((0.7, -0.6, 0.2), 0.94), ((-0.8, 0.5, 0.1), 0.95)],
                                    [((0.10, -0.25, 1.0), 0.46, 0.40), ((-0.80, -0.35, 0.70), 0.31, 0.34), ((0.75, 0.55, 0.75), 0.33, 0.36), ((0.35, -1.0, 0.25), 0.29, 0.32), ((-0.30, 0.95, 0.55), 0.26, 0.30)]), 11, 62, 3000, 1024)
# Yerdeki parça: o kayadan kopmuş kırık bir köşe, tek oyuk
PARCA = kaya_pisir('maden', Kaya(9, (0.92, 1.10, 0.78), [((0.8, -0.5, 0.35), 0.72), ((-0.9, -0.2, 0.3), 0.74), ((0.2, 0.9, 0.25), 0.78), ((0, 0, -1), 0.60), ((-0.4, -0.8, -0.3), 0.76)],
                                  [((0.05, -0.20, 1.0), 0.62, 0.46)]), 7, 26, 560, 256)

# ---------------------------------------------------------------- önizleme: gemiyle aynı ölçekte, oyunun açısından
if ARG:
    bpy.ops.import_scene.gltf(filepath=os.path.join(KOK, 'demirkor.glb'))
    kok = [o for o in bpy.context.selected_objects if o.parent is None]
    for o in kok:
        o.scale = [s * 72 for s in o.scale]
        o.location = (-70, 0, 0)
    renkler = [(1, 0.70, 0.07), (1, 0.25, 0.05), (1, 0.05, 0.10), (0.80, 0.90, 1), (0.05, 0.26, 1), (0.20, 0.87, 0.74), (0.32, 0.14, 1)]

    def koy(cift, x, yy, olcek, don, renk=None, guc=0.6):
        for o in cift:
            k = o.copy()
            k.scale, k.location, k.rotation_euler = (olcek,) * 3, (x, yy, 0), don
            if renk:
                k.data = o.data.copy()
                mal = k.data.materials[0] = o.data.materials[0].copy()
                bs = next(q for q in mal.node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
                for giris in ('Base Color', 'Emission Color') if mal.name.split('_')[-1].startswith('isik') else ('Emission Color',):
                    l = bs.inputs[giris].links[0]
                    c = mal.node_tree.nodes.new('ShaderNodeMix')
                    c.data_type, c.blend_type = 'RGBA', 'MULTIPLY'
                    c.inputs['Factor'].default_value = 1
                    c.inputs[7].default_value = (*renk, 1)
                    mal.node_tree.links.new(l.from_socket, c.inputs[6])
                    mal.node_tree.links.new(c.outputs[2], bs.inputs[giris])
                bs.inputs['Emission Strength'].default_value = guc
            sahne.collection.objects.link(k)
    for i, (r, guc) in enumerate(((renkler[2], 0.8), (renkler[4], 0.8), (renkler[0], 2.2))):
        koy(DAMAR, 44 + i * 118, 34, 128, (0, 0, i * 2.1), r, guc)
    for i, r in enumerate(renkler):
        koy(PARCA, 0 + i * 36, -62, 22, (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.random() * 6), r)
    for i in range(3):
        koy([KREDI], 258 + i * 22, -62, 12, (rnd.uniform(-0.5, 0.5), rnd.uniform(-0.4, 0.4), rnd.random() * 6))
    for o in (KREDI, *DAMAR, *PARCA):
        o.hide_render = True
    kam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam'))
    kam.data.lens, kam.data.clip_end = 60, 2000
    hedef = Vector((112, -6, 0))
    kam.location = hedef + Vector((0, -330, 400))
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
    sahne.render.resolution_x, sahne.render.resolution_y = 1500, 700
    sahne.render.filepath = os.path.abspath(ARG[0])
    bpy.ops.render.render(write_still=True)
