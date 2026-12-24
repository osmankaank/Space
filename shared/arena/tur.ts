// Bir turun durumu: on av, üç can, gemi ve ambar. Saf veri + saf geçişler; kayıt düz JSON'dur.

import { GUC, OZEL, PARCA, acikMi, tanim, type Esya, type GemiPlani, type ParcaKod, type Yer } from './tanim';
import { bagliYerler, enIyiYer, sigar } from './izgara';
import { ADLAR, buyuklukFarki, devUret, ekipUret, kimlikIlerlet, konukRakip, oduller, rakipUret, yeniEsya, type Rakip } from './uretec';
import { rastgele } from './savas';
import { parcaDegeri } from './pilot';

export const DOVUS_SAYISI = 10, CAN = 3, AMBAR = 18;

export interface Tur {
    v: 1;
    tohum: number;
    /** Sıradaki dövüş, 1..10; 11 tur bitti. */
    dovus: number;
    can: number;
    /** Aynı dövüşte kaçıncı deneme: rakipler değişsin. */
    deneme: number;
    gemi: GemiPlani;
    ambar: Esya[];
    /** Alınmayı bekleyen seçim: üçten biri. */
    secim: Esya[] | null;
    secimNeden: 'yandi' | 'yenilgi' | 'raunt' | null;
    /** Kokpite verilen parçaların toplamı; eşikleri geçtikçe kokpit bir renk atlar. */
    besin: number;
    koparilan: number;
    galibiyet: number;
    sure: number;
    bitti: 'sampiyon' | 'kayip' | null;
    /** Her dövüşe girilen geminin küçük resmi: sonda geminin hikâyesi. */
    album: string[];
    /** Oyuncuların yolladığı ve kendi eski gemilerin; boyu tutan dövüşte av olarak çıkar. */
    konuk: GemiPlani[];
    /** Bu tura başlarken bitirilmiş tur sayısı: hangi parçalar görülür. */
    acik: number;
    /** Zorluk katı; her sona varış bir üstünü açar. */
    kat: number;
    /** Günün turu (YYYY-AA-GG): o gün herkes aynı avları görür. */
    gun?: string;
    /** Bu dövüşte seni yenen gemi, parçaların üstünde: yeniden denerken üçüncü seçenek odur. */
    hasim?: Rakip;
    /** Geçen turu bitiren gemi: aynı dövüşte yine karşına çıkar. */
    eskiHasim?: { dovus: number; rakip: Rakip };
}

export function baslangicGemi(ad: string): GemiPlani {
    return { ad, yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }, { esya: yeniEsya('lazer'), x: 0, z: 2, d: 0 }, { esya: yeniEsya('motor'), x: 0, z: -2, d: 0 }] };
}

export const yeniTur = (ad: string, tohum: number, konuk: GemiPlani[] = [], acik = 99, kat = 0): Tur =>
    ({ v: 1, tohum, dovus: 1, can: CAN, deneme: 0, gemi: baslangicGemi(ad), ambar: [yeniEsya('kiris'), yeniEsya('zirh')], secim: null, secimNeden: null, besin: 0, koparilan: 0, galibiyet: 0, sure: 0, bitti: null, album: [], konuk, acik, kat });

/** Herkese aynı avlar: tohum günden gelir, konuk gemi ve kat yoktur, bütün parçalar açıktır. */
export const gunTuru = (ad: string, gun: string): Tur => ({ ...yeniTur(ad, Number(gun.replace(/\D/g, '')) * 31 % 1_000_000_007), gun });

export const devMi = (d: number): boolean => d === 5 || d === DOVUS_SAYISI;

export const turTohum = (t: Tur, ek = 0): number => (t.tohum * 7919 + t.dovus * 104729 + t.deneme * 1299709 + ek * 15485863) >>> 0;

/** Bu dövüşün üç avı: kolay, denk, zor. Zor olanın parçaları daha iyi. */
/** Kat arttıkça rakibin canı ve ustalığı. */
export const katCan = (kat: number): number => 1 + kat * 0.14;
export function avlar(t: Tur): Rakip[] {
    const l = avSec(t), h = t.dovus === 1 ? undefined : t.deneme ? t.hasim : t.eskiHasim?.dovus === t.dovus ? t.eskiHasim.rakip : undefined;
    for (const r of l) r.huy = { ...r.huy, beceri: Math.min(0.97, r.huy.beceri + t.kat * 0.05) };
    // Üçüncü dövüşten sonra avlardan biri çoğu zaman özel bir yerdedir
    const r = rastgele(turTohum(t, 8));
    if (t.dovus >= 3 && !devMi(t.dovus) && r() < 0.75) l[Math.floor(r() * l.length)].yer = (['mezarlik', 'gunes', 'mayin'] as const)[Math.floor(r() * 3)];
    const gor = new Set<string>(h ? [h.ad] : []);
    for (const q of h ? l.slice(0, 2) : l) { while (gor.has(q.ad) && !q.konuk) q.ad = q.plan.ad = ADLAR[(ADLAR.indexOf(q.ad) + 7) % ADLAR.length]; gor.add(q.ad); }
    if (h) l[2] = { ...h, huy: { ...h.huy, beceri: Math.min(0.97, h.huy.beceri + t.kat * 0.05) } };
    return l;
}
/** Mezarlıkta yüzen parçalar: kim önce kaparsa. */
export const sahipsizler = (t: Tur): Esya[] => oduller(Math.min(10, t.dovus + 1), rastgele(turTohum(t, 12)), 4 + Math.floor(t.dovus / 4), 0, t.acik);
function avSec(t: Tur): Rakip[] {
    if (t.dovus === 1) return ilkAvlar(t);
    const out: Rakip[] = [];
    if (devMi(t.dovus)) {
        // Üç dev, üçünde de başka özel parça: hangisini istiyorsan onu avla
        const r = rastgele(turTohum(t, 3)), var_ = new Set([...t.gemi.yerler.map(y => y.esya.kod), ...t.ambar.map(e => e.kod)]), oz = OZEL.filter(k => acikMi(k, t.acik)).sort(() => r() - 0.5).sort((a, b) => +var_.has(a) - +var_.has(b));
        return oz.slice(0, 3).map((k, i) => devUret(Math.min(10, t.dovus), k, turTohum(t, i + 1), t.acik));
    }
    const kn = t.dovus >= 3 ? t.konuk.filter(k => { const f = buyuklukFarki(k, t.dovus); return f > 0.72 && f < 1.35; }) : [], kr = rastgele(turTohum(t, 6));
    const ek = t.dovus >= 4 ? Math.floor(rastgele(turTohum(t, 5))() * 4) : -1;   // dörtte üç: seçeneklerden biri ekip
    for (let i = 0; i < 3; i++) {
        if (i === ek) { out.push(ekipUret(Math.min(10, t.dovus), turTohum(t, i + 1), t.acik)); continue; }
        if (i === 2 && kn.length && kr() < 0.7) { const k = kn[Math.floor(kr() * kn.length)]; out.push(konukRakip(k, Math.min(10, t.dovus), turTohum(t, i + 1))); continue; }
        const z = i - 1, r = rakipUret(Math.min(10, t.dovus), z, turTohum(t, i + 1), out.map(o => o.tema), t.acik);
        out.push(r);
    }
    return out;
}

/** İlk dövüş: üç basit gemi, her birinin kirişinin ucunda başka bir silah. Seçim aynı zamanda ilk silahını seçmektir. */
function ilkAvlar(t: Tur): Rakip[] {
    const r = rastgele(turTohum(t, 9)), ad = ['Taş', 'Kül', 'Diken', 'Toz', 'Kaya', 'Doru'].sort(() => r() - 0.5);
    return (['sacma', 'roket', 'lazer'] as ParcaKod[]).map((k, i) => {
        const iki = tanim(k).sekil.length === 2 && tanim(k).sekil[1][0] === 1;
        const yerler: Yer[] = [
            { esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }, { esya: yeniEsya('motor'), x: 0, z: -2, d: 0 },
            { esya: yeniEsya('kiris'), x: 1, z: 0, d: 1 }, { esya: yeniEsya(k), x: 3, z: 0, d: 0 },
        ];
        if (k === 'lazer') yerler.push({ esya: yeniEsya('hizlandirici'), x: 4, z: 0, d: 0 });
        if (iki) yerler.push({ esya: yeniEsya('zirh'), x: 3, z: -1, d: 0 });
        return { ad: ad[i], tema: (['pompaci', 'roketci', 'avci'] as const)[i], plan: { ad: ad[i], yerler }, huy: { beceri: 0.1, toplar: false, mesafe: k === 'sacma' ? 0.8 : 0.9, kokpit: 0.5 }, tohum: turTohum(t, i + 1), seviye: 1, zor: -1 };
    });
}

export function sonucla(t: Tur, kazandi: boolean, ganimet: { kod: ParcaKod; renk: number; sahip?: string }[], kalan: { kod: ParcaKod; renk: number }[], sure: number): void {
    const r = rastgele(turTohum(t, 77));
    t.sure += sure;
    if (kazandi) {
        t.galibiyet++;
        t.koparilan += ganimet.length;
        for (const g of ganimet) if (g.kod !== 'kokpit') t.ambar.push(yeniEsya(g.kod, g.renk, g.sahip === t.gemi.ad ? undefined : g.sahip));
        // Üstünde kalan yanmıştır. Hiçbir şey kurtaramayan küllerden birini seçer
        const k = kalan.filter(q => q.kod !== 'kokpit' && q.kod !== 'kiris');
        const sec: Esya[] = [];
        while (sec.length < 3 && k.length) { const q = k.splice(Math.floor(r() * k.length), 1)[0]; if (!sec.some(e => e.kod === q.kod)) sec.push(yeniEsya(q.kod, q.renk)); }
        while (sec.length < 3) sec.push(...oduller(t.dovus, r, 1, 0, t.acik));
        if (t.dovus >= DOVUS_SAYISI) { t.bitti = 'sampiyon'; t.dovus++; return; }
        if (!ganimet.some(g => g.kod !== 'kiris' && g.kod !== 'uzunkiris')) { t.secim = sec; t.secimNeden = 'yandi'; }
        t.dovus++; t.deneme = 0;
    } else {
        t.can--; t.deneme++;
        if (t.can <= 0) { t.bitti = 'kayip'; return; }
        // Yenilen güçlenir: üç parçadan biri, bir üst renkte
        t.secim = oduller(Math.min(10, t.dovus + 1), r, 3, 1, t.acik); t.secimNeden = 'yenilgi';
    }
}

/** Yenen gemi en iyi üç parçanın birer eşini, bir üst renkte, üstüne takar. */
export function hasimYap(t: Tur, r: Rakip): Rakip {
    if (r.hasim) return { ...r, tohum: turTohum(t, 92) };   // yeniden yenince üst üste yığmaz
    const plan = JSON.parse(JSON.stringify(r.plan)) as GemiPlani, rast = rastgele(turTohum(t, 91));
    let n = 0;
    for (const { esya: e } of t.gemi.yerler.filter(y => sayilir(y.esya.kod)).sort((a, b) => parcaDegeri({ ...b.esya, yan: 0 }) - parcaDegeri({ ...a.esya, yan: 0 }))) {
        if (n >= 3) break;
        const y = enIyiYer(plan, yeniEsya(e.kod, Math.min(4, e.renk + 1), t.gemi.ad), rast, 1);
        if (y) { plan.yerler.push(y); n++; }
    }
    return { ...r, plan, ekip: undefined, konuk: undefined, yer: undefined, zor: 1, hasim: n, tohum: turTohum(t, 92), huy: { ...r.huy, toplar: true } };
}

export function secimAl(t: Tur, i: number): void {
    if (!t.secim?.[i]) return;
    t.ambar.push(t.secim[i]);
    t.secim = null; t.secimNeden = null;
}

// ---------------------------------------------------------------- hangar işlemleri

export const birlesir = (a: Esya, b: Esya): boolean => a !== b && a.id !== b.id && a.kod === b.kod && a.renk === b.renk && a.renk < 4 && a.kod !== 'kokpit';

/** Ambardan ya da gemiden alıp ızgaraya koyar. Aynı parçanın üstüne konursa birleşir. Dönüş: ne oldu. */
export function koy(t: Tur, esya: Esya, x: number, z: number, d: 0 | 1, ustunde?: Yer): 'kondu' | 'birlesti' | 'sigmaz' | 'dolu' {
    const eski = t.gemi.yerler.find(y => y.esya === esya);
    if (ustunde && ustunde !== eski && birlesir(ustunde.esya, esya)) {
        kaldir(t, esya);
        ustunde.esya.renk++;
        return 'birlesti';
    }
    const y: Yer = { esya, x, z, d };
    if (!sigar(t.gemi, y, eski)) return 'sigmaz';
    if (!tasinir(t, esya)) return 'dolu';
    if (eski) { eski.x = x; eski.z = z; eski.d = d; }
    else { t.ambar = t.ambar.filter(e => e !== esya); t.gemi.yerler.push(y); }
    return 'kondu';
}
export function ambaraBirles(t: Tur, esya: Esya, hedef: Esya): boolean {
    if (!birlesir(esya, hedef)) return false;
    kaldir(t, esya);
    hedef.renk++;
    return true;
}
export function ambara(t: Tur, esya: Esya): boolean {
    if (esya.kod === 'kokpit') return false;
    if (t.ambar.includes(esya)) return true;
    kaldir(t, esya);
    t.ambar.push(esya);
    return true;
}
function kaldir(t: Tur, esya: Esya): void {
    t.ambar = t.ambar.filter(e => e !== esya);
    t.gemi.yerler = t.gemi.yerler.filter(y => y.esya !== esya);
}

const ESIK = [3, 8, 17, 30];
/** İşe yaramayan parça kokpite verilir: kokpit sağlamlaşır. Dönüş: renk atladı mı. */
export function besle(t: Tur, e: Esya): boolean {
    const k = t.gemi.yerler.find(y => y.esya.kod === 'kokpit')!.esya;
    if (e.kod === 'kokpit' || k.renk >= 4) return false;
    kaldir(t, e);
    t.besin += GUC[e.renk];
    if (t.besin < ESIK[k.renk]) return false;
    k.renk++;
    return true;
}
export const besinOrani = (t: Tur): number => { const r = t.gemi.yerler.find(y => y.esya.kod === 'kokpit')!.esya.renk, o = r ? ESIK[r - 1] : 0; return r >= 4 ? 1 : (t.besin - o) / (ESIK[r] - o); };

/** Kokpitin rengine göre taşıdığı parça sayısı. Kiriş sayılmaz: kol yapmak bedava, ne takacağın seçim. */
export const TASIMA = [8, 11, 14, 18, 22];
const sayilir = (k: ParcaKod): boolean => k !== 'kokpit' && k !== 'kiris' && k !== 'uzunkiris';
export const tasima = (t: Tur): { var_: number; en: number } => ({ var_: t.gemi.yerler.filter(y => sayilir(y.esya.kod)).length, en: TASIMA[t.gemi.yerler.find(y => y.esya.kod === 'kokpit')!.esya.renk] });
/** Bu parça gemiye eklenebilir mi: gemide olan yer değiştirir, kiriş her zaman girer. */
export const tasinir = (t: Tur, e: Esya): boolean => { const q = tasima(t); return !sayilir(e.kod) || q.var_ < q.en || t.gemi.yerler.some(y => y.esya === e); };

/** Dengeli bir gemide türlerin payı: kendi dizen önce eksik olanı takar. */
const PAY: Record<string, number> = { silah: 0.34, destek: 0.2, motor: 0.18, govde: 0.16, beceri: 0.08, pasif: 0.04 };
/** Ambardakileri gemiye kendiliğinden dizer; sığmayan, taşınmayan ve yeri iyi olmayan ambarda kalır. */
export function kendinDiz(t: Tur, enCok = 99): number {
    const r = rastgele(turTohum(t, 40)), denendi = new Set<Esya>();
    let n = 0;
    while (n < enCok) {
        const say = (tur: string): number => t.gemi.yerler.filter(y => tanim(y.esya.kod).tur === tur && sayilir(y.esya.kod)).length, hep = tasima(t).en;
        const puan = (e: Esya): number => (sayilir(e.kod) ? parcaDegeri({ ...e, yan: 0 }) * Math.max(0.05, 1.15 - say(tanim(e.kod).tur) / (hep * (PAY[tanim(e.kod).tur] ?? 0.05))) : t.gemi.yerler.filter(y => !sayilir(y.esya.kod)).length < 5 ? 99 : 0);
        const e = t.ambar.filter(q => !denendi.has(q) && tasinir(t, q)).map(q => [puan(q), q] as const).sort((a, b) => b[0] - a[0])[0];
        if (!e || e[0] <= 0) break;
        denendi.add(e[1]);
        const y = enIyiYer(t.gemi, e[1], r, tanim(e[1].kod).tur === 'motor' ? 0 : 1) ?? enIyiYer(t.gemi, e[1], r, 0);
        if (!y) continue;
        t.ambar = t.ambar.filter(q => q !== e[1]); t.gemi.yerler.push(y); n++;
    }
    return n;
}
/** Yapay oyuncunun hangarı: birleştirir, dizer, zayıfı güçlüyle değiştirir, artanı kokpite yedirir. */
export function ustaDiz(t: Tur): void {
    const birles = (): void => { for (let q = 0; q < 6; q++) for (const a of [...t.ambar]) { if (!t.ambar.includes(a)) continue; const y = t.gemi.yerler.find(z => birlesir(z.esya, a)); if (y) { koy(t, a, 0, 0, 0, y); continue; } const b = t.ambar.find(z => birlesir(z, a)); if (b) ambaraBirles(t, a, b); } };
    const deger = (e: Esya): number => parcaDegeri({ ...e, yan: 0 });
    birles(); kendinDiz(t);
    for (const e of [...t.ambar].sort((a, b) => deger(b) - deger(a))) {
        const w = t.gemi.yerler.filter(y => sayilir(y.esya.kod) && tanim(y.esya.kod).tur === tanim(e.kod).tur && deger(y.esya) < deger(e) * 0.8).sort((a, b) => deger(a.esya) - deger(b.esya))[0];
        if (!w) continue;
        const once = t.gemi.yerler;
        t.gemi.yerler = once.filter(y => y !== w);
        const y = enIyiYer(t.gemi, e, rastgele(turTohum(t, 41)), 1);
        if (y) t.gemi.yerler.push(y);
        if (!y || bagsizlar(t).length) { t.gemi.yerler = once; continue; }
        t.ambar = [...t.ambar.filter(q => q !== e), w.esya];
    }
    for (const e of [...t.ambar].sort((a, b) => deger(a) - deger(b))) if (t.ambar.includes(e) && besle(t, e)) { birles(); kendinDiz(t); }
}

export const bagsizlar = (t: Tur): Yer[] => { const b = bagliYerler(t.gemi); return t.gemi.yerler.filter(y => !b.has(y)); };

export function turOku(ham: string | null): Tur | null {
    try {
        const t = JSON.parse(ham ?? 'null') as Tur | null;
        if (!t || t.v !== 1 || t.bitti || !t.gemi?.yerler?.length) return null;
        const hep = [...t.gemi.yerler.map(y => y.esya), ...t.ambar, ...(t.secim ?? []), ...(t.hasim?.plan.yerler ?? []).map(y => y.esya)];
        if (hep.some(e => !(e.kod in PARCA))) return null;
        t.konuk ??= []; t.album ??= []; t.besin ??= 0; t.acik ??= 99; t.kat ??= 0;
        kimlikIlerlet(Math.max(...hep.map(e => e.id)));
        return t;
    } catch { return null; }
}
export const turAdi = (k: ParcaKod): string => tanim(k).ad;
