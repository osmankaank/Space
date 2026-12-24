// Ekler: grubun lideri bir (mavi) ya da iki (mor) ek taşır, bölge muhafızı da yıldızının ekini. Ek, düşmanın dövüşünü
// değiştirir: yeni bir hareket, yeni bir savunma ya da ölünce olan bir şey. dunya.ts kancaları yalnız ekli düşmanda çağırır.
import { D } from './denge';
import { ALAN_KODU, objDusmanDogur, yakinDusmanlar, type Dunya, type Dusman, type DusmanMermisi, type DusmanTur, type Gemi } from './dunya';
import type { SilahYapi } from './parca';
import type { StarType } from './sistem';
import { KIMLIK } from './yildiz';

export type EkId = 'catalli' | 'korlu' | 'donduran' | 'atilgan' | 'ceken' | 'kabuklu' | 'onaran' | 'onder' | 'patlayan' | 'bolunen';
/** Ağ maskesinin bit sırası: yeni ek sona eklenir. */
export const EK_SIRA: readonly EkId[] = ['catalli', 'korlu', 'donduran', 'atilgan', 'ceken', 'kabuklu', 'onaran', 'onder', 'patlayan', 'bolunen'];
/** `soz`: hedef kartında tek cümle. */
export const EKLER: Record<EkId, { ad: string; soz: string; renk: number }> = {
    catalli: { ad: 'Çatallı', soz: 'Üçlü ateş eder', renk: 0xffc060 },
    korlu: { ad: 'Korlu', soz: 'Mermisinin düştüğü yer yanar', renk: 0xff5a2a },
    donduran: { ad: 'Donduran', soz: 'Vurunca yavaşlatır', renk: 0x8fe0ff },
    atilgan: { ad: 'Atılgan', soz: 'Çizdiği yoldan atılır, sonra sersemler', renk: 0x5aa0ff },
    ceken: { ad: 'Çeken', soz: 'Yakındakini kendine çeker', renk: 0x7cf0e0 },
    kabuklu: { ad: 'Kabuklu', soz: 'Kabuğunu Roket ve Şok çabuk soyar', renk: 0xd8ecff },
    onaran: { ad: 'Onaran', soz: 'Ateş kesilince canı dolar', renk: 0x5dff8a },
    onder: { ad: 'Önder', soz: 'Yanındakileri hızlandırır, ölünce sersemlerler', renk: 0xffe08a },
    patlayan: { ad: 'Patlayan', soz: 'Ölünce patlar, yanındakileri de vurur', renk: 0xff8a3c },
    bolunen: { ad: 'Bölünen', soz: 'Ölünce ikiye bölünür', renk: 0xc88aff },
};
export const ekMaskesi = (l: readonly EkId[]): number => l.reduce((m, e) => m | 1 << EK_SIRA.indexOf(e), 0);
export const ekCoz = (m: number): EkId[] => EK_SIRA.filter((_, i) => m >> i & 1);

const hipot = Math.hypot;

// ---------------------------------------------------------------- doğuş

/** Grubun liderinin rengi: 0 yok, 1 mavi, 2 mor. Seviyeyle düz artar. */
export function nadirZarla(zar: () => number, seviye: number): 0 | 1 | 2 {
    const mavi = Math.min(0.30, 0.10 + 0.01 * seviye), mor = seviye < 2 ? 0 : Math.min(0.12, 0.02 + 0.005 * seviye), r = zar();
    return r < mor ? 2 : r < mor + mavi ? 1 : 0;
}

/** Birbirinden farklı ekler; onda yedisi yıldızın havuzundan. */
export function ekZarla(zar: () => number, sinif: StarType | null, adet: number, haric: readonly EkId[] = []): EkId[] {
    const out: EkId[] = [], sec = (l: readonly EkId[]) => l.filter(e => !out.includes(e) && !haric.includes(e));
    while (out.length < adet) {
        const yildiz = sinif && zar() < 0.7 ? sec(KIMLIK[sinif].ek) : [], l = yildiz.length ? yildiz : sec(EK_SIRA);
        out.push(l[Math.floor(zar() * l.length) % l.length]);
    }
    return out;
}

/** Gezgin ve Avcı daha çok güçlenir: iki vuruşta ölen liderin eki görülmez (tools/denge.mts ek). */
const KAT = { can: [1, 1.8, 3], canKucuk: [1, 2.5, 4], hasar: [1, 1.15, 1.3] } as const;
const KABUK = 0.35;

/** Muhafız yalnız ekini alır; lider bir de güçlenir. */
export function ekTak(d: Dusman, ek: EkId[]): void {
    d.ek = ek;
    d.ekT = 2.5;
    d.vurulmaT = 99;
    if (ek.includes('kabuklu')) d.kabuk = d.maxCan * KABUK;
}
export function nadirYap(d: Dusman, n: 1 | 2, ek: EkId[]): void {
    d.n = n;
    d.can = d.maxCan = d.maxCan * (d.tur === 'suru' || d.tur === 'avci' ? KAT.canKucuk : KAT.can)[n];
    d.hasar *= KAT.hasar[n];
    ekTak(d, ek);
}

/** Bazı ekler bazı düşmanlarda işe yaramaz: Topçu ve Taşıyıcı mermi atmaz. */
const OLMAZ: Partial<Record<DusmanTur, readonly EkId[]>> = { topcu: ['catalli'], tasiyici: ['catalli', 'korlu', 'donduran'] };

/** Grubun liderini zarlar: uzmanı varsa o, yoksa ilk üyesi. `enAz`: sinyalde lider kesindir. */
export function liderYap(w: Dunya, uyeler: readonly Dusman[], enAz: 0 | 1 | 2 = 0): void {
    if (!w.sinif || !uyeler.length) return;
    const n = Math.max(enAz, nadirZarla(w.zar, w.seviye)) as 0 | 1 | 2, d = uyeler.find(q => q.tur !== 'suru' && q.tur !== 'avci') ?? uyeler[0];
    if (n) nadirYap(d, n, ekZarla(w.zar, w.sinif, n, OLMAZ[d.tur]));
}

/** Bölge muhafızının ekleri: 4. seviyeden bir, 11.'den iki; yalnız yıldızın havuzundan. */
export function muhafizEkleri(w: Dunya): EkId[] {
    const havuz = (w.sinif ? KIMLIK[w.sinif].ek : []).filter(e => e !== 'patlayan' && e !== 'bolunen'), out: EkId[] = [];
    for (let i = w.seviye >= 11 ? 2 : w.seviye >= 4 ? 1 : 0; i > 0 && havuz.length; i--) out.push(havuz.splice(Math.floor(w.zar() * havuz.length) % havuz.length, 1)[0]);
    return out;
}

// ---------------------------------------------------------------- dövüş

const ATILMA = { ara: 5, boy: 700, uyari: 0.9, r: 55, hiz: 5_000, sersem: 1.4, kat: 1.6, menzil: 620 };
const CEKIM = { r: 380, hiz: 55 }, KOR = { r: 85, sure: 1.2, ara: 0.5, kat: 0.7 };
const ONDER = { r: 420, hiz: 1.3, hasar: 1.25, sersem: 3 }, PATLAMA = { r: 190, sure: 1.4, kat: 2.2, can: 0.35 };

export const coskunHiz = (d: Dusman): number => (d.coskun ?? 0) > 0 ? ONDER.hiz : 1;
export const coskunHasar = (d: Dusman): number => (d.coskun ?? 0) > 0 ? ONDER.hasar : 1;

/** Kaç dolu Roket ya da Şok vuruşu sersemletir. Bekçi ve Bölge Muhafızı her seferinde yarı kat daha dayanıklı olur. */
const DENGE: Partial<Record<DusmanTur, number>> = { suru: 2, avci: 2, elit: 2, bekci: 3, boss: 4 }, DENGE_SURE = 2, DENGE_ARA = 3, DENGE_BEKLE = 8, SERSEM_HASAR = 1.5;

/** Ağır vuruş denge çubuğunu doldurur (`pay`: vuruşun dolu bir atışa oranı); dolunca düşman donar. */
export function dengeVur(w: Dunya, d: Dusman, pay: number): void {
    if ((d.sersem ?? 0) > 0 || (d.dengeT ?? 0) < 0) return;
    d.dengeT = 0;
    d.denge = (d.denge ?? 0) + pay / ((DENGE[d.tur] ?? 1) * (d.dengeKat ?? 1));
    if (d.denge < 1 - 1e-6) return;
    d.denge = 0;
    d.sersem = DENGE_SURE;
    d.dengeT = -DENGE_SURE - DENGE_ARA;
    if (d.tur === 'boss' || d.tur === 'bekci') d.dengeKat = (d.dengeKat ?? 1) * 1.5;
    w.olaylar.push(['b', Math.round(d.x), Math.round(d.z), Math.round(d.yaricap * 2.4), ALAN_KODU.sersem]);
}

/** Her adımda: sersemlik, denge, coşku, kabuk ve onarım sayaçları. true: sersem, bu adımda kıpırdamaz. */
export function ekZaman(w: Dunya, d: Dusman, dt: number): boolean {
    if (d.coskun) d.coskun = Math.max(0, d.coskun - dt);
    if (d.dengeT !== undefined) {
        d.dengeT += dt;
        if (d.dengeT > DENGE_BEKLE) d.denge = Math.max(0, (d.denge ?? 0) - 0.2 * dt);
    }
    if (d.ek) {
        d.vurulmaT = (d.vurulmaT ?? 0) + dt;
        d.korT = Math.max(0, (d.korT ?? 0) - dt);
        if (d.ek.includes('kabuklu') && d.vurulmaT >= 6) d.kabuk = d.maxCan * KABUK;
        if (d.ek.includes('onaran') && d.vurulmaT >= 2.5) d.can = Math.min(d.maxCan, d.can + d.maxCan * 0.06 * dt);
        if (d.ek.includes('onder')) for (const o of yakinDusmanlar(w, d.x, d.z, ONDER.r)) if (o !== d && o.tur !== 'kristal' && !o.gemi) o.coskun = 0.3;
    }
    if ((d.sersem ?? 0) <= 0) return false;
    d.sersem = d.sersem! - dt;
    return true;
}

/** Öfkeli ekli düşmanın kendi hareketi. true: bu adımda olağan hareketi ve ateşi yok. */
export function ekAdim(w: Dunya, d: Dusman, g: Gemi, uzak: number, dt: number): boolean {
    if (d.ek!.includes('ceken') && uzak <= CEKIM.r && uzak > 60 && g.hiz <= D.FTL_ESIK) {
        g.x += (d.x - g.x) / uzak * CEKIM.hiz * dt;
        g.z += (d.z - g.z) / uzak * CEKIM.hiz * dt;
    }
    if (!d.ek!.includes('atilgan')) return false;
    const a = d.atilma;
    if (!a) {
        d.ekT = (d.ekT ?? 0) - dt;
        if (d.ekT > 0 || uzak > ATILMA.menzil) return false;
        d.ekT = ATILMA.ara;
        const boy = Math.min(ATILMA.boy, uzak + 180), yon = Math.atan2(g.x - d.x, g.z - d.z), x2 = d.x + Math.sin(yon) * boy, z2 = d.z + Math.cos(yon) * boy;
        d.atilma = { alan: w.sonrakiId++, kalan: ATILMA.uyari, x2, z2 };
        d.yon = yon;
        w.alanlar.push({ id: d.atilma.alan, sekil: 2, x: d.x, z: d.z, r: ATILMA.r, r2: 0, x2, z2, kalan: ATILMA.uyari, toplam: ATILMA.uyari, hasar: d.hasar * ATILMA.kat, sahip: d.id });
        return true;
    }
    const s = w.alanlar.find(q => q.id === a.alan);
    if (s) { a.kalan = s.kalan; return true; }
    if (a.kalan > dt + 1e-6) { d.atilma = undefined; return false; }   // Roket ya da Şok şeridi bozdu
    const dx = a.x2 - d.x, dz = a.z2 - d.z, u = hipot(dx, dz), adim = ATILMA.hiz * dt;
    if (u > adim) { d.x += dx / u * adim; d.z += dz / u * adim; }
    else { d.x = a.x2; d.z = a.z2; d.atilma = undefined; d.sersem = ATILMA.sersem; }
    return true;
}

/** Düşmanın vuruşu gemiye değdi. */
export function ekVurus(d: Dusman, g: Gemi): void {
    if (d.ek!.includes('donduran')) g.bagliT = Math.max(g.bagliT ?? 0, 1.6);
}

/** Mermisi (ya da Topçu'nun dairesi) bitti. */
export function ekMermiBitti(w: Dunya, d: Dusman, m: Pick<DusmanMermisi, 'x' | 'z'>): void {
    if (!d.ek!.includes('korlu') || (d.korT ?? 0) > 0) return;
    d.korT = KOR.ara;
    w.alanlar.push({ id: w.sonrakiId++, sekil: 0, x: m.x, z: m.z, r: KOR.r, r2: 0, x2: 0, z2: 0, kalan: KOR.sure, toplam: KOR.sure, hasar: d.hasar * KOR.kat });
}

/** Gövdeye işleyecek hasar. */
export function ekHasar(d: Dusman, miktar: number, s: SilahYapi | null): number {
    d.vurulmaT = 0;
    if ((d.sersem ?? 0) > 0) miktar *= SERSEM_HASAR;
    if ((d.kabuk ?? 0) <= 0) return miktar;
    d.kabuk = Math.max(0, d.kabuk! - miktar * (s && (s.tur === 'roket' || s.tur === 'sok') ? 3 : 1));
    return miktar * 0.3;
}

/** Ölünce olan. Grup kontrolünden önce çağrılır: bölünenin yavruları gruptan sayılır. */
export function ekOlum(w: Dunya, d: Dusman): void {
    const ek = d.ek!;
    if (ek.includes('onder')) for (const o of yakinDusmanlar(w, d.x, d.z, ONDER.r)) if (o !== d && !o.olu && o.tur !== 'boss' && o.tur !== 'kristal' && !o.gemi) { o.sersem = ONDER.sersem; o.coskun = 0; }
    if (ek.includes('patlayan')) w.alanlar.push({
        id: w.sonrakiId++, sekil: 0, x: d.x, z: d.z, r: PATLAMA.r, r2: 0, x2: 0, z2: 0, kalan: PATLAMA.sure, toplam: PATLAMA.sure, hasar: d.hasar * PATLAMA.kat, herkese: d.maxCan * PATLAMA.can,
    });
    if (ek.includes('bolunen')) for (const yan of [-30, 30]) {
        const y = objDusmanDogur(w, 'suru', d.x + yan, d.z, d.ofke);
        y.can = y.maxCan *= 0.5;
        y.grup = d.grup;
        y.tekrar = d.tekrar;
    }
}
