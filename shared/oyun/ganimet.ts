// Ganimet zarları: hangi parça, hangi renk.

import { DESTEK, TURLER, ZAR_MAX, ZAR_MIN, type DestekTur, type Nadirlik, type SilahTur, type Sinif, type TurId } from './parca';

/** Değer zarı: 85..115 (tam sayı). */
export const zarAt = (zar: () => number): number => Math.min(ZAR_MAX, ZAR_MIN + Math.floor(zar() * (ZAR_MAX - ZAR_MIN + 1)));

/** Renge göre gömülü taş sayısı: Gri 0, Yeşil/Mavi 1, Mor/Turuncu 2. */
const TAS_SAYISI = [0, 1, 1, 2, 2];

/** Silaha gömülü destek taşları: bu silaha gerçekten etki eden, tekrarsız, sıradan (evrensel/tetik/lanetli değil). */
export function gomuluTasZarla(zar: () => number, tur: SilahTur, n: Nadirlik): DestekTur[] {
    const havuz = (Object.keys(DESTEK) as DestekTur[]).filter(dt => {
        const t = TURLER[dt];
        return !t.evrensel && !t.tetik && !t.lanetli && DESTEK[dt].etkiler(tur, false);
    });
    const out: DestekTur[] = [];
    for (let i = 0; i < TAS_SAYISI[Math.max(0, Math.min(4, n))] && havuz.length > 0; i++) {
        out.push(havuz.splice(Math.min(havuz.length - 1, Math.floor(zar() * havuz.length)), 1)[0]);
    }
    return out;
}

/** Seviye 1-5 için renk ağırlıkları (Gri, Yeşil, Mavi, Mor, Turuncu). */
const AGIRLIK: number[][] = [
    [78, 19, 3, 0, 0],
    [68, 25, 6, 1, 0],
    [58, 29, 10, 2.5, 0.5],
    [48, 32, 14, 5, 1],
    [40, 33, 18, 7, 2],
];

/**
 * Renk zarı. `kayma`: boss ganimeti gibi yerlerde dağılım bu kadar renk
 * yukarı kayar. Her 5 seviyede bir (seviye 6, 11, 16, 21: tehlike 2-5)
 * kendiliğinden bir renk kayar.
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

// Silahlar seyrek düşer (oyuncu kararı; eskiden 28/46/26). Plaka ayrı zarla düşer.
const SINIF_AGIRLIK: Record<Sinif, number> = { silah: 10, destek: 55, govde: 35, plaka: 0 };

/** Yıldızın ganimet eğilimi: tür ya da sınıf başına çarpan; tür sınıftan önce gelir. Ne düştüğünü kaydırır, ne sıklıkla düştüğünü değil. */
export type Egilim = Partial<Record<TurId | Sinif, number>>;

/** Tür zarı: seviyesi gelmemiş türler düşmez; ağırlığı 0 olanlar (Otomatik Ateşleyici, Gövde Plakası) ayrı zarla düşer. Evrensel destekler yalnızca `evrensel` izinliyse. */
export function turZarla(zar: () => number, seviye: number, evrensel = false, egilim: Egilim = {}): TurId {
    const adaylar = (Object.values(TURLER))
        .filter(t => t.agirlik > 0 && t.seviye <= seviye && (evrensel || !t.evrensel));
    const sinifToplam = new Map<Sinif, number>();
    for (const t of adaylar) sinifToplam.set(t.sinif, (sinifToplam.get(t.sinif) ?? 0) + t.agirlik);
    // Her sınıf kendi payını alır, sınıf içinde türün ağırlığına göre.
    const agirlik = (t: typeof adaylar[number]) => SINIF_AGIRLIK[t.sinif] * t.agirlik / (sinifToplam.get(t.sinif) || 1) * (egilim[t.id] ?? egilim[t.sinif] ?? 1);
    const toplam = adaylar.reduce((n, t) => n + agirlik(t), 0);
    let x = zar() * toplam;
    for (const t of adaylar) { x -= agirlik(t); if (x <= 0) return t.id; }
    return adaylar[adaylar.length - 1].id;
}

export interface ParcaZari { tur: TurId; n: Nadirlik; essiz?: string }

export const parcaZarla = (zar: () => number, seviye: number, kayma = 0, evrensel = false, egilim: Egilim = {}): ParcaZari =>
    ({ tur: turZarla(zar, seviye, evrensel, egilim), n: renkZarla(zar, seviye, kayma) });
