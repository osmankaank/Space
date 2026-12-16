"""Ham sesleri oyuna hazırlar: python tools/ses_hazirla.py <ham klasör>  (yalnız denetim: python tools/ses_hazirla.py denetle)

Ham dosya adı: <ad>_<n>.mp3|wav|ogg. Çıktı: public/assets/ses/<ad>_<n>.ogg — tek kanal, baştaki sessizlik kesilmiş
(vuruş 5 ms içinde başlar), oda yankısı kurutulmuş, tepe −3 dBFS, sonda 10 ms sönme, aynı adın çeşitleri eşit gürlükte.
Gerekli adlar src/ses/tablo.ts'ten okunur.
"""
import os
import re
import sys

import numpy as np
import soundfile as sf

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CIKTI = os.path.join(KOK, 'public', 'assets', 'ses')
TEPE = 10 ** (-3 / 20)
BUTCE = 4 * 1024 * 1024
# Asıl darbesi hemen duyulması gerekenler: önündeki hazırlık kesilir
VURUS = {'lazer', 'yildirim', 'dusman_ates', 'isabet_govde', 'isabet_kalkan', 'kritik', 'siyirma', 'patlama_kucuk', 'patlama_elit',
         'alan_patla', 'kilit', 'kredi', 'parca_tak', 'parca_don', 'parca_uymaz', 'tik', 'telsiz_kapa'}
# Asıl darbesi tam bu saniyede gelmesi gerekenler (boss önce 0,35 sn içine çekilir)
HIZALA = {'patlama_boss': 0.35, 'sicrama_kirilma': 0.25, 'sicrama_varis': 0.2}
# Tek basışta tek duyulması gerekenler: en güçlü vuruş alınır, sonraki vuruş başlamadan söner
TEK = {'tik', 'kilit', 'parca_al', 'parca_tak', 'parca_don', 'parca_uymaz'}
# Kesintisiz dönenler: sonu başına karışır
DONGU = {'motor', 'yol'}
# Yankısız ses: kayda gömülü oda sesi bu sürede (sn) biter
KUYRUK = 0.45


def gerekli():
    tablo = open(os.path.join(KOK, 'src', 'ses', 'tablo.ts'), encoding='utf-8').read()
    return [f'{ad}_{i}' for ad, n in re.findall(r"\bd\('(\w+)', (\d+),", tablo) for i in range(1, int(n) + 1)]


def vuruslar(ses, hiz):
    """Ayrı duyulan vuruşlar (örnek no): öncesindeki çukurdan 8 dB yükselen, tepenin 16 dB altına kadar olan çıkışlar."""
    a = int(hiz * 0.004)
    z = np.sqrt(np.convolve(ses ** 2, np.ones(a * 4) / (a * 4), 'same'))[::a]   # 16 ms: 60 Hz'in kendi titreşimi vuruş sayılmaz
    db = 20 * np.log10(z / z.max() + 1e-6)
    v, cukur, yukari = [], -120.0, False
    for i, x in enumerate(db):
        cukur = min(cukur, x)
        if not yukari and x > cukur + 8 and x > -16:
            v.append(i * a)
            yukari, tepe = True, x
        elif yukari:
            tepe = max(tepe, x)
            if x < tepe - 8:
                yukari, cukur = False, x
    return v


def tekle(ses, hiz):
    """En güçlü vuruş: 6 ms öncesinden, sonraki vuruştan 8 ms öncesine; sonu yumuşak."""
    v = vuruslar(ses, hiz)
    sinir = [*v, len(ses)]
    i = max(range(len(v)), key=lambda k: np.abs(ses[v[k]:sinir[k + 1]]).max())
    ses = ses[max(0, v[i] - int(hiz * 0.014)):max(v[i] + int(hiz * 0.03), sinir[i + 1] - int(hiz * 0.012))].copy()
    son = min(len(ses) // 2, int(hiz * 0.06))
    ses[-son:] *= np.linspace(1, 0, son) ** 2
    return ses


def seviye(ses, hiz):
    """20 ms'lik gürlük, tepeye göre dB."""
    p = int(hiz * 0.02)
    z = np.sqrt(np.maximum(np.convolve(ses ** 2, np.ones(p) / p, 'same'), 0))
    return 20 * np.log10(z / z.max() + 1e-6)


def kuyruk(ses, hiz):
    """Vuruş bittikten (−12 dB) sonra sesin −35 dB'e inmesi kaç saniye sürüyor: odanın yankısı burada duyulur."""
    db = seviye(ses, hiz)
    return (np.flatnonzero(db > -35)[-1] - np.flatnonzero(db > -12)[-1]) / hiz


def kurut(ses, hiz):
    """Kayda gömülü oda sesini keser: son vuruştan sonrası saniyede 60 dB daha hızlı söner."""
    son = np.flatnonzero(seviye(ses, hiz) > -12)[-1]
    return ses * 10 ** (-3 * np.maximum(np.arange(len(ses)) - son, 0) / hiz)


def dongu(ses, hiz):
    """Kesintisiz dönen ses: hoparlörü boşuna yoran en alt kaldırılır, gövde küçük hoparlörde de duyulsun diye öne
    çıkar, gürlük yavaş dalgalanmaz, son yarım saniye başa karışır."""
    f = np.fft.rfftfreq(len(ses), 1 / hiz)
    db = np.interp(np.log2(np.maximum(f, 1)), np.log2([1, 25, 45, 110, 180, 450, 900, 4000]), [-60, -40, -8, 0, 7, 7, 0, 0])
    ses = np.fft.irfft(np.fft.rfft(ses) * 10 ** (db / 20), len(ses))
    p = int(hiz * 0.4)
    t = np.cumsum(np.pad(ses ** 2, (p + 1, p), 'wrap'))
    ses = ses / np.sqrt((t[2 * p:] - t[:-2 * p])[:len(ses)] / (2 * p))
    k = int(hiz * 0.5)
    a = np.linspace(0, np.pi / 2, k)
    bas = ses[:k] * np.sin(a) + ses[-k:] * np.cos(a)
    ses = np.concatenate([bas, ses[k:-k]])
    return ses * (TEPE / np.abs(ses).max()), hiz


def hazirla(yol):
    ses, hiz = sf.read(yol, always_2d=True)
    ses = ses.mean(axis=1)
    ses -= ses.mean()
    if re.sub(r'_\d+\.\w+$', '', os.path.basename(yol)) in DONGU:
        return dongu(ses, hiz)
    if re.sub(r'_\d+\.\w+$', '', os.path.basename(yol)) in TEK:
        ses = tekle(ses, hiz)
    tepe = np.abs(ses).max()
    assert tepe > 1e-3, f'{yol}: sessiz'
    ses = kurut(ses, hiz)
    acik = np.flatnonzero(np.abs(ses) > tepe * 10 ** (-50 / 20))
    # Vuruş: 5 ms'lik pencerede tepenin −26 dB'ine ilk çıkış; öncesindeki hışırtı gecikme olarak duyulur
    pen = int(hiz * 0.005)
    zarf = np.sqrt(np.convolve(ses ** 2, np.ones(pen) / pen, 'same'))
    vurus = int(np.flatnonzero(zarf > zarf.max() * 10 ** (-26 / 20))[0])
    ad = re.sub(r'_\d+\.\w+$', '', os.path.basename(yol))
    asil = int(np.flatnonzero(zarf > zarf.max() * (0.5 if ad in VURUS else 0.75))[0])
    bas = asil - int(hiz * HIZALA[ad]) if ad in HIZALA else asil - int(hiz * 0.006) if ad in VURUS else vurus - int(hiz * 0.004)
    bas, son = max(acik[0], bas), min(len(ses), acik[-1] + int(hiz * 0.02))
    ses = ses[bas:son] * (TEPE / np.abs(ses[bas:son]).max())
    giris, cikis = min(len(ses), int(hiz * 0.001)), min(len(ses), int(hiz * 0.010))
    ses[:giris] *= np.linspace(0, 1, giris)
    ses[-cikis:] *= np.linspace(1, 0, cikis)
    return ses, hiz


def gurluk(ses, hiz):
    """En gür 80 ms'nin etkin değeri."""
    p = min(len(ses), int(hiz * 0.08))
    return np.sqrt(np.convolve(ses ** 2, np.ones(p) / p, 'valid').max())


def yaz(ad, ses, hiz):
    """Vorbis tepeyi oynatır: sınırı aşarsa kısıp yeniden yazar."""
    y = os.path.join(CIKTI, ad + '.ogg')
    for _ in range(4):
        with sf.SoundFile(y, 'w', hiz, 1, format='OGG', subtype='VORBIS') as f:   # uzun sesi tek parçada yazınca kitaplık çöküyor
            for i in range(0, len(ses), 65536):
                f.write(ses[i:i + 65536])
        tepe = np.abs(sf.read(y)[0]).max()
        if tepe <= TEPE:
            return
        ses = ses * (TEPE / tepe * 0.99)


def denetle():
    toplam = 0
    for ad in gerekli():
        y = os.path.join(CIKTI, ad + '.ogg')
        assert os.path.exists(y), f'{ad}.ogg yok'
        ses, hiz = sf.read(y)
        assert ses.ndim == 1, f'{ad}: tek kanal değil'
        assert np.abs(ses).max() <= TEPE * 1.005, f'{ad}: tepe -3 dBFS üstünde ({np.abs(ses).max():.2f})'
        ilk = np.flatnonzero(np.abs(ses) > np.abs(ses).max() * 0.05)[0] / hiz
        assert ilk < 0.012 or ad.rsplit('_', 1)[0] not in VURUS, f'{ad}: {ilk * 1000:.0f} ms geç başlıyor'
        # Tek frekansta toplanan kısa ses bip gibi duyulur; tok kase sesi (ganimet) bilerek böyle
        F = np.abs(np.fft.rfft(ses * np.hanning(len(ses)))) ** 2
        f = np.fft.rfftfreq(len(ses), 1 / hiz)
        i = np.where(f > 900, F, 0).argmax()
        pay = F[np.abs(f - f[i]) < f[i] * 0.015].sum() / F.sum()
        assert pay < 0.6 or ad.startswith('ganimet') or ad[:-2] in DONGU, f'{ad}: bip gibi, gücünün %{pay * 100:.0f} kadarı {f[i]:.0f} Hz'
        assert ad[:-2] in DONGU or kuyruk(ses, hiz) < KUYRUK, f'{ad}: {kuyruk(ses, hiz):.2f} sn yankılı kuyruk'
        if ad.rsplit('_', 1)[0] in TEK:
            v = vuruslar(ses, hiz)
            assert len(v) == 1, f'{ad}: tek basışta {len(v)} vuruş duyulur ({[round(x / hiz * 1000) for x in v]} ms)'
        toplam += os.path.getsize(y)
    assert toplam < BUTCE, f'sesler {toplam / 1e6:.1f} MB'
    print(f'DENETIM tamam: {len(gerekli())} ses, {toplam / 1e6:.2f} MB')


if __name__ == '__main__':
    if sys.argv[1] != 'denetle':
        os.makedirs(CIKTI, exist_ok=True)
        gruplar = {}
        for ad in gerekli():
            ham = next(p for u in ('mp3', 'wav', 'ogg') if os.path.exists(p := os.path.join(sys.argv[1], f'{ad}.{u}')))
            gruplar.setdefault(ad.rsplit('_', 1)[0], []).append((ad, *hazirla(ham)))
        for uyeler in gruplar.values():
            hedef = np.median([gurluk(s, h) for _, s, h in uyeler])
            for ad, ses, hiz in uyeler:
                yaz(ad, ses * min(1, hedef / gurluk(ses, hiz)), hiz)
    denetle()
