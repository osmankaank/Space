// Oyuncunun kalıcı kaydı: Kredi, parçalar, ızgara, açılmış Bölge.
// Sunucu data/oyun/<ad>.json'a yazar. Ağdan ya da diskten gelen her şey
// kayitDuzelt'ten geçer: bozuk bir dosya oyunu çökertmez, sadece onarılır.

import {
    BIRLESTIRME_BEDELI, TURLER, gemiTanim, satisFiyati, sigarMi, turVarMi,
    type Nadirlik, type Parca, type TurId, type Yerlesim,
} from './parca';

export interface Kayit {
    surum: 1;
    ad: string;
    kredi: number;
    gemi: number;
    parcalar: Parca[];
    izgara: Yerlesim[];
    /** Açılmış en yüksek Bölge. */
    bolge: number;
    /** İlk (öğretici) sefer bitti mi. */
    ogretici: boolean;
    sonrakiId: number;
    istatistik: { sefer: number; donus: number; kesilen: number };
}

/** Başlangıç gemisi (§3): Gri Lazer, Roket, Kalkan, 2 Motor, 2 Zırh; 3 kare boş. */
export function yeniKayit(ad = 'Pilot'): Kayit {
    const k: Kayit = {
        surum: 1, ad, kredi: 0, gemi: 1, parcalar: [], izgara: [], bolge: 1, ogretici: false,
        sonrakiId: 1, istatistik: { sefer: 0, donus: 0, kesilen: 0 },
    };
    const koy = (tur: TurId, x: number, y: number, r = 0) => {
        const p = parcaEkle(k, tur, 0);
        k.izgara.push({ p: p.id, x, y, r });
    };
    // Gemi 1 maskesi: .XXXX. / XXXXXX / XXXXXX / .XXXX.
    koy('roket', 2, 0);
    koy('lazer', 1, 0);
    koy('motor', 0, 1, 1);
    koy('motor', 5, 1, 1);
    koy('zirh', 3, 2);
    koy('zirh', 4, 2);
    koy('kalkan', 1, 3);
    // Boş: (2,1) Lazer ile Roket'in arası, (3,1), (4,1).
    return k;
}

export function parcaEkle(k: Kayit, tur: TurId, n: Nadirlik): Parca {
    const p: Parca = { id: `p${k.sonrakiId++}`, tur, n };
    k.parcalar.push(p);
    return p;
}

const sayi = (v: unknown, varsayilan: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : varsayilan;

/** Diskten/ağdan gelen kaydı onarır. Tanınmayan parça atılır, çakışan yerleşim kaldırılır. */
export function kayitDuzelt(ham: unknown, ad = 'Pilot'): Kayit {
    if (!ham || typeof ham !== 'object') return yeniKayit(ad);
    const h = ham as Partial<Kayit>;
    const k: Kayit = {
        surum: 1,
        ad: typeof h.ad === 'string' && h.ad.trim() ? h.ad.trim().slice(0, 16) : ad,
        kredi: sayi(h.kredi, 0, 0, 1e9),
        gemi: gemiTanim(sayi(h.gemi, 1, 1, 99)).id,
        parcalar: [],
        izgara: [],
        bolge: sayi(h.bolge, 1, 1, 5),
        ogretici: h.ogretici === true,
        sonrakiId: sayi(h.sonrakiId, 1, 1, 1e9),
        istatistik: {
            sefer: sayi(h.istatistik?.sefer, 0, 0, 1e9),
            donus: sayi(h.istatistik?.donus, 0, 0, 1e9),
            kesilen: sayi(h.istatistik?.kesilen, 0, 0, 1e12),
        },
    };
    const gorulen = new Set<string>();
    for (const p of Array.isArray(h.parcalar) ? h.parcalar : []) {
        if (!p || typeof p.id !== 'string' || gorulen.has(p.id) || !turVarMi(p.tur)) continue;
        gorulen.add(p.id);
        k.parcalar.push({ id: p.id, tur: p.tur, n: sayi(p.n, 0, 0, 4) as Nadirlik });
        const no = Number(p.id.slice(1));
        if (Number.isFinite(no)) k.sonrakiId = Math.max(k.sonrakiId, no + 1);
    }
    for (const y of Array.isArray(h.izgara) ? h.izgara : []) {
        if (!y || typeof y.p !== 'string' || k.izgara.some(z => z.p === y.p)) continue;
        const yeni: Yerlesim = { p: y.p, x: sayi(y.x, 0, 0, 20), y: sayi(y.y, 0, 0, 20), r: sayi(y.r, 0, 0, 3) };
        if (sigarMi(k.gemi, k.parcalar, k.izgara, yeni)) k.izgara.push(yeni);
    }
    return k;
}

export const kopya = (k: Kayit): Kayit => JSON.parse(JSON.stringify(k));

// ---------------------------------------------------------------- işlemler

/** Parçayı ızgaraya koy ya da taşı. Sığmazsa false. */
export function yerlestir(k: Kayit, y: Yerlesim): boolean {
    const temiz: Yerlesim = { p: y.p, x: Math.floor(y.x), y: Math.floor(y.y), r: ((Math.floor(y.r) % 4) + 4) % 4 };
    if (!sigarMi(k.gemi, k.parcalar, k.izgara, temiz)) return false;
    k.izgara = k.izgara.filter(z => z.p !== temiz.p);
    k.izgara.push(temiz);
    return true;
}

/** Parçayı ızgaradan ambara al. */
export function kaldir(k: Kayit, pid: string): boolean {
    const once = k.izgara.length;
    k.izgara = k.izgara.filter(z => z.p !== pid);
    return k.izgara.length !== once;
}

export const takiliMi = (k: Kayit, pid: string) => k.izgara.some(z => z.p === pid);

/**
 * Birleştir (§3): aynı ad ve renkten 3 parça + Kredi → bir renk üstü.
 * `pid` birleşecek parçalardan biri; diğer ikisi ambardakilerden seçilir,
 * takılı olan en sona kalır ve yeni parça onun yerine geçer.
 */
export function birlestir(k: Kayit, pid: string, kredi = k.kredi): { tamam: boolean; bedel: number; yeni?: Parca } {
    const p = k.parcalar.find(x => x.id === pid);
    if (!p || p.n >= 4) return { tamam: false, bedel: 0 };
    const bedel = BIRLESTIRME_BEDELI[p.n];
    if (kredi < bedel) return { tamam: false, bedel };
    const ayni = k.parcalar.filter(x => x.tur === p.tur && x.n === p.n)
        .sort((a, b) => Number(takiliMi(k, a.id)) - Number(takiliMi(k, b.id)));
    if (ayni.length < 3) return { tamam: false, bedel };
    const gidenler = [p, ...ayni.filter(x => x.id !== p.id)].slice(0, 3);
    // Takılı olan varsa yeni parça onun yerine otursun (sığarsa).
    const yer = k.izgara.find(z => gidenler.some(g => g.id === z.p));
    const giden = new Set(gidenler.map(g => g.id));
    k.parcalar = k.parcalar.filter(x => !giden.has(x.id));
    k.izgara = k.izgara.filter(z => !giden.has(z.p));
    const yeni = parcaEkle(k, p.tur, (p.n + 1) as Nadirlik);
    if (yer) yerlestir(k, { ...yer, p: yeni.id });
    return { tamam: true, bedel, yeni };
}

/** Ambardaki parçayı sat. Takılı parça satılmaz. */
export function sat(k: Kayit, pid: string): number {
    const p = k.parcalar.find(x => x.id === pid);
    if (!p || takiliMi(k, pid)) return 0;
    k.parcalar = k.parcalar.filter(x => x.id !== pid);
    return satisFiyati(p);
}

/** Ekranda göstermek için: ambardaki parçalar (takılı olmayanlar). */
export const ambar = (k: Kayit) => k.parcalar.filter(p => !takiliMi(k, p.id));

export { TURLER };
