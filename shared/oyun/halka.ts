// ÇÖKÜŞ — Fiziksel Dış Halka Sistemi (Three.js YOK · Faz 3):
//   - Izgara dışında özel Halka yuvasına takılır (Gemi 5 Kervansaray'da 2 yuva).
//   - Öz (yakıt) halkanın içinde taşınır (`dolu`).
//   - 4 arketip: Kervan (Standart), Derin Keşif, Sessiz Kaçakçı, Aşırı Yük.

export type HalkaTur = 'kervan' | 'derin' | 'sessiz' | 'asiri';

export interface HalkaTanim {
    tur: HalkaTur;
    ad: string;
    /** Azami Öz kapasitesi. */
    kap: number;
    /** Tek Hyperspace sıçrama menzili (ışık yılı). */
    menzil: number;
    /** Hızlı uçuş hız çarpanı. */
    scHiz: number;
    /** Taban Öz İmzası (0..100). */
    imza: number;
    /** Kütleçekim yavaşlamasına karşı direnç (0..0.5). */
    cekimDirenc: number;
    /** %100 gazda ısı biriktirir mi (Aşırı Yük). */
    isiUretir?: boolean;
    /** Handa tam dolu takas / satın alma taban Kredi fiyatı. */
    fiyat: number;
    aciklama: string;
}

export const HALKALAR: Record<HalkaTur, HalkaTanim> = {
    kervan: {
        tur: 'kervan',
        ad: 'Standart Halka',
        kap: 100,
        menzil: 2000,
        scHiz: 1.0,
        imza: 20,
        cekimDirenc: 0,
        fiyat: 450,
        aciklama: '100 Öz · 2.000 ışık yılı sıçrama · dengeli',
    },
    derin: {
        tur: 'derin',
        ad: 'Derin Keşif Halkası',
        kap: 170,
        menzil: 2700,
        scHiz: 0.9,
        imza: 42,
        cekimDirenc: 0,
        fiyat: 1600,
        aciklama: '170 Öz · 2.700 ışık yılı sıçrama · ağır, uzaktan seçilir',
    },
    sessiz: {
        tur: 'sessiz',
        ad: 'Sessiz Kaçakçı Halkası',
        kap: 75,
        menzil: 1700,
        scHiz: 1.15,
        imza: 6,
        cekimDirenc: 0.35,
        fiyat: 2100,
        aciklama: '75 Öz · 1.700 ışık yılı sıçrama · zor fark edilir',
    },
    asiri: {
        tur: 'asiri',
        ad: 'Aşırı Yük Halkası',
        kap: 110,
        menzil: 2300,
        scHiz: 1.45,
        imza: 55,
        cekimDirenc: 0.15,
        isiUretir: true,
        fiyat: 2400,
        aciklama: '110 Öz · 2.300 ışık yılı sıçrama · çok hızlı ama ısınır',
    },
};

export interface HalkaParca {
    id: string;
    tur: HalkaTur;
    /** İçindeki mevcut Öz miktarı (0..kap). */
    dolu: number;
    /** 1: Nötron Jeti ile 1 kez 2× Hyperspace menziline aşırı yüklendi. */
    superSarj?: 0 | 1;
}

export const halkaTurVarMi = (t: unknown): t is HalkaTur =>
    typeof t === 'string' && Object.prototype.hasOwnProperty.call(HALKALAR, t);

export function aktifHalka(
    halkalar: readonly HalkaParca[],
    takili: readonly (string | null)[],
): HalkaParca | null {
    const id = takili[0];
    if (id) {
        const h = halkalar.find(x => x.id === id);
        if (h) return h;
    }
    return halkalar[0] ?? null;
}

export function ikinciHalka(
    halkalar: readonly HalkaParca[],
    takili: readonly (string | null)[],
): HalkaParca | null {
    const id = takili[1];
    return id ? (halkalar.find(x => x.id === id) ?? null) : null;
}

export interface HalkaOzellik {
    tur: HalkaTur;
    kap: number;
    dolu: number;
    menzil: number;
    scHiz: number;
    imza: number;
    cekimDirenc: number;
    isiUretir: boolean;
    superSarj: 0 | 1;
}

export function halkaOzellikleri(
    halkalar: readonly HalkaParca[],
    takili: readonly (string | null)[],
): HalkaOzellik {
    const h = aktifHalka(halkalar, takili);
    const t = h ? HALKALAR[h.tur] : HALKALAR.kervan;
    return {
        tur: t.tur,
        kap: t.kap,
        dolu: h ? Math.max(0, Math.min(t.kap, h.dolu)) : 0,
        menzil: t.menzil,
        scHiz: t.scHiz,
        imza: t.imza,
        cekimDirenc: t.cekimDirenc,
        isiUretir: !!t.isiUretir,
        superSarj: h?.superSarj ? 1 : 0,
    };
}
