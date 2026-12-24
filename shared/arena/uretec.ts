// Rakip gemileri: tema seçer, iskeleti kurar, parçaları dizer. Silahlar kirişlerin ucuna konur: koparılacak yer görünsün.

import { KODLAR, PARCA, acikMi, tanim, type Esya, type GemiPlani, type ParcaKod, type Yer } from './tanim';
import { enIyiYer } from './izgara';
import { rastgele, type Kaya, type YerTur } from './savas';
import type { Huy } from './pilot';

export interface Tema { ad: string; silah: ParcaKod[]; destek: ParcaKod[]; ek: ParcaKod[]; zirh: number; motor: number; huy: Partial<Huy>; ilk: number }

export const TEMA: Record<string, Tema> = {
    acemi: { ad: 'Acemi', silah: ['lazer'], destek: ['hizlandirici'], ek: [], zirh: 0.6, motor: 1, huy: {}, ilk: 1 },
    avci: { ad: 'Avcı', silah: ['lazer', 'lazer', 'isin'], destek: ['hizlandirici', 'cogaltici', 'delici'], ek: ['atilma', 'onarim'], zirh: 1.1, motor: 1.4, huy: { mesafe: 0.95 }, ilk: 1 },
    pompaci: { ad: 'Pompacı', silah: ['sacma', 'sacma', 'lazer'], destek: ['agirlastirici', 'cogaltici', 'atesleyici'], ek: ['atilma', 'kanca'], zirh: 1.2, motor: 1.2, huy: { mesafe: 0.8 }, ilk: 1 },
    roketci: { ad: 'Roketçi', silah: ['roket', 'roket', 'lazer'], destek: ['genisletici', 'cogaltici', 'atesleyici'], ek: ['mayin', 'sok'], zirh: 0.8, motor: 1, huy: { mesafe: 1.15 }, ilk: 2 },
    mayinci: { ad: 'Mayıncı', silah: ['lazer', 'roket'], destek: ['dondurucu', 'hizlandirici'], ek: ['mayin', 'mayin', 'sok'], zirh: 1.25, motor: 1.1, huy: { mesafe: 1 }, ilk: 2 },
    bicici: { ad: 'Biçici', silah: ['testere', 'testere', 'sacma'], destek: ['genisletici', 'emici', 'atesleyici'], ek: ['atilma', 'kanca'], zirh: 1.3, motor: 1.6, huy: { mesafe: 0.6, kokpit: 0.2 }, ilk: 3 },
    plazmaci: { ad: 'Plazmacı', silah: ['plazma', 'plazma', 'lazer'], destek: ['genisletici', 'agirlastirici', 'atesleyici', 'gudumleyici'], ek: ['kalkan', 'sok'], zirh: 1, motor: 0.9, huy: { mesafe: 1 }, ilk: 3 },
    isinci: { ad: 'Işıncı', silah: ['isin', 'isin', 'lazer'], destek: ['delici', 'iletken', 'dondurucu', 'emici'], ek: ['kalkan', 'atilma'], zirh: 0.9, motor: 1.2, huy: { mesafe: 0.85 }, ilk: 3 },
    keskin: { ad: 'Keskin', silah: ['ray', 'ray', 'lazer'], destek: ['agirlastirici', 'delici', 'hizlandirici', 'iletken'], ek: ['atilma', 'mayin'], zirh: 0.5, motor: 1.2, huy: { mesafe: 1.25, kokpit: 0.55 }, ilk: 4 },
    droncu: { ad: 'Droncu', silah: ['dron', 'dron', 'roket'], destek: ['iletken', 'hizlandirici', 'sektirici'], ek: ['kalkan', 'onarim'], zirh: 1, motor: 1, huy: { mesafe: 1.2 }, ilk: 5 },
    kale: { ad: 'Kale', silah: ['lazer', 'plazma', 'roket'], destek: ['sektirici', 'cogaltici', 'gudumleyici'], ek: ['kalkan', 'onarim', 'sok'], zirh: 2.1, motor: 0.9, huy: { mesafe: 0.9 }, ilk: 5 },
};
export type TemaAd = keyof typeof TEMA;

export const ADLAR = ['Poyraz', 'Karga', 'Kuzgun', 'Çakal', 'Barut', 'Bozkurt', 'Yılan', 'Kıvılcım', 'Fırtına', 'Gölge', 'Taş', 'Atmaca', 'Doru', 'Demir', 'Kül', 'Sis', 'Akrep', 'Tilki', 'Şahin', 'Buz', 'Diken', 'Kara', 'Rüzgâr', 'Kor', 'Yaban', 'Şimşek', 'Kaya', 'Ayaz', 'Deli', 'Toz'];

export interface Rakip { ad: string; tema: TemaAd; plan: GemiPlani; huy: Huy; tohum: number; seviye: number; zor: number; /** Yanındaki gemiler. */ ekip?: GemiPlani[]; /** Dev av: taşıdığı özel parça. */ dev?: ParcaKod; /** Bir oyuncunun gemisi. */ konuk?: boolean; yer?: YerTur; /** Seni yenen gemi: üstüne taktığı parçalarının sayısı. */ hasim?: number }

const kademe = (sev: number, r: number): number => {
    const o = (sev - 1) * 0.38 + Math.max(0, sev - 5) * 0.42 + r * 1.3 - 0.6;   // 1. dövüş hep gri, 10.'da mor; geç oyunda oyuncu parça birleştirir, rakip de geri kalmasın
    return Math.max(0, Math.min(4, Math.floor(o)));
};

/** Dövüş başına denk rakibin parça sayısı (kokpit hariç): oyuncunun ulaştığı büyüklüğe göre ölçüldü (tools/arena/turbot.ts). */
const BUYUKLUK = [3, 7, 9, 11, 13, 15, 18, 21, 23, 25];
const buyukluk = (sev: number): number => BUYUKLUK[Math.max(0, Math.min(9, sev - 1))];

let no = 1;
export const yeniEsya = (kod: ParcaKod, renk = 0, sahip?: string): Esya => (sahip ? { id: no++, kod, renk, sahip } : { id: no++, kod, renk });
/** Kayıttan dönünce kimlikler çakışmasın. */
export const kimlikIlerlet = (en: number): void => { no = Math.max(no, en + 1); };

/** Devlerin ve sıradan gemilerin duruşu: enine, boyuna. */
export interface Bicim { en: number; boy: number; kol: number }
const DUZ: Bicim = { en: 0, boy: 0, kol: 0.62 };
/** Üç ayrı dev: geniş kanatlı kale, ileri uzanan kıskaç, arkada iki kule. */
const DEV_BICIM: Bicim[] = [{ en: 0.9, boy: -0.2, kol: 0.75 }, { en: 0.15, boy: 0.8, kol: 0.85 }, { en: 0.3, boy: -0.8, kol: 0.7 }];

/**
 * Gövde ve kollar. Kol = kiriş + ucunda silah + ona değen destekler; gövdeye yalnız kirişiyle değer.
 * Böylece her gemide kesilecek bir boğaz görünür, geç oyunda da.
 */
export function gemiUret(sev: number, parca: number, temaAd: TemaAd, r: () => number, ozel?: ParcaKod, bicim: Bicim = DUZ, acik = 99): GemiPlani {
    const T = TEMA[temaAd], plan: GemiPlani = { ad: '', yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }] };
    const uygun = (l: ParcaKod[]): ParcaKod[] => { const u = l.filter(k => tanim(k).ilk <= sev + 1 && acikMi(k, acik)); return u.length ? u : tanim(l[0]).tur === 'destek' ? ['hizlandirici', 'cogaltici'] : ['lazer']; };
    const sec = (l: ParcaKod[]): ParcaKod => l[Math.floor(r() * l.length)];
    const ek = { en: bicim.en, boy: bicim.boy };
    const koy = (kod: ParcaKod, yan = 0, deg?: Yer, yalniz?: ReadonlySet<Yer>, renk?: number): Yer | null => {
        const y = enIyiYer(plan, yeniEsya(kod, renk ?? (tanim(kod).tur === 'govde' ? Math.min(2, kademe(sev, r())) : kademe(sev, r()))), r, yan, deg, { ...ek, yalniz });
        if (y) plan.yerler.push(y);
        return y;
    };
    let n = 0;
    const govde = (k: ParcaKod, yan = 0): Yer | null => { const kod = k === 'motor' && plan.yerler.filter(q => q.esya.kod === 'motor').length >= 4 ? 'zirh' : k, y = koy(kod, yan); if (y) n++; return y; };
    /** Kol: başaramazsa hiçbir şey bırakmaz. */
    const kol = (uc: ParcaKod, dolu: number): boolean => {
        const once = plan.yerler.length, k = koy(r() < 0.4 && sev > 2 ? 'uzunkiris' : 'kiris', 1), kume = new Set<Yer>(k ? [k] : []);
        const s = k && koy(uc, 1, k, kume, tanim(uc).ozel ? (sev > 6 ? 2 : 1) : undefined);
        if (!k || !s) { plan.yerler.length = once; return false; }
        kume.add(s);
        n += tanim(uc).ozel ? 0 : 2;
        for (let i = 0; i < dolu; i++) { const d = koy(tanim(uc).silah ? sec(uygun(T.destek)) : 'zirh', 1, s, new Set([s, ...[...kume].filter(q => q !== k)])); if (d) { kume.add(d); n++; } }
        return true;
    };
    if (sev === 1) { kol(sec(uygun(T.silah)), 0); govde('motor'); return plan; }
    govde(sec(uygun(T.silah)));
    govde('motor');
    if (ozel && tanim(ozel).tur !== 'destek' && !kol(ozel, 1)) koy(ozel, 1, undefined, undefined, 2);
    let adim = 0;
    while (n < parca && adim++ < 70) {
        const q = r();
        if (q < bicim.kol) { if (kol(sec(uygun(T.silah)), sev < 3 ? +(r() < 0.5) : 1 + Math.floor(r() * (sev > 6 ? 3 : 2)))) { if (r() < 0.4 * T.zirh) govde(sev >= 5 && r() < 0.4 && acikMi('agirzirh', acik) ? 'agirzirh' : sev >= 5 && r() < 0.2 && acikMi('ayna', acik) ? 'ayna' : 'zirh', 1); if (r() < 0.45 * T.motor) govde('motor', r() < 0.6 ? 1 : 0); } else govde('motor', 1); }
        else { const u = T.ek.filter(k => tanim(k).ilk <= sev + 1 && acikMi(k, acik)); if (u.length && r() < 0.6) govde(sec(u), r() < 0.5 ? 1 : 0); else govde(r() < 0.5 * T.zirh ? 'zirh' : 'motor', 1); }
    }
    return plan;
}

/** Gerçek bir oyuncunun yaptığı gemi, yapay pilotla. */
export function konukRakip(plan: GemiPlani, sev: number, tohum: number): Rakip {
    return { ad: plan.ad, tema: 'avci', plan, huy: { beceri: Math.min(0.92, 0.2 + sev * 0.07), toplar: true, mesafe: 0.9, kokpit: 0.35 }, tohum, seviye: sev, zor: 1, konuk: true };
}
/** Bu geminin boyuna denk gelen dövüş. */
export const denkSeviye = (plan: GemiPlani): number => { const i = BUYUKLUK.findIndex(b => b >= (plan.yerler.length - 1) * 0.9); return i < 0 ? 10 : Math.max(2, i + 1); };
export const buyuklukFarki = (plan: GemiPlani, sev: number): number => (plan.yerler.length - 1) / buyukluk(sev);

export function rakipUret(sev: number, zor: number, tohum: number, haric: TemaAd[] = [], acik = 99): Rakip {
    const r = rastgele(tohum), aday = Object.keys(TEMA).filter(t => TEMA[t].ilk <= sev && !haric.includes(t) && (sev === 1 || t !== 'acemi') && acikMi(TEMA[t].silah[0], acik));
    const tema = aday[Math.floor(r() * aday.length)] ?? 'avci', T = TEMA[tema];
    const parca = Math.max(2, Math.round(buyukluk(sev) * (1 + zor * 0.17)));
    const plan = gemiUret(sev, parca, tema, r, undefined, DUZ, acik), ad = ADLAR[Math.floor(r() * ADLAR.length)];
    plan.ad = ad;
    const huy: Huy = { beceri: Math.min(0.95, 0.12 + sev * 0.058 + zor * 0.08), toplar: zor > 0 && sev >= 5, mesafe: 1, kokpit: 0.3 + r() * 0.3, ...T.huy };
    return { ad, tema, plan, huy, tohum, seviye: sev, zor };
}

const DEV_AD = ['Kıyamet', 'Yutan', 'Demirbaş', 'Karabasan', 'Son Nefes', 'Kördüğüm', 'Taşkın', 'Zelzele'];
/** Dev av: büyük, ağır zırhlı; özel parçası bir kirişin ucunda durur, koparılsın diye. */
export function devUret(sev: number, ozel: ParcaKod, tohum: number, acik = 99): Rakip {
    const r = rastgele(tohum), tema = (Object.keys(TEMA) as TemaAd[]).filter(t => TEMA[t].ilk <= sev && t !== 'acemi' && t !== 'bicici' && acikMi(TEMA[t].silah[0], acik));
    const t = ozel === 'kiskac' ? 'pompaci' : tema[Math.floor(r() * tema.length)], T = TEMA[t];
    const plan = gemiUret(sev, Math.round(buyukluk(sev) * (sev > 6 ? 0.7 : 0.45)), t, r, ozel, DEV_BICIM[Math.abs(tohum) % 3], acik);
    if (tanim(ozel).tur === 'destek') { const s = plan.yerler.filter(y => tanim(y.esya.kod).tur === 'silah').sort((a, b) => b.x - a.x); for (const q of s) { const y = enIyiYer(plan, yeniEsya(ozel, 2), r, 1, q); if (y) { plan.yerler.push(y); break; } } }
    if (!plan.yerler.some(y => y.esya.kod === ozel)) { const y = enIyiYer(plan, yeniEsya(ozel, 2), r, 1); if (y) plan.yerler.push(y); }
    for (let i = 0; i < sev / 4; i++) { const y = enIyiYer(plan, yeniEsya(sev > 6 && acikMi('agirzirh', acik) ? 'agirzirh' : 'zirh', 1), r, 1); if (y) plan.yerler.push(y); }
    const ad = DEV_AD[Math.floor(r() * DEV_AD.length)];
    plan.ad = ad;
    return { ad, tema: t, plan, huy: { beceri: Math.min(0.9, sev * 0.08), toplar: true, mesafe: 0.9, kokpit: 0.35, ...T.huy }, tohum, seviye: sev, zor: 1, dev: ozel };
}

/** İkili ya da sürü: gemiler küçük ama çok; koparılacak şey de çok. */
export function ekipUret(sev: number, tohum: number, acik = 99): Rakip {
    const r = rastgele(tohum ^ 0x77), suru = sev >= 6 && r() < 0.5, n = suru ? 5 + Math.floor(sev / 3) : 2, a = rakipUret(sev, 0, tohum, [], acik), top = buyukluk(sev);
    const T = Object.keys(TEMA).filter(t => TEMA[t].ilk <= sev && t !== 'acemi' && acikMi(TEMA[t].silah[0], acik));
    const yap = (): GemiPlani => { const p = gemiUret(sev, Math.max(2, Math.round(top * (suru ? 0.17 : 0.62))), T[Math.floor(r() * T.length)], r, undefined, DUZ, acik); p.ad = ADLAR[Math.floor(r() * ADLAR.length)]; return p; };
    const plan = yap(), ekip = Array.from({ length: n - 1 }, yap);
    if (suru) plan.ad = 'Sürü';
    return { ...a, ad: suru ? 'Sürü' : `${plan.ad} ve ${ekip[0].ad}`, plan, ekip, zor: 0, huy: { ...a.huy, beceri: a.huy.beceri * 0.85, toplar: !suru } };   // ikilide öbürü düşeni takar
}

/** Dövüş yeri: ilk iki dövüş boş; sonra bazen kenarlarda birkaç kaya. Ortası hep açık. */
export function yerUret(sev: number, tohum: number): Kaya[] {
    const r = rastgele(tohum ^ 0x5bd1), n = sev < 3 || r() < 0.45 ? 0 : 1 + Math.floor(r() * 4), out: Kaya[] = [];
    for (let i = 0; i < n * 8 && out.length < n; i++) {
        const a = r() * 6.283, d = 165 + r() * 120, k = { x: Math.sin(a) * d, z: Math.cos(a) * d, r: 14 + r() * 18, tohum: Math.floor(r() * 1e6) };
        if (Math.abs(Math.hypot(k.x, k.z) - 150) < k.r + 60 && Math.abs(k.x) < 90) continue;   // doğuş yerleri açık kalsın
        if (out.every(o => Math.hypot(o.x - k.x, o.z - k.z) > o.r + k.r + 60)) out.push(k);
    }
    return out;
}
export const PARCA_SAYISI = KODLAR.length;
export const oduller = (sev: number, r: () => number, adet: number, ek = 0, acik = 99): Esya[] => {
    const h = KODLAR.filter(k => PARCA[k].sans > 0 && PARCA[k].ilk <= sev + 1 && acikMi(k, acik)), out: Esya[] = [];
    while (out.length < adet && h.length) {
        const top = h.reduce((a, k) => a + PARCA[k].sans, 0);
        let q = r() * top, i = 0;
        while (q > PARCA[h[i]].sans && i < h.length - 1) q -= PARCA[h[i++]].sans;
        out.push(yeniEsya(h.splice(i, 1)[0], Math.min(4, kademe(sev, r()) + ek)));
    }
    return out;
};
