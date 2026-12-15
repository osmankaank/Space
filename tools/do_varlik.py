"""DarkOrbit varlıklarını oyunun okuyabileceği biçime çevirir.

    python tools/do_varlik.py                     # oyunun kullandığı her şey (listeler aşağıda)
    python tools/do_varlik.py gemi goliath        # tek model -> public/assets/do/gemi/goliath.glb
    python tools/do_varlik.py doku planet114_atf  # tek ATF   -> public/assets/do/doku/planet114_atf.png

Kaynak: "Darkorbit Files" (Bigpoint'in varlıkları — yalnızca yerel kullanım,
public/assets/do/ .gitignore'da). Gereken: pip install imagecodecs pillow numpy

Formatlar (DarkOrbit'in Flash/Stage3D istemcisi):
  .awd  Away3D 2.1 — zlib gövde, bloklar: 1 geometri, 23 örnek, 81 malzeme.
        Ana gövde + adı malzemede duran işaretler (null~laserpoint_*, null~engine_*).
  .atf  Adobe Texture Format v2 — DXT, ama ikiye bölünmüş: piksel indeksleri
        LZMA, blok uç renkleri JPEG-XR görüntüsü (üst yarı renk0, alt yarı renk1).
  .swf  2D sprite'lar — DefineBitsLossless2 (ARGB, önçarpımlı).
"""
import io, json, lzma, os, re, shutil, struct, sys, zlib

import imagecodecs
import numpy as np
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DO = os.path.join(KOK, 'Darkorbit Files', 'darkorbit-cms-master', 'darkorbit-cms-master', 'spacemap')
CIKTI = os.path.join(KOK, 'public', 'assets', 'do')

# Oyunun kullandığı varlıklar. Yeni bir şey gerekince buraya ekle, betiği
# çalıştır. Oyun her birinin yokluğunda kendi prosedürel görseline düşer —
# public/assets/do/ .gitignore'da, temiz bir klonda bu klasör yoktur.
GEMILER = [
    # 5 Oyuncu Gemisi (Saka, Gölge, Kündekâr, Burç, Kervansaray)
    'goliath', 'spearhead', 'cyborg', 'citadel', 'aegis-veteran',
    # 4 Dikey Halka (Kervan, Sessiz, Derinlik, Aşırı)
    'jumpgate-regular', 'galaxygate-alfa', 'galaxygate-beta', 'galaxygate-gamma',
    # Han İstasyonu, Objektifler, Enkazlar, Dronlar, Madenler, Mayınlar
    'building-tradeport',
    'asset-mmo-miningstation-a',
    'asset-vru-pyramid-a',
    'demaner-freighter',
    'destroyed-module', 'eic-scrap', 'mmo-scrap', 'zone_scrap_pirates1',
    'galaxygate-hades',
    'corsair', 'hooligan',
    'asset-eic-satellite1',
    'low-relay', 'ore-palladium',
    'drone-iris-6',
    'ore-prometium', 'ore-endurium',
    'asset-mmo-asteroid', 'asset-mmo-asteroid-b',
    'i-oil', 'stickybomb',
    # NPC Aileleri, Elitler & Bosslar
    'streuner', 'lordakia', 'mordon', 'saimon', 'sibelon', 'battleray', 'cubikon',
]
# Gezegen türü → DarkOrbit'in boyanmış gezegenleri (graphics/backgrounds/planets).
# Işık görsele gömülü; yönü dönüştürmede ölçülür, oyun aydınlık yüzü yıldıza çevirir.
GEZEGENLER = {
    'kayalik': [118, 197, 194],
    'corak': [198, 188, 130],
    'volkanik': [114, 193, 3, 13],
    'buzul': [23, 134],
    'okyanus': [117, 187],
    'gaz': [185, 189, 123, 195, 186],
    'gaz_halkali': [135, 20],
}
# Küçük gezegen görselleri (128-512 px) gökte 5-12× büyüyüp bulanıklaşıyordu
# (oyuncu isteği): yalnızca bu boydan büyükler alınır. Türü boş kalan gezegen
# oyunda prosedürel yüzeye düşer.
GEZEGEN_MIN_PX = 1024
# Yıldız türü → DarkOrbit harita arka planı (nebula).
ARKAPLANLAR = {
    'sari': 14, 'turuncu': 13, 'kizil_dev': 12, 'beyaz': 10,
    'mavi': 11, 'notron': 17, 'karadelik': '16_01',
}
EFEKTLER = ['impact_shield', 'impact_hull_laser', 'explosion_atlas', 'spark']
# laser0 kırmızı, 1 mavi, 2 yeşil, 3 beyaz-altın, 4 SAB halkası, 5 RSB turuncu,
# 6 turuncu plazma; rocket1 roket.
SPRITELAR = [f'graphics/lasers/laser{i}' for i in range(7)] + ['graphics/rockets/rocket1']


# ---------------------------------------------------------------- ATF

def _unlzma(x: bytes) -> bytes:
    # Ham LZMA1, boy alanı yok: akış bazen sonda bir bayt fazla verir, çağıran kırpar.
    p = x[0]
    lc, lp, pb = p % 9, (p // 9) % 5, p // 45
    return lzma.LZMADecompressor(format=lzma.FORMAT_RAW, filters=[{
        'id': lzma.FILTER_LZMA1, 'lc': lc, 'lp': lp, 'pb': pb,
        'dict_size': struct.unpack('<I', x[1:5])[0]}]).decompress(x[5:])


def _dxt_renk(idx: np.ndarray, uc: np.ndarray, w: int, h: int) -> np.ndarray:
    bh = h // 4
    c0, c1 = uc[:bh], uc[bh:]
    pal = np.stack([c0, c1, (2 * c0 + c1) / 3, (c0 + 2 * c1) / 3], axis=2)
    out = np.zeros((h, w, 3), np.float32)
    for py in range(4):
        row = idx[:, :, py].astype(np.uint32)
        for px in range(4):
            k = (row >> (2 * px)) & 3
            out[py::4, px::4] = np.take_along_axis(pal, k[:, :, None, None].repeat(3, 3), 2)[:, :, 0]
    return out


def _dxt_alfa(idx: np.ndarray, uc: np.ndarray, w: int, h: int) -> np.ndarray:
    bh = h // 4
    a0, a1 = uc[:bh], uc[bh:]
    p8 = np.stack([a0, a1] + [((7 - i) * a0 + i * a1) / 7 for i in range(1, 7)], axis=2)
    p6 = np.stack([a0, a1] + [((5 - i) * a0 + i * a1) / 5 for i in range(1, 5)]
                  + [np.zeros_like(a0), np.full_like(a0, 255)], axis=2)
    pal = np.where((a0 > a1)[:, :, None], p8, p6)
    bits = np.zeros(idx.shape[:2], np.uint64)
    for i in range(6):
        bits |= idx[:, :, i].astype(np.uint64) << np.uint64(8 * i)
    out = np.zeros((h, w), np.float32)
    for py in range(4):
        for px in range(4):
            k = ((bits >> np.uint64(3 * (py * 4 + px))) & np.uint64(7)).astype(np.int64)
            out[py::4, px::4] = np.take_along_axis(pal, k[:, :, None], 2)[:, :, 0]
    return out


def atf(yol: str) -> Image.Image:
    """ATF v2'nin ilk (en büyük) mip seviyesi."""
    d = open(yol, 'rb').read()
    assert d[:3] == b'ATF', yol
    o = 12 if d[6] == 0xFF else 6
    fmt = d[o] & 0x7F
    w, h = 1 << d[o + 1], 1 << d[o + 2]
    o += 4

    def blok():
        nonlocal o
        n = struct.unpack('>I', d[o:o + 4])[0]
        x = d[o + 4:o + 4 + n]
        o += 4 + n
        return x

    bw, bh = w // 4, h // 4
    if fmt in (0, 1):                     # ham RGB / RGBA (JPEG-XR)
        return Image.fromarray(imagecodecs.jpegxr_decode(blok()))
    if fmt == 2:                          # DXT1
        idx = np.frombuffer(_unlzma(blok())[:bh * bw * 4], np.uint8).reshape(bh, bw, 4)
        rgb = _dxt_renk(idx, imagecodecs.jpegxr_decode(blok()).astype(np.float32), w, h)
        return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    if fmt == 4:                          # DXT5: önce alfa, sonra renk
        aidx = np.frombuffer(_unlzma(blok())[:bh * bw * 6], np.uint8).reshape(bh, bw, 6)
        a = _dxt_alfa(aidx, imagecodecs.jpegxr_decode(blok()).astype(np.float32), w, h)
        idx = np.frombuffer(_unlzma(blok())[:bh * bw * 4], np.uint8).reshape(bh, bw, 4)
        rgb = _dxt_renk(idx, imagecodecs.jpegxr_decode(blok()).astype(np.float32), w, h)
        return Image.fromarray(np.clip(np.dstack([rgb, a]), 0, 255).astype(np.uint8))
    raise ValueError(f'{yol}: ATF biçimi {fmt} desteklenmiyor')


# ---------------------------------------------------------------- SWF

def swf_bitmap(yol: str) -> Image.Image:
    """SWF'teki ilk bitmap (lazer, efekt sprite'ları): ARGB ya da JPEG+alfa."""
    d = open(yol, 'rb').read()
    if d[:3] == b'CWS':
        d = d[:8] + zlib.decompress(d[8:])
    o = 8 + (5 + 4 * (d[8] >> 3) + 7) // 8 + 4
    while o < len(d):
        th = struct.unpack('<H', d[o:o + 2])[0]; o += 2
        kod, n = th >> 6, th & 0x3F
        if n == 0x3F:
            n = struct.unpack('<I', d[o:o + 4])[0]; o += 4
        if kod == 36:
            _, fmt, w, h = struct.unpack('<HBHH', d[o:o + 7])
            assert fmt == 5, f'{yol}: bitmap biçimi {fmt}'
            argb = np.frombuffer(zlib.decompress(d[o + 7:o + n]), np.uint8).reshape(h, w, 4).astype(np.float32)
            a = argb[:, :, 0:1]
            rgb = np.where(a > 0, argb[:, :, 1:] * 255 / np.maximum(a, 1), 0)   # önçarpımı geri al
            return Image.fromarray(np.clip(np.dstack([rgb, a]), 0, 255).astype(np.uint8))
        if kod == 35:                     # DefineBitsJPEG3: JPEG + zlib alfa
            alfa_ofs = struct.unpack('<I', d[o + 2:o + 6])[0]
            img = Image.open(io.BytesIO(d[o + 6:o + 6 + alfa_ofs])).convert('RGB')
            a = np.frombuffer(zlib.decompress(d[o + 6 + alfa_ofs:o + n]), np.uint8).reshape(img.height, img.width)
            return Image.fromarray(np.dstack([np.asarray(img), a]))
        o += n
    raise ValueError(f'{yol}: bitmap yok')


# ---------------------------------------------------------------- AWD → GLB

def _awd_bloklar(yol: str) -> dict:
    d = open(yol, 'rb').read()
    govde = zlib.decompress(d[12:]) if d[7] == 1 else d[12:]
    out, o = {}, 0
    while o < len(govde):
        bid, _, tip, _, n = struct.unpack('<IBBBI', govde[o:o + 11]); o += 11
        out[bid] = (tip, govde[o:o + n]); o += n
    return out


def _metin(b: bytes, o: int):
    n = struct.unpack('<H', b[o:o + 2])[0]
    return b[o + 2:o + 2 + n].decode('utf8', 'replace'), o + 2 + n


_TIP = {1: 'b', 2: 'h', 3: 'i', 4: 'B', 5: 'H', 6: 'I', 7: 'f', 8: 'd'}


def _geometri(b: bytes):
    """İlk alt geometrinin köşe, üçgen ve UV akışları."""
    _, o = _metin(b, 0)
    o += 2
    o += 4 + struct.unpack('<I', b[o:o + 4])[0]
    son = o + 4 + struct.unpack('<I', b[o:o + 4])[0]
    o += 4
    o += 4 + struct.unpack('<I', b[o:o + 4])[0]
    akis = {}
    while o < son:
        tur, dt, n = struct.unpack('<BBI', b[o:o + 6]); o += 6
        akis[tur] = np.frombuffer(b[o:o + n], '<' + _TIP[dt]); o += n
    return akis


def _normaller(v: np.ndarray, t: np.ndarray) -> np.ndarray:
    n = np.zeros_like(v)
    y = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for i in range(3):
        np.add.at(n, t[:, i], y)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _doku_koku(*adlar: str):
    """Doku adı her zaman model adı değil: önce gövdenin malzeme adı, sonra
    '-'/'_' biçimleri ve sondaki ek/rakam atılarak kısaltılmışları denenir
    (asset_vru_pyramid_a → asset-vru-pyramid, zone_scrap_pirates1 → zone_scrap_pirates)."""
    for k in adlar:
        for x in (k, k.replace('_', '-')):
            while x:
                if os.path.exists(os.path.join(DO, '3d', 'textures', f'{x}_diffuse_512.atf')):
                    return x
                y = x.rstrip('0123456789')
                x = y if y != x else (re.sub(r'[-_][^-_]*$', '', x) if re.search(r'[-_]', x) else '')
    return None


def gemi(ad: str) -> bytes:
    """AWD modeli + adıyla eşleşen _diffuse/_glow/_normal dokuları → GLB.

    Away3D sol elli: X aynalanır (burun +Z'de kalır), üçgen yönü çevrilir.
    İşaretler (laserpoint_*, engine_*) boş düğüm olarak gelir — oyun lazeri
    namludan, alevi motordan çıkarır.
    """
    bloklar = _awd_bloklar(os.path.join(DO, '3d', 'meshes', ad + '.awd'))
    ornekler = []
    for tip, b in bloklar.values():
        if tip != 23:
            continue
        m = np.array(struct.unpack('<12f', b[4:52]), np.float32)
        _, o = _metin(b, 52)
        geo = struct.unpack('<I', b[o:o + 4])[0]; o += 4
        nm = struct.unpack('<H', b[o:o + 2])[0]; o += 2
        mats = struct.unpack(f'<{nm}I', b[o:o + 4 * nm])
        madi = next((_metin(bloklar[x][1], 0)[0] for x in mats if x in bloklar), '')
        akis = _geometri(bloklar[geo][1])
        # Örneğin kendi dönüşümü (satırlar taban vektörleri, son üçü öteleme).
        v = akis[1].reshape(-1, 3).astype(np.float32) @ m[:9].reshape(3, 3) + m[9:]
        ornekler.append((madi, v * np.array([-1, 1, 1], np.float32), akis))

    # Gövde en çok köşeli örnek; geri kalan "null~" adlılar işaret noktası.
    ornekler.sort(key=lambda x: -len(x[1]))
    govde_adi, v, akis = ornekler[0]
    kok = _doku_koku(govde_adi.removeprefix('null~'), ad)
    isaretler = [(madi[5:], vv.mean(0)) for madi, vv, _ in ornekler[1:] if madi.startswith('null~')]
    t = akis[2].reshape(-1, 3)[:, [0, 2, 1]].astype(np.uint32)
    uv = akis.get(3, np.zeros(len(v) * 2, np.float32)).reshape(-1, 2).astype(np.float32)
    n = _normaller(v, t).astype(np.float32)
    idx = t.astype(np.uint16 if len(v) < 65536 else np.uint32)

    buf = bytearray()
    views, accs = [], []

    def ekle(veri: bytes, hedef=None):
        while len(buf) % 4:
            buf.append(0)
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(veri), **({'target': hedef} if hedef else {})})
        buf.extend(veri)
        return len(views) - 1

    def erisim(arr, tur, bilesen, minmax=False):
        a = {'bufferView': ekle(arr.tobytes(), 34963 if tur == 'SCALAR' else 34962),
             'componentType': bilesen, 'count': len(arr), 'type': tur}
        if minmax:
            a['min'], a['max'] = arr.min(0).tolist(), arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    attr = {'POSITION': erisim(v, 'VEC3', 5126, True), 'NORMAL': erisim(n, 'VEC3', 5126),
            'TEXCOORD_0': erisim(uv, 'VEC2', 5126)}
    ind = erisim(idx.reshape(-1), 'SCALAR', 5123 if idx.dtype == np.uint16 else 5125)

    images, textures = [], []
    malzeme = {'name': ad, 'pbrMetallicRoughness': {'metallicFactor': 0.35, 'roughnessFactor': 0.5}}
    for tur, alan in (('diffuse', 'baseColorTexture'), ('glow', 'emissiveTexture'), ('normal', 'normalTexture')):
        yol = os.path.join(DO, '3d', 'textures', f'{kok}_{tur}_512.atf')
        if not kok or not os.path.exists(yol):
            continue
        img = atf(yol).convert('RGB')
        alfa = os.path.join(DO, '3d', 'textures', f'{kok}_alpha_512.atf')
        png = tur == 'glow'
        if tur == 'diffuse' and os.path.exists(alfa):
            # İstasyon kafesleri, enkaz delikleri: ayrı maske dokusu → kesme alfası.
            img.putalpha(atf(alfa).convert('L').resize(img.size))
            malzeme['alphaMode'], malzeme['alphaCutoff'], malzeme['doubleSided'] = 'MASK', 0.5, True
            png = True
        b = io.BytesIO()
        img.save(b, 'PNG') if png else img.save(b, 'JPEG', quality=90)
        images.append({'bufferView': ekle(b.getvalue()), 'mimeType': 'image/png' if png else 'image/jpeg'})
        textures.append({'source': len(images) - 1})
        ref = {'index': len(textures) - 1}
        if alan == 'baseColorTexture':
            malzeme['pbrMetallicRoughness'][alan] = ref
        else:
            malzeme[alan] = ref
            if alan == 'emissiveTexture':
                malzeme['emissiveFactor'] = [1, 1, 1]

    nodes = [{'name': ad, 'mesh': 0}] + [{'name': i, 'translation': p.tolist()} for i, p in isaretler]
    gltf = {
        'asset': {'version': '2.0', 'generator': 'do_varlik.py'},
        'scene': 0, 'scenes': [{'nodes': [len(nodes)]}],
        'nodes': nodes + [{'name': 'kok', 'children': list(range(len(nodes)))}],
        'meshes': [{'primitives': [{'attributes': attr, 'indices': ind, 'material': 0}]}],
        'materials': [malzeme], 'accessors': accs, 'bufferViews': views,
        'buffers': [{'byteLength': len(buf)}],
        **({'images': images, 'textures': textures, 'samplers': [{}]} if images else {}),
    }
    for tx in textures:
        tx['sampler'] = 0
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    buf += b'\0' * (-len(buf) % 4)
    return (struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf))
            + struct.pack('<II', len(js), 0x4E4F534A) + js
            + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))


# ---------------------------------------------------------------- komut satırı

def _isik_acisi(img: Image.Image) -> float:
    """Gömülü ışığın yönü (rad, ekran: +x sağ, +y aşağı): parlaklık ağırlık
    merkezinin görüntü merkezinden sapması. Oyun bu açıyı yıldıza çevirir."""
    a = np.asarray(img.convert('RGBA').resize((64, 64)), np.float32)
    parlak = a[:, :, :3].mean(2) * (a[:, :, 3] / 255)
    y, x = np.mgrid[0:64, 0:64]
    top = max(parlak.sum(), 1e-6)
    return float(np.arctan2((parlak * y).sum() / top - 31.5, (parlak * x).sum() / top - 31.5))


def _kaydet(img: Image.Image, *yol: str) -> str:
    hedef = os.path.join(CIKTI, *yol)
    os.makedirs(os.path.dirname(hedef), exist_ok=True)
    if hedef.endswith('.webp'):
        img.save(hedef, 'WEBP', quality=88)
    else:
        img.save(hedef)
    return hedef


def hepsi() -> None:
    for ad in GEMILER:
        yol = os.path.join(CIKTI, 'gemi', ad + '.glb')
        os.makedirs(os.path.dirname(yol), exist_ok=True)
        open(yol, 'wb').write(gemi(ad))
        print(f'{os.path.getsize(yol) // 1024:6d} KB  gemi/{ad}')

    manifest = {}
    for tur, liste in GEZEGENLER.items():
        manifest[tur] = []
        for n in liste:
            img = atf(os.path.join(DO, 'graphics', 'backgrounds', 'planets', f'planet{n}_atf.atf'))
            if img.width < GEZEGEN_MIN_PX:
                continue
            _kaydet(img, 'gezegen', f'planet{n}.webp')
            # Disk görselin ne kadarı (hale hariç): oyun sprite'ı bu oranla büyütür.
            dolu = (np.asarray(img.convert('RGBA'))[:, :, 3] > 200).sum()
            disk = float(np.sqrt(dolu / np.pi) / (img.width / 2))
            manifest[tur].append({'ad': f'planet{n}', 'aci': round(_isik_acisi(img), 3), 'disk': round(disk, 3)})
    open(os.path.join(CIKTI, 'gezegen', 'gezegen.json'), 'w').write(json.dumps(manifest, indent=1))
    print(f'  {sum(map(len, manifest.values()))} gezegen + gezegen.json')

    for yildiz, n in ARKAPLANLAR.items():
        img = atf(os.path.join(DO, 'graphics', 'backgrounds', 'basic', f'background{n}_atf.atf')).convert('RGB')
        satir = np.where(np.asarray(img).mean((1, 2)) > 2)[0]
        _kaydet(img.crop((0, 0, img.width, int(satir.max()) + 1)), 'arkaplan', f'{yildiz}.webp')
    print(f'  {len(ARKAPLANLAR)} arka plan')

    for ad in EFEKTLER:
        _kaydet(atf(os.path.join(DO, '3d', 'fx', ad + '.atf')), 'efekt', ad + '.png')
    for ad in SPRITELAR:
        _kaydet(swf_bitmap(os.path.join(DO, ad + '.swf')), 'sprite', os.path.basename(ad) + '.png')
    # Mor lazer DarkOrbit'te yok (x3 oyuncu isteği): yeşil lazerin tonu kaydırılır.
    yesil = Image.open(os.path.join(CIKTI, 'sprite', 'laser2.png')).convert('RGBA')
    h, s_, v = yesil.convert('RGB').convert('HSV').split()
    h = h.point(lambda x: (x + 118) % 256)
    mor = Image.merge('HSV', (h, s_, v)).convert('RGB')
    mor.putalpha(yesil.getchannel('A'))
    _kaydet(mor, 'sprite', 'laser_mor.png')
    print(f'  {len(EFEKTLER)} efekt, {len(SPRITELAR) + 1} sprite')

    # Rütbe ikonları: Derinlik kademesi DarkOrbit rütbesiyle gösterilir (hangar).
    rutbe = os.path.join(os.path.dirname(DO), 'do_img', 'global', 'ranks')
    os.makedirs(os.path.join(CIKTI, 'rutbe'), exist_ok=True)
    for f in os.listdir(rutbe):
        shutil.copyfile(os.path.join(rutbe, f), os.path.join(CIKTI, 'rutbe', f))
    print(f'  {len(os.listdir(rutbe))} rütbe')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'gemi':
        yol = os.path.join(CIKTI, 'gemi', sys.argv[2] + '.glb')
        os.makedirs(os.path.dirname(yol), exist_ok=True)
        veri = gemi(sys.argv[2])            # önce çevir: hata 0 baytlık dosya bırakmasın
        open(yol, 'wb').write(veri)
        print(yol)
    elif len(sys.argv) == 3 and sys.argv[1] == 'doku':
        ad = sys.argv[2]
        kaynak = next(os.path.join(r, f) for r, _, fs in os.walk(DO) for f in fs if f == ad + '.atf')
        print(_kaydet(atf(kaynak), 'doku', ad + '.png'))
    else:
        hepsi()
