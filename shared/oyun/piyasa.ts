// Ekonomi: madenler hem alet hem para. Her açık istasyonda bir Borsa var; fiyat stoktan çıkar, her alış satış onu oynatır.
// Tüccarlar ucuz istasyondan pahalıya taşır, arada bir haber bir madeni kıtlaştırır. Pazar'da parçalar madenle satılır.

import { HANLAR, galaksi, uzaklik } from './galaksi';
import { parcaZarla, zarAt } from './ganimet';
import { KAPTANLAR } from './kaptan';
import { MADENLER, MADEN_TURLERI, type MadenKesesi, type MadenTur } from './maden';
import { TURLER, parcaFiyati, type Nadirlik, type Parca } from './parca';
import { KIMLIK } from './yildiz';

/** Bir birimin galaksideki olağan fiyatı (Kredi) ve bir istasyonun olağan stoğu: yıldızı azsa pahalı ve az bulunur. */
export const TABAN: Record<MadenTur, { fiyat: number; stok: number }> = {
    bakir: { fiyat: 6, stok: 260 }, kukurt: { fiyat: 7, stok: 240 }, elmas: { fiyat: 13, stok: 170 }, yakut: { fiyat: 36, stok: 60 },
    kobalt: { fiyat: 40, stok: 55 }, iridyum: { fiyat: 90, stok: 24 }, oniks: { fiyat: 150, stok: 16 },
};
/** İstasyonun payı: alırken fazlasını, satarken eksiğini öder. */
export const PAY = 0.05;
const ESNEKLIK = 0.6, KAT_EN_AZ = 0.35, KAT_EN_COK = 3.2;
/** Fiyat çizgisi: bu kadar nokta, bu aralıkla (sn). */
export const GECMIS = 30, GECMIS_ARA = 60;
const ADIM = 10, ILAN_SAYISI = 7, ILAN_OMRU = 2_400;
/** Pilotun aynı anda duran ilanı. */
export const ILAN_TAVAN = 4;

export interface Haber { maden: MadenTur; kat: number; bitis: number; metin: string }
export interface Ilan { id: number; satici: string; parca: Parca; maden: MadenTur; adet: number; bitis: number }
export interface IstasyonPiyasasi { stok: MadenKesesi; gecmis: Record<MadenTur, number[]>; haber: Haber | null; ilan: Ilan[] }
export interface Piyasa { ist: Record<string, IstasyonPiyasasi>; t: number; gecmisT: number; haberT: number; sonrakiId: number }

const ACIK = HANLAR.filter(h => !h.han!.dusmus);
export const borsaVar = (kod: string): boolean => ACIK.some(h => h.kod === kod);

/** İstasyonun çevresinde (3.000 ışık yılı) o madenin yıldızı ne kadar sık: galaksi ortalamasına oranı. */
const bolluk: Record<string, MadenKesesi> = {};
function bollukOf(kod: string): MadenKesesi {
    if (bolluk[kod]) return bolluk[kod];
    const h = ACIK.find(q => q.kod === kod)!, say = Object.fromEntries(MADEN_TURLERI.map(m => [m, 0])) as MadenKesesi, hepsi = { ...say };
    let yakin = 0;
    for (const s of galaksi()) {
        const m = KIMLIK[s.yildiz].maden;
        hepsi[m]++;
        if (uzaklik(s, h) <= 3_000) { say[m]++; yakin++; }
    }
    const n = galaksi().length;
    // Az örnekli komşulukta uçuk oran çıkmasın diye ortalamaya çekilir
    return bolluk[kod] = Object.fromEntries(MADEN_TURLERI.map(m => [m, (say[m] + 2) / ((yakin * hepsi[m]) / n + 2)])) as MadenKesesi;
}
export const hedefStok = (kod: string, m: MadenTur): number => TABAN[m].stok * Math.max(0.4, Math.min(2.2, bollukOf(kod)[m] ** 0.5));
const yerelFiyat = (kod: string, m: MadenTur): number => TABAN[m].fiyat * Math.max(0.65, Math.min(1.6, bollukOf(kod)[m] ** -0.35));

const fiyatAt = (kod: string, m: MadenTur, stok: number, kat: number): number =>
    yerelFiyat(kod, m) * kat * Math.max(KAT_EN_AZ, Math.min(KAT_EN_COK, (hedefStok(kod, m) / Math.max(1, stok)) ** ESNEKLIK));
const haberKati = (q: IstasyonPiyasasi, m: MadenTur): number => (q.haber?.maden === m ? q.haber.kat : 1);
/** O anki orta fiyat (Kredi/birim). */
export const fiyat = (p: Piyasa, kod: string, m: MadenTur): number => fiyatAt(kod, m, p.ist[kod].stok[m], haberKati(p.ist[kod], m));

/** `adet` > 0 alış, < 0 satış: her birim fiyatı oynatarak toplam Kredi. Stoğu aşan alış olmaz (null). */
export function bedel(p: Piyasa, kod: string, m: MadenTur, adet: number): number | null {
    const q = p.ist[kod], kat = haberKati(q, m);
    if (adet > 0 && adet > q.stok[m] - 1) return null;
    let stok = q.stok[m], top = 0;
    for (let i = 0; i < Math.abs(adet); i++) {
        if (adet > 0) { top += fiyatAt(kod, m, stok, kat); stok--; } else { stok++; top += fiyatAt(kod, m, stok, kat); }
    }
    return adet > 0 ? Math.ceil(top * (1 + PAY)) : Math.floor(top * (1 - PAY));
}
/** Stoğu oynatır; Krediyi ve keseyi çağıran işler. */
export function islem(p: Piyasa, kod: string, m: MadenTur, adet: number): void { p.ist[kod].stok[m] = Math.max(0, p.ist[kod].stok[m] - adet); }

const HABERLER: readonly [number, string][] = [
    [2.2, 'reaktör arızası, {m} arıyor'], [1.9, 'tersane siparişi aldı, {m} topluyor'], [2.5, 'konvoyu gelmedi, {m} tükendi'], [1.7, 'depoları boşaltıldı, {m} lazım'],
    [0.5, 'yeni damar buldu, {m} ucuzladı'], [0.55, 'iki konvoy birden geldi, {m} fazlası var'],
];

export function piyasaKur(zar: () => number): Piyasa {
    const p: Piyasa = { ist: {}, t: 0, gecmisT: 0, haberT: 120, sonrakiId: 1 };
    for (const h of ACIK) {
        const stok = Object.fromEntries(MADEN_TURLERI.map(m => [m, hedefStok(h.kod, m) * (0.6 + zar() * 0.9)])) as MadenKesesi;
        p.ist[h.kod] = { stok, gecmis: Object.fromEntries(MADEN_TURLERI.map(m => [m, [] as number[]])) as Record<MadenTur, number[]>, haber: null, ilan: [] };
    }
    for (let i = 0; i < GECMIS * GECMIS_ARA / ADIM; i++) piyasaAdim(p, ADIM, 0, zar);
    return p;
}

/** Her on saniyede: üretim ve tüketim stoğu olağanına çeker, tüccarlar komşu istasyonlar arasında taşır, haber doğar ve biter. */
export function piyasaAdim(p: Piyasa, dt: number, zaman: number, zar: () => number): void {
    if ((p.t += dt) < ADIM) return;
    p.t -= ADIM;
    for (const [kod, q] of Object.entries(p.ist)) {
        if (q.haber && q.haber.bitis <= zaman) q.haber = null;
        for (const m of MADEN_TURLERI) {
            const h = hedefStok(kod, m);
            q.stok[m] = Math.max(0, q.stok[m] + (h - q.stok[m]) * 0.004 + h * (zar() - 0.5) * 0.03);
        }
    }
    for (let k = 0; k < 4; k++) {
        const i = Math.floor(zar() * (ACIK.length - 1)), a = ACIK[i].kod, b = ACIK[i + 1].kod, m = MADEN_TURLERI[Math.floor(zar() * MADEN_TURLERI.length)];
        const [ucuz, pahali] = fiyat(p, a, m) < fiyat(p, b, m) ? [a, b] : [b, a];
        if (fiyat(p, pahali, m) < fiyat(p, ucuz, m) * 1.25) continue;
        const n = Math.min(p.ist[ucuz].stok[m] * 0.08, hedefStok(pahali, m) * 0.05);
        p.ist[ucuz].stok[m] -= n; p.ist[pahali].stok[m] += n;
    }
    if ((p.gecmisT += ADIM) >= GECMIS_ARA) {
        p.gecmisT = 0;
        for (const [kod, q] of Object.entries(p.ist)) for (const m of MADEN_TURLERI) { q.gecmis[m].push(Math.round(fiyat(p, kod, m) * 10) / 10); if (q.gecmis[m].length > GECMIS) q.gecmis[m].shift(); }
    }
    if ((p.haberT -= ADIM) <= 0) {
        p.haberT = 150 + zar() * 200;
        const h = ACIK[Math.floor(zar() * ACIK.length)], m = MADEN_TURLERI[Math.floor(zar() * MADEN_TURLERI.length)], [kat, metin] = HABERLER[Math.floor(zar() * HABERLER.length)];
        if (zaman > 0 && !p.ist[h.kod].haber) p.ist[h.kod].haber = { maden: m, kat, bitis: zaman + 900 + zar() * 600, metin: `${h.ad} ${metin.replace('{m}', MADENLER[m].ad)}` };
    }
}

// ---------------------------------------------------------------- Pazar

/** Parçanın Kredi değeri: rengi, verimi, kalibrasyonu ve yuvaları. */
export const parcaDegeri = (p: Pick<Parca, 'tur' | 'n' | 'zar' | 'kalite' | 'taslar' | 'essiz'>): number =>
    parcaFiyati(p) * (0.55 + 0.45 * ((p.zar ?? 100) / 100) ** 2) * (1 + (p.kalite ?? 0) / 40) * (1 + 0.15 * (p.taslar?.length ?? 0)) * (p.essiz ? 3 : 1);
/** Rengin konuşulan parası: değerli parça değerli madenle satılır. */
const PARA: Record<Nadirlik, readonly MadenTur[]> = { 0: ['bakir', 'kukurt'], 1: ['kukurt', 'elmas'], 2: ['elmas', 'yakut'], 3: ['yakut', 'kobalt'], 4: ['iridyum', 'oniks'] };

function ilanKur(p: Piyasa, kod: string, sv: number, zaman: number, zar: () => number): Ilan {
    const z = parcaZarla(zar, sv, 0), parca: Parca = { id: '', tur: z.tur, n: z.n };
    if (TURLER[z.tur].sinif !== 'destek') parca.zar = zarAt(zar);
    const maden = PARA[z.n][Math.floor(zar() * PARA[z.n].length)];
    // Satıcı değerini tam bilmez: arada ucuz ilan çıkar
    const adet = Math.max(1, Math.round(parcaDegeri(parca) * (0.65 + zar() * 0.8) / fiyat(p, kod, maden)));
    return { id: p.sonrakiId++, satici: KAPTANLAR[Math.floor(zar() * KAPTANLAR.length)].ad, parca, maden, adet, bitis: zaman + ILAN_OMRU * (0.5 + zar()) };
}
/** İstasyonun ilanları: süresi dolan ve satılan gider, yerine yenisi gelir. Pilot görünce tazelenir. */
export function ilanlariTazele(p: Piyasa, kod: string, sv: number, zaman: number, zar: () => number): void {
    const q = p.ist[kod];
    q.ilan = q.ilan.filter(i => i.bitis > zaman);
    while (q.ilan.length < ILAN_SAYISI) q.ilan.push(ilanKur(p, kod, sv, zaman, zar));
    q.ilan.sort((a, b) => b.parca.n - a.parca.n || a.id - b.id);
}

/** Pilotun ilanı: bir dakikada satılma olasılığı. Değerinin altındaki çabuk, üstündeki zor satılır; iki katını kimse vermez. */
export function satilmaSansi(istenen: number, deger: number): number {
    const oran = istenen / Math.max(1, deger);
    return oran >= 2 ? 0 : Math.min(0.6, 0.12 * (1 / oran) ** 2.2 * (1 - oran / 2) * 2);
}

/** Diskten gelen piyasa: bozuksa yenisi. */
export function piyasaOku(ham: unknown, zar: () => number): Piyasa {
    const yeni = piyasaKur(zar), h = ham as Partial<Piyasa> | null;
    if (!h || typeof h !== 'object' || !h.ist || typeof h.ist !== 'object') return yeni;
    for (const [kod, q] of Object.entries(yeni.ist)) {
        const e = (h.ist as Record<string, Partial<IstasyonPiyasasi> | undefined>)[kod];
        for (const m of MADEN_TURLERI) {
            const v = e?.stok?.[m], l = e?.gecmis?.[m];
            if (typeof v === 'number' && Number.isFinite(v) && v >= 0) q.stok[m] = Math.min(v, hedefStok(kod, m) * 6);
            if (Array.isArray(l) && l.length && l.every(x => typeof x === 'number' && Number.isFinite(x))) q.gecmis[m] = l.slice(-GECMIS);
        }
    }
    return yeni;
}
