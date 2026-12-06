// Ganimet zarları: hangi parça, hangi renk.

import { TURLER, type Nadirlik, type Sinif, type TurId } from './parca';

/** Seviye 1-5 için renk ağırlıkları (Gri, Yeşil, Mavi, Mor, Turuncu). */
const AGIRLIK: number[][] = [
    [78, 19, 3, 0, 0],
    [68, 25, 6, 1, 0],
    [58, 29, 10, 2.5, 0.5],
    [48, 32, 14, 5, 1],
    [40, 33, 18, 7, 2],
];

/**
 * Renk zarı. `kayma`: Elit düğümü, boss sandığı gibi yerlerde dağılım bu
 * kadar renk yukarı kayar. Bölge 2+ (seviye 6+) kendiliğinden kayar (§8:
 * Bölge 2'de çoğunlukla Yeşil düşer).
 */
export function renkZarla(zar: () => number, seviye: number, kayma = 0): Nadirlik {
    const L = Math.max(1, seviye);
    const satir = AGIRLIK[(L - 1) % 5];
    const kay = Math.floor((L - 1) / 5) + kayma;
    const toplam = satir.reduce((a, b) => a + b, 0);
    let x = zar() * toplam;
    let i = 0;
    for (; i < satir.length; i++) { x -= satir[i]; if (x <= 0) break; }
    return Math.min(4, i + kay) as Nadirlik;
}

// Sınıf payları şimdilik aynı (oyuncu yeni hâline bakıp karar verecek). Plaka ayrı zarla düşer.
const SINIF_AGIRLIK: Record<Sinif, number> = { silah: 28, destek: 46, govde: 26, plaka: 0 };

/** Tür zarı: seviyesi gelmemiş türler düşmez; ağırlığı 0 olanlar (Otomatik Ateşleyici, Gövde Plakası) ayrı zarla düşer. Evrensel destekler yalnızca `evrensel` izinliyse. */
export function turZarla(zar: () => number, seviye: number, evrensel = false): TurId {
    const adaylar = (Object.values(TURLER))
        .filter(t => t.agirlik > 0 && t.seviye <= seviye && (evrensel || !t.evrensel));
    const sinifToplam = new Map<Sinif, number>();
    for (const t of adaylar) sinifToplam.set(t.sinif, (sinifToplam.get(t.sinif) ?? 0) + t.agirlik);
    // Her sınıf kendi payını alır, sınıf içinde türün ağırlığına göre.
    const agirlik = (t: typeof adaylar[number]) => SINIF_AGIRLIK[t.sinif] * t.agirlik / (sinifToplam.get(t.sinif) || 1);
    const toplam = adaylar.reduce((n, t) => n + agirlik(t), 0);
    let x = zar() * toplam;
    for (const t of adaylar) { x -= agirlik(t); if (x <= 0) return t.id; }
    return adaylar[adaylar.length - 1].id;
}

export interface ParcaZari { tur: TurId; n: Nadirlik }

export const parcaZarla = (zar: () => number, seviye: number, kayma = 0, evrensel = false): ParcaZari =>
    ({ tur: turZarla(zar, seviye, evrensel), n: renkZarla(zar, seviye, kayma) });
