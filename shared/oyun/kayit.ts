// Oyuncunun kalıcı kaydı (surum: 13). Sunucu data/oyun/<ad>.json'a yazar.
// Eski sürümler parça, Halka ve Kredi kaybetmeden göçer.

import { GK, HANLAR, acikHan, sistemBul } from './galaksi';
import { gomuluTasZarla, zarAt } from './ganimet';
import { YILDIZLAR, zarci, type StarType } from './sistem';
import { sistemKarsilasmalari } from './yildiz';
import { HALKALAR, aktifHalka, halkaTurVarMi, type HalkaParca, type HalkaTur } from './halka';
import { GOREVLER } from './gorev';
import { HANEDANLAR, type HanedanId } from './hanedan';
import { ADIMLAR, ESKI_ADIMLAR, ESKI_ADIMLAR_7, ESKI_ADIMLAR_8, ESKI_ADIMLAR_9, ESKI_ADIMLAR_12, acilista, adimNo, isiklar } from './hikaye';
import { bossKaydi, type Kontrat } from './kontrat';
import { ASIRI_ONIKS, BEDEL, MADENLER, MADEN_TURLERI, bosKese, kalibreBedeli, type MadenKesesi, type MadenTur } from './maden';
import {
    BILE_ADIM, BILE_KREDI, BIRLESTIRME_BEDELI, CUBUK_BOYU, DESTEK, ESSIZLER, KALITE_MAX, SOK_OZ, SOK_TASMA_KREDI,
    TURLER, ZAR_MAX, ZAR_MIN, cakisanlar, essizVarMi, gemiTanim, kareYuvasi, kendiYuvasi, parcaSekli, satisFiyati, sekilBuyut,
    sekilGecerliMi, sekilKucult, sekilTasinmis, sigarMi, turVarMi, yapiHesapla, yerlesimHucreleri, yuvaCarpani,
    type DestekTur, type Hucre, type Nadirlik, type Parca, type SilahTur, type TurId, type Yerlesim,
} from './parca';
import type { PilotIlani } from './pazar';
import { bolumKareleri, bolumVarMi, type Bolum } from './bolum';
import { KAPSUL_TAVAN, kapsulIcerigi } from './seviye';

export interface IstasyonKaydi {
    donem: number;
    alinan: number[];
    satilan: Parca[];
    sicrama: number;
}

export interface Kayit {
    /** 12: bölümler Tersane'de yaptırılır, seviye kapsül verir. 2-11 eski sürümlerdir, kayitDuzelt taşır. */
    surum: 13;
    /** 1: eski sürümde açılışı bitirmiş pilot — kademeli açılışta her şey açık. */
    serbest?: 1;
    ad: string;
    kredi: number;
    /** Takılı gövde (GEMILER): 1 yalnız çekirdek. */
    gemi: number;
    /** Her seviye bir ikmal kapsülü getirir (seviye.ts). */
    seviye: number;
    /** Bu seviyede biriken tecrübe. */
    tecrube: number;
    /** Yaptırılmış bölümler (bolum.ts), takılış sırasıyla. */
    bolumler: Bolum[];
    /** Açılmayı bekleyen ikmal kapsüllerinin seviyeleri. */
    kapsul: number[];
    /** Pazar'da duran ilanları ve en son satılma zarının atıldığı an (sunucu saati). */
    ilanlar?: PilotIlani[];
    ilanT?: number;
    /** 1: eski gemiden taşındı; Gemi ya da Tersane'de ilk değişikliğe kadar girişte bir satırla söylenir. */
    tasindi?: 1;
    parcalar: Parca[];
    izgara: Yerlesim[];
    /** Eylem çubuğu: [0] Boşluk seçili lazeri, [1-4] Q, W, E, R. */
    cubuk: (string | null)[];
    /** Sahip olunan fiziksel Halkalar (Öz halkanın `dolu` alanında taşınır). */
    halkalar: HalkaParca[];
    /** Takılı Halka: tek yuva. */
    takiliHalkalar: (string | null)[];
    /** Son yanaşılan han: giriş ve ölünce doğuş yeri. */
    han: string;
    /** Aktif Halkanın anlık Öz miktarının aynası (geriye uyumlu okuma). */
    yakit: number;
    /** Korsanlık Aranan kalan süresi (sn; 0 = temiz). */
    aranan: number;
    /** Hikâye adımı (H3): ADIMLAR'daki sıra. Ölünce geri gitmez. */
    hikaye: number;
    /** GOD: haritanın tamamı bilinir. */
    harita?: 1;
    /** Verilen hikâye kararları: adım kodu → seçenek. `isiklar`: yeniden yakılan istasyonlar (virgüllü). */
    karar: Record<string, string>;
    maden: MadenKesesi;
    /** Ara görevler (gorev.ts): 1 açık, 2 bitti. Ölünce geri gitmez. */
    gorev: Record<string, 1 | 2>;
    /** İlk kez taranan yıldız sınıfları. */
    atlas: StarType[];
    /** Aktif/tamamlanan Sinyal Kayıtları (en çok 3). */
    kontratlar?: Kontrat[];
    /** İstasyon bazlı kalıcı stok durumu (dönem, alınan yuvalar, geri alınabilir satılanlar). */
    istasyonlar?: Record<string, IstasyonKaydi>;
    /** Toplam yıldızlar arası sıçrama sayacı (3 sıçramada istasyon stoğunun 1/3'ü yenilenir). */
    sicramaSayaci?: number;
    sonrakiId: number;
    istatistik: { kesilen: number; /** Kör Kuyu maçı ve galibiyeti. */ kuyu?: number; kuyuGalip?: number; /** Uçuş süresi (sn) ve düşme sayısı. */ sure?: number; dusme?: number };
    /** Sahibinin tarayıcı anahtarının SHA-256 özeti; istemciye gitmez. Yoksa pilot sahipsiz. */
    anahtar?: string;
}

/** Pilot seçme ekranında görünen. */
export type PilotOzeti = Pick<Kayit, 'ad' | 'gemi' | 'seviye' | 'han' | 'hikaye' | 'kredi'>;
export const pilotOzeti = ({ ad, gemi, seviye, han, hikaye, kredi }: Kayit): PilotOzeti => ({ ad, gemi, seviye, han, hikaye, kredi });

/** Yeni pilotun gemisi: gerisini açılış verir (Kalkan, yeşil Motor, Çoğaltıcı, Yıldırım; hepsi birlikte sığar). */
const BASLANGIC: [TurId, number, number, number][] = [
    ['lazer', 5, 2, 0],
    ['roket', 4, 0, 1],
    ['motor', 3, 5, 0],
    ['motor', 5, 5, 0],
];

export const acikKareler = (k: Pick<Kayit, 'gemi' | 'bolumler'>): string[] => bolumKareleri(k.gemi, k.bolumler);

/** Aktif Halkanın `dolu` değerini `k.yakit` ile senkronize eder. */
export function yakitEsitle(k: Kayit): void {
    const h = aktifHalka(k.halkalar, k.takiliHalkalar);
    if (!h) {
        const yeni: HalkaParca = { id: `h${k.sonrakiId++}`, tur: 'kervan', dolu: Math.max(0, Math.min(GK.DEPO, k.yakit)) };
        k.halkalar.push(yeni);
        k.takiliHalkalar[0] = yeni.id;
        k.yakit = yeni.dolu;
        return;
    }
    const kap = HALKALAR[h.tur].kap;
    h.dolu = Math.max(0, Math.min(kap, h.dolu));
    k.yakit = h.dolu;
}

/** Aktif Halkanın Öz miktarını delta kadar değiştirir (ve `k.yakit`'i günceller). */
export function yakitDegistir(k: Kayit, delta: number): number {
    const h = aktifHalka(k.halkalar, k.takiliHalkalar);
    if (!h) { yakitEsitle(k); return yakitDegistir(k, delta); }
    const kap = HALKALAR[h.tur].kap;
    h.dolu = Math.max(0, Math.min(kap, h.dolu + delta));
    k.yakit = h.dolu;
    return h.dolu;
}

/** Aktif Halkanın Öz miktarını doğrudan ayarlar. */
export function yakitAyarla(k: Kayit, miktar: number): number {
    const h = aktifHalka(k.halkalar, k.takiliHalkalar);
    if (!h) { yakitEsitle(k); return yakitAyarla(k, miktar); }
    const kap = HALKALAR[h.tur].kap;
    h.dolu = Math.max(0, Math.min(kap, miktar));
    k.yakit = h.dolu;
    return h.dolu;
}

export function yeniKayit(ad = 'Pilot'): Kayit {
    const k: Kayit = {
        surum: 13, karar: {}, ad, kredi: 0, gemi: 1, seviye: 1, tecrube: 0, bolumler: [], kapsul: [],
        parcalar: [], izgara: [], cubuk: [],
        halkalar: [{ id: 'h1', tur: 'kervan', dolu: HALKALAR.kervan.kap }],
        takiliHalkalar: ['h1'],
        han: HANLAR[0].kod, yakit: HALKALAR.kervan.kap, aranan: 0,
        hikaye: 0, maden: bosKese(), gorev: {}, atlas: [], kontratlar: [], sonrakiId: 2, istatistik: { kesilen: 0 },
    };
    for (const [tur] of BASLANGIC) parcaEkle(k, tur, 0);
    baslangicDiz(k);
    return k;
}

function baslangicDiz(k: Kayit): void {
    for (const [tur, x, y, r] of BASLANGIC) {
        const takili = new Set(k.izgara.map(z => z.p));
        const p = k.parcalar.filter(q => q.tur === tur && !takili.has(q.id)).sort((a, b) => b.n - a.n)[0];
        if (p) yerlestir(k, { p: p.id, x, y, r });
    }
    cubukDuzelt(k);
}

/** Zar yalnız silah ve gövdede anlamlı (silah hasarı, gövde değeri). */
const zarliMi = (tur: TurId) => TURLER[tur].sinif === 'silah' || TURLER[tur].sinif === 'govde';

/**
 * Yeni parça. `opts.zar` verilirse (düşen/alınan) değer zarı ve silahsa gömülü
 * taşlar zarlanır; verilmezse temiz: zar 100, taş yok (başlangıç gemisi, GOD, denetim).
 */
export function parcaEkle(k: Kayit, tur: TurId, n: Nadirlik, opts?: { zar?: () => number; essiz?: string; taslar?: DestekTur[] }): Parca {
    const essizId = opts?.essiz && essizVarMi(opts.essiz) ? opts.essiz : undefined;
    const gercekTur = essizId ? ESSIZLER[essizId].tur : tur;
    const gercekN = essizId ? (4 as Nadirlik) : n;
    const p: Parca = { id: `p${k.sonrakiId++}`, tur: gercekTur, n: gercekN };
    if (essizId) p.essiz = essizId;
    if (zarliMi(gercekTur)) p.zar = opts?.zar ? zarAt(opts.zar) : 100;
    if (TURLER[gercekTur].sinif === 'silah') {
        p.taslar = opts?.taslar
            ? [...opts.taslar]
            : opts?.zar ? gomuluTasZarla(opts.zar, gercekTur as SilahTur, gercekN) : [];
    }
    k.parcalar.push(p);
    return p;
}

/** Kayıttan gelen parçanın yeni alanlarını süzer (eski kayıtta hiçbiri yok: dokunmaz). */
function parcaTemizle(ham: Partial<Parca> & { id: string; tur: TurId }): Parca {
    const p: Parca = { id: ham.id, tur: ham.tur, n: sayi(ham.n, 0, 0, 4) as Nadirlik };
    const zMin = ham.muhurlu ? 65 : ZAR_MIN, zMax = ham.muhurlu ? 130 : ZAR_MAX;
    if (ham.zar !== undefined && zarliMi(p.tur)) p.zar = sayi(ham.zar, 100, zMin, zMax);
    if (Array.isArray(ham.taslar) && TURLER[p.tur].sinif === 'silah') {
        const ts = ham.taslar.filter((t): t is DestekTur => turVarMi(t) && TURLER[t].sinif === 'destek' && !TURLER[t].evrensel);
        p.taslar = [...new Set(ts)].slice(0, 3);
    }
    const kal = sayi(ham.kalite, 0, 0, KALITE_MAX);
    if (kal > 0) p.kalite = kal;
    const ezTrim = typeof ham.essiz === 'string' ? ham.essiz.trim() : '';
    if (essizVarMi(ezTrim)) p.essiz = ezTrim;
    if (ham.muhurlu) p.muhurlu = 1;
    if (Array.isArray(ham.ozelSekil)) {
        const hs = ham.ozelSekil.filter((h): h is Hucre => Array.isArray(h) && h.length === 2
            && h.every(v => Number.isInteger(v) && v >= 0 && v <= 5));
        const tekil = [...new Map(hs.map(([x, y]): [string, Hucre] => [`${x},${y}`, [x, y]])).values()];
        if (sekilGecerliMi(tekil)) p.ozelSekil = tekil;
    }
    return p;
}

export function halkaEkle(k: Kayit, tur: HalkaTur, dolu?: number): HalkaParca {
    const kap = HALKALAR[tur].kap;
    const h: HalkaParca = {
        id: `h${k.sonrakiId++}`,
        tur,
        dolu: dolu === undefined ? kap : Math.max(0, Math.min(kap, dolu)),
    };
    k.halkalar.push(h);
    return h;
}

const sayi = (v: unknown, varsayilan: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : varsayilan;

const ondalikSayi = (v: unknown, varsayilan: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : varsayilan;

/** surum 2-10 kayıtlarındaki beş geminin bugünkü karşılığı ve gemiyle birlikte geri verilen Kredi. */
const ESKI_GEMI: Record<number, { yeni: number; kredi: number }> = {
    1: { yeni: 1, kredi: 0 }, 2: { yeni: 2, kredi: 3_500 }, 3: { yeni: 2, kredi: 5_500 }, 4: { yeni: 4, kredi: 7_500 }, 5: { yeni: 5, kredi: 10_000 },
};
const ESKI_SEMA_KREDI = 500;

/** Parçaları boş ızgaraya dizer: silah, motor, kalkan, zırh, destek sırasıyla en iyi yerine; sığmayan ambarda kalır. Takılanların sayısı. */
export function yenidenDiz(k: Kayit, idler: readonly string[]): number {
    const sira = (p: Parca) => ['lazer', 'silah', 'motor', 'kalkan', 'zirh'].indexOf(p.tur === 'lazer' || TURLER[p.tur].sinif === 'govde' ? p.tur : TURLER[p.tur].sinif) >>> 0;
    k.izgara = [];
    const acik = acikKareler(k);
    for (const p of k.parcalar.filter(q => idler.includes(q.id)).sort((a, b) => sira(a) - sira(b) || b.n - a.n)) {
        const destek = TURLER[p.tur].sinif === 'destek';
        let en: Yerlesim | null = null, puan = destek ? 0 : -Infinity;
        for (let r = 0; r < 4; r++) for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
            const yer = { p: p.id, x, y, r };
            if (!sigarMi(k.gemi, k.parcalar, k.izgara, yer, acik)) continue;
            const v = destek ? yapiHesapla(k.gemi, k.parcalar, [...k.izgara, yer], acik, k.cubuk).baglar.filter(([d]) => d === p.id).length
                : kendiYuvasi(p.tur) ? yuvaCarpani(k.gemi, p.tur, yerlesimHucreleri(p, yer))
                : -yerlesimHucreleri(p, yer).filter(([a, b]) => kareYuvasi(k.gemi, a, b)).length;
            if (v > puan) { puan = v; en = yer; }
        }
        if (en) k.izgara.push(en);
    }
    cubukDuzelt(k);
    return k.izgara.length;
}

/** Diskten/ağdan gelen kaydı onarır; eski sürümü parça, Kredi ve Halka kaybetmeden taşır. */
export function kayitDuzelt(ham: unknown, ad = 'Pilot'): Kayit {
    if (!ham || typeof ham !== 'object') return yeniKayit(ad);
    const h = ham as Partial<Omit<Kayit, 'surum'>> & {
        surum?: number; muhur?: number; acilan?: unknown; acikGemiler?: unknown; semalar?: unknown;
    };
    const keseOku = (v: Partial<MadenKesesi> | undefined): MadenKesesi => {
        const kese = bosKese();
        for (const t of MADEN_TURLERI) kese[t] = sayi(v?.[t], 0, 0, 1e6);
        return kese;
    };
    let hikaye = 0, serbest: 1 | undefined;
    const surum = h.surum ?? 1, eskiGemi = surum < 11;
    const gemiId = eskiGemi ? (ESKI_GEMI[sayi(h.gemi, 1, 1, 5)]).yeni : gemiTanim(sayi(h.gemi, 1, 1, 5)).id;
    if (surum >= 10) {
        const sira = sayi(h.hikaye, 0, 0, 99);
        hikaye = surum >= 13 ? Math.min(ADIMLAR.length - 1, sira) : adimNo(ESKI_ADIMLAR_12[Math.min(ESKI_ADIMLAR_12.length - 1, sira)]);
        if (h.serbest) serbest = 1;
    } else if (surum === 9) {
        const eski9 = sayi(h.hikaye, 0, 0, 99);
        const kod9 = ESKI_ADIMLAR_9[Math.min(ESKI_ADIMLAR_9.length - 1, eski9)];
        hikaye = adimNo(kod9 === 'ekli' ? 'cekirdek' : kod9);
        if (h.serbest) serbest = 1;
    } else if (surum === 8) {
        const eski8 = sayi(h.hikaye, 0, 0, 99);
        if (eski8 >= 14) {
            hikaye = adimNo(ESKI_ADIMLAR_8[Math.min(ESKI_ADIMLAR_8.length - 1, eski8)]);
            if (h.serbest) serbest = 1;
        }
    } else if (surum === 7) {
        const eski7 = sayi(h.hikaye, 0, 0, 99);
        if (eski7 >= 9) {
            hikaye = adimNo(ESKI_ADIMLAR_7[Math.min(ESKI_ADIMLAR_7.length - 1, eski7)]);
            if (h.serbest) serbest = 1;
        }
    } else {
        const eski = sayi(h.hikaye, 0, 0, 99) + (surum >= 5 ? 0 : 5);
        if (eski >= 5) {
            hikaye = adimNo(ESKI_ADIMLAR[Math.min(ESKI_ADIMLAR.length - 1, eski)]);
            serbest = 1;
        }
    }
    // Açılışın ortasındaki eski pilot yeni gemiyle baştan başlar: dersler o gemiyi anlatıyor
    if (eskiGemi && acilista(hikaye)) {
        const yeni = yeniKayit(typeof h.ad === 'string' && h.ad.trim() ? h.ad.trim().slice(0, 16) : ad);
        if (typeof h.anahtar === 'string' && /^[0-9a-f]{64}$/.test(h.anahtar)) yeni.anahtar = h.anahtar;
        return yeni;
    }
    const k: Kayit = {
        surum: 13,
        ...(serbest ? { serbest } : {}),
        ...(h.harita ? { harita: 1 as const } : {}),
        ad: typeof h.ad === 'string' && h.ad.trim() ? h.ad.trim().slice(0, 16) : ad,
        kredi: sayi(h.kredi, 0, 0, 1e9),
        gemi: gemiId,
        seviye: sayi(h.seviye, 1, 1, 9_999),
        tecrube: ondalikSayi(h.tecrube, 0, 0, 1e6),
        bolumler: [],
        kapsul: (Array.isArray(h.kapsul) ? h.kapsul : []).map(v => sayi(v, 0, 0, 9_999)).filter(v => v > 1).slice(-KAPSUL_TAVAN),
        ...(eskiGemi || h.tasindi ? { tasindi: 1 as const } : {}),
        parcalar: [],
        izgara: [],
        cubuk: [],
        halkalar: [],
        takiliHalkalar: [],
        han: typeof h.han === 'string' && acikHan(HANLAR.find(x => x.kod === h.han) ?? null, typeof h.karar?.isiklar === 'string' ? isiklar(h) : []) ? h.han : HANLAR[0].kod,
        yakit: ondalikSayi(h.yakit, GK.DEPO, 0, 200),
        aranan: sayi(h.aranan, 0, 0, 3600),
        hikaye,
        karar: Object.fromEntries(Object.entries(h.karar ?? {}).filter(([a, v]) => a.length < 20 && typeof v === 'string' && v.length < 120)),
        maden: keseOku(h.maden),
        gorev: Object.fromEntries(Object.entries(h.gorev ?? {}).filter(([kod, v]) => GOREVLER.some(q => q.kod === kod) && (v === 1 || v === 2))),
        atlas: [...new Set(Array.isArray(h.atlas) ? h.atlas : [])].filter(q => YILDIZLAR.some(y => y.kind === q)),
        kontratlar: Array.isArray(h.kontratlar)
            ? h.kontratlar.filter((c): c is Kontrat => !!c && typeof c.kod === 'string' && typeof c.baslik === 'string' && (c.durum === 'aktif' || c.durum === 'tamam')
                // Karşılaşması artık o sistemde olmayan eski kayıt hiç bitmezdi
                && (c.hedefTur !== 'obj' || c.durum === 'tamam' || (!!sistemBul(c.sistem) && (sistemKarsilasmalari(sistemBul(c.sistem)!) as string[]).includes(c.hedefId ?? '')))).slice(0, 3)
                .map(c => { const s = c.hedefTur === 'boss' ? sistemBul(c.sistem) : null; return s ? { ...c, ...bossKaydi(s.tohum) } : c; })
            : [],
        sonrakiId: sayi(h.sonrakiId, 1, 1, 1e9),
        istatistik: { kesilen: sayi(h.istatistik?.kesilen, 0, 0, 1e12), sure: Math.round(ondalikSayi(h.istatistik?.sure, 0, 0, 1e9)), dusme: sayi(h.istatistik?.dusme, 0, 0, 1e6), ...(h.istatistik?.kuyu ? { kuyu: sayi(h.istatistik.kuyu, 0, 0, 1e6), kuyuGalip: sayi(h.istatistik.kuyuGalip, 0, 0, 1e6) } : {}) },
    };
    if ((h.surum ?? 1) < 6) k.maden.oniks += sayi(h.muhur, 0, 0, 999) * ASIRI_ONIKS;
    if (typeof h.anahtar === 'string' && /^[0-9a-f]{64}$/.test(h.anahtar)) k.anahtar = h.anahtar;

    if (eskiGemi) {
        // Gemiler ve şemalar Krediye döner; eski gemi iki kanat kadar daha genişti, açılmış fazlası Bıçak ve Top olur
        const gemiler = new Set([k.gemi === 1 ? 1 : sayi(h.gemi, 1, 1, 5), ...(Array.isArray(h.acikGemiler) ? h.acikGemiler : [])]);
        for (const g of gemiler) k.kredi += ESKI_GEMI[g as number]?.kredi ?? 0;
        for (const n of Object.values((h.semalar ?? {}) as Record<string, unknown>)) k.kredi += sayi(n, 0, 0, 999) * ESKI_SEMA_KREDI;
        const plaka = (Array.isArray(h.parcalar) ? h.parcalar : []).filter(p => (p?.tur as string) === 'plaka').length;
        const kare = Object.values((h.acilan ?? {}) as Record<string, unknown>).reduce<number>((n, l) => n + (Array.isArray(l) ? new Set(l.filter(q => typeof q === 'string')).size : 0), 0);
        k.seviye = Math.min(20, 3 + Math.max(0, hikaye - adimNo('yagma')) + kare + plaka);
        k.bolumler = kare + plaka >= 12 ? ['kanat', 'bicak', 'top'] : kare + plaka >= 6 ? ['kanat', 'bicak'] : ['kanat'];
    } else if (surum === 11) {
        // Tek tek açılmış kareler: kanat açtıysa kanatları, on dört kareyi geçtiyse hepsi; gerisi Krediye ve kapsüle döner
        const l = (Array.isArray(h.acilan) ? h.acilan : []).filter((s): s is string => typeof s === 'string'), kanat = l.some(s => Number(s.split(',')[1]) >= 7 && [0, 1, 8, 9].includes(Number(s.split(',')[0])));
        k.bolumler = l.length >= 14 ? ['kanat', 'bicak', 'top'] : kanat ? ['kanat'] : [];
        if (l.length < 14) k.kredi += l.length * 250;
        for (let sv = Math.max(2, k.seviye - 4); sv <= k.seviye; sv++) k.kapsul.push(sv);
    } else {
        // Sıra bozulmaz: Bıçak ve Top ancak Kanatlardan sonra
        const l = (Array.isArray(h.bolumler) ? h.bolumler : []).filter(bolumVarMi);
        if (l.includes('kanat')) k.bolumler = ['kanat', ...[...new Set(l)].filter(b => b !== 'kanat')];
    }

    const gorulen = new Set<string>();
    const yeniMi = (id: unknown): id is string => {
        if (typeof id !== 'string' || gorulen.has(id)) return false;
        gorulen.add(id);
        const no = Number(id.slice(1));
        if (Number.isFinite(no)) k.sonrakiId = Math.max(k.sonrakiId, no + 1);
        return true;
    };
    const parcaListesi = (l: unknown): Parca[] => (Array.isArray(l) ? l as Parca[] : []).filter(p => p && turVarMi(p.tur) && yeniMi(p.id)).map(parcaTemizle);
    const halkaTemizle = (p: HalkaParca): HalkaParca => ({ id: p.id, tur: p.tur, dolu: ondalikSayi(p.dolu, HALKALAR[p.tur].kap, 0, HALKALAR[p.tur].kap), superSarj: p.superSarj ? 1 : 0 });
    const halkaListesi = (l: unknown): HalkaParca[] => (Array.isArray(l) ? l as HalkaParca[] : []).filter(p => p && halkaTurVarMi(p.tur) && yeniMi(p.id)).map(halkaTemizle);
    k.parcalar = parcaListesi(h.parcalar);
    // Halkalar (surum 4 ve sonrası; eski surum 1/2/3 kayıtlarda yakit → kervan halkası!)
    k.halkalar = halkaListesi(h.halkalar);
    // Eski kayıtta uzayda kalmış enkaz ambara döner: artık ölünce hiçbir şey düşmez. Çakışan kimlik yenilenir.
    const dy = (h as { dusen?: { parcalar?: unknown; halkalar?: unknown; maden?: Partial<MadenKesesi> } }).dusen;
    if (dy && typeof dy === 'object') {
        const tasi = <T extends { id: string }>(q: T, on: string): T => (yeniMi(q.id) ? q : { ...q, id: `${on}${k.sonrakiId++}` });
        const dizi = <T>(l: unknown) => (Array.isArray(l) ? l : []) as T[];
        k.parcalar.push(...dizi<Parca>(dy.parcalar).filter(q => q && turVarMi(q.tur)).map(q => parcaTemizle(tasi(q, 'p'))));
        k.halkalar.push(...dizi<HalkaParca>(dy.halkalar).filter(q => q && halkaTurVarMi(q.tur)).map(q => halkaTemizle(tasi(q, 'h'))));
        const m = keseOku(dy.maden);
        for (const t of MADEN_TURLERI) k.maden[t] += m[t];
    }
    if (k.halkalar.length === 0) {
        k.halkalar.push({ id: `h${k.sonrakiId++}`, tur: 'kervan', dolu: Math.max(0, Math.min(HALKALAR.kervan.kap, k.yakit)) });
    }
    const takiliH = Array.isArray(h.takiliHalkalar) ? h.takiliHalkalar[0] : null;
    k.takiliHalkalar = [k.halkalar.find(x => x.id === takiliH)?.id ?? k.halkalar[0].id];
    yakitEsitle(k);

    if (Array.isArray(h.cubuk)) k.cubuk = h.cubuk.slice(0, CUBUK_BOYU).map(id => (typeof id === 'string' ? id : null));
    const hamIzgara = (Array.isArray(h.izgara) ? h.izgara : []).filter(y => y && typeof y.p === 'string');
    if (surum < 2 || surum > 13) baslangicDiz(k);
    else if (eskiGemi) {
        const takili = hamIzgara.map(y => y.p);
        if (surum === 2) takili.push(parcaEkle(k, 'kalkan', 0).id);   // o sürümde ikinci Kalkan yoktu
        yenidenDiz(k, takili);
    } else {
        for (const y of hamIzgara) {
            const yeni: Yerlesim = { p: y.p, x: sayi(y.x, 0, 0, 20), y: sayi(y.y, 0, 0, 20), r: sayi(y.r, 0, 0, 3) };
            if (!k.izgara.some(z => z.p === y.p) && sigarMi(k.gemi, k.parcalar, k.izgara, yeni, acikKareler(k))) k.izgara.push(yeni);
        }
        cubukDuzelt(k);
    }
    k.sicramaSayaci = sayi(h.sicramaSayaci, 0, 0, 1e7);
    const ilan = (Array.isArray(h.ilanlar) ? h.ilanlar : []).filter(q => q && q.parca && turVarMi(q.parca.tur) && yeniMi(q.parca.id) && MADEN_TURLERI.includes(q.maden) && typeof q.han === 'string').slice(0, 4);
    if (ilan.length) k.ilanlar = ilan.map(q => ({ parca: parcaTemizle(q.parca), maden: q.maden, adet: sayi(q.adet, 1, 1, 9_999), han: q.han }));
    if (h.ilanT) k.ilanT = ondalikSayi(h.ilanT, 0, 0, 1e12);
    if (h.istasyonlar && typeof h.istasyonlar === 'object') {
        const ist: Record<string, IstasyonKaydi> = {};
        for (const [kod, v] of Object.entries(h.istasyonlar as Record<string, unknown>)) {
            if (!v || typeof v !== 'object') continue;
            const o = v as Record<string, unknown>;
            const alinan = Array.isArray(o.alinan)
                ? [...new Set(o.alinan.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 3))]
                : [];
            const satilan: Parca[] = [];
            if (Array.isArray(o.satilan)) {
                for (const sp of o.satilan.slice(0, 6)) {
                    if (!sp || typeof sp !== 'object' || typeof (sp as Parca).id !== 'string' || !turVarMi((sp as Parca).tur)) continue;
                    satilan.push(parcaTemizle(sp as Parca));
                }
            }
            ist[kod] = {
                donem: sayi(o.donem, 0, 0, 1e6),
                alinan,
                satilan,
                sicrama: sayi(o.sicrama, 0, 0, 1e7),
            };
        }
        k.istasyonlar = ist;
    }
    return k;
}

export const kopya = (k: Kayit): Kayit => JSON.parse(JSON.stringify(k));

// ---------------------------------------------------------------- gemi & halka işlemleri

/** Gövde değiştirmenin bedeli; ilk seçim bedava. */
export const HANEDAN_DEGISIM = 20_000;

/** Gövdeyi bir hanedandan alır. Kareler aynı yerde durur: hiçbir parça oynamaz, açılmış kare kaybolmaz. */
export function hanedanSec(k: Kayit, h: HanedanId): { tamam: boolean; neden?: string } {
    const { gemi, ad } = HANEDANLAR[h], bedel = k.gemi === 1 ? 0 : HANEDAN_DEGISIM;
    if (k.gemi === gemi) return { tamam: false, neden: `${ad} gövdesi zaten takılı` };
    if (k.kredi < bedel) return { tamam: false, neden: `${bedel.toLocaleString('tr-TR')} Kredi gerekli` };
    k.kredi -= bedel;
    k.gemi = gemi;
    return { tamam: true };
}

/** Bekleyen ilk kapsülden `i`. parçayı alır; kapsül gider. */
export function kapsulAc(k: Kayit, i: number): Parca | null {
    const z = k.kapsul.length ? kapsulIcerigi(k.ad, k.kapsul[0])[i] : undefined;
    if (!z) return null;
    k.kapsul.shift();
    return parcaEkle(k, z.tur, z.n, { zar: zarci(z.tohum) });
}

/** Sahip olunan Halkayı takar. */
export function halkaTak(k: Kayit, halkaId: string): boolean {
    if (!k.halkalar.some(h => h.id === halkaId)) return false;
    k.takiliHalkalar = [halkaId];
    yakitEsitle(k);
    return true;
}

/** Co-op Halka aktarımı: kaynak pilotun yedek (takılı olmayan) Halkasını hedef pilota aktarır. */
export function halkaAktar(kaynak: Kayit, hedef: Kayit, halkaId: string): HalkaParca | null {
    if (kaynak.takiliHalkalar.includes(halkaId)) return null;
    const idx = kaynak.halkalar.findIndex(h => h.id === halkaId);
    if (idx < 0) return null;
    const [h] = kaynak.halkalar.splice(idx, 1);
    const yeni: HalkaParca = { id: `h${hedef.sonrakiId++}`, tur: h.tur, dolu: h.dolu, superSarj: h.superSarj };
    hedef.halkalar.push(yeni);
    return yeni;
}

// ---------------------------------------------------------------- parça & ızgara işlemleri

const silahMi = (k: Kayit, pid: string) => {
    const p = k.parcalar.find(x => x.id === pid);
    return !!p && TURLER[p.tur].sinif === 'silah';
};

const lazerMi = (k: Kayit, pid: string) => k.parcalar.find(x => x.id === pid)?.tur === 'lazer';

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

export function cubukDegistir(k: Kayit, i: number, j: number): boolean {
    if (!Number.isInteger(i) || !Number.isInteger(j) || i === j || i < 1 || j < 1 || i >= CUBUK_BOYU || j >= CUBUK_BOYU) return false;
    [k.cubuk[i], k.cubuk[j]] = [k.cubuk[j], k.cubuk[i]];
    return true;
}

export function lazerSec(k: Kayit, pid: string): boolean {
    if (k.cubuk[0] === pid || !takiliMi(k, pid) || !lazerMi(k, pid)) return false;
    k.cubuk[0] = pid;
    return true;
}

/** Parçayı takar; yerindeki parçalar ambara iner. Yuvaların dışına taşan takılmaz. */
export function yerlestir(k: Kayit, y: Yerlesim): boolean {
    const temiz: Yerlesim = { p: y.p, x: Math.floor(y.x), y: Math.floor(y.y), r: ((Math.floor(y.r) % 4) + 4) % 4 };
    const ust = cakisanlar(k.gemi, k.parcalar, k.izgara, temiz, acikKareler(k));
    if (!ust) return false;
    k.izgara = k.izgara.filter(z => z.p !== temiz.p && !ust.includes(z.p));
    k.izgara.push(temiz);
    cubukDuzelt(k);
    return true;
}

export function kaldir(k: Kayit, pid: string): boolean {
    const once = k.izgara.length;
    k.izgara = k.izgara.filter(z => z.p !== pid);
    cubukDuzelt(k);
    return k.izgara.length !== once;
}

export const takiliMi = (k: Kayit, pid: string) => k.izgara.some(z => z.p === pid);

/** Birleştirme ekranının bir satırı: aynı tür ve renkteki parçalar. `secilen` üç parça değilse eksik var demektir. */
export interface Uclu { tur: TurId; n: Nadirlik; adet: number; secilen: Parca[]; takili: boolean; bedel: number; zar?: number; kalite: number }

/**
 * Birleşebilecek parçalar, hazır üçlüler önce. Seçim: en iyi verimli parça ve en zayıf ikisi (üçünün en iyisi sonuca geçer).
 * Takılı parçaya ancak ambardakiler yetmezse dokunulur; çıkan parça onun yerine oturur.
 */
export function ucluler(k: Kayit): Uclu[] {
    const gruplar = new Map<string, Parca[]>();
    for (const p of k.parcalar) {
        if (p.n >= 4 || p.muhurlu || p.essiz) continue;
        const a = `${p.tur}|${p.n}`;
        (gruplar.get(a) ?? gruplar.set(a, []).get(a)!).push(p);
    }
    const deger = (p: Parca) => (p.zar ?? 100) + (p.kalite ?? 0);
    return [...gruplar.values()].filter(l => l.length > 1).map(l => {
        const bos = l.filter(p => !takiliMi(k, p.id)).sort((a, b) => deger(b) - deger(a)), dolu = l.filter(p => takiliMi(k, p.id)).sort((a, b) => deger(a) - deger(b));
        const secilen = bos.length >= 3 ? [bos[0], ...bos.slice(-2)] : [...bos, ...dolu.slice(0, 3 - bos.length)];
        return {
            tur: l[0].tur, n: l[0].n, adet: l.length, secilen, takili: secilen.some(p => takiliMi(k, p.id)), bedel: BIRLESTIRME_BEDELI[l[0].n],
            zar: l[0].zar === undefined ? undefined : Math.max(...secilen.map(p => p.zar ?? 100)), kalite: Math.max(...secilen.map(p => p.kalite ?? 0)),
        };
    }).sort((a, b) => Number(b.secilen.length === 3) - Number(a.secilen.length === 3) || b.n - a.n || b.adet - a.adet || a.tur.localeCompare(b.tur));
}

/** Gri ve Yeşil üçlülerin hepsi, takılılara dokunmadan; Kredi bitince durur. Kaç kez birleştiğini ve toplam bedeli verir. */
export function hepsiniBirlestir(k: Kayit, zar: () => number): { kez: number; bedel: number } {
    let kez = 0, bedel = 0;
    for (;;) {
        const u = ucluler(k).filter(q => q.n <= 1 && q.secilen.length === 3 && !q.takili && k.kredi >= q.bedel).sort((a, b) => a.n - b.n)[0];
        if (!u) return { kez, bedel };
        const r = birlestir(k, u.secilen[0].id, k.kredi, zar, [u.secilen[1].id, u.secilen[2].id]);
        if (!r.tamam) return { kez, bedel };
        k.kredi -= r.bedel;
        bedel += r.bedel;
        kez++;
    }
}


export function birlestir(
    k: Kayit, pid: string, kredi = k.kredi, zar: () => number = Math.random, ekstraPids?: [string, string],
): { tamam: boolean; bedel: number; yeni?: Parca } {
    const p = k.parcalar.find(x => x.id === pid);
    if (!p || p.n >= 4 || p.muhurlu) return { tamam: false, bedel: 0 };
    const bedel = BIRLESTIRME_BEDELI[p.n];
    if (kredi < bedel) return { tamam: false, bedel };
    let gidenler: Parca[];
    if (ekstraPids) {
        const p2 = k.parcalar.find(x => x.id === ekstraPids[0]);
        const p3 = k.parcalar.find(x => x.id === ekstraPids[1]);
        if (!p2 || !p3 || p2.id === p.id || p3.id === p.id || p2.id === p3.id) return { tamam: false, bedel };
        if (p2.tur !== p.tur || p3.tur !== p.tur || p2.n !== p.n || p3.n !== p.n || p2.muhurlu || p3.muhurlu) return { tamam: false, bedel };
        gidenler = [p, p2, p3];
    } else {
        const ayni = k.parcalar.filter(x => x.tur === p.tur && x.n === p.n && !x.muhurlu)
            .sort((a, b) => Number(takiliMi(k, a.id)) - Number(takiliMi(k, b.id)));
        if (ayni.length < 3) return { tamam: false, bedel };
        gidenler = [p, ...ayni.filter(x => x.id !== p.id)].slice(0, 3);
    }
    const giden = new Set(gidenler.map(g => g.id));
    const yer = k.izgara.find(z => giden.has(z.p));
    const tus = k.cubuk.findIndex(id => id !== null && giden.has(id));
    k.parcalar = k.parcalar.filter(x => !giden.has(x.id));
    k.izgara = k.izgara.filter(z => !giden.has(z.p));
    const yeni = parcaEkle(k, p.tur, (p.n + 1) as Nadirlik);
    // Üçünün en iyi zarı ve kalitesi kalır; taşlar yeni renge göre yeniden zarlanır.
    if (yeni.zar !== undefined) yeni.zar = Math.max(...gidenler.map(g => g.zar ?? 100));
    const kal = Math.max(...gidenler.map(g => g.kalite ?? 0));
    if (kal > 0) yeni.kalite = kal;
    if (yeni.taslar) yeni.taslar = gomuluTasZarla(zar, yeni.tur as SilahTur, yeni.n);
    if (yer && yerlestir(k, { ...yer, p: yeni.id }) && tus >= 0) {
        const eski = k.cubuk.indexOf(yeni.id);
        if (tus === 0) k.cubuk[0] = yeni.id;
        else if (eski > 0 && eski !== tus) cubukDegistir(k, eski, tus);
    }
    cubukDuzelt(k);
    return { tamam: true, bedel, yeni };
}

export function sat(k: Kayit, pid: string): number {
    const p = k.parcalar.find(x => x.id === pid);
    if (!p || takiliMi(k, pid)) return 0;
    k.parcalar = k.parcalar.filter(x => x.id !== pid);
    return satisFiyati(p);
}

export const ambar = (k: Kayit) => k.parcalar.filter(p => !takiliMi(k, p.id));

// ---------------------------------------------------------------- Laboratuvar: ayrıştır

export interface OcakSonuc { tamam: boolean; neden?: string; oz?: number; kredi?: number; parca?: Parca }

/** Ayrıştır: modül gider, Öz aktif Halkaya; depo taşarsa taşan her Öz 15 Kredi olur. */
export function sok(k: Kayit, pid: string): OcakSonuc {
    const p = k.parcalar.find(x => x.id === pid);
    if (!p) return { tamam: false, neden: 'Modül yok' };
    if (takiliMi(k, pid)) return { tamam: false, neden: 'Önce gemiden çıkar' };
    yakitEsitle(k);   // k.yakit aktif Halkanın aynası olsun
    k.parcalar = k.parcalar.filter(x => x.id !== pid);
    const oz = SOK_OZ[p.n], once = k.yakit;
    const eklenen = yakitDegistir(k, oz) - once;
    const kredi = Math.round((oz - eklenen) * SOK_TASMA_KREDI);
    k.kredi += kredi;
    return { tamam: true, oz: eklenen, kredi };
}

// ---------------------------------------------------------------- Laboratuvar: her maden kartın tek satırını değiştirir

/** Madeni harcar; yetmezse nedenini döner. İşlemin son denetimi: buradan sonra geri dönüş yok. */
function harca(k: Kayit, tur: MadenTur, n: number): string | null {
    if (n <= 0) return 'Bu renkte yapılamaz';
    if (k.maden[tur] < n) return `${n} ${MADENLER[tur].ad} gerek`;
    k.maden[tur] -= n;
    return null;
}

/** Laboratuvarda işlenebilen modül; takılı olan da olur. */
function islenir(k: Kayit, pid: string): Parca | string {
    const p = k.parcalar.find(x => x.id === pid);
    return !p ? 'Modül yok' : p.muhurlu ? 'Bu modül işlenmez' : p;
}

/** Takılı parçanın şekli ya da türü değişti: yerine sığmıyorsa ambara iner. */
function yerineOtur(k: Kayit, pid: string): void {
    const y = k.izgara.find(z => z.p === pid);
    if (y && !sigarMi(k.gemi, k.parcalar, k.izgara.filter(z => z.p !== pid), y, acikKareler(k))) kaldir(k, pid);
    cubukDuzelt(k);
}

/** Kükürt: kalibrasyon +2 (en çok 20). */
export function kalibreEt(k: Kayit, pid: string): OcakSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    if ((p.kalite ?? 0) >= KALITE_MAX) return { tamam: false, neden: 'Kalibrasyon en üstte' };
    if (k.kredi < BILE_KREDI) return { tamam: false, neden: `${BILE_KREDI} Kredi gerek` };
    const neden = harca(k, 'kukurt', kalibreBedeli(p.kalite ?? 0));
    if (neden) return { tamam: false, neden };
    k.kredi -= BILE_KREDI;
    p.kalite = Math.min(KALITE_MAX, (p.kalite ?? 0) + BILE_ADIM);
    return { tamam: true, parca: p };
}

/** Bakır: aynı sınıftan başka bir türe döner; rengi, verimi, kalibrasyonu kalır. */
export function donustur(k: Kayit, pid: string, seviye: number, zar: () => number): OcakSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    const eski = TURLER[p.tur];
    if (p.essiz || eski.agirlik === 0) return { tamam: false, neden: 'Bu modülün türü değişmez' };
    const aday = Object.values(TURLER).filter(t => t.sinif === eski.sinif && t.agirlik > 0 && t.id !== p.tur && t.seviye <= Math.max(2, seviye) && (t.minNadirlik ?? 0) <= p.n && !!t.evrensel === !!eski.evrensel);
    if (!aday.length) return { tamam: false, neden: 'Dönüşecek tür yok' };
    const neden = harca(k, 'bakir', BEDEL.donustur[p.n]);
    if (neden) return { tamam: false, neden };
    p.tur = aday[Math.floor(zar() * aday.length) % aday.length].id;
    delete p.ozelSekil;
    if (eski.sinif === 'silah') p.taslar = gomuluTasZarla(zar, p.tur as SilahTur, p.n);
    yerineOtur(k, pid);
    return { tamam: true, parca: p };
}

/** Yakut: rengi bir üste çıkar; dahili modülleri kalır, yeni renkte açılan yuva dolar. */
export function yukselt(k: Kayit, pid: string, zar: () => number): OcakSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    if (p.n >= 4) return { tamam: false, neden: 'En üst renkte' };
    if (k.kredi < BIRLESTIRME_BEDELI[p.n]) return { tamam: false, neden: `${BIRLESTIRME_BEDELI[p.n]} Kredi gerek` };
    const neden = harca(k, 'yakut', BEDEL.yukselt[p.n]);
    if (neden) return { tamam: false, neden };
    k.kredi -= BIRLESTIRME_BEDELI[p.n];
    p.n = (p.n + 1) as Nadirlik;
    if (TURLER[p.tur].sinif === 'silah') {
        const eski = p.taslar ?? [], yeni = gomuluTasZarla(zar, p.tur as SilahTur, p.n);
        p.taslar = [...eski, ...yeni.filter(t => !eski.includes(t))].slice(0, Math.max(eski.length, yeni.length));
    }
    return { tamam: true, parca: p };
}

/** Elmas: verim yeniden ayarlanır, hep başka bir sayı gelir. */
export function verimle(k: Kayit, pid: string, zar: () => number): OcakSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    if (!zarliMi(p.tur)) return { tamam: false, neden: 'Bu modülün verimi yok' };
    const neden = harca(k, 'elmas', BEDEL.verim[p.n]);
    if (neden) return { tamam: false, neden };
    const eski = p.zar ?? 100;
    for (let i = 0; i < 16 && (p.zar ?? 100) === eski; i++) p.zar = zarAt(zar);
    if (p.zar === eski) p.zar = eski >= ZAR_MAX ? eski - 1 : eski + 1;
    return { tamam: true, parca: p };
}

/** Kobalt: silahın dahili modülleri yenilenir, hep başkası gelir. */
export function dahiliYenile(k: Kayit, pid: string, zar: () => number): OcakSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    if (TURLER[p.tur].sinif !== 'silah') return { tamam: false, neden: 'Yalnız silahta dahili modül olur' };
    const neden = harca(k, 'kobalt', BEDEL.dahili[p.n]);
    if (neden) return { tamam: false, neden };
    const sirali = (l: readonly DestekTur[] = []) => [...l].sort().join(), eski = sirali(p.taslar);
    for (let i = 0; i < 16 && sirali(p.taslar) === eski; i++) p.taslar = gomuluTasZarla(zar, p.tur as SilahTur, p.n);
    return { tamam: true, parca: p };
}

/** İridyum: şeklin `al` karesi `koy` yerine taşınır (döndürülmemiş şekil karesi). Kare sayısı değişmez, şekil bölünmez. */
export function sekilTasi(k: Kayit, pid: string, al: Hucre, koy: Hucre): OcakSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    const yeni = sekilTasinmis(parcaSekli(p), al, koy);
    if (!yeni) return { tamam: false, neden: 'Şekil bölünür' };
    const neden = harca(k, 'iridyum', BEDEL.sekil[p.n]);
    if (neden) return { tamam: false, neden };
    p.ozelSekil = yeni;
    yerineOtur(k, pid);
    return { tamam: true, parca: p };
}


export type MuhurSonucTur = 'renk' | 'tas' | 'kucul' | 'risk';
export interface MuhurSonuc { tamam: boolean; neden?: string; sonuc?: MuhurSonucTur; metin?: string; parca?: Parca }

/** Aşırı Yük (geri alınmaz tek atış kumar · 4 eşit sonuç). Takılı modülde de çalışır; şekil sığmazsa ambara iner. */
export function muhurle(
    k: Kayit, pid: string, zar: () => number = Math.random, zorla?: MuhurSonucTur,
): MuhurSonuc {
    const p = islenir(k, pid);
    if (typeof p === 'string') return { tamam: false, neden: p };
    const neden = harca(k, 'oniks', ASIRI_ONIKS);
    if (neden) return { tamam: false, neden };
    p.muhurlu = 1;

    const r = zar();
    const tur: MuhurSonucTur = zorla ?? (r < 0.25 ? 'renk' : r < 0.5 ? 'tas' : r < 0.75 ? 'kucul' : 'risk');
    const silah = TURLER[p.tur].sinif === 'silah';

    if (tur === 'renk') {
        if (p.n < 4) {
            p.n = (p.n + 1) as Nadirlik;
            return { tamam: true, sonuc: 'renk', metin: 'Aşırı Yük: Nadirlik bir kademe yükseldi!', parca: p };
        }
        if (zarliMi(p.tur)) p.zar = Math.max(p.zar ?? 100, ZAR_MAX);
        p.kalite = KALITE_MAX;
        return { tamam: true, sonuc: 'renk', metin: 'Aşırı Yük: Zirve kalibrasyon (+20 & azami verim)!', parca: p };
    }
    if (tur === 'tas') {
        if (silah) {
            const mevcut = new Set(p.taslar ?? []);
            const aday = (Object.keys(DESTEK) as DestekTur[]).filter(dt =>
                !mevcut.has(dt) && !TURLER[dt].evrensel && !TURLER[dt].tetik && !TURLER[dt].lanetli && DESTEK[dt].etkiler(p.tur as SilahTur, false));
            if (aday.length > 0 && (p.taslar?.length ?? 0) < 3) {
                const sec = aday[Math.floor(zar() * aday.length) % aday.length];
                p.taslar = [...(p.taslar ?? []), sec];
                return { tamam: true, sonuc: 'tas', metin: `Aşırı Yük: Dahili ${TURLER[sec].ad} devrede!`, parca: p };
            }
        }
        if (zarliMi(p.tur)) p.zar = Math.min(130, (p.zar ?? 100) + 18);
        else p.kalite = Math.min(KALITE_MAX, (p.kalite ?? 0) + 8);
        return { tamam: true, sonuc: 'tas', metin: 'Aşırı Yük: Öz rezonansı (+%18 verim)!', parca: p };
    }
    if (tur === 'kucul') {
        const kucuk = sekilKucult(parcaSekli(p), zar);
        if (kucuk) {
            p.ozelSekil = kucuk;
            return { tamam: true, sonuc: 'kucul', metin: `Büyük İkramiye! Modül ${kucuk.length} kareye sıkıştırıldı!`, parca: p };
        }
        if (zarliMi(p.tur)) p.zar = Math.min(130, (p.zar ?? 100) + 15);
        return { tamam: true, sonuc: 'kucul', metin: 'Aşırı Yük: Yoğunlaştırıldı (+%15 verim)!', parca: p };
    }
    const buyuk = parcaSekli(p).length > 1 ? sekilBuyut(parcaSekli(p), zar) : null;
    if (buyuk && zar() < 0.5) {
        p.ozelSekil = buyuk;
        let not = '';
        const yer = k.izgara.find(z => z.p === pid);
        if (yer && !sigarMi(k.gemi, k.parcalar, k.izgara.filter(z => z.p !== pid), yer, acikKareler(k))) {
            kaldir(k, pid);
            not = ' — ızgaraya sığmadığı için ambara alındı';
        }
        return { tamam: true, sonuc: 'risk', metin: `Çöküş Riski: Modül ${buyuk.length} kareye genişledi${not}!`, parca: p };
    }
    if (zarliMi(p.tur)) p.zar = Math.max(65, (p.zar ?? 100) - 20);
    return { tamam: true, sonuc: 'risk', metin: 'Çöküş Riski: Devre karardı (−%20 verim)!', parca: p };
}

export { TURLER };
