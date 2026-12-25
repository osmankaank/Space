# Oyuncu gemisi: beş ham parçayı (Meshy) ölçüsüne getirir, onaylı çizimdeki yerine oturtur, inceltip pişirir, tek dosyaya yazar.
#
#   blender -b -P tools/gemi_pisir.py -- <ham klasörü> dizilim <önizleme.png>    hızlı bakış, pişirmeden
#   blender -b -P tools/gemi_pisir.py -- <ham klasörü> pisir <parça>             public/assets/model/gemi_<parça>.glb
#
# Ham dosyalar docs/arsiv/gemi-ham/ içindedir (git dışı, 270 MB); görselleri docs/taslak/gemi-parca/.
# Ölçü birimi çizimin pikselidir (docs/taslak/gemi-2.png, soldaki gemi): `ileri` kuyruk ucundan buruna, `sag` eksenden sancağa.
# Boy 1 = bütün gemi, dönme noktası çekirdeğin ortası: beş dosya üst üste konunca gemi olur. Sol kanat, sağın aynası (oyunda).

import bpy
import math
import os
import sys
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import model_hazirla as mh

BOY = 891.0       # çizimde topun namlusundan motor ağzına
MERKEZ = 400.0    # dönme noktası: çekirdeğin ortası; gemi büyüse de çekirdek yerinden oynamaz

# aci: ham modelin +X'i ile sancak yönü arasındaki açı (derece). olcek: ham birim başına çizim pikseli. yer: (ileri, sag, yukari).
# motor / namlu: ham modelin kendi ekseninde.
HAM_BOY = 1.902   # Meshy'nin çıktısı hep bu boyda
GORUNUS = dict(metal=0.5, puruz=0.5, parlak=0.9, isik=[((0.082, 0.16), 0.50, 0.50, (1.0, 0.52, 0.12))])
ZIRH = 0.66       # zırh plakalarının ortanca parlaklığı (göze göre): beş parça da çizimin çeliğine çekilir
PARCA = {
    'cekirdek': dict(aci=90, olcek=149, yer=(420, 0, 0), ucgen=8000, doku=1024, motor=[(-0.95, 0, 0)], namlu=[(-0.40, 0.05, 0.27), (-0.40, -0.05, 0.27)]),
    'govde': dict(aci=-90, olcek=200, yer=(187, 0, 0), ucgen=20000, doku=2048,
        motor=[(0.70, 0.41, -0.08), (0.93, 0.17, -0.08), (0.93, -0.17, -0.08), (0.70, -0.41, -0.08)], namlu=[(0.05, 0.50, 0.24), (0.05, -0.50, 0.24)]),
    # Öbür iki hanedanın gövdesi: aynı yere oturur, aynı yerden kenetlenir
    'govde_ayaz': dict(ham='zemheri', zirh=0.80, aci=-90, olcek=200, yer=(187, 0, 0), ucgen=20000, doku=2048,
        motor=[(0.70, 0.41, -0.08), (0.93, 0.19, -0.08), (0.93, -0.19, -0.08), (0.70, -0.41, -0.08)], namlu=[(0.05, 0.50, 0.24), (0.05, -0.50, 0.24)]),
    'govde_surgun': dict(ham='surgun', zirh=None, aci=-90, olcek=200, yer=(187, 0, 0), ucgen=20000, doku=2048,
        motor=[(0.70, 0.41, -0.08), (0.93, 0.19, -0.08), (0.93, -0.19, -0.08), (0.70, -0.41, -0.08)], namlu=[(0.05, 0.50, 0.24), (0.05, -0.50, 0.24)]),
    'kanat': dict(aci=-48, olcek=222, yer=(324, 166, -8), ucgen=11000, doku=1024, motor=[], namlu=[(-0.25, 0.0, 0.16)]),
    'bicak': dict(aci=72, olcek=249, yer=(604, -88, 6), ucgen=7000, doku=1024, motor=[], namlu=[(-0.35, -0.10, 0.17)]),
    'top': dict(aci=90, olcek=240, yer=(650, 100, 6), ucgen=10000, doku=1024, motor=[], namlu=[(0.95, 0.09, 0.0)]),
}


def oku(kok, ad):
    onceki = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(kok, f"{PARCA[ad].get('ham', ad)}.glb"))
    bpy.context.view_layer.update()                       # dosyadaki dönüş ancak güncelleyince matrix_world'e geçer
    yeni = [o for o in bpy.data.objects if o not in onceki]
    o = next(q for q in yeni if q.type == 'MESH')
    o.data.transform(Matrix.Rotation(math.pi, 4, 'Z') @ o.matrix_world)   # Meshy çapraz görselin ucunu -X'e koyar; burada uç +X
    o.parent = None
    o.matrix_world = Matrix()
    o.name = f'{ad}_ham'
    for q in yeni:
        if q is not o:
            bpy.data.objects.remove(q)
    if ad.startswith('govde'):
        kes(o)
    return o


def kes(o):
    """Gövdenin önündeki kara bağlantı levhası: çekirdek oraya girer, levha görünmez olur."""
    import bmesh
    b = bmesh.new()
    b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.x < -0.835 or (v.co.x < -0.66 and v.co.z < -0.06)], context='VERTS')
    b.to_mesh(o.data)
    b.free()


def dizilim_matrisi(a, sol=False):
    """Ham eksen -> Blender'da gemi: burun -Y, üst +Z, sancak -X; boy 1."""
    t, s = math.radians(a['aci']), a['olcek'] / BOY
    ileri, sag, yuk = a['yer']
    # sag = x cos - y sin, ileri = x sin + y cos
    d = Matrix(((-math.cos(t) * s, math.sin(t) * s, 0, -sag / BOY), (-math.sin(t) * s, -math.cos(t) * s, 0, -(ileri - MERKEZ) / BOY), (0, 0, s, yuk / BOY), (0, 0, 0, 1)))
    return Matrix.Scale(-1, 4, (1, 0, 0)) @ d if sol else d


def sahne_kur():
    sc = bpy.context.scene
    adlar = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in adlar else 'BLENDER_EEVEE_NEXT'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.055, 0.065, 1)
    for r, e in (((0.75, 0.25, 0.9), 4.5), ((-0.8, 0.5, 2.6), 1.6), ((0.1, -0.9, 0.2), 1.2)):
        l = bpy.data.lights.new('g', 'SUN')
        l.energy = e
        o = bpy.data.objects.new('g', l)
        o.rotation_euler = r
        sc.collection.objects.link(o)
    sc.view_settings.view_transform = 'Standard'


def cek(yol, yon, yukari, boy, merkez=(0, 0, 0), gen=1400, yuk=1000):
    sc = bpy.context.scene
    c = bpy.data.cameras.new('k')
    c.type = 'ORTHO'
    c.ortho_scale = boy
    k = bpy.data.objects.new('k', c)
    sc.collection.objects.link(k)
    d = Vector(yon).normalized()
    x = Vector(yukari).cross(d).normalized()
    y = d.cross(x)
    k.matrix_world = Matrix((x, y, d)).transposed().to_4x4()
    k.location = Vector(merkez) + d * 4
    sc.camera = k
    sc.render.resolution_x, sc.render.resolution_y = gen, yuk
    sc.render.filepath = yol
    bpy.ops.render.render(write_still=True)


def yerlestir(nesneler):
    """Her parçayı yerine koyar; sol kanat sağın aynasıdır."""
    for ad, o in nesneler.items():
        o.matrix_world = dizilim_matrisi(PARCA[ad])
    sol = nesneler['kanat'].copy()
    bpy.context.scene.collection.objects.link(sol)
    sol.matrix_world = dizilim_matrisi(PARCA['kanat'], True)
    return sol


def boya(im, zirh=ZIRH):
    """Ham renk: plakalar çizimin soğuk çeliğine, turuncu boya daha doygun hâle; beş parça aynı tonda buluşur."""
    p = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(p)
    c = p.reshape(-1, 4)[:, :3]
    mx, mn = c.max(1), c.min(1)
    doy = (mx - mn) / np.maximum(mx, 1e-4)
    plaka = mx[(doy < 0.25) & (mx > 0.35)]
    k = zirh / float(np.median(plaka)) if zirh else 1.0
    ton = (c[:, 1] - c[:, 2]) / np.maximum(mx - mn, 1e-4)
    turuncu = (np.clip((doy - 0.38) / 0.17, 0, 1) * (c[:, 0] >= mx) * (ton < 0.62))[:, None]
    lum = c.mean(1, keepdims=True)
    canli = np.clip(lum + (c - lum) * 1.45, 0, 1) * 1.12
    celik = (lum + (c - lum) * 0.6) * k * np.array([0.955, 1.0, 1.06], np.float32)
    p.reshape(-1, 4)[:, :3] = np.clip(canli * turuncu + celik * (1 - turuncu), 0, 1)
    im.pixels.foreach_set(p)
    im.update()
    print(f'  plaka ortancası {np.median(plaka):.2f}, kat {k:.2f}, turuncu payı %{turuncu.mean() * 100:.1f}')


def renk_yalniz(ham, zirh):
    """Malzemede yalnız renk dokusu kalır (dokula onu okur); tonu ortak çeliğe çekilir."""
    nt = ham.data.materials[0].node_tree
    renk = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].links[0].from_node
    while renk.type != 'TEX_IMAGE':                       # araya giren çarpma düğümü
        renk = next(l.from_node for i in renk.inputs for l in i.links)
    for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE' and n != renk]:
        nt.nodes.remove(n)
    if zirh != 'ham':
        boya(renk.image, zirh)


def pisir(kok, ad):
    a = PARCA[ad]
    ham = oku(kok, ad)
    ham.data.transform(Matrix.Scale(1 / HAM_BOY, 4))      # pişirme payları boy 1'e göre
    renk_yalniz(ham, a.get('zirh', ZIRH))
    o = mh.incelt(ham, a['ucgen'])
    mh.dokula(ham, o, GORUNUS, a['doku'])
    d = dizilim_matrisi(a)
    o.data.transform(d @ Matrix.Scale(HAM_BOY, 4))
    # yaz() soketi (yan, yukarı, ileri) ister; ham noktadan oraya çevrilir
    nokta = lambda p: (lambda v: (v.x, v.z, -v.y))(d @ Vector(p))
    mh.yaz(f'gemi_{ad}', [o], {k: [nokta(p) for p in a[k]] for k in ('motor', 'namlu')})


if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]
    kok, is_ = arg[0], arg[1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if is_ == 'pisir':
        pisir(kok, arg[2])
    if is_ == 'dizilim':
        sahne_kur()
        secili = arg[3] if len(arg) > 3 else 'govde'
        yerlestir({ad: oku(kok, ad) for ad in PARCA if not ad.startswith('govde') or ad == secili})
        kokad = arg[2].rsplit('.', 1)[0]
        # Çizimin bakışı: burun sağ üstte; tam üstten; oyunun kamerası
        cek(f'{kokad}_cizim.png', (0.28, 0.28, 1), (0.71, -0.71, 0), 1.25, (0, -0.02, 0))
        cek(f'{kokad}_ust.png', (0, 0, 1), (0, -1, 0), 1.45, (0, -0.03, 0))
        cek(f'{kokad}_oyun.png', (0, 0.95, 1), (0, -1, 1), 1.45, (0, -0.03, 0))
