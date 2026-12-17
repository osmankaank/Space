// Sistemin içi: yer listesi, yarıçap sabitleri ve mesafe yazısı. Uçuşun kendisi ucus.ts'te. Three.js YOK.

import { D } from './denge';
import { hikayeKonumu, yildizKodu, type Sistem } from './galaksi';
import { hikayeYeri } from './hikaye';
import type { StarSystem } from './sistem';

export const SC = {
    /** Bu hızın üstü hızlı uçuş: silahlar kilitlenir, hedef bırakılır. */
    FTL_ESIK: D.FTL_ESIK,
    /** Tarama darbesi (Tab) Öz imzası artışı ve sönme süresi. */
    TARAMA_IMZA: 35,
    TARAMA_SURE: 12,
    /** Taban Halka Öz imzası (Faz 3'te Halka'dan okunur). */
    TABAN_IMZA: 20,
    /** Sunucu tembel balon uyanma / uyuma yarıçapları (br). */
    WAKE_R: 9_500,
    SLEEP_R: 12_500,
    /** Han istasyonu otomatik yanaşma & güvenli alan çıkış yarıçapları (br). */
    HAN_YANAS_R: 2_400,
    HAN_CIKIS_R: 3_200,
    /** Sistem içi doğrusal mesafe ölçeği: 1 br = 10 m (sistem içinde ls yok). */
    METRE_BIRIM: 10,
} as const;

/** Tek ortak sistem içi mesafe biçimlendirici (1 br = 10 m): < 1.000 m → m, üstü → km. */
export function mesafeYaz(br: number): string {
    const m = (Number.isFinite(br) ? Math.max(0, br) : 0) * SC.METRE_BIRIM;
    if (m < 1_000) return `${Math.round(m)} m`;
    const km = m / 1_000;
    if (km >= 100) return `${Math.round(km).toLocaleString('tr-TR')} km`;
    return `${km.toFixed(1).replace('.', ',')} km`;
}

export type ScPoiTur = 'yildiz' | 'han' | 'gezegen' | 'ay' | 'kusak' | 'hikaye' | 'dusen';

export interface ScPoi {
    kod: string;
    ad: string;
    tur: ScPoiTur;
    x: number;
    z: number;
    localR: number;
    exR: number;
    kutleR: number;
    /** Görsel yarıçap (adaptive radar ve etiket yerleşimi için). */
    r: number;
    /** Yalnız bu pilota özel yer (açılış sahnesi): başkası bağlanmaz. */
    sahip?: string;
}

/** Sistemdeki tüm POI listesi (yıldız, han, gezegenler, aylar, kuşaklar ve aktif hikâye sinyali). */
export function sistemPoiListesi(sys: StarSystem, sis: Sistem, hikayeKod: string | null = null): ScPoi[] {
    const out: ScPoi[] = [];
    out.push({
        kod: yildizKodu(sis),
        ad: `${sys.star.ad} koronası`,
        tur: 'yildiz',
        x: Math.round(sys.star.pos.x),
        z: Math.round(sys.star.pos.z),
        localR: sys.star.localR,
        exR: sys.star.exR,
        kutleR: sys.star.kutleR,
        r: sys.star.radius,
    });
    if (sis.han && sys.hanPos) {
        out.push({
            kod: sis.kod,
            ad: sis.ad,
            tur: 'han',
            x: Math.round(sys.hanPos.x),
            z: Math.round(sys.hanPos.z),
            localR: SC.HAN_CIKIS_R,
            exR: 500,
            kutleR: 7_600,
            r: 520,
        });
    }
    sys.planets.forEach((p, i) => {
        out.push({
            kod: `${sis.kod}/${i + 1}`,
            ad: p.ad,
            tur: 'gezegen',
            x: Math.round(p.pos.x),
            z: Math.round(p.pos.z),
            localR: p.localR,
            exR: p.exR,
            kutleR: p.kutleR,
            r: p.radius,
        });
    });
    for (const m of sys.moons) {
        out.push({
            kod: `${sis.kod}/${m.id}`,
            ad: m.ad,
            tur: 'ay',
            x: Math.round(m.pos.x),
            z: Math.round(m.pos.z),
            localR: m.localR,
            exR: m.exR,
            kutleR: m.kutleR,
            r: m.radius,
        });
    }
    for (const b of sys.belts) {
        out.push({
            kod: `${sis.kod}/${b.id}`,
            ad: b.ad,
            tur: 'kusak',
            x: Math.round(b.pos.x),
            z: Math.round(b.pos.z),
            localR: 4_800,
            exR: 0,
            kutleR: 7_500,
            r: 1_200,
        });
    }
    if (hikayeKod) {
        const hy = hikayeYeri(hikayeKod);
        if (hy && hy.sistem === sis.kod) {
            const p = hikayeKonumu(sys, hikayeKod);
            out.push({
                kod: hikayeKod,
                ad: hy.ad,
                tur: 'hikaye',
                x: p.x,
                z: p.z,
                localR: 4_200,
                exR: 0,
                kutleR: 6_500,
                r: 600,
            });
        }
    }
    return out;
}
