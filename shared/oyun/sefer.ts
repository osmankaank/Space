// Sefer (§2, §5-§9): hangar → sistemler → oylama → taşıma gemisi → sonuç.
// Sunucudaki herkes aynı ekiptedir.
// shortcut: sunucu başına tek ekip; birden çok ekip gerekince oda kodu eklenir.

import { D } from './denge';
import {
    adim, beceri, bossuCagir, elitDogur, gemiEkle, gemiYapisi, git, hepsiniOldur, kalanParcalariTopla, kilitle,
    saldir, sistemKur, suruYagdir, tahliyeBaslat, OLUM_KODU, type Dunya, type Gemi,
} from './dunya';
import { parcaZarla, renkZarla, type ParcaZari } from './ganimet';
import { DUGUM_ADI, dugum, haritaUret, ogreticiHaritasi, oylamaSonucu, zarci, type Harita } from './harita';
import { acikKareler, birlestir, cubukDegistir, kaldir, kopya, parcaEkle, plakaAc, sat, yeniKayit, yerlestir, type Kayit } from './kayit';
import { CUBUK_BOYU, parcaAdi, parcaFiyati, turVarMi, yapiHesapla, type Nadirlik, type TurId, type Yapi } from './parca';

export type SeferDurum = 'hangar' | 'sistem' | 'gecis' | 'sonuc';

export interface TuccarSatiri { tur: TurId; n: Nadirlik; fiyat: number; alindi: boolean }

export interface Sonuc {
    kazandi: boolean;
    /** Eve gelen Kredi (batınca kazanılanın yarısı). */
    kredi: number;
    /** Seferde bulunan parçalar; batınca kaybolanlar. */
    parcalar: ParcaZari[];
    bolgeAcildi: number | null;
}

export interface Katilimci {
    id: string;
    ad: string;
    kayit: Kayit;
    /** Sefer başındaki kayıt: batarsa buna dönülür (§2). null = seferde değil. */
    yedekKayit: Kayit | null;
    /** Bu seferde toplanan Kredi. */
    kazanilan: number;
    cevrimici: boolean;
    hazir: boolean;
    sandik: ParcaZari[] | null;
    tuccar: TuccarSatiri[] | null;
    sonuc: Sonuc | null;
    sonucTamam: boolean;
    /** Çevrimdışıyken saklanan gemi; aynı sisteme dönerse aynen geri gelir. */
    gemi: Gemi | null;
    gemiSistem: number;
    yapi: Yapi;
    /** Özel 'ben' mesajı yeniden gönderilsin. */
    degisti: boolean;
    /** Kayıt diske yazılsın (seferde değilken). */
    kaydet: boolean;
}

export interface Oylama {
    secenekler: string[];
    oylar: Record<string, string>;
    /** -1: ilk oy bekleniyor (§5: süre ilk oyla başlar). */
    kalan: number;
}

export interface Sefer {
    durum: SeferDurum;
    bolge: number;
    harita: Harita | null;
    haritaSurum: number;
    ogretici: boolean;
    dugum: string | null;
    gecilen: string[];
    dunya: Dunya;
    sistemNo: number;
    oylama: Oylama | null;
    hedefDugum: string | null;
    gecisKalan: number;
    sonucKalan: number;
    kazandi: boolean | null;
    finalYenildi: boolean;
    sandikAcildi: boolean;
    katilimcilar: Record<string, Katilimci>;
    /** Silinen katılımcılar: sunucu kayıtlarını yazıp boşaltır. */
    cikanlar: Katilimci[];
    god: boolean;
    zar: () => number;
}

export type Niyet =
    | { t: 'git'; x: number; z: number }
    | { t: 'kilit'; id: number | null }
    | { t: 'saldir'; ac: boolean }
    /** Q, W, E, R: çubuğun 1-4. kutusundaki silahı bir kez ateşle. */
    | { t: 'beceri'; i: number }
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
    | { t: 'hazir'; ac: boolean }
    | { t: 'bolge'; b: number }
    | { t: 'oy'; s: string }
    | { t: 'sandik'; i: number }
    | { t: 'tamam' }
    | { t: 'god'; k: string; a?: string[] };

const HANGAR_YEDEK = 999;

// ---------------------------------------------------------------- kurulum

export function seferKur(tohum = Date.now() >>> 0, god = true): Sefer {
    return {
        durum: 'hangar', bolge: 1, harita: null, haritaSurum: 0, ogretici: false,
        dugum: null, gecilen: [], dunya: sistemKur({ tohum, seviye: 1, tur: 'hangar', yedek: HANGAR_YEDEK }),
        sistemNo: 1, oylama: null, hedefDugum: null, gecisKalan: 0, sonucKalan: 0, kazandi: null,
        finalYenildi: false, sandikAcildi: false, katilimcilar: {}, cikanlar: [], god, zar: zarci(tohum ^ 0x2545f491),
    };
}

const yapiOf = (k: Kayit) => yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk);
const cevrimici = (s: Sefer) => Object.values(s.katilimcilar).filter(k => k.cevrimici);
const seferdekiler = (s: Sefer) => cevrimici(s).filter(k => k.yedekKayit);

function mesaj(s: Sefer, metin: string): void {
    s.dunya.olaylar.push(['s', metin]);
}

/** Izgara değişti: değerleri yeniden hesapla, gemiye uygula. */
function yapiYenile(s: Sefer, k: Katilimci): void {
    k.yapi = yapiOf(k.kayit);
    const g = s.dunya.gemiler[k.id];
    if (g) gemiYapisi(g, k.yapi);
    k.degisti = true;
    if (!k.yedekKayit) k.kaydet = true;
}

function gemiyiKoy(s: Sefer, k: Katilimci): void {
    if (s.dunya.gemiler[k.id]) return;
    if (k.gemi && k.gemiSistem === s.sistemNo) {
        s.dunya.gemiler[k.id] = k.gemi;
        gemiYapisi(k.gemi, k.yapi);
    } else gemiEkle(s.dunya, k.id, k.ad, k.yapi);
    k.gemi = null;
}

/** Oyuncu bağlandı (ya da geri geldi). `kayit` yalnızca yeni katılımcı için kullanılır. */
export function katil(s: Sefer, id: string, ad: string, kayit: Kayit): Katilimci {
    let k = s.katilimcilar[id];
    if (!k) {
        k = {
            id, ad, kayit, yedekKayit: null, kazanilan: 0, cevrimici: true, hazir: false,
            sandik: null, tuccar: null, sonuc: null, sonucTamam: false, gemi: null, gemiSistem: 0,
            yapi: yapiOf(kayit), degisti: true, kaydet: false,
        };
        s.katilimcilar[id] = k;
        // Sefer sürerken gelen ekibe katılır; riski o andan başlar.
        if (s.durum === 'sistem' || s.durum === 'gecis') {
            k.yedekKayit = kopya(kayit);
            k.kayit.istatistik.sefer++;
            s.dunya.yedek++;
            mesaj(s, `${ad} sefere katıldı`);
        }
    }
    k.cevrimici = true;
    k.degisti = true;
    if (s.durum !== 'gecis') gemiyiKoy(s, k);
    return k;
}

/** Bağlantı koptu. Hangarda katılımcı silinir; seferde gemisi saklanır, sonuç ona da işler. */
export function ayril(s: Sefer, id: string): void {
    const k = s.katilimcilar[id];
    if (!k) return;
    k.cevrimici = false;
    k.hazir = false;
    const g = s.dunya.gemiler[id];
    if (g) { k.gemi = g; k.gemiSistem = s.sistemNo; delete s.dunya.gemiler[id]; }
    if (!k.yedekKayit) { delete s.katilimcilar[id]; s.cikanlar.push(k); }
    if (s.oylama) delete s.oylama.oylar[id];
}

// ---------------------------------------------------------------- akış

function seferBaslat(s: Sefer): void {
    const ks = cevrimici(s);
    for (const k of ks) {
        k.yedekKayit = kopya(k.kayit);
        k.kayit.istatistik.sefer++;
        k.kazanilan = 0;
        k.hazir = false;
        k.sonuc = null;
        k.sonucTamam = false;
    }
    s.ogretici = ks.every(k => !k.kayit.ogretici);
    const enAz = Math.min(...ks.map(k => k.kayit.bolge));
    s.bolge = s.ogretici ? 1 : Math.max(1, Math.min(s.bolge, enAz));
    const tohum = (s.zar() * 0xffffffff) >>> 0;
    s.harita = s.ogretici ? ogreticiHaritasi(tohum) : haritaUret(tohum, s.bolge);
    s.haritaSurum++;
    s.gecilen = [];
    s.finalYenildi = false;
    s.kazandi = null;
    s.durum = 'sistem';
    sistemeGir(s, s.harita.baslangic, D.YEDEK_TABAN + ks.length - 1);
    mesaj(s, s.ogretici ? 'İlk sefer: radarda düşman ara, tıklayıp seç, BOŞLUK ile saldır' : `Sefer başladı — Bölge ${s.bolge}`);
}

/** Sistemden çıkarken: yerdeki parçalar sahibine, seçilmemiş sandık ilk seçenekle kapanır. */
function sistemiKapat(s: Sefer): void {
    kalanParcalariTopla(s.dunya);
    for (const k of Object.values(s.katilimcilar)) {
        if (k.sandik) { const p = k.sandik[0]; parcaEkle(k.kayit, p.tur, p.n); k.sandik = null; k.degisti = true; }
        k.tuccar = null;
    }
    kazancIsle(s);
}

function sistemeGir(s: Sefer, id: string, yedek: number): void {
    const d = dugum(s.harita!, id)!;
    sistemiKapat(s);
    s.dunya = sistemKur({
        tohum: d.tohum, seviye: d.seviye, tur: d.tur, yedek,
        oyuncu: Math.max(1, seferdekiler(s).length), ogretici: s.ogretici ? d.sutun + 1 : 0,
    });
    s.sistemNo++;
    s.durum = 'sistem';
    s.dugum = id;
    s.gecilen.push(id);
    s.oylama = null;
    s.hedefDugum = null;
    s.sandikAcildi = false;
    if (s.ogretici && d.sutun === 1) s.dunya.ilkDusus = 'coklu';
    for (const k of seferdekiler(s)) {
        k.gemi = null;
        gemiEkle(s.dunya, k.id, k.ad, k.yapi);   // can ve kalkan her sistemde dolar (§7)
        if (d.tur === 'istasyon') {
            k.tuccar = [0, 1, 2].map(() => {
                const p = parcaZarla(s.zar, d.seviye, 1, d.seviye >= 3);
                return { ...p, fiyat: parcaFiyati(p), alindi: false };
            });
            k.degisti = true;
        }
    }
    if (d.tur === 'istasyon') oylamaAc(s);
    mesaj(s, `${DUGUM_ADI[d.tur]} sistemi — seviye ${d.seviye}`);
    if (s.ogretici && d.sutun === 1) mesaj(s, 'Dikkat: birine vurursan çevresindekiler de gelir. Kırmızı adlılar yaklaşınca saldırır.');
    if (s.ogretici && d.tur === 'final') mesaj(s, "Son sistem: boss'u yen, sonra taşıma gemisini koru.");
}

function oylamaAc(s: Sefer): void {
    const d = dugum(s.harita!, s.dugum!)!;
    s.oylama = { secenekler: [...d.baglar, 'ev'], oylar: {}, kalan: -1 };
}

function oylamaBitir(s: Sefer): void {
    const o = s.oylama!;
    const secim = oylamaSonucu(o.oylar, o.secenekler, s.zar);
    if (!secim) return;
    s.oylama = null;
    if (secim === 'ev') {
        tahliyeBaslat(s.dunya);
        return;
    }
    s.durum = 'gecis';
    s.hedefDugum = secim;
    s.gecisKalan = D.GECIS_SURESI;
    const d = dugum(s.harita!, secim)!;
    mesaj(s, `Sıçrama: ${DUGUM_ADI[d.tur]} (seviye ${d.seviye})`);
}

function bitir(s: Sefer, kazandi: boolean): void {
    const w = s.dunya;
    sistemiKapat(s);
    for (const d of w.dusmanlar) {
        if (d.olu) continue;
        d.olu = true;
        w.olaylar.push(['o', d.id, Math.round(d.x), Math.round(d.z), OLUM_KODU[d.tur]]);
    }
    w.dusmanlar = [];
    w.alanlar = [];
    w.faz = 'bitti';
    if (kazandi) w.tasima = null;
    for (const k of Object.values(s.katilimcilar)) {
        if (!k.yedekKayit) continue;
        const once = new Set(k.yedekKayit.parcalar.map(p => p.id));
        const bulunan = k.kayit.parcalar.filter(p => !once.has(p.id)).map(p => ({ tur: p.tur, n: p.n }));
        let bolgeAcildi: number | null = null;
        if (kazandi) {
            k.kayit.istatistik.donus++;
            if (s.ogretici) k.kayit.ogretici = true;
            else if (s.finalYenildi && s.bolge >= k.kayit.bolge && k.kayit.bolge < 5) {
                k.kayit.bolge = s.bolge + 1;
                bolgeAcildi = k.kayit.bolge;
            }
        } else {
            // Batınca sefere başlanan gemiye dönülür; Kredi'nin yarısı kalır (§2).
            const ist = k.kayit.istatistik;
            k.kayit = k.yedekKayit;
            k.kayit.istatistik = ist;
            k.kayit.kredi += Math.floor(k.kazanilan / 2);
        }
        k.sonuc = { kazandi, kredi: kazandi ? k.kazanilan : Math.floor(k.kazanilan / 2), parcalar: bulunan, bolgeAcildi };
        k.yedekKayit = null;
        k.sonucTamam = false;
        k.kaydet = true;
        yapiYenile(s, k);
    }
    s.kazandi = kazandi;
    s.durum = 'sonuc';
    s.sonucKalan = D.SONUC_SURESI;
    s.oylama = null;
    mesaj(s, kazandi ? 'Eve döndünüz! Ganimet sizin.' : 'Sefer kaybedildi.');
}

function hangaraDon(s: Sefer): void {
    for (const [id, k] of Object.entries(s.katilimcilar)) {
        if (!k.cevrimici) { delete s.katilimcilar[id]; s.cikanlar.push(k); }
    }
    s.dunya = sistemKur({ tohum: (s.zar() * 0xffffffff) >>> 0, seviye: 1, tur: 'hangar', yedek: HANGAR_YEDEK });
    s.sistemNo++;
    s.durum = 'hangar';
    s.harita = null;
    s.haritaSurum++;
    s.dugum = null;
    s.gecilen = [];
    s.oylama = null;
    s.kazandi = null;
    for (const k of cevrimici(s)) {
        k.sonuc = null;
        k.sonucTamam = false;
        k.hazir = false;
        k.gemi = null;
        k.degisti = true;
        gemiEkle(s.dunya, k.id, k.ad, k.yapi);
    }
}

/** Dünyanın bu tick'teki kazancını kalıcı kayıtlara işle. */
function kazancIsle(s: Sefer): void {
    const w = s.dunya;
    if (w.kazanc.kredi > 0) {
        // Kredi ortak: her çevrimiçi oyuncu tamamını alır.
        for (const k of cevrimici(s)) {
            k.kayit.kredi += w.kazanc.kredi;
            if (k.yedekKayit) k.kazanilan += w.kazanc.kredi;
            else k.kaydet = true;
        }
        w.kazanc.kredi = 0;
    }
    for (const { oyuncu, parca } of w.kazanc.parcalar) {
        const k = s.katilimcilar[oyuncu];
        if (!k) continue;
        parcaEkle(k.kayit, parca.tur, parca.n);
        k.degisti = true;
        if (!k.yedekKayit) k.kaydet = true;
    }
    w.kazanc.parcalar = [];
    for (const [id, n] of Object.entries(w.kazanc.kesilen)) {
        const k = s.katilimcilar[id];
        if (k) k.kayit.istatistik.kesilen += n;
    }
    w.kazanc.kesilen = {};
}

export function seferAdim(s: Sefer, dt: number): void {
    // Kimse yoksa sefer bekler: sayfayı yenileyen oyuncu kaldığı yerden döner.
    if (!cevrimici(s).length) return;
    const w = s.dunya;
    adim(w, dt);
    kazancIsle(s);

    switch (s.durum) {
        case 'hangar': {
            const ks = cevrimici(s);
            if (ks.length && ks.every(k => k.hazir)) seferBaslat(s);
            break;
        }
        case 'sistem': {
            if (w.kaybedildi) { bitir(s, false); break; }
            if (w.sicradi) { bitir(s, true); break; }
            const final = w.dugumTur === 'final';
            if (w.faz === 'sandik' && !s.sandikAcildi) sandikAc(s);
            if (final && (w.faz === 'sandik' || w.faz === 'bitti')) s.finalYenildi = true;
            if (w.faz === 'bitti') {
                if (final) tahliyeBaslat(w);
                else if (!s.oylama) oylamaAc(s);
            }
            if (s.oylama && s.oylama.kalan >= 0) {
                s.oylama.kalan -= dt;
                if (s.oylama.kalan <= 0) oylamaBitir(s);
            }
            break;
        }
        case 'gecis':
            s.gecisKalan -= dt;
            if (s.gecisKalan <= 0 && s.hedefDugum) sistemeGir(s, s.hedefDugum, w.yedek);
            break;
        case 'sonuc': {
            s.sonucKalan -= dt;
            const ks = cevrimici(s);
            if (s.sonucKalan <= 0 || ks.every(k => k.sonucTamam || !k.sonuc)) hangaraDon(s);
            break;
        }
    }
}

function sandikAc(s: Sefer): void {
    s.sandikAcildi = true;
    const w = s.dunya;
    const kayma = 1 + (w.dugumTur === 'elit' ? 1 : 0) + (w.dugumTur === 'final' ? 1 : 0);
    for (const k of seferdekiler(s)) {
        const sec: ParcaZari[] = [];
        // Aynı parça iki kez sunulmasın; tür havuzu dar kalırsa (erken seviye) 20 denemeden sonra kabul et.
        for (let deneme = 0; sec.length < 3; deneme++) {
            const p = parcaZarla(s.zar, w.seviye, kayma, w.seviye >= 3);
            if (deneme > 20 || !sec.some(q => q.tur === p.tur && q.n === p.n)) sec.push(p);
        }
        // Ara sıra Gövde Plakası; seviye 4'ten çok nadir Otomatik Ateşleyici (§3, §16).
        if (s.zar() < 0.15) sec[2] = { tur: 'plaka', n: 0 };
        if (w.seviye >= 4 && s.zar() < D.OTO_SANDIK) sec[1] = { tur: 'otomatik', n: renkZarla(s.zar, w.seviye, kayma) };
        k.sandik = sec;
        k.degisti = true;
    }
}

// ---------------------------------------------------------------- niyetler

const sayi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const metin = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 40;

/** İstemciden gelen her şey buradan geçer; bozuk alanlar sessizce yok sayılır. */
export function niyet(s: Sefer, id: string, n: Niyet): void {
    const k = s.katilimcilar[id];
    if (!k || !k.cevrimici || !n || typeof n !== 'object') return;
    const w = s.dunya;
    const g: Gemi | undefined = w.gemiler[id];
    const hangarda = s.durum === 'hangar';
    const istasyonda = w.dugumTur === 'istasyon' && s.durum === 'sistem';

    switch (n.t) {
        case 'git':
            if (g && sayi(n.x) && sayi(n.z)) git(w, g, n.x, n.z);
            break;
        case 'kilit':
            if (g && (n.id === null || sayi(n.id))) kilitle(w, g, n.id);
            break;
        case 'saldir':
            if (g) saldir(w, g, n.ac === true);
            break;
        case 'beceri':
            if (g && sayi(n.i) && n.i >= 1 && n.i < CUBUK_BOYU) beceri(w, g, Math.floor(n.i));
            break;
        case 'yerlestir':
            if (metin(n.p) && sayi(n.x) && sayi(n.y) && sayi(n.r) && yerlestir(k.kayit, { p: n.p, x: n.x, y: n.y, r: n.r })) yapiYenile(s, k);
            else k.degisti = true;   // istemci eski hâline dönsün
            break;
        case 'kaldir':
            if (metin(n.p) && kaldir(k.kayit, n.p)) yapiYenile(s, k);
            break;
        case 'ac':
            if (metin(n.p) && sayi(n.x) && sayi(n.y) && plakaAc(k.kayit, n.p, n.x, n.y)) {
                yapiYenile(s, k);
                mesaj(s, `${k.ad}: geminin bir karesi açıldı`);
            } else k.degisti = true;
            break;
        case 'cubuk':
            if (sayi(n.i) && sayi(n.j) && cubukDegistir(k.kayit, n.i, n.j)) yapiYenile(s, k);
            break;
        case 'birlestir': {
            if (!metin(n.p) || !(hangarda || istasyonda)) break;
            const r = birlestir(k.kayit, n.p);
            if (r.tamam) {
                k.kayit.kredi -= r.bedel;
                yapiYenile(s, k);
                mesaj(s, `${k.ad}: ${parcaAdi(r.yeni!)} birleştirildi`);
            }
            break;
        }
        case 'sat': {
            if (!metin(n.p) || !(hangarda || istasyonda)) break;
            const kredi = sat(k.kayit, n.p);
            if (kredi > 0) { k.kayit.kredi += kredi; yapiYenile(s, k); }
            break;
        }
        case 'al': {
            const t = k.tuccar?.[sayi(n.i) ? n.i : -1];
            if (!t || t.alindi || k.kayit.kredi < t.fiyat || !istasyonda) break;
            k.kayit.kredi -= t.fiyat;
            t.alindi = true;
            parcaEkle(k.kayit, t.tur, t.n);
            k.degisti = true;
            break;
        }
        case 'hazir':
            if (hangarda) k.hazir = n.ac === true;
            break;
        case 'bolge':
            if (hangarda && sayi(n.b)) {
                const enAz = Math.min(...cevrimici(s).map(x => x.kayit.bolge));
                s.bolge = Math.max(1, Math.min(enAz, Math.floor(n.b)));
            }
            break;
        case 'oy': {
            const o = s.oylama;
            if (!o || s.durum !== 'sistem' || !k.yedekKayit || !metin(n.s) || !o.secenekler.includes(n.s)) break;
            o.oylar[id] = n.s;
            const oyVeren = seferdekiler(s);
            if (oyVeren.every(x => o.oylar[x.id])) { oylamaBitir(s); break; }
            if (o.kalan < 0) o.kalan = D.OYLAMA_SURESI;
            break;
        }
        case 'sandik': {
            const p = k.sandik?.[sayi(n.i) ? n.i : -1];
            if (!p) break;
            parcaEkle(k.kayit, p.tur, p.n);
            k.sandik = null;
            k.degisti = true;
            break;
        }
        case 'tamam':
            k.sonucTamam = true;
            break;
        case 'god':
            if (s.god && metin(n.k)) god(s, k, g ?? null, n.k, Array.isArray(n.a) ? n.a.map(String) : []);
            break;
    }
}

function god(s: Sefer, k: Katilimci, g: Gemi | null, komut: string, a: string[]): void {
    const w = s.dunya;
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
        case 'yedek': w.yedek += 3; break;
        case 'kredi':
            k.kayit.kredi += tam(0, 10000, 1, 1e7);
            if (!k.yedekKayit) k.kaydet = true;
            break;
        case 'parca': {
            const rast = parcaZarla(s.zar, 5, 0, true);
            const tur = turVarMi(a[0]) ? a[0] : rast.tur;
            parcaEkle(k.kayit, tur, tam(1, rast.n, 0, 4) as Nadirlik);
            k.degisti = true;
            if (!k.yedekKayit) k.kaydet = true;
            break;
        }
        case 'gec':
            if (s.durum !== 'sistem') break;
            hepsiniOldur(w);
            if (w.faz === 'savas' || w.faz === 'boss') { w.faz = 'bitti'; w.fazT = 0; w.bossUyari = -1; }
            break;
        case 'tahliye': if (s.durum === 'sistem') tahliyeBaslat(w); break;
        case 'kazan': if (s.durum === 'sistem') w.sicradi = true; break;
        case 'kaybet': if (s.durum === 'sistem') w.kaybedildi = true; break;
        case 'sifirla':
            if (s.durum !== 'hangar') break;
            k.kayit = yeniKayit(k.ad);
            yapiYenile(s, k);
            break;
    }
}
