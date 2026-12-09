// Ağ (§10): 20 Hz JSON durum (küçük düşmanlar hariç) + 10 Hz ikili küçük düşman
// karesi. Sunucu ortak kısmı tick başına bir kez dizgeye çevirir, oyuncuya özel
// olayları sonuna ekler. v5: yalnızca ekibin radarındaki düşmanlar gider (§4).

import { dronSayisi, gorunur, type Dunya, type Dusman, type Faz, type Olay } from './dunya';
import type { Harita } from './harita';
import type { Kayit } from './kayit';
import type { Yapi } from './parca';
import type { Niyet, Sefer, SeferDurum, Sonuc, TuccarSatiri } from './sefer';

export const OYUN_PORT = 3003;
export const SURU_ARALIK = 2;          // her 2 tick'te bir (10 Hz)
export const LISTE_ARALIK = 40;        // yerdeki Kredi/mayın/parça tam listesi (2 sn)

// ---------------------------------------------------------------- mesajlar

/** Oyuncu satırı. Kısa adlar: saniyede 20 kez gider. */
export interface OyuncuSatiri {
    id: string; ad: string;
    x: number; z: number; yon: number;
    /** Uçuş hedefi. */
    h: [number, number] | null;
    can: number; kal: number; mc: number; mk: number;
    /** Hız (hız çarpanı dahil) — tahmin bununla yürür. */
    hz: number;
    /** Seçili düşman. */
    k: number | null;
    /** Saldırı açık. */
    s: 0 | 1;
    olu: 0 | 1;
    /** Doğuşa kalan sn; -1 yedek yok. */
    dg: number;
    kr: number;
    /** Silah parça id → kalan bekleme. */
    cd: Record<string, number>;
    /** Dron sayısı (çizim). */
    dr: number;
    hazir: 0 | 1;
    gm: 0 | 1;
    /** Sıçrama hazırlığına kalan sn (G2); 0 değilse gemi parlar, ateş edemez. */
    sj: number;
}

/** Kişisel galaksi durumu (G2, her pakette). */
export interface Gx {
    /** Hazırlanılan sıçramanın hedefi. */
    hd: string | null;
    /** Yolculuğa kalan sn; 0: yolda değil. */
    yd: number;
    /** Handa doğuşa kalan sn; -1: ölü değil. */
    dg: number;
    /** 1: handan ayrıldı, ambardakiler yanaşana kadar tehlikede. */
    rk: 0 | 1;
    /** Takip edilen pilot. */
    tk: string | null;
    /** Yakıt (G3, aşağı yuvarlanmış). */
    yk: number;
}

/** Çevrimiçi pilot (G2, saniyede bir herkese): [id, ad, yer (yoldaysa varacağı), yolda 0/1, takip ettiği]. */
export type PilotSatiri = [string, string, string, 0 | 1, string | null];

/** [id, tür (1 Elit, 2 Boss), x, z, yön, can, maxCan, bayrak (DUSMAN_BAYRAK)]. */
export type BuyukDusman = [number, 1 | 2, number, number, number, number, number, number];
/** [id, x, z, durum, kalan]. */
export type EnkazSatiri = [string, number, number, number, number];
/** [id, şekil, x, z, r, r2, x2, z2, kalan, toplam]. */
export type AlanSatiri = [number, number, number, number, number, number, number, number, number, number];

export interface DurumPaketi {
    t: 'd';
    w: {
        t: number; tohum: number; sv: number; tur: string; f: Faz; ft: number;
        bar: number; bu: number; yd: number; ist: { x: number; z: number } | null; sn: number;
    };
    sf: {
        d: SeferDurum; b: number; og: boolean; dg: string | null; gc: string[]; hs: number;
        oy: { s: string[]; o: Record<string, string>; k: number } | null;
        gk: number; hd: string | null; sk: number; kz: boolean | null;
    };
    g: OyuncuSatiri[];
    e: BuyukDusman[];
    en: EnkazSatiri[];
    al: AlanSatiri[];
    /** Taşıma gemisi: [x, z, yön, can, maxCan, kalan]. */
    T: [number, number, number, number, number, number] | null;
    /** Tam listeler (her 2 sn ve sistem değişince). */
    L?: {
        k: [number, number, number, number][];
        m: [number, number, number, string][];
        p: [number, number, number, string, number][];
    };
    ol: Olay[];
    gx?: Gx;
}

export interface BenPaketi {
    t: 'ben';
    kayit: Kayit;
    yapi: Yapi;
    tuccar: TuccarSatiri[] | null;
    sonuc: Sonuc | null;
}

export type SunucuMesaji =
    | { t: 'hos'; id: string; ad: string; god: boolean }
    | BenPaketi
    | { t: 'h'; harita: Harita | null; surum: number }
    | { t: 'pl'; p: PilotSatiri[] }
    | DurumPaketi
    | { t: 'pong'; c: number }
    | { t: 'red'; neden: string };

export type IstemciMesaji =
    | { t: 'ad'; ad: string }
    | { t: 'n'; n: Niyet }
    | { t: 'ping'; c: number };

export type { Niyet };

// ---------------------------------------------------------------- durum paketi

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

export interface Ortak {
    /** Kapanış '}' olmadan; sonuna oyuncuya özel kısım eklenir. */
    govde: string;
    /** Tam listelerin ortak kısmı ("k":…,"m":…) ya da null. */
    liste: string | null;
}

/** Herkese aynı giden kısım: tick başına bir kez dizgeye çevrilir. */
export function durumOrtak(s: Sefer, liste: boolean): Ortak {
    const w = s.dunya;
    const g: OyuncuSatiri[] = [];
    for (const k of Object.values(s.katilimcilar)) {
        const x = w.gemiler[k.id];
        if (!x) continue;
        const cd: Record<string, number> = {};
        for (const [pid, v] of Object.entries(x.cd)) if (v > 0) cd[pid] = r1(v);
        g.push({
            id: x.id, ad: x.ad,
            x: Math.round(x.x), z: Math.round(x.z), yon: r2(x.yon),
            h: x.hedef ? [Math.round(x.hedef.x), Math.round(x.hedef.z)] : null,
            can: Math.round(x.can), kal: Math.round(x.kalkan), mc: x.yapi.maxCan, mk: x.yapi.maxKalkan,
            hz: Math.round(x.yapi.hiz * x.hizCarpani),
            k: x.kilit, s: x.saldiri ? 1 : 0, olu: x.olu ? 1 : 0, dg: r1(x.dogus),
            kr: k.kayit.kredi, cd,
            dr: dronSayisi(x),
            hazir: k.hazir ? 1 : 0, gm: x.olumsuz ? 1 : 0, sj: r1(x.sarj),
        });
    }
    const e: BuyukDusman[] = [];
    for (const d of w.dusmanlar) {
        if (d.olu || (d.tur !== 'elit' && d.tur !== 'boss') || !gorunur(w, d)) continue;
        e.push([d.id, d.tur === 'elit' ? 1 : 2, Math.round(d.x), Math.round(d.z), r2(d.yon), Math.round(d.can), Math.round(d.maxCan), dusmanBayragi(d)]);
    }
    const p: Omit<DurumPaketi, 'ol' | 'L'> = {
        t: 'd',
        w: {
            t: r2(w.t), tohum: w.tohum, sv: w.seviye, tur: w.dugumTur, f: w.faz, ft: r1(w.fazT),
            bar: r2(Math.min(1, w.bar)), bu: r1(w.bossUyari), yd: w.yedek, ist: w.istasyon, sn: s.sistemNo,
        },
        sf: {
            d: s.durum, b: s.bolge, og: s.ogretici, dg: s.dugum, gc: s.gecilen, hs: s.haritaSurum,
            oy: s.oylama ? { s: s.oylama.secenekler, o: s.oylama.oylar, k: r1(s.oylama.kalan) } : null,
            gk: r1(s.gecisKalan), hd: s.hedefDugum, sk: Math.ceil(s.sonucKalan), kz: s.kazandi,
        },
        g, e,
        en: w.enkazlar.map(x => [x.id, x.x, x.z, x.durum, x.kalan]),
        al: w.alanlar.map(a => [a.id, a.sekil, Math.round(a.x), Math.round(a.z), a.r, a.r2, Math.round(a.x2), Math.round(a.z2), r2(a.kalan), a.toplam]),
        T: w.tasima ? [Math.round(w.tasima.x), Math.round(w.tasima.z), r2(w.tasima.yon), Math.round(w.tasima.can), Math.round(w.tasima.maxCan), r1(w.tasima.kalan)] : null,
    };
    const l = liste
        ? `"k":${JSON.stringify(w.krediler.map(k => [k.id, k.x, k.z, k.deger]))},"m":${JSON.stringify(w.mayinlar.map(m => [m.id, Math.round(m.x), Math.round(m.z), m.sahip]))}`
        : null;
    return { govde: JSON.stringify(p).slice(0, -1), liste: l };
}

/** Oyuncuya özel olay süzgeci: başkasının düşmana vuruşu ve başkasının parçası gitmez. */
export function olaySuz(ol: readonly Olay[], alici: string): Olay[] {
    return ol.filter(o => {
        if (o[0] === 'v') return typeof o[1] === 'string' || o[5] === alici;
        if (o[0] === 'p') return o[6] === alici;
        return true;
    });
}

export function durumKisisel(o: Ortak, w: Dunya, alici: string, gx?: Gx): string {
    let j = o.govde;
    if (o.liste) {
        const p = w.dusenler.filter(x => x.sahip === alici).map(x => [x.id, x.x, x.z, x.parca.tur, x.parca.n]);
        j += `,"L":{${o.liste},"p":${JSON.stringify(p)}}`;
    }
    if (gx) j += `,"gx":${JSON.stringify(gx)}`;
    return `${j},"ol":${JSON.stringify(olaySuz(w.olaylar, alici))}}`;
}

export function benPaketi(k: Sefer['katilimcilar'][string]): BenPaketi {
    return { t: 'ben', kayit: k.kayit, yapi: k.yapi, tuccar: k.tuccar, sonuc: k.sonuc };
}

// ---------------------------------------------------------------- ikili küçük düşman karesi

/** Düşman bayrağı bitleri: yavaş, saldırgan huy, öfkeli (birine saldırıyor), Avcı. */
export const DUSMAN_BAYRAK = { yavas: 1, saldirgan: 2, ofkeli: 4, avci: 8 } as const;

export function dusmanBayragi(d: Dusman): number {
    return (d.yavas > 0 ? DUSMAN_BAYRAK.yavas : 0) | (d.saldirgan ? DUSMAN_BAYRAK.saldirgan : 0)
        | (d.ofke && !d.donus ? DUSMAN_BAYRAK.ofkeli : 0) | (d.tur === 'avci' ? DUSMAN_BAYRAK.avci : 0);
}

export const SURU_KARE = 1;
const BASLIK = 7;      // u8 tür, f32 zaman, u16 adet
const SATIR = 10;      // u32 id, i16 x, i16 z, u8 can, u8 bayrak

const kucukMu = (d: Dusman) => d.tur === 'suru' || d.tur === 'avci';

/** Ekibin radarındaki küçük düşmanlar (Gezgin, Avcı); herkese aynı kare gider (radar ortak). */
export function suruKodla(w: Dunya): Uint8Array {
    const liste: Dusman[] = [];
    for (const d of w.dusmanlar) if (!d.olu && kucukMu(d) && gorunur(w, d)) liste.push(d);
    const n = Math.min(liste.length, 65535);
    const buf = new ArrayBuffer(BASLIK + n * SATIR);
    const v = new DataView(buf);
    v.setUint8(0, SURU_KARE);
    v.setFloat32(1, w.t, true);
    v.setUint16(5, n, true);
    let o = BASLIK;
    for (let i = 0; i < n; i++, o += SATIR) {
        const d = liste[i];
        v.setUint32(o, d.id, true);
        v.setInt16(o + 4, Math.round(d.x), true);
        v.setInt16(o + 6, Math.round(d.z), true);
        v.setUint8(o + 8, Math.max(0, Math.min(255, Math.round(d.can / d.maxCan * 255))));
        v.setUint8(o + 9, dusmanBayragi(d));
    }
    return new Uint8Array(buf);
}

export interface SuruKaresi {
    t: number;
    n: number;
    id: Uint32Array;
    x: Int16Array;
    z: Int16Array;
    can: Uint8Array;
    bayrak: Uint8Array;
}

export function suruCoz(buf: ArrayBuffer): SuruKaresi | null {
    const v = new DataView(buf);
    if (buf.byteLength < BASLIK || v.getUint8(0) !== SURU_KARE) return null;
    const t = v.getFloat32(1, true);
    const n = v.getUint16(5, true);
    if (buf.byteLength < BASLIK + n * SATIR) return null;
    const k: SuruKaresi = {
        t, n, id: new Uint32Array(n), x: new Int16Array(n), z: new Int16Array(n), can: new Uint8Array(n), bayrak: new Uint8Array(n),
    };
    let o = BASLIK;
    for (let i = 0; i < n; i++, o += SATIR) {
        k.id[i] = v.getUint32(o, true);
        k.x[i] = v.getInt16(o + 4, true);
        k.z[i] = v.getInt16(o + 6, true);
        k.can[i] = v.getUint8(o + 8);
        k.bayrak[i] = v.getUint8(o + 9);
    }
    return k;
}
