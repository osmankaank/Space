# Yapılar, yük gemisi, enkaz ve asteroit: ham modeli (Meshy) oyunun ölçüsüne getirir, inceltip pişirir, tek dosyaya yazar.
#
#   blender -b -P tools/yapi_pisir.py -- <ham klasörü> <ad>        public/assets/model/<ad>.glb
#
# Ham dosyalar docs/arsiv/yapi-ham/ içindedir (git dışı); görselleri docs/taslak/yapi/. Boy 1: burundan kuyruğa (kulede yükseklik).

import bpy
import math
import os
import sys
import numpy as np
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemi_pisir as gp
import model_hazirla as mh

PENCERE = [((0.082, 0.16), 0.50, 0.50, (1.0, 0.62, 0.26))]
# motor: ham modelin merkezinden, uzun kenar 1 iken (ileri, sag, yukari).
YAPI = {
    'gobek': dict(ucgen=16000, doku=2048, zirh=0.60),
    'kol': dict(ucgen=8000, doku=1024, zirh=0.60),
    'depo': dict(ucgen=10000, doku=1024, zirh=0.60, voksel=0.005),
    'kule': dict(ucgen=8000, doku=1024, zirh=0.60, dik=True),
    'yukgemisi': dict(ucgen=13000, doku=2048, zirh=0.58, motor=[(-0.49, 0.062, 0.045), (-0.49, -0.062, 0.045), (-0.49, 0.062, -0.045), (-0.49, -0.062, -0.045)]),
    'kruvazor': dict(ucgen=16000, doku=2048, zirh=0.50),
    'asteroit': dict(ucgen=1500, doku=1024, zirh='ham', metal=0.0, puruz=0.92, parlak=1.25, isik=[], cift=True),
    'mayin': dict(ucgen=2800, doku=512, zirh=0.45, isik=[((-0.02, 0.03), 0.6, 0.45, (1.0, 0.10, 0.06))]),
}


def oku(yol, a):
    bpy.ops.import_scene.gltf(filepath=yol)
    bpy.context.view_layer.update()
    o = next(q for q in bpy.data.objects if q.type == 'MESH')
    o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Z') @ o.matrix_world)   # Meshy burnu -X'e koyar -> Blender'da burun -Y
    o.parent = None
    o.matrix_world = Matrix()
    if a.get('cift'):                                                        # altı düz gelen kaya: kendi eşi altına kapanır
        k = mh.kose(o.data)
        dip = float(k[:, 2].min())
        e = o.copy()
        e.data = o.data.copy()
        bpy.context.scene.collection.objects.link(e)
        kay = Matrix.Translation((0, 0, -dip - 0.03))
        o.data.transform(kay)
        e.data.transform(Matrix.Rotation(math.pi, 4, 'Y') @ kay)
        mh.etkin(e, o)
        bpy.ops.object.join()
    k = mh.kose(o.data)
    mn, mx = k.min(0), k.max(0)
    boy = float((mx - mn)[2 if a.get('dik') else 1])
    from mathutils import Vector
    o.data.transform(Matrix.Scale(1 / boy, 4) @ Matrix.Translation(Vector((-(mn + mx) / 2).tolist())))
    o.name = 'ham'
    return o


def pisir(kok, ad):
    a = YAPI[ad]
    ham = oku(os.path.join(kok, f'{ad}.glb'), a)
    gp.renk_yalniz(ham, a['zirh'])
    kaba = ham
    if a.get('voksel'):                                                      # binlerce kopuk parça: önce tek kabuk olur, renk yine hamdan pişer
        kaba = ham.copy()
        kaba.data = ham.data.copy()
        bpy.context.scene.collection.objects.link(kaba)
        kaba.data.remesh_voxel_size = a['voksel']
        mh.etkin(kaba)
        bpy.ops.object.voxel_remesh()
    o = mh.incelt(kaba, a['ucgen'])
    if kaba is not ham:
        bpy.data.objects.remove(kaba)
    mh.dokula(ham, o, dict(metal=a.get('metal', 0.5), puruz=a.get('puruz', 0.5), parlak=a.get('parlak', 0.9), isik=a.get('isik', PENCERE)), a['doku'])
    mh.yaz(ad, [o], {'motor': [(s, y, i) for i, s, y in a.get('motor', [])], 'namlu': []})


if __name__ == '__main__':
    kok, ad = sys.argv[sys.argv.index('--') + 1:][:2]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pisir(kok, ad)
