// Evren (G2-G3, YENIDEN_TASARIM §17): tek ortak galakside her dolu yer ayrı bir dünya. Yer = bir
// sistemin varış yeri (han ya da yıldız yakını; kod = sistem kodu) ya da bir gezegeni (kod = SİSTEM/n).
// Sistemler arası sıçrama yakıt yer; sistemin içinde yolculuk bedava.
//
// Handan ayrılınca kayıt yedeklenir (risk başlar). Açık bir hana varınca yanaşılır: yedek
// silinir, kayıt diske yazılır (ambar güvende). Ölünce kayıt yedeğe döner (bulunan parçalar
// gider, Kredi'nin yarısı kalır) ve pilot son yanaştığı handa doğar. İçinde çevrimiçi kimse
// kalmayan yer YER_OMRU sn sonra kapanır; yaratıklar bir sonraki açılışta yeniden zarlanır.
//
// Her yer bir Sefer gibi kurulur (durum hep 'sistem'): sefer.ts'teki niyetler, kazanç ve ağ
// paketi olduğu gibi çalışır. Sefer akışı (hangar, oylama, sonuç) burada hiç çağrılmaz, uyur.

import type { Gx, PilotSatiri } from './ag';
import { D } from './denge';
import { ALAN_KODU, adim, gemiOldu, sistemKur } from './dunya';
import { GK, acikHan, karis, sistemBul, sistemKodu, uzaklik, yakitBedeli, yerCoz, zenginlik, type Sistem, type YerTanim } from './galaksi';
import { parcaZarla } from './ganimet';
import { zarci } from './harita';
import { kopya, yeniKayit, type Kayit } from './kayit';
import { parcaFiyati } from './parca';
import { gemiyiKoy, kazancIsle, mesaj, niyet, yapiOf, yapiYenile, type Katilimci, type Niyet, type Sefer } from './sefer';

/** Sıçrama hazırlığı (sn): gemi uçabilir ama ateş edemez. */
export const SICRAMA_HAZIRLIK = 5;
/** Yolculuk (sn): gemi hiçbir sistemde değildir, istemci tüneli çizer. */
export const SICRAMA_YOLU = 3.5;
/** Sistemin içinde başka bir yere yolculuk (sn, G3): hazırlık aynı, yakıt yok. */
export const SEYIR_YOLU = 2;
/** Boşalan yer bu kadar sn sonra kapanır. */
export const YER_OMRU = 60;

export interface Pilot extends Katilimci {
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

export interface Yer extends Sefer {
    kod: string;
    sistem: Sistem;
    /** Sistemin içinde hangi yer (G3): varış (han ya da yıldız yakını) ya da bir gezegen. */
    tanim: YerTanim;
    /** Açık han: istasyon, tüccar, yanaşma; yaratık yok. */
    han: boolean;
    /** İçinde çevrimiçi kimse olmadan geçen sn. */
    bos: number;
    katilimcilar: Record<string, Pilot>;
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

/** Tehlike 1-5 → düşman seviyesi (eski Bölge tabanlarıyla aynı: 1, 6, 11, 16, 21). */
export const tehlikeSeviyesi = (t: number) => Math.max(1, Math.round(1 + (t - 1) * 5));

function yerAc(e: Evren, kod: string, oyuncu = 1): Yer {
    const { sistem, yer: tanim } = yerCoz(kod)!;
    const han = tanim.tur === 'han' && acikHan(sistem);
    const dunya = sistemKur({
        // Gök (yıldız, gezegenler) adresten gelir, her seferinde aynı; yaratıklar her açılışta yeni.
        // Dünya tohumu yer başına ayrı: istemci yer değişince sahneyi yeniden kurar (gökü sistemin tohumundan çizer).
        tohum: tanim.sira ? karis(sistem.tohum, tanim.sira, 0x7e1) : sistem.tohum,
        seviye: tehlikeSeviyesi(sistem.tehlike), tur: han ? 'istasyon' : 'savas',
        yedek: -1, oyuncu, zar: (e.zar() * 0xffffffff) >>> 0, zengin: zenginlik(sistem),
    });
    const y: Yer = {
        durum: 'sistem', bolge: 1, harita: null, haritaSurum: 0, ogretici: false, dugum: kod, gecilen: [],
        dunya, sistemNo: e.sonrakiNo++, oylama: null, hedefDugum: null, gecisKalan: 0, sonucKalan: 0,
        kazandi: null, finalYenildi: false, katilimcilar: {}, cikanlar: [], god: e.god, zar: e.zar,
        kod, sistem, tanim, han, bos: 0,
    };
    e.yerler[kod] = y;
    return y;
}

function yeniPilot(id: string, ad: string, kayit: Kayit): Pilot {
    return {
        id, ad, kayit, yedekKayit: null, kazanilan: 0, cevrimici: true, hazir: false, tuccar: null, sonuc: null,
        sonucTamam: false, gemi: null, gemiSistem: 0, yapi: yapiOf(kayit), degisti: true, kaydet: false,
        yer: kayit.han, sicrama: null, yolda: 0, olum: -1, takip: null,
    };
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

/** İstemciden gelen her şey: sıçrama burada, gerisi yerin sefer niyetine gider. */
export function evrenNiyet(e: Evren, id: string, n: Niyet): void {
    const p = e.pilotlar[id];
    if (!p || !p.cevrimici || !n || typeof n !== 'object' || p.yolda > 0) return;
    const y = e.yerler[p.yer];
    if (!y) return;
    const g = y.dunya.gemiler[id];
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
        case 'takip': {
            if (n.id === null) p.takip = null;
            else if (typeof n.id === 'string' && n.id !== id && e.pilotlar[n.id]?.cevrimici === true) p.takip = n.id;
            return;
        }
        case 'hazir': case 'bolge': case 'oy': case 'tamam':
            return;   // sefer akışı uyur
        case 'god':
            if (!e.god || typeof n.k !== 'string') return;
            if (n.k === 'kaybet') { if (g && !g.olu) gemiOldu(y.dunya, g); return; }
            if (n.k === 'sifirla') {
                if (p.yedekKayit) return;   // yalnızca handa
                const han = p.kayit.han;
                p.kayit = yeniKayit(p.ad);
                p.kayit.han = han;
                yapiYenile(y, p);
                return;
            }
            if (n.k === 'tahliye' || n.k === 'kazan' || n.k === 'yedek') return;
            break;
    }
    niyet(y, id, n);
}
