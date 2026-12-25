// Kapanış ekranı: hikâye bitince bir kez açılır. Işık patlar, karanlıkta geminin ve verdiğin kararların özeti kalır.

import { HANEDANLAR, HANEDAN_SIRA } from '../../../shared/oyun/hanedan';
import type { Kayit } from '../../../shared/oyun/kayit';

const sayi = (n: number) => Math.round(n).toLocaleString('tr-TR');

/** Oynanan süre: "12 sa 40 dk". */
export const sureYaz = (sn: number): string => (sn >= 3_600 ? `${Math.floor(sn / 3_600)} sa ${Math.floor(sn % 3_600 / 60)} dk` : `${Math.max(1, Math.floor(sn / 60))} dk`);

/** Verilen kararların sonu, birer cümle. */
export function kararSonlari(k: Pick<Kayit, 'karar'>): string[] {
    const t = HANEDAN_SIRA.find(h => h === k.karar.taraf);
    return [
        t ? `${HANEDANLAR[t].ad} adına uçtun.` : '',
        k.karar.multeci === 'ver' ? 'Amida\'daki on dört mülteci gemisi yola çıktı.' : k.karar.multeci === 'al' ? 'On dört mülteci gemisi Amida\'da kaldı.' : '',
        k.karar.yuk_kimin === 'muvatal' ? 'Muvatal yükü kalbe bıraktı ve geri dönmedi.' : k.karar.yuk_kimin === 'hanedan' ? 'Son Öz yükü dış kola gitti. Orada bir yıl daha ışık var.' : '',
    ].filter(Boolean);
}

export function kapanisSatirlari(k: Pick<Kayit, 'gemi' | 'seviye' | 'istatistik'>): [string, string][] {
    const h = HANEDAN_SIRA.find(q => HANEDANLAR[q].gemi === k.gemi), i = k.istatistik;
    return [['Gövde', h ? HANEDANLAR[h].ad : 'Kavis'], ['Seviye', sayi(k.seviye)], ['İndirilen düşman', sayi(i.kesilen)], ['Düşme', sayi(i.dusme ?? 0)], ['Uçuş süresi', sureYaz(i.sure ?? 0)]];
}

/** Açar; kapanınca `bitti`. */
export function kapanisAc(k: Kayit, bitti: () => void): void {
    const el = document.createElement('div');
    el.className = 'kapanis';
    el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="kapanis-ic"><p class="kapanis-soz"></p><h1>ÇÖKÜŞ</h1><p class="kapanis-ad"></p><dl></dl><div class="kapanis-karar"></div><button type="button">Galaksiye dön</button></div>';
    const yaz = (s: string, m: string) => { el.querySelector(s)!.textContent = m; };
    yaz('.kapanis-soz', 'Merkez söndü, yol kaldı. Kimin yaktığını kayda geçtik.');
    yaz('.kapanis-ad', k.ad);
    for (const [ad, deger] of kapanisSatirlari(k)) {
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = ad; dd.textContent = deger;
        el.querySelector('dl')!.append(dt, dd);
    }
    for (const s of kararSonlari(k)) { const p = document.createElement('p'); p.textContent = s; el.querySelector('.kapanis-karar')!.appendChild(p); }
    el.querySelector('button')!.onclick = () => { el.classList.add('gidiyor'); setTimeout(() => el.remove(), 700); bitti(); };
    document.body.appendChild(el);
}
