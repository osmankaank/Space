# Bütün denetimler tek komutta, aynı anda ve düşük öncelikle:  python tools/denetim.py [oyun]
#   `oyun` yazılırsa yalnız simülasyon denetimi koşar. Son satır HEPSI GECTI ya da KALANLAR: ...
# shared/oyun/kontrol.ts bağımsız { } bloklarından oluşur; PARCA parçaya bölünür. Projeye geçici dosya yazmaz.
import os
import re
import subprocess
import sys
import tempfile
import time

PARCA = 4
KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')).replace('\\', '/')
GECICI = os.path.join(tempfile.gettempdir(), 'cokus-denetim').replace('\\', '/')
os.makedirs(GECICI, exist_ok=True)
sys.stdout.reconfigure(encoding='utf-8')
TSX, TSC = f'{KOK}/server/node_modules/tsx/dist/cli.mjs', 'node_modules/typescript/bin/tsc'
DUSUK = getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0)


def baslat(ad, *komut, **ortam):
    """Çıktı dosyaya gider: dolan boru hiçbir işi durdurmasın."""
    f = open(f'{GECICI}/{ad}.log', 'w+', encoding='utf-8', errors='replace')
    return ad, subprocess.Popen(komut, cwd=KOK, stdout=f, stderr=subprocess.STDOUT, creationflags=DUSUK, env={**os.environ, **ortam}), f


def oyun_parcalari():
    kaynak = open(f'{KOK}/shared/oyun/kontrol.ts', encoding='utf-8').read().replace('\r\n', '\n')
    url = f'file:///{KOK}'.replace(' ', '%20')
    kaynak = re.sub(r"from '\./", f"from '{url}/shared/oyun/", kaynak)
    kaynak = re.sub(r"from '\.\./", f"from '{url}/shared/", kaynak)
    satir = kaynak.split('\n')
    blok = [i for i, s in enumerate(satir) if s == '{']
    for k in range(PARCA):
        m = list(satir)
        for j, i in enumerate(blok):
            if j % PARCA != k:
                m[i] = 'if (sayac < 0) {'
        yol = f'{GECICI}/oyun{k}.mts'
        open(yol, 'w', encoding='utf-8').write('\n'.join(m))
        yield baslat(f'oyun{k}', 'node', TSX, yol, MESGUL='1')   # yan yana koşarken süre sınırları gevşer


t0, isler = time.time(), list(oyun_parcalari())
if 'oyun' not in sys.argv[1:]:
    isler += [
        baslat('istemci', 'node', TSX, 'src/oyun/kontrol.ts'),
        baslat('sunucu', 'node', TSX, 'server/src/kontrol.ts'),
        baslat('tip', 'node', TSC, '--noEmit', '-p', '.', '--incremental', '--tsBuildInfoFile', f'{GECICI}/ts.info'),
        baslat('tip-sunucu', 'node', f'server/{TSC}', '--noEmit', '-p', 'server'),
        baslat('derleme', 'node', 'node_modules/vite/bin/vite.js', 'build', '--outDir', f'{GECICI}/dist', '--emptyOutDir'),
        baslat('model', 'node', 'tools/model_denetle.mjs'),
    ]
kalan = []
for ad, p, f in isler:
    p.wait()
    f.seek(0)
    metin = re.sub(r'\x1b\[\d+m', '', f.read())
    if p.returncode == 0:
        print('gecti ', ad, next((s.strip() for s in reversed(metin.split('\n')) if 'denetim' in s), ''))
        continue
    kalan.append(ad)
    ozet = [s for s in metin.split('\n') if s.strip() and 'node:internal' not in s and 'throw new Error' not in s and not s.strip().startswith('at ')]
    # Bozulan denetimin satırı: ok() yardımcısının kendi satırından sonraki ilk kontrol satırı
    yer = [int(x) for x in re.findall(r'(?:oyun\d\.mts|kontrol\.ts):(\d+):\d+', metin)]
    print('KALDI ', ad, f'(satır {yer[2] if len(yer) > 2 else yer[-1]})' if yer else '', *ozet[-8:], sep='\n    ')
print(f'{time.time() - t0:.0f} sn')
print('HEPSI GECTI' if not kalan else 'KALANLAR: ' + ', '.join(kalan))
sys.exit(bool(kalan))
