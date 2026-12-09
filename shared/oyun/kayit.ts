// Oyuncunun kalıcı kaydı: Kredi, parçalar, ızgara, açılmış kareler, Eylem
// çubuğu, açılmış Bölge. Sunucu data/oyun/<ad>.json'a yazar. Ağdan ya da
// diskten gelen her şey kayitDuzelt'ten geçer: bozuk bir dosya oyunu
// çökertmez, sadece onarılır.

import {
    BIRLESTIRME_BEDELI, CUBUK_BOYU, TURLER, cakisanlar, gemiTanim, kareYuvasi, kilitliKareler, satisFiyati, sigarMi, turVarMi,
    type Nadirlik, type Parca, type TurId, type Yerlesim,
} from './parca';
import { GK, HANLAR, acikHan } from './galaksi';

export interface Kayit {
    /** 2: Gemi 1'in v5 maskesi (34 + 8 kare), yuvalar, Eylem çubuğu. 3: Kalkan 2 kare, çubuk [0] lazer. */
    surum: 3;
    ad: string;
    kredi: number;
    gemi: number;
    /** Gövde Plakası ile açılmış kareler, gemiye göre: { "1": ["0,4", …] }. */
    acilan: Record<string, string[]>;
    parcalar: Parca[];
    izgara: Yerlesim[];
    /** Eylem çubuğu: [0] Boşluk'un seçili lazeri, [1-4] Q, W, E, R → lazer olmayan takılı silah. */
    cubuk: (string | null)[];
    /** Açılmış en yüksek Bölge. */
    bolge: number;
    /** İlk (öğretici) sefer bitti mi. */
    ogretici: boolean;
    /** Son yanaşılan han (G2): giriş ve ölünce doğuş yeri. */
    han: string;
    /** Yakıt (G3): sıçramalar harcar, handa ve yıldız yakınında dolar. */
    yakit: number;
    sonrakiId: number;
    istatistik: { sefer: number; donus: number; kesilen: number };
}

/**
 * Başlangıç gemisi (§3): Gri Lazer (Boşluk), Roket (Q), 2 Kalkan, 2 Motor, 2 Zırh.
 * Kalkanlar ve Motorlar kendi yuvasında; silahlar ve Zırhlar düz karede.
 * (3,1) Lazer ile Roket'in ikisine de değer: ilk desteğin yeri.
 */
const IKINCI_KALKAN: [TurId, number, number, number] = ['kalkan', 6, 3, 0];
const BASLANGIC: [TurId, number, number, number][] = [
    ['lazer', 2, 0, 0],
    ['roket', 3, 0, 0],
    ['kalkan', 0, 3, 0],
    IKINCI_KALKAN,
    ['motor', 2, 5, 0],
    ['motor', 4, 5, 0],
    ['zirh', 4, 3, 0],
    ['zirh', 5, 3, 0],
];

export const acikKareler = (k: Pick<Kayit, 'gemi' | 'acilan'>): string[] => k.acilan[String(k.gemi)] ?? [];

export function yeniKayit(ad = 'Pilot'): Kayit {
    const k: Kayit = {
        surum: 3, ad, kredi: 0, gemi: 1, acilan: {}, parcalar: [], izgara: [], cubuk: [], bolge: 1, ogretici: false,
        han: HANLAR[0].kod, yakit: GK.DEPO, sonrakiId: 1, istatistik: { sefer: 0, donus: 0, kesilen: 0 },
    };
    for (const [tur] of BASLANGIC) parcaEkle(k, tur, 0);
    baslangicDiz(k);
    return k;
}

/** Başlangıç düzenini kur: her yere o türün ambardaki en iyi parçası. Eski kayıtlar da buradan geçer. */
function baslangicDiz(k: Kayit): void {
    for (const [tur, x, y, r] of BASLANGIC) {
        const takili = new Set(k.izgara.map(z => z.p));
        const p = k.parcalar.filter(q => q.tur === tur && !takili.has(q.id)).sort((a, b) => b.n - a.n)[0];
        if (p) yerlestir(k, { p: p.id, x, y, r });
    }
    cubukDuzelt(k);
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
    const h = ham as Partial<Omit<Kayit, 'surum'>> & { surum?: number };
    const k: Kayit = {
        surum: 3,
        ad: typeof h.ad === 'string' && h.ad.trim() ? h.ad.trim().slice(0, 16) : ad,
        kredi: sayi(h.kredi, 0, 0, 1e9),
        gemi: gemiTanim(sayi(h.gemi, 1, 1, 99)).id,
        acilan: {},
        parcalar: [],
        izgara: [],
        cubuk: [],
        bolge: sayi(h.bolge, 1, 1, 5),
        ogretici: h.ogretici === true,
        // Yalnız hanın kendisi: `Sultanhanı/2` gibi bir gezegen yeri doğuş yeri olamaz.
        han: typeof h.han === 'string' && acikHan(HANLAR.find(x => x.kod === h.han) ?? null) ? h.han : HANLAR[0].kod,
        yakit: sayi(h.yakit, GK.DEPO, 0, GK.DEPO),
        sonrakiId: sayi(h.sonrakiId, 1, 1, 1e9),
        istatistik: {
            sefer: sayi(h.istatistik?.sefer, 0, 0, 1e9),
            donus: sayi(h.istatistik?.donus, 0, 0, 1e9),
            kesilen: sayi(h.istatistik?.kesilen, 0, 0, 1e12),
        },
    };
    // Açılmış kareler: yalnızca o geminin gerçekten kilitli kareleri.
    if (h.acilan && typeof h.acilan === 'object') {
        for (const [gid, liste] of Object.entries(h.acilan)) {
            const gemi = gemiTanim(Number(gid));
            if (String(gemi.id) !== gid || !Array.isArray(liste)) continue;
            const kilitli = new Set(kilitliKareler(gemi.id));
            const temiz = [...new Set(liste.filter((s): s is string => typeof s === 'string' && kilitli.has(s)))];
            if (temiz.length) k.acilan[gid] = temiz;
        }
    }
    const gorulen = new Set<string>();
    for (const p of Array.isArray(h.parcalar) ? h.parcalar : []) {
        if (!p || typeof p.id !== 'string' || gorulen.has(p.id) || !turVarMi(p.tur)) continue;
        gorulen.add(p.id);
        k.parcalar.push({ id: p.id, tur: p.tur, n: sayi(p.n, 0, 0, 4) as Nadirlik });
        const no = Number(p.id.slice(1));
        if (Number.isFinite(no)) k.sonrakiId = Math.max(k.sonrakiId, no + 1);
    }
    if (h.surum !== 2 && h.surum !== 3) {
        // Eski maske (Gemi 1, 20 kare): yerleşimler artık anlamsız. Her şey
        // ambara iner, başlangıç düzeni eldeki en iyi parçalarla yeniden kurulur.
        baslangicDiz(k);
        return k;
    }
    for (const y of Array.isArray(h.izgara) ? h.izgara : []) {
        if (!y || typeof y.p !== 'string' || k.izgara.some(z => z.p === y.p)) continue;
        let yeni: Yerlesim = { p: y.p, x: sayi(y.x, 0, 0, 20), y: sayi(y.y, 0, 0, 20), r: sayi(y.r, 0, 0, 3) };
        if (h.surum === 2 && k.parcalar.find(p => p.id === yeni.p)?.tur === 'kalkan') yeni = kalkanKucult(k.gemi, yeni);
        if (sigarMi(k.gemi, k.parcalar, k.izgara, yeni, acikKareler(k))) k.izgara.push(yeni);
    }
    if (h.surum === 2) {
        // v6: başlangıç artık 2 Kalkanlı; eski kayda eksik Gri Kalkan verilir, yer boşsa takılır.
        const [tur, x, y, r] = IKINCI_KALKAN;
        const yer: Yerlesim = { p: parcaEkle(k, tur, 0).id, x, y, r };
        if (sigarMi(k.gemi, k.parcalar, k.izgara, yer, acikKareler(k))) k.izgara.push(yer);
    }
    if (Array.isArray(h.cubuk)) k.cubuk = h.cubuk.slice(0, CUBUK_BOYU).map(id => (typeof id === 'string' ? id : null));
    cubukDuzelt(k);
    return k;
}

/** v6: Kalkan 4 kareden 2 kareye indi. Eski yerleşimin en çok Kalkan yuvasına değen 2 karesi kalır. */
function kalkanKucult(gemi: number, y: Yerlesim): Yerlesim {
    const dik = y.r % 2 === 1;
    let en = y, puan = -1;
    for (let s = 0; s <= 2; s++) {
        const a = dik ? { ...y, y: y.y + s } : { ...y, x: y.x + s };
        const p = [0, 1].filter(i => kareYuvasi(gemi, a.x + (dik ? 0 : i), a.y + (dik ? i : 0)) === 'K').length;
        if (p > puan) { en = a; puan = p; }
    }
    return en;
}

export const kopya = (k: Kayit): Kayit => JSON.parse(JSON.stringify(k));

// ---------------------------------------------------------------- işlemler

const silahMi = (k: Kayit, pid: string) => {
    const p = k.parcalar.find(x => x.id === pid);
    return !!p && TURLER[p.tur].sinif === 'silah';
};

const lazerMi = (k: Kayit, pid: string) => k.parcalar.find(x => x.id === pid)?.tur === 'lazer';

/**
 * Eylem çubuğunu ızgarayla uyumlu tut (§3, v6): [0] Boşluk'un seçili lazeri
 * (seçili lazer söküldüyse ilk takılı lazer); [1-4] lazer olmayan silahlar,
 * yeni takılan ilk boş tuşa oturur. 4'ten fazlası tuşsuz kalır.
 */
export function cubukDuzelt(k: Kayit): void {
    const takili = k.izgara.map(z => z.p).filter(id => silahMi(k, id));
    const lazerler = takili.filter(id => lazerMi(k, id)), digerleri = takili.filter(id => !lazerMi(k, id));
    const c: (string | null)[] = [lazerler.find(id => id === k.cubuk[0]) ?? lazerler[0] ?? null];
    for (let i = 1; i < CUBUK_BOYU; i++) {
        const id = k.cubuk[i] ?? null;
        c.push(id && digerleri.includes(id) && !c.includes(id) ? id : null);
    }
    for (const id of digerleri) {
        if (c.includes(id)) continue;
        const bos = c.indexOf(null, 1);
        if (bos < 0) break;
        c[bos] = id;
    }
    k.cubuk = c;
}

/** İki Q-R kutusunun yerini değiştir (Boşluk'taki lazer lazerSec ile değişir). */
export function cubukDegistir(k: Kayit, i: number, j: number): boolean {
    if (!Number.isInteger(i) || !Number.isInteger(j) || i === j || i < 1 || j < 1 || i >= CUBUK_BOYU || j >= CUBUK_BOYU) return false;
    [k.cubuk[i], k.cubuk[j]] = [k.cubuk[j], k.cubuk[i]];
    return true;
}

/** Çubukta tıklanan lazer Boşluk'un lazeri olur (v6: birden çok lazerde ateş eden o). */
export function lazerSec(k: Kayit, pid: string): boolean {
    if (k.cubuk[0] === pid || !takiliMi(k, pid) || !lazerMi(k, pid)) return false;
    k.cubuk[0] = pid;
    return true;
}

/**
 * Parçayı ızgaraya koy ya da taşı. Tam olarak bir parçanın üstüne gelirse
 * yer değiştirir: o parça ambara iner (istemci onu imlece alır, §12).
 * İki parçanın üstüne, gemi dışına ya da kilitli kareye konmaz.
 */
export function yerlestir(k: Kayit, y: Yerlesim): boolean {
    const temiz: Yerlesim = { p: y.p, x: Math.floor(y.x), y: Math.floor(y.y), r: ((Math.floor(y.r) % 4) + 4) % 4 };
    const ust = cakisanlar(k.gemi, k.parcalar, k.izgara, temiz, acikKareler(k));
    if (!ust || ust.length > 1) return false;
    k.izgara = k.izgara.filter(z => z.p !== temiz.p && z.p !== ust[0]);
    k.izgara.push(temiz);
    cubukDuzelt(k);
    return true;
}

/** Parçayı ızgaradan ambara al. */
export function kaldir(k: Kayit, pid: string): boolean {
    const once = k.izgara.length;
    k.izgara = k.izgara.filter(z => z.p !== pid);
    cubukDuzelt(k);
    return k.izgara.length !== once;
}

export const takiliMi = (k: Kayit, pid: string) => k.izgara.some(z => z.p === pid);

/** Gövde Plakası (§3): kilitli kareyi bu gemi için kalıcı açar, plaka harcanır. */
export function plakaAc(k: Kayit, pid: string, x: number, y: number): boolean {
    const p = k.parcalar.find(q => q.id === pid);
    const kare = `${Math.floor(x)},${Math.floor(y)}`;
    if (!p || p.tur !== 'plaka' || !kilitliKareler(k.gemi, acikKareler(k)).includes(kare)) return false;
    k.acilan[String(k.gemi)] = [...acikKareler(k), kare];
    k.parcalar = k.parcalar.filter(q => q.id !== pid);
    return true;
}

/**
 * Birleştir (§3): aynı ad ve renkten 3 parça + Kredi → bir renk üstü.
 * `pid` birleşecek parçalardan biri; diğer ikisi ambardakilerden seçilir,
 * takılı olan en sona kalır ve yeni parça onun yerine (ve tuşuna) geçer.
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
    const giden = new Set(gidenler.map(g => g.id));
    // Takılı olan varsa yeni parça onun yerine otursun (sığarsa), tuşu da korunsun.
    const yer = k.izgara.find(z => giden.has(z.p));
    const tus = k.cubuk.findIndex(id => id !== null && giden.has(id));
    k.parcalar = k.parcalar.filter(x => !giden.has(x.id));
    k.izgara = k.izgara.filter(z => !giden.has(z.p));
    const yeni = parcaEkle(k, p.tur, (p.n + 1) as Nadirlik);
    if (yer && yerlestir(k, { ...yer, p: yeni.id }) && tus >= 0) {
        const eski = k.cubuk.indexOf(yeni.id);
        if (tus === 0) k.cubuk[0] = yeni.id;
        else if (eski > 0 && eski !== tus) cubukDegistir(k, eski, tus);
    }
    cubukDuzelt(k);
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
