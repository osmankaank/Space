"""Ham sesleri oyuna hazırlar: python tools/ses_hazirla.py <ham klasör>  (yalnız denetim: python tools/ses_hazirla.py denetle)

Ham dosya adı: <ad>_<n>.mp3|wav|ogg. Çıktı: public/assets/ses/<ad>_<n>.ogg — tek kanal, baştaki sessizlik kesilmiş
(vuruş 5 ms içinde başlar), tepe −3 dBFS, sonda 10 ms sönme, aynı adın çeşitleri eşit gürlükte.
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
         'alan_patla', 'kilit', 'kredi', 'parca_tak', 'parca_don', 'parca_uymaz', 'tik', 'rcs', 'telsiz_kapa'}
# Asıl darbesi tam bu saniyede gelmesi gerekenler (boss önce 0,35 sn içine çekilir)
HIZALA = {'patlama_boss': 0.35}


def gerekli():
    tablo = open(os.path.join(KOK, 'src', 'ses', 'tablo.ts'), encoding='utf-8').read()
    return [f'{ad}_{i}' for ad, n in re.findall(r"\bd\('(\w+)', (\d+),", tablo) for i in range(1, int(n) + 1)]


def hazirla(yol):
    ses, hiz = sf.read(yol, always_2d=True)
    ses = ses.mean(axis=1)
    ses -= ses.mean()
    tepe = np.abs(ses).max()
    assert tepe > 1e-3, f'{yol}: sessiz'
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
        sf.write(y, ses, hiz, format='OGG', subtype='VORBIS')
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
        assert pay < 0.6 or ad.startswith('ganimet'), f'{ad}: bip gibi, gücünün %{pay * 100:.0f} kadarı {f[i]:.0f} Hz'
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
