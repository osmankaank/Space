// Ağ (Seçenek A · Birleşik Tek Sistem Paketi):
//   - 20 Hz birleşik JSON `DurumPaketi` (sistem POI'leri + tüm sistem pilotları + aktif yakın balon).
//   - 10 Hz göreli ikili sürü karesi (`originX, originZ` + `Int16(dx, dz)` → milyonluk koordinatta taşmaz).

import { biyomPaketle, type BiyomPaket } from './biyom';
import type { Damar } from './damar';
import { dronSayisi, gorunur, type enCokYara, type Dunya, type Dusman, type Faz, type Olay, type YerTur } from './dunya';
import { egitimPaketle, type EgitimPaket } from './egitim';
import { aktifBolge, karsilasmaAcik, pilotPoiListesi, tehlikeSeviyesi, type IstekTur, type Niyet, type Pilot, type SistemOdasi, type TuccarSatiri } from './evren';
import { ekMaskesi } from './ekler';
import type { HalkaTur } from './halka';
import type { KaptanIsi } from './kaptan';
import { kuyuPaketi, type KuyuPaketi } from './kuyu';
import { piyasaPaketi, type PiyasaPaketi } from './pazar';
import { borsaVar, type Piyasa } from './piyasa';
import type { Kayit, PilotOzeti } from './kayit';
import type { Kontrat } from './kontrat';
import { MADEN_TURLERI } from './maden';
import { objPaketle, type ObjPaket } from './objektif';
import type { Parca, Yapi, Yerlesim } from './parca';
import type { DekorTur, YerIsPaketi } from './sahneler';
import type { ScPoi } from './supercruise';
import type { TakasPaketi } from './takas';

export const OYUN_PORT = 3003;
export const SURU_ARALIK = 2;          // her 2 tick'te bir (10 Hz)
export const LISTE_ARALIK = 40;        // yerdeki Kredi/mayın/parça tam listesi (2 sn)

// ---------------------------------------------------------------- mesajlar

export interface OyuncuSatiri {
    id: string; ad: string;
    x: number; z: number; yon: number;
    /** Uçuş hedefi. */
    h: [number, number] | null;
    can: number; kal: number; mc: number; mk: number;
    /** Normal motor hızı (hız çarpanı dahil). */
    hz: number;
    /** Anlık gerçek hız (br/sn; > 520 = Supercruise FTL). */
    v: number;
    /** İtki (0 ya da 1), seyir açık mı, kavgada mı (itki sınırlı). */
    gaz: number;
    sy?: 1;
    kv?: 1;
    /** Gök cisminin tutuşu (0..1). */
    ck: number;
    /** Öz imzası (0..100). */
    im: number;
    /** Kilitli Nav hedefi POI kodu. */
    hp: string | null;
    /** Açık han güvenli alanında mı. */
    hn: 0 | 1;
    /** Seçili düşman. */
    k: number | null;
    /** Saldırı açık. */
    s: 0 | 1;
    olu: 0 | 1;
    kr: number;
    cd: Record<string, number>;
    dr: number;
    /** Düşmüşken kurtarılma ilerlemesi (0-1). */
    kt?: number;
    /** Vurulabiliyorsa gölgesinin düşman id'si: kilit ve mermi onunla anılır. */
    gh?: number;
    /** 1: açık uçuyor. */
    ac?: 1;
    /** Kaptan: işi (KAPTAN_IS sırası) ve eşlik ettiği pilot. */
    kp?: [number, string?];
    gm: 0 | 1;
    /** Hyperspace hazırlığına kalan sn. */
    sj: number;
    /** Yıldız korona ısısı (0..100). */
    isi: number;
    /** Faz 3: gemi id (1..5), takılı 1. ve 2. Halka türü, Öz oranı (0..1), V yetenek bekleme/aktif/duruş, montaj kilidi. */
    gid: number;
    /** Gemide görünen parçalar (parca.ts ADA_BIT). */
    ada?: number;
    /** Takılı silahlar: [tür, nadirlik, ızgarada sütun, satır, Top'ta tek başına]. */
    sl?: [string, number, number, number, 1?][];
    ht: HalkaTur;
    oz: number;
    vc: number;
    va: 0 | 1;
    vd: 0 | 1 | 2;
    hm?: number;
}

/** Parti üyesi satırı: [id, ad, 0 kopuk · 1 ayakta · 2 düştü · 3 yolda, can %, kalkan %, sistem, yer, x, z]. */
export type PartiSatiri = [string, string, 0 | 1 | 2 | 3, number, number, string, string, number, number];

/** Kişisel galaksi durumu (her pakette). */
export interface Gx {
    /** Kesim serisi (3'ten başlar): adet, kalan süre 0-1. */
    sr?: [number, number];
    /** GOD anahtarları: 1 ölümsüz, 2 hız, 4 sonsuz Öz. */
    gd?: number;
    /** Hazırlanılan sıçramanın hedefi. */
    hd: string | null;
    /** Yolculuğa kalan sn; 0: yolda değil. */
    yd: number;
    /** Handa doğuşa kalan sn; -1: ölü değil. */
    dg: number;
    /** Ölüyken: en çok hasarı veren [tür ya da '', hasar, neden]. */
    ol?: ReturnType<typeof enCokYara>;
    /** Şimdi ölürse ödeyeceği çekme ücreti (Kredi); başlangıçta yok. */
    bd?: number;
    /** Parti üyeleri (ben dahil, lider önce). */
    pt?: PartiSatiri[];
    /** Yakıt (Öz, 1 ondalık). */
    yk: number;
    /** Aktif Halka kapasitesi (Öz). */
    hkap?: number;
    /** Aktif Halka Hyperspace menzili (ly; süper şarj varsa 2×). */
    hmz?: number;
    /** Öz imzası (0..100). */
    imza: number;
    /** Açık han güvenli alanında mı. */
    hn: 0 | 1;
    /** Aranan kalan süre (sn; 0 = temiz). */
    ar?: number;
    /** 1: Nötron jeti 2× Hyperspace aşırı yüklemesi hazır. */
    ss?: 0 | 1;
    /** Benden takas ya da düello isteyenler. */
    ist?: Partial<Record<IstekTur, string[]>>;
    /** Düellom: rakip, kalan sn, başlamasına kalan sn (0: sürüyor), alanın ortası. */
    du?: { r: string; s: number; g: number; x: number; z: number };
}

/** Çevrimiçi pilot (saniyede bir herkese): [id, ad, yer, yolda 0/1, parti id'si, haritada işaretlediği yer]. */
export type PilotSatiri = [string, string, string, 0 | 1, number | null, (string | null)?];

/** [id, tür (1 Elit, 2 Boss, 3 Kalkanlı, 4 Topçu, 5 Yuva, 6 Mayıncı, 7 Bağlayıcı, 8 Kadim Bekçi, 9 Kapan, 10 Taşıyıcı, 11 Yansıtıcı, 12 damar kristali, 13 ekli Gezgin, 14 ekli Avcı), x, z, yön, can, maxCan, bayrak, lider rengi?, ek maskesi?, kabuk 0-1?, denge 0-1?]. */
export type BuyukDusman = [number, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14, number, number, number, number, number, number, (0 | 1 | 2)?, number?, number?, number?];

export const BUYUK_TUR_KOD: Partial<Record<Dusman['tur'], 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12>> = {
    elit: 1, boss: 2, kalkanli: 3, topcu: 4, yuva: 5, mayinci: 6, baglayici: 7, bekci: 8,
    kapan: 9, tasiyici: 10, yansitici: 11, kristal: 12,
};
/** [id, x, z, durum, kalan]. */
export type EnkazSatiri = [string, number, number, number, number];
/** [id, şekil, x, z, r, r2, x2, z2, kalan, toplam]. */
export type AlanSatiri = [number, number, number, number, number, number, number, number, number, number];

export interface DurumPaketi {
    t: 'd';
    w: {
        t: number;
        tohum: number;
        /** Bulunulan yıldız sisteminin kodu. */
        sis: string;
        sv: number;
        tur: YerTur;
        f: Faz;
        ft: number;
        bar: number;
        bu: number;
        ist: { x: number; z: number } | null;
        /** Sistem odasının açılış numarası (sistem değişince sahne yeniden kurulur). */
        sn: number;
        /** Aktif yerel bölge kodu (gezegen/han/ay/hikâye) ya da açık uzayda sistem kodu. */
        yer: string;
        /** Aktif yerel bölge adı (HUD başlığı için; açık uzayda null). */
        bad: string | null;
        /** Hikâye boss'unun adı (H3); null: "Boss". */
        ba: string | null;
    };
    g: OyuncuSatiri[];
    poi: ScPoi[];
    e: BuyukDusman[];
    en: EnkazSatiri[];
    al: AlanSatiri[];
    /** Aktif yerel balonun biyom durumu (kayalık/iyon/korona/nötron). */
    biy?: BiyomPaket;
    /** Balondaki damar: [maden (sıra + 1), zenginlik, zincir, parlamanın kalan sn'si, kalan kristal]. */
    dm?: [number, number, number, number, number];
    /** Sistemdeki görünür objektifler (keşfedilmiş + hareketli kervan/ödül avı). */
    obj?: ObjPaket[];
    /** Hikâye sahnesinin dekoru: [id, tür, x, z, yön, ışık 1 titrer / 0 ölü]. */
    dk?: [number, DekorTur, number, number, number, 0 | 1][];
    /** Hikâye yerinin süren işi: [iş, kalan sn, biten, gereken]. */
    hk?: YerIsPaketi;
    /** Açılış savaş dersi durumu (geriye uyumlu). */
    sd?: [number, 0 | 1, 0 | 1];
    /** PoE 2 eğitim durumu: [durum ('aktif' | 'bekle'), alt bayraklar, kalan bekleme sn]. */
    /** Kör Kuyu maçı. */
    ky?: KuyuPaketi;
    eg?: EgitimPaket;
    L?: {
        /** [id, x, z, adet, maden?] — maden `MADEN_TURLERI` sırası + 1; yoksa Kredi. */
        k: [number, number, number, number, number?][];
        m: [number, number, number, string][];
        /** [id, x, z, tur, n, bayrak?] — bayrak 0 normal, 1 eşsiz, 2 mühür. */
        p: [number, number, number, string, number, number?, string?][];
    };
    ol: Olay[];
    gx: Gx;
}

export interface BenPaketi {
    t: 'ben';
    kayit: Kayit;
    yapi: Yapi;
    tuccar: TuccarSatiri[] | null;
    satilan?: Parca[] | null;
    kontratlar?: Kontrat[] | null;
    /** Yanaşılmış istasyonun Borsa'sı ve Pazar'ı. */
    piyasa?: PiyasaPaketi;
}

export interface IncelePaketi {
    t: 'incele';
    ad: string;
    gemi: number;
    parcalar: Parca[];
    izgara: Yerlesim[];
    acilan: string[];
    yapi: Yapi;
}

export type SunucuMesaji =
    | { t: 'hos'; id: string; ad: string; god: boolean; davet: { ad: string; url: string }[] }
    | BenPaketi
    | IncelePaketi
    /** `z`: sunucu saati (sn); `b`: bu yarım saatte bitenler (`KOD|ne`). */
    | { t: 'pl'; p: PilotSatiri[]; z: number; b: string[] }
    /** Keşif: sistem ve onu tarayanlar. Girişte hepsi, sonra yalnız yeni eklenenler. */
    | { t: 'kesif'; k: [string, string[]][] }
    | TakasPaketi
    | DurumPaketi
    | { t: 'pong'; c: number }
    /** Sorulan adların kayıtları, aynı sırayla; kaydı olmayan null. */
    | { t: 'pilotlar'; p: (PilotOzeti | null)[] }
    | { t: 'pilotSilindi'; ad: string; ok: boolean; neden?: string }
    /** `kod` 'anahtar': pilot başka bir tarayıcının. */
    | { t: 'red'; neden: string; kod?: 'anahtar' };

/** Ad başka oyunculara HTML içinde gösterilir: işaret karakterleri atılır. */
export const adTemizle = (ad: string): string => ad.replace(/[<>&"'`]/g, '').trim().slice(0, 16).trim();

export type IstemciMesaji =
    /** `a`: tarayıcının gizli pilot anahtarı (32 hex). */
    | { t: 'ad'; ad: string; a?: string }
    | { t: 'pilotlar'; adlar: string[] }
    | { t: 'pilotSil'; ad: string; a?: string }
    | { t: 'n'; n: Niyet }
    | { t: 'ping'; c: number };

export type { Niyet };

// ---------------------------------------------------------------- durum paketi

export const KAPTAN_IS: readonly KaptanIsi[] = ['avci', 'tuccar', 'devriye', 'korsan'];

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Oyuncuya özel olay süzgeci: başkasının düşmana vuruşu ve başkasının parçası gitmez. */
export function olaySuz(ol: readonly Olay[], alici: string): Olay[] {
    return ol.filter(o => {
        if (o[0] === 'v') return typeof o[1] === 'string' || o[5] === alici;
        if (o[0] === 'p') return o[6] === alici;
        return true;
    });
}

/** Sistemdeki tüm online pilotların satırlarını tek seferde kur (tick başına 1 kez). */
export function sistemGemileri(su: SistemOdasi): OyuncuSatiri[] {
    const g: OyuncuSatiri[] = [];
    for (const k of Object.values(su.katilimcilar)) {
        const x = su.gemiler[k.id];
        if (!x) continue;
        const cd: Record<string, number> = {};
        for (const [pid, v] of Object.entries(x.cd)) if (v > 0) cd[pid] = r1(v);
        g.push({
            id: x.id, ad: x.ad,
            x: Math.round(x.x), z: Math.round(x.z), yon: r2(x.yon),
            h: x.hedef ? [Math.round(x.hedef.x), Math.round(x.hedef.z)] : null,
            can: Math.round(x.can), kal: Math.round(x.kalkan), mc: x.yapi.maxCan, mk: x.yapi.maxKalkan,
            hz: Math.round(x.anlikHiz),
            v: Math.round(x.hiz),
            gaz: x.scGaz,
            sy: x.seyir || undefined,
            kv: x.kavga || undefined,
            ck: r2(x.cekim),
            im: x.imza,
            hp: x.hedefPoi,
            hn: k.hanIcinde ? 1 : 0,
            k: x.kilit, s: x.saldiri ? 1 : 0, olu: x.olu ? 1 : 0,
            kr: k.kayit.kredi, cd,
            dr: dronSayisi(x),
            kt: k.kurtar > 0 ? r2(k.kurtar) : undefined,
            gh: x.rakip || x.acik || x.taraf === 'korsan' || (x.taraf === 'devriye' && Object.values(su.gemiler).some(q => q.suclu)) ? aktifBolge(su, k)?.dunya.dusmanlar.find(q => q.gemi === x.id && !q.olu)?.id : undefined,
            ac: k.acikUcus ? 1 : undefined,
            kp: k.bot ? [KAPTAN_IS.indexOf(k.bot.t.is), k.bot.sahip ?? undefined] : undefined,
            gm: x.olumsuz ? 1 : 0, sj: r1(x.sarj), isi: Math.round(x.isi),
            gid: x.gemiId, ada: x.yapi.adalar || undefined, ht: x.halkaTur,
            sl: x.yapi.silahlar.map(q => (q.dev ? [q.tur, q.n, ...q.yer, 1] : [q.tur, q.n, ...q.yer])),
            oz: r2(x.ozOran), vc: r1(x.vCd), va: x.vAktif ? 1 : 0, vd: x.vDurus,
            hm: x.halkaMontajT > 0 ? r1(x.halkaMontajT) : undefined,
        });
    }
    return g;
}

const damarPaketle = (d: Damar): DurumPaketi['dm'] => [MADEN_TURLERI.indexOf(d.tur) + 1, d.zengin, d.zincir, r1(d.pencere), d.kristal.filter(id => id).length];

/** Tek birleşik 20 Hz DurumPaketi (pilotun aktif balonuna göre süzülmüş). */
export function sistemDurumPaketi(
    su: SistemOdasi,
    gemiler: OyuncuSatiri[],
    p: Pilot,
    gx: Gx,
    liste: boolean,
): DurumPaketi {
    const b = aktifBolge(su, p);
    const w = b?.dunya ?? null;
    const e: BuyukDusman[] = [];
    if (w) {
        for (const d of w.dusmanlar) {
            const tk = d.n && d.tur === 'suru' ? 13 : d.n && d.tur === 'avci' ? 14 : BUYUK_TUR_KOD[d.tur];
            if (d.olu || !tk || !gorunur(w, d)) continue;
            e.push([d.id, tk, Math.round(d.x), Math.round(d.z), r2(d.yon), Math.round(d.can), Math.round(d.maxCan), dusmanBayragi(d)]);
            if (d.ek || d.denge) e[e.length - 1].push(d.n ?? 0, ekMaskesi(d.ek ?? []), r2((d.kabuk ?? 0) / d.maxCan / 0.35), r2(d.denge ?? 0));
        }
    }
    const ol: Olay[] = [...su.olaylar, ...(w ? olaySuz(w.olaylar, p.id) : [])];
    const myG = su.gemiler[p.id];
    const ox = myG?.x ?? 0, oz = myG?.z ?? 0;
    const obj = !karsilasmaAcik(p, su) ? [] : su.objektifler
        .filter(o => !o.gizli && (o.tur === 'yapi' || (o.durum !== 'tamam' && o.durum !== 'basarisiz')))
        .map(o => objPaketle(o, ox, oz));
    const pkt: DurumPaketi = {
        t: 'd',
        w: {
            t: r2(su.t),
            tohum: su.sistem.tohum,
            sis: su.kod,
            sv: w ? w.seviye : tehlikeSeviyesi(su.sistem.tehlike),
            tur: w ? w.tur : 'savas',
            f: w ? w.faz : 'savas',
            ft: w ? r1(w.fazT) : 0,
            bar: w ? r2(Math.min(1, w.bar)) : 0,
            bu: w ? r1(w.bossUyari) : -1,
            ist: w?.istasyon ?? (su.sys.hanPos ? { x: Math.round(su.sys.hanPos.x), z: Math.round(su.sys.hanPos.z) } : null),
            sn: su.sistemNo,
            yer: b ? b.tanim.kod : su.kod,
            bad: b ? b.tanim.ad : null,
            ba: w?.bossAd ?? null,
        },
        g: gemiler,
        poi: pilotPoiListesi(su, p),
        e,
        en: w ? w.enkazlar.map(x => [x.id, Math.round(x.x), Math.round(x.z), x.durum, x.kalan]) : [],
        al: w ? w.alanlar.map(a => [a.id, a.sekil, Math.round(a.x), Math.round(a.z), a.r, a.r2, Math.round(a.x2), Math.round(a.z2), r2(a.kalan), a.toplam]) : [],
        biy: w ? biyomPaketle(w.biyom, w.merkezX, w.merkezZ) : undefined,
        dm: w?.damarlar.length ? damarPaketle(w.damarlar[0]) : undefined,
        obj: obj.length ? obj : undefined,
        dk: b?.sahne?.dekor.map(q => [q.id, q.tur, Math.round(q.x), Math.round(q.z), r2(q.yon), q.isik]),
        hk: b?.sahne?.hk && [b.sahne.hk[0], Math.round(b.sahne.hk[1] * 10) / 10, b.sahne.hk[2], b.sahne.hk[3]],
        eg: p.egitim ? egitimPaketle(p.egitim) : undefined,
        ky: su.kuyu && kuyuPaketi(su.kuyu),
        ol,
        gx,
    };
    if (liste) {
        pkt.L = {
            k: w ? w.krediler.map(k => k.m ? [k.id, k.x, k.z, k.deger, MADEN_TURLERI.indexOf(k.m) + 1] : [k.id, Math.round(k.x), Math.round(k.z), k.deger]) : [],
            m: w ? w.mayinlar.map(m => [m.id, Math.round(m.x), Math.round(m.z), m.sahip]) : [],
            p: w ? w.dusenler.filter(x => x.sahip === p.id).map(x => [x.id, Math.round(x.x), Math.round(x.z), x.parca.tur, x.parca.n, x.bayrak, x.parca.essiz]) : [],
        };
    }
    return pkt;
}

export function benPaketi(p: Pilot, piyasa?: Piyasa): BenPaketi {
    const satilan = p.hanIcinde ? (p.kayit.istasyonlar?.[p.sistem]?.satilan ?? []) : null;
    return { t: 'ben', kayit: { ...p.kayit, anahtar: undefined }, yapi: p.yapi, tuccar: p.tuccar, satilan, kontratlar: p.pano, piyasa: piyasa && p.hanIcinde && borsaVar(p.sistem) ? piyasaPaketi(piyasa, p.sistem, p.kayit) : undefined };
}

// ---------------------------------------------------------------- göreli ikili küçük düşman karesi

/** Düşman bayrağı bitleri: yavaş, saldırgan huy, öfkeli, Avcı, parlayan kristal. */
export const DUSMAN_BAYRAK = { yavas: 1, saldirgan: 2, ofkeli: 4, avci: 8, parlak: 16, sersem: 32 } as const;

export function dusmanBayragi(d: Dusman): number {
    return (d.yavas > 0 ? DUSMAN_BAYRAK.yavas : 0) | (d.saldirgan ? DUSMAN_BAYRAK.saldirgan : 0)
        | (d.ofke && !d.donus ? DUSMAN_BAYRAK.ofkeli : 0) | (d.tur === 'avci' ? DUSMAN_BAYRAK.avci : 0) | (d.parlak ? DUSMAN_BAYRAK.parlak : 0) | ((d.sersem ?? 0) > 0 ? DUSMAN_BAYRAK.sersem : 0);
}

export const SURU_KARE = 1;
const BASLIK = 15;     // u8 tür, f32 zaman, f32 originX, f32 originZ, u16 adet
const SATIR = 10;      // u32 id, i16 dx, i16 dz, u8 can, u8 bayrak

const kucukMu = (d: Dusman) => (d.tur === 'suru' || d.tur === 'avci') && !d.n;   // ekli olan büyük listede
const clampI16 = (v: number) => Math.max(-32767, Math.min(32767, Math.round(v)));

/** Göreli ikili sürü paketi: her balon kendi (merkezX, merkezZ) ofsetine göre Int16 kodlar → asla taşmaz. */
export function suruKodla(w: Dunya, ox = w.merkezX, oz = w.merkezZ): Uint8Array {
    const liste: Dusman[] = [];
    for (const d of w.dusmanlar) if (!d.olu && kucukMu(d) && gorunur(w, d)) liste.push(d);
    const n = Math.min(liste.length, 65535);
    const buf = new ArrayBuffer(BASLIK + n * SATIR);
    const v = new DataView(buf);
    v.setUint8(0, SURU_KARE);
    v.setFloat32(1, w.t, true);
    v.setFloat32(5, ox, true);
    v.setFloat32(9, oz, true);
    v.setUint16(13, n, true);
    let o = BASLIK;
    for (let i = 0; i < n; i++, o += SATIR) {
        const d = liste[i];
        v.setUint32(o, d.id, true);
        v.setInt16(o + 4, clampI16(d.x - ox), true);
        v.setInt16(o + 6, clampI16(d.z - oz), true);
        v.setUint8(o + 8, Math.max(0, Math.min(255, Math.round(d.can / d.maxCan * 255))));
        v.setUint8(o + 9, dusmanBayragi(d));
    }
    return new Uint8Array(buf);
}

/** Boş sürü karesi (açık uzayda eski balon düşmanlarını temizlemek için). */
export function bosSuruKaresi(t: number): Uint8Array {
    const buf = new ArrayBuffer(BASLIK);
    const v = new DataView(buf);
    v.setUint8(0, SURU_KARE);
    v.setFloat32(1, t, true);
    v.setFloat32(5, 0, true);
    v.setFloat32(9, 0, true);
    v.setUint16(13, 0, true);
    return new Uint8Array(buf);
}

export interface SuruKaresi {
    t: number;
    n: number;
    id: Uint32Array;
    x: Float32Array;
    z: Float32Array;
    can: Uint8Array;
    bayrak: Uint8Array;
}

export function suruCoz(buf: ArrayBuffer): SuruKaresi | null {
    const v = new DataView(buf);
    if (buf.byteLength < BASLIK || v.getUint8(0) !== SURU_KARE) return null;
    const t = v.getFloat32(1, true);
    const ox = v.getFloat32(5, true);
    const oz = v.getFloat32(9, true);
    const n = v.getUint16(13, true);
    if (buf.byteLength < BASLIK + n * SATIR) return null;
    const k: SuruKaresi = {
        t, n, id: new Uint32Array(n), x: new Float32Array(n), z: new Float32Array(n), can: new Uint8Array(n), bayrak: new Uint8Array(n),
    };
    let o = BASLIK;
    for (let i = 0; i < n; i++, o += SATIR) {
        k.id[i] = v.getUint32(o, true);
        k.x[i] = ox + v.getInt16(o + 4, true);
        k.z[i] = oz + v.getInt16(o + 6, true);
        k.can[i] = v.getUint8(o + 8);
        k.bayrak[i] = v.getUint8(o + 9);
    }
    return k;
}
