// Evren (YENIDEN_TASARIM §17): tek ortak galakside her dolu yer ayrı bir dünya. Yer = bir
// sistemin varış yeri (han ya da yıldız yakını; kod = sistem kodu) ya da bir gezegeni (kod = SİSTEM/n).
// Sistemler arası sıçrama yakıt yer; sistemin içinde yolculuk bedava.
//
// Handan ayrılınca kayıt yedeklenir (risk başlar). Açık bir hana varınca yanaşılır: yedek
// silinir, kayıt diske yazılır (ambar güvende). Ölünce kayıt yedeğe döner (bulunan parçalar
// gider, Kredi'nin yarısı kalır) ve pilot son yanaştığı handa doğar. İçinde çevrimiçi kimse
// kalmayan yer YER_OMRU sn sonra kapanır; yaratıklar bir sonraki açılışta yeniden zarlanır.

import type { Gx, PilotSatiri } from './ag';
import { D } from './denge';
import {
    ALAN_KODU, adim, beceri, bossuCagir, elitDogur, gemiEkle, gemiOldu, gemiYapisi, git, hepsiniOldur, kilitle,
    saldir, sistemKur, suruYagdir, type Dunya, type Gemi,
} from './dunya';
import { GK, acikHan, karis, sistemBul, sistemKodu, uzaklik, yakitBedeli, yerCoz, zenginlik, type Sistem, type YerTanim } from './galaksi';
import { parcaZarla } from './ganimet';
import { acikKareler, birlestir, cubukDegistir, kaldir, kopya, lazerSec, parcaEkle, plakaAc, sat, yeniKayit, yerlestir, type Kayit } from './kayit';
import { CUBUK_BOYU, parcaAdi, parcaFiyati, turVarMi, yapiHesapla, type Nadirlik, type TurId, type Yapi } from './parca';
import { zarci } from './sistem';

/** Sıçrama hazırlığı (sn): gemi uçabilir ama ateş edemez. */
export const SICRAMA_HAZIRLIK = 5;
/** Yolculuk (sn): gemi hiçbir sistemde değildir, istemci tüneli çizer. */
export const SICRAMA_YOLU = 3.5;
/** Sistemin içinde başka bir yere yolculuk (sn): hazırlık aynı, yakıt yok. */
export const SEYIR_YOLU = 2;
/** Boşalan yer bu kadar sn sonra kapanır. */
export const YER_OMRU = 60;

export interface TuccarSatiri { tur: TurId; n: Nadirlik; fiyat: number; alindi: boolean }

export type Niyet =
    | { t: 'git'; x: number; z: number }
    | { t: 'kilit'; id: number | null }
    | { t: 'saldir'; ac: boolean }
    /** Q, W, E, R: çubuğun 1-4. kutusundaki silahı bir kez ateşle. */
    | { t: 'beceri'; i: number }
    /** Çubukta bir lazere tıklandı: Boşluk'un lazeri o olur, seçili hedef varsa onunla saldırır. */
    | { t: 'lazer'; p: string }
    /** Yerleştir; tam bir parçanın üstüne gelirse yer değiştirir (o parça ambara iner). */
    | { t: 'yerlestir'; p: string; x: number; y: number; r: number }
    | { t: 'kaldir'; p: string }
    /** Gövde Plakası ile kilitli kareyi aç. */
    | { t: 'ac'; p: string; x: number; y: number }
    /** Eylem çubuğunda iki kutunun yerini değiştir. */
    | { t: 'cubuk'; i: number; j: number }
    | { t: 'birlestir'; p: string }
    | { t: 'sat'; p: string }
    | { t: 'al'; i: number }
    | { t: 'god'; k: string; a?: string[] }
    /** Bir sıçramalık sisteme ya da sistemin içinde başka bir yere hazırlan; null hazırlığı keser. */
    | { t: 'sicra'; kod: string | null }
    /** Aynı yerdeki bir pilotu takip et (o sıçrayınca birlikte); null bırakır. */
    | { t: 'takip'; id: string | null };

export interface Pilot {
    id: string;
    ad: string;
    kayit: Kayit;
    /** Handan ayrılırkenki kayıt: ölünce buna dönülür. null = güvende (yanaşık). */
    yedekKayit: Kayit | null;
    /** Handan ayrıldıktan sonra toplanan Kredi (ölünce yarısı kalır). */
    kazanilan: number;
    cevrimici: boolean;
    /** Handaki tüccarın tezgâhı (her yanaşmada yenilenir). */
    tuccar: TuccarSatiri[] | null;
    /** Çevrimdışıyken saklanan gemi; yer aynı açılışta duruyorsa aynen geri gelir. */
    gemi: Gemi | null;
    gemiSistem: number;
    yapi: Yapi;
    /** Özel 'ben' mesajı yeniden gönderilsin. */
    degisti: boolean;
    /** Kayıt diske yazılsın (güvendeyken). */
    kaydet: boolean;
    /** Bulunduğu yerin kodu (yoldaysa varacağı yer). */
    yer: string;
    /** Hazırlanılan sıçramanın hedefi. */
    sicrama: string | null;
    /** Yolculuğa kalan sn; 0: yolda değil. */
    yolda: number;
    /** Handa doğuşa kalan sn; -1: ölü değil. */
    olum: number;
    /** Takip edilen pilot (o sıçrayınca birlikte sıçranır). */
    takip: string | null;
}

export interface Yer {
    kod: string;
    sistem: Sistem;
    /** Sistemin içinde hangi yer: varış (han ya da yıldız yakını) ya da bir gezegen. */
    tanim: YerTanim;
    /** Açık han: istasyon, tüccar, yanaşma; yaratık yok. */
    han: boolean;
    dunya: Dunya;
    /** Yerin bu açılışının numarası: istemci sahneyi yeniden kurar, saklanan gemi eski açılışa dönmez. */
    sistemNo: number;
    katilimcilar: Record<string, Pilot>;
    /** İçinde çevrimiçi kimse olmadan geçen sn. */
    bos: number;
    zar: () => number;
}

export interface Evren {
    yerler: Record<string, Yer>;
    pilotlar: Record<string, Pilot>;
    /** Bellekten çıkan pilotlar: sunucu kayıtlarını yazıp boşaltır. */
    cikanlar: Pilot[];
    god: boolean;
    zar: () => number;
    sonrakiNo: number;
}

export function evrenKur(tohum = Date.now() >>> 0, god = true): Evren {
    return { yerler: {}, pilotlar: {}, cikanlar: [], god, zar: zarci(tohum ^ 0x2545f491), sonrakiNo: 1 };
}

/** Tehlike 1-5 → düşman seviyesi (1, 6, 11, 16, 21). */
export const tehlikeSeviyesi = (t: number) => Math.max(1, Math.round(1 + (t - 1) * 5));

const yapiOf = (k: Kayit) => yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk);

function mesaj(y: Yer, metin: string): void {
    y.dunya.olaylar.push(['s', metin]);
}

function yerAc(e: Evren, kod: string, oyuncu = 1): Yer {
    const { sistem, yer: tanim } = yerCoz(kod)!;
    const han = tanim.tur === 'han' && acikHan(sistem);
    const dunya = sistemKur({
        // Gök (yıldız, gezegenler) adresten gelir, her seferinde aynı; yaratıklar her açılışta yeni.
        // Dünya tohumu yer başına ayrı: istemci yer değişince sahneyi yeniden kurar (gökü sistemin tohumundan çizer).
        tohum: tanim.sira ? karis(sistem.tohum, tanim.sira, 0x7e1) : sistem.tohum,
        seviye: tehlikeSeviyesi(sistem.tehlike), tur: han ? 'istasyon' : 'savas',
        oyuncu, zar: (e.zar() * 0xffffffff) >>> 0, zengin: zenginlik(sistem),
    });
    const y: Yer = { kod, sistem, tanim, han, dunya, sistemNo: e.sonrakiNo++, katilimcilar: {}, bos: 0, zar: e.zar };
    e.yerler[kod] = y;
    return y;
}

function yeniPilot(id: string, ad: string, kayit: Kayit): Pilot {
    return {
        id, ad, kayit, yedekKayit: null, kazanilan: 0, cevrimici: true, tuccar: null, gemi: null, gemiSistem: 0,
        yapi: yapiOf(kayit), degisti: true, kaydet: false, yer: kayit.han, sicrama: null, yolda: 0, olum: -1, takip: null,
    };
}

/** Izgara değişti: değerleri yeniden hesapla, gemiye uygula. */
function yapiYenile(y: Yer, p: Pilot): void {
    p.yapi = yapiOf(p.kayit);
    const g = y.dunya.gemiler[p.id];
    if (g) gemiYapisi(g, p.yapi);
    p.degisti = true;
    if (!p.yedekKayit) p.kaydet = true;
}

function gemiyiKoy(y: Yer, p: Pilot): void {
    if (y.dunya.gemiler[p.id]) return;
    if (p.gemi && p.gemiSistem === y.sistemNo) {
        y.dunya.gemiler[p.id] = p.gemi;
        gemiYapisi(p.gemi, p.yapi);
    } else gemiEkle(y.dunya, p.id, p.ad, p.yapi);
    p.gemi = null;
}

/** Dünyanın bu tick'teki kazancını kalıcı kayıtlara işle. */
function kazancIsle(y: Yer): void {
    const w = y.dunya;
    if (w.kazanc.kredi > 0) {
        // Kredi ortak: yerdeki her çevrimiçi pilot tamamını alır.
        for (const p of Object.values(y.katilimcilar)) {
            if (!p.cevrimici) continue;
            p.kayit.kredi += w.kazanc.kredi;
            if (p.yedekKayit) p.kazanilan += w.kazanc.kredi;
            else p.kaydet = true;
        }
        w.kazanc.kredi = 0;
    }
    for (const { oyuncu, parca } of w.kazanc.parcalar) {
        const p = y.katilimcilar[oyuncu];
        if (!p) continue;
        parcaEkle(p.kayit, parca.tur, parca.n);
        p.degisti = true;
        if (!p.yedekKayit) p.kaydet = true;
    }
    w.kazanc.parcalar = [];
    for (const [id, n] of Object.entries(w.kazanc.kesilen)) {
        const p = y.katilimcilar[id];
        if (p) p.kayit.istatistik.kesilen += n;
    }
    w.kazanc.kesilen = {};
}

/** Pilotu bir yere koy: yolculukla (tünel) ya da hemen (giriş, handa doğuş). */
function yereKoy(e: Evren, p: Pilot, kod: string, yol: number, oyuncu = 1): void {
    const y = e.yerler[kod] ?? yerAc(e, kod, oyuncu);
    y.katilimcilar[p.id] = p;
    p.yer = kod;
    p.yolda = yol;
    if (yol <= 0) varis(e, p);
}

/** Varış: gemi girişte belirir; açık bir hansa yanaşılır. */
function varis(e: Evren, p: Pilot): void {
    const y = e.yerler[p.yer];
    p.yolda = 0;
    if (!y || !p.cevrimici) return;   // çevrimdışı: gemi geri gelince konur
    gemiyiKoy(y, p);
    const g = y.dunya.gemiler[p.id];
    if (g) y.dunya.olaylar.push(['b', Math.round(g.x), Math.round(g.z), 110, ALAN_KODU.sicrama]);
    if (y.han) yanas(y, p);
}

/** Hana yanaşma: ambar güvende, kayıt yazılır, burası doğuş yeri olur. Tüccar her yanaşmada yenilenir. */
function yanas(y: Yer, p: Pilot): void {
    if (p.yedekKayit) mesaj(y, `${p.ad} yanaştı: ambarı güvende`);
    p.yedekKayit = null;
    p.kazanilan = 0;
    p.kayit.han = y.kod;
    p.kayit.yakit = GK.DEPO;
    p.kaydet = true;
    p.degisti = true;
    const sv = y.dunya.seviye;
    p.tuccar = [0, 1, 2].map(() => {
        const q = parcaZarla(y.zar, sv, 1, sv >= 3);
        return { ...q, fiyat: parcaFiyati(q), alindi: false };
    });
}

/** Pilot yerden çıkar: yerde kalan kendi parçaları ambarına gelir, gemisi kalkar. */
function yerdenCik(y: Yer, p: Pilot): void {
    const w = y.dunya;
    for (const q of w.dusenler) if (q.sahip === p.id) w.kazanc.parcalar.push({ oyuncu: p.id, parca: q.parca });
    w.dusenler = w.dusenler.filter(q => q.sahip !== p.id);
    kazancIsle(y);
    delete w.gemiler[p.id];
    delete y.katilimcilar[p.id];
    p.tuccar = null;
    p.sicrama = null;
}

/** Hazırlık bitti: gemi kalkar, pilot yolculuğa çıkar (hedefte gemisiz bekler). */
function kalkis(e: Evren, p: Pilot, hedef: string): void {
    const y = e.yerler[p.yer];
    const g = y.dunya.gemiler[p.id];
    if (g) y.dunya.olaylar.push(['b', Math.round(g.x), Math.round(g.z), 110, ALAN_KODU.sicrama]);
    // Birlikte sıçrayanlar (aynı yerden aynı hedefe): hedef kapalıysa yaratıklar hepsine göre zarlanır.
    const birlikte = Object.values(y.katilimcilar).filter(q => q.sicrama === hedef).length;
    const bedel = sicramaBedeli(y, hedef);
    yerdenCik(y, p);
    // Handan ayrılınca risk başlar: bundan sonra bulunan her şey yanaşana kadar tehlikede.
    if (!p.yedekKayit) { p.yedekKayit = kopya(p.kayit); p.kazanilan = 0; }
    p.kayit.yakit = Math.max(0, p.kayit.yakit - bedel);
    p.degisti = true;
    yereKoy(e, p, hedef, sistemKodu(hedef) === y.sistem.kod ? SEYIR_YOLU : SICRAMA_YOLU, birlikte);
}

/** Bu yerden hedefe gitmenin yakıtı: başka sisteme uzaklığa göre, sistemin içinde bedava. */
function sicramaBedeli(y: Yer, hedef: string): number {
    const s = sistemBul(hedef);
    return !s || s.kod === y.sistem.kod ? 0 : yakitBedeli(uzaklik(y.sistem, s));
}

/**
 * Sıçramaya hazırlan (hedef null: kes). Takipçiler (aynı yerde, sağ, yolda değil) liderle
 * birlikte hazırlanır ya da keser; zincir (A → B → C) de yürür.
 */
function hazirlan(e: Evren, p: Pilot, hedef: string | null, gorulen = new Set<string>()): void {
    gorulen.add(p.id);
    const y = e.yerler[p.yer];
    const g = y?.dunya.gemiler[p.id];
    if (!g || g.olu || p.yolda > 0) return;
    // Yakıtı yetmeyen hazırlanmaz (takipçi de); yerdeki herkes görür, lider de bilsin.
    if (hedef && p.kayit.yakit < sicramaBedeli(y, hedef)) { mesaj(y, `${p.ad}: yakıt yetmiyor`); return; }
    const onceki = p.sicrama;
    p.sicrama = hedef;
    g.sarj = hedef ? SICRAMA_HAZIRLIK : 0;
    if (hedef) g.saldiri = false;
    for (const f of Object.values(e.pilotlar)) {
        if (f.takip !== p.id || gorulen.has(f.id) || !f.cevrimici || f.yer !== p.yer) continue;
        if (hedef ? f.sicrama !== hedef : f.sicrama === onceki) hazirlan(e, f, hedef, gorulen);
    }
}

/** Ölüm: kayıt handan ayrılırkenki hâline döner (Kredi'nin yarısı kalır), pilot son hanında doğar. */
function handaDog(e: Evren, p: Pilot): void {
    const y = e.yerler[p.yer];
    if (y) yerdenCik(y, p);
    let kayip = 0, yari = 0;
    if (p.yedekKayit) {
        const once = new Set(p.yedekKayit.parcalar.map(q => q.id));
        kayip = p.kayit.parcalar.filter(q => !once.has(q.id)).length;
        yari = Math.floor(p.kazanilan / 2);
        const ist = p.kayit.istatistik;
        p.kayit = p.yedekKayit;
        p.kayit.istatistik = ist;
        p.kayit.kredi += yari;
        p.yedekKayit = null;
    }
    p.kazanilan = 0;
    p.olum = -1;
    p.gemi = null;
    p.yapi = yapiOf(p.kayit);
    p.degisti = true;
    yereKoy(e, p, p.kayit.han, 0);
    mesaj(e.yerler[p.yer], `${p.ad} handa doğdu${kayip ? ` — ${kayip} parça kayboldu` : ''}${yari ? `, ${yari} Kredi kaldı` : ''}`);
}

// ---------------------------------------------------------------- bağlantı

/** Oyuncu bağlandı. Bellekte yoksa kaydı okunur, son yanaştığı handa başlar. */
export function giris(e: Evren, id: string, ad: string, oku: () => Kayit): Pilot {
    let p = e.pilotlar[id];
    if (!p) {
        p = e.pilotlar[id] = yeniPilot(id, ad, oku());
        yereKoy(e, p, p.kayit.han, 0);
        return p;
    }
    // Riskteyken çıkmıştı: kaldığı sisteme döner (yer kapandıysa yeniden açılır).
    p.cevrimici = true;
    p.degisti = true;
    const y = e.yerler[p.yer] ?? yerAc(e, p.yer);
    y.katilimcilar[id] = p;
    if (p.yolda <= 0) gemiyiKoy(y, p);
    return p;
}

/** Bağlantı koptu. Güvendeyse (handa) pilot bellekten çıkar; riskteyse gemisi saklanır, geri gelir. */
export function cikis(e: Evren, id: string): void {
    const p = e.pilotlar[id];
    if (!p) return;
    if (p.yolda > 0) varis(e, p);
    if (e.yerler[p.yer]?.dunya.gemiler[id]?.olu) handaDog(e, p);
    p.cevrimici = false;
    p.sicrama = null;
    p.takip = null;
    for (const f of Object.values(e.pilotlar)) if (f.takip === id) f.takip = null;
    const y = e.yerler[p.yer];
    const g = y?.dunya.gemiler[id];
    if (g) {
        g.sarj = 0;
        p.gemi = g;
        p.gemiSistem = y.sistemNo;
        delete y.dunya.gemiler[id];
    }
    if (!p.yedekKayit) {
        if (y) delete y.katilimcilar[id];
        delete e.pilotlar[id];
        e.cikanlar.push(p);
    }
}

// ---------------------------------------------------------------- adım

export function evrenAdim(e: Evren, dt: number): void {
    for (const y of Object.values(e.yerler)) {
        if (!Object.values(y.katilimcilar).some(p => p.cevrimici)) {
            y.bos += dt;
            if (y.bos >= YER_OMRU) delete e.yerler[y.kod];
            continue;
        }
        y.bos = 0;
        adim(y.dunya, dt);
        kazancIsle(y);
    }
    for (const p of Object.values(e.pilotlar)) {
        if (!p.cevrimici) continue;
        const y = e.yerler[p.yer];
        if (!y) continue;
        if (p.yolda > 0) {
            p.yolda -= dt;
            if (p.yolda <= 0) varis(e, p);
            continue;
        }
        const g = y.dunya.gemiler[p.id];
        if (!g) continue;
        if (g.olu) {
            if (p.olum < 0) { p.olum = D.DOGUS_SURESI; p.sicrama = null; }
            p.olum -= dt;
            if (p.olum <= 0) handaDog(e, p);
            continue;
        }
        if (p.sicrama) {
            g.sarj = Math.max(0, g.sarj - dt);
            if (g.sarj <= 0) kalkis(e, p, p.sicrama);
        } else if (y.tanim.tur === 'yildiz') {
            p.kayit.yakit = Math.min(GK.DEPO, p.kayit.yakit + GK.YAKIT_DOLUM * dt);   // yıldızdan yakıt
        }
    }
}

/** Çevrimiçi pilotlar (galaksi haritası ve Ekip penceresi için). */
export function pilotListesi(e: Evren): PilotSatiri[] {
    return Object.values(e.pilotlar).filter(p => p.cevrimici).map(p => [p.id, p.ad, p.yer, p.yolda > 0 ? 1 : 0, p.takip]);
}

/** Kişisel galaksi durumu (her pakette). */
export function galaksiDurumu(p: Pilot): Gx {
    return {
        hd: p.sicrama, yd: Math.round(p.yolda * 10) / 10, dg: Math.round(p.olum * 10) / 10,
        rk: p.yedekKayit ? 1 : 0, tk: p.takip, yk: Math.floor(p.kayit.yakit),
    };
}

// ---------------------------------------------------------------- niyetler

const sayi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const metin = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 40;

/** İstemciden gelen her şey buradan geçer; bozuk alanlar sessizce yok sayılır. */
export function evrenNiyet(e: Evren, id: string, n: Niyet): void {
    const p = e.pilotlar[id];
    if (!p || !p.cevrimici || !n || typeof n !== 'object' || p.yolda > 0) return;
    const y = e.yerler[p.yer];
    if (!y) return;
    const w = y.dunya;
    const g: Gemi | undefined = w.gemiler[id];
    const k = p.kayit;
    switch (n.t) {
        case 'sicra': {
            if (!g || g.olu) return;
            if (n.kod === null) { hazirlan(e, p, null); return; }
            const h = yerCoz(n.kod);
            if (!h || h.yer.kod === p.yer) return;
            // Sistemin içinde her yere gidilir; başka sisteme yalnız varış yerine ve menzil içine sıçranır.
            if (h.sistem.kod !== y.sistem.kod && (h.yer.sira !== 0 || uzaklik(y.sistem, h.sistem) > GK.SICRAMA)) return;
            hazirlan(e, p, h.yer.kod);
            return;
        }
        case 'takip':
            if (n.id === null) p.takip = null;
            else if (typeof n.id === 'string' && n.id !== id && e.pilotlar[n.id]?.cevrimici === true) p.takip = n.id;
            return;
        case 'git':
            if (g && sayi(n.x) && sayi(n.z)) git(w, g, n.x, n.z);
            return;
        case 'kilit':
            if (g && (n.id === null || sayi(n.id))) kilitle(w, g, n.id);
            return;
        case 'saldir':
            if (g) saldir(w, g, n.ac === true);
            return;
        case 'beceri':
            if (g && sayi(n.i) && n.i >= 1 && n.i < CUBUK_BOYU) beceri(w, g, Math.floor(n.i));
            return;
        case 'lazer':
            if (!metin(n.p)) return;
            if (lazerSec(k, n.p)) yapiYenile(y, p);
            if (g) saldir(w, g, true);
            return;
        case 'yerlestir':
            if (metin(n.p) && sayi(n.x) && sayi(n.y) && sayi(n.r) && yerlestir(k, { p: n.p, x: n.x, y: n.y, r: n.r })) yapiYenile(y, p);
            else p.degisti = true;   // istemci eski hâline dönsün
            return;
        case 'kaldir':
            if (metin(n.p) && kaldir(k, n.p)) yapiYenile(y, p);
            return;
        case 'ac':
            if (metin(n.p) && sayi(n.x) && sayi(n.y) && plakaAc(k, n.p, n.x, n.y)) {
                yapiYenile(y, p);
                mesaj(y, `${p.ad}: geminin bir karesi açıldı`);
            } else p.degisti = true;
            return;
        case 'cubuk':
            if (sayi(n.i) && sayi(n.j) && cubukDegistir(k, n.i, n.j)) yapiYenile(y, p);
            return;
        // Birleştirme, satış ve tüccar yalnızca açık handa.
        case 'birlestir': {
            if (!metin(n.p) || !y.han) return;
            const r = birlestir(k, n.p);
            if (r.tamam) {
                k.kredi -= r.bedel;
                yapiYenile(y, p);
                mesaj(y, `${p.ad}: ${parcaAdi(r.yeni!)} birleştirildi`);
            }
            return;
        }
        case 'sat': {
            if (!metin(n.p) || !y.han) return;
            const kredi = sat(k, n.p);
            if (kredi > 0) { k.kredi += kredi; yapiYenile(y, p); }
            return;
        }
        case 'al': {
            const t = p.tuccar?.[sayi(n.i) ? n.i : -1];
            if (!t || t.alindi || k.kredi < t.fiyat || !y.han) return;
            k.kredi -= t.fiyat;
            t.alindi = true;
            parcaEkle(k, t.tur, t.n);
            p.degisti = true;
            return;
        }
        case 'god':
            if (e.god && metin(n.k)) god(y, p, g ?? null, n.k, Array.isArray(n.a) ? n.a.map(String) : []);
            return;
    }
}

/** Geliştirici komutları (OYUN_GOD=0 ile kapanır). */
function god(y: Yer, p: Pilot, g: Gemi | null, komut: string, a: string[]): void {
    const w = y.dunya;
    const tam = (i: number, v: number, min: number, max: number) => {
        const x = Math.floor(Number(a[i]));
        return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : v;
    };
    switch (komut) {
        case 'suru': if (g) suruYagdir(w, g, tam(0, 100, 1, 500)); break;
        case 'elit': if (g) elitDogur(w, g); break;
        case 'boss': bossuCagir(w); break;
        case 'olumsuz': if (g) g.olumsuz = !g.olumsuz; break;
        case 'hiz': if (g) g.hizCarpani = g.hizCarpani > 1 ? 1 : 3; break;
        case 'sarj': if (g) g.cd = {}; break;
        case 'oldur': hepsiniOldur(w); break;
        case 'kaybet': if (g && !g.olu) gemiOldu(w, g); break;
        case 'kredi':
            p.kayit.kredi += tam(0, 10000, 1, 1e7);
            if (!p.yedekKayit) p.kaydet = true;
            break;
        case 'parca': {
            const rast = parcaZarla(y.zar, 5, 0, true);
            const tur = turVarMi(a[0]) ? a[0] : rast.tur;
            parcaEkle(p.kayit, tur, tam(1, rast.n, 0, 4) as Nadirlik);
            p.degisti = true;
            if (!p.yedekKayit) p.kaydet = true;
            break;
        }
        case 'gec':
            hepsiniOldur(w);
            if (w.faz === 'savas' || w.faz === 'boss') { w.faz = 'bitti'; w.fazT = 0; w.bossUyari = -1; }
            break;
        case 'sifirla': {
            if (p.yedekKayit) break;   // yalnızca handa
            const han = p.kayit.han;
            p.kayit = yeniKayit(p.ad);
            p.kayit.han = han;
            yapiYenile(y, p);
            break;
        }
    }
}
