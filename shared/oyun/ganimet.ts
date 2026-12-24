// Ganimet zarları: hangi parça, hangi renk.
// Birleşik havuz: Yeşil üstündeki her nadirlik (Mavi, Mor, Turuncu) ayrı ayrı %50 daha nadirdir;
// hiçbir ekipmanın ayrı düşme ihtimali yoktur, hepsi kendi nadirlik kademesinde eşit seçilir.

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

/** Seviye 1-5 için taban renk ağırlıkları (Gri, Yeşil, Mavi, Mor, Turuncu). */
const AGIRLIK: readonly (readonly number[])[] = [
    [78, 19, 3, 0, 0],
    [68, 25, 6, 1, 0],
    [58, 29, 10, 2.5, 0.5],
    [48, 32, 14, 5, 1],
    [40, 33, 18, 7, 2],
];

/**
 * Kaydırılmış ve Yeşil üstü (n >= 2) her kademesi ayrı ayrı %50 düşürülmüş 5 kademeli ağırlık dağılımı.
 * Azalan pay Gri/Yeşil (n <= 1) kademelerine orantılı geri eklenir.
 */
export function renkDagilimi(seviye: number, kayma = 0): [number, number, number, number, number] {
    const L = Math.max(1, seviye);
    const satir = AGIRLIK[(L - 1) % 5];
    const kay = Math.floor((L - 1) / 5) + kayma;
    const d: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    for (let i = 0; i < satir.length; i++) d[Math.min(4, Math.max(0, i + kay))] += satir[i];
    let dusen = 0;
    for (let n = 2; n <= 4; n++) {
        const yari = d[n] * 0.5;
        d[n] -= yari;
        dusen += yari;
    }
    if (dusen > 0) {
        const alt = d[0] + d[1];
        if (alt > 0) {
            d[0] += dusen * (d[0] / alt);
            d[1] += dusen * (d[1] / alt);
        } else {
            d[1] += dusen;
        }
    }
    return d;
}

/**
 * Renk zarı. `kayma`: boss ganimeti gibi yerlerde dağılım yukarı kayar;
 * ardından Yeşil üzerindeki her kademe (Mavi, Mor, Turuncu) ayrı ayrı %50 azaltılır.
 */
export function renkZarla(zar: () => number, seviye: number, kayma = 0): Nadirlik {
    const d = renkDagilimi(seviye, kayma);
    const toplam = d[0] + d[1] + d[2] + d[3] + d[4];
    let x = zar() * toplam;
    for (let i = 0; i < 5; i++) { x -= d[i]; if (x <= 0) return i as Nadirlik; }
    return 4;
}

/** Yıldızın ganimet eğilimi: tür ya da sınıf başına çarpan; tür sınıftan önce gelir. Ne düştüğünü kaydırır, ne sıklıkla düştüğünü değil. */
export type Egilim = Partial<Record<TurId | Sinif, number>>;

/**
 * Tür zarı: bu seviye ve nadirlik kademesinde düşebilen bütün parçalar eşit ağırlıkla seçilir.
 * Hiçbir ekipmanın ayrı düşme ihtimali yoktur (yalnız yıldız sınıfı eğilimi varsa çarpan uygular).
 */
export function turZarla(zar: () => number, seviye: number, nadirlik: Nadirlik = 0, egilim: Egilim = {}): TurId {
    const adaylar = Object.values(TURLER)
        .filter(t => t.agirlik > 0 && t.seviye <= seviye && (t.minNadirlik ?? 0) <= nadirlik);
    const havuz = adaylar.length ? adaylar : Object.values(TURLER).filter(t => t.agirlik > 0 && t.seviye <= seviye);
    const agirlik = (t: typeof havuz[number]) => egilim[t.id] ?? egilim[t.sinif] ?? 1;
    const toplam = havuz.reduce((n, t) => n + agirlik(t), 0);
    let x = zar() * toplam;
    for (const t of havuz) { x -= agirlik(t); if (x <= 0) return t.id; }
    return havuz[havuz.length - 1].id;
}

export interface ParcaZari { tur: TurId; n: Nadirlik; essiz?: string; taslar?: DestekTur[] }

/** Önce nadirlik zarı, sonra o renkteki eşit havuzdan tür zarı. */
export function parcaZarla(zar: () => number, seviye: number, kayma = 0, _evrensel = false, egilim: Egilim = {}): ParcaZari {
    const n = renkZarla(zar, seviye, kayma);
    return { tur: turZarla(zar, seviye, n, egilim), n };
}
